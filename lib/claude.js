// lib/claude.js - pembalut Claude API (SDK rasmi @anthropic-ai/sdk)
// Semua ejen memanggil ask() di sini. Mod demo digunakan bila tiada kunci API.
import Anthropic from "@anthropic-ai/sdk";
import { getSettings } from "./store.js";

export function getApiKey() {
  return (process.env.ANTHROPIC_API_KEY || getSettings().apiKey || "").trim();
}
export function isDemo() {
  return process.env.DEMO === "1" || !getApiKey();
}
export function modelId() {
  return (process.env.CLAUDE_MODEL || getSettings().model || "claude-opus-5-5").trim();
}

let fallbackSupported = true; // dimatikan automatik jika API tolak parameter fallbacks

function textOf(message) {
  return message.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
}

function addUsage(total, u) {
  if (!u) return total;
  total.input += u.input_tokens || 0;
  total.output += u.output_tokens || 0;
  total.cacheRead += u.cache_read_input_tokens || 0;
  return total;
}

async function createMessage(client, params) {
  // Server-side refusal fallback (beta) dihidupkan secara lalai; jika API menolak, ulang tanpa fallback.
  if (fallbackSupported) {
    try {
      const stream = client.beta.messages.stream({
        ...params,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default"
      });
      return await stream.finalMessage();
    } catch (err) {
      if (err instanceof Anthropic.BadRequestError && /fallback|beta/i.test(err.message)) {
        fallbackSupported = false;
      } else {
        throw err;
      }
    }
  }
  const stream = client.messages.stream(params);
  return await stream.finalMessage();
}

/**
 * ask() - satu panggilan ke Claude.
 *  system   : arahan sistem (dicache)
 *  user     : teks pengguna
 *  schema   : JSON Schema -> structured output (output_config.format), dipulangkan sebagai objek
 *  tools    : contoh [{type:"web_search_20260209", name:"web_search", max_uses:6}]
 *  effort   : low | medium | high | xhigh | max
 */
export async function ask({ system, user, schema, tools, effort = "medium", maxTokens = 16000 }) {
  const client = new Anthropic({ apiKey: getApiKey() });
  const usage = { input: 0, output: 0, cacheRead: 0 };
  const messages = [{ role: "user", content: user }];
  const params = {
    model: modelId(),
    max_tokens: maxTokens,
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages,
    output_config: { effort }
  };
  if (schema) params.output_config.format = { type: "json_schema", schema };
  if (tools) params.tools = tools;

  let response;
  for (let i = 0; i < 8; i++) {
    response = await createMessage(client, params);
    addUsage(usage, response.usage);
    if (response.stop_reason === "pause_turn") {
      // Server tool (web search) berhenti rehat: hantar semula untuk sambung
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    break;
  }
  if (response.stop_reason === "refusal") {
    const d = response.stop_details;
    throw new Error("Claude menolak permintaan ini" + (d?.explanation ? ": " + d.explanation : ""));
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("Jawapan terpotong (max_tokens). Cuba lagi atau kurangkan skop.");
  }
  const text = textOf(response);
  let data = text;
  if (schema) {
    try {
      data = JSON.parse(text);
    } catch {
      const m = text.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Output bukan JSON yang sah");
      data = JSON.parse(m[0]);
    }
  }
  return { data, text, usage, model: response.model };
}

// Arahan bahasa output ikut profil
export function langRule(lang) {
  if (lang === "en") return "Write all output in English.";
  if (lang === "mix") return "Write in natural Malaysian style: Bahasa Malaysia mixed with common English marketing terms, the way Malaysian brands post on social media.";
  return "Tulis semua output dalam Bahasa Malaysia yang semula jadi dan mudah difahami (istilah pemasaran Inggeris yang biasa boleh dikekalkan).";
}
