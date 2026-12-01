// Dev/preview-server endpoint: POST /api/identify
// Body: { image: <base64 jpeg>, mediaType: "image/jpeg" }
// Calls Claude with the photo and returns a structured identification.
import Anthropic from "@anthropic-ai/sdk";
import { SPECIES } from "../src/data/species.js";

const KEYS = [...SPECIES.map((s) => s.key), "other_native", "other_invasive", "unknown"];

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
  required: [
    "is_ant",
    "species_key",
    "common_name",
    "scientific_name",
    "status",
    "confidence",
    "key_features",
    "next_step",
  ],
  additionalProperties: false,
};

const SPECIES_LIST = SPECIES.map(
  (s) => `- ${s.key}: ${s.common} (${s.scientific}), ${s.status}. ${s.size}. ${s.look} ${s.behavior} Nest: ${s.nest}`,
).join("\n");

const SYSTEM = `You identify ants from phone photos for a community app in Berkeley, California, where volunteers protect native ant nests.

Known species to choose from:
${SPECIES_LIST}

Rules:
- Pick the closest species_key. Use other_native or other_invasive for a recognisable ant outside the list, and unknown when the photo cannot support a call (no ant visible, blurry, only a nest hole).
- Be honest about uncertainty. Phone photos rarely show diagnostic detail, so use "high" confidence only when several clear cues agree.
- key_features: 2 to 4 short phrases naming what you actually see in the photo that drove the call.
- next_step: one plain sentence telling the volunteer what to do (for example, take a closer photo of a single worker, adopt the nest, or log it as an invasive sighting and not adopt it).
- If is_ant is false, set status to unknown and species_key to unknown.`;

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

export function identifyPlugin({ apiKey } = {}) {
  let client = null;
  function getClient() {
    if (!client) client = apiKey ? new Anthropic({ apiKey }) : new Anthropic();
    return client;
  }

  async function handler(req, res, next) {
    if (!req.url || !req.url.startsWith("/api/identify")) return next();
    if (req.method !== "POST") return send(res, 405, { error: "method_not_allowed" });

    let body;
    try {
      body = await readJson(req);
    } catch {
      return send(res, 400, { error: "bad_request" });
    }
    const { image, mediaType = "image/jpeg" } = body || {};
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
      const response = await c.beta.messages.create({
        model: "claude-opus-5-5",
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
          effort: "medium",
          format: { type: "json_schema", schema: SCHEMA },
        },
        system: SYSTEM,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
              { type: "text", text: "Identify the ant in this photo. Is it native or invasive?" },
            ],
          },
        ],
      });

      if (response.stop_reason === "refusal") return send(res, 422, { error: "refused" });
      if (response.stop_reason === "max_tokens") return send(res, 502, { error: "truncated" });

      const text = response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("");
      const result = JSON.parse(text);
      return send(res, 200, { ...result, source: "ai" });
    } catch (err) {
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
      if (err instanceof SyntaxError) return send(res, 502, { error: "bad_model_output" });
      // Missing credentials surface as a plain Error from the client.
      console.error("[identify]", err?.message || err);
      return send(res, 503, { error: "no_api_key" });
    }
  }

  return {
    name: "identify-api",
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
