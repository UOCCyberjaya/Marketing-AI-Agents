// Bina gas/Index.html. Laman utama kini laman statik GitHub Pages (docs/ v3, banyak fail JS),
// jadi URL /exec hanya mengubah hala ke laman itu. Apps Script kekal sebagai proksi AI + simpanan gambar staf.
const fs = require("fs"), path = require("path");
const SITE = "https://uoccyberjaya.github.io/Marketing-AI-Agents/";
const html = `<!DOCTYPE html>
<html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Marketing Flow · AI Agents</title>
<base target="_top">
</head><body style="font-family:Segoe UI,system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;background:#24104d;color:#fff;text-align:center">
<div><h2>Marketing Flow · AI Agents</h2><p>Sistem telah berpindah ke laman baharu.</p>
<p><a href="${SITE}" target="_top" style="color:#f78fc6;font-weight:700;font-size:18px">${SITE}</a></p></div>
<script>try { window.top.location.href = "${SITE}"; } catch (e) {}</script>
</body></html>
`;
fs.writeFileSync(path.join(__dirname, "..", "gas", "Index.html"), html);
console.log("gas/Index.html written (redirect, " + html.length + " chars)");
