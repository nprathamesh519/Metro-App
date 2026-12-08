import { GoogleGenAI, type ContentListUnion, type GenerateContentConfig } from '@google/genai';
import type { AppEnv } from '../../config/env.js';
import { resolveModelCapabilities } from './aiCapabilityManager.js';
import {
  DEFAULT_PROVIDER_PRIORITY,
  ProviderExecutionError,
  type AiProviderAdapter,
  type AiProviderSlotId,
  type NormalizedToolCall,
  type ProviderInvokePayload,
  type ProviderRawResult,
  type ProviderSlotConfig,
} from './aiProviderTypes.js';
import { classifyProviderError, parseRetryAfterMs } from './aiRetryManager.js';

export interface MinimalGeminiModelClient {
  generateContent(params: {
    model: string;
    contents: ContentListUnion;
    config: GenerateContentConfig;
  }): Promise<{
    text?: string;
    functionCalls?: Array<{ id?: string; name?: string; args?: Record<string, unknown> }>;
    candidates?: unknown[];
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  }>;
}

export function extractJsonTextFromModelOutput(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return trimmed;
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1).trim();
  }
  return trimmed;
}

/**
 * Converts @google/genai Schema types (uppercase "OBJECT", "STRING", etc.)
 * into standard draft-2020-12 JSON Schema lowercase types for OpenAI-compatible APIs (Groq, OpenRouter).
 */
function normalizeJsonSchemaForOpenAi(node: unknown): Record<string, unknown> {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    return { type: 'object', properties: {} };
  }
  const src = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(src)) {
    if (key === 'type' && typeof val === 'string') {
      out.type = val.toLowerCase();
    } else if (key === 'properties' && val && typeof val === 'object' && !Array.isArray(val)) {
      const normalizedProps: Record<string, unknown> = {};
      for (const [propKey, propSchema] of Object.entries(val as Record<string, unknown>)) {
        normalizedProps[propKey] = normalizeJsonSchemaForOpenAi(propSchema);
      }
      out.properties = normalizedProps;
    } else if (key === 'items' && val && typeof val === 'object') {
      out.items = normalizeJsonSchemaForOpenAi(val);
    } else {
      out[key] = val;
    }
  }
  return out;
}

function buildOpenAiMessages(payload: ProviderInvokePayload): Array<Record<string, unknown>> {
  const jsonConstraint = payload.jsonSchema
    ? `\n\nRespond ONLY with a valid JSON object strictly matching this JSON Schema:\n${JSON.stringify(payload.jsonSchema)}`
    : '';
  const messages: Array<Record<string, unknown>> = [
    { role: 'system', content: `${payload.systemInstruction}${jsonConstraint}` },
  ];

  if (payload.conversationHistory && payload.conversationHistory.length > 0) {
    for (const turn of payload.conversationHistory) {
      if (turn.role === 'tool') {
        messages.push({
          role: 'tool',
          ...(turn.toolCallId ? { tool_call_id: turn.toolCallId } : {}),
          name: turn.toolName,
          content: JSON.stringify(turn.toolResult ?? {}),
        });
      } else {
        messages.push({
          role: turn.role,
          content: turn.text ?? '',
        });
      }
    }
  }

  if (payload.image && payload.promptText) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: payload.promptText },
        {
          type: 'image_url',
          image_url: {
            url: `data:${payload.image.mimeType};base64,${payload.image.dataBase64.replace(/^data:image\/[a-z]+;base64,/, '')}`,
          },
        },
      ],
    });
  } else if (payload.audio && payload.promptText) {
    const cleanAudioMime = payload.audio.mimeType.split(';')[0]?.trim().toLowerCase() || 'audio/wav';
    const rawExt = cleanAudioMime.split('/')[1] ?? 'wav';
    const audioFormat = rawExt === 'mpeg' ? 'mp3' : rawExt === 'x-m4a' ? 'm4a' : rawExt;
    const cleanBase64 = payload.audio.dataBase64.replace(
      /^data:audio\/[a-zA-Z0-9.+-]+(?:;[^;,]+)*;base64,/,
      '',
    );
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: payload.promptText },
        {
          type: 'input_audio',
          input_audio: {
            data: cleanBase64,
            format: audioFormat,
          },
        },
      ],
    });
  } else {
    messages.push({ role: 'user', content: payload.promptText });
  }

  return messages;
}

