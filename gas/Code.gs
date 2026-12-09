// Code.gs - Marketing Flow · AI Agents (backend Google Apps Script)
// Laman web (docs/ dalam repo, dihoskan di GitHub Pages) memanggil API ini melalui doPost JSON {action, payload, token}.
// Salinan UI yang sama juga dilayan oleh doGet (Index.html) supaya pautan /exec lama masih berfungsi.
// Flow: 01 Research (AI) -> 02 Marketing manager (AI) -> 03 Content (AI) -> 04 Content creator (manusia)
//       -> 05 Ads (AI) -> 06 Owner (manusia, lulus perkara besar dari telefon)
// Claude: UrlFetchApp ke https://api.anthropic.com/v1/messages (kunci dalam Script Properties ANTHROPIC_API_KEY).
// Tiada mod demo: tanpa kunci API, ejen tidak boleh dijalankan dan UI menunjukkan arahan memasang kunci.
// Larian ejen dijalankan SEGERA dalam permintaan yang sama (tiada baris gilir / trigger) supaya keputusan muncul terus.

var APP_TITLE = "Marketing AI Agents";
var SITE_URL = "https://uoccyberjaya.github.io/Marketing-AI-Agents/";
var API_URL = "https://api.anthropic.com/v1/messages";
var API_VERSION = "2026-10-21";
var DAY_MS = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
var CHUNK = 45000; // had 50,000 aksara setiap sel
var MODELS = { "claude-sonnet-5-5": "Laju (Sonnet 5.5)", "claude-opus-5-5": "Terbaik (Opus 5.5)" };
var RUN_STALE_MS = 7 * 60000; // larian "running" lebih lama dari ini dianggap mati (had laksana Apps Script 6 minit)

var DEFAULT_PROFILE = {
  brand: "", business: "", products: "", audience: "", location: "Malaysia",
  platforms: ["TikTok", "Instagram", "Facebook"], tone: "mesra, jujur, santai tapi profesional",
  language: "ms", usp: "", monthlyAdsBudgetRM: 1500, notes: ""
};
var DEFAULT_SETTINGS = {
  model: "claude-sonnet-5-5", bigBudgetRM: 500, autoRun: true,
  schedule: { researchDay: 1, researchTime: "08:00", planTime: "08:30", contentTime: "07:00", adsEveryDays: 2, adsTime: "09:00" }
};

// Lajur setiap sheet (indeks 0 = lajur A). Ubah di sini jika struktur sheet berubah.
var SHEETS = {
  Store: ["key", "updatedAt", "json1"],                      // KV JSON; json dipecah ke json1, json2, ... jika > 45k aksara
  Staff: ["staffId", "name", "email", "department", "role", "pin", "active"], // role: admin | owner | manager | creator
  Approvals: ["id", "agent", "title", "detail", "amount_rm", "status", "createdAt", "decidedAt", "note", "decidedBy", "ref"],
  Metrics: ["id", "date", "platform", "label", "views", "likes", "comments", "shares", "spend_rm", "leads", "createdAt", "by"],
  Runs: ["id", "agent", "step", "name", "trigger", "status", "startedAt", "finishedAt", "error", "summary", "tokens", "model", "by", "opts"],
  // 4 segmen pasukan Corporate Marketing, Sponsorship & School (lihat bahagian "Segmen" di bawah)
  Sekolah: ["id", "kategori", "kod", "nama", "negeri", "daerah", "alamat", "poskod", "telefon", "emel", "laman", "jenis", "kurikulum", "nota", "updatedAt", "by"],       // kategori: SMK | Swasta | Antarabangsa
  Sponsorship: ["id", "nama", "penaja", "jenis", "peringkat", "terbuka_untuk", "syarat", "nilai", "tempoh_permohonan", "ipts_layak", "link", "telefon", "emel", "nota", "updatedAt", "by"],
  Agensi: ["id", "kategori", "nama", "negeri", "peranan", "alamat", "telefon", "emel", "laman", "pic", "nota", "updatedAt", "by"],
  SekolahTerpilih: ["id", "sekolah", "kategori", "negeri", "daerah", "alamat", "telefon", "pic_sekolah", "pic_staf", "status", "program", "catatan", "updatedAt", "by"]  // diisi staf: sekolah angkat
};
var SEGMENTS = { sekolah: "Sekolah", sponsorship: "Sponsorship", agensi: "Agensi", terpilih: "SekolahTerpilih" };

