import {
  TEAMS, DEFAULT_SETTINGS, fetchScoreboard, fetchSummary, fetchAthlete, fetchTeam, fetchStandings, getSettings,
  fetchRoster, fetchSeasonAverages,
  periodLabel, localTime, hasTeam, liveLabel, isTimeout,
} from "./api.js";
import { t as L, setLang, getLang, LANGS, locale } from "./i18n.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const MAX_SHEETS = 10;
const state = {
  view: "scores",          // scores | standings | settings, or an open sheet's key ("game:ID", "team:ID", "player:ID")
  date: null,              // YYYYMMDD or null for today
  day: "",
  games: [],
  gameId: null,            // last opened game (highlighted in Games)
  standings: null,         // from fetchStandings
  // Sheets opened from links, oldest first. Each: { key, kind, id, label, data, game? }.
  // data = summary (game), fetchTeam result (team), fetchAthlete result (player).
  sheets: [],
  // the active sheet's data, set by render() for the sheet builders below
  summary: null,
  team: null,
  teamName: "",
  player: null,
  playerName: "",
  scoringOnly: false,
  hideSubs: false,         // PbP: hide substitution rows
  period: 0,               // PbP quarter filter, 0 = all
  playsAsc: false,         // PbP order: false = latest first
  rosterSort: { key: "jersey", asc: true },   // team sheet roster order
  preSort: { key: "PTS", asc: false },        // pre-game rosters order
  settings: { ...DEFAULT_SETTINGS },
  updated: null,
  error: "",
};
let timer = null;
const active = () => state.sheets.find((s) => s.key === state.view);
const game = () => { const sh = active(); return sh?.kind === "game" ? sh.game : undefined; };
const matchup = (g) => `${g.away.abbr}@${g.home.abbr}`;

// ───────────── sheet builder ─────────────
const letter = (i) => (i < 26 ? "" : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26));

/**
 * cols: column widths in px (null = take the rest)
 * rows: [{ cls, attrs, cells: [value | { v, html, cls, span }] }]
 */
function sheet({ cols, rows, fit = true, minRows = 24, head: showHead = true, start = 1 }) {
  const all = rows.slice();
  while (all.length < minRows) all.push({ cls: "filler", cells: cols.map(() => "") });
  const width = fit ? "" : ` style="width:${24 + cols.reduce((a, w) => a + (w || 60), 0)}px"`;
  const colgroup = `<colgroup><col style="width:24px">${cols.map((w) => `<col${w ? ` style="width:${w}px"` : ""}>`).join("")}</colgroup>`;
  const head = showHead ? `<thead><tr><th class="rn"></th>${cols.map((_, i) => `<th>${letter(i)}</th>`).join("")}</tr></thead>` : "";
  const body = all.map((r, i) => `<tr class="${r.cls || ""}" ${r.attrs || ""}><td class="rn">${i + start}</td>${
    r.cells.map((c, j) => {
      const cell = c !== null && typeof c === "object" ? c : { v: c };
      const cls = [cell.cls || "", j === 0 ? "first" : ""].join(" ").trim();
      return `<td${cls ? ` class="${cls}"` : ""}${cell.span ? ` colspan="${cell.span}"` : ""}>${cell.html ?? esc(cell.v ?? "")}</td>`;
    }).join("")}</tr>`).join("");
  return `<table class="sheet ${fit ? "fit" : ""}"${width}>${colgroup}${head}<tbody>${body}</tbody></table>`;
}

const teamLink = (id, label, name = label) => id
  ? { html: `<span class="tlink" data-team="${esc(id)}" data-name="${esc(name)}">${esc(label)}</span>` }
  : { v: label };

function statusCell(g) {
  if (g.state === "in") return { html: `● ${esc(liveLabel(g))}${g.timeout ? ` <span class="tmo">${esc(L("timeout"))}</span>` : ""}`, cls: "live" };
  if (g.state === "post") {
    const ot = g.detail && g.detail !== "Final" ? ` (${esc(g.detail.replace(/^Final\/?/, "") || g.detail)})` : "";
    return { html: `${L("final")}${ot}`, cls: "final" };
  }
  return { v: localTime(g.date), cls: "sched" };
}

// ───────────── sheets ─────────────
function scoresSheet() {
  const fav = state.settings.favorite;
  const order = { in: 0, pre: 1, post: 2 };
  const games = [...state.games].sort((a, b) =>
    (hasTeam(b, fav) - hasTeam(a, fav)) || (order[a.state] - order[b.state]) || a.date.localeCompare(b.date));
  const cols = [130, 36, null];
  const span = cols.length;
  const rows = [{
    cls: "hdr",
    cells: [L("team"), { v: L("score"), cls: "n" }, L("status")],
  }];
  if (!games.length) rows.push({ cells: [{ v: L("noGames"), span, cls: "empty" }] });
  games.forEach((g, gi) => {
    const attrs = `data-id="${esc(g.id)}"`;
    const alt = gi % 2 ? "alt" : "";
    const favCls = hasTeam(g, fav) ? "fav" : "";
    const sel = g.id === state.gameId ? "sel" : "";
    const teamRow = (t, opp, second) => {
      const lose = g.state === "post" && t.score < opp.score;
      const win = g.state === "post" && t.score > opp.score;
      return {
        cls: `game ${second ? "" : "first"} ${alt} ${favCls} ${sel}`, attrs,
        cells: [
          {
            html: `${teamLink(t.id, (t.abbr === fav ? "★" : "") + t.abbr, t.abbr).html}${win ? `<span class="wmark">◀</span>` : ""}`
              + (t.record ? `<span class="rec">${esc(t.record)}</span>` : ""),
            cls: `b ${lose ? "lose" : ""}`,
          },
          { v: g.state === "pre" ? "" : t.score, cls: `n ${win ? "win" : lose ? "lose" : "b"}` },
          second ? "" : statusCell(g),
        ],
      };
    };
    rows.push(teamRow(g.away, g.home, false), teamRow(g.home, g.away, true));
  });
  return sheet({ cols, rows });
}

function titleRows(g, span) {
  const lines = g.away.lines.map((a, i) => {
    const p = periodLabel(i + 1);
    return `${/OT/.test(p) ? p : `${p}Q`} ${a}-${g.home.lines[i] ?? ""}`;
  }).join(" · ");
  const st = statusCell(g);
  const score = g.state === "pre" ? `${g.away.abbr} @ ${g.home.abbr}` : `${g.away.abbr} ${g.away.score} – ${g.home.score} ${g.home.abbr}`;
  return [
    { cls: "title", cells: [{ html: `${esc(score)} &nbsp;<span class="${st.cls}" style="font-size:11px">${st.html ?? esc(st.v)}</span>`, span }] },
    { cls: "note", cells: [{ v: g.state === "pre" ? `${g.venue} · ${g.broadcast}` : lines, span }] },
  ];
}

// "89-97" with the side that just scored in bold
function scoreHtml(p, g) {
  const away = esc(p.awayScore), home = esc(p.homeScore);
  if (!p.scoringPlay) return `${away}-${home}`;
  return p.team?.id === g.away.id ? `<b>${away}</b>-${home}` : p.team?.id === g.home.id ? `${away}-<b>${home}</b>` : `${away}-${home}`;
}

const isSub = (p) => /substitution/i.test(p.type?.text || "");

