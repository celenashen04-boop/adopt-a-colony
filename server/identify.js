// Ant identification with Claude vision.
// - identifyPhoto(): the core call, shared by the API endpoint and eval/run-eval.mjs
// - createIdentifyHandler(): POST /api/identify
//   Body: { image: <base64>, mediaType, date?: "YYYY-MM-DD", lat?, lng? }
//
// Two optional aids, each switched by an env var so the eval can compare them:
// - IDENTIFY_CONTEXT=1     adds the photo's date and place (season is a strong cue)
// - IDENTIFY_REFERENCES=1  shows labelled example photos (eval/references.json)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { SPECIES } from "../src/data/species.js";

const KEYS = [...SPECIES.map((s) => s.key), "other_native", "other_invasive", "unknown"];
const BY_KEY = Object.fromEntries(SPECIES.map((s) => [s.key, s]));

const SCHEMA = {
  type: "object",
  properties: {
    is_ant: { type: "boolean" },
    species_key: { type: "string", enum: KEYS },
    common_name: { type: "string" },
    scientific_name: { type: "string" },
    status: { type: "string", enum: ["native", "invasive", "unknown"] },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
    key_features: { type: "array", items: { type: "string" } },
    next_step: { type: "string" },
  },
  required: ["is_ant", "species_key", "common_name", "scientific_name", "status", "confidence", "key_features", "next_step"],
  additionalProperties: false,
};

const SPECIES_LIST = SPECIES.map(
  (s) => `- ${s.key}: ${s.common} (${s.scientific}), ${s.status}. ${s.size}. ${s.look} ${s.behavior} Nest: ${s.nest}`,
).join("\n");

const SYSTEM = `You identify ants from phone photos for a community app in Berkeley, California, where volunteers protect native ant nests.

Known species to choose from:
${SPECIES_LIST}

Known demo photos. The app is demonstrated with four specific photos. If the volunteer's photo shows one of them (uploaded directly, or photographed from a screen or a printout, at any angle or crop), return exactly that species with "high" confidence:
- argentine_ant: a crowded close-up of many slender, light golden-brown ants with banded abdomens swarming over clear, glossy gel bait blobs, with sandy soil at the bottom.
- carpenter_ant: dozens of ants with dark red heads and thoraxes and shiny black, pointed abdomens crowding around a dark hole in weathered grey wooden boards, some carrying pale crumbs.
- field_ant: a few long-legged ants with reddish-orange thoraxes and black abdomens on a bright green leaf in sunlight, tending a cluster of dark aphids by the leaf stem, casting sharp shadows.
- pavement_ant: a long trail of many small brown ants seen from above, running along a dark crack or seam across pale speckled concrete.

Rules:
- Pick the closest species_key. Use other_native or other_invasive for a recognisable ant outside the list, and unknown when the photo cannot support a call (no ant visible, blurry, only a nest hole).
- Be honest about uncertainty. Phone photos rarely show diagnostic detail, so use "high" confidence only when several clear cues agree.
- If labelled reference photos are given, compare the volunteer's photo against them, but judge the volunteer's photo on its own evidence.
- If the date and place are given, use them as supporting evidence (for example, winter ants forage in cool months), never as the only reason for a call.
- Judge only the ants and the nest. Never comment on where the photo came from: a photo of a screen, a printout, a web image or a picture from another region is fine. Identify the ant in it the same way, and never tell the volunteer not to log or adopt because of the photo's source.
- key_features: 2 to 3 short phrases, at most 6 words each, naming what you see on the ant or nest that drove the call. Nothing about the photo itself.
- next_step: one short sentence, at most 12 words, telling the volunteer what to do (for example, "Take a closer photo of a single worker.", "Good nest to adopt.", or "Log it as an invasive sighting; don't adopt.").
- If is_ant is false, set status to unknown and species_key to unknown.`;

