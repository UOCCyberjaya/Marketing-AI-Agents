// prompts.js - penjana prompt untuk 5 ejen AI (Idea, Research, Manager, Content, Ads) (tanpa panggilan API).
// Pengguna menyalin prompt ke AI pilihan sendiri (Claude, ChatGPT, Gemini...) dan menampal jawapan JSON semula.
"use strict";
var DAY_NAMES = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];

var SCHEMAS = {
  ideas: '{"summary":"","trending":[{"platform":"","type":"","name":"","why_relevant":"","source":""}],"patterns":[{"pattern":"","evidence":"","source":""}],"ideas":[{"title":"","platform":"","format":"","hook":"","angle":"","why_it_works":"","inspired_by":""}],"hashtags":[""],"best_times":[""],"avoid":[""]}',
  research: '{"summary":"","trends":[{"title":"","why_it_matters":"","source":""}],"search_queries":[{"query":"","intent":""}],"competitor_moves":[""],"opportunities":[""],"hooks":[""],"avoid":[""]}',
  plan: '{"week_start":"YYYY-MM-DD","theme":"","goal":"","kpis":[{"name":"","target":""}],"pillars":[""],"schedule":[{"day":"","platform":"","format":"","idea":"","cta":""}],"budget":{"ads_rm":0,"note":""},"big_decisions":[{"title":"","detail":"","amount_rm":0,"needs_owner":true}],"brief_for_content":"","brief_for_ads":"","manager_note":""}',
  content: '{"date":"YYYY-MM-DD","focus":"","posts":[{"platform":"","format":"","hook":"","caption":"","hashtags":[""],"cta":"","best_time":""}],"shot_list":[{"id":"S1","scene":"","shot_type":"","duration_s":0,"props":"","talent":"","notes":""}],"video_scripts":[{"title":"","platform":"","length_s":0,"hook":"","scenes":[{"time":"0-3s","shot_id":"S1","visual":"","on_screen_text":"","voiceover":""}],"music":"","edit_notes":"","master_file":""}],"poster_briefs":[{"title":"","headline":"","subheadline":"","visual_direction":"","size":""}],"creator_tips":[""]}',
  ads: '{"ad_cuts":[{"name":"","source_shot_ids":["YYYY-MM-DD/S1"],"length_s":0,"hook":"","script":"","cta":"","platform":"","audience":""}],"results_check":{"summary":"","verdict":"","actions":[""]},"budget_recommendation":{"daily_rm":0,"total_rm":0,"reason":""},"big_decisions":[{"title":"","detail":"","amount_rm":0,"needs_owner":true}]}',
  segment: '[{"nama":"","...medan lain mengikut senarai di atas":""}]'
};

// Peraturan sensitif yang ditetapkan pasukan (2026-12-09): dimasukkan ke setiap prompt ejen melalui langRule().
var SENSITIVE_RULE = "SENSITIVE TOPIC RULE: Never use the SPM 2026 paper leak issue (isu kebocoran SPM 2026) as a selling point, hook, angle or reference in any form. Do not use any hashtag related to it (e.g. #SPM2026, #BocorSPM, #KebocoranSPM, #SPMBocor). Do not mock, satirise or criticise SPM candidates or KPM (Kementerian Pendidikan Malaysia). Candidates are under stress and the case is still under investigation: keep any mention of SPM students supportive, calm and respectful, and focus on next steps after SPM.";
function langRule(lang) { return langBase(lang) + " " + SENSITIVE_RULE; }
function langBase(lang) {
  if (lang === "en") return "Write all output in English.";
  if (lang === "mix") return "Write in natural Malaysian style: Bahasa Malaysia mixed with common English marketing terms, the way Malaysian brands post on social media.";
  return "Tulis semua output dalam Bahasa Malaysia yang semula jadi dan mudah difahami (istilah pemasaran Inggeris yang biasa boleh dikekalkan).";
}
function todayISO() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