// Play-by-play section, drawn under the box score in the game sheet.
function playsPart(g, width = 342) {
  const cols = [30, 38, 40, 54, width - 162];
  const rows = [
    { cls: "blank", cells: [{ v: "", span: 5 }] },
    { cls: "team", cells: [{ v: "Play-by-Play", span: 5 }] },
  ];
  rows.push({
    cls: "hdr",
    cells: [
      { html: `<span class="sort" id="qsort" title="${L("sortToggle")}">Q ${state.playsAsc ? "▲" : "▼"}</span>`, cls: "c" },
      L("time"), L("team"), { v: L("score"), cls: "c" }, L("play"),
    ],
  });
  if (!state.summary) {
    rows.push({ cells: [{ v: L("loading"), span: 5, cls: "empty" }] });
    return ({ cols, rows });
  }
  const abbr = { [g.away.id]: g.away.abbr, [g.home.id]: g.home.abbr };
  // athlete id → names, from the box score, to link names inside the play text
  const people = {};
  for (const t of state.summary.boxscore?.players || []) {
    for (const a of t.statistics?.[0]?.athletes || []) if (a.athlete?.id) people[a.athlete.id] = a.athlete;
  }
  let plays = (state.summary.plays || []).slice();
  if (!state.playsAsc) plays.reverse();
  if (state.scoringOnly) plays = plays.filter((p) => p.scoringPlay);
  if (state.hideSubs) plays = plays.filter((p) => !isSub(p));
  if (state.period) plays = plays.filter((p) => p.period?.number === state.period);
  if (!plays.length) rows.push({ cells: [{ v: L("noPlays"), span: 5, cls: "empty" }] });
  const link = (a) => `<span class="plink" data-athlete="${esc(a.id)}" data-name="${esc(a.shortName || a.displayName)}">${esc(a.shortName || a.displayName)}</span>`;
  for (const p of plays) {
    let text = esc(p.text);
    // "X enters the game for Y" → "IN X · OUT Y"; participants are [in, out]
    const [pin, pout] = (p.participants || []).map((x) => people[x.athlete?.id]);
    const sub = isSub(p) && pin?.displayName && pout?.displayName;
    if (sub) text = `IN ${link(pin)} · OUT ${link(pout)}`;
    else for (const part of p.participants || []) {
      const a = people[part.athlete?.id];
      if (!a?.displayName) continue;
      const name = esc(a.displayName);
      text = text.replace(name, `<span class="plink" data-athlete="${esc(a.id)}" data-name="${esc(a.shortName || a.displayName)}">${name}</span>`);
    }
    rows.push({
      cls: p.scoringPlay ? "score" : isSub(p) ? "sub" : "",
      cells: [
        { v: periodLabel(p.period?.number || 0), cls: "c" },
        { v: p.clock?.displayValue || "", cls: `n ${/:/.test(p.clock?.displayValue || ":") ? "" : "secs"}` },
        abbr[p.team?.id] || "",
        { html: scoreHtml(p, g), cls: "c" },
        { html: text, cls: "wrap" },
      ],
    });
  }
  return ({ cols, rows });
}

// Quarter-by-quarter score as a small table: header row + one row per team.
function lineTable(g, span) {
  const n = Math.max(4, g.away.lines.length, g.home.lines.length);
  const pad = (k) => Array.from({ length: Math.max(0, span - k) }, () => "");
  const row = (t, opp, cls) => {
    const lose = g.state === "post" && t.score < opp.score;
    const win = g.state === "post" && t.score > opp.score;
    return {
      cls,
      cells: [
        { html: teamLink(t.id, t.abbr).html + (win ? `<span class="wmark">◀</span>` : ""), cls: `b ${lose ? "lose" : ""}` },
        ...Array.from({ length: n }, (_, i) => ({ v: t.lines[i] ?? "", cls: "n" })),
        { v: t.score, cls: `n ${lose ? "lose" : "b"}` },
        ...pad(n + 2),
      ],
    };
  };
  return [
    { cls: "hdr", cells: [L("team"), ...Array.from({ length: n }, (_, i) => ({ v: periodLabel(i + 1), cls: "n" })), { v: L("total"), cls: "n" }, ...pad(n + 2)] },
    row(g.away, g.home, ""),
    row(g.home, g.away, ""),
  ];
}

const BOX = [["MIN", 30], ["PTS", 30], ["REB", 30], ["AST", 30], ["FG", 46], ["3PT", 42], ["FT", 42],
  ["STL", 30], ["BLK", 30], ["TO", 28], ["PF", 28], ["TS%", 38], ["+/-", 34]];
// True shooting: PTS / (2 × (FGA + 0.44 × FTA)), from "made-attempted" strings
const attempts = (ma) => Number(/^[\d.]+-([\d.]+)$/.exec(ma || "")?.[1] || 0);
function tsPct(pts, fg, ft) {
  const d = 2 * (attempts(fg) + 0.44 * attempts(ft));
  const n = Number(pts);
  if (!d || !Number.isFinite(n)) return "-";
  return (n / d).toFixed(3).replace(/^0/, "");
}
// "31-77" → ".403"
const pct = (ma) => {
  const m = /^(\d+)-(\d+)$/.exec(ma || "");
  if (!m || !Number(m[2])) return "-";
  return (Number(m[1]) / Number(m[2])).toFixed(3).replace(/^0/, "");
};
// ── live box score: what changed since the last refresh ──
// Every number the box shows, per row: athlete id, "T"+team id (totals) and "P"+team id (percentage row).
function boxValues(summary) {
  const out = {};
  for (const p of summary?.boxscore?.players || []) {
    const st = p.statistics?.[0] || {};
    const labels = st.labels || st.names || [];
    const val = (arr, k) => { const i = labels.indexOf(k); return i >= 0 ? arr?.[i] ?? "" : ""; };
    const row = (arr) => Object.fromEntries(BOX.map(([k]) => [k,
      k === "TS%" ? tsPct(val(arr, "PTS"), val(arr, "FG"), val(arr, "FT")) : val(arr, k)]));
    for (const a of st.athletes || []) if (a.athlete?.id && a.stats?.length) out[a.athlete.id] = row(a.stats);
    if (st.totals) {
      out[`T${p.team.id}`] = Object.fromEntries(BOX.map(([k]) => [k, val(st.totals, k)]));   // as the totals row shows them
      const T = (k) => val(st.totals, k);
      out[`P${p.team.id}`] = { FG: pct(T("FG")), "3PT": pct(T("3PT")), FT: pct(T("FT")), "TS%": tsPct(T("PTS"), T("FG"), T("FT")) };
    }
  }
  return out;
}
const GOOD_UP = new Set(["PTS", "REB", "AST", "STL", "BLK"]);   // more is better
const BAD_UP = new Set(["TO", "PF"]);                           // more is worse
// "up" (good), "down" (bad) or "neu" (neutral: minutes, corrections) for one changed value
function change(k, before, after, pctRow) {
  if (before === after || before === undefined) return "";
  const num = (v) => parseFloat(String(v).replace(/^\+/, ""));
  if (k === "MIN") return "neu";
  if (!pctRow && ["FG", "3PT", "FT"].includes(k)) {
    const [m0, a0] = String(before).split("-").map(Number), [m1, a1] = String(after).split("-").map(Number);
    return m1 > m0 ? "up" : a1 > a0 ? "down" : "neu";        // a make, a miss, or a correction
  }
  const a = num(before), b = num(after);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return "neu";
  if (pctRow || k === "TS%" || k === "+/-") return b > a ? "up" : b < a ? "down" : "";
  if (GOOD_UP.has(k)) return b > a ? "up" : "neu";
  if (BAD_UP.has(k)) return b > a ? "down" : "neu";
  return "neu";
}
function diffBox(before, after) {
  const a = boxValues(before), b = boxValues(after), out = {};
  for (const [key, row] of Object.entries(b)) {
    if (!a[key]) continue;
    for (const [k, v] of Object.entries(row)) {
      const c = change(k, a[key][k], v, key[0] === "P");
      if (c) (out[key] ??= {})[k] = c;
    }
  }
  return out;
}
const chg = (key, k) => { const c = state.boxDiff?.[key]?.[k]; return c ? ` chg ${c}` : ""; };

