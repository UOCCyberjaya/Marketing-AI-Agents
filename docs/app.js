// app.js - Marketing Flow · AI Agents (UoC). Laman statik GitHub Pages: tanpa pelayan, tanpa API, tanpa kunci.
// Data segmen dibaca dari data/*.json; suntingan, profil, hasil ejen disimpan dalam localStorage peranti ini.
// Ejen AI menjana prompt (prompts.js) untuk disalin ke AI pilihan pengguna; jawapan JSON ditampal semula.
"use strict";
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

// ---------- bahasa ----------
var LANG = localStorage.getItem("mk_lang") === "en" ? "en" : "ms";
function t(k, v) {
  var s = (I18N[LANG] && I18N[LANG][k]); if (s == null) s = I18N.ms[k]; if (s == null) s = k;
  if (v) s = s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : ""; });
  return s;
}
function hasT(k) { return I18N[LANG] && I18N[LANG][k] != null; }
function setLang(l) { LANG = l === "en" ? "en" : "ms"; localStorage.setItem("mk_lang", LANG); document.documentElement.lang = LANG === "en" ? "en" : "ms"; document.title = t("app_title"); if (!$("#login").hidden) showLogin(); else render(); }
function locale() { return LANG === "en" ? "en-GB" : "ms-MY"; }

// ---------- storan tempatan ----------
function cget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function cset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast(t("storage_full"), true); } }

var SEED = {};                 // data asal dari data/*.json
var view = "home", sub = null;
var segUI = {};
var cDate = null;              // tarikh pakej Content yang sedang dipilih
var NEGERI = ["WP Kuala Lumpur", "Selangor", "WP Putrajaya", "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis", "Pulau Pinang", "Sabah", "Sarawak", "Terengganu", "WP Labuan", "Persekutuan"];
var STATUS_TERPILIH = ["Dicadang", "Dihubungi", "Lawatan", "MoU", "Aktif", "Tidak berjaya"];
var DEFAULT_PROFILE = { brand: "Universiti Cyberjaya", business: "", products: "", audience: "", location: "Malaysia", platforms: ["TikTok", "Instagram", "Facebook"], tone: "mesra, jujur, santai tapi profesional", language: "ms", usp: "", monthlyAdsBudgetRM: 1500, bigBudgetRM: 500, notes: "" };
function P() { var base = Object.assign({}, DEFAULT_PROFILE, (window.APP_CONFIG || {}).profile || {}); return isOwner() && cfgGet().profile ? Object.assign(base, cfgGet().profile) : base; }

