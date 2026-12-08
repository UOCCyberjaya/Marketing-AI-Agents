// lib/runner.js - jalankan ejen di latar belakang + log larian (runs.json) + kunci supaya tak berlari serentak
import { readJSON, writeJSON, newId } from "./store.js";
import { AGENTS } from "../agents/index.js";

const running = new Map(); // agent -> runId

export function listRuns(limit = 40) {
  return readJSON("runs.json", []).slice(0, limit);
}

function saveRun(run) {
  const runs = readJSON("runs.json", []);
  const i = runs.findIndex((r) => r.id === run.id);
  if (i >= 0) runs[i] = run; else runs.unshift(run);
  writeJSON("runs.json", runs.slice(0, 200));
}

export function isRunning(agent) {
  return running.has(agent);
}

export function startRun(agent, opts = {}, trigger = "manual") {
  const def = AGENTS[agent];
  if (!def) throw new Error("Ejen tidak dikenali: " + agent);
  if (running.has(agent)) return { id: running.get(agent), already: true };
  const run = { id: newId("run"), agent, step: def.step, name: def.name, trigger, status: "running", startedAt: new Date().toISOString(), finishedAt: null, error: null, summary: "", usage: null, demo: false };
  running.set(agent, run.id);
  saveRun(run);
  (async () => {
    try {
      const item = await def.run(opts);
      run.status = "ok";
      run.demo = !!item.demo;
      run.usage = item.usage;
      run.summary = summarize(agent, item);
    } catch (err) {
      run.status = "error";
      run.error = err?.message || String(err);
      console.error(`[${def.name}]`, err);
    } finally {
      run.finishedAt = new Date().toISOString();
      running.delete(agent);
      saveRun(run);
      if (run.status === "ok" && opts.then) {
        // rantaian: contoh research -> manager
        try { startRun(opts.then, {}, trigger); } catch {}
      }
    }
  })();
  return { id: run.id };
}

function summarize(agent, item) {
  const d = item.data || {};
  if (agent === "research") return `${(d.trends || []).length} trend, ${(d.search_queries || []).length} carian, ${(d.hooks || []).length} hook`;
  if (agent === "manager") return `${d.theme || ""} - ${(d.schedule || []).length} slot, bajet RM${d.budget?.ads_rm ?? "-"}, ${item.approvalsAdded || 0} kelulusan`;
  if (agent === "content") return `${d.date}: ${(d.posts || []).length} pos, ${(d.shot_list || []).length} shot, ${(d.poster_briefs || []).length} poster`;
  if (agent === "ads") return `${(d.ad_cuts || []).length} potongan iklan, ${d.results_check?.verdict || ""}, ${item.approvalsAdded || 0} kelulusan`;
  return "selesai";
}
