// Data layer shared by the popup and the background worker.
import { locale } from "./i18n.js";
const BASE = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba";

export const TEAMS = {
  ATL: "Hawks", BOS: "Celtics", BKN: "Nets", CHA: "Hornets", CHI: "Bulls", CLE: "Cavaliers",
  DAL: "Mavericks", DEN: "Nuggets", DET: "Pistons", GS: "Warriors", HOU: "Rockets", IND: "Pacers",
  LAC: "Clippers", LAL: "Lakers", MEM: "Grizzlies", MIA: "Heat", MIL: "Bucks", MIN: "Timberwolves",
  NO: "Pelicans", NY: "Knicks", OKC: "Thunder", ORL: "Magic", PHI: "76ers", PHX: "Suns",
  POR: "Trail Blazers", SAC: "Kings", SA: "Spurs", TOR: "Raptors", UTAH: "Jazz", WSH: "Wizards",
};

export const DEFAULT_SETTINGS = {
  lang: "",              // "ko" | "en"; "" = follow the browser language
  favorite: "",          // team abbreviation, "" = none
  notifyStart: true,
  notifyClutch: true,    // 4th quarter / OT, ≤ 2:00 left, within 5
  notifyFinal: true,
  notifyAll: false,      // alerts for every game, not just the favorite
};

async function getJSON(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchScoreboard(date) {
  const data = await getJSON(`${BASE}/scoreboard${date ? `?dates=${date}` : ""}`);
  return {
    day: data.day?.date || (date ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}` : ""),
    games: (data.events || []).map(parseGame),
  };
}

export async function fetchSummary(eventId) {
  return getJSON(`${BASE}/summary?event=${eventId}`);
}

// Team: season schedule (also carries team name, record and standing) + roster.
// The plain /teams/{id} endpoint sends no CORS header, so everything is derived from these two.
export async function fetchTeam(id) {
  const [schedule, roster] = await Promise.all([
    getJSON(`${BASE}/teams/${id}/schedule`),
    getJSON(`${BASE}/teams/${id}/roster`).catch(() => ({})),
  ]);
  return { team: schedule.team || {}, events: schedule.events || [], athletes: roster.athletes || [] };
}

// Team roster only (for the pre-game sheet).
export async function fetchRoster(id) {
  const d = await getJSON(`${BASE}/teams/${id}/roster`);
  return d.athletes || [];
}

// One player's season averages (ESPN "core" API: ~28 KB a player, sent with CORS).
// type: 2 regular season, 3 playoffs.
const CORE = "https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba";
export async function fetchSeasonAverages(athleteId, year, type = 2) {
  const d = await getJSON(`${CORE}/seasons/${year}/types/${type}/athletes/${athleteId}/statistics`);
  const all = Object.fromEntries((d.splits?.categories || []).flatMap((c) => (c.stats || []).map((x) => [x.name, x])));
  const v = (k) => all[k]?.displayValue ?? "";
  return {
    GP: v("gamesPlayed"), MIN: v("avgMinutes"), PTS: v("avgPoints"), REB: v("avgRebounds"), AST: v("avgAssists"),
    "FG%": v("fieldGoalPct"), "3P%": v("threePointFieldGoalPct"),
  };
}

// Conference standings (East, West).
export async function fetchStandings() {
  const d = await getJSON("https://site.api.espn.com/apis/v2/sports/basketball/nba/standings");
  return {
    season: d.seasons?.find((x) => x.year === d.season?.year)?.displayName || d.season?.displayName || "",
    groups: (d.children || []).map((c) => ({
      name: c.name,
      abbr: c.abbreviation,
      teams: (c.standings?.entries || []).map((e) => {
        const st = Object.fromEntries((e.stats || []).map((x) => [x.name, x.displayValue]));
        return {
          id: e.team?.id, abbr: e.team?.abbreviation, name: e.team?.shortDisplayName,
          seed: Number(st.playoffSeed) || 99, w: st.wins, l: st.losses, pct: st.winPercent, gb: st.gamesBehind,
          home: st.Home, road: st.Road, l10: st["Last Ten Games"], streak: st.streak,
        };
      }).sort((a, b) => a.seed - b.seed),
    })),
  };
}

// Player profile + season averages + last 5 games + season totals (ESPN "common v3" API).
const ATHLETE = "https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes";
export async function fetchAthlete(id) {
  const [profile, overview, stats] = await Promise.all([
    getJSON(`${ATHLETE}/${id}`),
    getJSON(`${ATHLETE}/${id}/overview`).catch(() => ({})),
    getJSON(`${ATHLETE}/${id}/stats`).catch(() => ({})),   // season totals, for TS%
  ]);
  return { athlete: profile.athlete || {}, overview, stats };
}

function parseTeam(t) {
  const rec = (t.records || []).find((r) => r.type === "total" || r.name === "overall");
  const pts = (t.leaders || []).find((l) => l.name === "points")?.leaders?.[0];
  return {
    id: t.team.id,
    abbr: t.team.abbreviation,
    name: t.team.shortDisplayName || t.team.name || t.team.abbreviation,
    full: t.team.displayName,
    score: Number(t.score || 0),
    record: rec?.summary || "",
    lines: (t.linescores || []).map((l) => l.displayValue ?? String(l.value ?? "")),
    leader: pts ? { name: pts.athlete?.shortName || "", value: pts.displayValue } : null,
  };
}

export function parseGame(ev) {
  const comp = ev.competitions[0];
  const st = ev.status;
  const side = (s) => comp.competitors.find((c) => c.homeAway === s);
  const casts = [...new Set((comp.broadcasts || []).flatMap((b) => b.names || []))];
  return {
    id: ev.id,
    date: ev.date,
    state: st.type.state, // pre | in | post
    detail: st.type.shortDetail || st.type.detail || "",
    period: st.period || 0,
    clock: Number(st.clock || 0),
    displayClock: st.displayClock || "",
    // a live game whose latest play is a timeout (scoreboard "situation"; the game sheet also checks the PbP)
    timeout: st.type.state === "in" && isTimeout(comp.situation?.lastPlay),
    broadcast: casts.join(", "),
    venue: comp.venue?.fullName || "",
    away: parseTeam(side("away")),
    home: parseTeam(side("home")),
  };
}

export const isTimeout = (play) => /timeout/i.test(play?.type?.text || "");

export function periodLabel(n) {
  return n <= 4 ? String(n) : n === 5 ? "OT" : `${n - 4}OT`;
}

// "5:32" → "05:32", "45.2" (last minute) → "00:45"
export function clockMMSS(display, seconds) {
  let s = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  const m = /^(\d+):(\d+)/.exec(display || "");
  if (m) s = Number(m[1]) * 60 + Number(m[2]);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
export function liveLabel(g) {
  const p = periodLabel(g.period || 1);
  return `${/OT/.test(p) ? p : `${p}Q`} ${clockMMSS(g.displayClock, g.clock)}`;
}

export function localTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
}

export function hasTeam(game, abbr) {
  return !!abbr && (game.away.abbr === abbr || game.home.abbr === abbr);
}

export async function getSettings() {
  const s = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...s };
}