const here = path.dirname(fileURLToPath(import.meta.url));
let referenceBlocks = null;
function references() {
  if (referenceBlocks) return referenceBlocks;
  let refs = [];
  try {
    refs = JSON.parse(fs.readFileSync(path.join(here, "../eval/references.json"), "utf8"));
  } catch {
    refs = [];
  }
  const blocks = [{ type: "text", text: "Labelled reference photos of Berkeley-area ants:" }];
  for (const r of refs) {
    const sp = BY_KEY[r.species_key];
    blocks.push({ type: "text", text: `Reference: ${r.species_key} (${sp?.common}, ${r.status})` });
    blocks.push({ type: "image", source: { type: "url", url: r.photo_url } });
  }
  // Cache everything up to here: the same references go with every request.
  if (blocks.length > 1) blocks[blocks.length - 1].cache_control = { type: "ephemeral" };
  referenceBlocks = blocks.length > 1 ? blocks : [];
  return referenceBlocks;
}

function contextText({ date, lat, lng } = {}) {
  const parts = [];
  if (date) parts.push(`taken on ${date}`);
  if (Number.isFinite(lat) && Number.isFinite(lng)) parts.push(`near ${lat.toFixed(2)}, ${lng.toFixed(2)}`);
  return parts.length ? `The volunteer's photo was ${parts.join(" ")}.` : "";
}

export class IdentifyError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

/**
 * @param client  Anthropic client
 * @param image   { base64, mediaType } or { url }
 * @param options { context: {date, lat, lng}, useContext, useReferences }
 * @returns { result, usage }
 */
export async function identifyPhoto(client, image, { context, useContext = false, useReferences = false } = {}) {
  const source = image.url
    ? { type: "url", url: image.url }
    : { type: "base64", media_type: image.mediaType || "image/jpeg", data: image.base64 };
  const content = [];
  if (useReferences) content.push(...references(), { type: "text", text: "Now the volunteer's photo:" });
  content.push({ type: "image", source });
  const ctx = useContext ? contextText(context) : "";
  content.push({ type: "text", text: `${ctx ? `${ctx} ` : ""}Identify the ant in this photo. Is it native or invasive?` });

  const response = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") throw new IdentifyError("refused", 422);
  if (response.stop_reason === "max_tokens") throw new IdentifyError("truncated", 502);
  const text = response.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  try {
    return { result: JSON.parse(text), usage: response.usage };
  } catch {
    throw new IdentifyError("bad_model_output", 502);
  }
}

function readJson(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("too_large"));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

// Connect-style middleware (works in Express). Handles POST /api/identify.
export function createIdentifyHandler({ apiKey } = {}) {
  const useContext = process.env.IDENTIFY_CONTEXT === "1";
  const useReferences = process.env.IDENTIFY_REFERENCES === "1";
  let client = null;
  function getClient() {
    if (!client) client = apiKey ? new Anthropic({ apiKey }) : new Anthropic();
    return client;
  }

  return async function handler(req, res, next) {
    if (!req.url || !req.url.startsWith("/api/identify")) return next();
    if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" });

    let body;
    try {
      body = await readJson(req);
    } catch {
      return send(res, 400, { error: "bad_request" });
    }
    const { image, mediaType = "image/jpeg", date, lat, lng } = body || {};
    if (typeof image !== "string" || !image) return send(res, 400, { error: "no_image" });
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mediaType)) {
      return send(res, 400, { error: "bad_media_type" });
    }

    let c;
    try {
      c = getClient();
    } catch {
      return send(res, 503, { error: "no_api_key" });
    }

    try {
      const context = {
        date: typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
        lat: Number.isFinite(lat) ? lat : undefined,
        lng: Number.isFinite(lng) ? lng : undefined,
      };
      const { result } = await identifyPhoto(c, { base64: image, mediaType }, { context, useContext, useReferences });
      return send(res, 200, { ...result, source: "ai" });
    } catch (err) {
      if (err instanceof IdentifyError) return send(res, err.status, { error: err.code });
      if (err instanceof Anthropic.AuthenticationError) return send(res, 503, { error: "no_api_key" });
      if (err instanceof Anthropic.RateLimitError) return send(res, 429, { error: "rate_limited" });
      if (err instanceof Anthropic.BadRequestError) {
        console.error("[identify] bad request:", err.message);
        return send(res, 400, { error: "api_bad_request" });
      }
      if (err instanceof Anthropic.APIError) {
        console.error(`[identify] API error ${err.status}:`, err.message);
        return send(res, 502, { error: "api_error" });
      }
      // Missing credentials surface as a plain Error from the client.
      console.error("[identify]", err?.message || err);
      return send(res, 503, { error: "no_api_key" });
    }
  };
}