function boxSheet(g) {
  const cols = [92, ...BOX.map((b) => b[1])];
  const span = cols.length;
  if (g.state === "pre") return ({ cols: [200, null], rows: titleRows(g, 2) });
  const rows = [titleRows(g, span)[0], ...lineTable(g, span)];
  if (!state.summary) {
    rows.push({ cells: [{ v: L("loading"), span, cls: "empty" }] });
    return ({ cols, rows, fit: false });
  }
  for (const p of state.summary.boxscore?.players || []) {
    const st = p.statistics?.[0] || {};
    const labels = st.labels || st.names || [];
    const idx = Object.fromEntries(BOX.map(([k]) => [k, labels.indexOf(k)]));
    const val = (arr, k) => (idx[k] >= 0 ? arr[idx[k]] ?? "" : "");
    rows.push({ cls: "blank", cells: [{ v: "", span }] });
    rows.push({ cls: "team", cells: [{ ...teamLink(p.team.id, p.team.displayName, p.team.abbreviation), span }] });
    rows.push({ cls: "hdr", cells: [L("player"), ...BOX.map(([k]) => ({ v: k, cls: "n" }))] });
    const athletes = st.athletes || [];
    const groups = [[L("starters"), athletes.filter((x) => x.starter)], [L("bench"), athletes.filter((x) => !x.starter)]];
    for (const a of groups.flatMap(([label, list]) => (list.length ? [{ label }, ...list] : []))) {
      if (a.label) {
        rows.push({ cls: "group", cells: [{ v: a.label, span }] });
        continue;
      }
      const name = a.athlete?.shortName || "?";
      // live: ESPN's "active" flag is the five on the floor right now
      const dot = g.state === "in" && a.active ? `<span class="oncourt" title="${esc(L("onCourt"))}">●</span>` : "";
      const link = a.athlete?.id
        ? { html: `${dot}<span class="plink" data-athlete="${esc(a.athlete.id)}" data-name="${esc(name)}">${esc(name)}</span>` }
        : dot ? { html: `${dot}${esc(name)}` } : name;
      if (a.didNotPlay || !a.stats?.length) {
        rows.push({ cls: "dnp", cells: [link, { v: (a.reason || "DNP").toLowerCase(), span: BOX.length }] });
        continue;
      }
      rows.push({
        cells: [
          link,
          ...BOX.map(([k]) => {
            const v = k === "TS%" ? tsPct(val(a.stats, "PTS"), val(a.stats, "FG"), val(a.stats, "FT")) : val(a.stats, k);
            let cls = "n";
            if (k === "+/-") cls += String(v).startsWith("+") ? " pos" : String(v).startsWith("-") && v !== "-" ? " neg" : "";
            return { v, cls: cls + chg(a.athlete?.id, k) };
          }),
        ],
      });
    }
    if (st.totals) {
      rows.push({ cls: "total", cells: [L("total"), ...BOX.map(([k]) => ({ v: val(st.totals, k), cls: "n" }))] });
      const T = (k) => val(st.totals, k);
      rows.push({
        cls: "pct",
        cells: ["", ...BOX.map(([k]) => ({
          v: ["FG", "3PT", "FT"].includes(k) ? pct(T(k)) : k === "TS%" ? tsPct(T("PTS"), T("FG"), T("FT")) : "",
          cls: "n",
        }))],
      });
    }
  }
  return ({ cols, rows, fit: false });
}

// ───────────── standings sheet ─────────────
function standingsSheet() {
  const cols = [22, 40, 24, 24, 32, 28, 30, 30, 34, 34];
  const span = cols.length;
  const d = state.standings;
  const rows = [{ cls: "title", cells: [{ v: `${L("standings")}${d?.season ? ` · ${d.season}` : ""}`, span }] }];
  if (!d) {
    rows.push({ cells: [{ v: state.error ? L("loadFailed") : L("loading"), span, cls: "empty" }] });
    return sheet({ cols, rows });
  }
  const fav = state.settings.favorite;
  d.groups.forEach((grp, gi) => {
    if (gi) rows.push({ cls: "blank", cells: [{ v: "", span }] });
    rows.push({
      cls: "hdr",
      cells: [{ v: "#", cls: "c" }, (grp.abbr === "East" || grp.abbr === "West" ? L(grp.abbr) : grp.name), ...["W", "L", "PCT", "GB", "L10", L("streak"), L("home"), L("road")].map((v) => ({ v, cls: "n" }))],
    });
    grp.teams.forEach((t, i) => {
      rows.push({
        cls: `${t.abbr === fav ? "fav" : i % 2 ? "alt" : ""}`,
        attrs: `title="${esc(t.name || "")}"`,
        cells: [
          { v: t.seed < 99 ? t.seed : "", cls: "c" },
          { ...teamLink(t.id, (t.abbr === fav ? "★" : "") + t.abbr, t.abbr), cls: "b" },
          { v: t.w, cls: "n" }, { v: t.l, cls: "n" }, { v: t.pct, cls: "n" }, { v: t.gb, cls: "n" },
          { v: t.l10, cls: "n" },
          { v: t.streak, cls: `n ${/^W/.test(t.streak || "") ? "pos" : /^L/.test(t.streak || "") ? "neg" : ""}` },
          { v: t.home, cls: "n" }, { v: t.road, cls: "n" },
        ],
      });
    });
  });
  return sheet({ cols, rows });
}

// ───────────── pre-game sheet ─────────────
// Before tip-off the game sheet shows the matchup instead of a box score: team comparison, leaders,
// injury report, both rosters with season averages, and each team's last five games.
// state.summary is the pre-game summary; state.pre holds the rosters and the players' season averages.
const PRE_COLS = [84, 26, 34, 34, 34, 34, 36, 36];   // fits the popup without side-scrolling
const PRE_STATS = ["GP", "MIN", "PTS", "REB", "AST", "FG%", "3P%"];
// [label, ESPN team stat, is higher better? (null: no comparison)]
const COMPARE = [
  ["streak", "streak", null], ["l10", "Last Ten Games", null],
  ["ppg", "avgPoints", true], ["oppg", "avgPointsAgainst", false],
  ["FG%", "fieldGoalPct", true], ["3P%", "threePointFieldGoalPct", true],
  ["REB", "avgRebounds", true], ["AST", "avgAssists", true],
  ["STL", "avgSteals", true], ["BLK", "avgBlocks", true], ["TO", "avgTotalTurnovers", false],
];
const LEADERS = [["pointsPerGame", "PTS"], ["reboundsPerGame", "REB"], ["assistsPerGame", "AST"]];
const INJ_ORDER = { Out: 0, Suspension: 1, "Day-To-Day": 2 };