// ---------- util ----------
function toast(msg, bad) {
  var el = $("#toast"); el.textContent = msg; el.className = "toast" + (bad ? " bad" : ""); el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(function () { el.hidden = true; }, bad ? 4200 : 2400);
}
function copy(text, msg) {
  var done = function () { toast(msg || t("copied")); };
  var fb = function () { var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { toast(t("copy_fail"), true); } document.body.removeChild(ta); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(fb); else fb();
}
function fmtTime(iso) {
  if (!iso) return "-"; var d = new Date(iso); if (isNaN(d)) return String(iso);
  return d.toLocaleDateString(locale(), { day: "2-digit", month: "short" }) + " " + d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
}
function linkify(u) { u = String(u || "").trim(); if (!u) return ""; if (!/^https?:\/\//i.test(u)) u = "https://" + u; return u; }
function telHref(x) { return "tel:" + String(x || "").replace(/[^+\d]/g, ""); }
function uid(p) { return (p || "n") + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function download(name, text, type) {
  var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function csvCell(v) { v = String(v == null ? "" : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
var sha256hex = (function () {
  var K = [], H0 = [], pr = [];
  for (var c = 2; pr.length < 64; c++) { var ok = true; for (var d = 2; d * d <= c; d++) if (c % d === 0) { ok = false; break; } if (ok) pr.push(c); }
  function fr(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
  for (var q = 0; q < 64; q++) K[q] = fr(Math.pow(pr[q], 1 / 3)); for (q = 0; q < 8; q++) H0[q] = fr(Math.pow(pr[q], 1 / 2));
  function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
  return function (str) {
    var s = unescape(encodeURIComponent(str)), b = [], i;
    for (i = 0; i < s.length; i++) b.push(s.charCodeAt(i));
    var l = b.length * 8; b.push(0x80); while (b.length % 64 !== 56) b.push(0);
    var hi = Math.floor(l / 4294967296), lo = l >>> 0;
    b.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var H = H0.slice(), w = new Array(64);
    for (var o = 0; o < b.length; o += 64) {
      for (i = 0; i < 16; i++) w[i] = (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3];
      for (i = 16; i < 64; i++) { var s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      var A = H[0], B = H[1], C = H[2], D = H[3], E = H[4], F = H[5], G = H[6], Hh = H[7];
      for (i = 0; i < 64; i++) { var S1 = rr(E, 6) ^ rr(E, 11) ^ rr(E, 25), ch = (E & F) ^ (~E & G), t1 = (Hh + S1 + ch + K[i] + w[i]) | 0, S0 = rr(A, 2) ^ rr(A, 13) ^ rr(A, 22), mj = (A & B) ^ (A & C) ^ (B & C), t2 = (S0 + mj) | 0; Hh = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0; }
      H[0] = (H[0] + A) | 0; H[1] = (H[1] + B) | 0; H[2] = (H[2] + C) | 0; H[3] = (H[3] + D) | 0; H[4] = (H[4] + E) | 0; H[5] = (H[5] + F) | 0; H[6] = (H[6] + G) | 0; H[7] = (H[7] + Hh) | 0;
    }
    return H.map(function (x) { return ("00000000" + (x >>> 0).toString(16)).slice(-8); }).join("");
  };
})();
function ph(id, pw) { var h = sha256hex("uoc-mf|" + String(id).toLowerCase() + "|" + pw); for (var i = 0; i < 2000; i++) h = sha256hex(h + "|" + pw); return h; }
var SESSION_PW = (function () { try { var o = JSON.parse(sessionStorage.getItem("mk_spw") || "null"); return o && o.u === localStorage.getItem("mk_user") ? o.p : ""; } catch (e) { return ""; } })();
// simpan / buang kata laluan sesi (hanya untuk tab ini; dibuang bila tab ditutup atau log keluar)
function setSessPw(pw) { SESSION_PW=pw||""; try { if (pw) sessionStorage.setItem("mk_spw", JSON.stringify({ u: localStorage.getItem("mk_user"), p: pw })); else sessionStorage.removeItem("mk_spw"); } catch (e) {} }
function aiUrl() { var c = cfgGet(); return c.aiUrl || (window.APP_CONFIG || {}).aiUrl || ""; }
function phA(id, pw) {
  var sub = window.crypto && window.crypto.subtle; if (!sub || !window.TextEncoder) return new Promise(function (res) { setTimeout(function () { res(ph(id, pw)); }, 0); });
  var enc = new TextEncoder(), hex = function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); };
  var h = function (s) { return sub.digest("SHA-256", enc.encode(s)).then(hex); };
  var p = h("uoc-mf|" + String(id).toLowerCase() + "|" + pw);
  for (var i = 0; i < 2000; i++) p = p.then(function (x) { return h(x + "|" + pw); });
  return p;
}
function cfgGet() { return cget("mk_cfg", {}); }
function staffList() { var c = cfgGet(); return c.staff || (window.APP_CONFIG || {}).staff || []; }
function saveStaff(list) { var c = cfgGet(); c.staff = list; cset("mk_cfg", c); }
function me() { var id = localStorage.getItem("mk_user"); return staffList().filter(function (s) { return s.id === id; })[0] || null; }
function fullName() { var u = me(); return u ? u.name : ""; }
function roleOf() { var u = me(); return u ? (/^(owner|manager|viewer)$/.test(u.role) ? u.role : "staff") : ""; }
function canEdit() { return roleOf() !== "viewer"; }
function isOwner() { return roleOf() === "owner"; }
function canApprove() { return roleOf() === "owner" || roleOf() === "manager"; }
function expectedHash(s) { var o = cget("mk_pw", {})[s.id]; return o && o.base === s.ph ? o.h : s.ph; }
var DEF_CACHE = {};
function defaultPwUsers() { return staffList().filter(function (s) { return s.ph && DEF_CACHE[s.id + s.ph] === true; }); }
function scanDefaultPw(done) { var todo = staffList().filter(function (s) { return s.ph && DEF_CACHE[s.id + s.ph] === undefined; }); if (!todo.length) return done(); Promise.all(todo.map(function (s) { return phA(s.id, DEFAULT_PW).then(function (h) { DEF_CACHE[s.id + s.ph] = h === s.ph; }); })).then(done); }
function genPw() { var al = "abcdefghjkmnpqrstuvwxyz23456789", o = "", r = new Uint32Array(8); (window.crypto || window.msCrypto).getRandomValues(r); for (var i = 0; i < 8; i++) o += al[r[i] % al.length]; return o; }
// Gambar staf: medan "photo" dalam config.js (cth. "staff/UOC436.jpg"); tiada gambar = inisial / logo UoC.
function photoOf(u) { if (!u) return ""; var p = cget("mk_photos", {})[u.id]; return p && p.src ? p.src : (u.photo ? String(u.photo) : ""); }
// Ambil thumbnail semua staf dari proksi (cache dalam localStorage); lukis semula jika berubah.
function loadPhotos() {
  if (!aiUrl()) return;
  px({ aiAction: "photos" }, { retry: true, timeout: 25000, silent: true })
    .then(function (j) {
      if (!j.ok || !j.data) return;
      var old = JSON.stringify(cget("mk_photos", {})), nu = JSON.stringify(j.data);
      if (old !== nu) { cset("mk_photos", j.data); if (me() && !$("#app").hidden) render(); }
    }).catch(function () {});
}
// Fail gambar -> {full: JPEG sisi panjang maks 1920px (full HD), thumb: segi empat 480px}
function prepPhoto(file, cb) {
  if (!file || !/^image\//.test(file.type)) return toast(t("photo_bad"), true);
  var url = URL.createObjectURL(file), im = new Image();
  im.onload = function () {
    var W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 1920 / Math.max(W, H));
    var c1 = document.createElement("canvas"); c1.width = Math.round(W * k); c1.height = Math.round(H * k);
    c1.getContext("2d").drawImage(im, 0, 0, c1.width, c1.height);
    var sq = Math.min(W, H), c2 = document.createElement("canvas"); c2.width = c2.height = 480;
    var g = c2.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, (W - sq) / 2, Math.max(0, (H - sq) / 2 - (H - sq) * 0.15), sq, sq, 0, 0, 480, 480);
    URL.revokeObjectURL(url);
    var full = c1.toDataURL("image/jpeg", 0.9);
    if (full.length > 5800000) full = c1.toDataURL("image/jpeg", 0.75);
    cb({ full: full, thumb: c2.toDataURL("image/jpeg", 0.85), w: c1.width, h: c1.height });
  };
  im.onerror = function () { URL.revokeObjectURL(url); toast(t("photo_bad"), true); };
  im.src = url;
}
function uploadPhoto(target, file, done) {
  prepPhoto(file, function (p) {
    toast(t("photo_uploading") + " (" + p.w + "×" + p.h + ")");
    aiCall({ aiAction: "photoSet", target: target, thumb: p.thumb, full: p.full }, function (j) {
      if (!j) return;
      var all = cget("mk_photos", {}); all[target] = { src: j.data.src, at: new Date().toISOString() }; cset("mk_photos", all);
      toast(t("photo_saved")); if (done) done(); render();
    });
  });
}
function deletePhoto(target, done) {
  if (!confirm(t("photo_del") + "?")) return;
  aiCall({ aiAction: "photoDel", target: target }, function (j) { if (!j) return; var all = cget("mk_photos", {}); delete all[target]; cset("mk_photos", all); toast(t("saved")); if (done) done(); render(); });
}
function viewFullPhoto(target) {
  toast(t("photo_loading"));
  aiCall({ aiAction: "photoFull", target: target }, function (j) { if (!j || !j.data.src) return; var w = window.open(); if (w) { w.document.write('<title>Foto</title><body style="margin:0;background:#111;display:grid;place-items:center;min-height:100vh"><img src="' + j.data.src + '" style="max-width:100%;max-height:100vh">'); } });
}
// Kad sambutan: gambar staf sendiri (bukan logo UoC; logo sudah ada di menu). Klik untuk muat naik / tukar.
function heroBadge() {
  var u = me(), p = photoOf(u);
  return '<label class="hero-ph' + (p ? " has" : "") + '" for="heroPhotoIn" title="' + esc(t(p ? "photo_change" : "photo_upload")) + '"><span class="ring"></span>' +
    (p ? '<img src="' + esc(p) + '" alt="' + esc(u ? u.name : "") + '" data-hero="' + esc(initials()) + '">' : '<span class="ini">' + esc(initials()) + "</span>") +
    '<span class="cam">📷 ' + t(p ? "photo_change" : "photo_upload") + '</span></label><input type="file" id="heroPhotoIn" accept="image/*" hidden>';
}
function initials() { var n = fullName().split(/\s+/).filter(Boolean); return n.length ? (n[0][0] + (n[1] ? n[1][0] : "")).toUpperCase() : "?"; }
function greeting() { var h = new Date().getHours(); return t(h < 12 ? "g_morning" : h < 14 ? "g_noon" : h < 19 ? "g_evening" : "g_night"); }
function today() { return todayISO(); }

// ---------- logo bergerak ----------
var LOGO = window.UOC_LOGO || { full: "", mark: "" };
var LOGO_FALLBACK = '<svg viewBox="0 0 64 64" class="logo-fb" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5e3c96"/><stop offset="1" stop-color="#e0409a"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="url(#lg)"/><text x="32" y="38" text-anchor="middle" font-family="system-ui,Segoe UI,sans-serif" font-weight="800" font-size="19" fill="#fff">UoC</text></svg>';
function logoHtml(size) {
  var src = size === "sm" ? LOGO.mark : LOGO.full;
  return '<span class="logo-anim ' + (size || "") + '" title="University of Cyberjaya"><span class="ring"></span><span class="ring r2"></span><span class="lbadge"><img src="' + src + '" data-logo="1" alt="University of Cyberjaya"><span class="shine"></span></span></span>';
}
document.addEventListener("error", function (e) {
  var im = e.target;
  if (!im || im.tagName !== "IMG") return;
  if (im.getAttribute("data-avatar") != null) { var b = im.parentNode; b.classList.remove("has-photo"); b.textContent = im.getAttribute("data-avatar"); return; }
  if (im.getAttribute("data-hero") != null) { var sp0 = document.createElement("span"); sp0.className = "ini"; sp0.textContent = im.getAttribute("data-hero"); im.parentNode.classList.remove("has"); im.replaceWith(sp0); return; }
  if (!im.getAttribute("data-logo")) return;
  var sp = document.createElement("span"); sp.className = "fbwrap"; sp.innerHTML = LOGO_FALLBACK; im.replaceWith(sp);
}, true);

// ---------- modal ----------
function openModal(html, mount) {
  $("#modalCard").innerHTML = '<button class="close" data-close aria-label="' + t("close") + '">✕</button>' + html; $("#modal").hidden = false; document.body.style.overflow = "hidden";
  if (mount) mount($("#modalCard"));
}
function closeModal() { $("#modal").hidden = true; document.body.style.overflow = ""; }

// ---------- data segmen (seed + suntingan tempatan) ----------
function getEdits(kind) { var e = cget("mk_ed_" + kind, null) || {}; return { add: e.add || [], chg: e.chg || {}, del: e.del || [] }; }
function segRowsAll(kind) {
  if (kind === "terpilih") return cget("mk_terpilih", []);
  var e = getEdits(kind);
  var base = (SEED[kind] || []).filter(function (r) { return e.del.indexOf(r.id) < 0; }).map(function (r) { return e.chg[r.id] ? Object.assign({}, r, e.chg[r.id], { _local: 1 }) : r; });
  return e.add.map(function (r) { return Object.assign({}, r, { _local: 1 }); }).concat(base);
}
function segSaveRow(kind, row) {
  var now = new Date().toISOString(); row.updatedAt = now;
  if (kind === "terpilih") {
    var list = cget("mk_terpilih", []);
    if (row.id) { var i = list.map(function (x) { return x.id; }).indexOf(row.id); if (i >= 0) list[i] = row; else list.unshift(row); } else { row.id = uid("tp"); list.unshift(row); }
    cset("mk_terpilih", list); return row;
  }
  var e = getEdits(kind);
  if (row.id) {
    var j = e.add.map(function (x) { return x.id; }).indexOf(row.id);
    if (j >= 0) e.add[j] = row; else e.chg[row.id] = row;
  } else { row.id = uid("n"); e.add.unshift(row); }
  cset("mk_ed_" + kind, e); return row;
}
function segDeleteRow(kind, id) {
  if (kind === "terpilih") { cset("mk_terpilih", cget("mk_terpilih", []).filter(function (x) { return x.id !== id; })); return; }
  var e = getEdits(kind), n = e.add.length; e.add = e.add.filter(function (x) { return x.id !== id; });
  if (e.add.length === n && e.del.indexOf(id) < 0) e.del.push(id);
  delete e.chg[id]; cset("mk_ed_" + kind, e);
}

// ---------- navigasi ----------
var NAV = [
  { id: "home", ic: "🏠" },
  { group: "g_seg" },
  { id: "sekolah", ic: "🏫" }, { id: "sponsorship", ic: "🎓" }, { id: "agensi", ic: "🏛️" }, { id: "terpilih", ic: "⭐" },
  { group: "g_ai" },
  { id: "flow", ic: "🤖", sub: ["ideas", "research", "plan", "content", "creator", "ads", "owner"] },
  { group: "g_sys" },
  { id: "settings", ic: "⚙️", owner: true }
];
var SUBIC = { ideas: "💡", research: "🔎", plan: "🗺️", content: "✍️", creator: "🎬", ads: "📣", owner: "✅" };
var VIEWS = ["home", "sekolah", "sponsorship", "agensi", "terpilih", "flow", "ideas", "research", "plan", "content", "creator", "ads", "owner", "settings"];
function pendingCount() { return cget("mk_dec", []).filter(function (a) { return a.status === "pending"; }).length; }
function navHtml() {
  var out = "", pend = pendingCount();
  NAV.forEach(function (n) {
    if (n.group) { if ((n.group === "g_sys" && !isOwner()) || (n.group === "g_ai" && !canEdit())) return; out += '<div class="grp"><span>' + t(n.group) + "</span></div>"; return; }
    if ((n.owner && !isOwner()) || (n.id === "flow" && !canEdit())) return;
    var active = view === n.id || (n.sub && n.sub.indexOf(view) >= 0);
    var item = function (id, ic, cls) { return '<button class="nav-i ' + (cls || "") + ((view === id) ? " on" : "") + '" data-go="' + id + '" title="' + esc(t("nav_" + id)) + '"><span class="ic">' + ic + '</span><span class="lb">' + t("nav_" + id) + (id === "owner" && pend ? '<b class="count">' + pend + "</b>" : "") + "</span></button>"; };
    if (n.sub) {
      out += '<div class="has-sub' + (active ? " active" : "") + '">' + item(n.id, n.ic) + '<div class="sub">' + n.sub.map(function (s) { return item(s, SUBIC[s], "s"); }).join("") + "</div></div>";
    } else out += item(n.id, n.ic);
  });
  return out;
}
function renderChrome() {
  $("#sideNav").innerHTML = navHtml();
  $("#topTitle").textContent = t("ttl_" + view);
  var pho = photoOf(me()); $("#userBtn").innerHTML = pho ? '<img src="' + esc(pho) + '" alt="" data-avatar="' + esc(initials()) + '">' : esc(initials()); $("#userBtn").classList.toggle("has-photo", !!pho);
  $("#userBtn").title = fullName(); $("#logoutBtn").textContent = t("logout"); $("#logoutBtn").title = t("logout");
  $("#langBM").className = LANG === "ms" ? "on" : ""; $("#langEN").className = LANG === "en" ? "on" : "";
  $("#sideLogoTxt").innerHTML = "<b>Marketing Flow</b><small>" + t("tagline") + "</small>";
  $("#menuClose").title = t("menu_close"); $("#menuBtn").title = t("menu"); $("#scrim").title = t("menu_close");
  var f = $("#sideFoot"); f.textContent = "University of Cyberjaya";
  var ib = $("#installBtn"); if (ib) { ib.title = t("install_app"); ib.querySelector("span").textContent = t("install_app"); } refreshInstall();
}
function go(v, s) {
  if (!v) return; view = v; sub = s || null;
  var h = "#" + v + (s ? "/" + s : ""); if (location.hash !== h) history.pushState(null, "", h);
  document.body.classList.remove("menu-open"); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  render(); window.scrollTo(0, 0);
}
function fromHash() { var h = location.hash.replace(/^#/, "").split("/"); if (h[0] && VIEWS.indexOf(h[0]) >= 0) { view = h[0]; sub = h[1] || null; } }
window.addEventListener("popstate", function () { fromHash(); render(); });

// ---------- menu: buka bila hover, boleh ditutup ----------
function menuClosed() { return document.body.classList.contains("menu-closed"); }
function toggleMenu() {
  if (window.matchMedia("(max-width: 899px)").matches) { document.body.classList.toggle("menu-open"); return; }
  document.body.classList.toggle("menu-closed"); localStorage.setItem("mk_menu_closed", menuClosed() ? "1" : "");
}
function closeMenu() {
  if (window.matchMedia("(max-width: 899px)").matches) document.body.classList.remove("menu-open");
  else { document.body.classList.add("menu-closed"); localStorage.setItem("mk_menu_closed", "1"); }
}

document.addEventListener("click", function (e) {
  var T = e.target;
  if (T.closest("[data-close]") || T.classList.contains("modal-bg")) closeModal();
  var c = T.closest("[data-copy]"); if (c) copy(c.getAttribute("data-copy"));
  var g = T.closest("[data-go]"); if (g) { e.preventDefault(); closeModal(); go(g.getAttribute("data-go"), g.getAttribute("data-sub")); }
  var pk = T.closest("[data-pick]"); if (pk && canEdit()) pickTerpilih(pk.getAttribute("data-pick"));
  var lg = T.closest("[data-lang]"); if (lg) setLang(lg.getAttribute("data-lang"));
  if (T.closest("#menuBtn")) toggleMenu();
  if (T.closest("#menuClose")) closeMenu();
  if (T.classList.contains("scrim")) document.body.classList.remove("menu-open");
  if (T.closest("#userBtn")) userModal();
  if (T.closest(".install-btn")) doInstall();
  var exb = T.closest("[data-ex]"); if (exb) showExample(exb.getAttribute("data-ex"));
  var anb = T.closest("[data-anim]"); if (anb) animModal(anb.getAttribute("data-anim"), anb.getAttribute("data-sub") === "1");
  if (T.closest("#logoutBtn") || T.closest("[data-logout]")) logout();
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeModal(); document.body.classList.remove("menu-open"); } });

function exportBackup() { var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^mk_/.test(k) && k !== "mk_user") o[k] = localStorage.getItem(k); } download("marketing-flow-backup-" + today() + ".json", JSON.stringify({ app: "marketing-flow", version: 1, data: o }, null, 1), "application/json"); }
function importBackup(f) {
  if (!f) return; var rd = new FileReader();
  rd.onload = function () {
    try { var j = JSON.parse(rd.result); if (!j || j.app !== "marketing-flow" || !j.data) throw 0; if (!confirm(t("confirm_import"))) return; Object.keys(j.data).forEach(function (k) { if (/^mk_/.test(k) && k !== "mk_user" && (k !== "mk_cfg" || isOwner())) localStorage.setItem(k, j.data[k]); }); toast(t("imported")); setTimeout(function () { location.reload(); }, 600); }
    catch (err) { toast(t("import_fail"), true); }
  }; rd.readAsText(f);
}
var DEFAULT_PW = "Uoc@@123";
function changePwModal(forced) {
  var u = me(); if (!u) return;
  openModal('<div class="head"><h2>🔑 ' + t("change_pw") + '</h2></div>' + (forced ? '<div class="panel warn small">' + t("pw_default_warn") + "</div>" : "") + '<form id="cpF"><label class="f"><span>' + t("cur_pw") + '</span><input type="password" name="c" autocomplete="current-password" required></label><label class="f"><span>' + t("new_password") + '</span><input type="password" name="n" autocomplete="new-password" required></label><label class="f"><span>' + t("confirm_pw") + '</span><input type="password" name="m" autocomplete="new-password" required></label><div class="small muted">' + t("change_pw_hint") + '</div><div class="row" style="margin-top:12px"><button class="btn primary" type="submit">' + t("save") + '</button><button class="btn" type="button" data-close>' + t("cancel") + "</button></div></form>", function (el) {
    $("#cpF", el).onsubmit = function (e) {
      e.preventDefault(); var d = {}; new FormData(e.target).forEach(function (v, k) { d[k] = v; });
      if (d.n.length < 8) return toast(t("pw_short"), true);
      if (d.n === DEFAULT_PW) return toast(t("pw_not_default"), true);
      if (d.n !== d.m) return toast(t("pw_mismatch"), true);
      Promise.all([phA(u.id, d.c), phA(u.id, d.n)]).then(function (r) {
        if (r[0] !== expectedHash(u)) return toast(t("cur_pw_wrong"), true);
        var o = cget("mk_pw", {}); o[u.id] = { h: r[1], base: u.ph }; cset("mk_pw", o); setSessPw(d.n); closeModal(); toast(t("pw_changed"));
        if (aiUrl()) px({ aiAction: "pwSet", id: u.id, pw: d.c, npw: d.n }, { silent: true, retry: true }).catch(function () {});
      });
    };
  });
}
function userModal() {
  var u = me(); if (!u) return;
  openModal('<div class="head user-head">' + (photoOf(u) ? '<img class="user-photo" src="' + esc(photoOf(u)) + '" alt="">' : "") + '<div><h2>' + esc(u.name) + '</h2>' + (aiUrl() ? '<div class="row wrap" style="margin-top:8px"><label class="btn sm primary" for="uPhotoIn" style="cursor:pointer">📷 ' + t(photoOf(u) ? "photo_change" : "photo_upload") + '</label><input type="file" id="uPhotoIn" accept="image/*" hidden>' + (photoOf(u) ? '<button class="btn sm" id="uPhotoView">🔍 ' + t("photo_view") + '</button><button class="btn sm bad" id="uPhotoDel">' + t("photo_del") + "</button>" : "") + "</div>" : "") + '</div></div><div class="kv"><b>' + t("staff_id") + "</b><div>" + esc(u.id) + "</div><b>" + t("role") + "</b><div>" + t("role_" + roleOf()) + "</div>" + (u.title ? "<b>" + t("job_title") + "</b><div>" + esc(u.title) + "</div>" : "") + (u.email ? "<b>" + t("f_emel") + "</b><div>" + esc(u.email) + "</div>" : "") + '</div><div class="small muted" style="margin:14px 0 6px">' + t("data_desc") + '</div><div class="row wrap"><button class="btn sm" id="uExp">⬇ ' + t("export_all") + '</button><label class="btn sm" for="uImp" style="cursor:pointer">⬆ ' + t("import_all") + '</label><input type="file" id="uImp" accept="application/json,.json" hidden></div><div style="margin-top:14px"><button class="btn sm" id="uPw">🔑 ' + t("change_pw") + '</button></div><div class="row" style="margin-top:16px"><button class="btn bad" data-logout>' + t("logout") + '</button><button class="btn" data-close>' + t("close") + "</button></div>", function (el) {
    var pf = $("#uPhotoIn", el); if (pf) pf.onchange = function (e) { uploadPhoto(u.id, e.target.files[0], closeModal); };
    var pd = $("#uPhotoDel", el); if (pd) pd.onclick = function () { deletePhoto(u.id, closeModal); };
    var pv = $("#uPhotoView", el); if (pv) pv.onclick = function () { viewFullPhoto(u.id); };
    $("#uPw", el).onclick = changePwModal; $("#uExp", el).onclick = exportBackup; $("#uImp", el).onchange = function (e) { importBackup(e.target.files[0]); };
  });
}
function showLogin() {
  $("#app").hidden = true; var L = $("#login"); L.hidden = false; var STAFF = staffList();
  L.innerHTML = '<div class="login-card"><div class="login-logo">' + logoHtml("xl") + '</div><h1>Marketing Flow · AI Agents</h1><div class="login-sub"><span>Corporate Marketing, Sponsorship &amp; School</span><span>University of Cyberjaya</span></div>' +
    '<div class="langsw center" role="group"><button data-lang="ms" class="' + (LANG === "ms" ? "on" : "") + '">BM</button><button data-lang="en" class="' + (LANG === "en" ? "on" : "") + '">EN</button></div>' +
    '<form id="loginF"><label class="f"><span>' + t("login_pick") + '</span><select id="loginWho" autocomplete="username" required><option value="">' + esc(t("login_ph")) + '</option>' + STAFF.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === localStorage.getItem("mk_last") ? " selected" : "") + ">" + esc(s.name) + "</option>"; }).join("") + "</select></label>" +
    
    '<label class="f"><span>' + t("password") + '</span><input type="password" id="loginPw" autocomplete="current-password" required></label>' +
    '<button class="btn primary" type="submit" style="width:100%;min-height:46px">' + t("login") + '</button></form><button type="button" class="btn ghost install-btn login-install" hidden>📲 ' + t("install_app") + "</button></div>";
  refreshInstall();
  $("#loginF").onsubmit = function (e) {
    e.preventDefault();
    var f = cget("mk_fail", { n: 0, until: 0 }); if (Date.now() < f.until) return loginPopup(t("login_locked", { s: Math.ceil((f.until - Date.now()) / 1000) }));
    var q = $("#loginWho").value.trim().toLowerCase(), pw = $("#loginPw").value;
    var hit = STAFF.filter(function (s) { return s.name.toLowerCase() === q || s.id.toLowerCase() === q; })[0];
    var btn = $("#loginF button[type=submit]"), label = btn.textContent;
    var fail = function () { f.n = (f.n || 0) + 1; if (f.n >= 5) { f.until = Date.now() + 30000; f.n = 0; } cset("mk_fail", f); $("#loginPw").value = ""; btn.disabled = false; btn.textContent = label; loginPopup(t("login_fail")); };
    if (!hit || !hit.ph) return fail();
    btn.disabled = true; btn.textContent = t("checking");
    phA(hit.id, pw).then(function (hh) {
      if (hh !== expectedHash(hit)) return fail();
      cset("mk_fail", { n: 0, until: 0 }); localStorage.setItem("mk_user", hit.id); setSessPw(pw); localStorage.setItem("mk_last", hit.id); L.hidden = true; $("#app").hidden = false; go("home"); loadPhotos();
      if (pw === DEFAULT_PW) setTimeout(function () { changePwModal(true); }, 400);
    }).catch(fail);
  };
}
// Popup amaran log masuk (ganti toast): butang OK, kemudian fokus semula ke kata laluan.
function loginPopup(msg) {
  openModal('<div class="alert-pop"><div class="alert-ic">!</div><h2>' + t("login_fail_title") + '</h2><p>' + esc(msg) + '</p><button class="btn primary" id="popOk">OK</button></div>', function (el) {
    var ok = $("#popOk", el); ok.focus();
    ok.onclick = function () { closeModal(); var p = $("#loginPw"); if (p) p.focus(); };
  });
}
// ---------- panggilan proksi Apps Script: had masa, cuba semula sekali (bacaan sahaja), bar sibuk ----------
var BUSY = 0;
function busy(d) { BUSY = Math.max(0, BUSY + d); var b = $("#busyBar"); if (b) b.hidden = BUSY === 0; }
function px(payload, opt) {
  opt = opt || {};
  var tries = opt.retry ? 2 : 1, ms = opt.timeout || 45000;
  var once = function (n) {
    var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
    return fetch(aiUrl(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(tm); return r.json(); })
      .catch(function (e) { clearTimeout(tm); if (n < tries) return new Promise(function (res) { setTimeout(res, 700); }).then(function () { return once(n + 1); }); throw e; });
  };
  if (!opt.silent) busy(1);
  return once(1).then(function (j) { if (!opt.silent) busy(-1); return j; }, function (e) { if (!opt.silent) busy(-1); throw e; });
}
function netErr(e) { return t(e && e.name === "AbortError" ? "net_slow" : "net_fail"); }
// Minta kata laluan sekali setiap sesi (untuk proksi AI); cb(pw).
function withPw(cb) {
  if (SESSION_PW) return cb(SESSION_PW);
  openModal('<div class="head"><h2>🔑 ' + t("password") + '</h2></div><label class="f"><span>' + t("ai_need_pw") + '</span><input type="password" id="wpPw" autocomplete="current-password"></label><div class="small muted">' + t("ai_pw_hint") + '</div><div class="row" style="margin-top:12px"><button class="btn primary" id="wpGo">OK</button><button class="btn" data-close>' + t("cancel") + "</button></div>", function (el) {
    var i = $("#wpPw", el); i.focus();
    var go = function () { var v = i.value; if (!v) return; closeModal(); cb(v); };
    $("#wpGo", el).onclick = go; i.onkeydown = function (e) { if (e.key === "Enter") go(); };
  });
}
// Panggil proksi AI (Apps Script) dengan id + kata laluan staf. Jawapan: {ok, data|text, error}.
function aiCall(payload, cb, quiet) {
  var u = me(); if (!u || !aiUrl()) return;
  var ae = document.activeElement, btn = ae && ae.tagName === "BUTTON" && !ae.closest(".modal") ? ae : null;
  withPw(function (pw) {
    if (btn) { btn.disabled = true; btn.classList.add("is-busy"); }
    var done = function () { if (btn) { btn.disabled = false; btn.classList.remove("is-busy"); } };
    var read = /^(status|metaStatus|photos|photoFull|metaIdeas)$/.test(payload.aiAction || "");
    px(Object.assign({ id: u.id, pw: pw }, payload), { retry: read, timeout: payload.aiAction === "photoSet" ? 120000 : 45000, silent: quiet && read })
      .then(function (j) { done(); if (!j.ok) { if (/kata laluan/i.test(j.error || "")) setSessPw(""); if (!quiet) toast(j.error || t("ai_fail"), true); return cb(null, j.error); } setSessPw(pw); cb(j); })
      .catch(function (e) { done(); if (!quiet) toast(netErr(e), true); cb(null, "network"); });
  });
}
function aiRun(prompt, done) {
  var u = me(); if (!u) return;
  var go = function (pw) {
    toast(t("ai_running")); var btn = $("#aiRun"); if (btn) btn.disabled = true;
    px({ id: u.id, pw: pw, prompt: prompt }, { timeout: 330000 })
      .then(function (j) { if (btn) btn.disabled = false; if (!j.ok) { if (/kata laluan/.test(j.error || "")) setSessPw(""); return toast(j.error || t("ai_fail"), true); } setSessPw(pw); done(j.text); })
      .catch(function (e) { if (btn) btn.disabled = false; toast(netErr(e), true); });
  };
  if (SESSION_PW) return go(SESSION_PW);
  openModal('<div class="head"><h2>⚡ ' + t("ai_run") + '</h2></div><label class="f"><span>' + t("password") + '</span><input type="password" id="aiPw" autocomplete="current-password"></label><div class="small muted">' + t("ai_pw_hint") + '</div><div class="row" style="margin-top:12px"><button class="btn primary" id="aiGo">' + t("ai_run") + '</button><button class="btn" data-close>' + t("cancel") + "</button></div>", function (el) {
    $("#aiGo", el).onclick = function () { var v = $("#aiPw", el).value; if (!v) return; closeModal(); go(v); };
  });
}
// ---------- pasang sebagai app (PWA): Android/desktop guna dialog install; iPhone/iPad tunjuk langkah Add to Home Screen ----------
var DEFER_INSTALL = null;
function isStandalone() { return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; }
function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
function canOfferInstall() { return !isStandalone() && (!!DEFER_INSTALL || isIOS() || /android/i.test(navigator.userAgent)); }
function refreshInstall() { $$(".install-btn").forEach(function (b) { b.hidden = !canOfferInstall(); }); }
window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); DEFER_INSTALL = e; refreshInstall(); });
window.addEventListener("appinstalled", function () { DEFER_INSTALL = null; refreshInstall(); toast(t("installed")); });
function doInstall() {
  if (DEFER_INSTALL) { DEFER_INSTALL.prompt(); DEFER_INSTALL.userChoice.then(function () { DEFER_INSTALL = null; refreshInstall(); }); return; }
  var ios = isIOS();
  openModal('<div class="head"><h2>📲 ' + t("install_title") + '</h2></div><div class="install-how"><img src="icons/icon-192.png" alt="" class="install-ic"><ol class="how">' + (ios ? [1, 2, 3] : [1, 2, 3]).map(function (i) { return "<li>" + t((ios ? "install_ios_" : "install_and_") + i) + "</li>"; }).join("") + '</ol></div><div class="small muted">' + t(ios ? "install_ios_note" : "install_and_note") + '</div><div class="row" style="margin-top:14px"><button class="btn primary" data-close>OK</button></div>');
}
function logout() { closeModal(); setSessPw(""); localStorage.removeItem("mk_user"); document.body.classList.remove("menu-open"); showLogin(); }