async function fetchJsonWithClassification(params: {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  signal: AbortSignal;
  providerLabel: string;
  fetchImpl?: typeof fetch;
}): Promise<{ status: number; json: unknown; retryAfterMs?: number }> {
  const fetchFn = params.fetchImpl ?? fetch;
  let response: Response;
  try {
    response = await fetchFn(params.url, {
      method: 'POST',
      headers: params.headers,
      body: JSON.stringify(params.body),
      signal: params.signal,
    });
  } catch (err) {
    throw classifyProviderError(err);
  }

  const retryAfterMs = parseRetryAfterMs(response.headers.get('retry-after'));
  const rawText = await response.text().catch(() => '');
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = rawText;
    }
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new ProviderExecutionError({
        message: `${params.providerLabel} rate limit reached.`,
        category: 'rate_limit',
        statusCode: 429,
        retryAfterMs,
        retryableWithinProvider: false,
      });
    }
    if (response.status === 401 || response.status === 403 || response.status === 402) {
      throw new ProviderExecutionError({
        message: `${params.providerLabel} authentication or billing rejected.`,
        category: 'auth_error',
        statusCode: response.status,
        retryableWithinProvider: false,
      });
    }
    if (response.status >= 500) {
      throw new ProviderExecutionError({
        message: `${params.providerLabel} temporary server error (${response.status}).`,
        category: 'temporary_upstream',
        statusCode: response.status,
        retryAfterMs,
        retryableWithinProvider: true,
      });
    }
    throw new ProviderExecutionError({
      message: `${params.providerLabel} rejected request (${response.status}).`,
      category: 'bad_request',
      statusCode: response.status,
      retryableWithinProvider: false,
    });
  }

  return { status: response.status, json: parsed, retryAfterMs };
}

class GeminiSlotAdapter implements AiProviderAdapter {
  public readonly config: ProviderSlotConfig;
  private readonly client: MinimalGeminiModelClient | null;

  constructor(config: ProviderSlotConfig, client: MinimalGeminiModelClient | null) {
    this.config = config;
    this.client = client;
  }

  public async invoke(
    payload: ProviderInvokePayload,
    signal: AbortSignal,
  ): Promise<ProviderRawResult> {
    if (!this.client || !this.config.configured) {
      throw new ProviderExecutionError({
        message: `${this.config.label} is not configured.`,
        category: 'unconfigured',
        retryableWithinProvider: false,
      });
    }

    const sdkPayload = payload.geminiSdkPayload as
      | { contents: ContentListUnion; config: GenerateContentConfig }
      | undefined;

    const contents: ContentListUnion = sdkPayload?.contents ?? [
      { role: 'user', parts: [{ text: payload.promptText }] },
    ];
    const config: GenerateContentConfig = sdkPayload?.config
      ? { ...sdkPayload.config, abortSignal: signal }
      : {
          systemInstruction: payload.systemInstruction,
          temperature: payload.temperature ?? 0.2,
          maxOutputTokens: payload.maxOutputTokens ?? 2048,
          ...(payload.jsonSchema
            ? {
                responseMimeType: 'application/json',
                responseJsonSchema: payload.jsonSchema,
              }
            : {}),
          abortSignal: signal,
        };

    try {
      const res = await this.client.generateContent({
        model: this.config.model,
        contents,
        config,
      });
      return {
        text: res.text,
        functionCalls: res.functionCalls?.map((fc) => ({
          id: fc.id,
          name: fc.name ?? '',
          args: fc.args ?? {},
        })),
        rawCandidates: res.candidates,
        usage: res.usageMetadata
          ? {
              promptTokens: res.usageMetadata.promptTokenCount,
              candidateTokens: res.usageMetadata.candidatesTokenCount,
              totalTokens: res.usageMetadata.totalTokenCount,
            }
          : undefined,
      };
    } catch (err) {
      throw classifyProviderError(err);
    }
  }
}

class GroqAdapter implements AiProviderAdapter {
  public readonly config: ProviderSlotConfig;
  private readonly apiKey?: string;
  private readonly fetchImpl?: typeof fetch;

  constructor(config: ProviderSlotConfig, apiKey?: string, fetchImpl?: typeof fetch) {
    this.config = config;
    this.apiKey = apiKey;
    this.fetchImpl = fetchImpl;
  }