// Penapis isu sensitif (peraturan SPM): post yang menyentuh isu kebocoran SPM 2026 tidak dijadikan idea
var SENSITIVE_RE = /bocor|kebocoran|\bleak|spm\s*2026|#spm\b/i;
// metaText: ringkasan data Instagram (halaman Idea Content, melalui Sambungan Meta) untuk dimasukkan ke prompt
function metaText(m, max) {
  if (!m || !m.items || !m.items.length) return "";
  var lab = { own: "our account", tag: "hashtag #", rival: "competitor @" };
  var items = m.items.filter(function (x) { return !SENSITIVE_RE.test(x.caption || ""); }).sort(function (a, b) { return b.score - a.score; }).slice(0, max || 25);
  var acc = (m.accounts || []).map(function (a) { return "@" + a.username + ": " + a.followers + " followers, " + a.posts + " posts, avg engagement " + a.avgEng + "/post"; });
  return "Fetched " + String(m.fetchedAt || "").slice(0, 16).replace("T", " ") + (m.acct && m.acct.igUser ? " (our account @" + m.acct.igUser + ", " + m.acct.followers + " followers)" : "") + "\n" +
    (acc.length ? "Competitor accounts:\n" + acc.join("\n") + "\n" : "") +
    "Top posts by engagement (likes + 3 x comments):\n" + items.map(function (x, i) {
      return (i + 1) + ". [" + (lab[x.src] || x.src) + (x.src === "own" ? "" : x.key) + "] " + x.type + ", " + (x.likes == null ? "likes hidden" : x.likes + " likes") + ", " + x.comments + " comments, " + String(x.ts).slice(0, 10) + " - " + String(x.caption || "").replace(/\s+/g, " ").slice(0, 180) + (x.url ? " (" + x.url + ")" : "");
    }).join("\n");
}
function profileText(p) {
  return [
    "Brand: " + (p.brand || "(not filled in)"),
    "Business: " + (p.business || "(not filled in)"),
    "Products/services: " + (p.products || "(not filled in)"),
    "Target audience: " + (p.audience || "(not filled in)"),
    "Location: " + (p.location || "Malaysia"),
    "Platforms: " + (p.platforms || []).join(", "),
    "Tone: " + (p.tone || "-"),
    "USP: " + (p.usp || "-"),
    "Monthly ads budget: RM" + (p.monthlyAdsBudgetRM || 0),
    "Owner notes: " + (p.notes || "-")
  ].join("\n");
}
function approvalsContext(decisions) {
  var ap = (decisions || []).slice(0, 20);
  if (!ap.length) return "No Owner decisions so far.";
  return ap.map(function (a) { return "- [" + String(a.status).toUpperCase() + "] " + a.title + " (RM" + (a.amount_rm || 0) + ")" + (a.note ? " - Owner note: " + a.note : ""); }).join("\n");
}
function assemble(system, user, schemaKey) {
  return "### ROLE AND RULES\n" + system + "\n\n### INPUT\n" + user +
    "\n\n### OUTPUT FORMAT\nReply with ONE valid JSON object only. No markdown code fences, no text before or after the JSON. Use exactly this structure (keep every key; use empty strings or empty arrays if unknown):\n" + SCHEMAS[schemaKey];
}
function jsonOf(x) { return JSON.stringify(x, null, 1); }

