import { env } from '../../config/env.js';
import { ZONE_DEFAULTS } from '../../constants/zones.js';
import { getHabitatBounds, isZoneInsideBounds } from '../../utils/geometry.js';
import { runHabitatValidation } from '../validation/validationService.js';
import { calculateHabitatScore } from '../scoring/scoringService.js';
import { optimizeHabitatLayout } from '../optimization/optimizerService.js';

const AI_REQUEST_TIMEOUT_MS = 15000;
const CACHE_TTL_MS = 20000;
const MAX_CACHE_ENTRIES = 100;

const inFlightRequests = new Map();
const responseCache = new Map();

const SUPPORTED_ACTIONS = new Set([
  'MOVE_ZONE',
  'RESIZE_ZONE',
  'ROTATE_ZONE',
  'ADD_ZONE',
  'DELETE_ZONE',
  'CHANGE_ZONE_PROPERTIES',
  'SUGGEST_LAYOUT',
]);

export function clearAssistantCache() {
  inFlightRequests.clear();
  responseCache.clear();
}

export function getAIProviderStatus() {
  if (env.aiProvider === 'openai' && env.openaiApiKey) {
    return { configured: true, provider: 'openai', model: env.openaiModel };
  }
  if (env.groqApiKey) {
    return { configured: true, provider: 'groq', model: env.groqModel };
  }
  if (env.openaiApiKey) {
    return { configured: true, provider: 'openai', model: env.openaiModel };
  }
  return {
    configured: false,
    provider: 'deterministic-local',
    model: 'HabitatX Engineering Copilot v1',
  };
}

/**
 * Validates and applies structured AI actions onto a cloned zones array without touching MongoDB.
 */