  public async invoke(
    payload: ProviderInvokePayload,
    signal: AbortSignal,
  ): Promise<ProviderRawResult> {
    if (!this.apiKey || !this.config.configured) {
      throw new ProviderExecutionError({
        message: 'Groq API key is not configured.',
        category: 'unconfigured',
        retryableWithinProvider: false,
      });
    }

    let effectivePayload = payload;
    if (payload.audio) {
      const fetchFn = this.fetchImpl ?? fetch;
      const cleanMime = payload.audio.mimeType.split(';')[0]?.trim().toLowerCase() || 'audio/webm';
      const rawExt = cleanMime.split('/')[1] ?? 'webm';
      const ext = rawExt === 'mpeg' ? 'mp3' : rawExt === 'x-m4a' ? 'm4a' : rawExt;
      const cleanB64 = payload.audio.dataBase64.replace(
        /^data:audio\/[a-zA-Z0-9.+-]+(?:;[^;,]+)*;base64,/,
        '',
      );
      const bytes = Buffer.from(cleanB64, 'base64');
      const form = new FormData();
      form.append('file', new Blob([bytes], { type: cleanMime }), `announcement.${ext}`);
      form.append('model', 'whisper-large-v3-turbo');
      form.append('response_format', 'json');

      const whisperRes = await fetchFn('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.apiKey}` },
        body: form,
        signal,
      }).catch((err) => {
        throw classifyProviderError(err);
      });

      if (!whisperRes.ok) {
        throw classifyProviderError({ status: whisperRes.status, message: `Groq Whisper (${whisperRes.status})` });
      }
      const whisperJson = (await whisperRes.json()) as { text?: string };
      const transcript = (whisperJson?.text ?? '').trim();
      effectivePayload = {
        ...payload,
        audio: undefined,
        promptText: `${payload.promptText}\n\n<AUDIO_TRANSCRIPTION_FROM_WHISPER>\n${transcript || '[No audible speech detected in the audio clip]'}\n</AUDIO_TRANSCRIPTION_FROM_WHISPER>`,
      };
    }

    const buildBody = (modelId: string): Record<string, unknown> => {
      const body: Record<string, unknown> = {
        model: modelId,
        messages: buildOpenAiMessages(effectivePayload),
        temperature: effectivePayload.temperature ?? 0.2,
        max_tokens: effectivePayload.maxOutputTokens ?? 2048,
      };
      if (effectivePayload.jsonSchema && !effectivePayload.functionDeclarations) {
        body.response_format = { type: 'json_object' };
      }
      if (effectivePayload.functionDeclarations && effectivePayload.functionDeclarations.length > 0) {
        body.tools = effectivePayload.functionDeclarations.map((fn) => ({
          type: 'function',
          function: {
            name: fn.name,
            description: fn.description,
            parameters: normalizeJsonSchemaForOpenAi(
              fn.parameters ?? { type: 'object', properties: {} },
            ),
          },
        }));
      }
      return body;
    };

    try {
      const { json } = await fetchJsonWithClassification({
        url: 'https://api.groq.com/openai/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: buildBody(this.config.model),
        signal,
        providerLabel: 'Groq',
        fetchImpl: this.fetchImpl,
      });

      return parseOpenAiStyleChatCompletion(json, effectivePayload.jsonSchema !== undefined);
    } catch (err) {
      if (
        err instanceof ProviderExecutionError &&
        err.statusCode === 404 &&
        this.config.model !== 'openai/gpt-oss-120b'
      ) {
        const { json } = await fetchJsonWithClassification({
          url: 'https://api.groq.com/openai/v1/chat/completions',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: buildBody('openai/gpt-oss-120b'),
          signal,
          providerLabel: 'Groq',
          fetchImpl: this.fetchImpl,
        });
        return parseOpenAiStyleChatCompletion(json, effectivePayload.jsonSchema !== undefined);
      }
      throw err;
    }
  }
}

class CloudflareWorkersAiAdapter implements AiProviderAdapter {
  public readonly config: ProviderSlotConfig;
  private readonly accountId?: string;
  private readonly apiToken?: string;
  private readonly fetchImpl?: typeof fetch;

  constructor(
    config: ProviderSlotConfig,
    accountId?: string,
    apiToken?: string,
    fetchImpl?: typeof fetch,
  ) {
    this.config = config;
    this.accountId = accountId;
    this.apiToken = apiToken;
    this.fetchImpl = fetchImpl;
  }