// ======================================================================
// Web app: UI + API
// ======================================================================
function doGet(e) {
  var out;
  try {
    var t = HtmlService.createTemplateFromFile("Index");
    t.webAppUrl = ScriptApp.getService().getUrl();
    out = t.evaluate();
  } catch (err) { // tiada Index.html: tunjuk pautan ke laman web
    out = HtmlService.createHtmlOutput('<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><base target="_top"><style>body{font:16px system-ui;margin:0;display:grid;place-items:center;min-height:100vh;background:#f6f5f1;color:#1b1b1a}.b{text-align:center;padding:24px}a{display:inline-block;margin-top:14px;padding:12px 20px;border-radius:12px;background:#1b1b1a;color:#fff;text-decoration:none}</style></head><body><div class="b"><h2>Marketing Flow · AI Agents</h2><p>Sistem kini di laman web:</p><a href="' + SITE_URL + '">Buka laman web</a></div><script>try{window.top.location.href="' + SITE_URL + '"}catch(e){}</script></body></html>');
  }
  return out.setTitle(APP_TITLE)
    .addMetaTag("viewport", "width=device-width, initial-scale=1, viewport-fit=cover")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function include(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }

// POST JSON {action, payload, token} -> JSON {ok, data | error}. Dipanggil oleh laman web (fetch, text/plain -> tiada preflight CORS).
function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) {}
  var out;
  // Laman statik (docs/ v3) memanggil proksi AI dengan {id, pw, prompt} atau {aiAction, id, pw, ...}; jawapan rata {ok, text|data, error}.
  if (body.aiAction || (body.prompt != null && !body.action)) {
    try { out = aiProxy_(body); } catch (err) { out = { ok: false, error: String(err && err.message || err) }; }
    return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
  }
  try { out = { ok: true, data: api(body.action, body.payload || {}, body.token || "") }; }
  catch (err) { out = { ok: false, error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Semua tindakan API. Juga dipanggil terus oleh google.script.run.api(action, payload, token) bila UI dibuka di /exec.
function api(action, payload, token) {
  payload = payload || {};
  ensureSetup_();
  // ---- tanpa log masuk ----
  if (action === "staffNames") return staffNames_();
  if (action === "login") return login_(payload.who, payload.pin);
  if (action === "ping") return { ok: true, time: new Date().toISOString(), site: SITE_URL };
  var user = verifyToken_(token);
  if (!user) throw new Error("AUTH");
  // ---- semua peranan ----
  if (action === "state") return state_(user);
  if (action === "content") return readJSON_("content/" + (payload.date || today_()), null);
  if (action === "history") return (readJSON_(payload.kind + "-history", []) || []).map(function (h) { return { id: h.id, createdAt: h.createdAt, data: h.data }; });
  if (action === "shots") return saveShots_(payload, user);
  if (action === "metricAdd") return metricAdd_(payload, user);
  if (action === "metricDelete") return metricDelete_(payload.id);
  if (action === "run") {
    if (payload.agent !== "content" && !can_(user, "run")) throw new Error("Hanya Owner/Pengurus boleh jalankan ejen ini");
    return startRun_(payload.agent, { date: payload.date }, "manual", user.name);
  }
  // ---- segmen (semua staf boleh lihat & isi; padam/import/AI oleh Owner/Pengurus) ----
  if (action === "segList") return segList_(payload.kind);
  if (action === "segSave") return segSave_(payload.kind, payload.row || {}, user);
  if (action === "segDelete") { if (!can_(user, "manage")) throw new Error("Hanya Owner/Pengurus boleh padam"); return segDelete_(payload.kind, payload.id); }
  if (action === "segImport") { if (!can_(user, "manage")) throw new Error("Tiada kebenaran"); return segImport_(payload.kind, !!payload.force); }
  if (action === "segAi") { if (!can_(user, "run")) throw new Error("Hanya Owner/Pengurus boleh guna carian AI"); return segAi_(payload.kind, payload.query); }
  // ---- owner / admin ----
  if (action === "approval") { if (!can_(user, "approve")) throw new Error("Hanya Owner boleh meluluskan"); return decide_(payload, user); }
  // ---- admin / owner / manager ----
  if (!can_(user, "manage")) throw new Error("Tiada kebenaran");
  if (action === "profile") return saveProfile_(payload);
  if (action === "settings") return saveSettings_(payload);
  if (action === "staffList") return staffAll_();
  if (action === "staffSave") return staffSave_(payload);
  if (action === "staffAdd") return staffAdd_(payload);
  if (action === "setup") return setup();
  throw new Error("Tindakan tidak dikenali: " + action);
}

function can_(user, what) {
  var r = user.role;
  if (r === "admin") return true;
  if (what === "approve") return r === "owner";
  if (what === "manage") return r === "owner" || r === "manager";
  if (what === "run") return r === "owner" || r === "manager";
  return false;
}

// ======================================================================
// Spreadsheet & Store (dengan memo per-permintaan supaya satu panggilan API membaca setiap sheet sekali sahaja)
// ======================================================================
var ss_ = null;
var memo_ = { rows: {}, storeKeys: null, store: {} };
function getSS_() {
  if (ss_) return ss_;
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("SS_ID");
  if (id) { try { ss_ = SpreadsheetApp.openById(id); } catch (e) { ss_ = null; } }
  if (!ss_) {
    ss_ = SpreadsheetApp.create(APP_TITLE + " (data)");
    props.setProperty("SS_ID", ss_.getId());
  }
  return ss_;
}
function sheet_(name) {
  var ss = getSS_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(SHEETS[name]);
    sh.setFrozenRows(1);
    var s1 = ss.getSheetByName("Sheet1");
    if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  }
  return sh;
}
function rows_(name, tail) { // -> [{col:value, _row}] (memo). tail = baca N baris terakhir sahaja (Runs, Metrics)
  var key = tail ? name + "#" + tail : name;
  if (memo_.rows[key]) return memo_.rows[key];
  var sh = sheet_(name);
  var last = sh.getLastRow();
  var cols = SHEETS[name];
  var out = [];
  if (last >= 2) {
    var from = tail ? Math.max(2, last - tail + 1) : 2;
    var vals = sh.getRange(from, 1, last - from + 1, cols.length).getValues();
    out = vals.map(function (r, i) {
      var o = { _row: from + i };
      cols.forEach(function (c, j) { o[c] = r[j]; });
      return o;
    });
  }
  memo_.rows[key] = out;
  return out;
}
function forget_(name) { Object.keys(memo_.rows).forEach(function (k) { if (k === name || k.indexOf(name + "#") === 0) delete memo_.rows[k]; }); }
function appendRow_(name, obj) {
  var cols = SHEETS[name];
  sheet_(name).appendRow(cols.map(function (c) { return obj[c] === undefined || obj[c] === null ? "" : obj[c]; }));
  forget_(name);
}
function updateRow_(name, rowNo, obj) {
  var cols = SHEETS[name];
  var sh = sheet_(name);
  var cur = sh.getRange(rowNo, 1, 1, cols.length).getValues()[0];
  cols.forEach(function (c, j) { if (obj[c] !== undefined) cur[j] = obj[c] === null ? "" : obj[c]; });
  sh.getRange(rowNo, 1, 1, cols.length).setValues([cur]);
  forget_(name);
}

// KV JSON (Store): lajur A = key, B = updatedAt, C.. = json dipecah
var STORE_FULL_READ_ROWS = 150; // sehingga saiz ini, baca seluruh Store dalam satu panggilan Sheets
function storeKeys_() {
  if (memo_.storeKeys) return memo_.storeKeys;
  var sh = sheet_("Store");
  var last = sh.getLastRow();
  var idx = { rowOf: {}, last: last, width: Math.max(3, sh.getLastColumn()) };
  if (last >= 2) {
    if (last - 1 <= STORE_FULL_READ_ROWS) {
      sh.getRange(2, 1, last - 1, idx.width).getValues().forEach(function (r, i) {
        if (r[0] === "") return;
        idx.rowOf[r[0]] = i + 2;
        var json = r.slice(2).join("");
        var val;
        if (json) { try { val = JSON.parse(json); } catch (e) { val = undefined; } }
        if (!(r[0] in memo_.store)) memo_.store[r[0]] = val;
      });
    } else {
      sh.getRange(2, 1, last - 1, 1).getValues().forEach(function (r, i) { if (r[0] !== "") idx.rowOf[r[0]] = i + 2; });
    }
  }
  memo_.storeKeys = idx;
  return idx;
}
function readJSON_(key, fallback) {
  if (key in memo_.store) return memo_.store[key] === undefined ? fallback : memo_.store[key];
  var idx = storeKeys_();
  var rowNo = idx.rowOf[key];
  var val;
  if (rowNo) {
    var json = sheet_("Store").getRange(rowNo, 3, 1, idx.width - 2).getValues()[0].join("");
    if (json) { try { val = JSON.parse(json); } catch (e) { val = undefined; } }
  }
  memo_.store[key] = val;
  return val === undefined ? fallback : val;
}
function writeJSON_(key, value) {
  var sh = sheet_("Store");
  var idx = storeKeys_();
  var json = JSON.stringify(value);
  var chunks = [];
  for (var p = 0; p < json.length; p += CHUNK) chunks.push(json.slice(p, p + CHUNK));
  if (!chunks.length) chunks.push("");
  var rowNo = idx.rowOf[key];
  if (!rowNo) { rowNo = idx.last + 1; idx.last = rowNo; idx.rowOf[key] = rowNo; }
  var width = Math.max(idx.width, chunks.length + 2);
  var row = [key, new Date().toISOString()].concat(chunks);
  while (row.length < width) row.push("");
  sh.getRange(rowNo, 1, 1, row.length).setValues([row]);
  idx.width = width;
  memo_.store[key] = JSON.parse(json); // salinan bebas
  return value;
}
function pushHistory_(key, item, max) {
  var hist = readJSON_(key, []) || [];
  hist.unshift(item);
  while (hist.length > (max || 20)) hist.pop();
  writeJSON_(key, hist);
}

// ---- CacheService (kurangkan bacaan Sheet untuk panggilan yang kerap) ----
function cacheGet_(key) {
  try {
    var c = CacheService.getScriptCache();
    var head = c.get(key + "#n");
    if (!head) return null;
    var n = Number(head), parts = [];
    for (var i = 0; i < n; i++) { var part = c.get(key + "#" + i); if (part === null) return null; parts.push(part); }
    return JSON.parse(parts.join(""));
  } catch (e) { return null; }
}
function cachePut_(key, value, seconds) {
  try {
    var c = CacheService.getScriptCache();
    var json = JSON.stringify(value), obj = {}, n = 0;
    for (var i = 0; i < json.length; i += 90000) { obj[key + "#" + n] = json.slice(i, i + 90000); n++; }
    obj[key + "#n"] = String(n);
    c.putAll(obj, seconds || 600);
  } catch (e) {}
}
function cacheDrop_(key) {
  try { var c = CacheService.getScriptCache(); var keys = [key + "#n"]; for (var i = 0; i < 12; i++) keys.push(key + "#" + i); c.removeAll(keys); } catch (e) {}
}
function today_(d) { return Utilities.formatDate(d || new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"); }
function newId_(p) { return p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function merge_(a, b) { var o = {}; for (var k in a) o[k] = a[k]; for (var k2 in b) o[k2] = b[k2]; return o; }

function getProfile_() { return merge_(DEFAULT_PROFILE, readJSON_("profile", {}) || {}); }
function getSettings_() {
  var s = readJSON_("settings", {}) || {};
  var out = merge_(DEFAULT_SETTINGS, s);
  out.schedule = merge_(DEFAULT_SETTINGS.schedule, s.schedule || {});
  if (!MODELS[out.model]) out.model = DEFAULT_SETTINGS.model;
  return out;
}
function getApiKey_() { return (PropertiesService.getScriptProperties().getProperty("ANTHROPIC_API_KEY") || "").trim(); }
function hasKey_() { return !!getApiKey_(); }
function modelId_() { return getSettings_().model; }

function saveProfile_(body) {
  var prof = merge_(getProfile_(), body);
  if (typeof prof.platforms === "string") prof.platforms = prof.platforms.split(",").map(function (s) { return s.trim(); }).filter(String);
  prof.monthlyAdsBudgetRM = Number(prof.monthlyAdsBudgetRM) || DEFAULT_PROFILE.monthlyAdsBudgetRM;
  writeJSON_("profile", prof);
  return { ok: true, profile: prof };
}
function saveSettings_(body) {
  var cur = readJSON_("settings", {}) || {};
  var next = merge_(cur, body);
  next.schedule = merge_(cur.schedule || {}, body.schedule || {});
  var props = PropertiesService.getScriptProperties();
  if (body.apiKey) props.setProperty("ANTHROPIC_API_KEY", String(body.apiKey).trim());
  if (body.clearKey) props.deleteProperty("ANTHROPIC_API_KEY");
  delete next.apiKey; delete next.clearKey;
  if (next.bigBudgetRM !== undefined) next.bigBudgetRM = Number(next.bigBudgetRM) || 500;
  if (next.model !== undefined && !MODELS[next.model]) next.model = DEFAULT_SETTINGS.model;
  writeJSON_("settings", next);
  return { ok: true, hasKey: hasKey_() };
}

// ======================================================================
// Staf & log masuk (token HMAC, tamat 30 hari)
// ======================================================================
function secret_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty("SECRET");
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty("SECRET", s); }
  return s;
}
function isActive_(v) { return String(v).toLowerCase() === "true" || v === true || v === 1 || v === "1"; }
function staffAll_() {
  return rows_("Staff").map(function (r) {
    return { staffId: String(r.staffId), name: String(r.name), email: String(r.email), department: String(r.department), role: String(r.role || "creator"), active: isActive_(r.active), hasPin: String(r.pin) !== "", _row: r._row };
  });
}
function staffNames_() {
  var hit = cacheGet_("staffNames");
  if (hit) return hit;
  var out = staffAll_().filter(function (s) { return s.active; }).map(function (s) { return { staffId: s.staffId, name: s.name, role: s.role }; });
  cachePut_("staffNames", out, 600);
  return out;
}
function normPin_(v) { return String(v === null || v === undefined ? "" : v).replace(/^'/, "").trim(); }
// PIN lalai = nombor dalam Staff ID (UOC436 -> 436). Sheets menyimpan nombor tanpa sifar depan,
// jadi PIN bernombor dibanding secara numerik (436 == 0436).
function pinMatch_(entered, expected) {
  if (entered === expected) return true;
  return /^[0-9]+$/.test(entered) && /^[0-9]+$/.test(expected) && Number(entered) === Number(expected);
}
function defaultPin_(staffId) { return String(staffId).replace(/\D/g, "") || "1234"; }
function login_(who, pin) {
  who = String(who || "").trim().toLowerCase();
  pin = String(pin || "").trim();
  if (!who || !pin) throw new Error("Pilih nama dan masukkan PIN");
  var rows = rows_("Staff");
  var hit = null;
  rows.forEach(function (r) {
    if (String(r.staffId).toLowerCase() === who || String(r.email).toLowerCase() === who || String(r.name).toLowerCase() === who) hit = r;
  });
  if (!hit) throw new Error("Staf tidak dijumpai");
  if (!isActive_(hit.active)) throw new Error("Akaun tidak aktif. Minta Owner/admin aktifkan.");
  var expected = normPin_(hit.pin) || defaultPin_(hit.staffId);
  if (!pinMatch_(pin, expected)) throw new Error("PIN salah");
  var user = { staffId: String(hit.staffId), name: String(hit.name), email: String(hit.email), role: String(hit.role || "creator") };
  var payload = Utilities.base64EncodeWebSafe(JSON.stringify({ id: user.staffId, x: Date.now() + 30 * 86400000 }));
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, secret_()));
  return { token: payload + "." + sig, user: user };
}
function verifyToken_(token) {
  if (!token || token.indexOf(".") < 0) return null;
  var parts = token.split(".");
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], secret_()));
  if (sig !== parts[1]) return null;
  var data;
  try { data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString()); } catch (e) { return null; }
  if (!data || data.x < Date.now()) return null;
  var rows = rows_("Staff");
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].staffId) === data.id) {
      if (!isActive_(rows[i].active)) return null;
      return { staffId: String(rows[i].staffId), name: String(rows[i].name), email: String(rows[i].email), role: String(rows[i].role || "creator") };
    }
  }
  return null;
}
function staffSave_(p) { // {staffId, role?, active?, pin?, email?}
  var rows = rows_("Staff");
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].staffId) === String(p.staffId)) {
      var upd = {};
      if (p.role !== undefined) upd.role = p.role;
      if (p.active !== undefined) upd.active = p.active ? "TRUE" : "FALSE";
      if (p.pin !== undefined) { sheet_("Staff").getRange(rows[i]._row, 6).setNumberFormat("@"); upd.pin = String(p.pin).trim(); }
      if (p.email !== undefined) upd.email = p.email;
      updateRow_("Staff", rows[i]._row, upd);
      cacheDrop_("staffNames");
      return { ok: true };
    }
  }
  throw new Error("Staf tidak dijumpai");
}
function staffAdd_(p) {
  if (!p.staffId || !p.name) throw new Error("Staff ID dan nama diperlukan");
  appendRow_("Staff", { staffId: p.staffId, name: p.name, email: p.email || "", department: p.department || "", role: p.role || "creator", pin: "", active: "TRUE" });
  if (p.pin) staffSave_({ staffId: p.staffId, pin: p.pin });
  cacheDrop_("staffNames");
  return { ok: true };
}

