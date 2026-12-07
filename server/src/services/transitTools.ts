import { Type, type FunctionDeclaration } from '@google/genai';
import { z } from 'zod';
import { ASSISTANCE_NEED_IDS } from '../../../shared/preferences.js';
import type {
  AiToolExecutionEvent,
  AiToolName,
  AnnouncementGuidance,
  AssistanceNeedId,
  DeterministicRouteResult,
  PassengerMobilityContext,
  SmartAssistanceCardContent,
  VisualNavigatorAnalysis,
} from '../../../shared/types.js';
import type { IndoorRouteResult } from '../../../shared/indoorTypes.js';
import {
  EMERGENCY_CATEGORY_IDS,
  EMERGENCY_SITUATION_IDS,
  classifyEmergencyMessage,
  type EmergencyCategoryId,
  type EmergencySituationId,
} from '../../../shared/emergency.js';
import { EmergencyService } from './emergencyService.js';
import type { IndoorMapRepository } from './indoorMapRepository.js';
import type { IndoorNavigationEngine } from './indoorNavigationEngine.js';
import type { RecoveryEngine } from './recoveryEngine.js';
import type { RouteEngine } from './routeEngine.js';
import type { TransitRepository } from './transitRepository.js';

export const ALLOWLISTED_TRANSIT_TOOLS = new Set<AiToolName>([
  'getStationInfo',
  'calculateRoute',
  'getAccessibilityInfo',
  'getJourneyContext',
  'recoverJourney',
  'getDocumentedStationFacilities',
  'getIndoorNavigationRoute',
  'analyzeMetroSign',
  'interpretMetroAnnouncement',
  'generateAssistanceCard',
  'prepareAccessibilityReport',
  'getEmergencyGuidance',
]);

export const PARALLEL_SAFE_READONLY_TOOLS = new Set<AiToolName>([
  'getStationInfo',
  'getAccessibilityInfo',
  'getJourneyContext',
  'getDocumentedStationFacilities',
  'getEmergencyGuidance',
]);