  public async invoke(
    payload: ProviderInvokePayload,
    signal: AbortSignal,
  ): Promise<ProviderRawResult> {
    if (!this.accountId || !this.apiToken || !this.config.configured) {
      throw new ProviderExecutionError({
        message: 'Cloudflare Workers AI credentials are not configured.',
        category: 'unconfigured',
        retryableWithinProvider: false,
      });
    }

    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(this.accountId)}/ai/run/${this.config.model}`;
    const messages = buildOpenAiMessages(payload).map((m) => ({
      role: m.role === 'tool' ? 'user' : m.role,
      content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
    }));

    const { json } = await fetchJsonWithClassification({
      url,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiToken}`,
      },
      body: {
        messages,
        max_tokens: payload.maxOutputTokens ?? 2048,
        temperature: payload.temperature ?? 0.2,
      },
      signal,
      providerLabel: 'Cloudflare Workers AI',
      fetchImpl: this.fetchImpl,
    });

    const data = json as {
      success?: boolean;
      result?: {
        response?: string;
        choices?: Array<{
          message?: {
            content?: string | null;
            tool_calls?: Array<{
              id?: string;
              function?: { name?: string; arguments?: string };
            }>;
          };
        }>;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };
      errors?: Array<{ message?: string }>;
    };

    if (data?.success === false) {
      throw new ProviderExecutionError({
        message: data?.errors?.[0]?.message || 'Invalid response from Cloudflare Workers AI.',
        category: 'invalid_response',
        retryableWithinProvider: false,
      });
    }

    if (Array.isArray(data?.result?.choices) && data.result.choices.length > 0) {
      return parseOpenAiStyleChatCompletion(
        { choices: data.result.choices, usage: data.result.usage },
        payload.jsonSchema !== undefined,
      );
    }

    if (typeof data?.result?.response !== 'string') {
      throw new ProviderExecutionError({
        message: data?.errors?.[0]?.message || 'Invalid response from Cloudflare Workers AI.',
        category: 'invalid_response',
        retryableWithinProvider: false,
      });
    }

    const rawText = payload.jsonSchema
      ? extractJsonTextFromModelOutput(data.result.response)
      : data.result.response;

    return {
      text: rawText,
      usage: data.result.usage
        ? {
            promptTokens: data.result.usage.prompt_tokens,
            candidateTokens: data.result.usage.completion_tokens,
            totalTokens: data.result.usage.total_tokens,
          }
        : undefined,
    };
  }
}

class OpenRouterAdapter implements AiProviderAdapter {
  public readonly config: ProviderSlotConfig;
  private readonly apiKey?: string;
  private readonly fetchImpl?: typeof fetch;

  constructor(config: ProviderSlotConfig, apiKey?: string, fetchImpl?: typeof fetch) {
    this.config = config;
    this.apiKey = apiKey;
    this.fetchImpl = fetchImpl;
  }

  public async invoke(
    payload: ProviderInvokePayload,
    signal: AbortSignal,
  ): Promise<ProviderRawResult> {
    if (!this.apiKey || !this.config.configured) {
      throw new ProviderExecutionError({
        message: 'OpenRouter API key is not configured.',
        category: 'unconfigured',
        retryableWithinProvider: false,
      });
    }

    const buildBody = (modelId: string): Record<string, unknown> => {
      const body: Record<string, unknown> = {
        model: modelId,
        messages: buildOpenAiMessages(payload),
        temperature: payload.temperature ?? 0.2,
        max_tokens: payload.maxOutputTokens ?? 2048,
      };
      if (payload.functionDeclarations && payload.functionDeclarations.length > 0) {
        body.tools = payload.functionDeclarations.map((fn) => ({
          type: 'function',
          function: {
            name: fn.name,
            description: fn.description,
            parameters: normalizeJsonSchemaForOpenAi(
              fn.parameters ?? { type: 'object', properties: {} },
            ),
          },
        }));
      }
      return body;
    };

    const callOpenRouter = async (modelId: string) => {
      const { json } = await fetchJsonWithClassification({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
          'HTTP-Referer': 'https://metromitra.ai',
          'X-Title': 'MetroMitra AI',
        },
        body: buildBody(modelId),
        signal,
        providerLabel: 'OpenRouter',
        fetchImpl: this.fetchImpl,
      });
      return parseOpenAiStyleChatCompletion(json, payload.jsonSchema !== undefined);
    };