// ======================================================================
// Setup: sheet, seed staf, trigger penjadual. Berjalan sendiri pada capaian pertama (ensureSetup_),
// dan boleh diulang dari Tetapan > "Pasang / semak penjadual".
// ======================================================================
function ensureSetup_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty("SETUP_DONE")) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    if (props.getProperty("SETUP_DONE")) return;
    setup();
    props.setProperty("SETUP_DONE", new Date().toISOString());
  } finally { lock.releaseLock(); }
}
function setup() {
  var ss = getSS_();
  Object.keys(SHEETS).forEach(function (n) { sheet_(n); });
  var seeded = 0;
  if (sheet_("Staff").getLastRow() < 2 && typeof STAFF_SEED !== "undefined") {
    var rows = STAFF_SEED.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], String(r[5] || ""), r[6] ? "TRUE" : "FALSE"]; });
    sheet_("Staff").getRange(2, 6, rows.length, 1).setNumberFormat("@"); // lajur PIN = teks
    sheet_("Staff").getRange(2, 1, rows.length, 7).setValues(rows);
    seeded = rows.length;
    forget_("Staff");
  }
  secret_();
  // trigger: tick setiap 30 minit (penjadual); buang trigger lama termasuk processQueue versi dahulu
  ScriptApp.getProjectTriggers().forEach(function (t) { var f = t.getHandlerFunction(); if (f === "tick" || f === "processQueue") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("tick").timeBased().everyMinutes(30).create();
  return { ok: true, spreadsheetUrl: ss.getUrl(), seeded: seeded, webAppUrl: ScriptApp.getService().getUrl(), siteUrl: SITE_URL, hasKey: hasKey_() };
}

// ======================================================================
// Keadaan untuk UI (satu panggilan = semua data yang skrin perlukan)
// ======================================================================
function webAppUrl_() {
  var props = PropertiesService.getScriptProperties();
  var u = props.getProperty("WEB_APP_URL");
  if (!u) { u = ScriptApp.getService().getUrl() || ""; if (u) props.setProperty("WEB_APP_URL", u); }
  return u;
}
function state_(user) {
  var settings = getSettings_();
  var today = today_();
  var idx = readJSON_("content-index", []) || [];
  var runs = runsList_(30);
  var running = {};
  var stale = Date.now() - RUN_STALE_MS;
  ["research", "manager", "content", "ads"].forEach(function (a) {
    running[a] = runs.some(function (r) { return r.agent === a && r.status === "running" && new Date(r.startedAt).getTime() > stale; });
  });
  var content = readJSON_("content/" + today, null) || (idx[0] ? readJSON_("content/" + idx[0], null) : null);
  var key = getApiKey_();
  var out = {
    today: today, hasKey: !!key, model: settings.model, models: MODELS, user: user,
    webAppUrl: webAppUrl_(), siteUrl: SITE_URL,
    profile: getProfile_(),
    settings: merge_(settings, { hasKey: !!key, apiKey: key ? (key.slice(0, 7) + "..." + key.slice(-4)) : "" }),
    research: readJSON_("research", null), plan: readJSON_("plan", null), content: content, contentDates: idx,
    ads: readJSON_("ads", null),
    approvals: approvalsList_(), metrics: metricsList_().slice(0, 30), runs: runs, running: running,
    schedule: nextRuns_(settings)
  };
  if (can_(user, "manage")) out.staff = staffAll_();
  return out;
}

// ======================================================================
// Approvals, Metrics, Shots
// ======================================================================
function approvalsList_() {
  return rows_("Approvals").map(function (r) {
    return { id: String(r.id), agent: String(r.agent), title: String(r.title), detail: String(r.detail), amount_rm: Number(r.amount_rm) || 0, status: String(r.status), createdAt: String(r.createdAt), decidedAt: r.decidedAt ? String(r.decidedAt) : null, note: String(r.note || ""), decidedBy: String(r.decidedBy || "") };
  }).reverse();
}
function queueApprovals_(fromAgent, decisions, ref) {
  var settings = getSettings_();
  var existing = rows_("Approvals");
  var added = 0;
  (decisions || []).forEach(function (d) {
    var big = d.needs_owner || (Number(d.amount_rm) || 0) >= settings.bigBudgetRM;
    if (!big) return;
    var dup = existing.some(function (x) { return x.status === "pending" && x.agent === fromAgent && x.title === d.title; });
    if (dup) return;
    appendRow_("Approvals", { id: newId_("ap"), agent: fromAgent, title: d.title, detail: d.detail, amount_rm: Number(d.amount_rm) || 0, status: "pending", createdAt: new Date().toISOString(), decidedAt: "", note: "", decidedBy: "", ref: ref || "" });
    existing.push({ status: "pending", agent: fromAgent, title: d.title }); // elak pendua dalam larian yang sama
    added++;
  });
  return added;
}
function decide_(p, user) {
  if (["approved", "rejected", "pending"].indexOf(p.status) < 0) throw new Error("status tidak sah");
  var rows = rows_("Approvals");
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id) === String(p.id)) {
      updateRow_("Approvals", rows[i]._row, { status: p.status, note: p.note || rows[i].note || "", decidedAt: p.status === "pending" ? "" : new Date().toISOString(), decidedBy: p.status === "pending" ? "" : user.name });
      return { ok: true };
    }
  }
  throw new Error("tiada");
}
function approvalsContext_() {
  var ap = approvalsList_().slice(0, 20);
  if (!ap.length) return "Tiada keputusan Owner setakat ini.";
  return ap.map(function (a) { return "- [" + a.status.toUpperCase() + "] " + a.title + " (RM" + a.amount_rm + ")" + (a.note ? " - nota Owner: " + a.note : ""); }).join("\n");
}
function metricsList_() {
  return rows_("Metrics", 400).map(function (r) {
    return { id: String(r.id), date: String(r.date), platform: String(r.platform), label: String(r.label), views: Number(r.views) || 0, likes: Number(r.likes) || 0, comments: Number(r.comments) || 0, shares: Number(r.shares) || 0, spend_rm: Number(r.spend_rm) || 0, leads: Number(r.leads) || 0, by: String(r.by || "") };
  }).reverse();
}
function metricAdd_(b, user) {
  var n = function (v) { return v === "" || v === undefined || v === null ? 0 : Number(v) || 0; };
  appendRow_("Metrics", { id: Date.now().toString(36), date: b.date || today_(), platform: b.platform || "", label: b.label || "", views: n(b.views), likes: n(b.likes), comments: n(b.comments), shares: n(b.shares), spend_rm: n(b.spend_rm), leads: n(b.leads), createdAt: new Date().toISOString(), by: user.name });
  return { ok: true };
}
function metricDelete_(id) {
  var rows = rows_("Metrics");
  for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(id)) { sheet_("Metrics").deleteRow(rows[i]._row); forget_("Metrics"); break; }
  return { ok: true };
}
function recentMetrics_(days) {
  var cutoff = Date.now() - days * 86400000;
  return metricsList_().filter(function (m) { return new Date(m.date + "T00:00:00").getTime() >= cutoff; });
}
function saveShots_(p, user) { // {date, filmed:{S1:true}, creatorNotes}
  var key = "content/" + p.date;
  var pack = readJSON_(key, null);
  if (!pack) throw new Error("tiada pakej untuk tarikh ini");
  if (p.filmed) { pack.filmed = pack.filmed || {}; for (var k in p.filmed) pack.filmed[k] = p.filmed[k]; }
  if (p.creatorNotes !== undefined) pack.creatorNotes = String(p.creatorNotes);
  pack.updatedAt = new Date().toISOString(); pack.updatedBy = user.name;
  writeJSON_(key, pack);
  return { ok: true, pack: pack };
}

// ======================================================================
// Runs: dijalankan segera dalam permintaan ini; sheet Runs = log + kunci "sedang berjalan"
// ======================================================================
var AGENTS = { research: { step: "01", name: "Research" }, manager: { step: "02", name: "Marketing manager" }, content: { step: "03", name: "Content" }, ads: { step: "05", name: "Ads" } };