export const TRANSIT_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'getStationInfo',
    description:
      'Retrieve verified Pune Metro station metadata, line membership, interchange flag, adjacent operational stations, and documented operational status.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        stationId: {
          type: Type.STRING,
          description: 'Station ID or exact station name (e.g. "district-court", "vanaz", "shivaji-nagar").',
        },
      },
      required: ['stationId'],
    },
  },
  {
    name: 'calculateRoute',
    description:
      'Compute a deterministic Pune Metro route between an origin station and destination station using verified station sequences and interchange rules.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        originId: {
          type: Type.STRING,
          description: 'Origin station ID or exact station name.',
        },
        destinationId: {
          type: Type.STRING,
          description: 'Destination station ID or exact station name.',
        },
        preferences: {
          type: Type.OBJECT,
          properties: {
            avoidStairs: { type: Type.BOOLEAN },
            preferStepFree: { type: Type.BOOLEAN },
            minimizeWalking: { type: Type.BOOLEAN },
          },
        },
      },
      required: ['originId', 'destinationId'],
    },
  },
  {
    name: 'getAccessibilityInfo',
    description:
      'Retrieve documented accessibility facilities (lifts, ramps, tactile paths, restrooms) and live confirmation requirements for a verified station.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        stationId: {
          type: Type.STRING,
          description: 'Station ID or exact station name.',
        },
      },
      required: ['stationId'],
    },
  },
  {
    name: 'getJourneyContext',
    description:
      'Read the passenger’s current explicitly stored profile, language, accessibility preferences, origin, destination, current station, and journey stage.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'recoverJourney',
    description:
      'Calculate an updated deterministic Pune Metro recovery route from the passenger’s actual current station to their intended destination.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        currentStationId: {
          type: Type.STRING,
          description: 'Actual current station ID or exact station name.',
        },
        destinationId: {
          type: Type.STRING,
          description: 'Intended destination station ID or exact station name.',
        },
        preferences: {
          type: Type.OBJECT,
          properties: {
            avoidStairs: { type: Type.BOOLEAN },
            preferStepFree: { type: Type.BOOLEAN },
            minimizeWalking: { type: Type.BOOLEAN },
          },
        },
      },
      required: ['currentStationId', 'destinationId'],
    },
  },
  {
    name: 'getDocumentedStationFacilities',
    description:
      'Query documented indoor facilities and indoor map availability for a Pune Metro station (truthfully reports unavailable indoor maps where unverified).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        stationId: {
          type: Type.STRING,
          description: 'Station ID or exact station name.',
        },
      },
      required: ['stationId'],
    },
  },
  {
    name: 'getIndoorNavigationRoute',
    description:
      'Compute a deterministic step-by-step indoor route inside a station when verified indoor station map nodes exist, respecting stair-free and step-free preferences.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        stationId: { type: Type.STRING, description: 'Station ID or exact name.' },
        startLocationId: { type: Type.STRING, description: 'Starting indoor location ID (e.g. "entrance-main").' },
        destinationLocationId: { type: Type.STRING, description: 'Destination indoor location ID (e.g. "platform-2").' },
      },
      required: ['stationId', 'startLocationId', 'destinationLocationId'],
    },
  },
  {
    name: 'analyzeMetroSign',
    description:
      'Run the Visual Navigator OCR, arrow detection, facility check, and Pune Metro dataset cross-verification on the photograph attached to this message.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        question: {
          type: Type.STRING,
          description: 'Specific question about the attached station signboard/photo.',
        },
      },
    },
  },
  {
    name: 'interpretMetroAnnouncement',
    description:
      'Run the Announcement Interpreter on an audio clip attached to this message to transcribe, translate, and identify station/platform cues.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        question: {
          type: Type.STRING,
          description: 'Optional focus question about the announcement recording.',
        },
      },
    },
  },
  {
    name: 'generateAssistanceCard',
    description:
      'Generate a bilingual/trilingual (English, Marathi, Hindi) staff assistance request card grounded strictly in passenger-selected needs and verified station context.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        selectedNeeds: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Assistance need IDs from: finding_lift, avoid_stairs, finding_platform, ticket_instructions, finding_staff, accessible_navigation, language_barrier.',
        },
        customNote: {
          type: Type.STRING,
          description: 'Short plain request note for station staff.',
        },
      },
    },
  },
  {
    name: 'prepareAccessibilityReport',
    description:
      'Draft a passenger-review station accessibility issue report from an attached photograph and confirmed station.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        stationId: { type: Type.STRING, description: 'Confirmed Pune Metro station ID or name.' },
        description: { type: Type.STRING, description: 'Optional passenger note describing the issue.' },
      },
      required: ['stationId'],
    },
  },
  {
    name: 'getEmergencyGuidance',
    description:
      'Retrieve safety-reviewed emergency steps, verified official 112 helpline, and verified station info without inventing contacts, medical advice, or station facilities.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        message: {
          type: Type.STRING,
          description: 'Short description of what happened (e.g. "Someone has fallen", "I see smoke").',
        },
        category: {
          type: Type.STRING,
          description:
            'Optional category from: medical_help, personal_safety, lost_child, lost_belongings, fire_smoke, suspicious_item, accessibility_assistance, other_emergency.',
        },
        stationId: {
          type: Type.STRING,
          description: 'Optional current station ID or name if known.',
        },
      },
    },
  },
];

const stationArgSchema = z.object({
  stationId: z.string().trim().min(1).max(100),
});

const routePrefsArgSchema = z
  .object({
    avoidStairs: z.boolean().optional(),
    preferStepFree: z.boolean().optional(),
    minimizeWalking: z.boolean().optional(),
  })
  .optional();

const calculateRouteArgSchema = z.object({
  originId: z.string().trim().min(1).max(100),
  destinationId: z.string().trim().min(1).max(100),
  preferences: routePrefsArgSchema,
});

const recoverJourneyArgSchema = z.object({
  currentStationId: z.string().trim().min(1).max(100),
  destinationId: z.string().trim().min(1).max(100),
  preferences: routePrefsArgSchema,
});

const indoorRouteArgSchema = z.object({
  stationId: z.string().trim().min(1).max(100),
  startLocationId: z.string().trim().min(1).max(100),
  destinationLocationId: z.string().trim().min(1).max(100),
});

const optionalQuestionArgSchema = z.object({
  question: z.string().trim().max(500).optional(),
});