// ---------- render ----------
function render() {
  if (view === "settings" && !isOwner()) view = "home";
  if (!canEdit() && ["flow","ideas","research","plan","content","creator","ads","owner","terpilih_x"].indexOf(view) >= 0) view = "home";
  renderChrome();
  var fn = { home: renderHome, sekolah: renderSeg, sponsorship: renderSeg, agensi: renderSeg, terpilih: renderSeg, flow: renderFlow, ideas: renderAgent, research: renderAgent, plan: renderAgent, content: renderAgent, ads: renderAgent, creator: renderCreator, owner: renderOwner, settings: renderSettings }[view] || renderHome;
  fn();
}

// ===== Utama =====
function renderHome() {
  var cnt = function (k, f) { var r = segRowsAll(k); return (f ? r.filter(f) : r).length; };
  var terp = segRowsAll("terpilih").slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); }).slice(0, 5);
  var name = fullName(), d = new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  var R = cget("mk_res", {}), pend = pendingCount();
  var step = function (key, label, done) { return '<li class="row between"><span>' + label + '</span><span class="' + (done ? "chip ok" : "muted") + '">' + (done ? "✓ " + fmtTime(done) : t("not_yet")) + "</span></li>"; };
  var todayPack = (R.content || {})[today()];
  $("#main").innerHTML =
    '<section class="hero"><div class="hero-bg"></div><div class="hero-in">' + heroBadge() +
    '<div class="hero-txt"><div class="hello">' + greeting() + ',</div><h1 class="who">' + esc(name) + '</h1><div class="sub">' + esc(d) + " · Corporate Marketing, Sponsorship &amp; School</div>" +
    '<span class="chip glassc">' + t("role_" + roleOf()) + "</span>" + ((me() || {}).title ? ' <span class="small" style="opacity:.85">' + esc(me().title) + "</span>" : "") + "</div></div></section>" +
    '<div class="tiles">' +
    '<button class="tile t1" data-go="sekolah" data-sub="smk"><span class="ic">🏫</span><span class="n">' + cnt("sekolah", function (r) { return r.kategori === "SMK"; }) + '</span><span class="l">' + t("tile_smk") + "</span></button>" +
    '<button class="tile t4" data-go="sekolah" data-sub="swasta"><span class="ic">🌏</span><span class="n">' + cnt("sekolah", function (r) { return r.kategori !== "SMK"; }) + '</span><span class="l">' + t("tile_swasta") + "</span></button>" +
    '<button class="tile t2" data-go="sponsorship"><span class="ic">🎓</span><span class="n">' + cnt("sponsorship") + '</span><span class="l">' + t("tile_spons") + "</span></button>" +
    '<button class="tile t3" data-go="agensi"><span class="ic">🏛️</span><span class="n">' + cnt("agensi") + '</span><span class="l">' + t("tile_agensi") + "</span></button></div>" +
    '<div class="quick"><div class="panel"><div class="head"><h2>⭐ ' + t("nav_terpilih") + '</h2><button class="btn sm" data-go="terpilih">' + t("view_all", { n: cnt("terpilih") }) + "</button></div>" +
    (terp.length ? '<ul class="list">' + terp.map(function (r) { return '<li><div class="row between"><div><b>' + esc(r.sekolah) + '</b><div class="small muted">' + esc([r.daerah, r.negeri].filter(Boolean).join(" · ")) + (r.pic_staf ? " · PIC " + esc(r.pic_staf) : "") + '</div></div><span class="status ' + esc(String(r.status).split(" ")[0]) + '">' + esc(stLabel(r.status || "Dicadang")) + "</span></div></li>"; }).join("") + "</ul>" : '<div class="empty small">' + t("terp_empty") + "</div>") + "</div>" +
    '<div class="panel"><div class="head"><h2>🤖 ' + t("nav_flow") + '</h2><button class="btn sm" data-go="flow">' + t("open_flow") + '</button></div><ul class="list small">' +
    step("research", "01 " + t("nav_research"), (R.research || {}).savedAt) + step("plan", "02 " + t("nav_plan"), (R.plan || {}).savedAt) + step("content", "03 " + t("nav_content"), (todayPack || {}).savedAt) +
    '<li class="row between"><span>04 ' + t("nav_creator") + '</span><span class="muted">' + creatorProgress(today()) + "</span></li>" + step("ads", "05 " + t("nav_ads"), (R.ads || {}).savedAt) +
    '<li class="row between"><span>06 ' + t("nav_owner") + '</span><span class="' + (pend ? "chip warn" : "muted") + '">' + (pend ? t("pending_n", { n: pend }) : t("none_pending")) + "</span></li></ul></div></div>";
  var hp = $("#heroPhotoIn"); if (hp) hp.onchange = function (ev) { var u = me(); if (u && ev.target.files[0]) uploadPhoto(u.id, ev.target.files[0]); };
}
function stLabel(s) { return hasT("st_" + s) ? t("st_" + s) : s; }
function creatorProgress(date) {
  var pack = (cget("mk_res", {}).content || {})[date]; if (!pack || !pack.data) return t("no_shotlist");
  var shots = pack.data.shot_list || [], fm = cget("mk_filmed", {})[date] || {};
  return Object.keys(fm).filter(function (k) { return fm[k]; }).length + "/" + shots.length + " " + t("shots_filmed");
}