function runsList_(limit) {
  var rows = rows_("Runs", 60).slice().reverse();
  return rows.slice(0, limit || 30).map(function (r) {
    return { id: String(r.id), agent: String(r.agent), step: String(r.step), name: String(r.name), trigger: String(r.trigger), status: String(r.status), startedAt: String(r.startedAt), finishedAt: r.finishedAt ? String(r.finishedAt) : null, error: r.error ? String(r.error) : null, summary: String(r.summary || ""), tokens: Number(r.tokens) || 0, model: String(r.model || ""), by: String(r.by || "") };
  });
}
function startRun_(agent, opts, trigger, by) {
  if (!AGENTS[agent]) throw new Error("Ejen tidak dikenali: " + agent);
  if (!hasKey_()) throw new Error("Kunci API Anthropic belum dipasang. Owner/PIC: Tetapan > Claude API.");
  if (!getProfile_().brand) throw new Error("Isi profil perniagaan dahulu (Tetapan > Profil).");
  opts = opts || {};
  var rows = rows_("Runs", 20);
  var stale = Date.now() - RUN_STALE_MS;
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    if (String(r.agent) === agent && r.status === "running" && new Date(String(r.startedAt)).getTime() > stale) return { id: String(r.id), agent: agent, status: "running", already: true };
  }
  var id = newId_("run");
  appendRow_("Runs", { id: id, agent: agent, step: AGENTS[agent].step, name: AGENTS[agent].name, trigger: trigger, status: "running", startedAt: new Date().toISOString(), finishedAt: "", error: "", summary: "", tokens: "", model: modelId_(), by: by || "", opts: JSON.stringify(opts) });
  var rowNo = 0;
  rows_("Runs", 5).forEach(function (x) { if (String(x.id) === id) rowNo = x._row; });
  var upd = {}, item = null;
  try {
    if (agent === "research") item = runResearch_();
    else if (agent === "manager") item = runManager_();
    else if (agent === "content") item = runContent_(opts.date);
    else item = runAds_();
    upd.status = "ok"; upd.tokens = item.usage ? (item.usage.input + item.usage.output) : ""; upd.model = item.model || modelId_();
    upd.summary = summarize_(agent, item);
  } catch (err) {
    upd.status = "error"; upd.error = String(err && err.message || err).slice(0, 2000);
    console.error(agent, err);
  }
  upd.finishedAt = new Date().toISOString();
  if (rowNo) updateRow_("Runs", rowNo, upd);
  var out = { id: id, agent: agent, status: upd.status, summary: upd.summary || "", error: upd.error || null, tokens: upd.tokens || 0 };
  if (upd.status === "ok" && opts.then && trigger === "auto") out.next = startRun_(opts.then, {}, trigger, by);
  return out;
}
function summarize_(agent, item) {
  var d = item.data || {};
  if (agent === "research") return (d.trends || []).length + " trend, " + (d.search_queries || []).length + " carian, " + (d.hooks || []).length + " hook";
  if (agent === "manager") return (d.theme || "") + " - " + (d.schedule || []).length + " slot, bajet RM" + (d.budget ? d.budget.ads_rm : "-") + ", " + (item.approvalsAdded || 0) + " kelulusan";
  if (agent === "content") return d.date + ": " + (d.posts || []).length + " pos, " + (d.shot_list || []).length + " shot, " + (d.poster_briefs || []).length + " poster";
  if (agent === "ads") return (d.ad_cuts || []).length + " potongan iklan, " + (d.results_check ? d.results_check.verdict : "") + ", " + (item.approvalsAdded || 0) + " kelulusan";
  return "selesai";
}

// ======================================================================
// Penjadual (trigger tick setiap 30 minit)
// ======================================================================
function pastTime_(hhmm, now) {
  var p = String(hhmm || "00:00").split(":");
  var h = Number(p[0]) || 0, m = Number(p[1]) || 0;
  return now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
}
function daysBetween_(a, b) { return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000); }
function nextRuns_(s) {
  var st = readJSON_("state", {}) || {};
  var today = today_();
  var adsDue = !st.ads || daysBetween_(st.ads, today) >= s.schedule.adsEveryDays;
  var rd = DAY_MS[s.schedule.researchDay];
  return { research: rd + " " + s.schedule.researchTime, manager: rd + " " + s.schedule.planTime, content: "Setiap hari " + s.schedule.contentTime, ads: adsDue ? "Hari ini " + s.schedule.adsTime : "Setiap " + s.schedule.adsEveryDays + " hari " + s.schedule.adsTime, lastRun: st, autoRun: s.autoRun, todayIsResearchDay: new Date().getDay() === s.schedule.researchDay };
}
function tick() {
  var s = getSettings_();
  if (!s.autoRun) return;
  if (!getProfile_().brand) return; // jangan auto-jalan selagi profil belum diisi
  if (!hasKey_()) return;           // tiada kunci API: penjadual rehat
  var now = new Date();
  var today = today_(now);
  var st = readJSON_("state", {}) || {};
  var fire = function (agent, opts) { st[agent] = today; writeJSON_("state", st); try { startRun_(agent, opts || {}, "auto", "penjadual"); } catch (e) { console.error("tick", agent, e); } };
  if (now.getDay() === s.schedule.researchDay) {
    if (st.research !== today && pastTime_(s.schedule.researchTime, now)) { st.manager = today; fire("research", { then: "manager" }); }
    else if (st.manager !== today && st.research === today && pastTime_(s.schedule.planTime, now)) fire("manager");
  }
  if (st.content !== today && pastTime_(s.schedule.contentTime, now)) fire("content", { date: today });
  var adsDue = !st.ads || daysBetween_(st.ads, today) >= s.schedule.adsEveryDays;
  if (adsDue && pastTime_(s.schedule.adsTime, now)) fire("ads");
}

// ======================================================================
// Claude API (HTTP mentah melalui UrlFetchApp)
// ======================================================================
function fetchClaude_(key, body) {
  try {
    return UrlFetchApp.fetch(API_URL, {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { "x-api-key": key, "anthropic-version": API_VERSION },
      payload: JSON.stringify(body), timeoutSeconds: 300
    });
  } catch (e) {
    var m = String(e && e.message || e);
    if (/time/i.test(m)) throw new Error("Claude tidak menjawab dalam masa yang ditetapkan. Cuba lagi atau pilih model Laju di Tetapan.");
    throw e;
  }
}
function claudeAsk_(o) {
  var key = getApiKey_();
  if (!key) throw new Error("Tiada kunci API");
  var messages = [{ role: "user", content: o.user }];
  var body = {
    model: o.model || modelId_(), max_tokens: o.maxTokens || 6000,
    system: [{ type: "text", text: o.system, cache_control: { type: "ephemeral" } }],
    messages: messages, output_config: {}
  };
  if (o.effort) body.output_config.effort = o.effort;
  if (o.schema) body.output_config.format = { type: "json_schema", schema: o.schema };
  if (o.tools) body.tools = o.tools;
  var usage = { input: 0, output: 0 };
  var resp, tries = 0;
  while (tries++ < 8) {
    var http = fetchClaude_(key, body);
    var code = http.getResponseCode();
    var text = http.getContentText();
    if (code === 400 && body.output_config.effort && /effort/i.test(text)) { delete body.output_config.effort; continue; } // model tanpa sokongan effort
    if (code === 529 || code === 429) { Utilities.sleep(1500); if (tries < 3) continue; }
    if (code >= 400) {
      var msg = text;
      try { msg = JSON.parse(text).error.message; } catch (e) {}
      throw new Error("Claude API " + code + ": " + msg);
    }
    resp = JSON.parse(text);
    if (resp.usage) { usage.input += resp.usage.input_tokens || 0; usage.output += resp.usage.output_tokens || 0; }
    if (resp.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: resp.content }); continue; }
    break;
  }
  if (!resp) throw new Error("Claude tidak memberi jawapan");
  if (resp.stop_reason === "refusal") throw new Error("Claude menolak permintaan ini" + (resp.stop_details && resp.stop_details.explanation ? ": " + resp.stop_details.explanation : ""));
  if (resp.stop_reason === "max_tokens") throw new Error("Jawapan terpotong (max_tokens)");
  var out = resp.content.filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("\n");
  var data = out;
  if (o.schema) {
    try { data = JSON.parse(out); } catch (e) {
      var m = out.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Output bukan JSON yang sah");
      data = JSON.parse(m[0]);
    }
  }
  return { data: data, text: out, usage: usage, model: resp.model };
}
function langRule_(lang) {
  if (lang === "en") return "Write all output in English.";
  if (lang === "mix") return "Write in natural Malaysian style: Bahasa Malaysia mixed with common English marketing terms, the way Malaysian brands post on social media.";
  return "Tulis semua output dalam Bahasa Malaysia yang semula jadi dan mudah difahami (istilah pemasaran Inggeris yang biasa boleh dikekalkan).";
}
var BRIEF_RULE = " Be concise: short sentences, no filler, no repetition. Quality over quantity.";

// ======================================================================
// Skema output (structured outputs)
// ======================================================================
function S_(props) { return { type: "object", properties: props, required: Object.keys(props), additionalProperties: false }; }
var str_ = { type: "string" }, num_ = { type: "number" }, bool_ = { type: "boolean" };
function arr_(items) { return { type: "array", items: items }; }
var researchSchema = S_({ summary: str_, trends: arr_(S_({ title: str_, why_it_matters: str_, source: str_ })), search_queries: arr_(S_({ query: str_, intent: str_ })), competitor_moves: arr_(str_), opportunities: arr_(str_), hooks: arr_(str_), avoid: arr_(str_) });
var planSchema = S_({ week_start: str_, theme: str_, goal: str_, kpis: arr_(S_({ name: str_, target: str_ })), pillars: arr_(str_), schedule: arr_(S_({ day: str_, platform: str_, format: str_, idea: str_, cta: str_ })), budget: S_({ ads_rm: num_, note: str_ }), big_decisions: arr_(S_({ title: str_, detail: str_, amount_rm: num_, needs_owner: bool_ })), brief_for_content: str_, brief_for_ads: str_, manager_note: str_ });
var contentSchema = S_({ date: str_, focus: str_, posts: arr_(S_({ platform: str_, format: str_, hook: str_, caption: str_, hashtags: arr_(str_), cta: str_, best_time: str_ })), shot_list: arr_(S_({ id: str_, scene: str_, shot_type: str_, duration_s: num_, props: str_, talent: str_, notes: str_ })), poster_briefs: arr_(S_({ title: str_, headline: str_, subheadline: str_, visual_direction: str_, size: str_ })), creator_tips: arr_(str_) });
var adsSchema = S_({ ad_cuts: arr_(S_({ name: str_, source_shot_ids: arr_(str_), length_s: num_, hook: str_, script: str_, cta: str_, platform: str_, audience: str_ })), results_check: S_({ summary: str_, verdict: str_, actions: arr_(str_) }), budget_recommendation: S_({ daily_rm: num_, total_rm: num_, reason: str_ }), big_decisions: arr_(S_({ title: str_, detail: str_, amount_rm: num_, needs_owner: bool_ })) });

