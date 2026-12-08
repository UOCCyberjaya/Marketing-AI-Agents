// lib/store.js - simpanan JSON ringkas dalam folder data/ (tiada pangkalan data)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(here, "..", "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

export function dataPath(name) {
  return path.join(DATA_DIR, name);
}

export function readJSON(name, fallback) {
  try {
    return JSON.parse(fs.readFileSync(dataPath(name), "utf8"));
  } catch {
    return fallback;
  }
}

export function writeJSON(name, value) {
  const file = dataPath(name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
  return value;
}

// Simpan versi terkini + sejarah (maks 30) untuk research/plan/ads
export function pushHistory(name, item, max = 30) {
  const hist = readJSON(name, []);
  hist.unshift(item);
  while (hist.length > max) hist.pop();
  writeJSON(name, hist);
  return hist;
}

export function todayISO(d = new Date()) {
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

export function newId(prefix = "id") {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ---------- Profil perniagaan & tetapan lalai ----------
export const DEFAULT_PROFILE = {
  brand: "",
  business: "",
  products: "",
  audience: "",
  location: "Malaysia",
  platforms: ["TikTok", "Instagram", "Facebook"],
  tone: "mesra, jujur, santai tapi profesional",
  language: "ms", // ms | en | mix
  usp: "",
  monthlyAdsBudgetRM: 1500,
  notes: ""
};

export const DEFAULT_SETTINGS = {
  apiKey: "",
  model: "claude-opus-5-5",
  bigBudgetRM: 500,        // keputusan melebihi nilai ini perlu kelulusan Owner
  autoRun: true,           // penjadual automatik hidup/mati
  schedule: {
    researchDay: 1,        // 0=Ahad ... 1=Isnin
    researchTime: "08:00", // Research: Isnin pagi
    planTime: "08:30",     // Marketing manager: Isnin
    contentTime: "07:00",  // Content: setiap hari
    adsEveryDays: 2,       // Ads: setiap 2 hari
    adsTime: "09:00"
  }
};

export function getProfile() {
  return { ...DEFAULT_PROFILE, ...readJSON("profile.json", {}) };
}
export function getSettings() {
  const s = readJSON("settings.json", {});
  return { ...DEFAULT_SETTINGS, ...s, schedule: { ...DEFAULT_SETTINGS.schedule, ...(s.schedule || {}) } };
}