    try {
      return await callOpenRouter(this.config.model);
    } catch (err) {
      if (
        err instanceof ProviderExecutionError &&
        (err.statusCode === 404 || err.statusCode === 429)
      ) {
        const fallbackModels = [
          'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
          'openrouter/free',
          'google/gemma-4-26b-a4b-it:free',
        ].filter((m) => m !== this.config.model);
        for (const fallbackModel of fallbackModels) {
          try {
            return await callOpenRouter(fallbackModel);
          } catch {
            // try next free OpenRouter model
          }
        }
      }
      throw err;
    }
  }
}

function parseOpenAiStyleChatCompletion(json: unknown, expectJson: boolean): ProviderRawResult {
  const data = json as {
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: Array<{
          id?: string;
          function?: { name?: string; arguments?: string };
        }>;
      };
    }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };

  const choiceMsg = data?.choices?.[0]?.message;
  if (!choiceMsg) {
    throw new ProviderExecutionError({
      message: 'Provider returned an empty choices array.',
      category: 'invalid_response',
      retryableWithinProvider: false,
    });
  }

  const functionCalls: NormalizedToolCall[] = [];
  if (Array.isArray(choiceMsg.tool_calls)) {
    for (const tc of choiceMsg.tool_calls) {
      const name = tc.function?.name?.trim();
      if (!name) continue;
      let parsedArgs: Record<string, unknown> = {};
      if (typeof tc.function?.arguments === 'string' && tc.function.arguments.trim()) {
        try {
          parsedArgs = JSON.parse(tc.function.arguments) as Record<string, unknown>;
        } catch {
          throw new ProviderExecutionError({
            message: `Invalid JSON arguments returned for tool "${name}".`,
            category: 'invalid_response',
            retryableWithinProvider: false,
          });
        }
      }
      functionCalls.push({ id: tc.id, name, args: parsedArgs });
    }
  }

  const content = typeof choiceMsg.content === 'string' ? choiceMsg.content : undefined;
  const text = content && expectJson ? extractJsonTextFromModelOutput(content) : content;

  if (!text && functionCalls.length === 0) {
    throw new ProviderExecutionError({
      message: 'Provider response contained neither text nor tool calls.',
      category: 'invalid_response',
      retryableWithinProvider: false,
    });
  }

  return {
    text,
    ...(functionCalls.length > 0 ? { functionCalls } : {}),
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens,
          candidateTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        }
      : undefined,
  };
}

export function resolveProviderPriority(rawPriority?: string): AiProviderSlotId[] {
  const validSet = new Set<string>(DEFAULT_PROVIDER_PRIORITY);
  if (!rawPriority?.trim()) {
    return [...DEFAULT_PROVIDER_PRIORITY];
  }
  const parsed = rawPriority
    .split(',')
    .map((item) => item.trim())
    .filter((item): item is AiProviderSlotId => validSet.has(item));

  for (const fallbackId of DEFAULT_PROVIDER_PRIORITY) {
    if (!parsed.includes(fallbackId)) {
      parsed.push(fallbackId);
    }
  }
  return parsed;
}