// ======================================================================
// Ejen (semua memerlukan kunci API)
// ======================================================================
function profileText_(p) {
  return ["Jenama: " + (p.brand || "(belum diisi)"), "Perniagaan: " + (p.business || "(belum diisi)"), "Produk/servis: " + (p.products || "(belum diisi)"), "Audiens sasaran: " + (p.audience || "(belum diisi)"), "Lokasi: " + p.location, "Platform: " + (p.platforms || []).join(", "), "Nada: " + p.tone, "USP: " + (p.usp || "-"), "Bajet iklan bulanan: RM" + p.monthlyAdsBudgetRM, "Nota pemilik: " + (p.notes || "-")].join("\n");
}

// 01 RESEARCH (Isnin pagi) - carian web, kemudian tukar nota kepada JSON
function runResearch_() {
  var profile = getProfile_();
  var search = claudeAsk_({
    system: "You are the Research agent for a small marketing team in " + profile.location + ". Today is " + today_() + ". Use web search (at most 3 searches) to find what is trending this week and what people are searching for, relevant to this organisation. Be concrete and recent. Cite the source (site name or URL) for every finding. Keep the notes compact (under 500 words). " + langRule_(profile.language) + BRIEF_RULE,
    user: "Business profile:\n" + profileText_(profile) + "\n\nFind: (1) 4 current trends/formats on " + (profile.platforms || []).join(", ") + " relevant to this organisation, (2) 5 search queries people type for this kind of product/service in " + profile.location + ", (3) 3 things competitors are doing, (4) 3-4 opportunities for this week, (5) 5 hook lines, (6) 3 things to avoid. Write organised notes with sources.",
    tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 3 }], effort: "low", maxTokens: 4000
  });
  var structured = claudeAsk_({ system: "Convert research notes into the required JSON. Keep every source. " + langRule_(profile.language), user: search.text, schema: researchSchema, effort: "low", maxTokens: 4000 });
  var usage = { input: search.usage.input + structured.usage.input, output: search.usage.output + structured.usage.output };
  var item = { id: newId_("rs"), createdAt: new Date().toISOString(), model: search.model, usage: usage, data: structured.data, notes: search.text };
  writeJSON_("research", item);
  pushHistory_("research-history", { id: item.id, createdAt: item.createdAt, data: item.data }, 12);
  return item;
}

// 02 MARKETING MANAGER (Isnin)
function runManager_() {
  var profile = getProfile_(), settings = getSettings_();
  var research = readJSON_("research", null), lastPlan = readJSON_("plan", null), metrics = recentMetrics_(14);
  var res = claudeAsk_({
    system: "You are the Marketing Manager agent. Each Monday you plan the week and write the brief for the Content agent and the Ads agent. Be specific, realistic for a small team whose content creators film with a phone, and tie every idea to the research. Decisions costing RM" + settings.bigBudgetRM + " or more, or anything strategic (new channel, collaboration, big discount), go into big_decisions with needs_owner=true; the Owner approves from their phone. Respect previous Owner decisions. week_start must be an ISO date (the Monday of this week). The schedule must cover all 7 days (Isnin..Ahad), one slot per day. At most 3 KPIs, 3 pillars, 3 big decisions; each brief under 120 words. " + langRule_(profile.language) + BRIEF_RULE,
    user: ["Today: " + today_() + " (" + DAY_MS[new Date().getDay()] + ")", "Business profile:\n" + profileText_(profile), "Weekly ads budget available: about RM" + Math.round(profile.monthlyAdsBudgetRM / 4), "Latest research (" + (research ? research.createdAt : "none") + "):\n" + (research ? JSON.stringify(research.data) : "No research yet - plan from the profile."), "Last week's plan:\n" + (lastPlan ? JSON.stringify(lastPlan.data) : "None"), "Metrics last 14 days:\n" + (metrics.length ? JSON.stringify(metrics) : "None"), "Owner decisions so far:\n" + approvalsContext_()].join("\n\n"),
    schema: planSchema, effort: "medium", maxTokens: 6000
  });
  var data = res.data;
  var item = { id: newId_("pl"), createdAt: new Date().toISOString(), model: res.model, usage: res.usage, data: data };
  writeJSON_("plan", item);
  pushHistory_("plan-history", { id: item.id, createdAt: item.createdAt, data: data }, 12);
  var decisions = (data.big_decisions || []).slice();
  if ((data.budget && data.budget.ads_rm || 0) >= settings.bigBudgetRM) decisions.push({ title: "Bajet iklan minggu ini", detail: data.budget.note, amount_rm: data.budget.ads_rm, needs_owner: true });
  item.approvalsAdded = queueApprovals_("Marketing manager", decisions, item.id);
  return item;
}

// 03 CONTENT (setiap hari)
function runContent_(date) {
  date = date || today_();
  var profile = getProfile_(), plan = readJSON_("plan", null), research = readJSON_("research", null);
  var idx = readJSON_("content-index", []) || [];
  var recent = idx.slice(0, 5).map(function (d) { return readJSON_("content/" + d, null); }).filter(Boolean);
  var dayName = DAY_MS[new Date(date + "T00:00:00").getDay()];
  var res = claudeAsk_({
    system: "You are the Content agent. Every day you prepare what the human content creator needs to film and post today: ready-to-paste captions, a numbered shot list (ids S1, S2, ...) that one person can film with a phone in under 45 minutes, and poster briefs for the designer/Canva. Follow the Marketing Manager's brief and today's slot in the weekly schedule. Do not repeat recent posts. Each shot needs a clear scene, shot type, duration in seconds, props, talent and practical notes. Produce 2-3 posts, 4-5 shots, 1 poster brief and 3 creator tips. " + langRule_(profile.language) + BRIEF_RULE,
    user: ["Date: " + date + " (" + dayName + ")", "Business profile:\n" + profileText_(profile), "Weekly plan and brief:\n" + (plan ? JSON.stringify(plan.data) : "No plan yet - create a sensible day of content from the profile."), "Research hooks/trends:\n" + (research ? JSON.stringify({ hooks: research.data.hooks, trends: research.data.trends, avoid: research.data.avoid }) : "None"), "Recent content (avoid repeating):\n" + (recent.length ? recent.map(function (c) { return c.data.date + ": " + c.data.focus + " | " + (c.data.posts || []).map(function (p) { return p.hook; }).join(" / "); }).join("\n") : "None")].join("\n\n"),
    schema: contentSchema, effort: "medium", maxTokens: 6000
  });
  var data = res.data;
  data.date = date;
  var prev = readJSON_("content/" + date, null);
  var item = { id: newId_("ct"), createdAt: new Date().toISOString(), model: res.model, usage: res.usage, data: data, filmed: (prev && prev.filmed) || {}, creatorNotes: (prev && prev.creatorNotes) || "" };
  writeJSON_("content/" + date, item);
  idx = idx.filter(function (d) { return d !== date; }); idx.unshift(date); idx.sort().reverse();
  writeJSON_("content-index", idx.slice(0, 90));
  return item;
}

// 05 ADS (setiap 2 hari)
function runAds_() {
  var profile = getProfile_(), settings = getSettings_(), plan = readJSON_("plan", null), metrics = recentMetrics_(14), lastAds = readJSON_("ads", null);
  var idx = readJSON_("content-index", []) || [];
  var packs = idx.slice(0, 7).map(function (d) { return readJSON_("content/" + d, null); }).filter(Boolean);
  var filmedSummary = packs.map(function (c) {
    return { date: c.data.date, focus: c.data.focus, shots: (c.data.shot_list || []).map(function (s) { return { id: c.data.date + "/" + s.id, scene: s.scene, filmed: !!(c.filmed && c.filmed[s.id]) }; }), hooks: (c.data.posts || []).map(function (p) { return p.hook; }), creatorNotes: c.creatorNotes || "" };
  });
  var res = claudeAsk_({
    system: "You are the Ads agent. Every 2 days you (1) propose 2-3 ad cuts built ONLY from footage the content creator has already marked as filmed (reference shots by their ids), each with a short edit script, (2) check results from the metrics the team entered and say plainly what is working and what to stop (3 actions max), (3) recommend the budget for the next 2 days within the weekly ads budget. Anything RM" + settings.bigBudgetRM + " or more, or any budget increase beyond the weekly plan, goes to big_decisions with needs_owner=true for the Owner to approve from their phone. " + langRule_(profile.language) + BRIEF_RULE,
    user: ["Today: " + today_(), "Business profile:\n" + profileText_(profile), "Ads brief from the Marketing Manager:\n" + (plan ? plan.data.brief_for_ads + "\nWeekly ads budget: RM" + plan.data.budget.ads_rm : "No plan yet"), "Content packs & filmed status (last 7 days):\n" + JSON.stringify(filmedSummary), "Metrics last 14 days:\n" + (metrics.length ? JSON.stringify(metrics) : "None entered yet"), "Previous ads run:\n" + (lastAds ? JSON.stringify(lastAds.data.results_check) : "None"), "Owner decisions so far:\n" + approvalsContext_()].join("\n\n"),
    schema: adsSchema, effort: "medium", maxTokens: 6000
  });
  var data = res.data;
  var item = { id: newId_("ad"), createdAt: new Date().toISOString(), model: res.model, usage: res.usage, data: data };
  writeJSON_("ads", item);
  pushHistory_("ads-history", { id: item.id, createdAt: item.createdAt, data: data }, 12);
  item.approvalsAdded = queueApprovals_("Ads", data.big_decisions || [], item.id);
  return item;
}