// ===== Segmen =====
var SEG = {
  sekolah: {
    subs: [{ id: "smk", test: function (r) { return r.kategori === "SMK"; }, def: { kategori: "SMK", negeri: "Selangor" } }, { id: "swasta", test: function (r) { return r.kategori !== "SMK"; }, def: { kategori: "Antarabangsa", negeri: "Selangor" } }],
    filters: { smk: ["negeri", "daerah", "jenis"], swasta: ["kategori", "negeri", "daerah", "kurikulum"] },
    fields: [{ k: "kategori", t: "select", o: ["SMK", "Swasta", "Antarabangsa"] }, { k: "nama", req: true }, { k: "kod" }, { k: "negeri", t: "select", o: NEGERI }, { k: "daerah" }, { k: "jenis" }, { k: "kurikulum" }, { k: "alamat", t: "textarea" }, { k: "poskod" }, { k: "telefon" }, { k: "emel" }, { k: "laman" }, { k: "nota", t: "textarea" }],
    ttl: function (r) { return r.nama; }, sbt: function (r) { return [r.daerah, r.negeri].filter(Boolean).join(" · "); }, meta: function (r) { return [r.kategori === "SMK" ? r.jenis || "SMK" : r.kategori, r.kurikulum, r.kod].filter(Boolean); },
    extraBtn: function (r) { return '<button class="btn sm accent" data-pick="' + esc(r.id) + '">⭐ ' + t("make_terpilih") + "</button>"; }
  },
  sponsorship: {
    filters: { all: ["jenis", "peringkat", "ipts_layak"] },
    fields: [{ k: "nama", req: true }, { k: "penaja" }, { k: "jenis", t: "select", o: ["Biasiswa", "Pinjaman", "Pinjaman boleh ubah", "Bantuan", "Zakat"] }, { k: "peringkat" }, { k: "terbuka_untuk" }, { k: "syarat", t: "textarea" }, { k: "nilai" }, { k: "tempoh_permohonan" }, { k: "ipts_layak", t: "select", o: ["Ya", "Tidak", "Tidak pasti"] }, { k: "link" }, { k: "telefon" }, { k: "emel" }, { k: "nota", t: "textarea" }],
    ttl: function (r) { return r.nama; }, sbt: function (r) { return r.penaja; }, meta: function (r) { return [r.jenis, r.peringkat, r.ipts_layak === "Ya" ? t("ipts_yes") : r.ipts_layak === "Tidak" ? t("ipts_no") : "", r.tempoh_permohonan].filter(Boolean); }, webKey: "link"
  },
  agensi: {
    filters: { all: ["kategori", "negeri"] },
    fields: [{ k: "kategori", t: "select", o: ["Kerajaan Persekutuan", "Jabatan Pendidikan Negeri", "Pejabat Pendidikan Daerah", "Yayasan Negeri", "Agensi Kerajaan Lain", "Swasta / NGO / Persatuan"] }, { k: "nama", req: true }, { k: "negeri", t: "select", o: NEGERI }, { k: "peranan", t: "textarea" }, { k: "alamat", t: "textarea" }, { k: "telefon" }, { k: "emel" }, { k: "laman" }, { k: "pic" }, { k: "nota", t: "textarea" }],
    ttl: function (r) { return r.nama; }, sbt: function (r) { return [r.kategori, r.negeri].filter(Boolean).join(" · "); }, meta: function (r) { return [r.peranan].filter(Boolean); }
  },
  terpilih: {
    filters: { all: ["status", "negeri", "pic_staf"] },
    fields: [{ k: "sekolah", req: true }, { k: "kategori", t: "select", o: ["SMK", "Swasta", "Antarabangsa", "Lain"] }, { k: "negeri", t: "select", o: NEGERI }, { k: "daerah" }, { k: "alamat", t: "textarea" }, { k: "telefon" }, { k: "pic_sekolah" }, { k: "pic_staf" }, { k: "status", t: "select", o: STATUS_TERPILIH }, { k: "program" }, { k: "catatan", t: "textarea" }],
    ttl: function (r) { return r.sekolah; }, sbt: function (r) { return [r.daerah, r.negeri].filter(Boolean).join(" · ") + (r.pic_staf ? " · PIC " + r.pic_staf : ""); }, meta: function (r) { return [r.program].filter(Boolean); },
    statusKey: "status", noAi: true
  }
};
function segState(kind) { if (!segUI[kind]) segUI[kind] = { q: "", f: {}, limit: 60 }; return segUI[kind]; }
function segSub(kind) { var cfg = SEG[kind]; return cfg.subs ? (cfg.subs.filter(function (s) { return s.id === sub; })[0] || cfg.subs[0]) : null; }
function segRows(kind) {
  var cfg = SEG[kind], ui = segState(kind), rows = segRowsAll(kind), sc = segSub(kind);
  if (sc) rows = rows.filter(sc.test);
  var fkeys = cfg.filters[sc ? sc.id : "all"], base = rows;
  fkeys.forEach(function (k) { if (ui.f[k]) rows = rows.filter(function (r) { return String(r[k] || "") === ui.f[k]; }); });
  if (ui.q) { var q = ui.q.toLowerCase(); rows = rows.filter(function (r) { return Object.keys(r).some(function (k) { return k !== "id" && String(r[k] || "").toLowerCase().indexOf(q) >= 0; }); }); }
  return { rows: rows, base: base, fkeys: fkeys, sc: sc };
}
function renderSeg() {
  var kind = view, cfg = SEG[kind], ui = segState(kind);
  if (cfg.subs && !sub) sub = cfg.subs[0].id;
  var R = segRows(kind), rows = R.rows;
  var opts = function (k) { var seen = {}; R.base.forEach(function (r) { var v = String(r[k] || "").trim(); if (v) seen[v] = (seen[v] || 0) + 1; }); return Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); }).map(function (v) { return '<option value="' + esc(v) + '" ' + (ui.f[k] === v ? "selected" : "") + ">" + esc(v) + " (" + seen[v] + ")</option>"; }).join(""); };
  $("#main").innerHTML =
    '<div class="head page-head"><div><h1>' + t("ttl_" + kind) + '</h1><div class="muted small">' + t("desc_" + kind) + '</div></div><div class="row wrap">' + (canEdit() ? '<button class="btn sm primary" id="segAdd">+ ' + t("add") + '</button>' : "") + (canEdit() && !cfg.noAi ? '<button class="btn sm" id="segAiBtn">✨ ' + t("ai_find") + "</button>" : "") + '<button class="btn sm" id="segCsv">⬇ CSV</button></div></div>' +
    (cfg.subs ? '<div class="subtabs">' + cfg.subs.map(function (s) { return '<button data-go="' + kind + '" data-sub="' + s.id + '" class="' + (s.id === sub ? "active" : "") + '">' + t("sub_" + s.id) + "</button>"; }).join("") + "</div>" : "") +
    '<div class="filters"><input type="search" id="segQ" placeholder="' + esc(t("search_ph")) + '" value="' + esc(ui.q) + '">' +
    R.fkeys.map(function (k) { return '<select data-f="' + k + '"><option value="">' + t("f_" + k) + ": " + t("all") + "</option>" + opts(k) + "</select>"; }).join("") +
    (ui.q || Object.keys(ui.f).some(function (k) { return ui.f[k]; }) ? '<button class="btn sm ghost" id="segClear">' + t("clear") + "</button>" : "") + "</div>" +
    '<div class="small muted" style="margin:0 2px 8px">' + t("n_records", { n: rows.length }) + (rows.length !== R.base.length ? " " + t("of_n", { n: R.base.length }) : "") + "</div>" +
    (!rows.length ? '<div class="empty">' + t("no_records") + (kind === "terpilih" ? " " + t("terp_hint") : "") + "</div>" :
      '<div class="reclist">' + rows.slice(0, ui.limit).map(function (r) { return segRow(kind, r); }).join("") + "</div>" + (rows.length > ui.limit ? '<div style="text-align:center;margin:12px 0"><button class="btn" id="segMore">' + t("show_more", { n: rows.length - ui.limit }) + "</button></div>" : ""));
  var main = $("#main");
  var segT; $("#segQ").oninput = function (e) { ui.q = e.target.value; ui.limit = 60; clearTimeout(segT); segT = setTimeout(function () { renderSeg(); var q = $("#segQ"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 140); };
  $$("select[data-f]", main).forEach(function (sel) { sel.onchange = function () { ui.f[sel.getAttribute("data-f")] = sel.value; ui.limit = 60; renderSeg(); }; });
  var cl = $("#segClear"); if (cl) cl.onclick = function () { ui.q = ""; ui.f = {}; renderSeg(); };
  var more = $("#segMore"); if (more) more.onclick = function () { ui.limit += 100; renderSeg(); };
  if ($("#segAdd")) $("#segAdd").onclick = function () { segForm(kind, R.sc ? R.sc.def : {}); };
  var ai = $("#segAiBtn"); if (ai) ai.onclick = function () { segAiModal(kind); };
  $("#segCsv").onclick = function () {
    var keys = cfg.fields.map(function (f) { return f.k; }); if (kind !== "terpilih") keys.push("sumber");
    var csv = "﻿" + keys.join(",") + "\n" + rows.map(function (r) { return keys.map(function (k) { return csvCell(r[k]); }).join(","); }).join("\n");
    download(kind + "-" + today() + ".csv", csv, "text/csv;charset=utf-8");
  };
  main.onclick = function (e) {
    if (e.target.closest("a") || e.target.closest("[data-pick]")) return;
    var rec = e.target.closest(".rec[data-id]"); if (rec) segDetail(kind, rec.getAttribute("data-id"));
  };
}
function segRow(kind, r) {
  var cfg = SEG[kind], web = r[cfg.webKey || "laman"], meta = cfg.meta(r);
  return '<div class="rec" data-id="' + esc(r.id) + '"><div><div class="ttl">' + esc(cfg.ttl(r)) + (r._local ? ' <span class="chip local">' + t("local") + "</span>" : "") + '</div><div class="sub">' + esc(cfg.sbt(r)) + "</div></div>" +
    '<div class="acts">' + (cfg.statusKey ? '<span class="status ' + esc(String(r[cfg.statusKey] || "Dicadang").split(" ")[0]) + '">' + esc(stLabel(r[cfg.statusKey] || "Dicadang")) + "</span>" : "") + (r.telefon ? '<a class="btn sm" href="' + esc(telHref(r.telefon)) + '" title="' + esc(r.telefon) + '">📞</a>' : "") + (web ? '<a class="btn sm" href="' + esc(linkify(web)) + '" target="_blank" rel="noopener">🔗</a>' : "") + "</div>" +
    (meta.length ? '<div class="meta">' + meta.map(function (m) { return '<span class="chip">' + esc(String(m).length > 90 ? String(m).slice(0, 90) + "…" : m) + "</span>"; }).join("") + "</div>" : "") + "</div>";
}
function segDetail(kind, id) {
  var cfg = SEG[kind], r = segRowsAll(kind).filter(function (x) { return x.id === id; })[0]; if (!r) return;
  var kv = cfg.fields.filter(function (f) { return r[f.k]; }).map(function (f) {
    var v = r[f.k];
    if (f.k === "laman" || f.k === "link") v = '<a href="' + esc(linkify(v)) + '" target="_blank" rel="noopener">' + esc(v) + "</a>";
    else if (f.k === "telefon") v = '<a href="' + esc(telHref(v)) + '">' + esc(v) + "</a>";
    else if (f.k === "emel") v = '<a href="mailto:' + esc(v) + '">' + esc(v) + "</a>";
    else v = esc(v).replace(/\n/g, "<br>");
    return "<b>" + t("f_" + f.k) + "</b><div>" + v + "</div>";
  }).join("");
  if (r.sumber && /^https?:/.test(r.sumber)) kv += "<b>" + t("f_sumber") + '</b><div><a href="' + esc(r.sumber) + '" target="_blank" rel="noopener">' + esc(r.sumber.length > 60 ? r.sumber.slice(0, 60) + "…" : r.sumber) + "</a></div>";
  openModal('<div class="head"><div><h2>' + esc(cfg.ttl(r)) + '</h2><div class="muted small">' + esc(cfg.sbt(r)) + '</div></div></div><div class="kv">' + kv + "</div>" + (r.updatedAt ? '<div class="small muted" style="margin-top:12px">' + t("updated") + " " + fmtTime(r.updatedAt) + "</div>" : "") +
    (canEdit() ? '<div class="row wrap" style="margin-top:14px"><button class="btn primary" id="dEdit">' + t("edit") + "</button>" + (cfg.extraBtn ? cfg.extraBtn(r) : "") + '<button class="btn bad" id="dDel">' + t("delete") + "</button></div>" : ""), function (el) {
      if (!$("#dEdit", el)) return;
      $("#dEdit", el).onclick = function () { segForm(kind, r); };
      $("#dDel", el).onclick = function () { if (!confirm(t("confirm_del"))) return; segDeleteRow(kind, id); closeModal(); toast(t("deleted")); render(); };
    });
}
function segForm(kind, r) {
  var cfg = SEG[kind]; r = r || {};
  var html = '<div class="head"><h2>' + (r.id ? t("edit") : t("add")) + " · " + t("ttl_" + kind) + '</h2></div><form id="segF"><div class="grid2">' + cfg.fields.map(function (f) {
    var v = r[f.k] || "", lab = t("f_" + f.k);
    if (f.t === "select") return '<label class="f"><span>' + lab + '</span><select name="' + f.k + '">' + (f.req ? "" : '<option value="">-</option>') + f.o.map(function (o) { return "<option " + (v === o ? "selected" : "") + ' value="' + esc(o) + '">' + esc(stLabel(o)) + "</option>"; }).join("") + (v && f.o.indexOf(v) < 0 ? '<option selected value="' + esc(v) + '">' + esc(v) + "</option>" : "") + "</select></label>";
    if (f.t === "textarea") return '<label class="f" style="grid-column:1/-1"><span>' + lab + '</span><textarea name="' + f.k + '">' + esc(v) + "</textarea></label>";
    return '<label class="f"><span>' + lab + '</span><input type="text" name="' + f.k + '" value="' + esc(v) + '" ' + (f.req ? "required" : "") + "></label>";
  }).join("") + '</div><div class="row" style="margin-top:8px"><button class="btn primary" type="submit">' + t("save") + '</button><button class="btn" type="button" data-close>' + t("cancel") + "</button></div></form>";
  openModal(html, function (el) {
    $("#segF", el).onsubmit = function (e) {
      e.preventDefault();
      var row = Object.assign({}, r, { id: r.id }); delete row._local;
      new FormData(e.target).forEach(function (v, k) { row[k] = v; });
      segSaveRow(kind, row); closeModal(); toast(t("saved")); if (view !== kind) go(kind); else render();
    };
  });
}
function pickTerpilih(id) {
  var r = segRowsAll("sekolah").filter(function (x) { return x.id === id; })[0]; if (!r) return;
  closeModal();
  segForm("terpilih", { sekolah: r.nama, kategori: r.kategori, negeri: r.negeri, daerah: r.daerah, alamat: r.alamat, telefon: r.telefon, pic_staf: fullName(), status: "Dicadang" });
}
function segAiModal(kind) {
  var cfg = SEG[kind], fields = cfg.fields.map(function (f) { return f.k; }).filter(function (k) { return k !== "nota"; });
  var ph = t("aiph_" + kind);
  openModal('<div class="head"><div><h2>✨ ' + t("ai_find") + " · " + t("ttl_" + kind) + '</h2><div class="muted small">' + t("ai_find_desc") + '</div></div></div>' +
    '<label class="f"><span>1. ' + t("ai_q") + '</span><input type="text" id="aiQ" placeholder="' + esc(ph) + '"></label>' +
    '<div class="row wrap"><button class="btn primary" id="aiMk">' + t("make_prompt") + "</button></div>" +
    '<div id="aiStep2" hidden><label class="f" style="margin-top:12px"><span>2. ' + t("prompt") + '</span><textarea id="aiPrompt" rows="6" readonly></textarea></label>' + aiLinks("aiLinks") +
    '<label class="f" style="margin-top:12px"><span>3. ' + t("paste_reply") + '</span><textarea id="aiReply" rows="5" placeholder="[ { ... } ]"></textarea></label><button class="btn primary" id="aiParse">' + t("check_reply") + '</button></div><div id="aiOut" style="margin-top:12px"></div>', function (el) {
      var prompt = "";
      var make = function () {
        var q = $("#aiQ", el).value.trim(); if (!q) return toast(t("need_query"), true);
        prompt = segmentPrompt(kind, q, fields, LANG); $("#aiPrompt", el).value = prompt; $("#aiStep2", el).hidden = false; bindAiLinks(el, "aiLinks", function () { return prompt; });
      };
      $("#aiMk", el).onclick = make; $("#aiQ", el).onkeydown = function (e) { if (e.key === "Enter") make(); };
      $("#aiParse", el).onclick = function () {
        var arr = parseAiJson($("#aiReply", el).value, true);
        if (!arr || !arr.length) { $("#aiOut", el).innerHTML = '<div class="panel warn small">' + t("parse_fail") + "</div>"; return; }
        arr = arr.filter(function (x) { return x && typeof x === "object"; });
        $("#aiOut", el).innerHTML = '<div class="row between" style="margin:6px 0"><b>' + t("n_suggestions", { n: arr.length }) + '</b><button class="btn sm primary" id="aiAll">' + t("add_all") + "</button></div>" + arr.map(function (r, i) { return '<div class="rec" style="cursor:default"><div><div class="ttl">' + esc(cfg.ttl(r) || "?") + '</div><div class="sub">' + esc(cfg.sbt(r)) + '</div></div><div class="acts"><button class="btn sm" data-ai-add="' + i + '">' + t("add") + "</button></div></div>"; }).join("");
        var add = function (i, b) { if (b.disabled) return; var row = {}; Object.keys(arr[i]).forEach(function (k) { if (typeof arr[i][k] !== "object") row[k] = String(arr[i][k]); }); segSaveRow(kind, row); b.textContent = "✓"; b.disabled = true; };
        $$("[data-ai-add]", el).forEach(function (b) { b.onclick = function () { add(Number(b.getAttribute("data-ai-add")), b); }; });
        $("#aiAll", el).onclick = function () { $$("[data-ai-add]", el).forEach(function (b, i) { add(i, b); }); toast(t("all_added")); render(); };
      };
      $("#aiQ", el).focus();
    });
}

// ---------- pautan AI (salin prompt + buka) ----------
function aiLinks(id) {
  return '<div class="row wrap ailinks" id="' + id + '"><button class="btn sm primary" data-ai="copy">⧉ ' + t("copy_prompt") + '</button><a class="btn sm" data-ai="claude" target="_blank" rel="noopener">Claude ↗</a><a class="btn sm" data-ai="chatgpt" target="_blank" rel="noopener">ChatGPT ↗</a><a class="btn sm" data-ai="gemini" target="_blank" rel="noopener">Gemini ↗</a></div><div class="small muted" style="margin-top:6px">' + t("open_hint") + "</div>";
}
function bindAiLinks(root, id, getPrompt) {
  var box = $("#" + id, root); if (!box) return;
  var q = function () { return encodeURIComponent(getPrompt()); };
  var set = function () {
    var p = getPrompt(), ok = p.length < 6500;
    $('[data-ai="claude"]', box).href = ok ? "https://claude.ai/new?q=" + q() : "https://claude.ai/new";
    $('[data-ai="chatgpt"]', box).href = ok ? "https://chatgpt.com/?q=" + q() : "https://chatgpt.com/";
    $('[data-ai="gemini"]', box).href = "https://gemini.google.com/app";
  };
  set();
  $$("[data-ai]", box).forEach(function (el) { el.onclick = function () { set(); copy(getPrompt(), t("prompt_copied")); }; });
}

// ===== AI Marketing =====
var AGENTS = { ideas: { step: "00", ic: "💡" }, research: { step: "01", ic: "🔎" }, plan: { step: "02", ic: "🗺️" }, content: { step: "03", ic: "✍️" }, ads: { step: "05", ic: "📣" } };
function ctx() { var p = P(); return { profile: p, res: cget("mk_res", {}), metrics: cget("mk_metrics", []), decisions: cget("mk_dec", []), filmed: cget("mk_filmed", {}), notes: cget("mk_cnotes", {}), meta: cget("mk_ideas", null), ideaQ: ideaQ(), ideaNotes: cget("mk_idea_notes", ""), bigBudgetRM: p.bigBudgetRM, date: cDate || today() }; }
function renderFlow() {
  var R = cget("mk_res", {}), pend = pendingCount();
  var node = function (id, step, human, done, extra) {
    return '<button class="fnode ' + (human ? "human" : "ai") + (done ? " done" : "") + '" data-go="' + id + '"><span class="step">' + step + '</span><span class="ic">' + SUBIC[id] + '</span><b>' + t("nav_" + id) + '</b><small>' + (human ? t("human") : t("ai_agent")) + '</small><span class="st">' + (extra || (done ? "✓ " + fmtTime(done) : t("not_yet"))) + "</span></button>";
  };
  var arrow = '<span class="farrow">→</span>';
  $("#main").innerHTML = '<div class="head page-head"><div><h1>' + t("ttl_flow") + '</h1><div class="muted small">' + t("flow_desc") + "</div></div></div>" +
    (!P().brand || !P().business ? '<div class="panel warn small">' + t("profile_warn") + ' <a href="#settings" data-go="settings"><b>' + t("nav_settings") + "</b></a></div>" : "") +
    '<div class="flow">' + node("ideas", "00", false, (R.ideas || {}).savedAt) + arrow + node("research", "01", false, (R.research || {}).savedAt) + arrow + node("plan", "02", false, (R.plan || {}).savedAt) + arrow + node("content", "03", false, ((R.content || {})[today()] || {}).savedAt) + arrow + node("creator", "04", true, null, creatorProgress(today())) + arrow + node("ads", "05", false, (R.ads || {}).savedAt) + arrow + node("owner", "06", true, null, pend ? t("pending_n", { n: pend }) : t("none_pending")) + "</div>" +
    '<div class="panel"><div class="head"><h2>📄 ' + t("example_all") + '</h2></div><div class="small muted" style="margin-bottom:10px">' + t("example_all_desc") + '</div><div class="row wrap">' + ["ideas", "research", "plan", "content", "ads"].map(function (a) { return '<button class="btn" data-ex="' + a + '">' + SUBIC[a] + " " + t("nav_" + a) + "</button>"; }).join("") + "</div></div>" + '<div class="panel"><h2>' + t("how_title") + '</h2><ol class="how">' + [1, 2, 3, 4].map(function (i) { return "<li>" + t("how_" + i) + "</li>"; }).join("") + "</ol></div>";
}
// Contoh hasil ejen (examples.js): pratonton seperti hasil sebenar; boleh salin JSON atau tampal ke kotak 2.
// Contoh video storyboard (dijana dengan animatic.js daripada skrip contoh) untuk ditunjuk kepada pasukan
function exVideos() {
  var v = function (f, lab) { return '<figure class="ex-vid"><video src="examples/' + f + '" controls playsinline preload="metadata"></video><figcaption>' + lab + ' · <a href="examples/' + f + '" download>' + t("anim_dl") + "</a></figcaption></figure>"; };
  return '<div class="panel step-panel" style="margin-top:12px"><div class="stephead"><h2>🎬 ' + t("ex_vid_title") + '</h2></div><div class="small muted">' + t("ex_vid_note") + '</div><div class="ex-vids">' + v("contoh-sehari-di-uoc-tiktok.mp4", t("anim_sub")) + v("contoh-sehari-di-uoc-fail-asal.mp4", t("anim_master")) + "</div></div>";
}
function showExample(agent) {
  var ex = (window.AI_EXAMPLES || {})[agent]; if (!ex) return;
  var canUse = view === agent && !!$("#reply");
  openModal('<div class="ex-wrap"><div class="head"><h2>📄 ' + t("example_title") + " · " + t("nav_" + agent) + '</h2></div><div class="panel notice small">' + t("example_note") + '</div><div class="result">' + resultHtml(ex) + '</div>' + (agent === "content" ? exVideos() : "") + '<div class="row wrap" style="margin-top:12px"><button class="btn" id="exCopy">⧉ ' + t("example_copy") + "</button>" + (canUse ? '<button class="btn primary" id="exUse">' + t("example_use") + "</button>" : '<button class="btn primary" data-go="' + agent + '">' + t("example_open") + "</button>") + "</div></div>", function (el) {
    $("#exCopy", el).onclick = function () { copy(JSON.stringify(ex, null, 2)); };
    var u = $("#exUse", el); if (u) u.onclick = function () { closeModal(); var r = $("#reply"); r.value = JSON.stringify(ex, null, 2); r.focus(); r.scrollIntoView({ block: "center" }); toast(t("example_pasted")); };
  });
}
function renderAgent() {
  var agent = view, A = AGENTS[agent], c = ctx(), R = c.res;
  if (agent === "content" && !cDate) cDate = today();
  var saved = agent === "content" ? (R.content || {})[cDate] : R[agent];
  var prompt = PROMPTS[agent](ctx());
  $("#main").innerHTML = '<div class="head page-head"><div><div class="caps">' + A.step + " · " + t("ai_agent") + "</div><h1>" + A.ic + " " + t("nav_" + agent) + '</h1><div class="muted small">' + t("agent_desc_" + agent) + "</div></div>" + '<button class="btn sm" data-ex="' + agent + '">📄 ' + t("example_btn") + "</button>" +
    (agent === "content" ? '<label class="f inline"><span>' + t("date") + '</span><input type="date" id="cDate" value="' + esc(cDate) + '"></label>' : "") + "</div>" +
    (!c.profile.business ? '<div class="panel warn small">' + t("profile_warn") + ' <a href="#settings" data-go="settings"><b>' + t("nav_settings") + "</b></a></div>" : "") +
    '<div class="split">' + '<div class="panel step-panel"><div class="stephead"><span class="n">1</span><h2>' + t("step_prompt") + '</h2></div><textarea id="prompt" rows="9" readonly>' + esc(prompt) + '</textarea><div class="small muted" style="margin:4px 0 8px">' + prompt.length.toLocaleString() + " " + t("chars") + "</div>" + aiLinks("agLinks") + "</div>" +
    '<div class="panel step-panel"><div class="stephead"><span class="n">2</span><h2>' + t("step_paste") + '</h2></div><textarea id="reply" rows="6" placeholder="{ ... }"></textarea><div class="row wrap" style="margin-top:8px"><button class="btn primary" id="saveReply">' + t("save_result") + "</button>" + (saved ? '<button class="btn bad" id="clearRes">' + t("clear_result") + "</button>" : "") + "</div></div>" +
    '</div>' + '<div class="panel step-panel"><div class="stephead"><span class="n">3</span><h2>' + t("step_result") + "</h2>" + (saved ? '<span class="small muted">' + t("saved_at") + " " + fmtTime(saved.savedAt) + "</span>" : "") + "</div>" +
    (saved ? '<div class="result">' + (saved.data ? resultHtml(saved.data) : '<div class="panel warn small">' + t("raw_only") + '</div><pre class="raw">' + esc(saved.raw) + "</pre>") + "</div>" : '<div class="empty small">' + t("no_result") + "</div>") + "</div>";
  bindAiLinks($("#main"), "agLinks", function () { return $("#prompt").value; });
  if (aiUrl() && canEdit()) {
    // Panel utama: jana terus dengan AI (proksi Apps Script) dan simpan hasil serta-merta.
    $("#main .page-head").insertAdjacentHTML("afterend", '<div class="panel ai-go"><div class="ai-go-txt"><h2>⚡ ' + t("ai_go_title") + '</h2><div class="small">' + t("ai_go_desc") + '</div></div><button class="btn primary ai-go-btn" id="aiRun">⚡ ' + t("ai_go_btn") + "</button></div>");
    $("#aiRun").onclick = function () {
      var b = $("#aiRun"), label = b.textContent, t0 = 0, started = false;
      var tick = setInterval(function () {
        if (!document.body.contains(b)) return clearInterval(tick);
        if (b.disabled) { if (!started) { started = true; t0 = Date.now(); } b.textContent = "⏳ " + t("ai_go_busy") + " " + Math.round((Date.now() - t0) / 1000) + "s"; }
        else if (started) { clearInterval(tick); b.textContent = label; }
      }, 500);
      aiRun($("#prompt").value, function (txt) { $("#reply").value = txt; $("#saveReply").click(); });
    };
  }
  if (agent === "ideas") {
    var anc = $("#main .ai-go");
    if (anc) anc.insertAdjacentHTML("beforebegin", ideaPanelHtml()); else $("#main .page-head").insertAdjacentHTML("afterend", ideaPanelHtml());
    bindIdeas();
  } else if ((agent === "research" || agent === "content") && c.meta && c.meta.items && c.meta.items.length) {
    $("#main .page-head").insertAdjacentHTML("afterend", '<div class="panel notice small">' + t("meta_in_prompt", { n: c.meta.items.length, d: fmtTime(c.meta.fetchedAt) }) + ' <a href="#ideas" data-go="ideas"><b>' + t("nav_ideas") + "</b></a></div>");
  }
  var cd = $("#cDate"); if (cd) cd.onchange = function () { cDate = cd.value || today(); render(); };
  $("#saveReply").onclick = function () {
    var raw = $("#reply").value.trim(); if (!raw) return toast(t("paste_first"), true);
    var data = parseAiJson(raw, false), res = cget("mk_res", {}), item = { savedAt: new Date().toISOString(), raw: raw, data: data };
    if (agent === "content") { res.content = res.content || {}; if (data) data.date = data.date || cDate; res.content[cDate] = item; } else res[agent] = item;
    cset("mk_res", res);
    if (data && (agent === "plan" || agent === "ads")) queueDecisions(agent, data);
    toast(data ? t("saved") : t("saved_raw"), !data); render();
  };
  var cl = $("#clearRes"); if (cl) cl.onclick = function () { if (!confirm(t("confirm_clear"))) return; var res = cget("mk_res", {}); if (agent === "content") delete (res.content || {})[cDate]; else delete res[agent]; cset("mk_res", res); render(); };
}
// ---------- Idea Content: data Instagram melalui Sambungan Meta (proksi Apps Script, token tidak pernah di laman) ----------
var META_F = "all";
function metaQ() {
  var d = (window.APP_CONFIG && APP_CONFIG.profile) || {};
  return Object.assign({ tags: (d.metaTags || ["sambungbelajar", "kehidupanpelajar", "tipspelajar"]).join(", "), rivals: (d.metaRivals || []).join(", ") }, cget("mk_meta_q", {}));
}
function igUrl(u) { return /^https:\/\/(www\.)?instagram\.com\//.test(String(u || "")) ? u : ""; }
function metaPanelHtml() {
  var q = metaQ(), m = cget("mk_ideas", null), items = (m && m.items) || [];
  var safe = items.filter(function (x) { return !SENSITIVE_RE.test(x.caption || ""); }), hidden = items.length - safe.length;
  var srcLab = function (x) { return x.src === "own" ? t("meta_src_own") : x.src === "tag" ? "#" + x.key : "@" + x.key; };
  var shown = safe.filter(function (x) { return META_F === "all" || x.src === META_F; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 36);
  var cnt = function (k) { return safe.filter(function (x) { return k === "all" || x.src === k; }).length; };
  var ic = { VIDEO: "🎥", IMAGE: "🖼️", CAROUSEL_ALBUM: "🗂️" };
  var res = !m ? '<div class="empty small">' + t("meta_none") + "</div>" :
    ((m.errors || []).length ? '<div class="panel warn small"><b>' + t("meta_errs") + '</b><ul class="bul">' + m.errors.map(function (e) { return "<li>" + esc((e.src === "tag" ? "#" : e.src === "rival" ? "@" : "") + e.key) + ": " + esc(e.error) + "</li>"; }).join("") + "</ul></div>" : "") +
    ((m.accounts || []).length ? '<div class="tablewrap"><table class="tbl"><thead><tr><th>' + t("meta_account") + "</th><th>" + t("meta_followers") + "</th><th>" + t("meta_posts") + "</th><th>" + t("meta_avg") + "</th></tr></thead><tbody>" + m.accounts.map(function (a) { return "<tr><td><b>@" + esc(a.username) + "</b>" + (a.name ? ' <span class="muted small">' + esc(a.name) + "</span>" : "") + "</td><td>" + Number(a.followers).toLocaleString() + "</td><td>" + Number(a.posts).toLocaleString() + "</td><td>" + Number(a.avgEng).toLocaleString() + "</td></tr>"; }).join("") + "</tbody></table></div>" : "") +
    '<div class="row wrap ig-filter">' + ["all", "tag", "rival"].map(function (k) { return '<button class="btn sm' + (META_F === k ? " primary" : "") + '" data-mf="' + k + '">' + t(k === "all" ? "meta_all" : "meta_src_" + k) + " (" + cnt(k) + ")</button>"; }).join("") + "</div>" +
    (hidden ? '<div class="small muted" style="margin:6px 0">🛡️ ' + t("meta_hidden", { n: hidden }) + "</div>" : "") +
    '<div class="ig-grid">' + shown.map(function (x) {
      var u = igUrl(x.url);
      return '<div class="ig-card"><div class="ig-top"><span class="chip ig-' + esc(x.src) + '">' + esc(srcLab(x)) + '</span><span class="small muted">' + (ic[x.type] || "📄") + " " + esc(String(x.ts).slice(0, 10)) + '</span></div><div class="ig-cap">' + esc(String(x.caption || "").slice(0, 260)) + '</div><div class="ig-stats">❤ ' + (x.likes == null ? t("meta_likes_hidden") : Number(x.likes).toLocaleString()) + " · 💬 " + Number(x.comments).toLocaleString() + "</div>" + (u ? '<a class="small" href="' + esc(u) + '" target="_blank" rel="noopener">' + t("meta_open") + " ↗</a>" : "") + "</div>";
    }).join("") + "</div>";
  return '<details class="meta-adv" id="metaIdeas"' + (m ? " open" : "") + '><summary><b>📡 ' + t("meta_data") + "</b>" + (m ? ' <span class="chip ok">' + t("meta_got", { n: items.length }) + " · " + fmtTime(m.fetchedAt) + (m.cached ? " · " + t("meta_cached") : "") + "</span>" : "") + "</summary>" +
    '<div class="small muted" style="margin-bottom:10px">' + t("meta_data_desc") + "</div>" +
    (!aiUrl() ? '<div class="panel warn small">' + t("meta_no_url") + "</div>" : "") +
    '<div class="grid2"><label class="f"><span>' + t("meta_tags") + '</span><input id="mqTags" value="' + esc(q.tags) + '" placeholder="universitycyberjaya, sambungbelajar"></label><label class="f"><span>' + t("meta_rivals") + '</span><input id="mqRivals" value="' + esc(q.rivals) + '" placeholder="' + esc(t("meta_rivals_ph")) + '"></label></div>' +
    '<div class="row wrap" style="margin:10px 0"><button class="btn primary" id="mqGo"' + (aiUrl() ? "" : " disabled") + ">🔍 " + t("meta_go") + '</button><button class="btn" id="mqFresh"' + (aiUrl() ? "" : " disabled") + ">↻ " + t("meta_fresh") + "</button></div>" + res + "</details>";
}
// Kata kunci & platform untuk cari idea (disimpan dalam pelayar ini)
function ideaQ() { return Object.assign({ kw: "sambung belajar, kehidupan universiti, tips pelajar, pov pelajar, open day", plats: ["TikTok", "Instagram"] }, cget("mk_idea_q", {})); }
function ideaLinksHtml(q) {
  var kws = String(q.kw || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 10);
  var blocked = kws.filter(function (k) { return SENSITIVE_RE.test(k); }); kws = kws.filter(function (k) { return !SENSITIVE_RE.test(k); });
  var tt = q.plats.indexOf("TikTok") >= 0, ig = q.plats.indexOf("Instagram") >= 0;
  var a = function (href, lab, cls) { return '<a class="btn sm ' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + lab + " ↗</a>"; };
  var tag = function (k) { return k.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, ""); };
  return (kws.length ? kws.map(function (k) {
    var h = tag(k), e = encodeURIComponent(k);
    return '<div class="idea-row"><b class="idea-kw">' + esc(k) + "</b>" +
      (tt ? a("https://www.tiktok.com/search?q=" + e, "TikTok " + t("idea_search"), "tt") + (h ? a("https://www.tiktok.com/tag/" + encodeURIComponent(h), "TikTok #" + esc(h), "tt") : "") : "") +
      (ig ? (h ? a("https://www.instagram.com/explore/tags/" + encodeURIComponent(h) + "/", "IG #" + esc(h), "ig") : "") + a("https://www.instagram.com/explore/search/keyword/?q=" + e, "IG " + t("idea_search"), "ig") : "") + "</div>";
  }).join("") : '<div class="small muted">' + t("idea_kw_empty") + "</div>") +
  (blocked.length ? '<div class="small muted" style="margin-top:6px">🛡️ ' + t("idea_kw_blocked", { k: blocked.join(", ") }) + "</div>" : "") +
  (tt ? '<div class="idea-row cc"><b class="idea-kw">' + t("idea_cc") + "</b>" + a("https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/en", t("idea_cc_tags"), "tt") + a("https://ads.tiktok.com/business/creativecenter/inspiration/popular/music/pc/en", t("idea_cc_music"), "tt") + a("https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/en", t("idea_cc_ads"), "tt") + "</div>" : "");
}
function ideaPanelHtml() {
  var q = ideaQ();
  return '<div class="panel step-panel" id="ideaFind"><div class="head"><h2>🔎 ' + t("idea_find") + "</h2></div>" +
    '<div class="small muted" style="margin-bottom:10px">' + t("idea_find_desc") + "</div>" +
    '<div class="grid2"><label class="f"><span>' + t("idea_kw") + '</span><input id="idKw" value="' + esc(q.kw) + '"></label>' +
    '<div class="f"><span>' + t("idea_plat") + '</span><div class="row wrap">' + ["TikTok", "Instagram"].map(function (p) { return '<label class="chk"><input type="checkbox" data-plat="' + p + '"' + (q.plats.indexOf(p) >= 0 ? " checked" : "") + "> " + p + "</label>"; }).join("") + "</div></div></div>" +
    '<div class="small" style="margin:8px 0 4px"><b>' + t("idea_links") + '</b></div><div id="idLinks">' + ideaLinksHtml(q) + "</div>" +
    '<label class="f" style="margin-top:12px"><span>' + t("idea_notes") + '</span><textarea id="idNotes" rows="4" placeholder="' + esc(t("idea_notes_ph")) + '">' + esc(cget("mk_idea_notes", "")) + "</textarea></label>" +
    '<div class="small muted">' + t("idea_notes_hint") + "</div>" + metaPanelHtml() + "</div>";
}
function bindIdeas() {
  var refresh = function () { var pr = $("#prompt"); if (pr) pr.value = PROMPTS.ideas(ctx()); };
  var saveQ = function () {
    var q = { kw: $("#idKw").value, plats: $$("[data-plat]").filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute("data-plat"); }) };
    cset("mk_idea_q", q); $("#idLinks").innerHTML = ideaLinksHtml(q); refresh();
  };
  $("#idKw").oninput = saveQ; $$("[data-plat]").forEach(function (c) { c.onchange = saveQ; });
  $("#idNotes").oninput = function () { cset("mk_idea_notes", $("#idNotes").value); refresh(); };
  bindMetaIdeas();
}
function bindMetaIdeas() {
  var box = $("#metaIdeas"); if (!box) return;
  $$("[data-mf]", box).forEach(function (b) { b.onclick = function () { META_F = b.getAttribute("data-mf"); render(); }; });
  var list = function (v, max) { return String(v || "").split(/[,\s]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, max); };
  var go = function (fresh) {
    var q = { tags: $("#mqTags").value, rivals: $("#mqRivals").value };
    cset("mk_meta_q", q);
    var b = $(fresh ? "#mqFresh" : "#mqGo"), label = b.textContent; b.disabled = true; b.textContent = "⏳ " + t("meta_busy");
    aiCall({ aiAction: "metaIdeas", tags: list(q.tags, 5), rivals: list(q.rivals, 6), own: false, fresh: !!fresh }, function (j) {
      if (document.body.contains(b)) { b.disabled = false; b.textContent = label; }
      if (!j) return;
      cset("mk_ideas", j.data); META_F = "all"; toast(t("meta_got", { n: (j.data.items || []).length })); render();
    });
  };
  $("#mqGo").onclick = function () { go(false); };
  $("#mqFresh").onclick = function () { go(true); };
}
function kl(k) { return hasT("k_" + k) ? t("k_" + k) : String(k).replace(/_/g, " ").replace(/^./, function (c) { return c.toUpperCase(); }); }
// Skrip video yang dipaparkan (untuk butang 🎞️ jana video storyboard)
var VS_REG = [];
function animModal(ref, withSub) {
  var p = String(ref).split(":"), sc = (VS_REG[Number(p[0])] || [])[Number(p[1])]; if (!sc || !window.makeAnimatic) return;
  openModal('<div class="anim-box"><h2>🎞️ ' + t("anim_making") + '</h2><div class="small">' + esc(sc.title || "") + " · " + t(withSub ? "anim_sub" : "anim_master") + '</div><div class="progress" style="width:100%"><i id="animBar" style="width:0%"></i></div><div class="small muted">' + t("anim_note") + "</div></div>");
  makeAnimatic(sc, { subtitles: withSub, onProgress: function (f) { var b = $("#animBar"); if (b) b.style.width = Math.round(f * 100) + "%"; } }).then(function (r) {
    var url = URL.createObjectURL(r.blob), name = String(sc.title || "video").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + (withSub ? "" : "-fail-asal") + "." + r.ext;
    openModal('<div class="anim-box"><h2>✅ ' + t("anim_done") + '</h2><video src="' + url + '" controls autoplay muted playsinline></video><a class="btn primary" href="' + url + '" download="' + esc(name) + '">⬇ ' + t("anim_dl") + " (" + r.ext.toUpperCase() + ", " + Math.round(r.blob.size / 1024) + ' KB)</a><div class="small muted">' + t("anim_note") + "</div></div>");
  }).catch(function (e) { closeModal(); toast(e.message || String(e), true); });
}
function rv(v, key) {
  if (v == null || v === "") return "";
  if (Array.isArray(v)) {
    if (!v.length) return "";
    // Skrip video: babak dalam jadual; setiap skrip lebar penuh
    if (key === "scenes" && typeof v[0] === "object") return '<div class="tablewrap"><table class="tbl scenes"><thead><tr><th>' + t("k_time") + "</th><th>" + t("k_shot_id") + "</th><th>" + t("k_visual") + "</th><th>" + t("k_on_screen_text") + "</th><th>" + t("k_voiceover") + "</th></tr></thead><tbody>" + v.map(function (s) { return "<tr><td>" + esc(s.time) + "</td><td><span class=\"chip\">" + esc(s.shot_id) + "</span></td><td>" + esc(s.visual) + "</td><td><b>" + esc(s.on_screen_text) + "</b></td><td>" + esc(s.voiceover) + "</td></tr>"; }).join("") + "</tbody></table></div>";
    if (key === "video_scripts") { var rid = VS_REG.push(v) - 1; return '<div class="vscripts">' + v.map(function (o, i) { return '<div class="rc vs">' + objRows(o) + (window.makeAnimatic ? '<div class="row wrap" style="margin-top:10px"><button class="btn sm primary" data-anim="' + rid + ":" + i + '" data-sub="1">🎞️ ' + t("anim_sub") + '</button><button class="btn sm" data-anim="' + rid + ":" + i + '" data-sub="0">🎞️ ' + t("anim_master") + "</button></div>" : "") + "</div>"; }).join("") + "</div>"; }
    if (typeof v[0] !== "object") {
      if (key === "hashtags" || key === "source_shot_ids") return '<div class="chips">' + v.map(function (x) { return '<span class="chip">' + esc(x) + "</span>"; }).join("") + "</div>" + (key === "hashtags" ? '<button class="cp" data-copy="' + esc(v.join(" ")) + '">⧉ ' + t("copy") + "</button>" : "");
      return '<ul class="bul">' + v.map(function (x) { return "<li>" + esc(x) + (String(x).length > 30 ? ' <button class="cp" data-copy="' + esc(x) + '" title="' + esc(t("copy")) + '">⧉</button>' : "") + "</li>"; }).join("") + "</ul>";
    }
    return '<div class="cards">' + v.map(function (o) { return '<div class="rc">' + objRows(o) + "</div>"; }).join("") + "</div>";
  }
  if (typeof v === "object") return '<div class="rc flat">' + objRows(v) + "</div>";
  var s = String(v); return '<span class="tx">' + esc(s).replace(/\n/g, "<br>") + "</span>" + (s.length > 60 ? ' <button class="cp" data-copy="' + esc(s) + '" title="' + esc(t("copy")) + '">⧉</button>' : "");
}
function objRows(o) {
  return Object.keys(o).map(function (k) { var x = o[k]; if (x === "" || x == null || (Array.isArray(x) && !x.length)) return ""; return '<div class="kvl"><b>' + kl(k) + "</b><div>" + rv(x, k) + "</div></div>"; }).join("");
}
function resultHtml(data) {
  return Object.keys(data).map(function (k) { var h = rv(data[k], k); return h ? '<div class="sec"><h3>' + kl(k) + "</h3>" + h + "</div>" : ""; }).join("");
}
function queueDecisions(agent, data) {
  var big = P().bigBudgetRM, list = cget("mk_dec", []), ds = (data.big_decisions || []).slice();
  if (agent === "plan" && data.budget && (Number(data.budget.ads_rm) || 0) >= big) ds.push({ title: t("weekly_ads_budget"), detail: data.budget.note, amount_rm: data.budget.ads_rm, needs_owner: true });
  ds.forEach(function (d) {
    if (!d || !d.title) return; if (!(d.needs_owner || (Number(d.amount_rm) || 0) >= big)) return;
    if (list.some(function (x) { return x.status === "pending" && x.agent === agent && x.title === d.title; })) return;
    list.unshift({ id: uid("ap"), agent: agent, title: d.title, detail: d.detail || "", amount_rm: Number(d.amount_rm) || 0, status: "pending", createdAt: new Date().toISOString(), note: "" });
  });
  cset("mk_dec", list);
}

