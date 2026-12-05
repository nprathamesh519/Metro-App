import { Type, type FunctionDeclaration } from '@google/genai';
import { z } from 'zod';
import type {
  AiToolExecutionEvent,
  AiToolName,
  PassengerMobilityContext,
} from '../../../shared/types.js';
import type { RouteEngine } from './routeEngine.js';
import type { TransitRepository } from './transitRepository.js';

export const ALLOWLISTED_TRANSIT_TOOLS = new Set<AiToolName>([
  'getStationInfo',
  'calculateRoute',
  'getAccessibilityInfo',
  'getJourneyContext',
  'recoverJourney',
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

export interface ExecutedToolResult {
  response: Record<string, unknown>;
  traceEvent: AiToolExecutionEvent;
  verifiedRefs: string[];
}

export class TransitToolExecutor {
  private readonly repo: TransitRepository;
  private readonly routeEngine: RouteEngine;

  constructor(repo: TransitRepository, routeEngine: RouteEngine) {
    this.repo = repo;
    this.routeEngine = routeEngine;
  }

  public execute(
    rawToolName: string,
    rawArgs: unknown,
    context: PassengerMobilityContext,
  ): ExecutedToolResult {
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
        });
        return {
          response: {
            ok: route.reachable,
            route,
          },
          traceEvent: {
            toolName,
            argsSummary: {
              originId: route.origin.stationId,
              destinationId: route.destination.stationId,
            },
            status: route.reachable ? 'ok' : 'error',
            sourceRefs: [route.sourceRef],
            summary: route.reachable
              ? `Calculated route ${route.origin.name} → ${route.destination.name} (${route.totalStops} stops, ${route.interchangeCount} interchanges).`
              : `Route unavailable: ${route.reasonIfUnreachable ?? 'unreachable'}.`,
          },
          verifiedRefs: [route.sourceRef],
        };
      }

      // recoverJourney
      const args = recoverJourneyArgSchema.parse(rawArgs ?? {});
      const route = this.routeEngine.calculateRoute(args.currentStationId, args.destinationId, {
        avoidStairs: args.preferences?.avoidStairs ?? context.accessibility.avoidStairs,
        preferStepFree: args.preferences?.preferStepFree ?? context.accessibility.preferStepFree,
        minimizeWalking: args.preferences?.minimizeWalking ?? context.accessibility.minimizeWalking,
      });
      const recoveryRef = route.sourceRef;
      return {
        response: {
          ok: route.reachable,
          recoveryRoute: route,
        },
        traceEvent: {
          toolName,
          argsSummary: {
            currentStationId: route.origin.stationId,
            destinationId: route.destination.stationId,
          },
          status: route.reachable ? 'ok' : 'error',
          sourceRefs: [recoveryRef],
          summary: route.reachable
            ? `Computed recovery route ${route.origin.name} → ${route.destination.name} (${route.totalStops} stops).`
            : `Recovery route unavailable: ${route.reasonIfUnreachable ?? 'unreachable'}.`,
        },
        verifiedRefs: [recoveryRef],
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid tool arguments.';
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
          sourceRefs: [],
          summary: `Tool ${toolName} validation/execution failed: ${msg}`,
        },
        verifiedRefs: [],
      };
    }
  }
}