const assistanceCardArgSchema = z.object({
  selectedNeeds: z.array(z.string().trim()).max(7).optional(),
  customNote: z.string().trim().max(300).optional(),
});

const accessibilityReportArgSchema = z.object({
  stationId: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional(),
});

const emergencyGuidanceArgSchema = z.object({
  message: z.string().trim().max(400).optional(),
  category: z.enum(EMERGENCY_CATEGORY_IDS).optional(),
  situation: z.enum(EMERGENCY_SITUATION_IDS).optional(),
  stationId: z.string().trim().max(100).optional(),
});

export interface AsyncToolRuntime {
  timeoutMs?: number;
  signal?: AbortSignal;
  analyzeAttachedImage?: (question?: string) => Promise<{
    summary: string;
    visualAnalysis?: VisualNavigatorAnalysis;
    verifiedRefs: string[];
  }>;
  interpretAttachedAudio?: (question?: string) => Promise<{
    announcement: AnnouncementGuidance;
    verifiedRefs: string[];
  }>;
  createAssistanceCard?: (
    needs: AssistanceNeedId[],
    customNote?: string,
  ) => Promise<SmartAssistanceCardContent>;
  draftIssueReport?: (stationName: string, sourceRef: string, description?: string) => Promise<{
    summary: string;
    requiresPassengerReview: true;
  }>;
  hasAttachedImage?: boolean;
  hasAttachedAudio?: boolean;
}

export interface ExecutedToolResult {
  response: Record<string, unknown>;
  traceEvent: AiToolExecutionEvent;
  verifiedRefs: string[];
  routeResult?: DeterministicRouteResult;
  indoorRouteResult?: IndoorRouteResult;
  visualAnalysis?: VisualNavigatorAnalysis;
  announcementAnalysis?: AnnouncementGuidance;
  assistanceCard?: SmartAssistanceCardContent;
}

export interface TransitToolExecutorDeps {
  indoorRepo?: IndoorMapRepository;
  indoorEngine?: IndoorNavigationEngine;
  recoveryEngine?: RecoveryEngine;
  emergencyService?: EmergencyService;
}

export function buildToolCallSignature(rawToolName: string, rawArgs: unknown): string {
  const normalizedArgs =
    rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs)
      ? Object.keys(rawArgs as Record<string, unknown>)
          .sort()
          .reduce<Record<string, unknown>>((acc, key) => {
            acc[key] = (rawArgs as Record<string, unknown>)[key];
            return acc;
          }, {})
      : {};
  return `${rawToolName}:${JSON.stringify(normalizedArgs)}`;
}

