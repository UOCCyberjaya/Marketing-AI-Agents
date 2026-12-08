// agents/index.js - empat ejen AI ikut flow:
// 01 Research -> 02 Marketing manager -> 03 Content -> (04 Content creator: manusia) -> 05 Ads -> (06 Owner: manusia)
import { ask, isDemo, langRule } from "../lib/claude.js";
import { readJSON, writeJSON, pushHistory, getProfile, getSettings, todayISO, newId } from "../lib/store.js";
import { researchSchema, planSchema, contentSchema, adsSchema } from "./schemas.js";
import { demoResearch, demoPlan, demoContent, demoAds } from "./demo.js";

const DAY_MS = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

function profileText(p) {
  return [
    `Jenama: ${p.brand || "(belum diisi)"}`,
    `Perniagaan: ${p.business || "(belum diisi)"}`,
    `Produk/servis: ${p.products || "(belum diisi)"}`,
    `Audiens sasaran: ${p.audience || "(belum diisi)"}`,
    `Lokasi: ${p.location}`,
    `Platform: ${(p.platforms || []).join(", ")}`,
    `Nada: ${p.tone}`,
    `USP: ${p.usp || "-"}`,
    `Bajet iklan bulanan: RM${p.monthlyAdsBudgetRM}`,
    `Nota pemilik: ${p.notes || "-"}`
  ].join("\n");
}

// Cipta item kelulusan Owner untuk keputusan besar (needs_owner atau >= bigBudgetRM)
function queueApprovals(fromAgent, decisions = [], extra = {}) {
  const settings = getSettings();
  const approvals = readJSON("approvals.json", []);
  let added = 0;
  for (const d of decisions) {
    const big = d.needs_owner || (Number(d.amount_rm) || 0) >= settings.bigBudgetRM;
    if (!big) continue;
    // elak item berganda: tajuk sama dari ejen sama yang masih menunggu
    if (approvals.some((x) => x.status === "pending" && x.agent === fromAgent && x.title === d.title)) continue;
    approvals.unshift({
      id: newId("ap"),
      agent: fromAgent,
      title: d.title,
      detail: d.detail,
      amount_rm: Number(d.amount_rm) || 0,
      status: "pending",
      createdAt: new Date().toISOString(),
      decidedAt: null,
      note: "",
      ...extra
    });
    added++;
  }
  writeJSON("approvals.json", approvals);
  return added;
}

function approvalsContext() {
  const ap = readJSON("approvals.json", []).slice(0, 20);
  if (!ap.length) return "Tiada keputusan Owner setakat ini.";
  return ap.map((a) => `- [${a.status.toUpperCase()}] ${a.title} (RM${a.amount_rm})${a.note ? " - nota Owner: " + a.note : ""}`).join("\n");
}

function recentMetrics(days = 14) {
  const cutoff = Date.now() - days * 86400000;
  return readJSON("metrics.json", []).filter((m) => new Date(m.date + "T00:00:00").getTime() >= cutoff);
}

// ---------------- 01 RESEARCH (Isnin pagi) ----------------
export async function runResearch() {
  const profile = getProfile();
  let data, usage = null, model = "demo", notes = "";
  if (isDemo()) {
    data = demoResearch(profile);
  } else {
    // Langkah 1: cari web (server tool web_search), hasil dalam teks bebas dengan sumber
    const search = await ask({
      system: `You are the Research agent for a small business marketing team in ${profile.location}. Today is ${todayISO()}. Use web search to find what is trending this week and what people are searching for, relevant to this business. Be concrete and recent. Cite the source (site name or URL) for every finding. ${langRule(profile.language)}`,
      user: `Business profile:\n${profileText(profile)}\n\nFind: (1) 4-6 current trends/formats on ${(profile.platforms || []).join(", ")} relevant to this business, (2) 5-8 search queries people type for this kind of product/service in ${profile.location}, (3) what competitors are doing, (4) opportunities for this week, (5) 5 hook lines, (6) things to avoid. Write organised notes with sources.`,
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 6 }],
      effort: "medium"
    });
    notes = search.text;
    usage = search.usage; model = search.model;
    // Langkah 2: susun nota menjadi JSON mengikut skema
    const structured = await ask({
      system: `Convert research notes into the required JSON. Keep every source. ${langRule(profile.language)}`,
      user: notes,
      schema: researchSchema,
      effort: "low"
    });
    data = structured.data;
    usage.input += structured.usage.input; usage.output += structured.usage.output;
  }
  const item = { id: newId("rs"), createdAt: new Date().toISOString(), model, usage, demo: isDemo(), data, notes };
  writeJSON("research.json", item);
  pushHistory("research-history.json", item);
  return item;
}

