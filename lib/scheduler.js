// lib/scheduler.js - kadens ikut gambar:
//  01 Research: Isnin pagi | 02 Manager: Isnin | 03 Content: setiap hari | 05 Ads: setiap 2 hari
import { readJSON, writeJSON, getSettings, getProfile, todayISO } from "./store.js";
import { startRun, isRunning } from "./runner.js";

function pastTime(hhmm, now) {
  const [h, m] = (hhmm || "00:00").split(":").map(Number);
  return now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m);
}

function daysBetween(a, b) {
  return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
}

export function nextRuns() {
  const s = getSettings();
  const state = readJSON("state.json", {});
  const today = todayISO();
  const dow = new Date().getDay();
  const dayNames = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  const researchDay = dayNames[s.schedule.researchDay];
  const adsDue = !state.ads || daysBetween(state.ads, today) >= s.schedule.adsEveryDays;
  return {
    research: `${researchDay} ${s.schedule.researchTime}`,
    manager: `${researchDay} ${s.schedule.planTime}`,
    content: `Setiap hari ${s.schedule.contentTime}`,
    ads: adsDue ? `Hari ini ${s.schedule.adsTime}` : `Setiap ${s.schedule.adsEveryDays} hari ${s.schedule.adsTime}`,
    lastRun: state,
    autoRun: s.autoRun,
    todayIsResearchDay: dow === s.schedule.researchDay
  };
}

export function tick() {
  const s = getSettings();
  if (!s.autoRun) return;
  if (!getProfile().brand) return; // jangan auto-jalan selagi profil perniagaan belum diisi
  const now = new Date();
  const today = todayISO(now);
  const state = readJSON("state.json", {});
  const fire = (agent, opts = {}) => {
    if (isRunning(agent)) return;
    state[agent] = today;
    writeJSON("state.json", state);
    startRun(agent, opts, "auto");
  };
  // 01 Research + 02 Manager (dirantai) pada hari research
  if (now.getDay() === s.schedule.researchDay) {
    if (state.research !== today && pastTime(s.schedule.researchTime, now)) {
      state.manager = today; // manager dijalankan selepas research siap
      fire("research", { then: "manager" });
    } else if (state.manager !== today && pastTime(s.schedule.planTime, now) && state.research === today && !isRunning("research")) {
      fire("manager");
    }
  }
  // 03 Content setiap hari
  if (state.content !== today && pastTime(s.schedule.contentTime, now)) fire("content", { date: today });
  // 05 Ads setiap N hari
  const adsDue = !state.ads || daysBetween(state.ads, today) >= s.schedule.adsEveryDays;
  if (adsDue && pastTime(s.schedule.adsTime, now)) fire("ads");
}

export function startScheduler() {
  setInterval(tick, 30 * 1000);
  setTimeout(tick, 3000);
}

// Catat larian manual supaya penjadual tak ulang pada hari yang sama
export function markRan(agent) {
  const state = readJSON("state.json", {});
  state[agent] = todayISO();
  writeJSON("state.json", state);
}