// ======================================================================
// Segmen: 1 Sekolah (SMK KL/Selangor + Swasta/Antarabangsa), 2 Sponsorship, 3 Agensi, 4 Sekolah Terpilih (diisi staf)
// Data dalam sheet Sekolah / Sponsorship / Agensi / SekolahTerpilih. Seed awal dalam SegmentSeed.gs (SEGMENT_SEED).
// ======================================================================
function segSheet_(kind) {
  var name = SEGMENTS[kind];
  if (!name) throw new Error("Segmen tidak dikenali: " + kind);
  return name;
}
function segList_(kind) {
  var name = segSheet_(kind);
  var cols = SHEETS[name];
  var hit = cacheGet_("seg:" + kind);
  if (hit) return hit;
  if (!rows_(name).length && typeof SEGMENT_SEED !== "undefined" && SEGMENT_SEED[kind]) segImport_(kind, false); // seed sekali bila sheet kosong
  var out = rows_(name).filter(function (r) { return String(r.id) !== ""; }).map(function (r) {
    var o = {};
    cols.forEach(function (c) { o[c] = r[c] === null || r[c] === undefined ? "" : (r[c] instanceof Date ? r[c].toISOString() : String(r[c])); });
    return o;
  });
  cachePut_("seg:" + kind, out, 1800);
  return out;
}
function segClean_(name, row, user) {
  var cols = SHEETS[name];
  var o = {};
  cols.forEach(function (c) { if (row[c] !== undefined && c !== "id" && c !== "updatedAt" && c !== "by") o[c] = String(row[c] === null ? "" : row[c]).trim(); });
  o.updatedAt = new Date().toISOString();
  o.by = user ? user.name : "import";
  return o;
}
function segSave_(kind, row, user) { // row tanpa id = tambah; dengan id = kemas kini
  var name = segSheet_(kind);
  var o = segClean_(name, row, user);
  var label = name === "Sponsorship" || name === "Agensi" || name === "Sekolah" ? "nama" : "sekolah";
  if (row.id) {
    var rows = rows_(name);
    for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(row.id)) { updateRow_(name, rows[i]._row, o); cacheDrop_("seg:" + kind); return { ok: true, id: String(row.id) }; }
    throw new Error("Rekod tidak dijumpai");
  }
  if (!o[label]) throw new Error("Nama diperlukan");
  o.id = newId_(kind.slice(0, 2));
  appendRow_(name, o);
  cacheDrop_("seg:" + kind);
  return { ok: true, id: o.id };
}
function segDelete_(kind, id) {
  var name = segSheet_(kind);
  var rows = rows_(name);
  for (var i = 0; i < rows.length; i++) if (String(rows[i].id) === String(id)) { sheet_(name).deleteRow(rows[i]._row); forget_(name); cacheDrop_("seg:" + kind); return { ok: true }; }
  throw new Error("Rekod tidak dijumpai");
}
// Import seed (SegmentSeed.gs). Tanpa force: hanya tambah rekod yang belum ada (padan nama+negeri). Dengan force: tambah semua.
function segImport_(kind, force) {
  var name = segSheet_(kind);
  if (typeof SEGMENT_SEED === "undefined" || !SEGMENT_SEED[kind]) return { ok: true, added: 0, note: "tiada seed" };
  var cols = SHEETS[name];
  var existing = rows_(name);
  var seen = {};
  existing.forEach(function (r) { seen[(String(r.nama || r.sekolah) + "|" + String(r.negeri || "")).toLowerCase()] = true; });
  var now = new Date().toISOString();
  var out = [];
  SEGMENT_SEED[kind].forEach(function (s) {
    var k = (String(s.nama || s.sekolah || "") + "|" + String(s.negeri || "")).toLowerCase();
    if (!force && seen[k]) return;
    seen[k] = true;
    var o = {}; cols.forEach(function (c) { o[c] = s[c] === undefined || s[c] === null ? "" : String(s[c]); });
    o.id = newId_(kind.slice(0, 2)); o.updatedAt = now; o.by = "seed";
    out.push(cols.map(function (c) { return o[c]; }));
  });
  if (out.length) {
    var sh = sheet_(name);
    sh.getRange(sh.getLastRow() + 1, 1, out.length, cols.length).setValues(out);
    forget_(name);
    cacheDrop_("seg:" + kind);
  }
  return { ok: true, added: out.length, total: rows_(name).length };
}
// Carian AI: Claude + web search mencadangkan rekod baharu untuk segmen (pengguna semak dahulu sebelum tambah)
function segAi_(kind, query) {
  var name = segSheet_(kind);
  if (!hasKey_()) throw new Error("Kunci API Anthropic belum dipasang. Owner/PIC: Tetapan > Claude API.");
  if (!query) throw new Error("Tulis apa yang hendak dicari");
  var cols = SHEETS[name].filter(function (c) { return ["id", "updatedAt", "by", "pic", "pic_staf", "nota", "catatan"].indexOf(c) < 0; });
  var props = {}; cols.forEach(function (c) { props[c] = str_; });
  var schema = S_({ rows: arr_(S_(props)), note: str_ });
  var ctx = { sekolah: "schools in Malaysia (SMK government secondary schools, private secondary schools, international schools). kategori must be SMK, Swasta or Antarabangsa.", sponsorship: "scholarships / sponsorships / study loans for university students in Malaysia that are open to students in general to apply (note whether private-university students are eligible in ipts_layak: Ya/Tidak/Tidak pasti). jenis: Biasiswa, Pinjaman, Pinjaman boleh ubah, Bantuan or Zakat.", agensi: "government and private agencies in Malaysia related to education (ministries, Jabatan Pendidikan Negeri, Pejabat Pendidikan Daerah, state Yayasan, GLC foundations, associations). kategori: Kerajaan Persekutuan, Jabatan Pendidikan Negeri, Pejabat Pendidikan Daerah, Yayasan Negeri, Agensi Kerajaan Lain or Swasta / NGO / Persatuan.", terpilih: "schools in Malaysia that could be adopted (sekolah angkat) by a private university." }[kind];
  var existing = segList_(kind).map(function (r) { return r.nama || r.sekolah; }).filter(String);
  var res = claudeAsk_({
    system: "You are a research assistant for a Malaysian private university's Corporate Marketing, Sponsorship & School team. Use web search (at most 4 searches) to find " + ctx + " Return only facts you found; leave a field empty string if unknown, never guess phone numbers, emails or amounts. Use official sources and put the official website in laman/link. Write text fields in Bahasa Malaysia. Skip entries already in the list given. Return at most 15 rows.",
    user: "Search request: " + query + "\n\nAlready in our list (skip these):\n" + existing.slice(0, 400).join("; "),
    tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 4 }], schema: schema, effort: "low", maxTokens: 6000
  });
  return { rows: res.data.rows || [], note: res.data.note || "", usage: res.usage };
}