// ===== Content creator (manusia) =====
function renderCreator() {
  var R = cget("mk_res", {}), dates = Object.keys(R.content || {}).sort().reverse();
  if (!cDate || (dates.length && dates.indexOf(cDate) < 0 && dates.indexOf(today()) >= 0)) cDate = today();
  var pack = (R.content || {})[cDate], shots = pack && pack.data ? (pack.data.shot_list || []) : [], fm = cget("mk_filmed", {})[cDate] || {}, notes = cget("mk_cnotes", {})[cDate] || "";
  var done = shots.filter(function (s) { return fm[s.id]; }).length;
  var metrics = cget("mk_metrics", []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 30);
  var plats = P().platforms.length ? P().platforms : ["TikTok", "Instagram", "Facebook"];
  $("#main").innerHTML = '<div class="head page-head"><div><div class="caps">04 · ' + t("human") + "</div><h1>🎬 " + t("nav_creator") + '</h1><div class="muted small">' + t("agent_desc_creator") + '</div></div><label class="f inline"><span>' + t("date") + '</span><input type="date" id="cDate" value="' + esc(cDate) + '"></label></div>' +
    '<div class="panel"><div class="head"><h2>' + t("shot_list") + '</h2><span class="chip ' + (shots.length && done === shots.length ? "ok" : "") + '">' + done + "/" + shots.length + "</span></div>" +
    (!shots.length ? '<div class="empty small">' + t("no_pack") + ' <a href="#content" data-go="content"><b>' + t("nav_content") + "</b></a></div>" :
      '<div class="progress"><i style="width:' + Math.round(done / shots.length * 100) + '%"></i></div><ul class="shots">' + shots.map(function (s) {
        return '<li class="' + (fm[s.id] ? "on" : "") + '"><label><input type="checkbox" data-shot="' + esc(s.id) + '" ' + (fm[s.id] ? "checked" : "") + '><span><b>' + esc(s.id) + "</b> · " + esc(s.scene) + '<small>' + [s.shot_type, s.duration_s ? s.duration_s + "s" : "", s.props, s.talent].filter(Boolean).map(esc).join(" · ") + (s.notes ? "<br>" + esc(s.notes) : "") + "</small></span></label></li>";
      }).join("") + "</ul>" + '<label class="f"><span>' + t("creator_notes") + '</span><textarea id="cNotes" rows="3">' + esc(notes) + "</textarea></label>") + "</div>" +
    (pack && pack.data && (pack.data.video_scripts || []).length ? '<div class="panel"><h2>🎬 ' + t("video_script_title") + '</h2><div class="result">' + rv(pack.data.video_scripts, "video_scripts") + "</div></div>" : "") +
    '<div class="panel"><h2>' + t("metrics") + '</h2><div class="small muted" style="margin-bottom:8px">' + t("metrics_desc") + '</div><form id="mF" class="grid4"><label class="f"><span>' + t("date") + '</span><input type="date" name="date" value="' + today() + '" required></label><label class="f"><span>' + t("platform") + '</span><select name="platform">' + plats.map(function (p) { return "<option>" + esc(p) + "</option>"; }).join("") + '</select></label><label class="f"><span>' + t("post") + '</span><input type="text" name="post"></label>' +
    ["views", "likes", "comments", "shares", "spend_rm", "leads"].map(function (k) { return '<label class="f"><span>' + t("m_" + k) + '</span><input type="number" min="0" step="any" name="' + k + '"></label>'; }).join("") + '<div class="f" style="align-self:end"><button class="btn primary" type="submit">+ ' + t("add") + "</button></div></form>" +
    (metrics.length ? '<div class="tablewrap"><table class="tbl"><thead><tr><th>' + t("date") + "</th><th>" + t("platform") + "</th><th>" + t("post") + "</th><th>👁</th><th>❤</th><th>💬</th><th>↗</th><th>RM</th><th>Leads</th><th></th></tr></thead><tbody>" + metrics.map(function (m) { return "<tr><td>" + esc(m.date) + "</td><td>" + esc(m.platform) + "</td><td>" + esc(m.post || "") + "</td><td>" + (m.views || 0) + "</td><td>" + (m.likes || 0) + "</td><td>" + (m.comments || 0) + "</td><td>" + (m.shares || 0) + "</td><td>" + (m.spend_rm || 0) + "</td><td>" + (m.leads || 0) + '</td><td><button class="btn sm ghost" data-delm="' + esc(m.id) + '">✕</button></td></tr>'; }).join("") + "</tbody></table></div>" : "") + "</div>";
  $("#cDate").onchange = function (e) { cDate = e.target.value || today(); render(); };
  $$("[data-shot]").forEach(function (cb) { cb.onchange = function () { var all = cget("mk_filmed", {}); all[cDate] = all[cDate] || {}; all[cDate][cb.getAttribute("data-shot")] = cb.checked; cset("mk_filmed", all); renderCreator(); }; });
  var cn = $("#cNotes"); if (cn) cn.onchange = function () { var all = cget("mk_cnotes", {}); all[cDate] = cn.value; cset("mk_cnotes", all); toast(t("saved")); };
  $("#mF").onsubmit = function (e) {
    e.preventDefault(); var row = { id: uid("m") }; new FormData(e.target).forEach(function (v, k) { row[k] = ["date", "platform", "post"].indexOf(k) >= 0 ? v : Number(v) || 0; });
    var all = cget("mk_metrics", []); all.push(row); cset("mk_metrics", all); toast(t("saved")); renderCreator();
  };
  $$("[data-delm]").forEach(function (b) { b.onclick = function () { cset("mk_metrics", cget("mk_metrics", []).filter(function (m) { return m.id !== b.getAttribute("data-delm"); })); renderCreator(); }; });
}