// ---------------- 02 MARKETING MANAGER (Isnin) ----------------
export async function runManager() {
  const profile = getProfile();
  const settings = getSettings();
  const research = readJSON("research.json", null);
  const lastPlan = readJSON("plan.json", null);
  const metrics = recentMetrics(14);
  let data, usage = null, model = "demo";
  if (isDemo()) {
    data = demoPlan(profile, research?.data);
  } else {
    const res = await ask({
      system: `You are the Marketing Manager agent. Each Monday you plan the week and write the brief for the Content agent and the Ads agent. Be specific, realistic for a small team with one content creator who films with a phone, and tie every idea to the research. Decisions costing RM${settings.bigBudgetRM} or more, or anything strategic (new channel, collaboration, big discount), go into big_decisions with needs_owner=true; the Owner approves from their phone. Respect previous Owner decisions. week_start must be an ISO date (the Monday of this week). The schedule must cover all 7 days (Isnin..Ahad). ${langRule(profile.language)}`,
      user: [
        `Today: ${todayISO()} (${DAY_MS[new Date().getDay()]})`,
        `Business profile:\n${profileText(profile)}`,
        `Weekly ads budget available: about RM${Math.round(profile.monthlyAdsBudgetRM / 4)}`,
        `Latest research (${research ? research.createdAt : "none"}):\n${research ? JSON.stringify(research.data, null, 1) : "No research yet - plan from the profile."}`,
        `Last week's plan:\n${lastPlan ? JSON.stringify(lastPlan.data, null, 1) : "None"}`,
        `Metrics last 14 days (entered by the team):\n${metrics.length ? JSON.stringify(metrics) : "None"}`,
        `Owner decisions so far:\n${approvalsContext()}`
      ].join("\n\n"),
      schema: planSchema,
      effort: "high"
    });
    data = res.data; usage = res.usage; model = res.model;
  }
  const item = { id: newId("pl"), createdAt: new Date().toISOString(), model, usage, demo: isDemo(), data };
  writeJSON("plan.json", item);
  pushHistory("plan-history.json", item);
  const decisions = [...(data.big_decisions || [])];
  if ((data.budget?.ads_rm || 0) >= settings.bigBudgetRM) {
    decisions.push({ title: "Bajet iklan minggu ini", detail: data.budget.note, amount_rm: data.budget.ads_rm, needs_owner: true });
  }
  item.approvalsAdded = queueApprovals("Marketing manager", decisions, { planId: item.id });
  return item;
}

// ---------------- 03 CONTENT (setiap hari) ----------------
export async function runContent(date = todayISO()) {
  const profile = getProfile();
  const plan = readJSON("plan.json", null);
  const research = readJSON("research.json", null);
  const recent = readJSON("content-index.json", []).slice(0, 6).map((d) => readJSON(`content/${d}.json`, null)).filter(Boolean);
  let data, usage = null, model = "demo";
  if (isDemo()) {
    data = demoContent(profile, plan?.data, date);
  } else {
    const dayName = DAY_MS[new Date(date + "T00:00:00").getDay()];
    const res = await ask({
      system: `You are the Content agent. Every day you prepare what the human content creator needs to film and post today: ready-to-paste captions, a numbered shot list (ids S1, S2, ...) that one person can film with a phone in under 45 minutes, and poster briefs for the designer/Canva. Follow the Marketing Manager's brief and today's slot in the weekly schedule. Do not repeat recent posts. Each shot needs a clear scene, shot type, duration in seconds, props, talent and practical notes. ${langRule(profile.language)}`,
      user: [
        `Date: ${date} (${dayName})`,
        `Business profile:\n${profileText(profile)}`,
        `Weekly plan and brief:\n${plan ? JSON.stringify(plan.data, null, 1) : "No plan yet - create a sensible day of content from the profile."}`,
        `Research hooks/trends:\n${research ? JSON.stringify({ hooks: research.data.hooks, trends: research.data.trends, avoid: research.data.avoid }) : "None"}`,
        `Recent content (avoid repeating):\n${recent.length ? recent.map((c) => `${c.data.date}: ${c.data.focus} | ${(c.data.posts || []).map((p) => p.hook).join(" / ")}`).join("\n") : "None"}`
      ].join("\n\n"),
      schema: contentSchema,
      effort: "medium"
    });
    data = res.data; usage = res.usage; model = res.model;
  }
  data.date = date;
  // Status rakaman diisi oleh Content creator (manusia) - kekalkan jika pakej hari ini dijana semula
  const prev = readJSON(`content/${date}.json`, null);
  const filmed = prev?.filmed || {};
  const item = { id: newId("ct"), createdAt: new Date().toISOString(), model, usage, demo: isDemo(), data, filmed, creatorNotes: prev?.creatorNotes || "" };
  writeJSON(`content/${date}.json`, item);
  const idx = readJSON("content-index.json", []).filter((d) => d !== date);
  idx.unshift(date); idx.sort().reverse();
  writeJSON("content-index.json", idx.slice(0, 90));
  return item;
}