// ctx: {profile, res:{research,plan,content:{date:...},ads}, metrics, decisions, filmed, notes, bigBudgetRM}
var PROMPTS = {
  ideas: function (c) {
    var p = c.profile, data = metaText(c.meta, 30), r = c.res.ideas, q = c.ideaQ || {};
    var plats = (q.plats && q.plats.length ? q.plats : ["TikTok", "Instagram"]).join(" and ");
    var kws = String(q.kw || "").split(",").map(function (x) { return x.trim(); }).filter(function (x) { return x && !SENSITIVE_RE.test(x); });
    var sys = "You are the Content Ideas agent. Your job is only to find inspiration: what is trending right now on " + plats + " in Malaysia that this business could adapt. Use web search (if your tool has it) to find this week's trending formats, hashtags, sounds/songs, challenges and viral video styles on " + plats + " (for example TikTok Creative Center, TikTok/Instagram newsroom posts, Malaysian marketing and news sites), focusing on what students aged 16-20 and their parents watch. Cite the source (site name or URL) for every trend; if you cannot browse, say so in the summary and mark items as unverified. Use the team's own notes and any Instagram data as extra evidence. Never copy someone else's video: take the pattern (format, hook style, pacing, sound) and turn it into an original idea for our brand, audience and USP. Each idea must name its platform and be filmable by one content creator with a phone in under 45 minutes. " + langRule(p.language);
    var user = [
      "Today: " + todayISO(),
      "Business profile:\n" + profileText(p),
      "Platforms to search: " + plats,
      "Keywords / hashtags the team is interested in: " + (kws.length ? kws.join(", ") : "none - choose relevant ones yourself"),
      "Ideas the team found while browsing (links, hooks, sounds):\n" + (String(c.ideaNotes || "").trim() || "None"),
      "Instagram data (optional, Meta Graph API):\n" + (data || "None"),
      "Previous ideas (do not repeat):\n" + (r && r.data ? (r.data.ideas || []).map(function (x) { return "- " + x.title; }).join("\n") : "None"),
      "Give 8-10 ideas across " + ((p.platforms || []).join(", ") || "TikTok, Instagram, Facebook") + "."
    ].join("\n\n");
    return assemble(sys, user, "ideas");
  },
  research: function (c) {
    var p = c.profile;
    var sys = "You are the Research agent for a small business marketing team in " + (p.location || "Malaysia") + ". Today is " + todayISO() + ". Use web search (if your tool has it) to find what is trending this week and what people are searching for, relevant to this business. Be concrete and recent. Cite the source (site name or URL) for every finding. If you cannot browse the web, say so in the summary and base your answer on what you know, marking items as unverified. " + langRule(p.language);
    var user = "Business profile:\n" + profileText(p) + "\n\nFind: (1) 4-6 current trends/formats on " + (p.platforms || []).join(", ") + " relevant to this business, (2) 5-8 search queries people type for this kind of product/service in " + (p.location || "Malaysia") + ", (3) what competitors are doing, (4) opportunities for this week, (5) 5 hook lines, (6) things to avoid." +
      (c.meta && c.meta.items ? "\n\nReal Instagram data (Meta Graph API) - use it as evidence for trends and competitor moves, citing the post URL:\n" + metaText(c.meta, 20) : "") +
      (c.res.ideas && c.res.ideas.data ? "\n\nContent ideas from the Ideas agent:\n" + jsonOf({ patterns: c.res.ideas.data.patterns, ideas: (c.res.ideas.data.ideas || []).map(function (x) { return x.title + " - " + x.hook; }) }) : "");
    return assemble(sys, user, "research");
  },
  plan: function (c) {
    var p = c.profile, r = c.res.research, last = c.res.plan, big = c.bigBudgetRM || 500;
    var m = recentMetrics(c.metrics, 14);
    var sys = "You are the Marketing Manager agent. Each Monday you plan the week and write the brief for the Content agent and the Ads agent. Be specific, realistic for a small team with one content creator who films with a phone, and tie every idea to the research. Decisions costing RM" + big + " or more, or anything strategic (new channel, collaboration, big discount), go into big_decisions with needs_owner=true; the Owner approves them. Respect previous Owner decisions. week_start must be an ISO date (the Monday of this week). The schedule must cover all 7 days (Isnin..Ahad). " + langRule(p.language);
    var user = [
      "Today: " + todayISO() + " (" + DAY_NAMES[new Date().getDay()] + ")",
      "Business profile:\n" + profileText(p),
      "Weekly ads budget available: about RM" + Math.round((p.monthlyAdsBudgetRM || 0) / 4),
      "Latest research (" + (r ? r.savedAt : "none") + "):\n" + (r && r.data ? jsonOf(r.data) : (r ? r.raw : "No research yet - plan from the profile.")),
      "Last week's plan:\n" + (last && last.data ? jsonOf(last.data) : "None"),
      "Metrics last 14 days (entered by the team):\n" + (m.length ? JSON.stringify(m) : "None"),
      "Owner decisions so far:\n" + approvalsContext(c.decisions)
    ].join("\n\n");
    return assemble(sys, user, "plan");
  },
  content: function (c) {
    var p = c.profile, date = c.date || todayISO(), plan = c.res.plan, r = c.res.research;
    var dayName = DAY_NAMES[new Date(date + "T00:00:00").getDay()];
    var recent = Object.keys(c.res.content || {}).sort().reverse().filter(function (d) { return d !== date; }).slice(0, 6).map(function (d) { var x = c.res.content[d]; return x && x.data ? d + ": " + (x.data.focus || "") + " | " + (x.data.posts || []).map(function (q) { return q.hook; }).join(" / ") : ""; }).filter(Boolean);
    var sys = "You are the Content agent. Every day you prepare what the human content creator needs to film and post today: ready-to-paste captions, a numbered shot list (ids S1, S2, ...) that one person can film with a phone in under 45 minutes, and poster briefs for the designer/Canva. Follow the Marketing Manager's brief and today's slot in the weekly schedule. Do not repeat recent posts. Each shot needs a clear scene, shot type, duration in seconds, props, talent and practical notes. For EVERY video post (TikTok, Reels, Shorts, Facebook video) also write a complete scene-by-scene video script in video_scripts that the creator can film and edit directly: time range per scene, the shot id it uses from the shot list, what is on screen, on-screen text (short, readable on a phone), the spoken line or voiceover in natural words, plus music mood and edit notes (cuts, subtitles, pacing). Scene times must add up to length_s. In master_file always instruct the creator to export and keep a clean master version WITHOUT subtitles and WITHOUT music as the original file; it will be reused the next day for Instagram Reels and Facebook with captions adapted on the posting day. " + langRule(p.language);
    var user = [
      "Date: " + date + " (" + dayName + ")",
      "Business profile:\n" + profileText(p),
      "Weekly plan and brief:\n" + (plan && plan.data ? jsonOf(plan.data) : "No plan yet - create a sensible day of content from the profile."),
      "Research hooks/trends:\n" + (r && r.data ? jsonOf({ hooks: r.data.hooks, trends: r.data.trends, avoid: r.data.avoid }) : "None"),
      "Content ideas from the Ideas agent (based on real Instagram posts):\n" + (c.res.ideas && c.res.ideas.data ? jsonOf({ patterns: c.res.ideas.data.patterns, ideas: c.res.ideas.data.ideas, hashtags: c.res.ideas.data.hashtags, best_times: c.res.ideas.data.best_times }) : "None"),
      "Recent content (avoid repeating):\n" + (recent.length ? recent.join("\n") : "None")
    ].join("\n\n");
    return assemble(sys, user, "content");
  },
  ads: function (c) {
    var p = c.profile, plan = c.res.plan, big = c.bigBudgetRM || 500;
    var m = recentMetrics(c.metrics, 14), lastAds = c.res.ads;
    var packs = Object.keys(c.res.content || {}).sort().reverse().slice(0, 7).map(function (d) {
      var x = c.res.content[d], fm = (c.filmed || {})[d] || {};
      if (!x || !x.data) return null;
      return { date: d, focus: x.data.focus, shots: (x.data.shot_list || []).map(function (s) { return { id: d + "/" + s.id, scene: s.scene, filmed: !!fm[s.id] }; }), hooks: (x.data.posts || []).map(function (q) { return q.hook; }), creatorNotes: (c.notes || {})[d] || "" };
    }).filter(Boolean);
    var sys = "You are the Ads agent. Every 2 days you (1) propose ad cuts built ONLY from footage the content creator has already marked as filmed (reference shots by their ids), with a short edit script, (2) check results from the metrics the team entered and say plainly what is working and what to stop, (3) recommend the budget for the next 2 days within the weekly ads budget. Anything RM" + big + " or more, or any budget increase beyond the weekly plan, goes to big_decisions with needs_owner=true for the Owner to approve. " + langRule(p.language);
    var user = [
      "Today: " + todayISO(),
      "Business profile:\n" + profileText(p),
      "Ads brief from the Marketing Manager:\n" + (plan && plan.data ? (plan.data.brief_for_ads || "") + "\nWeekly ads budget: RM" + ((plan.data.budget || {}).ads_rm || 0) : "No plan yet"),
      "Content packs & filmed status (last 7 days):\n" + jsonOf(packs),
      "Metrics last 14 days (views, likes, comments, shares, spend_rm, leads per post/day):\n" + (m.length ? JSON.stringify(m) : "None entered yet"),
      "Previous ads run:\n" + (lastAds && lastAds.data ? jsonOf(lastAds.data.results_check) : "None"),
      "Owner decisions so far:\n" + approvalsContext(c.decisions)
    ].join("\n\n");
    return assemble(sys, user, "ads");
  }
};