function preSheet(g) {
  const cols = PRE_COLS, span = cols.length;
  const s = state.summary;
  const rows = [...titleRows(g, span)];
  if (!s) {
    rows.push({ cells: [{ v: state.error ? L("loadFailed") : L("loading"), span, cls: "empty" }] });
    return sheet({ cols, rows, fit: false });
  }
  const blank = () => rows.push({ cls: "blank", cells: [{ v: "", span }] });
  const sides = [g.away, g.home];
  const plink = (a) => (a?.id
    ? `<span class="plink" data-athlete="${esc(a.id)}" data-name="${esc(a.shortName || a.displayName)}">${esc(a.shortName || a.displayName)}</span>`
    : esc(a?.shortName || ""));

  // team comparison; the better side is bold
  blank();
  rows.push({ cls: "hdr", cells: [{ v: L("matchup"), span: 2 }, ...sides.map((t) => ({ ...teamLink(t.id, t.abbr), span: 3, cls: "c" }))] });
  const cmp = (label, a, b, better) => {
    const x = parseFloat(a), y = parseFloat(b);
    const lead = better == null || !Number.isFinite(x) || !Number.isFinite(y) || x === y ? 0 : (x > y) === better ? 1 : 2;
    rows.push({ cells: [{ v: label, span: 2, cls: "lbl" },
      { v: a ?? "", span: 3, cls: `c${lead === 1 ? " b" : ""}` }, { v: b ?? "", span: 3, cls: `c${lead === 2 ? " b" : ""}` }] });
  };
  const pr = s.predictor;
  if (pr?.awayTeam?.gameProjection && pr?.homeTeam?.gameProjection) {
    cmp(L("winProb"), `${Number(pr.awayTeam.gameProjection).toFixed(1)}%`, `${Number(pr.homeTeam.gameProjection).toFixed(1)}%`, true);
  }
  cmp(L("record"), g.away.record, g.home.record, null);
  const ser = s.seasonseries?.[0];
  if (ser?.events?.length) {
    const won = (t) => ser.events.filter((e) => e.statusType?.state === "post"
      && e.competitors?.some((c) => c.team?.id === t.id && c.winner)).length;
    const played = ser.events.filter((e) => e.statusType?.state === "post").length;
    cmp(`${L("series")} ${played}/${ser.events.length}`, won(g.away), won(g.home), true);
  }
  const tstat = Object.fromEntries((s.boxscore?.teams || []).map((t) =>
    [t.team.id, Object.fromEntries((t.statistics || []).map((x) => [x.name, x.displayValue]))]));
  for (const [key, name, better] of COMPARE) {
    const a = tstat[g.away.id]?.[name], b = tstat[g.home.id]?.[name];
    if (a != null || b != null) cmp(L(key), a, b, better);
  }

  // team leaders
  if (s.leaders?.length) {
    blank();
    rows.push({ cls: "hdr", cells: [L("leaders"), { v: "", cls: "c" }, { v: L("player"), span: 5 }, { v: "", cls: "n" }] });
    for (const t of sides) {
      const tl = s.leaders.find((x) => x.team?.id === t.id);
      LEADERS.forEach(([name, label], i) => {
        const top = tl?.leaders?.find((x) => x.name === name)?.leaders?.[0];
        if (!top) return;
        rows.push({ cells: [i ? "" : { ...teamLink(t.id, t.abbr), cls: "b" }, { v: label, cls: "c" },
          { html: plink(top.athlete), span: 5 }, { v: top.displayValue, cls: "n b" }] });
      });
    }
  }

  // injury report
  blank();
  rows.push({ cls: "hdr", cells: [L("injuries"), { v: "", cls: "c" }, { v: L("status"), span: 2 }, { v: L("injury"), span: 3 }, { v: L("ret"), cls: "c" }] });
  const injured = sides.flatMap((t) => (s.injuries?.find((x) => x.team?.id === t.id)?.injuries || []).map((i) => ({ t, i })))
    .sort((x, y) => sides.indexOf(x.t) - sides.indexOf(y.t) || (INJ_ORDER[x.i.status] ?? 9) - (INJ_ORDER[y.i.status] ?? 9));
  if (!injured.length) rows.push({ cells: [{ v: L("noInjuries"), span, cls: "empty" }] });
  for (const { t, i } of injured) {
    const d = i.details || {};
    const what = [d.type && d.type !== i.status ? d.type : "",
      d.detail && d.detail !== "Not Specified" ? d.detail : ""].filter(Boolean).join(" · ");
    const back = /^\d{4}-(\d\d)-(\d\d)/.exec(d.returnDate || "");
    rows.push({ cells: [{ html: plink(i.athlete) }, { v: t.abbr, cls: "c" },
      { v: i.status || "", span: 2, cls: "neg" }, { html: `<span title="${esc(what)}">${esc(what)}</span>`, span: 3 },
      { v: back ? `${Number(back[1])}/${Number(back[2])}` : "", cls: "c" }] });
  }

  // rosters with season averages (filled in as they arrive)
  const { key: sk, asc } = state.preSort;
  const hd = (key, label, cls) => ({
    html: `<span class="sort" data-psort="${key}" title="${L("sort")}">${label}${sk === key ? `<span class="arr">${asc ? "▲" : "▼"}</span>` : ""}</span>`, cls,
  });
  for (const t of sides) {
    blank();
    rows.push({ cls: "team", cells: [{ ...teamLink(t.id, t.full || t.name, t.abbr), span }] });
    rows.push({ cls: "hdr", cells: [hd("name", L("player")), ...PRE_STATS.map((k) => hd(k, k, "n"))] });
    const roster = state.pre?.rosters?.[t.id];
    if (!roster) { rows.push({ cells: [{ v: L("loading"), span, cls: "empty" }] }); continue; }
    const stats = state.pre.stats;
    const key = (a) => {
      if (sk === "name") return a.displayName || null;
      const v = parseFloat(stats[a.id]?.[sk]);
      return Number.isFinite(v) ? v : null;
    };
    const list = roster.slice().sort((a, b) => {
      const x = key(a), y = key(b);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;   // no stats: last
      const c = typeof x === "number" ? x - y : String(x).localeCompare(String(y));
      return asc ? c : -c;
    });
    for (const a of list) {
      const st = stats[a.id];
      const inj = a.injuries?.[0]?.status;
      rows.push({
        cls: inj ? "injured" : "",
        attrs: inj ? `title="${esc(inj)}"` : "",
        cells: [{ html: plink(a) }, ...PRE_STATS.map((k) => ({ v: st === undefined ? "…" : st?.[k] ?? "", cls: k === "PTS" ? "n b" : "n" }))],
      });
    }
  }

  // each team's last five games, latest first
  for (const t of sides) {
    const lf = s.lastFiveGames?.find((x) => x.team?.id === t.id);
    if (!lf?.events?.length) continue;
    blank();
    rows.push({ cls: "hdr", cells: [{ v: `${t.abbr} · ${L("last5")}`, span: 3 }, { v: L("opp"), span: 2, cls: "c" }, { v: L("result"), span: 2, cls: "c" }, ""] });
    for (const e of lf.events.slice().reverse()) {
      const home = e.homeTeamId === t.id;
      const mine = home ? e.homeTeamScore : e.awayTeamScore, opp = home ? e.awayTeamScore : e.homeTeamScore;
      const w = e.gameResult === "W";
      rows.push({ cells: [
        { v: e.gameDate ? md(new Date(e.gameDate)) : "", span: 3 },
        { v: `${e.atVs === "@" ? "@" : "vs "}${e.opponent?.abbreviation || ""}`, span: 2, cls: "c" },
        { html: `<span class="glink" data-event="${esc(e.id)}" data-date="${esc(e.gameDate || "")}">${esc(`${e.gameResult || ""} ${mine}-${opp}`)}</span>`,
          span: 2, cls: `c ${w ? "win" : "lose"}` },
        "",
      ] });
    }
  }
  return sheet({ cols, rows, fit: false });
}

// Game sheet: box score on top, play-by-play below, one continuous row count.
// The two parts keep their own column widths (the box is wider than the popup).
function gameSheet(g) {
  if (g.state === "pre") return preSheet(g);
  const box = boxSheet(g);
  if (g.state === "pre" || !state.summary) return sheet({ ...box, minRows: 24 });
  // PbP spans exactly columns A–H of the box grid; I onward stay as empty grid cells
  const H = 8;
  const plays = playsPart(g, box.cols.slice(0, H).reduce((a, w) => a + w, 0));
  const rest = box.cols.slice(H);
  const cols = [...plays.cols, ...rest];
  const rows = plays.rows.map((r) => ({ ...r, cells: [...r.cells, ...rest.map(() => ({ v: "", cls: "pad" }))] }));
  return sheet({ ...box, minRows: 0 })
    + sheet({ cols, rows, fit: false, head: false, start: box.rows.length + 1, minRows: Math.max(0, 24 - box.rows.length) });
}