// ---------------- 05 ADS (setiap 2 hari) ----------------
export async function runAds() {
  const profile = getProfile();
  const settings = getSettings();
  const plan = readJSON("plan.json", null);
  const metrics = recentMetrics(14);
  const lastAds = readJSON("ads.json", null);
  const packs = readJSON("content-index.json", []).slice(0, 7).map((d) => readJSON(`content/${d}.json`, null)).filter(Boolean);
  const filmedSummary = packs.map((c) => ({
    date: c.data.date,
    focus: c.data.focus,
    shots: (c.data.shot_list || []).map((s) => ({ id: `${c.data.date}/${s.id}`, scene: s.scene, filmed: !!c.filmed?.[s.id] })),
    hooks: (c.data.posts || []).map((p) => p.hook),
    creatorNotes: c.creatorNotes || ""
  }));
  let data, usage = null, model = "demo";
  if (isDemo()) {
    data = demoAds(profile, plan?.data, metrics);
  } else {
    const res = await ask({
      system: `You are the Ads agent. Every 2 days you (1) propose ad cuts built ONLY from footage the content creator has already marked as filmed (reference shots by their ids), with a short edit script, (2) check results from the metrics the team entered and say plainly what is working and what to stop, (3) recommend the budget for the next 2 days within the weekly ads budget. Anything RM${settings.bigBudgetRM} or more, or any budget increase beyond the weekly plan, goes to big_decisions with needs_owner=true for the Owner to approve from their phone. ${langRule(profile.language)}`,
      user: [
        `Today: ${todayISO()}`,
        `Business profile:\n${profileText(profile)}`,
        `Ads brief from the Marketing Manager:\n${plan ? plan.data.brief_for_ads + "\nWeekly ads budget: RM" + plan.data.budget.ads_rm : "No plan yet"}`,
        `Content packs & filmed status (last 7 days):\n${JSON.stringify(filmedSummary, null, 1)}`,
        `Metrics last 14 days (views, likes, comments, shares, spend_rm, leads per post/day):\n${metrics.length ? JSON.stringify(metrics) : "None entered yet"}`,
        `Previous ads run:\n${lastAds ? JSON.stringify(lastAds.data.results_check) : "None"}`,
        `Owner decisions so far:\n${approvalsContext()}`
      ].join("\n\n"),
      schema: adsSchema,
      effort: "medium"
    });
    data = res.data; usage = res.usage; model = res.model;
  }
  const item = { id: newId("ad"), createdAt: new Date().toISOString(), model, usage, demo: isDemo(), data };
  writeJSON("ads.json", item);
  pushHistory("ads-history.json", item);
  item.approvalsAdded = queueApprovals("Ads", data.big_decisions || [], { adsId: item.id });
  return item;
}

export const AGENTS = {
  research: { step: "01", name: "Research", run: runResearch },
  manager: { step: "02", name: "Marketing manager", run: runManager },
  content: { step: "03", name: "Content", run: (opts) => runContent(opts?.date) },
  ads: { step: "05", name: "Ads", run: runAds }
};
