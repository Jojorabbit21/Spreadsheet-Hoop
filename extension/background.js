// Background worker: keeps the toolbar badge current and sends alerts.
import { fetchScoreboard, getSettings, hasTeam, localTime, liveLabel } from "./api.js";
import { t as L, setLang } from "./i18n.js";

const ALARM = "poll";
const IDLE_MS = 5 * 60e3; // when nothing is live or about to start, poll every 5 min instead of 30 s

function setup() {
  chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
  poll(true);
}
chrome.runtime.onInstalled.addListener(setup);
chrome.runtime.onStartup.addListener(setup);
chrome.alarms.onAlarm.addListener((a) => a.name === ALARM && poll());
chrome.storage.onChanged.addListener((_c, area) => area === "sync" && poll(true));
chrome.notifications.onClicked.addListener((id) => {
  chrome.notifications.clear(id);
  try { chrome.action.openPopup?.()?.catch(() => {}); } catch { /* needs a focused window */ }
});

async function poll(force = false) {
  const { nextPollAt = 0 } = await chrome.storage.session.get("nextPollAt");
  if (!force && Date.now() < nextPollAt) return;
  try {
    const [sb, settings] = await Promise.all([fetchScoreboard(), getSettings()]);
    setLang(settings.lang);
    await chrome.storage.session.set({ scoreboard: { ...sb, at: Date.now() } });
    await updateBadge(sb.games, settings);
    await notify(sb.games, settings);
    const busy = sb.games.some((g) => g.state === "in" ||
      (g.state === "pre" && new Date(g.date) - Date.now() < 15 * 60e3));
    await chrome.storage.session.set({ nextPollAt: busy ? 0 : Date.now() + IDLE_MS });
  } catch (e) {
    await chrome.action.setTitle({ title: `${L("app")} — offline (${e.message})` });
  }
}

function line(g) {
  return `${g.away.abbr} ${g.away.score} - ${g.home.score} ${g.home.abbr}`;
}

async function updateBadge(games, s) {
  let text = "", color = "#6e7681", title = L("app");
  const fav = s.favorite && games.find((g) => hasTeam(g, s.favorite));
  if (fav) {
    const me = fav.away.abbr === s.favorite ? fav.away : fav.home;
    const opp = me === fav.away ? fav.home : fav.away;
    const diff = me.score - opp.score;
    if (fav.state === "in") {
      text = diff > 0 ? `+${diff}` : diff < 0 ? String(diff) : "TIE";
      color = diff > 0 ? "#238636" : diff < 0 ? "#da3633" : "#6e7681";
      title = `${line(fav)} · ${liveLabel(fav)}`;
    } else if (fav.state === "post") {
      text = diff > 0 ? "W" : "L";
      color = diff > 0 ? "#238636" : "#da3633";
      title = `${line(fav)} · ${L("final")}`;
    } else {
      title = `${fav.away.abbr} @ ${fav.home.abbr} · ${localTime(fav.date)}`;
    }
  } else {
    const live = games.filter((g) => g.state === "in");
    if (live.length) {
      text = String(live.length);
      color = "#da3633";
      title = live.map((g) => `${line(g)} · ${liveLabel(g)}`).join("\n");
    }
  }
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
  await chrome.action.setBadgeTextColor?.({ color: "#ffffff" });
  await chrome.action.setTitle({ title });
}

async function notify(games, s) {
  const { seen = {} } = await chrome.storage.session.get("seen");
  const next = {};
  for (const g of games) {
    const prev = seen[g.id];
    const margin = Math.abs(g.away.score - g.home.score);
    const clutch = g.state === "in" && g.period >= 4 && g.clock > 0 && g.clock <= 120 && margin <= 5;
    next[g.id] = { state: g.state, clutchPeriod: clutch ? g.period : prev?.clutchPeriod ?? 0 };
    // first sighting: remember, don't alert about things that already happened
    if (!prev) continue;
    if (!s.notifyAll && !hasTeam(g, s.favorite)) continue;

    if (s.notifyStart && prev.state === "pre" && g.state === "in") {
      send(`${g.id}-start`, L("nTipoff", `${g.away.abbr} @ ${g.home.abbr}`), g.broadcast || g.venue);
    }
    if (s.notifyClutch && clutch && prev.clutchPeriod !== g.period) {
      send(`${g.id}-clutch-${g.period}`, L("nClutchTitle", line(g)), liveLabel(g));
    }
    if (s.notifyFinal && prev.state !== "post" && g.state === "post") {
      const w = g.away.score > g.home.score ? g.away : g.home;
      send(`${g.id}-final`, L("nFinalTitle", line(g)), `${L("nWin", w.name)}${g.detail !== "Final" ? ` (${g.detail})` : ""}`);
    }
  }
  await chrome.storage.session.set({ seen: next });
}

function send(id, title, message) {
  chrome.notifications.create(id, {
    type: "basic", iconUrl: "icons/icon128.png", title, message: message || "", priority: 0,
  });
}