export function buildProviderRegistry(
  env: Partial<AppEnv>,
  options?: {
    customGeminiClient?: MinimalGeminiModelClient;
    adaptersOverride?: Partial<Record<AiProviderSlotId, AiProviderAdapter>>;
    fetchImpl?: typeof fetch;
  },
): {
  adapters: AiProviderAdapter[];
  priorityOrder: AiProviderSlotId[];
} {
  const priorityOrder = resolveProviderPriority(env.AI_PROVIDER_PRIORITY);
  const geminiModel = env.GEMINI_MODEL || 'gemini-4-hydrogen';

  const keySlot1 = env.GEMINI_API_KEY_1 || env.GEMINI_API_KEY;
  const geminiKeys: Record<'gemini_1' | 'gemini_2' | 'gemini_3' | 'gemini_4', string | undefined> = {
    gemini_1: keySlot1,
    gemini_2: env.GEMINI_API_KEY_2,
    gemini_3: env.GEMINI_API_KEY_3,
    gemini_4: env.GEMINI_API_KEY_4,
  };

  const slotsMap = new Map<AiProviderSlotId, AiProviderAdapter>();

  (['gemini_1', 'gemini_2', 'gemini_3', 'gemini_4'] as const).forEach((slotId, index) => {
    if (options?.adaptersOverride?.[slotId]) {
      slotsMap.set(slotId, options.adaptersOverride[slotId]!);
      return;
    }

    const slotNum = index + 1;
    const isSlot1Vertex =
      slotNum === 1 && env.GOOGLE_GENAI_USE_VERTEXAI && Boolean(env.GOOGLE_CLOUD_PROJECT);
    const isSlot1Custom = slotNum === 1 && Boolean(options?.customGeminiClient);
    const apiKey = geminiKeys[slotId];

    let client: MinimalGeminiModelClient | null = null;
    if (isSlot1Custom) {
      client = options!.customGeminiClient!;
    } else if (isSlot1Vertex) {
      const sdk = new GoogleGenAI({
        vertexai: true,
        project: env.GOOGLE_CLOUD_PROJECT,
        location: env.GOOGLE_CLOUD_LOCATION,
      });
      client = sdk.models as unknown as MinimalGeminiModelClient;
    } else if (apiKey) {
      const sdk = new GoogleGenAI({ apiKey });
      client = sdk.models as unknown as MinimalGeminiModelClient;
    }

    const configured = Boolean(client);
    const config: ProviderSlotConfig = {
      id: slotId,
      label: isSlot1Vertex ? 'Gemini Slot 1 (Vertex AI)' : `Gemini Key ${slotNum}`,
      family: 'gemini',
      metaProvider: isSlot1Vertex ? 'vertex-ai' : 'gemini-api',
      configured,
      unconfiguredReason: configured
        ? undefined
        : slotNum === 1
          ? 'GEMINI_API_KEY_1 / GEMINI_API_KEY is not set'
          : `GEMINI_API_KEY_${slotNum} is not set`,
      model: geminiModel,
      priorityIndex: priorityOrder.indexOf(slotId),
      supportedCapabilities: resolveModelCapabilities('gemini', geminiModel),
    };

    slotsMap.set(slotId, new GeminiSlotAdapter(config, client));
  });

  if (options?.adaptersOverride?.groq) {
    slotsMap.set('groq', options.adaptersOverride.groq);
  } else {
    const groqConfigured = Boolean(env.GROQ_API_KEY);
    slotsMap.set(
      'groq',
      new GroqAdapter(
        {
          id: 'groq',
          label: 'Groq',
          family: 'groq',
          metaProvider: 'groq',
          configured: groqConfigured,
          unconfiguredReason: groqConfigured ? undefined : 'GROQ_API_KEY is not set',
          model: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          priorityIndex: priorityOrder.indexOf('groq'),
          supportedCapabilities: resolveModelCapabilities(
            'groq',
            env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          ),
        },
        env.GROQ_API_KEY,
        options?.fetchImpl,
      ),
    );
  }

  if (options?.adaptersOverride?.cloudflare) {
    slotsMap.set('cloudflare', options.adaptersOverride.cloudflare);
  } else {
    const cfConfigured = Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN);
    const cfModel = env.CLOUDFLARE_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
    slotsMap.set(
      'cloudflare',
      new CloudflareWorkersAiAdapter(
        {
          id: 'cloudflare',
          label: 'Cloudflare Workers AI',
          family: 'cloudflare',
          metaProvider: 'cloudflare',
          configured: cfConfigured,
          unconfiguredReason: cfConfigured
            ? undefined
            : 'CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN is missing',
          model: cfModel,
          priorityIndex: priorityOrder.indexOf('cloudflare'),
          supportedCapabilities: resolveModelCapabilities('cloudflare', cfModel),
        },
        env.CLOUDFLARE_ACCOUNT_ID,
        env.CLOUDFLARE_API_TOKEN,
        options?.fetchImpl,
      ),
    );
  }

  if (options?.adaptersOverride?.openrouter) {
    slotsMap.set('openrouter', options.adaptersOverride.openrouter);
  } else {
    const orConfigured = Boolean(env.OPENROUTER_API_KEY);
    const orModel = env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free';
    slotsMap.set(
      'openrouter',
      new OpenRouterAdapter(
        {
          id: 'openrouter',
          label: 'OpenRouter',
          family: 'openrouter',
          metaProvider: 'openrouter',
          configured: orConfigured,
          unconfiguredReason: orConfigured ? undefined : 'OPENROUTER_API_KEY is not set',
          model: orModel,
          priorityIndex: priorityOrder.indexOf('openrouter'),
          supportedCapabilities: resolveModelCapabilities('openrouter', orModel),
        },
        env.OPENROUTER_API_KEY,
        options?.fetchImpl,
      ),
    );
  }

  const orderedAdapters = priorityOrder
    .map((id) => slotsMap.get(id))
    .filter((adapter): adapter is AiProviderAdapter => Boolean(adapter));

  return { adapters: orderedAdapters, priorityOrder };
}