export function applyValidatedActions(actions = [], layout, mission) {
  let zones = (layout.zones || []).map((z) => ({
    ...z,
    customProperties: z.customProperties ? { ...z.customProperties } : {},
  }));
  const bounds = getHabitatBounds(mission);
  const applied = [];
  const rejected = [];

  for (const act of actions) {
    if (!act || !SUPPORTED_ACTIONS.has(act.action)) {
      rejected.push({ action: act?.action || 'UNKNOWN', reason: 'Unsupported action type.' });
      continue;
    }

    if (act.action === 'SUGGEST_LAYOUT') {
      const opt = optimizeHabitatLayout({ ...layout, zones }, mission);
      zones = opt.proposedZones;
      applied.push({
        action: 'SUGGEST_LAYOUT',
        summary: `Optimized layout (${opt.originalScore} -> ${opt.optimizedScore})`,
      });
      continue;
    }

    if (act.action === 'ADD_ZONE') {
      const zType = act.zone?.type && ZONE_DEFAULTS[act.zone.type] ? act.zone.type : 'storage';
      const def = ZONE_DEFAULTS[zType];
      const newW = Math.max(0.5, Number(act.zone?.width || def.width));
      const newH = Math.max(0.5, Number(act.zone?.height || def.height));
      if (!Number.isFinite(newW) || !Number.isFinite(newH)) {
        rejected.push({ action: 'ADD_ZONE', reason: 'Invalid zone dimensions.' });
        continue;
      }

      const newZone = {
        zoneId: `zone_ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        type: zType,
        name: String(act.zone?.name || `${zType} Bay`).slice(0, 80),
        x: Math.max(0, Math.min(bounds.width - newW, Number(act.zone?.x ?? 1))),
        y: Math.max(0, Math.min(bounds.height - newH, Number(act.zone?.y ?? 1))),
        width: Number(newW.toFixed(2)),
        height: Number(newH.toFixed(2)),
        rotation: 0,
        floor: 1,
        capacity: def.capacity,
        noiseLevel: def.noiseLevel,
        priority: def.priority,
        color: def.color,
        customProperties: { isOccupied: def.isOccupied },
      };
      newZone.area = Number((newZone.width * newZone.height).toFixed(2));
      newZone.volume = Number((newZone.area * bounds.ceilingHeight).toFixed(2));
      if (!isZoneInsideBounds(newZone, bounds)) {
        rejected.push({ action: 'ADD_ZONE', reason: 'New zone does not fit inside habitat bounds.' });
      } else {
        zones.push(newZone);
        applied.push({ action: 'ADD_ZONE', zoneId: newZone.zoneId, name: newZone.name });
      }
      continue;
    }

    const idx = zones.findIndex((z) => z.zoneId === act.zoneId);
    if (idx === -1) {
      rejected.push({ action: act.action, zoneId: act.zoneId, reason: 'Target zoneId not found.' });
      continue;
    }

    const target = { ...zones[idx] };

    if (act.action === 'MOVE_ZONE') {
      const nx = Number(act.position?.x);
      const ny = Number(act.position?.y);
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) {
        rejected.push({ action: 'MOVE_ZONE', zoneId: target.zoneId, reason: 'Invalid coordinates.' });
        continue;
      }
      target.x = Math.max(0, Math.min(bounds.width - target.width, Number(nx.toFixed(2))));
      target.y = Math.max(0, Math.min(bounds.height - target.height, Number(ny.toFixed(2))));
      if (!isZoneInsideBounds(target, bounds)) {
        rejected.push({ action: 'MOVE_ZONE', zoneId: target.zoneId, reason: 'Target position outside habitat hull.' });
        continue;
      }
      zones[idx] = target;
      applied.push({ action: 'MOVE_ZONE', zoneId: target.zoneId, position: { x: target.x, y: target.y } });
    } else if (act.action === 'RESIZE_ZONE') {
      const nw = Number(act.dimensions?.width ?? target.width);
      const nh = Number(act.dimensions?.height ?? target.height);
      if (!Number.isFinite(nw) || !Number.isFinite(nh) || nw < 0.5 || nh < 0.5) {
        rejected.push({ action: 'RESIZE_ZONE', zoneId: target.zoneId, reason: 'Invalid dimensions.' });
        continue;
      }
      target.width = Number(nw.toFixed(2));
      target.height = Number(nh.toFixed(2));
      target.x = Math.max(0, Math.min(bounds.width - target.width, target.x));
      target.y = Math.max(0, Math.min(bounds.height - target.height, target.y));
      if (!isZoneInsideBounds(target, bounds)) {
        rejected.push({
          action: 'RESIZE_ZONE',
          zoneId: target.zoneId,
          reason: 'Resized zone exceeds habitat hull bounds.',
        });
        continue;
      }
      target.area = Number((target.width * target.height).toFixed(2));
      target.volume = Number((target.area * bounds.ceilingHeight).toFixed(2));
      zones[idx] = target;
      applied.push({
        action: 'RESIZE_ZONE',
        zoneId: target.zoneId,
        dimensions: { width: target.width, height: target.height },
      });
    } else if (act.action === 'ROTATE_ZONE') {
      const nextRot = Number(act.rotation ?? ((target.rotation || 0) + 90)) % 360;
      if (!Number.isFinite(nextRot)) {
        rejected.push({ action: 'ROTATE_ZONE', zoneId: target.zoneId, reason: 'Invalid rotation angle.' });
        continue;
      }
      target.rotation = nextRot;
      if (!isZoneInsideBounds(target, bounds)) {
        rejected.push({
          action: 'ROTATE_ZONE',
          zoneId: target.zoneId,
          reason: 'Rotated zone extends outside habitat hull bounds.',
        });
        continue;
      }
      zones[idx] = target;
      applied.push({ action: 'ROTATE_ZONE', zoneId: target.zoneId, rotation: target.rotation });
    } else if (act.action === 'DELETE_ZONE') {
      zones.splice(idx, 1);
      applied.push({ action: 'DELETE_ZONE', zoneId: target.zoneId });
    } else if (act.action === 'CHANGE_ZONE_PROPERTIES') {
      const props = act.properties || {};
      if (props.name) target.name = String(props.name).slice(0, 80);
      if (props.noiseLevel !== undefined && Number.isFinite(Number(props.noiseLevel))) {
        target.noiseLevel = Math.max(0, Math.min(120, Number(props.noiseLevel)));
      }
      if (props.capacity !== undefined && Number.isFinite(Number(props.capacity))) {
        target.capacity = Math.max(0, Number(props.capacity));
      }
      if (props.acousticIsolation !== undefined && Number.isFinite(Number(props.acousticIsolation))) {
        target.customProperties = {
          ...(target.customProperties || {}),
          acousticIsolation: Math.max(0, Math.min(40, Number(props.acousticIsolation))),
        };
      }
      zones[idx] = target;
      applied.push({ action: 'CHANGE_ZONE_PROPERTIES', zoneId: target.zoneId });
    }
  }

  return { zones, applied, rejected };
}

function buildDeterministicAssistantResponse(prompt, context, language = 'en') {
  const { layout, mission, validation, score } = context;
  const q = prompt.toLowerCase();
  const zones = layout.zones || [];
  const bounds = getHabitatBounds(mission);
  const proposedActions = [];
  const lines = [];

  if ((q.includes('move') || q.includes('separate') || q.includes('shift')) && q.includes('exercise')) {
    const ex = zones.find((z) => z.type === 'exercise');
    const sl = zones.find((z) => z.type === 'sleeping');
    if (ex) {
      const targetX = sl && sl.x < bounds.width / 2 ? Math.max(0, bounds.width - ex.width - 0.5) : 0.5;
      const targetY = sl && sl.y < bounds.height / 2 ? Math.max(0, bounds.height - ex.height - 0.5) : 0.5;
      proposedActions.push({
        action: 'MOVE_ZONE',
        zoneId: ex.zoneId,
        position: { x: Number(targetX.toFixed(2)), y: Number(targetY.toFixed(2)) },
      });
      lines.push(
        `Proposed relocating "${ex.name}" to (${targetX.toFixed(1)}m, ${targetY.toFixed(1)}m) to maximize acoustic separation from sleeping quarters.`
      );
    }
  } else if (q.includes('optimize') || q.includes('better arrangement') || q.includes('rearrange')) {
    proposedActions.push({ action: 'SUGGEST_LAYOUT' });
    lines.push('Generated a constraint-optimized zone arrangement proposal. Review the score delta before applying.');
  } else if (q.includes('exit') || q.includes('evac') || q.includes('escape')) {
    const evac = validation.evacuationAnalysis;
    lines.push(
      `Evacuation Telemetry: ${evac.accessibleExits}/${evac.totalExits} exits accessible, ${evac.blockedExits} blocked.`
    );
    if (evac.unreachableZones.length > 0) {
      lines.push(`Unreachable occupied zones: ${evac.unreachableZones.join(', ')}.`);
    } else if (evac.totalExits > 0) {
      lines.push('All occupied zones currently have a verified graph path to an emergency exit.');
    }
  } else if (q.includes('storage') || q.includes('resource') || q.includes('days')) {
    const storageArea = zones
      .filter((z) => z.type === 'storage')
      .reduce((s, z) => s + z.width * z.height, 0);
    const durationFactor = mission.missionDuration >= 180 ? 1.25 : mission.missionDuration >= 90 ? 1.1 : 1.0;
    const reqStorage = ((mission.engineeringRequirements?.requiredStorageCapacity || 12) * durationFactor).toFixed(1);
    lines.push(
      `For ${mission.crewSize} crew over ${mission.missionDuration} days, current storage area is ${storageArea.toFixed(1)} m² against configured assumption ${reqStorage} m².`
    );
    if (storageArea < Number(reqStorage)) {
      lines.push('Recommendation: add or expand a Storage Bay to cover consumables and mission spares.');
    }
  } else if (q.includes('safety') || q.includes('conflict') || q.includes('improve') || q.includes('score')) {
    lines.push(
      `Current Overall Score: ${score.overallScore}/100 (Safety: ${score.categoryScores.safety}, Space: ${score.categoryScores.spaceEfficiency}, Separation: ${score.categoryScores.zoneSeparation}, Accessibility: ${score.categoryScores.accessibility}).`
    );
    if (validation.issues.length === 0) {
      lines.push('No active validation warnings or critical violations detected.');
    } else {
      lines.push(`Top ${Math.min(4, validation.issues.length)} issues:`);
      for (const issue of validation.issues.slice(0, 4)) {
        lines.push(`- [${issue.severity.toUpperCase()}] ${issue.description} -> ${issue.suggestedCorrection}`);
      }
    }
  } else {
    lines.push(
      `Habitat "${layout.layoutName}" (${mission.habitatShape}, ${bounds.width}×${bounds.height}m) has ${zones.length} zones and an overall engineering score of ${score.overallScore}/100.`
    );
    if (validation.issues.length > 0) {
      lines.push(`Primary issue: ${validation.issues[0].description}`);
    }
  }

  let reply = lines.join('\n');
  if (language === 'hi') {
    reply =
      `[हिंदी सारांश] कुल स्कोर: ${score.overallScore}/100 (सुरक्षा: ${score.categoryScores.safety}, स्थान दक्षता: ${score.categoryScores.spaceEfficiency}).\n` +
      reply;
  } else if (language === 'mr') {
    reply =
      `[मराठी सारांश] एकूण गुण: ${score.overallScore}/100 (सुरक्षा: ${score.categoryScores.safety}, जागा वापर: ${score.categoryScores.spaceEfficiency}).\n` +
      reply;
  }

  return { reply, proposedActions };
}

function parseAssistantActions(rawText) {
  let proposedActions = [];
  const match = rawText.match(/```actions\s*([\s\S]*?)```/i);
  if (match) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (Array.isArray(parsed)) proposedActions = parsed;
    } catch {
      // ignore malformed action block
    }
  }
  const cleanedReply = rawText.replace(/```actions[\s\S]*?```/gi, '').trim();
  return {
    reply: cleanedReply || rawText,
    proposedActions,
  };
}

async function fetchExternalCompletion({ endpoint, apiKey, model, systemPrompt, userContent, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (typeof timer.unref === 'function') timer.unref();

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_completion_tokens: 1024,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
    });

    if (!response.ok) {
      const err = new Error(`AI upstream HTTP ${response.status}`);
      err.status = response.status;
      throw err;
    }

    const json = await response.json();
    return json.choices?.[0]?.message?.content?.trim() || '';
  } finally {
    clearTimeout(timer);
  }
}

export async function generateAssistantReply({
  prompt,
  layout,
  mission,
  language = 'en',
  timeoutMs = AI_REQUEST_TIMEOUT_MS,
}) {
  const validation = runHabitatValidation(layout, mission);
  const score = calculateHabitatScore(validation);
  const providerInfo = getAIProviderStatus();

  const context = { layout, mission, validation, score };

  if (providerInfo.configured) {
    const compactContext = {
      mission: {
        name: mission.missionName,
        destination: mission.destination,
        crewSize: mission.crewSize,
        durationDays: mission.missionDuration,
        shape: mission.habitatShape,
        dimensions: mission.dimensions,
        requirements: mission.engineeringRequirements,
      },
      score,
      metrics: validation.metrics,
      evacuation: {
        totalExits: validation.evacuationAnalysis.totalExits,
        accessibleExits: validation.evacuationAnalysis.accessibleExits,
        blockedExits: validation.evacuationAnalysis.blockedExits,
        unreachableZones: validation.evacuationAnalysis.unreachableZones,
      },
      issues: validation.issues.slice(0, 12),
      zones: (layout.zones || []).map((z) => ({
        zoneId: z.zoneId,
        type: z.type,
        name: z.name,
        x: z.x,
        y: z.y,
        width: z.width,
        height: z.height,
        noiseLevel: z.noiseLevel,
      })),
    };

    const serializedContext = JSON.stringify(compactContext);
    const cacheKey = `${providerInfo.provider}:${providerInfo.model}:${language}:${prompt}:${serializedContext}`;

    if (env.nodeEnv !== 'test') {
      const cached = responseCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return { ...cached.value, score, validation };
      }
    }

    const langInstruction =
      language === 'hi'
        ? 'Respond in Hindi (Devanagari script) with clear engineering terms.'
        : language === 'mr'
          ? 'Respond in Marathi (Devanagari script) with clear engineering terms.'
          : 'Respond concisely in English.';

    const systemPrompt = `You are HabitatX Engineering Assistant. Analyze the provided space habitat JSON context.
${langInstruction}
Never invent measurements not in the context. If the user asks to modify the layout, include a JSON block fenced with \`\`\`actions ... \`\`\` containing an array of validated action objects from: MOVE_ZONE, RESIZE_ZONE, ROTATE_ZONE, ADD_ZONE, DELETE_ZONE, CHANGE_ZONE_PROPERTIES, SUGGEST_LAYOUT.`;

    const userContent = `CONTEXT:\n${serializedContext}\n\nUSER QUERY:\n${prompt}`;
    const endpoint =
      providerInfo.provider === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';
    const apiKey = providerInfo.provider === 'groq' ? env.groqApiKey : env.openaiApiKey;

    try {
      let pending = inFlightRequests.get(cacheKey);
      if (!pending) {
        pending = fetchExternalCompletion({
          endpoint,
          apiKey,
          model: providerInfo.model,
          systemPrompt,
          userContent,
          timeoutMs,
        }).finally(() => {
          inFlightRequests.delete(cacheKey);
        });
        inFlightRequests.set(cacheKey, pending);
      }

      const rawText = await pending;
      if (rawText) {
        const parsed = parseAssistantActions(rawText);
        const result = {
          reply: parsed.reply,
          proposedActions: parsed.proposedActions,
          provider: providerInfo.provider,
          model: providerInfo.model,
          score,
          validation,
        };
        if (env.nodeEnv !== 'test') {
          if (responseCache.size >= MAX_CACHE_ENTRIES) {
            const firstKey = responseCache.keys().next().value;
            responseCache.delete(firstKey);
          }
          responseCache.set(cacheKey, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
        }
        return result;
      }
    } catch {
      // Safe deterministic fallback on timeout, rate-limit (429), or upstream error
    }
  }

  const fallback = buildDeterministicAssistantResponse(prompt, context, language);
  return {
    reply: fallback.reply,
    proposedActions: fallback.proposedActions,
    provider: 'deterministic-local',
    model: 'HabitatX Engineering Copilot v1',
    score,
    validation,
  };
}
