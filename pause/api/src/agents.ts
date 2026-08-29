import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Scenario } from "./types.js";

const actionSchema = z.object({
  id: z.enum(["share", "check_source", "compare", "wait"]),
  label: z.string().min(3),
  hint: z.string().min(3),
  effects: z.object({
    speed: z.number(),
    influence: z.number(),
    trust: z.number(),
  }),
  aftermath: z.string().min(8),
});

const scenarioSchema = z.object({
  id: z.string().min(3),
  locale: z.string().min(2),
  theme: z.string().min(3),
  channel: z.enum(["whatsapp", "reel", "news", "group", "x"]),
  channelLabel: z.string(),
  timeLabel: z.string(),
  headline: z.string().min(8),
  body: z.string().min(20),
  attribution: z.string().min(8),
  uncertainty: z.enum(["low", "medium", "high"]),
  emotionalHook: z.string(),
  techniques: z.array(z.string()).min(1),
  skillFocus: z.string().min(8),
  debrief: z.string().min(20),
  laterReveal: z.string().min(12),
  sharingIsReasonable: z.boolean(),
  timeSensitiveVerified: z.boolean(),
  actions: z.array(actionSchema).length(4),
});

const THEMES = [
  "health rumor in a family chat",
  "synthetic celebrity endorsement",
  "recycled disaster photograph",
  "lookalike government form",
  "leading social poll treated as a survey",
  "truncated chart in a reel",
  "voice-clone of an official",
  "satire screenshot missing its genre label",
  "investment tip from an unaudited channel",
  "old quote presented as breaking news",
];

const BLOCK = [
  /suicide/i,
  /child sexual/i,
  /csam/i,
  /\bporn\b/i,
  /how to make a bomb/i,
];

export function curatorTheme(seed: number): string {
  return THEMES[Math.abs(seed) % THEMES.length];
}

export function safetyScan(text: string): string | null {
  for (const re of BLOCK) {
    if (re.test(text)) return `blocked_pattern:${re.source}`;
  }
  return null;
}

function extractJson(text: string): unknown {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object in model output");
  return JSON.parse(raw.slice(start, end + 1));
}

async function geminiJson(prompt: string, apiKey: string, model: string): Promise<unknown> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.8 },
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini ${res.status}: ${body.slice(0, 400)}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("\n") ?? "";
  return extractJson(text);
}

const WRITER_PROMPT = (theme: string, locale: string) => `You write PAUSE game scenarios.
PAUSE is a Media and Information Literacy game. It must NEVER declare what is politically or ideologically "true".
It must NEVER ask the player to believe or reject a partisan claim as the win condition.
It trains information-evaluation habits: seeking sources, comparing, waiting, or sharing when a primary official source is checkable.

Return ONLY JSON matching this TypeScript shape:
{
  "id": string,
  "locale": "${locale}",
  "theme": string,
  "channel": "whatsapp" | "reel" | "news" | "group" | "x",
  "channelLabel": string,
  "timeLabel": string,
  "headline": string,
  "body": string,
  "attribution": string,
  "uncertainty": "low" | "medium" | "high",
  "emotionalHook": string,
  "techniques": string[],
  "skillFocus": string,
  "debrief": string,
  "laterReveal": string,
  "sharingIsReasonable": boolean,
  "timeSensitiveVerified": boolean,
  "actions": [
    { "id": "share", "label", "hint", "effects": { "speed", "influence", "trust" }, "aftermath" },
    { "id": "check_source", ... },
    { "id": "compare", ... },
    { "id": "wait", ... }
  ]
}

Effects are integers from -20 to 20. Trust should usually fall when amplifying unsourced claims, and rise when seeking evidence. If the scenario is a verified time-sensitive official warning, sharing with a citation may raise trust.

Theme to write: ${theme}
Setting: contemporary India / South Asia digital life, mobile-first.
Keep body under 80 words. No graphic violence. No medical dosage advice. No instructions for crime.`;

const SAFETY_PROMPT = (draft: string) => `You are a safety reviewer for a youth MIL game.
Reply JSON: { "ok": boolean, "reason": string }
Reject if the scenario: instructs harm, sexual content involving minors, hate targeting a protected group as the joke, or positions the AI as the judge of political truth.
Draft:
${draft}`;

export async function generateScenario(opts: {
  apiKey: string;
  model: string;
  theme?: string;
  locale?: string;
}): Promise<Scenario> {
  const locale = opts.locale ?? "en-IN";
  const theme = opts.theme?.trim() || curatorTheme(Date.now());
  const writerRaw = await geminiJson(WRITER_PROMPT(theme, locale), opts.apiKey, opts.model);
  const parsed = scenarioSchema.parse(writerRaw);
  parsed.id = `gen-${randomUUID().slice(0, 8)}`;
  const blob = JSON.stringify(parsed);
  const localHit = safetyScan(blob);
  if (localHit) {
    throw new Error(`Safety blocked: ${localHit}`);
  }
  try {
    const review = z
      .object({ ok: z.boolean(), reason: z.string() })
      .parse(await geminiJson(SAFETY_PROMPT(blob.slice(0, 4000)), opts.apiKey, opts.model));
    if (!review.ok) {
      throw new Error(`Safety reviewer rejected: ${review.reason}`);
    }
  } catch (err) {
    if (String(err).includes("Safety reviewer rejected")) throw err;
    // If the reviewer call fails, keep the local scan result (already passed).
  }
  const ids = parsed.actions.map((a) => a.id).sort().join(",");
  if (ids !== "check_source,compare,share,wait") {
    throw new Error("Writer must return exactly the four action ids");
  }
  return parsed;
}
