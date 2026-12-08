// server.js - pelayan HTTP tempatan (tanpa framework). Static dari public/ + API JSON.
// Jalankan: node server.js  (atau Start.cmd). Buka http://localhost:8795 atau dari telefon http://<IP-laptop>:8795
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { readJSON, writeJSON, getProfile, getSettings, todayISO, DEFAULT_PROFILE } from "./lib/store.js";
import { isDemo, modelId, getApiKey } from "./lib/claude.js";
import { startRun, listRuns, isRunning } from "./lib/runner.js";
import { startScheduler, nextRuns, markRan } from "./lib/scheduler.js";

try { process.loadEnvFile(); } catch {}
const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, "public");
const PORT = Number(process.env.PORT) || 8795;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };

function lanUrls() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const n of list || []) if (n.family === "IPv4" && !n.internal) out.push(`http://${n.address}:${PORT}`);
  }
  return out;
}

function send(res, code, body, type = "application/json") {
  const data = type.startsWith("application/json") ? JSON.stringify(body) : body;
  res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let s = "";
    req.on("data", (c) => { s += c; if (s.length > 2e6) req.destroy(); });
    req.on("end", () => { try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(e); } });
    req.on("error", reject);
  });
}

function maskKey(k) {
  return k ? k.slice(0, 7) + "..." + k.slice(-4) : "";
}