// ======================================================================
// Proksi AI untuk laman statik (docs/ v3: login + data dalam pelayar).
// Staf disahkan dengan config.js yang sama yang laman guna (diambil dari GitHub Pages, cache 10 minit),
// hash kata laluan dikira di sini dengan formula yang sama seperti app.js ph(id, pw).
// Script Properties: ANTHROPIC_API_KEY, AI_MODEL (pilihan), DAILY_LIMIT (lalai 30 sehari setiap staf),
// PWH_<ID> = {h, base} bila staf menukar kata laluan sendiri (mencerminkan mk_pw dalam pelayar).
// ======================================================================
var AI_DAILY_LIMIT_DEFAULT = 30;
function aiProxy_(b) {
  if (b.aiAction === "photos") return { ok: true, data: photoThumbs_() }; // thumbnail avatar semua staf (tanpa kata laluan)
  var s = aiAuth_(b.id, b.pw);
  if (b.aiAction === "photoSet" || b.aiAction === "photoDel" || b.aiAction === "photoFull") return photoAction_(s, b);
  var props = PropertiesService.getScriptProperties();
  var act = b.aiAction || "run";
  if (act === "status") {
    return { ok: true, data: { hasKey: !!getApiKey_(), keyHint: aiKeyHint_(), model: aiModel_(), models: MODELS, limit: aiLimit_(), used: aiUsed_(s.id), role: s.role } };
  }
  if (act === "setKey") {
    if (s.role !== "owner") throw new Error("Hanya Owner boleh menukar kunci API");
    if (b.clear) props.deleteProperty("ANTHROPIC_API_KEY");
    else if (b.key) {
      var k = String(b.key).trim();
      if (!/^sk-ant-/.test(k)) throw new Error("Kunci tidak sah. Kunci Anthropic bermula dengan sk-ant-");
      props.setProperty("ANTHROPIC_API_KEY", k);
    }
    if (b.model && MODELS[b.model]) props.setProperty("AI_MODEL", b.model);
    if (b.limit) props.setProperty("DAILY_LIMIT", String(Math.max(1, Math.min(500, Number(b.limit) || AI_DAILY_LIMIT_DEFAULT))));
    return { ok: true, data: { hasKey: !!getApiKey_(), keyHint: aiKeyHint_(), model: aiModel_(), limit: aiLimit_() } };
  }
  if (act === "testKey") {
    if (s.role !== "owner") throw new Error("Hanya Owner boleh menguji kunci");
    var r = claudeAsk_({ system: "Reply with exactly: OK", user: "ping", maxTokens: 20, model: aiModel_() });
    return { ok: true, data: { reply: r.text, model: r.model } };
  }
  if (act === "pwSet") {
    var npw = String(b.npw || "");
    if (npw.length < 8) throw new Error("Kata laluan baharu terlalu pendek");
    props.setProperty("PWH_" + s.id, JSON.stringify({ h: aiHash_(s.id, npw), base: s.ph }));
    CacheService.getScriptCache().remove(aiAuthKey_(s.id, b.pw));
    return { ok: true, data: {} };
  }
  if (/^meta/.test(act)) return metaAction_(s, b); // sambungan Meta (Facebook/Instagram) untuk idea content
  if (act !== "run") throw new Error("Tindakan tidak dikenali");
  // ---- jana ----
  if (s.role === "viewer") throw new Error("Peranan Lihat sahaja tidak boleh menggunakan AI");
  if (!getApiKey_()) throw new Error("Kunci API Anthropic belum dipasang. Owner pasang di Tetapan > Sambungan AI.");
  var prompt = String(b.prompt || "");
  if (!prompt.trim()) throw new Error("Prompt kosong");
  if (prompt.length > 60000) throw new Error("Prompt terlalu panjang");
  var used = aiUsed_(s.id);
  if (used >= aiLimit_()) throw new Error("Had harian " + aiLimit_() + " permintaan AI telah dicapai. Cuba esok.");
  // effort medium: jawapan lebih pantas (kurang token berfikir) dengan kualiti yang mencukupi; model yang tidak menyokong effort akan cuba semula tanpanya
  var opts = { system: "Follow the user's instructions exactly. When a JSON format is requested, reply with valid JSON only, no code fences.", user: prompt, maxTokens: 8000, model: aiModel_(), effort: "medium" };
  if (/use web search/i.test(prompt)) opts.tools = [{ type: "web_search_20260209", name: "web_search", max_uses: 2 }];
  var res = claudeAsk_(opts);
  aiCount_(s.id, used + 1);
  return { ok: true, text: res.text, model: res.model, usage: res.usage };
}
function aiModel_() { var m = PropertiesService.getScriptProperties().getProperty("AI_MODEL"); return MODELS[m] ? m : "claude-sonnet-5-5"; }
function aiLimit_() { return Number(PropertiesService.getScriptProperties().getProperty("DAILY_LIMIT")) || AI_DAILY_LIMIT_DEFAULT; }
function aiKeyHint_() { var k = getApiKey_(); return k ? k.slice(0, 7) + "…" + k.slice(-4) : ""; }
function aiDayKey_(id) { return "AIUSE_" + Utilities.formatDate(new Date(), "Asia/Kuala_Lumpur", "yyyyMMdd") + "_" + id; }
function aiUsed_(id) { return Number(CacheService.getScriptCache().get(aiDayKey_(id))) || 0; }
function aiCount_(id, n) { CacheService.getScriptCache().put(aiDayKey_(id), String(n), 21600); }
function sha256hex_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (x) { return ("0" + (x & 255).toString(16)).slice(-2); }).join("");
}
// Sama seperti app.js: h = sha256("uoc-mf|" + id.toLowerCase() + "|" + pw); ulang 2000 kali h = sha256(h + "|" + pw)
function aiHash_(id, pw) { var h = sha256hex_("uoc-mf|" + String(id).toLowerCase() + "|" + pw); for (var i = 0; i < 2000; i++) h = sha256hex_(h + "|" + pw); return h; }
function aiAuthKey_(id, pw) { return "AIAUTH_" + sha256hex_("k|" + id + "|" + pw).slice(0, 40); }
// Senarai staf dari config.js laman: cache 1 jam (kurangkan masa setiap panggilan); salinan dalam Properties jika laman tidak dapat dibaca.
// fresh=true memaksa baca semula (cth. selepas Owner mengemas kini config.js dan staf baharu cuba log masuk).
function aiStaff_(fresh) {
  var c = CacheService.getScriptCache(), hit = !fresh && c.get("AI_STAFF");
  if (hit) return JSON.parse(hit);
  var props = PropertiesService.getScriptProperties(), list;
  try {
    var txt = UrlFetchApp.fetch(SITE_URL + "config.js?t=" + Date.now(), { muteHttpExceptions: true }).getContentText();
    var m = txt.match(/APP_CONFIG\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if (!m) throw new Error("config.js laman tidak dapat dibaca");
    list = (JSON.parse(m[1]).staff || []).map(function (s) { return { id: s.id, name: s.name, role: s.role || "staff", ph: s.ph }; });
    props.setProperty("AI_STAFF_COPY", JSON.stringify(list));
  } catch (e) {
    var copy = props.getProperty("AI_STAFF_COPY"); if (!copy) throw e;
    list = JSON.parse(copy);
  }
  c.put("AI_STAFF", JSON.stringify(list), 3600);
  return list;
}
function aiAuth_(id, pw) {
  id = String(id || "").trim(); pw = String(pw || "");
  if (!id || !pw) throw new Error("Kata laluan diperlukan");
  var find = function (list) { return list.filter(function (x) { return x.id.toLowerCase() === id.toLowerCase(); })[0]; };
  var s = find(aiStaff_());
  if (!s || !s.ph) { s = find(aiStaff_(true)); if (!s || !s.ph) throw new Error("Staf tidak dikenali"); } // staf baharu: baca semula config.js
  var cache = CacheService.getScriptCache(), ck = aiAuthKey_(s.id, pw);
  var ov = null; try { ov = JSON.parse(PropertiesService.getScriptProperties().getProperty("PWH_" + s.id) || "null"); } catch (e) {}
  var expected = ov && ov.base === s.ph ? ov.h : s.ph;
  if (cache.get(ck) !== expected) {
    var h = aiHash_(s.id, pw);
    if (h !== expected) {
      // mungkin kata laluan baru ditukar dalam config.js (cache 1 jam): baca semula sekali sebelum menolak
      var s2 = find(aiStaff_(true));
      var exp2 = s2 && s2.ph ? (ov && ov.base === s2.ph ? ov.h : s2.ph) : null;
      if (!exp2 || h !== exp2) throw new Error("Kata laluan salah");
      s = s2; expected = exp2;
    }
    cache.put(ck, expected, 21600);
  }
  return s;
}

// ======================================================================
// Gambar staf (muat naik sendiri, full HD). Disimpan dalam sheet "Photos" Google Sheet data:
// lajur A key ("<ID>|thumb" atau "<ID>|full"), B updatedAt, C bilangan cebisan, D.. cebisan data URL (45k aksara setiap sel; had sel 50k).
// Staf boleh tukar gambar sendiri; Owner boleh tukar gambar sesiapa.
// ======================================================================
var PHOTO_CHUNK = 45000;
function photoSheet_() {
  var ss = getSS_(), sh = ss.getSheetByName("Photos");
  if (!sh) { sh = ss.insertSheet("Photos"); sh.appendRow(["key", "updatedAt", "chunks", "data"]); sh.setFrozenRows(1); }
  return sh;
}
function photoRows_() {
  var sh = photoSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  var w = sh.getLastColumn();
  return sh.getRange(2, 1, last - 1, w).getValues().map(function (r, i) { return { row: i + 2, key: String(r[0]), at: r[1], n: Number(r[2]) || 0, data: r.slice(3, 3 + (Number(r[2]) || 0)).join("") }; });
}
function photoPut_(key, dataUrl) {
  var sh = photoSheet_(), rows = photoRows_(), hit = rows.filter(function (r) { return r.key === key; })[0];
  var parts = []; for (var i = 0; i < dataUrl.length; i += PHOTO_CHUNK) parts.push(dataUrl.slice(i, i + PHOTO_CHUNK));
  var row = hit ? hit.row : sh.getLastRow() + 1;
  if (hit) sh.getRange(row, 1, 1, sh.getLastColumn()).clearContent();
  sh.getRange(row, 1, 1, 3 + parts.length).setValues([[key, new Date().toISOString(), parts.length].concat(parts)]);
}
function photoDel_(key) { photoRows_().filter(function (r) { return r.key === key; }).reverse().forEach(function (r) { photoSheet_().deleteRow(r.row); }); }
function photoThumbs_() {
  var c = CacheService.getScriptCache(), hit = cacheGet_("PHOTO_THUMBS");
  if (hit) return hit;
  var out = {};
  photoRows_().forEach(function (r) { var m = r.key.match(/^(.+)\|thumb$/); if (m) out[m[1]] = { src: r.data, at: r.at }; });
  cachePut_("PHOTO_THUMBS", out, 1800);
  return out;
}
function photoAction_(s, b) {
  var target = String(b.target || s.id);
  if (target !== s.id && s.role !== "owner") throw new Error("Hanya Owner boleh menukar gambar staf lain");
  if (!aiStaff_().some(function (x) { return x.id === target; })) throw new Error("Staf tidak dikenali");
  if (b.aiAction === "photoFull") { var f = photoRows_().filter(function (r) { return r.key === target + "|full"; })[0]; return { ok: true, data: { src: f ? f.data : "" } }; }
  if (b.aiAction === "photoDel") { photoDel_(target + "|thumb"); photoDel_(target + "|full"); cacheDrop_("PHOTO_THUMBS"); return { ok: true, data: {} }; }
  var thumb = String(b.thumb || ""), full = String(b.full || "");
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(thumb) || !/^data:image\/(jpeg|png|webp);base64,/.test(full)) throw new Error("Format gambar tidak sah");
  if (thumb.length > 300000) throw new Error("Thumbnail terlalu besar");
  if (full.length > 6000000) throw new Error("Gambar terlalu besar (had ~4 MB)");
  photoPut_(target + "|thumb", thumb); photoPut_(target + "|full", full);
  cacheDrop_("PHOTO_THUMBS");
  return { ok: true, data: { src: thumb } };
}