// ===== Kelulusan Owner =====
function renderOwner() {
  var list = cget("mk_dec", []), agentName = { plan: t("nav_plan"), ads: t("nav_ads") };
  var card = function (a) {
    return '<div class="panel dec ' + a.status + '"><div class="row between"><div><b>' + esc(a.title) + '</b><div class="small muted">' + esc(agentName[a.agent] || a.agent) + " · " + fmtTime(a.createdAt) + (a.amount_rm ? " · RM" + Number(a.amount_rm).toLocaleString() : "") + '</div></div><span class="chip ' + (a.status === "approved" ? "ok" : a.status === "rejected" ? "bad" : "warn") + '">' + t("dec_" + a.status) + "</span></div>" + (a.detail ? '<p class="small">' + esc(a.detail) + "</p>" : "") +
      '<div class="row wrap"><input type="text" data-note="' + esc(a.id) + '" placeholder="' + esc(t("owner_note")) + '" value="' + esc(a.note || "") + '" style="flex:1;min-width:160px">' + (canApprove() ? '<button class="btn sm ok" data-decide="approved" data-id="' + esc(a.id) + '">✓ ' + t("approve") + '</button><button class="btn sm bad" data-decide="rejected" data-id="' + esc(a.id) + '">✕ ' + t("reject") + '</button><button class="btn sm ghost" data-decide="del" data-id="' + esc(a.id) + '">🗑</button>' : '<span class="small muted">' + t("owner_only") + "</span>") + '</div></div>';
  };
  var pend = list.filter(function (a) { return a.status === "pending"; }), rest = list.filter(function (a) { return a.status !== "pending"; });
  $("#main").innerHTML = '<div class="head page-head"><div><div class="caps">06 · ' + t("human") + "</div><h1>✅ " + t("nav_owner") + '</h1><div class="muted small">' + t("agent_desc_owner") + '</div></div><button class="btn sm" id="decAdd">+ ' + t("add") + "</button></div>" +
    (pend.length ? '<div class="dec-grid">' + pend.map(card).join("") + "</div>" : '<div class="empty">' + t("none_pending") + "</div>") + (rest.length ? '<h3 style="margin:18px 2px 8px">' + t("history") + "</h3>" + '<div class="dec-grid">' + rest.map(card).join("") + "</div>" : "");
  $$("[data-decide]").forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute("data-id"), st = b.getAttribute("data-decide"), all = cget("mk_dec", []);
      if (st === "del") { if (!confirm(t("confirm_del"))) return; all = all.filter(function (x) { return x.id !== id; }); }
      else all.forEach(function (x) { if (x.id === id) { x.status = st; x.decidedAt = new Date().toISOString(); var n = $('[data-note="' + id + '"]'); x.note = n ? n.value : x.note; } });
      cset("mk_dec", all); render();
    };
  });
  $("#decAdd").onclick = function () {
    openModal('<div class="head"><h2>' + t("add") + '</h2></div><form id="dF"><label class="f"><span>' + t("title") + '</span><input type="text" name="title" required></label><label class="f"><span>' + t("detail") + '</span><textarea name="detail"></textarea></label><label class="f"><span>RM</span><input type="number" name="amount_rm" min="0" step="any"></label><div class="row"><button class="btn primary" type="submit">' + t("save") + '</button><button class="btn" type="button" data-close>' + t("cancel") + "</button></div></form>", function (el) {
      $("#dF", el).onsubmit = function (e) { e.preventDefault(); var d = {}; new FormData(e.target).forEach(function (v, k) { d[k] = v; }); var all = cget("mk_dec", []); all.unshift({ id: uid("ap"), agent: "manual", title: d.title, detail: d.detail, amount_rm: Number(d.amount_rm) || 0, status: "pending", createdAt: new Date().toISOString(), note: "" }); cset("mk_dec", all); closeModal(); render(); };
    });
  };
}

