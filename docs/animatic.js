// animatic.js - jana video storyboard 9:16 daripada skrip video ejen Content (video_scripts), terus dalam pelayar.
// Canvas 720x1280 dirakam dengan MediaRecorder (MP4 jika disokong, jika tidak WebM). Tiada muzik dalam kedua-dua versi.
// opts.subtitles = true: versi siaran (teks atas skrin + sari kata dialog).
// opts.subtitles = false: fail asal (master) tanpa sari kata dan tanpa muzik, untuk digunakan semula di Reels/Facebook.
"use strict";
(function () {
  var W = 720, H = 1280, FPS = 30;
  function parseTime(s) { var m = String(s || "").match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/); return m ? [Number(m[1]), Number(m[2])] : null; }
  function timeline(script) {
    var sc = (script.scenes || []).filter(Boolean), total = Number(script.length_s) || 0, out = [], t = 0;
    var parsed = sc.map(function (s) { return parseTime(s.time); });
    var ok = parsed.length && parsed.every(Boolean);
    if (ok) { sc.forEach(function (s, i) { out.push({ s: s, a: parsed[i][0], b: parsed[i][1] }); }); total = Math.max(total, parsed[parsed.length - 1][1]); }
    else { total = total || sc.length * 4; var d = total / Math.max(1, sc.length); sc.forEach(function (s) { out.push({ s: s, a: t, b: t + d }); t += d; }); }
    return { scenes: out, total: Math.min(Math.max(total, 3), 90) };
  }
  function wrap(g, text, maxW) {
    var words = String(text || "").split(/\s+/), lines = [], line = "";
    words.forEach(function (w) { var test = line ? line + " " + w : w; if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; });
    if (line) lines.push(line); return lines;
  }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  var HUES = [[67, 37, 127], [116, 72, 194], [176, 32, 122], [91, 110, 225], [229, 64, 155], [36, 16, 77]];
  function drawFrame(g, tl, script, sec, opts) {
    var cur = tl.scenes.filter(function (x) { return sec >= x.a && sec < x.b; })[0] || tl.scenes[tl.scenes.length - 1];
    var idx = tl.scenes.indexOf(cur), s = cur.s, local = (sec - cur.a) / Math.max(0.1, cur.b - cur.a);
    // latar: gradien UoC berubah ikut babak, gerak perlahan
    var c1 = HUES[idx % HUES.length], c2 = HUES[(idx + 2) % HUES.length];
    var gr = g.createLinearGradient(0, 0, W * (0.6 + 0.4 * local), H);
    gr.addColorStop(0, "rgb(" + c1.join(",") + ")"); gr.addColorStop(1, "rgb(" + c2.join(",") + ")");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.12; g.fillStyle = "#fff"; g.beginPath(); g.arc(W * 0.8 - local * 60, H * 0.18, 220, 0, 7); g.fill(); g.beginPath(); g.arc(W * 0.15 + local * 40, H * 0.82, 260, 0, 7); g.fill(); g.globalAlpha = 1;
    // label atas: babak, shot, masa
    g.font = "600 24px Segoe UI, Arial"; g.textAlign = "left"; g.textBaseline = "middle";
    var lab = "BABAK " + (idx + 1) + "/" + tl.scenes.length + "  ·  " + (s.shot_id || "-") + "  ·  " + (s.time || "");
    var lw = g.measureText(lab).width + 36; g.fillStyle = "rgba(0,0,0,.35)"; rrect(g, 32, 40, lw, 48, 24); g.fill(); g.fillStyle = "#fff"; g.fillText(lab, 50, 64);
    // label kedua di baris sendiri supaya tidak bertindih dengan label babak
    g.textAlign = "left"; g.font = "700 22px Segoe UI, Arial"; g.fillStyle = "rgba(255,255,255,.92)";
    g.fillText(opts.subtitles ? "CONTOH STORYBOARD" : "FAIL ASAL · TANPA SARI KATA · TANPA MUZIK", 50, 116);
    // kotak rakaman (tempat klip sebenar)
    var bx = 60, by = 300, bw = W - 120, bh = 620, zoom = 1 + 0.03 * local;
    g.save(); g.translate(W / 2, by + bh / 2); g.scale(zoom, zoom); g.translate(-W / 2, -(by + bh / 2));
    g.fillStyle = "rgba(255,255,255,.12)"; rrect(g, bx, by, bw, bh, 36); g.fill();
    g.setLineDash([18, 14]); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.75)"; rrect(g, bx, by, bw, bh, 36); g.stroke(); g.setLineDash([]);
    g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "64px Segoe UI Emoji, Apple Color Emoji, sans-serif"; g.fillText("🎥", W / 2, by + 110);
    g.font = "800 26px Segoe UI, Arial"; g.fillStyle = "rgba(255,255,255,.85)"; g.fillText("RAKAMAN " + (s.shot_id || ""), W / 2, by + 180);
    g.font = "500 34px Segoe UI, Arial"; g.fillStyle = "#fff";
    var vl = wrap(g, s.visual, bw - 90).slice(0, 7); vl.forEach(function (l, i) { g.fillText(l, W / 2, by + 260 + i * 46); });
    g.restore();
    if (opts.subtitles) {
      // teks atas skrin (pop masuk)
      if (s.on_screen_text) {
        var pop = Math.min(1, local * 6), sc = 0.85 + 0.15 * pop;
        g.save(); g.translate(W / 2, 200); g.scale(sc, sc); g.globalAlpha = pop;
        g.font = "900 54px Segoe UI, Arial"; var ol = wrap(g, s.on_screen_text, W - 120).slice(0, 2);
        ol.forEach(function (l, i) { var y = (i - (ol.length - 1) / 2) * 64, w = g.measureText(l).width + 40; g.fillStyle = "#fff"; rrect(g, -w / 2, y - 34, w, 68, 16); g.fill(); g.fillStyle = "#2a1350"; g.textAlign = "center"; g.fillText(l, 0, y + 2); });
        g.restore(); g.globalAlpha = 1;
      }
      // sari kata dialog (perkataan muncul berperingkat)
      if (s.voiceover) {
        var words = String(s.voiceover).split(/\s+/), n = Math.max(1, Math.ceil(words.length * Math.min(1, local * 1.4)));
        g.font = "700 36px Segoe UI, Arial"; var sl = wrap(g, words.slice(0, n).join(" "), W - 140).slice(-3);
        sl.forEach(function (l, i) { var y = 1040 + i * 52, w = g.measureText(l).width + 30; g.fillStyle = "rgba(0,0,0,.65)"; rrect(g, W / 2 - w / 2, y - 26, w, 50, 10); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(l, W / 2, y); });
      }
    }
    // tajuk + bar kemajuan
    g.textAlign = "left"; g.font = "700 26px Segoe UI, Arial"; g.fillStyle = "rgba(255,255,255,.95)"; g.fillText(script.title || "", 40, H - 86);
    g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(40, H - 52, W - 80, 8); g.fillStyle = "#fff"; g.fillRect(40, H - 52, (W - 80) * Math.min(1, sec / tl.total), 8);
  }
  function pickMime() {
    var list = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
    for (var i = 0; i < list.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported(list[i])) return list[i];
    return "";
  }
  // fixMp4: isi tempoh dalam mvhd/tkhd/mdhd dan tambah kotak mehd (fragmented MP4) supaya pemain tahu panjang video
  function fixMp4(u8, seconds) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    function typ(o) { return String.fromCharCode(u8[o + 4], u8[o + 5], u8[o + 6], u8[o + 7]); }
    function kids(o, e, cb) { while (o + 8 <= e) { var s = dv.getUint32(o); if (s < 8 || o + s > e) break; cb(o, s, typ(o)); o += s; } }
    function setDur(o, off32, off64, ts) { var d = Math.round(seconds * ts); if (u8[o + 8] === 1) { dv.setUint32(o + off64, Math.floor(d / 4294967296)); dv.setUint32(o + off64 + 4, d >>> 0); } else dv.setUint32(o + off32, d >>> 0); }
    var moov = -1, moovS = 0, mvTs = 1000, mvex = -1, mvexS = 0, hasMehd = false;
    kids(0, u8.length, function (o, s, t) { if (t === "moov" && moov < 0) { moov = o; moovS = s; } });
    if (moov < 0) return u8;
    kids(moov + 8, moov + moovS, function (o, s, t) {
      if (t === "mvhd") { mvTs = dv.getUint32(o + (u8[o + 8] ? 28 : 20)); setDur(o, 24, 32, mvTs); }
      else if (t === "trak") kids(o + 8, o + s, function (o2, s2, t2) {
        if (t2 === "tkhd") setDur(o2, 28, 36, mvTs);
        else if (t2 === "mdia") kids(o2 + 8, o2 + s2, function (o3, s3, t3) { if (t3 === "mdhd") setDur(o3, 24, 32, dv.getUint32(o3 + (u8[o3 + 8] ? 28 : 20))); });
      });
      else if (t === "mvex") { mvex = o; mvexS = s; kids(o + 8, o + s, function (o2, s2, t2) { if (t2 === "mehd") { hasMehd = true; setDur(o2, 12, 12, mvTs); } }); }
    });
    if (mvex < 0 || hasMehd) return u8;
    var out = new Uint8Array(u8.length + 20), od = new DataView(out.buffer), at = mvex + 8, d = Math.round(seconds * mvTs);
    out.set(u8.subarray(0, at), 0); out.set(u8.subarray(at), at + 20);
    od.setUint32(at, 20); out.set([109, 101, 104, 100], at + 4); od.setUint32(at + 8, 0x01000000); od.setUint32(at + 12, Math.floor(d / 4294967296)); od.setUint32(at + 16, d >>> 0);
    od.setUint32(moov, moovS + 20); od.setUint32(mvex, mvexS + 20); // fragmen guna default-base-is-moof, jadi offset data tak berubah
    return out;
  }

  // makeAnimatic(script, {subtitles, onProgress(0..1)}) -> Promise<{blob, ext, seconds}>
  window.makeAnimatic = function (script, opts) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return reject(new Error("Pelayar ini tidak menyokong rakaman video. Guna Chrome atau Edge terkini."));
      var tl = timeline(script); if (!tl.scenes.length) return reject(new Error("Skrip video tiada babak"));
      var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var g = cv.getContext("2d");
      var mime = pickMime(), stream = cv.captureStream(FPS), rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4000000 } : undefined), chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function () {
        var type = (mime || "video/webm").split(";")[0], blob = new Blob(chunks, { type: type }), ext = type === "video/mp4" ? "mp4" : "webm";
        var done = function (b) { resolve({ blob: b, ext: ext, seconds: tl.total }); };
        if (ext !== "mp4" || !blob.arrayBuffer) return done(blob);
        // MP4 dari MediaRecorder tiada tempoh sebenar (pemain tunjuk ~0:03 dan tak boleh seek): tulis tempoh penuh
        blob.arrayBuffer().then(function (ab) { try { done(new Blob([fixMp4(new Uint8Array(ab), tl.total)], { type: type })); } catch (e) { done(blob); } }, function () { done(blob); });
      };
      drawFrame(g, tl, script, 0, opts); rec.start(250);
      var t0 = performance.now();
      (function loop() {
        var sec = (performance.now() - t0) / 1000;
        if (sec >= tl.total) { drawFrame(g, tl, script, tl.total - 0.01, opts); setTimeout(function () { rec.stop(); }, 200); if (opts.onProgress) opts.onProgress(1); return; }
        drawFrame(g, tl, script, sec, opts); if (opts.onProgress) opts.onProgress(sec / tl.total);
        setTimeout(loop, 1000 / FPS);
      })();
    });
  };
})();