// ───────────── team sheet ─────────────
const md = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
function teamSheet() {
  const cols = [56, 40, 36, 36, 32, 38, 30, 96];   // last col sized for raw injury status ("Day-To-Day")
  const span = cols.length;
  const d = state.team;
  const t = d?.team;
  const rows = [{ cls: "title", cells: [{ v: t?.displayName || state.teamName, span }] }];
  if (!d) {
    rows.push({ cells: [{ v: state.error ? L("loadFailed") : L("loading"), span, cls: "empty" }] });
    return sheet({ cols, rows });
  }
  // Everything below comes from the season schedule.
  const games = d.events.map((e) => {
    const c = e.competitions?.[0] || {};
    const me = c.competitors?.find((x) => x.team?.id === t.id) || {};
    const op = c.competitors?.find((x) => x.team?.id !== t.id) || {};
    return { e, c, me, op, done: c.status?.type?.state === "post" };
  });
  const pts = (side) => side.score?.value ?? (side.score?.displayValue != null ? Number(side.score.displayValue) : null);
  const me_score = (g) => pts(g.me);
  const op_score = (g) => pts(g.op);
  const done = games.filter((g) => g.done && me_score(g) != null);
  const wl = (list) => {
    const w = list.filter((g) => g.me.winner).length;
    return `${w}-${list.length - w}`;
  };
  const info = [];
  if (done.length) {
    const w = done.filter((g) => g.me.winner).length;
    info.push([L("record"), L("recordVal", w, done.length - w, (w / done.length).toFixed(3).replace(/^0/, ""))]);
    info.push([L("homeRoad"), `${wl(done.filter((g) => g.me.homeAway === "home"))} / ${wl(done.filter((g) => g.me.homeAway === "away"))}`]);
  }
  const sd = /^(\d+)\w* in (\w+) Division/.exec(t.standingSummary || "");
  if (sd) info.push([L("rank"), L("divRank", sd[2], Number(sd[1]))]);
  else if (t.standingSummary) info.push([L("rank"), t.standingSummary]);
  if (done.length) {
    const last = done[done.length - 1].me.winner;
    let n = 0;
    for (let i = done.length - 1; i >= 0 && !!done[i].me.winner === !!last; i--) n++;
    info.push([L("streak"), L("streakVal", !!last, n)]);
    const avg = (f) => (done.reduce((a, g) => a + f(g), 0) / done.length).toFixed(1);
    info.push([L("avgPts"), `${avg(me_score)} / ${avg(op_score)}`]);
  }
  const nx = games.find((g) => g.c.status?.type?.state !== "post");
  if (nx) {
    const at = nx.me.homeAway === "away" ? "@" : "vs ";
    const live = nx.c.status?.type?.state === "in";
    info.push([L("nextGame"), `${live ? `${L("liveNow")} ` : `${md(new Date(nx.e.date))} ${localTime(nx.e.date)} `}${at}${nx.op.team?.abbreviation || ""}`]);
  }
  const ls = getLang() === "en" ? 2 : 1;   // English labels ("Home / Road") need two columns
  rows.push(...info.map(([k, v]) => ({ cells: [{ v: k, cls: "lbl", span: ls }, { v, span: span - ls }] })));

  const recent = done.slice(-5).reverse();
  if (recent.length) {
    rows.push({ cls: "blank", cells: [{ v: "", span }] });
    rows.push({ cls: "hdr", cells: [L("recent"), { v: L("opp"), cls: "c" }, { v: L("result"), span: 2, cls: "c" }, { v: "", span: 4 }] });
    for (const g of recent) {
      const w = g.me.winner;
      rows.push({
        cells: [
          md(new Date(g.e.date)),
          { v: `${g.me.homeAway === "away" ? "@" : "vs "}${g.op.team?.abbreviation || ""}`, cls: "c" },
          { html: `<span class="glink" data-event="${esc(g.e.id)}" data-date="${esc(g.e.date)}">${w ? "W" : "L"} ${me_score(g)}-${op_score(g)}</span>`, span: 2, cls: `c ${w ? "win" : "lose"}` },
          { v: "", span: 4 },
        ],
      });
    }
  }

  if (d.athletes.length) {
    rows.push({ cls: "blank", cells: [{ v: "", span }] });
    const { key: sk, asc } = state.rosterSort;
    const hd = (key, label, cls, span) => ({
      html: `<span class="sort" data-rsort="${key}" title="${L("sort")}">${label}${sk === key ? (asc ? " ▲" : " ▼") : ""}</span>`, cls, span,
    });
    rows.push({ cls: "hdr", cells: [hd("jersey", "#", "c"), hd("name", L("player"), "", 3), hd("pos", L("pos"), "c"),
      hd("height", L("height"), "n"), hd("age", L("age"), "n"), hd("status", L("status"))] });
    const cm = (a) => { const ft = /(\d+)' (\d+)"/.exec(a.displayHeight || ""); return ft ? Math.round(ft[1] * 30.48 + ft[2] * 2.54) : null; };
    const KEY = {
      jersey: (a) => (a.jersey === undefined || a.jersey === "" ? null : Number(a.jersey)),
      name: (a) => a.displayName || null,
      pos: (a) => a.position?.abbreviation || null,
      height: cm,
      age: (a) => a.age ?? null,
      status: (a) => a.injuries?.[0]?.status || null,
    };
    const kf = KEY[sk] || KEY.jersey;
    const roster = d.athletes.slice().sort((a, b) => {
      const x = kf(a), y = kf(b);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;   // blanks always last
      const c = typeof x === "number" ? x - y : String(x).localeCompare(String(y));
      return (asc ? c : -c) || (Number(a.jersey) || 99) - (Number(b.jersey) || 99);
    });
    for (const a of roster) {
      const ft = /(\d+)' (\d+)"/.exec(a.displayHeight || "");
      const inj = a.injuries?.[0]?.status;
      rows.push({
        cells: [
          { v: a.jersey ?? "", cls: "c" },
          { html: `<span class="plink" data-athlete="${esc(a.id)}" data-name="${esc(a.shortName)}">${esc(a.displayName)}</span>`, span: 3 },
          { v: a.position?.abbreviation || "", cls: "c" },
          { v: ft ? Math.round(ft[1] * 30.48 + ft[2] * 2.54) : "", cls: "n" },
          { v: a.age ?? "", cls: "n" },
          { v: inj || "", cls: inj ? "neg" : "" },
        ],
      });
    }
  }

  const url = t.clubhouse;
  if (url) {
    rows.push({ cls: "blank", cells: [{ v: "", span }] });
    rows.push({ cells: [{ html: `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(L("espnTeam"))}</a>`, span }] });
  }
  return sheet({ cols, rows, fit: false });
}

// ───────────── player sheet ─────────────
function profileRows(a, span) {
  const pos = L("posVal", a.position?.displayName || "");
  const ft = /(\d+)' (\d+)"/.exec(a.displayHeight || "");
  const lbs = parseInt(a.displayWeight, 10);
  const body = [a.displayHeight && (ft ? `${Math.round(ft[1] * 30.48 + ft[2] * 2.54)}cm` : a.displayHeight),
    lbs && `${Math.round(lbs * 0.4536)}kg`].filter(Boolean).join(" · ");
  const dob = (a.displayDOB || "").split("/");
  const born = dob.length === 3 ? `${dob[2]}-${dob[1].padStart(2, "0")}-${dob[0].padStart(2, "0")}` : a.displayDOB;
  const dr = /(\d{4}): Rd (\d+), Pk (\d+)(?: \((\w+)\))?/.exec(a.displayDraft || "");
  const draft = dr ? `${L("draftVal", dr[1], dr[2], dr[3])}${dr[4] ? ` (${dr[4]})` : ""}` : (a.displayDraft || L("undrafted"));
  const exp = /(\d+)/.exec(a.displayExperience || "");
  const items = [
    [L("team"), a.team?.displayName && teamLink(a.team.id, a.team.displayName, a.team.abbreviation)],
    [L("position"), pos],
    [L("body"), body],
    [L("age"), a.age ? `${L("ageVal", a.age)}${born ? ` (${born})` : ""}` : born],
    [L("draft"), draft],
    [L("college"), a.college?.name],
    [L("exp"), exp ? L("expVal", exp[1]) : a.displayExperience],
  ].filter(([, v]) => v);
  return items.map(([k, v]) => ({ cells: [{ v: k, cls: "lbl" }, typeof v === "object" ? { ...v, span: span - 1 } : { v, span: span - 1 }] }));
}

const SEASON = ["GP", "MIN", "PTS", "REB", "AST", "STL", "BLK", "FG%", "3P%", "FT%", "TO", "TS%"];
const RECENT = ["MIN", "PTS", "REB", "AST", "STL", "BLK", "FG%", "3P%"];
// TS% for the latest season and the career, from the /stats "totals" category.
function seasonTS(stats) {
  const cat = stats?.categories?.find((c) => c.name === "totals");
  if (!cat) return { season: "", career: "" };
  const i = (k) => cat.labels.indexOf(k);
  const calc = (rows) => {
    let pts = 0, fga = 0, fta = 0;
    for (const r of rows) { pts += Number(r[i("PTS")]) || 0; fga += attempts(r[i("FG")]); fta += attempts(r[i("FT")]); }
    return tsPct(pts, `0-${fga}`, `0-${fta}`);
  };
  const seasons = cat.statistics || [];
  const latest = Math.max(...seasons.map((x) => x.season?.year || 0));
  return {
    season: seasons.length ? calc(seasons.filter((x) => x.season?.year === latest).map((x) => x.stats)) : "",  // a traded player has two rows
    career: cat.totals ? calc([cat.totals]) : "",
  };
}

function playerSheet() {
  const cols = [60, 40, 36, 36, ...SEASON.slice(3).map(() => 32)];
  const span = cols.length;
  const p = state.player;
  const a = p?.athlete;
  const title = a?.displayName ? `${a.displayJersey || ""} ${a.displayName}`.trim() : state.playerName;
  const rows = [{ cls: "title", cells: [{ v: title, span }] }];
  if (!p) {
    rows.push({ cells: [{ v: state.error ? L("loadFailed") : L("loading"), span, cls: "empty" }] });
    return sheet({ cols, rows, fit: false });
  }
  rows.push(...profileRows(a, span));

  const st = p.overview?.statistics;
  if (st?.splits?.length) {
    const ix = (k) => st.labels.indexOf(k);
    rows.push({ cls: "blank", cells: [{ v: "", span }] });
    rows.push({ cls: "hdr", cells: [L("seasonAvg"), ...SEASON.map((k) => ({ v: k, cls: "n" }))] });
    const ts = seasonTS(p.stats);
    for (const sp of st.splits) {
      const career = /Career/.test(sp.displayName);
      const post = /Post/.test(sp.displayName);
      const label = career ? L("career") : post ? L("playoffs") : L("thisSeason");
      rows.push({
        cells: [{ v: label, cls: "b" }, ...SEASON.map((k) => ({
          v: k === "TS%" ? (career ? ts.career : !post ? ts.season : "") : ix(k) >= 0 ? sp.stats[ix(k)] : "",
          cls: "n",
        }))],
      });
    }
  }

  const gl = p.overview?.gameLog;
  const lst = gl?.statistics?.[0];
  if (lst?.events?.length) {
    const ix = (k) => lst.labels.indexOf(k);
    rows.push({ cls: "blank", cells: [{ v: "", span }] });
    rows.push({ cls: "hdr", cells: [L("recent"), { v: L("opp"), cls: "c" }, { v: L("result"), span: 2, cls: "c" }, ...RECENT.map((k) => ({ v: k, cls: "n" })), { v: "", span: span - 4 - RECENT.length }] });
    for (const ev of lst.events) {
      const e = gl.events?.[ev.eventId] || {};
      const d = e.gameDate ? new Date(e.gameDate) : null;
      const home = e.atVs !== "@";
      const mine = home ? e.homeTeamScore : e.awayTeamScore;
      const opp = home ? e.awayTeamScore : e.homeTeamScore;
      rows.push({
        cells: [
          d ? `${d.getMonth() + 1}/${d.getDate()}` : "",
          { v: `${e.atVs === "@" ? "@" : "vs "}${e.opponent?.abbreviation || ""}`, cls: "c" },
          {
            html: e.gameResult
              ? `<span class="glink" data-event="${esc(ev.eventId)}" data-date="${esc(e.gameDate || "")}">${esc(`${e.gameResult} ${mine}-${opp}`)}</span>`
              : "",
            span: 2, cls: `c ${e.gameResult === "W" ? "win" : "lose"}`,
          },
          ...RECENT.map((k) => {
            const v = ix(k) >= 0 ? ev.stats[ix(k)] : "";
            return { v, cls: k === "PTS" ? "n b" : "n" };
          }),
          { v: "", span: span - 4 - RECENT.length },
        ],
      });
    }
  }

  const url = (a.links || []).find((l) => (l.rel || []).includes("playercard") && (l.rel || []).includes("desktop"))?.href;
  if (url) {
    rows.push({ cls: "blank", cells: [{ v: "", span }] });
    rows.push({ cells: [{ html: `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(L("espnPlayer"))}</a>`, span }] });
  }
  return sheet({ cols, rows, fit: false });
}

function settingsSheet() {
  const s = state.settings;
  const opts = Object.entries(TEAMS).sort((a, b) => a[0].localeCompare(b[0]))
    .map(([abbr, name]) => `<option value="${abbr}" ${s.favorite === abbr ? "selected" : ""}>${abbr} · ${name}</option>`).join("");
  const langs = LANGS.map(([k, name]) => `<option value="${k}" ${getLang() === k ? "selected" : ""}>${name}</option>`).join("");
  const cb = (key) => ({ html: `<input type="checkbox" data-key="${key}" ${s[key] ? "checked" : ""}>`, cls: "c" });
  const rows = [
    { cls: "hdr", cells: [L("setting"), L("value")] },
    { cells: [L("language"), { html: `<select id="lang">${langs}</select>` }] },
    { cells: [L("favTeam"), { html: `<select id="fav"><option value="">${esc(L("none"))}</option>${opts}</select>` }] },
    { cells: [L("nStart"), cb("notifyStart")] },
    { cells: [L("nClutch"), cb("notifyClutch")] },
    { cells: [L("nFinal"), cb("notifyFinal")] },
    { cells: [L("nAll"), cb("notifyAll")] },
    { cls: "note", cells: [{ v: L("favNote"), span: 2 }] },
    { cls: "blank", cells: [{ v: "", span: 2 }] },
    { cls: "hdr", cells: [L("shortcut"), L("action")] },
    { cells: [{ html: "<kbd>←</kbd> <kbd>→</kbd>" }, L("prevNext")] },
    { cells: [{ html: "<kbd>T</kbd>" }, L("today")] },
    { cells: [{ html: "<kbd>R</kbd>" }, L("refresh")] },
    { cells: [{ html: "<kbd>Alt</kbd>+<kbd>G</kbd> / <kbd>S</kbd> / <kbd>T</kbd>" }, "Games / Standings / Settings"] },
    { cells: [{ html: "<kbd>⌫</kbd>" }, L("toGames")] },
    { cells: [{ html: "<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd>" }, L("openAnywhere")] },
    { cls: "blank", cells: [{ v: "", span: 2 }] },
    { cls: "hdr", cells: [{ v: "Disclaimer", span: 2 }] },
    { cells: [{ html: L("disclaimer1", `<a href="https://www.espn.com/nba/" target="_blank" rel="noopener">espn.com/nba</a>`), span: 2, cls: "wrap" }] },
    { cells: [{ v: L("disclaimer2"), span: 2, cls: "wrap" }] },
  ];
  return sheet({ cols: [150, null], rows });
}

// ───────────── render ─────────────
// [view, label, mnemonic letter index] — Alt+letter opens it, like a WinForms menu
const TOP = [["scores", "Games", 0], ["standings", "Standings", 0], ["settings", "Settings", 2]];
function render() {
  let sh = active();
  if (!sh && !TOP.some(([k]) => k === state.view)) { state.view = "scores"; sh = undefined; }
  const kind = sh?.kind || state.view;      // scores | standings | settings | game | team | player
  state.summary = kind === "game" ? sh.data : null;
  state.boxDiff = kind === "game" ? sh.diff : null;
  state.pre = kind === "game" ? sh.pre : null;
  state.team = kind === "team" ? sh.data : null;
  state.teamName = kind === "team" ? sh.label : "";
  state.player = kind === "player" ? sh.data : null;
  state.playerName = kind === "player" ? sh.label : "";
  const g = game();
  const v = state.view;
  const view = $("view");
  const keep = view.dataset.view === v ? [view.scrollTop, view.scrollLeft] : [0, 0];

  view.innerHTML = kind === "scores" ? scoresSheet()
    : kind === "game" ? gameSheet(g)
    : kind === "standings" ? standingsSheet()
    : kind === "team" ? teamSheet()
    : kind === "player" ? playerSheet()
    : settingsSheet();
  view.dataset.view = v;
  [view.scrollTop, view.scrollLeft] = keep;

  $("datenav").classList.toggle("hidden", kind !== "scores");
  $("filter").classList.toggle("hidden", kind !== "game" || g.state === "pre");
  $("scoring").checked = state.scoringOnly;
  $("hidesubs").checked = state.hideSubs;
  if (kind === "game") {
    const n = Math.max(4, g.period || 0, g.away.lines.length);
    $("period").innerHTML = `<option value="0">${esc(L("all"))}</option>` + Array.from({ length: n }, (_, i) => {
      const p = periodLabel(i + 1);
      return `<option value="${i + 1}">${/OT/.test(p) ? p : L("quarterN", p)}</option>`;
    }).join("");
    $("period").value = String(state.period);
  }
  $("day").textContent = state.day || "…";
  $("namebox").textContent = "A1";
  $("formula").textContent = kind === "scores" ? `=SCORES("${state.day}")`
    : kind === "game" ? `=GAME("${matchup(g)}"${state.scoringOnly ? `, "${L("scoringArg")}"` : ""}${state.period ? `, "${periodLabel(state.period)}${state.period <= 4 ? "Q" : ""}"` : ""})`
    : kind === "standings" ? `=STANDINGS("${state.standings?.season || ""}")`
    : kind === "team" ? `=TEAM("${state.team?.team?.displayName || state.teamName}")`
    : kind === "player" ? `=PLAYER("${state.player?.athlete?.displayName || state.playerName}")`
    : "=CONFIG()";

  // top menu: the fixed pages
  $("menu").innerHTML = TOP.map(([k, label, m]) =>
    `<button data-top="${k}" class="${v === k ? "on" : ""}" title="Alt+${label[m].toUpperCase()}">`
    + `${label.slice(0, m)}<u>${label[m]}</u>${label.slice(m + 1)}</button>`).join("");
  // bottom: the sheets opened from links, oldest first; the bar grows a row when they don't fit
  $("tabs").innerHTML = state.sheets.length
    ? state.sheets.map((t) => `<span class="tab ${v === t.key ? "on" : ""}" data-sheet="${esc(t.key)}" title="${esc(t.title || t.label)}">`
      + `${esc(t.label)}<button class="x" data-close="${esc(t.key)}" title="${esc(L("closeSheet"))}">×</button></span>`).join("")
    : `<span class="hint">${esc(L("tabsHint"))}</span>`;

  wire();
}

function wire() {
  const view = $("view");
  view.querySelectorAll("tr.game").forEach((tr) => tr.addEventListener("click", () => openGame(tr.dataset.id)));
  $("qsort")?.addEventListener("click", () => { state.playsAsc = !state.playsAsc; render(); });
  view.querySelectorAll("[data-psort]").forEach((el) => el.addEventListener("click", () => {
    const k = el.dataset.psort, r = state.preSort;
    state.preSort = { key: k, asc: r.key === k ? !r.asc : k === "name" };   // stats start high-to-low
    render();
  }));
  view.querySelectorAll("[data-rsort]").forEach((el) => el.addEventListener("click", () => {
    const k = el.dataset.rsort, r = state.rosterSort;
    state.rosterSort = { key: k, asc: r.key === k ? !r.asc : true };
    render();
  }));
  view.querySelectorAll("[data-event]").forEach((el) =>
    el.addEventListener("click", () => openPastGame(el.dataset.event, el.dataset.date)));
  view.querySelectorAll("[data-team]").forEach((el) => el.addEventListener("click", (e) => {
    e.stopPropagation();   // in the Games sheet the row itself opens the game
    openTeam(el.dataset.team, el.dataset.name);
  }));
  view.querySelectorAll("[data-athlete]").forEach((el) =>
    el.addEventListener("click", () => openPlayer(el.dataset.athlete, el.dataset.name)));
  $("menu").querySelectorAll("[data-top]").forEach((b) => b.addEventListener("click", () => {
    state.view = b.dataset.top;
    render(); setStatus(); schedule();
    if (state.view === "standings" && !state.standings) loadStandings();
  }));
  $("tabs").querySelectorAll("[data-sheet]").forEach((t) => t.addEventListener("click", () => {
    state.view = t.dataset.sheet;
    render(); setStatus(); schedule();
    fill(active());
  }));
  $("tabs").querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    closeSheet(b.dataset.close);
  }));
  $("fav")?.addEventListener("change", (e) => save({ favorite: e.target.value }));
  $("lang")?.addEventListener("change", async (e) => {
    setLang(e.target.value);
    applyLang();
    render();
    await save({ lang: e.target.value });
  });
  view.querySelectorAll("[data-key]").forEach((el) =>
    el.addEventListener("change", () => save({ [el.dataset.key]: el.checked })));
}