// =====================================================================
// SAMBUNGAN META (Facebook / Instagram Graph API) - cari idea content
// Token Meta disimpan dalam Script Properties (META_TOKEN), tidak pernah dihantar ke laman.
// Properties: META_TOKEN, META_IG_ID (akaun Instagram Business/Creator UoC), META_ACCT (JSON ringkas akaun), META_VER (versi Graph, lalai v26.0)
// Sumber data:
//   - own   : post Instagram akaun kita sendiri (instagram_basic + pages_read_engagement)
//   - rival : post awam akaun Business/Creator lain melalui business_discovery (+ instagram_manage_insights)
//   - tag   : top_media hashtag (perlu App Review "Instagram Public Content Access"; had 30 hashtag unik / 7 hari)
// =====================================================================
var META_VER_DEFAULT = "v26.0";
var META_MEDIA_FIELDS = "id,caption,media_type,comments_count,like_count,permalink,timestamp";
function metaVer_() { var v = PropertiesService.getScriptProperties().getProperty("META_VER"); return /^v\d+\.\d+$/.test(v || "") ? v : META_VER_DEFAULT; }
function metaToken_() { return PropertiesService.getScriptProperties().getProperty("META_TOKEN") || ""; }
function metaReq_(path, token) { // permintaan untuk UrlFetchApp.fetchAll; token dalam header supaya tidak masuk URL/log
  return { url: "https://graph.facebook.com/" + metaVer_() + path, method: "get", muteHttpExceptions: true, headers: { Authorization: "Bearer " + token } };
}
function metaParse_(res) {
  var code = res.getResponseCode(), j = {};
  try { j = JSON.parse(res.getContentText()); } catch (e) { j = {}; }
  if (code >= 200 && code < 300 && !j.error) return { ok: true, data: j };
  var er = j.error || {}, msg = er.message || ("HTTP " + code);
  if (er.code === 190) msg = "Token Meta tamat tempoh atau tidak sah. Jana token baharu dan simpan semula di Tetapan.";
  else if (er.code === 10 || er.code === 200 || /permission/i.test(msg)) msg = "Kebenaran Meta tidak mencukupi: " + msg;
  else if (er.code === 4 || er.code === 17 || er.code === 32 || er.code === 613) msg = "Had panggilan Meta dicapai. Cuba lagi dalam sejam.";
  return { ok: false, error: msg, code: er.code || code };
}
function metaGet_(path, token) { return metaParse_(UrlFetchApp.fetch(metaReq_(path, token).url, metaReq_(path, token))); }
function metaTagErr_(e) { return /permission|kebenaran/i.test(e) ? "Carian hashtag perlu kelulusan Meta (App Review: Instagram Public Content Access). " + e : e; }
function metaClean_(m, src, key) { // ringkaskan satu post untuk laman (kapsyen dipendekkan)
  var likes = Number(m.like_count) || 0, com = Number(m.comments_count) || 0;
  return { src: src, key: key, id: m.id, caption: String(m.caption || "").slice(0, 400), type: m.media_type || "", likes: m.like_count == null ? null : likes, comments: com, ts: m.timestamp || "", url: m.permalink || "", score: likes + 3 * com };
}
// Cari akaun Instagram yang disambung pada token (Page -> instagram_business_account)
function metaFindAccount_(token, wantId) {
  var r = metaGet_("/me/accounts?fields=name,instagram_business_account{id,username,followers_count,media_count}&limit=50", token);
  var pages = r.ok ? (r.data.data || []) : [];
  var hit = pages.filter(function (p) { return p.instagram_business_account && (!wantId || p.instagram_business_account.id === wantId); })[0];
  if (hit) { var ig = hit.instagram_business_account; return { igId: ig.id, igUser: ig.username || "", followers: ig.followers_count || 0, media: ig.media_count || 0, page: hit.name || "" }; }
  if (wantId) { // token Page / System User yang tidak senaraikan Page: semak terus ID Instagram yang diberi
    var d = metaGet_("/" + encodeURIComponent(wantId) + "?fields=id,username,followers_count,media_count", token);
    if (d.ok) return { igId: d.data.id, igUser: d.data.username || "", followers: d.data.followers_count || 0, media: d.data.media_count || 0, page: "" };
    throw new Error(d.error);
  }
  if (!r.ok) throw new Error(r.error);
  throw new Error("Tiada akaun Instagram Business/Creator yang disambung pada Page untuk token ini. Sambungkan Instagram UoC ke Facebook Page, atau isi ID akaun Instagram.");
}
function metaAction_(s, b) {
  var props = PropertiesService.getScriptProperties(), act = b.aiAction;
  var acct = function () { try { return JSON.parse(props.getProperty("META_ACCT") || "null"); } catch (e) { return null; } };
  if (act === "metaStatus") return { ok: true, data: { hasToken: !!metaToken_(), acct: acct(), ver: metaVer_() } };
  if (act === "metaSet") {
    if (s.role !== "owner") throw new Error("Hanya Owner boleh menukar sambungan Meta");
    if (b.clear) { ["META_TOKEN", "META_IG_ID", "META_ACCT"].forEach(function (k) { props.deleteProperty(k); }); return { ok: true, data: { hasToken: false, acct: null, ver: metaVer_() } }; }
    if (b.ver) { if (!/^v\d+\.\d+$/.test(String(b.ver))) throw new Error("Versi Graph tidak sah (cth. v26.0)"); props.setProperty("META_VER", String(b.ver)); }
    var tok = String(b.token || "").trim() || metaToken_();
    if (!tok) throw new Error("Masukkan token akses Meta");
    if (!/^[A-Za-z0-9_\-|.]{40,}$/.test(tok)) throw new Error("Token Meta tidak sah (biasanya bermula dengan EAA...)");
    var a = metaFindAccount_(tok, String(b.igId || "").trim().replace(/\D/g, "") || props.getProperty("META_IG_ID") || "");
    a.checkedAt = new Date().toISOString();
    props.setProperty("META_TOKEN", tok); props.setProperty("META_IG_ID", a.igId); props.setProperty("META_ACCT", JSON.stringify(a));
    return { ok: true, data: { hasToken: true, acct: a, ver: metaVer_() } };
  }
  if (act !== "metaIdeas") throw new Error("Tindakan tidak dikenali");
  if (s.role === "viewer") throw new Error("Peranan Lihat sahaja tidak boleh mencari idea");
  var token = metaToken_(), igId = props.getProperty("META_IG_ID");
  if (!token || !igId) throw new Error("Sambungan Meta belum dipasang. Owner pasang di Tetapan > Sambungan Meta.");
  var tags = (Array.isArray(b.tags) ? b.tags : []).map(function (x) { return String(x).replace(/^#/, "").replace(/[^\p{L}\p{N}_]/gu, "").toLowerCase(); }).filter(Boolean).slice(0, 5);
  var rivals = (Array.isArray(b.rivals) ? b.rivals : []).map(function (x) { return String(x).replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, "").toLowerCase(); }).filter(Boolean).slice(0, 6);
  var own = b.own !== false;
  var ck = "META_IDEAS_" + sha256hex_([own, tags.join(","), rivals.join(","), metaVer_()].join("|")).slice(0, 32);
  if (!b.fresh) { var hitc = cacheGet_(ck); if (hitc) { hitc.cached = true; return { ok: true, data: hitc }; } }
  // 1) ID hashtag (disimpan kekal dalam Properties; ID hashtag tidak berubah)
  var tagIds = {}, need = [];
  tags.forEach(function (t) { var id = props.getProperty("META_HT_" + t); if (id) tagIds[t] = id; else need.push(t); });
  var errors = [];
  if (need.length) {
    var rs = UrlFetchApp.fetchAll(need.map(function (t) { return metaReq_("/ig_hashtag_search?user_id=" + igId + "&q=" + encodeURIComponent(t), token); }));
    rs.forEach(function (res, i) { var p = metaParse_(res); var id = p.ok && p.data.data && p.data.data[0] && p.data.data[0].id; if (id) { tagIds[need[i]] = id; props.setProperty("META_HT_" + need[i], id); } else errors.push({ src: "tag", key: need[i], error: p.ok ? "Hashtag tidak dijumpai" : metaTagErr_(p.error) }); });
  }
  // 2) semua sumber serentak
  var jobs = [];
  if (own) jobs.push({ src: "own", key: (acct() || {}).igUser || "uoc", req: metaReq_("/" + igId + "/media?fields=" + META_MEDIA_FIELDS + "&limit=25", token) });
  Object.keys(tagIds).forEach(function (t) { jobs.push({ src: "tag", key: t, req: metaReq_("/" + tagIds[t] + "/top_media?user_id=" + igId + "&fields=" + META_MEDIA_FIELDS + "&limit=20", token) }); });
  rivals.forEach(function (u) { jobs.push({ src: "rival", key: u, req: metaReq_("/" + igId + "?fields=" + encodeURIComponent("business_discovery.username(" + u + "){username,name,followers_count,media_count,media.limit(12){" + META_MEDIA_FIELDS + "}}"), token) }); });
  var items = [], accounts = [];
  var out = jobs.length ? UrlFetchApp.fetchAll(jobs.map(function (j) { return j.req; })) : [];
  out.forEach(function (res, i) {
    var j = jobs[i], p = metaParse_(res);
    if (!p.ok) { errors.push({ src: j.src, key: j.key, error: j.src === "tag" ? metaTagErr_(p.error) : p.error }); return; }
    if (j.src === "rival") {
      var bd = p.data.business_discovery || {}, media = (bd.media && bd.media.data) || [];
      var cl = media.map(function (m) { return metaClean_(m, "rival", j.key); });
      var eng = cl.length ? Math.round(cl.reduce(function (a, m) { return a + (m.likes || 0) + m.comments; }, 0) / cl.length) : 0;
      accounts.push({ username: bd.username || j.key, name: bd.name || "", followers: bd.followers_count || 0, posts: bd.media_count || 0, avgEng: eng });
      items = items.concat(cl);
    } else items = items.concat(((p.data && p.data.data) || []).map(function (m) { return metaClean_(m, j.src, j.key); }));
  });
  var data = { fetchedAt: new Date().toISOString(), acct: acct(), tags: tags, rivals: rivals, own: own, items: items, accounts: accounts, errors: errors };
  cachePut_(ck, data, 3 * 3600); // simpan 3 jam supaya tidak membazir had panggilan Meta
  return { ok: true, data: data };
}