// ===== Tetapan (Owner sahaja) =====
function renderSettings() {
  var p = P(), staff = staffList(), dirty = !!(cfgGet().staff || cfgGet().profile);
  var inp = function (k, lab, type, extra) { return '<label class="f"><span>' + lab + '</span><input type="' + (type || "text") + '" name="' + k + '" value="' + esc(Array.isArray(p[k]) ? p[k].join(", ") : p[k]) + '" ' + (extra || "") + "></label>"; };
  var ta = function (k, lab) { return '<label class="f" style="grid-column:1/-1"><span>' + lab + '</span><textarea name="' + k + '" rows="2">' + esc(p[k]) + "</textarea></label>"; };
  $("#main").innerHTML = '<div class="head page-head"><div><h1>' + t("ttl_settings") + '</h1><div class="muted small">' + t("settings_desc") + "</div></div></div>" +
    (dirty ? '<div class="panel warn small">' + t("unpublished") + "</div>" : "") +
    '<div class="panel"><div class="head"><h2>' + t("staff_mgmt") + '</h2><button class="btn sm primary" id="stAdd">+ ' + t("add") + '</button></div><div class="small muted" style="margin-bottom:8px">' + t("staff_desc") + '</div><div class="tablewrap"><table class="tbl"><thead><tr><th>' + t("staff_id") + "</th><th>" + t("f_nama") + "</th><th>" + t("job_title") + "</th><th>" + t("role") + '</th><th></th></tr></thead><tbody>' +
    staff.map(function (s) { var sp = photoOf(s); return "<tr><td>" + esc(s.id) + '</td><td><span class="row">' + (sp ? '<img class="mini-ph" src="' + esc(sp) + '" alt="">' : '<span class="mini-ph none">' + esc(s.name.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase()) + "</span>") + esc(s.name) + '<label class="btn sm ghost" title="' + esc(t("photo_upload")) + '" style="cursor:pointer">📷<input type="file" accept="image/*" data-photo="' + esc(s.id) + '" hidden></label></span></td><td style="white-space:normal;min-width:160px">' + esc(s.title || "") + '</td><td><select data-role="' + esc(s.id) + '">' + ["owner", "manager", "staff", "viewer"].map(function (r) { return '<option value="' + r + '" ' + (roleOfStaff(s) === r ? "selected" : "") + ">" + t("role_" + r) + "</option>"; }).join("") + '</select></td><td><button class="btn sm" data-pw="' + esc(s.id) + '" title="' + esc(t("reset_pw")) + '">🔑 ' + t("reset_pw") + '</button> <button class="btn sm ghost" data-rm="' + esc(s.id) + '" title="' + esc(t("delete")) + '">✕</button></td></tr>'; }).join("") + "</tbody></table></div>" +
    '<div class="small muted" style="margin-top:8px">' + t("role_help") + "</div></div>" +
    '<div class="set-grid">' + '<div class="panel"><h2>' + t("biz_profile") + '</h2><div class="small muted" style="margin-bottom:8px">' + t("biz_profile_desc") + '</div><form id="pF"><div class="grid2">' + inp("brand", t("p_brand")) + inp("business", t("p_business")) + ta("products", t("p_products")) + ta("audience", t("p_audience")) + inp("location", t("p_location")) + inp("platforms", t("p_platforms")) + inp("tone", t("p_tone")) + inp("usp", t("p_usp")) +
    '<label class="f"><span>' + t("p_language") + '</span><select name="language"><option value="ms" ' + (p.language === "ms" ? "selected" : "") + ">Bahasa Malaysia</option><option value=\"en\" " + (p.language === "en" ? "selected" : "") + ">English</option><option value=\"mix\" " + (p.language === "mix" ? "selected" : "") + ">BM + English</option></select></label>" +
    inp("monthlyAdsBudgetRM", t("p_budget"), "number", 'min="0"') + inp("bigBudgetRM", t("p_big"), "number", 'min="0"') + ta("notes", t("p_notes")) + '</div><div class="row" style="margin-top:8px"><button class="btn primary" type="submit">' + t("save") + "</button></div></form></div>" +
    '<div class="panel" id="aiPanel"><div class="head"><h2>⚡ ' + t("ai_title") + '</h2><span id="aiStat" class="chip">' + t("ai_unknown") + '</span></div>' +
    '<div class="small muted" style="margin-bottom:10px">' + t("ai_desc2") + '</div>' +
    '<div class="grid2"><label class="f"><span>' + t("ai_key") + '</span><input type="password" id="aiKeyIn" placeholder="sk-ant-..." autocomplete="off"></label>' +
    '<label class="f"><span>' + t("ai_model") + '</span><select id="aiModelIn"><option value="claude-sonnet-5-5">' + t("ai_m_fast") + '</option><option value="claude-opus-5-5">' + t("ai_m_best") + '</option></select></label></div>' +
    '<div class="row wrap"><button class="btn primary" id="aiKeySave">' + t("save") + '</button><button class="btn" id="aiTest">' + t("ai_test") + '</button><button class="btn" id="aiCheck">' + t("ai_check") + '</button><button class="btn bad" id="aiKeyClear">' + t("ai_key_clear") + '</button></div>' +
    '<details class="howkey" open><summary>' + t("ai_howkey") + '</summary><ol class="how">' + [1, 2, 3, 4, 5].map(function (i) { return "<li>" + t("ai_k" + i) + "</li>"; }).join("") + '</ol></details>' +
    '<details class="howkey"><summary>' + t("ai_adv") + '</summary><label class="f" style="margin-top:8px"><span>' + t("ai_url") + '</span><input type="url" id="aiUrlIn" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(aiUrl()) + '"></label><button class="btn sm" id="aiSave">' + t("save") + '</button></details></div>' +
    '<div class="panel" id="metaPanel"><div class="head"><h2>📡 ' + t("meta_title") + '</h2><span id="metaStat" class="chip">' + t("ai_unknown") + '</span></div>' +
    '<div class="small muted" style="margin-bottom:10px">' + t("meta_desc") + '</div>' +
    '<div class="grid2"><label class="f"><span>' + t("meta_token") + '</span><input type="password" id="metaTok" placeholder="EAA..." autocomplete="off"></label>' +
    '<label class="f"><span>' + t("meta_igid") + '</span><input id="metaIg" inputmode="numeric" placeholder="' + esc(t("meta_igid_ph")) + '"></label></div>' +
    '<div class="row wrap"><button class="btn primary" id="metaSave">' + t("meta_connect") + '</button><button class="btn" id="metaCheck">' + t("ai_check") + '</button><button class="btn bad" id="metaClear">' + t("meta_clear") + '</button></div>' +
    '<details class="howkey" open><summary>' + t("meta_how") + '</summary><ol class="how">' + [1, 2, 3, 4, 5, 6].map(function (i) { return "<li>" + t("meta_h" + i) + "</li>"; }).join("") + '</ol><div class="small muted">' + t("meta_note") + '</div></details>' +
    '<details class="howkey"><summary>' + t("meta_adv") + '</summary><label class="f" style="margin-top:8px"><span>Graph API</span><input id="metaVer" placeholder="v26.0"></label></details></div>' +
    '<div class="panel"><h2>' + t("publish") + '</h2><div class="small muted" style="margin-bottom:10px">' + t("publish_desc") + '</div><div class="row wrap"><button class="btn primary" id="exCfg">⬇ ' + t("export_cfg") + '</button><button class="btn" id="dropCfg">↺ ' + t("drop_local") + '</button><button class="btn bad" id="resetAll">' + t("reset_all") + "</button></div></div>" +
    '<div class="panel"><h2>' + t("about") + '</h2><ul class="bul small"><li>' + t("about_1") + "</li><li>" + t("about_2") + "</li><li>" + t("about_3") + "</li></ul></div></div>";
  $("#pF").onsubmit = function (e) {
    e.preventDefault(); var o = {}; new FormData(e.target).forEach(function (v, k) { o[k] = v; });
    o.platforms = String(o.platforms || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    o.monthlyAdsBudgetRM = Number(o.monthlyAdsBudgetRM) || 0; o.bigBudgetRM = Number(o.bigBudgetRM) || 0;
    var c = cfgGet(); c.profile = o; cset("mk_cfg", c); toast(t("saved")); render();
  };
  $$("[data-role]").forEach(function (sel) {
    sel.onchange = function () {
      var list = staffList().map(function (s) { return Object.assign({}, s); }), id = sel.getAttribute("data-role"), s = list.filter(function (x) { return x.id === id; })[0];
      s.role = sel.value; if (!list.some(function (x) { return x.role === "owner"; })) { toast(t("need_owner"), true); return render(); }
      saveStaff(list); toast(t("saved")); render();
    };
  });
  $$("[data-pw]").forEach(function (b) { b.onclick = function () { pwModal(b.getAttribute("data-pw")); }; });
  $$("[data-photo]").forEach(function (f) { f.onchange = function (e) { uploadPhoto(f.getAttribute("data-photo"), e.target.files[0]); }; });
  $$("[data-rm]").forEach(function (b) {
    b.onclick = function () {
      var id = b.getAttribute("data-rm"); if (id === (me() || {}).id) return toast(t("cant_remove_self"), true); if (!confirm(t("confirm_del"))) return;
      saveStaff(staffList().filter(function (x) { return x.id !== id; })); render();
    };
  });
  $("#stAdd").onclick = staffForm;
  $("#aiSave").onclick = function () { var c = cfgGet(); c.aiUrl = $("#aiUrlIn").value.trim(); cset("mk_cfg", c); toast(t("saved")); render(); };
  bindAiPanel();
  bindMetaPanel();
  $("#exCfg").onclick = function () {
    var cfg = { profile: P(), staff: staffList(), aiUrl: aiUrl() };
    download("config.js", "// config.js - konfigurasi kongsi: profil perniagaan dan senarai staf (kata laluan disimpan sebagai cincangan, bukan teks biasa).\n// Owner boleh ubah melalui Tetapan, kemudian Eksport config.js dan ganti fail ini di GitHub.\nwindow.APP_CONFIG = " + JSON.stringify(cfg, null, 2) + ";\n", "text/javascript");
  };
  $("#dropCfg").onclick = function () { if (!confirm(t("confirm_drop"))) return; localStorage.removeItem("mk_cfg"); if (!me()) logout(); else render(); };
  $("#resetAll").onclick = function () { if (!confirm(t("confirm_reset"))) return; Object.keys(localStorage).filter(function (k) { return /^mk_/.test(k) && k !== "mk_lang"; }).forEach(function (k) { localStorage.removeItem(k); }); location.reload(); };
}
// Status kunci + simpan kunci/model melalui proksi (kunci disimpan dalam Script Properties, tidak pernah dalam laman).
function bindAiPanel() {
  var stat = $("#aiStat"); if (!stat) return;
  var show = function (d) {
    if (!d) return; cset("mk_st_ai", d);
    stat.className = "chip " + (d.hasKey ? "ok" : "warn");
    stat.textContent = d.hasKey ? t("ai_key_on") + " · " + d.keyHint : t("ai_key_off");
    if (d.model) $("#aiModelIn").value = d.model;
  };
  var check = function (quiet) { if (!aiUrl()) { stat.textContent = t("ai_no_url"); return; } aiCall({ aiAction: "status" }, function (j) { if (j) show(j.data); }, quiet); };
  show(cget("mk_st_ai", null));
  if (SESSION_PW) check(true);
  $("#aiCheck").onclick = function () { check(false); };
  $("#aiKeySave").onclick = function () {
    var k = $("#aiKeyIn").value.trim();
    if (k && !/^sk-ant-/.test(k)) return toast(t("ai_key_bad"), true);
    aiCall({ aiAction: "setKey", key: k, model: $("#aiModelIn").value }, function (j) { if (!j) return; $("#aiKeyIn").value = ""; show(j.data); toast(t("ai_key_saved")); });
  };
  $("#aiKeyClear").onclick = function () { if (!confirm(t("ai_key_clear") + "?")) return; aiCall({ aiAction: "setKey", clear: true }, function (j) { if (j) { show(j.data); toast(t("saved")); } }); };
  $("#aiTest").onclick = function () { var b = $("#aiTest"); b.disabled = true; toast(t("ai_testing")); aiCall({ aiAction: "testKey" }, function (j) { b.disabled = false; if (j) toast(t("ai_test_ok") + " (" + j.data.model + ")"); }); };
}
// Sambungan Meta: token disimpan dalam Script Properties melalui proksi; laman hanya nampak status dan nama akaun.
function bindMetaPanel() {
  var stat = $("#metaStat"); if (!stat) return;
  var show = function (d) {
    if (!d) return; cset("mk_st_meta", d);
    var a = d.acct || {};
    stat.className = "chip " + (d.hasToken ? "ok" : "warn");
    stat.textContent = d.hasToken ? t("meta_on") + (a.igUser ? " · @" + a.igUser + " (" + Number(a.followers || 0).toLocaleString() + ")" : "") : t("meta_off");
    if (d.ver) $("#metaVer").placeholder = d.ver;
    if (a.igId) $("#metaIg").placeholder = a.igId;
  };
  var check = function (quiet) { if (!aiUrl()) { stat.textContent = t("ai_no_url"); return; } aiCall({ aiAction: "metaStatus" }, function (j) { if (j) show(j.data); }, quiet); };
  show(cget("mk_st_meta", null));
  if (SESSION_PW) check(true);
  $("#metaCheck").onclick = function () { check(false); };
  $("#metaSave").onclick = function () {
    var tok = $("#metaTok").value.trim(), ig = $("#metaIg").value.trim(), ver = $("#metaVer").value.trim();
    if (!tok && !ver && !ig && !/ok/.test(stat.className)) return toast(t("meta_need_tok"), true);
    var b = $("#metaSave"); b.disabled = true;
    aiCall({ aiAction: "metaSet", token: tok, igId: ig, ver: ver }, function (j) { b.disabled = false; if (!j) return; $("#metaTok").value = ""; show(j.data); toast(t("meta_saved", { u: (j.data.acct || {}).igUser || "" })); });
  };
  $("#metaClear").onclick = function () { if (!confirm(t("meta_clear") + "?")) return; aiCall({ aiAction: "metaSet", clear: true }, function (j) { if (j) { show(j.data); toast(t("saved")); } }); };
}
function roleOfStaff(s) { return /^(owner|manager|viewer)$/.test(s.role) ? s.role : "staff"; }
function pwModal(id) {
  var pw = genPw(), s = staffList().filter(function (x) { return x.id === id; })[0]; if (!s) return;
  openModal('<div class="head"><h2>🔑 ' + t("reset_pw") + " · " + esc(s.name) + '</h2></div><label class="f"><span>' + t("new_password") + '</span><input type="text" id="newPw" value="' + esc(pw) + '"></label><div class="small muted">' + t("pw_hint") + '</div><div class="row" style="margin-top:12px"><button class="btn primary" id="pwSave">' + t("save") + '</button><button class="btn" id="pwCopy">' + t("copy") + '</button><button class="btn" data-close>' + t("cancel") + "</button></div>", function (el) {
    $("#pwCopy", el).onclick = function () { copy($("#newPw", el).value); };
    $("#pwSave", el).onclick = function () {
      var v = $("#newPw", el).value; if (v.length < 8) return toast(t("pw_short"), true);
      phA(id, v).then(function (hh) { var list = staffList().map(function (x) { return Object.assign({}, x); }); list.filter(function (x) { return x.id === id; })[0].ph = hh; saveStaff(list); closeModal(); toast(t("saved")); render(); });
    };
  });
}
function staffForm() {
  openModal('<div class="head"><h2>' + t("add") + " · " + t("staff_mgmt") + '</h2></div><form id="sF"><div class="grid2"><label class="f"><span>' + t("staff_id") + '</span><input name="id" required placeholder="UOC000"></label><label class="f"><span>' + t("f_nama") + '</span><input name="name" required></label><label class="f"><span>' + t("job_title") + '</span><input name="title"></label><label class="f"><span>' + t("f_emel") + '</span><input name="email"></label><label class="f"><span>' + t("role") + '</span><select name="role"><option value="staff">' + t("role_staff") + '</option><option value="viewer">' + t("role_viewer") + '</option><option value="manager">' + t("role_manager") + '</option><option value="owner">' + t("role_owner") + '</option></select></label><label class="f"><span>' + t("new_password") + '</span><input name="pw" value="' + esc(genPw()) + '" required></label></div><div class="small muted">' + t("pw_hint") + '</div><div class="row" style="margin-top:10px"><button class="btn primary" type="submit">' + t("save") + '</button><button class="btn" type="button" data-close>' + t("cancel") + "</button></div></form>", function (el) {
    $("#sF", el).onsubmit = function (e) {
      e.preventDefault(); var d = {}; new FormData(e.target).forEach(function (v, k) { d[k] = String(v).trim(); });
      var list = staffList().map(function (x) { return Object.assign({}, x); });
      if (list.some(function (x) { return x.id.toLowerCase() === d.id.toLowerCase(); })) return toast(t("id_exists"), true);
      if (d.pw.length < 8) return toast(t("pw_short"), true);
      phA(d.id, d.pw).then(function (hh) { list.push({ id: d.id, name: d.name, email: d.email, title: d.title, role: d.role, ph: hh }); saveStaff(list); closeModal(); toast(t("saved")); render(); });
    };
  });
}

// ---------- mula ----------
function boot() {
  document.documentElement.lang = LANG === "en" ? "en" : "ms"; document.title = t("app_title");
  if (localStorage.getItem("mk_menu_closed") && !window.matchMedia("(max-width: 899px)").matches) document.body.classList.add("menu-closed");
  $("#sideLogo").innerHTML = logoHtml("sm");
  fromHash();
  var kinds = ["sekolah", "sponsorship", "agensi"], D = window.SEED_DATA;
  if (!D) { $("#app").hidden = false; $("#main").innerHTML = '<div class="panel warn">' + t("load_fail") + "<br><small>data.js</small></div>"; renderChrome(); return; }
  kinds.forEach(function (k) { SEED[k] = D[k] || []; });
  if (me()) { $("#app").hidden = false; render(); loadPhotos(); } else showLogin();
  if (!$("#busyBar")) document.body.insertAdjacentHTML("afterbegin", '<div id="busyBar" hidden></div>');
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
    // laman dibuka serta-merta dari cache; jika ada versi baharu di GitHub Pages, tawarkan muat semula
    navigator.serviceWorker.addEventListener("message", function (e) {
      if (!e.data || e.data.type !== "mf-update" || $("#updBar")) return;
      document.body.insertAdjacentHTML("beforeend", '<div id="updBar" class="upd-bar" role="status">✨ ' + t("upd_ready") + ' <button class="btn sm primary" id="updGo">' + t("upd_reload") + '</button><button class="btn sm ghost" id="updX" aria-label="' + esc(t("cancel")) + '">✕</button></div>');
      $("#updGo").onclick = function () { location.reload(); };
      $("#updX").onclick = function () { var b = $("#updBar"); if (b) b.remove(); };
    });
  }
}
boot();