// the name box follows the pointer, like a real sheet
$("view").addEventListener("mouseover", (e) => {
  const td = e.target.closest("td");
  if (!td || td.classList.contains("rn")) return;
  const tr = td.parentElement;
  let col = 0;
  for (const c of tr.children) {
    if (c === td) break;
    if (!c.classList.contains("rn")) col += Number(c.getAttribute("colspan") || 1);
  }
  $("namebox").textContent = `${letter(col)}${tr.querySelector(".rn")?.textContent || ""}`;
});

async function save(patch) {
  Object.assign(state.settings, patch);
  await chrome.storage.sync.set(patch);
  setStatus(L("saved"));
}

function setStatus(msg) {
  const parts = [state.error ? `<span class="err">#N/A ${esc(state.error)}</span>` : L("ready")];
  if (state.updated) parts.push(`${L("updated")} ${state.updated.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`);
  if (msg) parts.push(esc(msg));
  if (state.view === "scores" && state.games.length) {
    const live = state.games.filter((g) => g.state === "in").length;
    parts.push(L("gamesLive", state.games.length, live));
  }
  $("status").innerHTML = parts.join(" &nbsp;·&nbsp; ");
}

// ───────────── open sheets ─────────────
// Open (or switch to) a sheet; past MAX_SHEETS the oldest one closes.
function openSheet(kind, id, label, extra = {}) {
  const key = `${kind}:${id}`;
  let sh = state.sheets.find((s) => s.key === key);
  if (!sh) {
    sh = { key, kind, id, label, data: null, ...extra };
    state.sheets.push(sh);
    while (state.sheets.length > MAX_SHEETS) state.sheets.shift();
  } else {
    Object.assign(sh, extra);
  }
  state.view = key;
  return sh;
}