function recentMetrics(list, days) {
  var cutoff = Date.now() - days * 86400000;
  return (list || []).filter(function (m) { return new Date(m.date + "T00:00:00").getTime() >= cutoff; });
}

// Prompt carian rekod segmen (menggantikan "Cari dengan AI")
function segmentPrompt(kind, query, fields, lang) {
  var what = { sekolah: "schools (Malaysia)", sponsorship: "scholarships / loans / financial aid for university students that are currently open to apply", agensi: "government and private agencies related to education in Malaysia" }[kind] || kind;
  var sys = "You are a research assistant for the Corporate Marketing, Sponsorship & School team at Universiti Cyberjaya (Malaysia). Use web search (if your tool has it) and only list real, verifiable entries. Never invent phone numbers, emails or links: leave a field as an empty string if you are not sure. Put the official source URL in the field \"sumber\".";
  var user = "Find " + what + " matching this request: " + query + "\nReturn at most 15 entries.\nUse exactly these keys for every entry: " + fields.join(", ") + ", sumber.";
  return "### ROLE AND RULES\n" + sys + "\n\n### INPUT\n" + user + "\n\n### OUTPUT FORMAT\nReply with ONE valid JSON array only (no markdown code fences, no text before or after). Each element is an object with the keys above.";
}

// Ambil JSON dari jawapan AI (buang pagar kod / teks di sekeliling)
function parseAiJson(text, wantArray) {
  var s = String(text || "").trim();
  s = s.replace(/^```[a-zA-Z]*\s*/m, "").replace(/```\s*$/m, "");
  var a = s.indexOf(wantArray ? "[" : "{"), b = s.lastIndexOf(wantArray ? "]" : "}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}