// Keadaan penuh untuk UI (satu panggilan)
function fullState() {
  const settings = getSettings();
  const today = todayISO();
  const idx = readJSON("content-index.json", []);
  return {
    today,
    demo: isDemo(),
    model: modelId(),
    lanUrls: lanUrls(),
    profile: getProfile(),
    settings: { ...settings, apiKey: maskKey(getApiKey()), hasKey: !!getApiKey(), keyFromEnv: !!process.env.ANTHROPIC_API_KEY },
    research: readJSON("research.json", null),
    plan: readJSON("plan.json", null),
    content: readJSON(`content/${today}.json`, null) || (idx[0] ? readJSON(`content/${idx[0]}.json`, null) : null),
    contentDates: idx,
    ads: readJSON("ads.json", null),
    approvals: readJSON("approvals.json", []),
    metrics: readJSON("metrics.json", []).slice(-30).reverse(),
    runs: listRuns(40),
    running: Object.fromEntries(["research", "manager", "content", "ads"].map((a) => [a, isRunning(a)])),
    schedule: nextRuns()
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  try {
    // ---------- API ----------
    if (p.startsWith("/api/")) {
      // GET /api/state -> semua data untuk UI
      if (req.method === "GET" && p === "/api/state") return send(res, 200, fullState());
      // GET /api/content?date=YYYY-MM-DD -> pakej kandungan satu hari
      if (req.method === "GET" && p === "/api/content") {
        const d = url.searchParams.get("date") || todayISO();
        return send(res, 200, readJSON(`content/${d}.json`, null));
      }
      // GET /api/history/:kind -> research | plan | ads
      if (req.method === "GET" && p.startsWith("/api/history/")) {
        const kind = p.split("/")[3];
        if (!["research", "plan", "ads"].includes(kind)) return send(res, 404, { error: "not found" });
        return send(res, 200, readJSON(`${kind}-history.json`, []).map((h) => ({ id: h.id, createdAt: h.createdAt, demo: h.demo, data: h.data })));
      }
      // POST /api/profile -> simpan profil perniagaan
      if (req.method === "POST" && p === "/api/profile") {
        const body = await readBody(req);
        const prof = { ...getProfile(), ...body };
        if (typeof prof.platforms === "string") prof.platforms = prof.platforms.split(",").map((s) => s.trim()).filter(Boolean);
        prof.monthlyAdsBudgetRM = Number(prof.monthlyAdsBudgetRM) || DEFAULT_PROFILE.monthlyAdsBudgetRM;
        writeJSON("profile.json", prof);
        return send(res, 200, { ok: true, profile: prof });
      }
      // POST /api/settings -> kunci API, model, jadual, ambang kelulusan
      if (req.method === "POST" && p === "/api/settings") {
        const body = await readBody(req);
        const cur = readJSON("settings.json", {});
        const next = { ...cur, ...body, schedule: { ...(cur.schedule || {}), ...(body.schedule || {}) } };
        if (body.apiKey === undefined || body.apiKey === "") next.apiKey = cur.apiKey || ""; // kosong = kekalkan
        if (body.clearKey) next.apiKey = "";
        delete next.clearKey;
        if (next.bigBudgetRM !== undefined) next.bigBudgetRM = Number(next.bigBudgetRM) || 500;
        writeJSON("settings.json", next);
        return send(res, 200, { ok: true, demo: isDemo() });
      }
      // POST /api/run/:agent  {date?, then?} -> mula larian ejen di latar belakang
      if (req.method === "POST" && p.startsWith("/api/run/")) {
        const agent = p.split("/")[3];
        const body = await readBody(req);
        const r = startRun(agent, { date: body.date, then: body.then }, "manual");
        markRan(agent);
        return send(res, 200, { ok: true, ...r });
      }
      // POST /api/approvals/:id {status: approved|rejected, note}
      if (req.method === "POST" && p.startsWith("/api/approvals/")) {
        const id = p.split("/")[3];
        const body = await readBody(req);
        const list = readJSON("approvals.json", []);
        const a = list.find((x) => x.id === id);
        if (!a) return send(res, 404, { error: "tiada" });
        if (!["approved", "rejected", "pending"].includes(body.status)) return send(res, 400, { error: "status tidak sah" });
        a.status = body.status; a.note = body.note || a.note || ""; a.decidedAt = body.status === "pending" ? null : new Date().toISOString();
        writeJSON("approvals.json", list);
        return send(res, 200, { ok: true, approvals: list });
      }
      // POST /api/content/:date/shots {filmed:{S1:true,...}, creatorNotes}
      if (req.method === "POST" && /^\/api\/content\/[\d-]+\/shots$/.test(p)) {
        const date = p.split("/")[3];
        const body = await readBody(req);
        const pack = readJSON(`content/${date}.json`, null);
        if (!pack) return send(res, 404, { error: "tiada pakej untuk tarikh ini" });
        if (body.filmed) pack.filmed = { ...(pack.filmed || {}), ...body.filmed };
        if (body.creatorNotes !== undefined) pack.creatorNotes = String(body.creatorNotes);
        pack.updatedAt = new Date().toISOString();
        writeJSON(`content/${date}.json`, pack);
        return send(res, 200, { ok: true, pack });
      }
      // POST /api/metrics {date, platform, label, views, likes, comments, shares, spend_rm, leads}
      if (req.method === "POST" && p === "/api/metrics") {
        const b = await readBody(req);
        const list = readJSON("metrics.json", []);
        const num = (v) => (v === "" || v === undefined || v === null ? 0 : Number(v) || 0);
        list.push({ id: Date.now().toString(36), date: b.date || todayISO(), platform: b.platform || "", label: b.label || "", views: num(b.views), likes: num(b.likes), comments: num(b.comments), shares: num(b.shares), spend_rm: num(b.spend_rm), leads: num(b.leads), createdAt: new Date().toISOString() });
        writeJSON("metrics.json", list.slice(-500));
        return send(res, 200, { ok: true });
      }
      // DELETE /api/metrics/:id
      if (req.method === "DELETE" && p.startsWith("/api/metrics/")) {
        const id = p.split("/")[3];
        writeJSON("metrics.json", readJSON("metrics.json", []).filter((m) => m.id !== id));
        return send(res, 200, { ok: true });
      }
      return send(res, 404, { error: "not found" });
    }
    // ---------- Static ----------
    let file = p === "/" ? "/index.html" : p;
    file = path.normalize(path.join(PUBLIC, file));
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, "Not found", "text/plain");
    return send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] || "application/octet-stream");
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: err?.message || String(err) });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Marketing AI Agents berjalan: http://localhost:${PORT}`);
  for (const u of lanUrls()) console.log(`  Dari telefon (WiFi sama): ${u}`);
  console.log(isDemo() ? "MOD DEMO: tiada kunci API - output contoh sahaja. Masukkan kunci di Tetapan." : `Model: ${modelId()}`);
  startScheduler();
});