function closeSheet(key) {
  const i = state.sheets.findIndex((s) => s.key === key);
  if (i < 0) return;
  state.sheets.splice(i, 1);
  if (state.view === key) state.view = state.sheets[Math.min(i, state.sheets.length - 1)]?.key || "scores";
  render(); setStatus(); schedule();
  fill(active());
}

// Fetch a sheet's data if it has none yet.
async function fill(sh) {
  if (!sh || sh.data) return;
  if (sh.kind === "game") return load();
  try {
    const data = sh.kind === "team" ? await fetchTeam(sh.id) : await fetchAthlete(sh.id);
    sh.data = data;
    state.error = "";
  } catch (e) {
    state.error = e.message;
  }
  if (state.view === sh.key) { render(); setStatus(); }
}

// ───────────── data ─────────────
async function load() {
  try {
    const sb = await fetchScoreboard(state.date);
    state.games = sb.games;
    state.day = sb.day;
    const sh = active();
    if (sh?.kind === "game") {
      sh.game = state.games.find((x) => x.id === sh.id) || sh.game;   // fresher score if it's on this day
      const data = await fetchSummary(sh.id);
      // a live game marks what changed since the last refresh; cleared on the next one
      sh.diff = sh.game.state === "in" && sh.data ? diffBox(sh.data, data) : null;
      sh.data = data;
      if (sh.game.state === "pre") loadPre(sh);
      // the PbP is the surer sign of a timeout: its latest play is one
      if (sh.game.state === "in" && data.plays?.length) {
        const tmo = isTimeout(data.plays[data.plays.length - 1]);
        sh.game.timeout = tmo;
        const listed = state.games.find((x) => x.id === sh.id);
        if (listed) listed.timeout = tmo;
      }
    }
    state.error = "";
    state.updated = new Date();
  } catch (e) {
    state.error = e.message;
  }
  render();
  setStatus();
  schedule();
}

