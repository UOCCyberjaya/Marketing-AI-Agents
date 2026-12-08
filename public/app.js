// app.js - UI vanilla JS. Semua data dari GET /api/state; tindakan melalui POST /api/*
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let S = null;            // keadaan terkini dari pelayan
let view = location.hash.replace("#", "") || "flow";
let creatorDate = null;  // tarikh yang dibuka dalam tab Pencipta
let pollTimer = null;

// ---------- util ----------
function toast(msg, bad = false) {
  const t = $("#toast"); t.textContent = msg; t.className = "toast" + (bad ? " bad" : ""); t.hidden = false;
  clearTimeout(t._t); t._t = setTimeout(() => (t.hidden = true), 2600);
}
async function api(path, method = "GET", body) {
  const r = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
function fmtTime(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleDateString("ms-MY", { day: "2-digit", month: "short" }) + " " + d.toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit" });
}
function rm(n) { return "RM" + (Number(n) || 0).toLocaleString("ms-MY"); }
function lastRun(agent) { return (S.runs || []).find((r) => r.agent === agent); }
function copy(text) { navigator.clipboard?.writeText(text).then(() => toast("Disalin")).catch(() => toast("Tidak dapat salin", true)); }

// ---------- navigasi ----------
function show(v) {
  view = v; location.hash = v;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  document.querySelectorAll(".view").forEach((x) => x.classList.toggle("active", x.id === "view-" + v));
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$("#tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) show(b.dataset.view); });

// ---------- muat & poll ----------
async function load() {
  try {
    S = await api("/api/state");
    $("#demoBadge").hidden = !S.demo;
    $("#modelBadge").hidden = S.demo; $("#modelBadge").textContent = S.model;
    const pending = S.approvals.filter((a) => a.status === "pending").length;
    const ob = $("#ownerBadge"); ob.hidden = !pending; ob.textContent = pending;
    render();
  } catch (e) { toast("Tidak dapat hubungi pelayan: " + e.message, true); }
  const busy = S && Object.values(S.running).some(Boolean);
  clearTimeout(pollTimer); pollTimer = setTimeout(load, busy ? 4000 : 15000);
}
async function runAgent(agent, extra = {}) {
  try {
    const r = await api("/api/run/" + agent, "POST", extra);
    toast(r.already ? "Ejen sedang berjalan" : "Ejen dimulakan" + (S.demo ? " (demo)" : "") + "...");
    setTimeout(load, 600);
  } catch (e) { toast(e.message, true); }
}

// ---------- render utama ----------
function render() {
  if (!S) return;
  const fn = { flow: renderFlow, research: renderResearch, plan: renderPlan, content: renderContent, creator: renderCreator, ads: renderAds, owner: renderOwner, settings: renderSettings }[view];
  if (fn) fn();
}

function runStatus(agent) {
  const r = lastRun(agent);
  if (S.running[agent]) return `<span class="run">● Sedang berjalan...</span>`;
  if (!r) return `<span>Belum pernah dijalankan</span>`;
  if (r.status === "error") return `<span class="err">Ralat: ${esc(r.error)}</span>`;
  return `<b>✓</b> ${fmtTime(r.finishedAt)}${r.demo ? " (demo)" : ""} · ${esc(r.summary)}`;
}
function runBtn(agent, label = "Jalankan", cls = "primary") {
  const busy = S.running[agent];
  return `<button class="btn sm ${cls}" onclick="runAgent('${agent}')" ${busy ? "disabled" : ""}>${busy ? '<i class="spin"></i> Berjalan' : esc(label)}</button>`;
}
function metaLine(item) {
  if (!item) return "";
  return `<div class="small muted">Dijana ${fmtTime(item.createdAt)}${item.demo ? " · DEMO" : " · " + esc(item.model)}${item.usage ? ` · ${item.usage.input + item.usage.output} token` : ""}</div>`;
}
function copyBtn(text, label = "Salin") {
  return `<button class="btn sm" data-copy="${esc(text)}">${label}</button>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-copy]");
  if (b) copy(b.dataset.copy);
});

// 00 Papan flow (ikut gambar)
function renderFlow() {
  const pending = S.approvals.filter((a) => a.status === "pending").length;
  const todayPack = S.content && S.content.data.date === S.today ? S.content : null;
  const shots = todayPack ? todayPack.data.shot_list.length : 0;
  const filmed = todayPack ? Object.values(todayPack.filmed || {}).filter(Boolean).length : 0;
  const sc = S.schedule;
  const prof = S.profile.brand ? "" : `<div class="panel" style="border-color:#f3d9a4;background:var(--warn-soft)">Mula di sini: isi <a href="#settings" onclick="show('settings');return false;"><b>profil perniagaan</b></a> dahulu supaya ejen tahu jenama, produk dan audiens anda.${S.demo ? " Tiada kunci API lagi, jadi semua output adalah contoh (mod demo)." : ""}</div>`;
  $("#view-flow").innerHTML = `
    ${prof}
    <p class="flow-intro">${esc(S.profile.brand || "Perniagaan anda")} · ${S.today} · ${sc.autoRun ? "Penjadual automatik hidup" : "Penjadual automatik mati"}</p>
    <div class="board">
      <div class="step" data-a="1"><span class="num">01</span><div class="avatar">🤖</div><h3>Research</h3><span class="pill">AI</span>
        <p>Cari trend &amp; apa yang orang cari.</p>
        <div class="status">${runStatus("research")}</div>
        <div class="actions">${runBtn("research", "Jalankan")}<button class="btn sm" onclick="show('research')">Lihat</button></div>
        <div class="cad">Isnin pagi · ${esc(sc.research)}</div></div>
      <div class="step" data-a="2"><span class="num">02</span><div class="avatar">🧑‍💼</div><h3>Marketing manager</h3><span class="pill">AI</span>
        <p>Rancang minggu &amp; tulis brief.</p>
        <div class="status">${runStatus("manager")}</div>
        <div class="actions">${runBtn("manager", "Rancang minggu")}<button class="btn sm" onclick="show('plan')">Lihat</button></div>
        <div class="cad">Isnin · ${esc(sc.manager)}</div></div>
      <div class="step" data-a="3"><span class="num">03</span><div class="avatar">🎨</div><h3>Content</h3><span class="pill">AI</span>
        <p>Kapsyen, shot list, poster.</p>
        <div class="status">${runStatus("content")}</div>
        <div class="actions">${runBtn("content", "Jana hari ini")}<button class="btn sm" onclick="show('content')">Lihat</button></div>
        <div class="cad">Setiap hari · ${esc(sc.content)}</div></div>
      <div class="step human" data-a="4"><span class="num">04</span><div class="avatar">👤</div><h3>Content creator</h3><span class="pill human">Human</span>
        <p>Buka app, rakam ikut shot list.</p>
        <div class="status">${todayPack ? `${filmed}/${shots} shot dirakam hari ini` : "Tiada shot list hari ini lagi"}</div>
        <div class="actions"><button class="btn sm primary" onclick="show('creator')">Buka shot list</button></div>
        <div class="cad">Setiap hari</div></div>
      <div class="step" data-a="5"><span class="num">05</span><div class="avatar">📣</div><h3>Ads</h3><span class="pill">AI</span>
        <p>Potongan iklan siar, semak keputusan.</p>
        <div class="status">${runStatus("ads")}</div>
        <div class="actions">${runBtn("ads", "Semak iklan")}<button class="btn sm" onclick="show('ads')">Lihat</button></div>
        <div class="cad">Setiap 2 hari · ${esc(sc.ads)}</div></div>
      <div class="step owner" data-a="6"><span class="num">06</span><div class="avatar">👤</div><h3>Owner</h3><span class="pill you">You</span>
        <p>Luluskan perkara besar, dari telefon.</p>
        <div class="status">${pending ? `<b style="color:#9ae6b4">${pending}</b> menunggu kelulusan` : "Tiada yang menunggu"}</div>
        <div class="actions"><button class="btn sm light" onclick="show('owner')">Buka kelulusan</button></div>
        <div class="cad">Bila perlu</div></div>
    </div>
    <div class="panel">
      <div class="head"><h2>Jalankan semua</h2><div class="row">
        <button class="btn sm accent" onclick="runAgent('research',{then:'manager'})">Research → Manager</button>
        <button class="btn sm" onclick="runAgent('content')">Kandungan hari ini</button>
        <button class="btn sm" onclick="runAgent('ads')">Semak iklan</button></div></div>
      <h4>Log larian</h4>
      <ul class="list runs">${S.runs.slice(0, 8).map((r) => `<li><span class="t">${fmtTime(r.startedAt)}</span><span>${esc(r.step)} ${esc(r.name)}</span><span class="chip ${r.status === "ok" ? "ok" : r.status === "error" ? "bad" : "warn"}">${r.status === "running" ? "berjalan" : r.status === "ok" ? "siap" : "ralat"}</span><span class="muted">${esc(r.summary || r.error || "")}${r.usage ? ` · ${r.usage.input + r.usage.output} token` : ""}</span></li>`).join("") || '<li class="muted">Belum ada larian.</li>'}</ul>
    </div>`;
}

// 01 Research
function renderResearch() {
  const r = S.research;
  $("#view-research").innerHTML = `
    <div class="panel"><div class="head"><div><h2>01 · Research <span class="pill">AI</span></h2><div class="muted small">Isnin pagi · cari trend &amp; apa yang orang cari (web search)</div></div>${runBtn("research", "Jalankan research")}</div>
    <div class="status">${runStatus("research")}</div></div>
    ${!r ? '<div class="empty">Belum ada research. Tekan "Jalankan research".</div>' : `
    <div class="panel">${metaLine(r)}<p>${esc(r.data.summary)}</p>
      <h4>Trend minggu ini</h4><ul class="list">${r.data.trends.map((t) => `<li><b>${esc(t.title)}</b><div class="small">${esc(t.why_it_matters)}</div><div class="small muted">Sumber: ${esc(t.source)}</div></li>`).join("")}</ul>
      <h4>Apa orang cari</h4><div>${r.data.search_queries.map((q) => `<span class="chip">${esc(q.query)} <span class="muted">· ${esc(q.intent)}</span></span>`).join("")}</div>
      <h4>Pergerakan pesaing</h4><ul class="list">${r.data.competitor_moves.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      <h4>Peluang</h4><ul class="list">${r.data.opportunities.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      <h4>Hook dicadangkan</h4><ul class="list">${r.data.hooks.map((c) => `<li>"${esc(c)}" ${copyBtn(c)}</li>`).join("")}</ul>
      <h4>Elakkan</h4><ul class="list">${(r.data.avoid || []).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      ${r.notes ? `<details><summary>Nota carian web penuh</summary><pre class="raw">${esc(r.notes)}</pre></details>` : ""}
    </div>`}`;
}

// 02 Marketing manager
function renderPlan() {
  const p = S.plan;
  $("#view-plan").innerHTML = `
    <div class="panel"><div class="head"><div><h2>02 · Marketing manager <span class="pill">AI</span></h2><div class="muted small">Isnin · rancang minggu &amp; tulis brief untuk Content dan Ads</div></div>${runBtn("manager", "Rancang minggu ini")}</div>
    <div class="status">${runStatus("manager")}</div>${!S.research ? '<div class="small muted">Tip: jalankan Research dahulu supaya pelan berasaskan trend semasa.</div>' : ""}</div>
    ${!p ? '<div class="empty">Belum ada pelan mingguan.</div>' : `
    <div class="panel">${metaLine(p)}
      <h2 style="margin-top:6px">${esc(p.data.theme)}</h2><p>${esc(p.data.goal)}</p>
      <div class="row">${p.data.kpis.map((k) => `<span class="chip ok">${esc(k.name)}: ${esc(k.target)}</span>`).join("")}</div>
      <div class="row" style="margin-top:6px">${p.data.pillars.map((k) => `<span class="chip">${esc(k)}</span>`).join("")}</div>
      <h4>Jadual minggu (mula ${esc(p.data.week_start)})</h4>
      <table class="sched">${p.data.schedule.map((s) => `<tr><td>${esc(s.day)}</td><td><div><b>${esc(s.platform)}</b> · ${esc(s.format)}</div><div>${esc(s.idea)}</div><div class="small muted">CTA: ${esc(s.cta)}</div></td></tr>`).join("")}</table>
      <h4>Bajet iklan</h4><div><b>${rm(p.data.budget.ads_rm)}</b> <span class="muted">· ${esc(p.data.budget.note)}</span></div>
      <h4>Keputusan besar (untuk Owner)</h4>
      <ul class="list">${p.data.big_decisions.map((d) => `<li><b>${esc(d.title)}</b> <span class="chip ${d.needs_owner ? "warn" : ""}">${rm(d.amount_rm)}${d.needs_owner ? " · perlu Owner" : ""}</span><div class="small">${esc(d.detail)}</div></li>`).join("") || '<li class="muted">Tiada.</li>'}</ul>
      <h4>Brief untuk Content</h4><div class="caption">${esc(p.data.brief_for_content)}</div>
      <h4>Brief untuk Ads</h4><div class="caption">${esc(p.data.brief_for_ads)}</div>
      ${p.data.manager_note ? `<div class="small muted">${esc(p.data.manager_note)}</div>` : ""}
    </div>`}`;
}

// 03 Content
function renderContent() {
  const c = S.content;
  $("#view-content").innerHTML = `
    <div class="panel"><div class="head"><div><h2>03 · Content <span class="pill">AI</span></h2><div class="muted small">Setiap hari · kapsyen, shot list, poster</div></div><div class="row">${runBtn("content", "Jana untuk hari ini")}</div></div>
    <div class="status">${runStatus("content")}</div>${!S.plan ? '<div class="small muted">Tip: jalankan Marketing manager dahulu supaya kandungan ikut pelan minggu.</div>' : ""}</div>
    ${!c ? '<div class="empty">Belum ada pakej kandungan.</div>' : `
    <div class="panel">${metaLine(c)}<h2 style="margin-top:6px">${esc(c.data.date)} · ${esc(c.data.focus)}</h2>
      <h4>Pos hari ini</h4><div class="card-grid">${c.data.posts.map((p) => `<div class="mini"><h5>${esc(p.platform)} · ${esc(p.format)} <span class="muted small">· ${esc(p.best_time)}</span></h5><div><b>Hook:</b> ${esc(p.hook)}</div><div class="caption">${esc(p.caption)}</div><div class="tags">${p.hashtags.map((h) => esc(h)).join(" ")}</div><div class="small muted">CTA: ${esc(p.cta)}</div><div class="row" style="margin-top:6px">${copyBtn(p.caption + "\n\n" + p.hashtags.join(" "), "Salin kapsyen")}</div></div>`).join("")}</div>
      <h4>Shot list (${c.data.shot_list.length})</h4>
      <table class="sched">${c.data.shot_list.map((s) => `<tr><td>${esc(s.id)}</td><td><div><b>${esc(s.scene)}</b></div><div class="small">${esc(s.shot_type)} · ${s.duration_s}s · props: ${esc(s.props)} · ${esc(s.talent)}</div><div class="small muted">${esc(s.notes)}</div></td></tr>`).join("")}</table>
      <div class="row" style="margin-top:8px"><button class="btn sm primary" onclick="show('creator')">Buka mod Pencipta untuk tandakan rakaman</button></div>
      <h4>Brief poster</h4><div class="card-grid">${c.data.poster_briefs.map((p) => `<div class="mini"><h5>${esc(p.title)}</h5><div style="font-size:18px;font-weight:500">${esc(p.headline)}</div><div>${esc(p.subheadline)}</div><div class="small" style="margin-top:4px">${esc(p.visual_direction)}</div><div class="small muted">Saiz: ${esc(p.size)}</div></div>`).join("") || '<div class="muted">Tiada poster hari ini.</div>'}</div>
      <h4>Tip untuk pencipta</h4><ul class="list">${(c.data.creator_tips || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </div>`}`;
}

// 04 Content creator (manusia)
async function renderCreator() {
  const dates = S.contentDates || [];
  if (!creatorDate) creatorDate = dates.includes(S.today) ? S.today : dates[0] || S.today;
  const el = $("#view-creator");
  let pack = S.content && S.content.data.date === creatorDate ? S.content : null;
  if (!pack && dates.includes(creatorDate)) pack = await api("/api/content?date=" + creatorDate).catch(() => null);
  const filmed = pack?.filmed || {};
  const shots = pack?.data.shot_list || [];
  const done = shots.filter((s) => filmed[s.id]).length;
  el.innerHTML = `
    <div class="panel"><div class="head"><div><h2>04 · Content creator <span class="pill human">Human</span></h2><div class="muted small">Buka app, rakam ikut shot list, tandakan siap</div></div>
      <div class="row"><select id="crDate" style="width:auto">${[...new Set([S.today, ...dates])].sort().reverse().map((d) => `<option value="${d}" ${d === creatorDate ? "selected" : ""}>${d}${d === S.today ? " (hari ini)" : ""}</option>`).join("")}</select></div></div>
      ${!pack ? `<div class="empty">Tiada shot list untuk ${creatorDate}.<br><br>${runBtn("content", "Minta ejen Content jana sekarang")}</div>` : `
      <div><b>${esc(pack.data.focus)}</b></div>
      <div class="progress"><i style="width:${shots.length ? (done / shots.length) * 100 : 0}%"></i></div>
      <div class="small muted">${done}/${shots.length} shot dirakam</div>
      <div id="shots">${shots.map((s) => `<div class="shot ${filmed[s.id] ? "done" : ""}" data-id="${esc(s.id)}"><div class="box">✓</div><div><div class="sid">${esc(s.id)} · ${s.duration_s}s · ${esc(s.shot_type)}</div><div class="scene">${esc(s.scene)}</div><div class="meta">Props: ${esc(s.props)} · Talent: ${esc(s.talent)}</div><div class="meta">${esc(s.notes)}</div></div></div>`).join("")}</div>
      <h4>Kapsyen untuk ditampal</h4>${pack.data.posts.map((p) => `<div class="mini" style="margin:6px 0"><h5>${esc(p.platform)} · ${esc(p.format)} · ${esc(p.best_time)}</h5><div class="caption">${esc(p.caption)}</div><div class="tags">${p.hashtags.map(esc).join(" ")}</div>${copyBtn(p.caption + "\n\n" + p.hashtags.join(" "))}</div>`).join("")}
      <label class="f"><span>Nota pencipta (apa yang berjaya dirakam, masalah, idea)</span><textarea id="crNotes">${esc(pack.creatorNotes || "")}</textarea></label>
      <button class="btn primary" id="crSave">Simpan nota</button>`}
    </div>
    <div class="panel"><h2>Masukkan keputusan pos</h2><div class="muted small">Ejen Ads akan semak nombor ini setiap 2 hari.</div>
      <form id="metricForm" class="grid2">
        <label class="f"><span>Tarikh</span><input type="date" name="date" value="${S.today}"></label>
        <label class="f"><span>Platform</span><select name="platform">${(S.profile.platforms || ["TikTok"]).map((p) => `<option>${esc(p)}</option>`).join("")}<option>Iklan berbayar</option></select></label>
        <label class="f"><span>Label pos / iklan</span><input type="text" name="label" placeholder="cth. Video hook jujur"></label>
        <label class="f"><span>Tontonan</span><input type="number" name="views" inputmode="numeric"></label>
        <label class="f"><span>Suka</span><input type="number" name="likes" inputmode="numeric"></label>
        <label class="f"><span>Komen</span><input type="number" name="comments" inputmode="numeric"></label>
        <label class="f"><span>Kongsi</span><input type="number" name="shares" inputmode="numeric"></label>
        <label class="f"><span>Belanja iklan (RM)</span><input type="number" name="spend_rm" step="0.01" inputmode="decimal"></label>
        <label class="f"><span>Pertanyaan / lead</span><input type="number" name="leads" inputmode="numeric"></label>
        <div><button class="btn primary" type="submit">Simpan keputusan</button></div>
      </form>
      <h4>Rekod terkini</h4>
      <ul class="list small">${S.metrics.slice(0, 8).map((m) => `<li>${esc(m.date)} · ${esc(m.platform)} ${esc(m.label)} · ${m.views} tontonan · ${m.likes} suka · RM${m.spend_rm} · ${m.leads} lead <button class="btn sm" onclick="delMetric('${m.id}')">Padam</button></li>`).join("") || '<li class="muted">Belum ada.</li>'}</ul>
    </div>`;
  $("#crDate").onchange = (e) => { creatorDate = e.target.value; renderCreator(); };
  const shotsEl = $("#shots");
  if (shotsEl) shotsEl.addEventListener("click", async (e) => {
    const row = e.target.closest(".shot"); if (!row) return;
    const id = row.dataset.id; const val = !row.classList.contains("done");
    row.classList.toggle("done", val);
    try { await api(`/api/content/${creatorDate}/shots`, "POST", { filmed: { [id]: val } }); load(); } catch (err) { toast(err.message, true); }
  });
  const saveBtn = $("#crSave");
  if (saveBtn) saveBtn.addEventListener("click", async () => {
    try { await api(`/api/content/${creatorDate}/shots`, "POST", { creatorNotes: $("#crNotes").value }); toast("Nota disimpan"); } catch (err) { toast(err.message, true); }
  });
  $("#metricForm").onsubmit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try { await api("/api/metrics", "POST", body); toast("Keputusan disimpan"); load(); } catch (err) { toast(err.message, true); }
  };
}
async function delMetric(id) { await api("/api/metrics/" + id, "DELETE"); load(); }

// 05 Ads
function renderAds() {
  const a = S.ads;
  const verdictCls = (v) => (/terus|teruskan|good|scale|continue|sasaran/i.test(v) ? "ok" : /tiada|no data/i.test(v) ? "" : "warn");
  $("#view-ads").innerHTML = `
    <div class="panel"><div class="head"><div><h2>05 · Ads <span class="pill">AI</span></h2><div class="muted small">Setiap 2 hari · potongan iklan dari rakaman siap, semak keputusan</div></div>${runBtn("ads", "Semak & cadang iklan")}</div>
    <div class="status">${runStatus("ads")}</div></div>
    ${!a ? '<div class="empty">Belum ada cadangan iklan.</div>' : `
    <div class="panel">${metaLine(a)}
      <h4>Semakan keputusan</h4><div><span class="chip ${verdictCls(a.data.results_check.verdict)}">${esc(a.data.results_check.verdict)}</span></div>
      <p>${esc(a.data.results_check.summary)}</p>
      <ul class="list">${a.data.results_check.actions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <h4>Cadangan bajet 2 hari</h4><div><b>${rm(a.data.budget_recommendation.daily_rm)}/hari</b> · jumlah ${rm(a.data.budget_recommendation.total_rm)} <div class="small muted">${esc(a.data.budget_recommendation.reason)}</div></div>
      <h4>Potongan iklan (${a.data.ad_cuts.length})</h4>
      <div class="card-grid">${a.data.ad_cuts.map((c) => `<div class="mini"><h5>${esc(c.name)} · ${c.length_s}s · ${esc(c.platform)}</h5><div><b>Hook:</b> ${esc(c.hook)}</div><div class="caption">${esc(c.script)}</div><div class="small">Shot: ${c.source_shot_ids.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div><div class="small muted">Audiens: ${esc(c.audience)} · CTA: ${esc(c.cta)}</div></div>`).join("")}</div>
      <h4>Keputusan besar (untuk Owner)</h4>
      <ul class="list">${a.data.big_decisions.map((d) => `<li><b>${esc(d.title)}</b> <span class="chip warn">${rm(d.amount_rm)}</span><div class="small">${esc(d.detail)}</div></li>`).join("") || '<li class="muted">Tiada.</li>'}</ul>
    </div>`}`;
}

// 06 Owner (manusia) - kelulusan dari telefon
function renderOwner() {
  const pend = S.approvals.filter((a) => a.status === "pending");
  const hist = S.approvals.filter((a) => a.status !== "pending").slice(0, 20);
  $("#view-owner").innerHTML = `
    <div class="panel dark"><h2>06 · Owner <span class="pill you">You</span></h2><div class="muted small">Luluskan perkara besar, dari telefon. Ambang: ${rm(S.settings.bigBudgetRM)} ke atas atau keputusan strategik.</div>
      ${S.lanUrls.length ? `<div class="small" style="margin-top:8px">Buka di telefon (WiFi sama): ${S.lanUrls.map((u) => `<b>${esc(u)}</b>`).join(" · ")}</div>` : ""}</div>
    <h4 class="caps" style="margin:14px 4px 4px">Menunggu kelulusan (${pend.length})</h4>
    ${pend.map((a) => `<div class="approval"><div class="head"><div><div class="small muted">${esc(a.agent)} · ${fmtTime(a.createdAt)}</div><div style="font-size:17px;font-weight:500">${esc(a.title)}</div></div><div class="amt">${rm(a.amount_rm)}</div></div>
      <div>${esc(a.detail)}</div>
      <input type="text" id="note-${a.id}" placeholder="Nota (pilihan): syarat, had bajet..." style="margin-top:8px">
      <div class="btns"><button class="btn ok" onclick="decide('${a.id}','approved')">✓ Lulus</button><button class="btn bad" onclick="decide('${a.id}','rejected')">✕ Tolak</button></div></div>`).join("") || '<div class="empty">Tiada apa-apa menunggu. Ejen akan hantar ke sini bila ada keputusan besar.</div>'}
    <h4 class="caps" style="margin:18px 4px 4px">Sejarah</h4>
    ${hist.map((a) => `<div class="approval done"><div class="head"><div><div class="small muted">${esc(a.agent)} · ${fmtTime(a.decidedAt)}</div><b>${esc(a.title)}</b> <span class="chip ${a.status === "approved" ? "ok" : "bad"}">${a.status === "approved" ? "Diluluskan" : "Ditolak"}</span></div><div>${rm(a.amount_rm)}</div></div>${a.note ? `<div class="small">Nota: ${esc(a.note)}</div>` : ""}<button class="btn sm" style="margin-top:6px" onclick="decide('${a.id}','pending')">Buka semula</button></div>`).join("") || '<div class="muted small" style="padding:0 4px">Belum ada keputusan.</div>'}`;
}
async function decide(id, status) {
  const noteEl = $("#note-" + id);
  const note = noteEl ? noteEl.value : "";
  try { await api("/api/approvals/" + id, "POST", { status, note }); toast(status === "approved" ? "Diluluskan" : status === "rejected" ? "Ditolak" : "Dibuka semula"); load(); } catch (e) { toast(e.message, true); }
}

// Tetapan: profil perniagaan, kunci API, jadual
function renderSettings() {
  const p = S.profile, st = S.settings, sc = st.schedule;
  const days = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  $("#view-settings").innerHTML = `
    <form id="profileForm" class="panel"><h2>Profil perniagaan</h2><div class="muted small">Semua ejen membaca profil ini.</div>
      <div class="grid2">
      <label class="f"><span>Nama jenama</span><input type="text" name="brand" value="${esc(p.brand)}" placeholder="cth. Kopi Pak Mat"></label>
      <label class="f"><span>Jenis perniagaan</span><input type="text" name="business" value="${esc(p.business)}" placeholder="cth. Kafe & roastery kecil"></label>
      <label class="f"><span>Produk / servis utama</span><input type="text" name="products" value="${esc(p.products)}" placeholder="cth. kopi biji panggang, latte, kelas brewing"></label>
      <label class="f"><span>Audiens sasaran</span><input type="text" name="audience" value="${esc(p.audience)}" placeholder="cth. pekerja pejabat 25-40 di Cyberjaya"></label>
      <label class="f"><span>Lokasi</span><input type="text" name="location" value="${esc(p.location)}"></label>
      <label class="f"><span>Platform (pisah dengan koma)</span><input type="text" name="platforms" value="${esc((p.platforms || []).join(", "))}"></label>
      <label class="f"><span>Nada suara</span><input type="text" name="tone" value="${esc(p.tone)}"></label>
      <label class="f"><span>Bahasa output ejen</span><select name="language"><option value="ms" ${p.language === "ms" ? "selected" : ""}>Bahasa Malaysia</option><option value="mix" ${p.language === "mix" ? "selected" : ""}>Campur BM + English (gaya Malaysia)</option><option value="en" ${p.language === "en" ? "selected" : ""}>English</option></select></label>
      <label class="f"><span>Kelebihan unik (USP)</span><input type="text" name="usp" value="${esc(p.usp)}"></label>
      <label class="f"><span>Bajet iklan bulanan (RM)</span><input type="number" name="monthlyAdsBudgetRM" value="${esc(p.monthlyAdsBudgetRM)}"></label>
      </div>
      <label class="f"><span>Nota untuk ejen (promosi akan datang, perkara yang tak boleh disebut, dll.)</span><textarea name="notes">${esc(p.notes)}</textarea></label>
      <button class="btn primary" type="submit">Simpan profil</button>
    </form>
    <form id="settingsForm" class="panel"><h2>Claude API &amp; kelulusan</h2>
      <div class="small muted">Status: ${st.hasKey ? `kunci dipasang (${esc(st.apiKey)})${st.keyFromEnv ? " dari .env" : ""}` : "tiada kunci - mod demo"}. Model: ${esc(S.model)}.</div>
      <div class="grid2">
      <label class="f"><span>Kunci API Anthropic (disimpan dalam data/settings.json pada laptop ini sahaja)</span><input type="password" name="apiKey" placeholder="${st.hasKey ? "Biar kosong untuk kekalkan" : "sk-ant-..."}" autocomplete="off"></label>
      <label class="f"><span>Model</span><input type="text" name="model" value="${esc(st.model)}"></label>
      <label class="f"><span>Ambang kelulusan Owner (RM)</span><input type="number" name="bigBudgetRM" value="${esc(st.bigBudgetRM)}"></label>
      </div>
      <h4>Jadual automatik</h4>
      <label class="switch"><input type="checkbox" name="autoRun" ${st.autoRun ? "checked" : ""}> Penjadual automatik hidup (pelayan mesti berjalan)</label>
      <div class="grid2">
      <label class="f"><span>Hari Research + Manager</span><select name="researchDay">${days.map((d, i) => `<option value="${i}" ${sc.researchDay == i ? "selected" : ""}>${d}</option>`).join("")}</select></label>
      <label class="f"><span>Masa Research</span><input type="time" name="researchTime" value="${esc(sc.researchTime)}"></label>
      <label class="f"><span>Masa Manager</span><input type="time" name="planTime" value="${esc(sc.planTime)}"></label>
      <label class="f"><span>Masa Content (setiap hari)</span><input type="time" name="contentTime" value="${esc(sc.contentTime)}"></label>
      <label class="f"><span>Ads setiap berapa hari</span><input type="number" name="adsEveryDays" min="1" value="${esc(sc.adsEveryDays)}"></label>
      <label class="f"><span>Masa Ads</span><input type="time" name="adsTime" value="${esc(sc.adsTime)}"></label>
      </div>
      <div class="row"><button class="btn primary" type="submit">Simpan tetapan</button>${st.hasKey && !st.keyFromEnv ? '<button class="btn" type="button" id="clearKey">Buang kunci</button>' : ""}</div>
    </form>
    <div class="panel"><h2>Akses dari telefon</h2><div class="small">Sambung telefon ke WiFi yang sama dan buka: ${S.lanUrls.map((u) => `<div><b>${esc(u)}</b></div>`).join("") || "<i>tiada rangkaian dikesan</i>"}</div>
      <div class="small muted" style="margin-top:6px">Pelayan: node server.js (atau Start.cmd). Data disimpan dalam folder data/.</div></div>`;
  $("#profileForm").onsubmit = async (e) => {
    e.preventDefault();
    try { await api("/api/profile", "POST", Object.fromEntries(new FormData(e.target).entries())); toast("Profil disimpan"); load(); } catch (err) { toast(err.message, true); }
  };
  $("#settingsForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target).entries());
    const body = { apiKey: f.apiKey, model: f.model, bigBudgetRM: f.bigBudgetRM, autoRun: !!f.autoRun, schedule: { researchDay: Number(f.researchDay), researchTime: f.researchTime, planTime: f.planTime, contentTime: f.contentTime, adsEveryDays: Number(f.adsEveryDays) || 2, adsTime: f.adsTime } };
    try { const r = await api("/api/settings", "POST", body); toast(r.demo ? "Disimpan (masih mod demo)" : "Disimpan - Claude aktif"); load(); } catch (err) { toast(err.message, true); }
  };
  const ck = $("#clearKey");
  if (ck) ck.addEventListener("click", async () => { await api("/api/settings", "POST", { clearKey: true }); toast("Kunci dibuang"); load(); });
}

// fungsi yang dipanggil dari atribut onclick dalam HTML
window.show = show; window.runAgent = runAgent; window.decide = decide; window.delMetric = delMetric;
show(view);
load();