async function runWithTimeout<T>(
  work: () => Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  if (signal?.aborted) {
    throw new Error('Tool execution cancelled.');
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work(),
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`Tool execution timed out after ${timeoutMs}ms.`)), timeoutMs);
        if (signal) {
          signal.addEventListener('abort', () => reject(new Error('Tool execution cancelled.')), { once: true });
        }
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export class TransitToolExecutor {
  private readonly repo: TransitRepository;
  private readonly routeEngine: RouteEngine;
  private readonly indoorRepo?: IndoorMapRepository;
  private readonly indoorEngine?: IndoorNavigationEngine;
  private readonly recoveryEngine?: RecoveryEngine;
  private readonly emergencyService: EmergencyService;

  constructor(
    repo: TransitRepository,
    routeEngine: RouteEngine,
    deps?: TransitToolExecutorDeps,
  ) {
    this.repo = repo;
    this.routeEngine = routeEngine;
    this.indoorRepo = deps?.indoorRepo;
    this.indoorEngine = deps?.indoorEngine;
    this.recoveryEngine = deps?.recoveryEngine;
    this.emergencyService = deps?.emergencyService ?? new EmergencyService(repo, deps?.indoorRepo);
  }

  public execute(
    rawToolName: string,
    rawArgs: unknown,
    context: PassengerMobilityContext,
  ): ExecutedToolResult {
    const started = Date.now();
    if (!ALLOWLISTED_TRANSIT_TOOLS.has(rawToolName as AiToolName)) {
      return {
        response: {
          ok: false,
          error: `Tool "${rawToolName}" is not allowlisted.`,
        },
        traceEvent: {
          toolName: 'getJourneyContext',
          argsSummary: { rejectedTool: rawToolName },
          status: 'error',
          attemptStatus: 'rejected',
          durationMs: Date.now() - started,
          sourceRefs: [],
          summary: `Blocked non-allowlisted tool request (${rawToolName}).`,
        },
        verifiedRefs: [],
      };
    }

    const toolName = rawToolName as AiToolName;

    try {
      if (toolName === 'getStationInfo') {
        const args = stationArgSchema.parse(rawArgs ?? {});
        const station = this.repo.resolveStation(args.stationId);
        if (!station) {
          return {
            response: {
              ok: false,
              error: `Station "${args.stationId}" was not found in the verified Pune Metro dataset.`,
            },
            traceEvent: {
              toolName,
              argsSummary: { stationId: args.stationId },
              status: 'error',
              attemptStatus: 'error',
              durationMs: Date.now() - started,
              sourceRefs: [],
              summary: `Station lookup failed for "${args.stationId}" (not in verified dataset).`,
            },
            verifiedRefs: [],
          };
        }
        const sourceRef = `pune-metro:station:${station.stationId}`;
        const neighbors = this.repo.getOperationalNeighbors(station.stationId);
        return {
          response: {
            ok: true,
            sourceRef,
            station,
            operationalNeighbors: neighbors,
          },
          traceEvent: {
            toolName,
            argsSummary: { stationId: station.stationId },
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: [sourceRef],
            summary: `Retrieved verified station info for ${station.name} (${station.operationalStatus}).`,
          },
          verifiedRefs: [sourceRef],
        };
      }

      if (toolName === 'getAccessibilityInfo') {
        const args = stationArgSchema.parse(rawArgs ?? {});
        const station = this.repo.resolveStation(args.stationId);
        if (!station) {
          return {
            response: {
              ok: false,
              error: `Station "${args.stationId}" was not found in the verified Pune Metro dataset.`,
            },
            traceEvent: {
              toolName,
              argsSummary: { stationId: args.stationId },
              status: 'error',
              attemptStatus: 'error',
              durationMs: Date.now() - started,
              sourceRefs: [],
              summary: `Accessibility lookup failed for "${args.stationId}" (not in verified dataset).`,
            },
            verifiedRefs: [],
          };
        }
        const sourceRef = `pune-metro:station:${station.stationId}`;
        return {
          response: {
            ok: true,
            sourceRef,
            stationId: station.stationId,
            name: station.name,
            operationalStatus: station.operationalStatus,
            documentedAccessibility: station.documentedAccessibility,
            sourceUrl: station.sourceUrl,
            verificationDate: station.verificationDate,
          },
          traceEvent: {
            toolName,
            argsSummary: { stationId: station.stationId },
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: [sourceRef],
            summary: `Retrieved documented accessibility data for ${station.name} (live status requires confirmation).`,
          },
          verifiedRefs: [sourceRef],
        };
      }

      if (toolName === 'getJourneyContext') {
        const sourceRef = 'pune-metro:context:passenger';
        return {
          response: {
            ok: true,
            sourceRef,
            context,
          },
          traceEvent: {
            toolName,
            argsSummary: {},
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: [sourceRef],
            summary: `Read passenger context (${context.profile}, ${context.language}, stage=${context.journey.journeyStage}).`,
          },
          verifiedRefs: [sourceRef],
        };
      }

      if (toolName === 'calculateRoute') {
        const args = calculateRouteArgSchema.parse(rawArgs ?? {});
        const route = this.routeEngine.calculateRoute(args.originId, args.destinationId, {
          avoidStairs: args.preferences?.avoidStairs ?? context.accessibility.avoidStairs,
          preferStepFree: args.preferences?.preferStepFree ?? context.accessibility.preferStepFree,
          minimizeWalking: args.preferences?.minimizeWalking ?? context.accessibility.minimizeWalking,
          wheelchairUser: context.accessibility.wheelchairUser,
          extraTransferTime: context.accessibility.extraTransferTime,
          staffAssistanceNeeded: context.accessibility.staffAssistanceNeeded,
        });
        return {
          response: {
            ok: route.reachable,
            route,
          },
          routeResult: route,
          traceEvent: {
            toolName,
            argsSummary: {
              originId: route.origin.stationId,
              destinationId: route.destination.stationId,
            },
            status: route.reachable ? 'ok' : 'error',
            attemptStatus: route.reachable ? 'ok' : 'error',
            durationMs: Date.now() - started,
            sourceRefs: [route.sourceRef],
            summary: route.reachable
              ? `Calculated route ${route.origin.name} → ${route.destination.name} (${route.totalStops} stops, ${route.interchangeCount} interchanges).`
              : `Route unavailable: ${route.reasonIfUnreachable ?? 'unreachable'}.`,
          },
          verifiedRefs: [route.sourceRef],
        };
      }

      if (toolName === 'recoverJourney') {
        const args = recoverJourneyArgSchema.parse(rawArgs ?? {});
        const route = this.routeEngine.calculateRoute(args.currentStationId, args.destinationId, {
          avoidStairs: args.preferences?.avoidStairs ?? context.accessibility.avoidStairs,
          preferStepFree: args.preferences?.preferStepFree ?? context.accessibility.preferStepFree,
          minimizeWalking: args.preferences?.minimizeWalking ?? context.accessibility.minimizeWalking,
          wheelchairUser: context.accessibility.wheelchairUser,
          extraTransferTime: context.accessibility.extraTransferTime,
          staffAssistanceNeeded: context.accessibility.staffAssistanceNeeded,
        });
        const recoverySummary = this.recoveryEngine
          ? this.recoveryEngine.buildRecoveryPlan({
              currentStationId: route.origin.stationId,
              destinationId: route.destination.stationId,
              scenario: 'missed_stop',
              context,
            }).recovery
          : undefined;
        const recoveryRef = route.sourceRef;
        return {
          response: {
            ok: route.reachable,
            recoveryRoute: route,
            ...(recoverySummary ? { recovery: recoverySummary } : {}),
          },
          routeResult: route,
          traceEvent: {
            toolName,
            argsSummary: {
              currentStationId: route.origin.stationId,
              destinationId: route.destination.stationId,
            },
            status: route.reachable ? 'ok' : 'error',
            attemptStatus: route.reachable ? 'ok' : 'error',
            durationMs: Date.now() - started,
            sourceRefs: [recoveryRef],
            summary: route.reachable
              ? `Computed recovery route ${route.origin.name} → ${route.destination.name} (${route.totalStops} stops).`
              : `Recovery route unavailable: ${route.reasonIfUnreachable ?? 'unreachable'}.`,
          },
          verifiedRefs: [recoveryRef],
        };
      }

      if (toolName === 'getDocumentedStationFacilities') {
        const args = stationArgSchema.parse(rawArgs ?? {});
        if (this.indoorRepo) {
          const facilitiesRes = this.indoorRepo.getStationFacilities(args.stationId);
          return {
            response: { ok: true, ...facilitiesRes },
            traceEvent: {
              toolName,
              argsSummary: { stationId: facilitiesRes.stationId },
              status: 'ok',
              attemptStatus: 'ok',
              durationMs: Date.now() - started,
              sourceRefs: [facilitiesRes.sourceReference],
              summary: `Checked indoor facility data for ${facilitiesRes.stationName} (indoor map: ${facilitiesRes.mapAvailability}).`,
            },
            verifiedRefs: [facilitiesRes.sourceReference],
          };
        }
        const station = this.repo.resolveStation(args.stationId);
        if (!station) {
          throw new Error(`Station "${args.stationId}" was not found in the verified Pune Metro dataset.`);
        }
        const sourceRef = `pune-metro:station:${station.stationId}`;
        return {
          response: {
            ok: true,
            stationId: station.stationId,
            stationName: station.name,
            mapAvailability: 'unavailable',
            accessibilityProperties: station.documentedAccessibility,
            liveConfirmationRequired: true,
            sourceReference: sourceRef,
          },
          traceEvent: {
            toolName,
            argsSummary: { stationId: station.stationId },
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: [sourceRef],
            summary: `Retrieved documented facility availability for ${station.name}.`,
          },
          verifiedRefs: [sourceRef],
        };
      }

      if (toolName === 'getIndoorNavigationRoute') {
        const args = indoorRouteArgSchema.parse(rawArgs ?? {});
        if (!this.indoorEngine) {
          throw new Error('Indoor navigation engine is not attached in this execution context.');
        }
        const indoorRoute = this.indoorEngine.calculateIndoorRoute({
          stationId: args.stationId,
          startLocationId: args.startLocationId,
          destinationLocationId: args.destinationLocationId,
          language: context.language,
          preferences: {
            avoidStairs: context.accessibility.avoidStairs,
            preferStepFree: context.accessibility.preferStepFree,
            minimizeWalking: context.accessibility.minimizeWalking,
          },
        });
        return {
          response: { ok: true, indoorRoute },
          indoorRouteResult: indoorRoute,
          traceEvent: {
            toolName,
            argsSummary: {
              stationId: indoorRoute.stationId,
              startLocationId: args.startLocationId,
              destinationLocationId: args.destinationLocationId,
            },
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: [indoorRoute.sourceReference],
            summary: `Computed indoor navigation route at ${indoorRoute.stationName} (${indoorRoute.steps.length} steps).`,
          },
          verifiedRefs: [indoorRoute.sourceReference],
        };
      }

      if (toolName === 'getEmergencyGuidance') {
        const args = emergencyGuidanceArgSchema.parse(rawArgs ?? {});
        const classified = args.message
          ? classifyEmergencyMessage(args.message)
          : {
              categoryId: (args.category ?? 'other_emergency') as EmergencyCategoryId,
              situationId: (args.situation ?? 'other_emergency') as EmergencySituationId,
            };
        const chosenCategory = args.category ?? classified.categoryId;
        const chosenSituation = args.situation ?? classified.situationId;
        const stationInput =
          args.stationId || context.journey.currentStationId || context.journey.currentStation;

        let info;
        try {
          info = this.emergencyService.getEmergencyInfo({
            category: chosenCategory,
            situation: chosenSituation,
            stationId: stationInput,
            language: context.language,
          });
        } catch {
          info = this.emergencyService.getEmergencyInfo({
            category: chosenCategory,
            situation: chosenSituation,
            unknownStation: true,
            language: context.language,
          });
        }

        const refs = info.stationInfo?.stationId
          ? [`pune-metro:station:${info.stationInfo.stationId}`]
          : [];

        return {
          response: {
            ok: true,
            category: info.category,
            situation: info.situation,
            title: info.guidance.title[context.language],
            immediateAction: info.guidance.immediateAction[context.language],
            steps: info.guidance.steps[context.language],
            doNotList: info.guidance.doNotList[context.language],
            contacts: info.contacts.map((c) => ({
              label: c.label[context.language],
              phoneNumber: c.phoneNumber,
              verified: c.verified,
              fallbackGuidance: c.fallbackGuidance[context.language],
            })),
            stationInfo: info.stationInfo,
            serviceDisclaimer: info.serviceDisclaimer,
          },
          traceEvent: {
            toolName,
            argsSummary: {
              category: info.category,
              situation: info.situation,
              ...(stationInput ? { stationId: stationInput } : {}),
            },
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: refs,
            summary: `Retrieved safety-reviewed emergency steps for "${info.situation}" and official 112 contact.`,
          },
          verifiedRefs: refs,
        };
      }

      throw new Error(`Tool "${toolName}" requires async multimodal execution.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid tool arguments.';
      const isValidation = err instanceof z.ZodError;
      return {
        response: {
          ok: false,
          error: msg,
        },
        traceEvent: {
          toolName,
          argsSummary:
            rawArgs && typeof rawArgs === 'object' ? (rawArgs as Record<string, unknown>) : {},
          status: 'error',
          attemptStatus: isValidation ? 'invalid_args' : 'error',
          durationMs: Date.now() - started,
          sourceRefs: [],
          summary: `Tool ${toolName} validation/execution failed: ${msg}`,
        },
        verifiedRefs: [],
      };
    }
  }

  public async executeAsync(
    rawToolName: string,
    rawArgs: unknown,
    context: PassengerMobilityContext,
    runtime: AsyncToolRuntime = {},
  ): Promise<ExecutedToolResult> {
    const started = Date.now();
    const timeoutMs = runtime.timeoutMs ?? 5_000;

    if (!ALLOWLISTED_TRANSIT_TOOLS.has(rawToolName as AiToolName)) {
      return this.execute(rawToolName, rawArgs, context);
    }

    const toolName = rawToolName as AiToolName;
    if (
      toolName !== 'analyzeMetroSign' &&
      toolName !== 'interpretMetroAnnouncement' &&
      toolName !== 'generateAssistanceCard' &&
      toolName !== 'prepareAccessibilityReport'
    ) {
      try {
        return await runWithTimeout(
          async () => this.execute(rawToolName, rawArgs, context),
          timeoutMs,
          runtime.signal,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Tool execution timed out.';
        return {
          response: { ok: false, error: msg },
          traceEvent: {
            toolName,
            argsSummary: rawArgs && typeof rawArgs === 'object' ? (rawArgs as Record<string, unknown>) : {},
            status: 'error',
            attemptStatus: msg.toLowerCase().includes('timed out') ? 'timeout' : 'error',
            durationMs: Date.now() - started,
            sourceRefs: [],
            summary: `${toolName} failed: ${msg}`,
          },
          verifiedRefs: [],
        };
      }
    }

    try {
      if (toolName === 'analyzeMetroSign') {
        const args = optionalQuestionArgSchema.parse(rawArgs ?? {});
        if (!runtime.hasAttachedImage || !runtime.analyzeAttachedImage) {
          return {
            response: {
              ok: false,
              missingInput: 'image',
              error: 'No station photograph was attached to this message. Ask the passenger to attach a photo.',
            },
            traceEvent: {
              toolName,
              argsSummary: args.question ? { question: args.question } : {},
              status: 'error',
              attemptStatus: 'error',
              durationMs: Date.now() - started,
              sourceRefs: [],
              summary: 'Visual analysis skipped: no photograph attached.',
            },
            verifiedRefs: [],
          };
        }
        const analyzed = await runWithTimeout(
          () => runtime.analyzeAttachedImage!(args.question),
          timeoutMs,
          runtime.signal,
        );
        return {
          response: {
            ok: true,
            summary: analyzed.summary,
            visualAnalysis: analyzed.visualAnalysis,
          },
          visualAnalysis: analyzed.visualAnalysis,
          traceEvent: {
            toolName,
            argsSummary: args.question ? { question: args.question } : {},
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: analyzed.verifiedRefs,
            summary: `Analyzed attached station photograph with OCR, arrow, and dataset verification.`,
          },
          verifiedRefs: analyzed.verifiedRefs,
        };
      }

      if (toolName === 'interpretMetroAnnouncement') {
        const args = optionalQuestionArgSchema.parse(rawArgs ?? {});
        if (!runtime.hasAttachedAudio || !runtime.interpretAttachedAudio) {
          return {
            response: {
              ok: false,
              missingInput: 'audio',
              error: 'No audio recording was attached. Ask the passenger to record or upload the station announcement.',
            },
            traceEvent: {
              toolName,
              argsSummary: args.question ? { question: args.question } : {},
              status: 'error',
              attemptStatus: 'error',
              durationMs: Date.now() - started,
              sourceRefs: [],
              summary: 'Announcement interpretation skipped: no audio clip attached.',
            },
            verifiedRefs: [],
          };
        }
        const interpreted = await runWithTimeout(
          () => runtime.interpretAttachedAudio!(args.question),
          timeoutMs,
          runtime.signal,
        );
        return {
          response: {
            ok: true,
            announcement: interpreted.announcement,
          },
          announcementAnalysis: interpreted.announcement,
          traceEvent: {
            toolName,
            argsSummary: args.question ? { question: args.question } : {},
            status: 'ok',
            attemptStatus: 'ok',
            durationMs: Date.now() - started,
            sourceRefs: interpreted.verifiedRefs,
            summary: `Interpreted attached station announcement (${interpreted.announcement.heardAudioLanguage}, clarity: ${interpreted.announcement.clarity}).`,
          },
          verifiedRefs: interpreted.verifiedRefs,
        };
      }

      if (toolName === 'generateAssistanceCard') {
        const args = assistanceCardArgSchema.parse(rawArgs ?? {});
        const validSet = new Set<string>(ASSISTANCE_NEED_IDS);
        let selectedNeeds = (args.selectedNeeds ?? []).filter((n): n is AssistanceNeedId =>
          validSet.has(n),
        );
        if (selectedNeeds.length === 0) {
          const derived: AssistanceNeedId[] = [];
          if (context.accessibility.preferStepFree) derived.push('accessible_navigation');
          if (context.accessibility.avoidStairs) derived.push('avoid_stairs', 'finding_lift');
          if (derived.length === 0) derived.push('finding_staff');
          selectedNeeds = derived;
        }
        if (runtime.createAssistanceCard) {
          const card = await runWithTimeout(
            () => runtime.createAssistanceCard!(selectedNeeds, args.customNote),
            timeoutMs,
            runtime.signal,
          );
          return {
            response: { ok: true, card },
            assistanceCard: card,
            traceEvent: {
              toolName,
              argsSummary: { selectedNeeds },
              status: 'ok',
              attemptStatus: 'ok',
              durationMs: Date.now() - started,
              sourceRefs: ['pune-metro:context:passenger'],
              summary: `Generated multilingual staff assistance card (${selectedNeeds.join(', ')}).`,
            },
            verifiedRefs: ['pune-metro:context:passenger'],
          };
        }
        return {
          response: {
            ok: false,
            error: 'Staff assistance card generator service is not attached.',
          },
          traceEvent: {
            toolName,
            argsSummary: { selectedNeeds },
            status: 'error',
            attemptStatus: 'error',
            durationMs: Date.now() - started,
            sourceRefs: [],
            summary: 'Assistance card generator service not available.',
          },
          verifiedRefs: [],
        };
      }

      // prepareAccessibilityReport
      const args = accessibilityReportArgSchema.parse(rawArgs ?? {});
      const station = this.repo.resolveStation(args.stationId);
      if (!station) {
        return {
          response: {
            ok: false,
            error: `Station "${args.stationId}" was not found in the verified Pune Metro dataset.`,
          },
          traceEvent: {
            toolName,
            argsSummary: { stationId: args.stationId },
            status: 'error',
            attemptStatus: 'error',
            durationMs: Date.now() - started,
            sourceRefs: [],
            summary: `Issue report station lookup failed for "${args.stationId}".`,
          },
          verifiedRefs: [],
        };
      }
      if (!runtime.hasAttachedImage || !runtime.draftIssueReport) {
        return {
          response: {
            ok: false,
            missingInput: 'image',
            error: 'Attach a photo of the station accessibility issue to draft a passenger-review report.',
          },
          traceEvent: {
            toolName,
            argsSummary: { stationId: station.stationId },
            status: 'error',
            attemptStatus: 'error',
            durationMs: Date.now() - started,
            sourceRefs: [],
            summary: 'Issue report drafting requires an attached photograph.',
          },
          verifiedRefs: [],
        };
      }
      const sourceRef = `pune-metro:station:${station.stationId}`;
      const report = await runWithTimeout(
        () => runtime.draftIssueReport!(station.name, sourceRef, args.description),
        timeoutMs,
        runtime.signal,
      );
      return {
        response: { ok: true, stationName: station.name, sourceRef, ...report },
        traceEvent: {
          toolName,
          argsSummary: { stationId: station.stationId },
          status: 'ok',
          attemptStatus: 'ok',
          durationMs: Date.now() - started,
          sourceRefs: [sourceRef],
          summary: `Drafted accessibility report for ${station.name} (awaiting passenger review).`,
        },
        verifiedRefs: [sourceRef],
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Tool execution error.';
      return {
        response: { ok: false, error: msg },
        traceEvent: {
          toolName,
          argsSummary: rawArgs && typeof rawArgs === 'object' ? (rawArgs as Record<string, unknown>) : {},
          status: 'error',
          attemptStatus: msg.toLowerCase().includes('timed out') ? 'timeout' : err instanceof z.ZodError ? 'invalid_args' : 'error',
          durationMs: Date.now() - started,
          sourceRefs: [],
          summary: `Tool ${toolName} failed: ${msg}`,
        },
        verifiedRefs: [],
      };
    }
  }
}