// Pre-game extras: both rosters, then every player's season averages, drawn as they arrive.
async function loadPre(sh) {
  if (sh.pre) return;
  const pre = (sh.pre = { rosters: {}, stats: {} });
  const season = sh.data?.header?.season || {};
  const type = season.type === 3 ? 3 : 2;
  let frame = 0;
  const redraw = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; if (state.view === sh.key) render(); });
  };
  await Promise.all([sh.game.away, sh.game.home].map(async (t) => {
    try { pre.rosters[t.id] = await fetchRoster(t.id); } catch { pre.rosters[t.id] = []; }
    redraw();
    await Promise.all(pre.rosters[t.id].map(async (a) => {
      try { pre.stats[a.id] = season.year ? await fetchSeasonAverages(a.id, season.year, type) : null; } catch { pre.stats[a.id] = null; }
      redraw();
    }));
  }));
}

function schedule() {
  clearTimeout(timer);
  const g = game();
  const live = state.games.some((x) => x.state === "in") || g?.state === "in";
  const soon = state.games.some((x) => x.state === "pre" && new Date(x.date) - Date.now() < 15 * 60e3);
  if (state.view !== "settings" && (live || soon)) timer = setTimeout(load, 15000);
}

function openGame(id) {
  const g = state.games.find((x) => x.id === id);
  if (!g) return;
  if (state.gameId !== id) state.period = 0;
  state.gameId = id;
  openSheet("game", id, matchup(g), { game: g });
  render();
  load();
}

// A game from another day (team or player sheet): find it on that day's scoreboard, then open it.
// ESPN files games under the US Eastern date.
const etYmd = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" })
  .format(new Date(iso)).replaceAll("-", "");
async function openPastGame(id, iso) {
  const known = state.sheets.find((s) => s.key === `game:${id}`);
  if (known) { state.view = known.key; render(); setStatus(); return; }
  setStatus(L("loading"));
  // The player game log's date can be a day off from ESPN's US date, so look at the neighbours too.
  const base = new Date(iso);
  for (const shift of [0, -1, 1]) {
    const date = etYmd(new Date(base.getTime() + shift * 864e5).toISOString());
    try {
      const sb = await fetchScoreboard(date);
      const g = sb.games.find((x) => x.id === id);
      if (!g) continue;
      state.period = 0;
      state.gameId = id;
      openSheet("game", id, matchup(g), { game: g });
      render();
      return load();
    } catch (e) {
      state.error = e.message;
      break;
    }
  }
  setStatus(L("gameNotFound"));
}

async function loadStandings() {
  try {
    state.standings = await fetchStandings();
    state.error = "";
  } catch (e) {
    state.error = e.message;
  }
  render(); setStatus();
}

function openTeam(id, name) {
  const sh = openSheet("team", id, name);
  render(); setStatus(); schedule();
  fill(sh);
}

function openPlayer(id, name) {
  const sh = openSheet("player", id, name);
  render(); setStatus(); schedule();
  fill(sh);
}

function toScores() {
  state.view = "scores";
  render(); setStatus(); schedule();
}

const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
function shiftDay(delta) {
  const base = state.day ? new Date(`${state.day}T12:00:00`) : new Date();
  base.setDate(base.getDate() + delta);
  state.date = ymd(base);
  state.view = "scores";
  load();
}
function goToday() { state.date = null; state.view = "scores"; load(); }

// ───────────── wiring ─────────────
$("prev").addEventListener("click", () => shiftDay(-1));
$("next").addEventListener("click", () => shiftDay(1));
$("today").addEventListener("click", goToday);
$("refresh").addEventListener("click", () => load());
$("scoring").addEventListener("change", (e) => { state.scoringOnly = e.target.checked; render(); });
$("hidesubs").addEventListener("change", (e) => { state.hideSubs = e.target.checked; render(); });
$("period").addEventListener("change", (e) => { state.period = Number(e.target.value); render(); });
document.addEventListener("keydown", (e) => {
  if (e.altKey && !e.ctrlKey && !e.metaKey) {
    const hit = TOP.find(([, label, m]) => e.code === `Key${label[m].toUpperCase()}`);
    if (hit) {
      e.preventDefault();
      $("menu").querySelector(`[data-top="${hit[0]}"]`).click();
    }
    return;
  }
  if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
  if (e.key === "ArrowLeft" && state.view === "scores") shiftDay(-1);
  else if (e.key === "ArrowRight" && state.view === "scores") shiftDay(1);
  else if (e.key === "Backspace" && state.view !== "scores") toScores();
  else if (e.key.toLowerCase() === "t") goToday();
  else if (e.key.toLowerCase() === "r") load();
});

const version = chrome.runtime?.getManifest?.().version || "1.0.0";
function applyLang() {
  document.documentElement.lang = getLang();
  document.title = L("app");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = L(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = L(el.dataset.i18nTitle); });
  $("about").textContent = `${L("app")} ${version} · © 2026 Jor`;
}

// Firefox lets people turn off an extension's site access; without ESPN there is nothing to show,
// so ask for it back (the request has to come from a click).
const ORIGINS = chrome.runtime?.getManifest?.().host_permissions || [];
async function hasAccess() {
  try { return !chrome.permissions || await chrome.permissions.contains({ origins: ORIGINS }); } catch { return true; }
}
function askAccess() {
  $("view").innerHTML = `<div class="perm"><p>${esc(L("permNeeded"))}</p><button id="grant">${esc(L("permGrant"))}</button></div>`;
  $("grant").addEventListener("click", async () => {
    if (await chrome.permissions.request({ origins: ORIGINS }).catch(() => false)) location.reload();
  });
}

(async function init() {
  state.settings = await getSettings();
  setLang(state.settings.lang);
  applyLang();
  if (!(await hasAccess())) return askAccess();
  const { scoreboard } = await chrome.storage.session.get("scoreboard").catch(() => ({}));
  if (scoreboard?.games) {
    state.games = scoreboard.games;
    state.day = scoreboard.day;
    render();
  }
  load();
})();
