// UI strings, Korean and English. t(key, ...args): a string, or a function of args.
const ordinal = (n) => `${n}${["st", "nd", "rd"][((n + 90) % 100 - 10) % 10 - 1] || "th"}`;
const DIV_KO = { Atlantic: "애틀랜틱", Central: "센트럴", Southeast: "사우스이스트", Northwest: "노스웨스트", Pacific: "퍼시픽", Southwest: "사우스웨스트" };
const POS_KO = { Guard: "가드", Forward: "포워드", Center: "센터" };

const STR = {
  ko: {
    app: "Spreadsheet Hoop",
    // static chrome
    filename: "Spreadsheet_Hoop.xlsx", saved: "저장됨", calculating: "계산 중…",
    prevDay: "이전 날짜 (←)", nextDay: "다음 날짜 (→)", today: "오늘", todayKey: "오늘 (T)", refreshKey: "새로고침 (R)",
    scoringOnly: "득점만", scoringTitle: "득점 플레이만", hideSubs: "교체 숨김", hideSubsTitle: "교체 기록 숨기기", quarter: "쿼터",
    // common
    team: "팀", score: "점수", status: "상태", player: "선수", total: "합계", final: "종료", timeout: "Timeout",
    loading: "불러오는 중…", permNeeded: "ESPN에서 점수를 가져오려면 데이터 접근 권한이 필요합니다.", permGrant: "접근 허용", loadFailed: "불러오지 못함", noGames: "경기 없음", noPlays: "기록 없음",
    sort: "정렬", sortToggle: "정렬 바꾸기", time: "시간", play: "플레이",
    starters: "선발", bench: "벤치", onCourt: "코트 위",
    all: "전체", quarterN: (p) => `${p}쿼터`, scoringArg: "득점",
    // pre-game
    matchup: "매치업", winProb: "승리 확률", series: "시즌 맞대결", l10: "최근 10경기", ppg: "평균 득점", oppg: "평균 실점",
    leaders: "팀 리더", injuries: "부상자 명단", injury: "부상", ret: "복귀", noInjuries: "부상자 없음", last5: "최근 5경기",
    // standings
    standings: "NBA 순위", East: "동부", West: "서부", streak: "연속", home: "홈", road: "원정",
    // team
    record: "성적", recordVal: (w, l, p) => `${w}-${l} (승률 ${p})`, homeRoad: "홈 / 원정",
    rank: "순위", divRank: (div, n) => `${DIV_KO[div] || div} 디비전 ${n}위`,
    streakVal: (win, n) => (win ? `${n}연승` : `${n}연패`), avgPts: "평균 득실",
    nextGame: "다음 경기", liveNow: "진행 중", recent: "최근 경기", opp: "상대", result: "결과",
    pos: "포지션", height: "키", age: "나이", espnTeam: "ESPN 팀 페이지 열기 ↗",
    // player
    position: "포지션", posVal: (s) => s.replace(/Guard|Forward|Center/g, (w) => POS_KO[w]),
    body: "신체", ageVal: (n) => `${n}세`, draft: "드래프트",
    draftVal: (y, r, p) => `${y} ${r}라운드 ${p}순위`, undrafted: "언드래프티",
    college: "대학", exp: "경력", expVal: (n) => `${n}년차`,
    seasonAvg: "시즌 평균", thisSeason: "이번 시즌", playoffs: "플레이오프", career: "통산",
    espnPlayer: "ESPN 선수 페이지 열기 ↗",
    // settings
    setting: "설정", value: "값", language: "언어", favTeam: "응원 팀", none: "(없음)",
    nStart: "알림: 경기 시작", nClutch: "알림: 접전 (2분·5점 이내)", nFinal: "알림: 경기 종료", nAll: "모든 경기 알림",
    favNote: "응원 팀은 맨 위 고정 · 아이콘 배지에 점수 차",
    shortcut: "단축키", action: "기능", prevNext: "이전 / 다음 날짜", refresh: "새로고침",
    toGames: "Games 시트로", openAnywhere: "어디서든 열기",
    disclaimer1: (link) => `데이터 출처: ESPN 공개 API (${link}). Spreadsheet Hoop은 ESPN, NBA와 제휴하거나 승인받지 않은 비공식 앱입니다.`,
    disclaimer2: "경기 기록·선수 정보의 권리는 ESPN과 NBA 및 각 구단에 있습니다.",
    // tabs + status bar
    closeSheet: "시트 닫기", tabsHint: "경기·팀·선수를 열면 여기에 시트가 추가됩니다",
    ready: "준비", updated: "업데이트", gamesLive: (n, l) => `${n}경기 · 진행 ${l}`, gameNotFound: "경기를 찾지 못함",
    // notifications (background)
    nTipoff: (m) => `경기 시작: ${m}`, nClutchTitle: (l) => `접전 · ${l}`, nFinalTitle: (l) => `종료 · ${l}`,
    nWin: (name) => `${name} 승리`,
  },
  en: {
    app: "Spreadsheet Hoop",
    filename: "Spreadsheet_Hoop.xlsx", saved: "Saved", calculating: "Calculating…",
    prevDay: "Previous day (←)", nextDay: "Next day (→)", today: "Today", todayKey: "Today (T)", refreshKey: "Refresh (R)",
    scoringOnly: "Scoring only", scoringTitle: "Scoring plays only", hideSubs: "No subs", hideSubsTitle: "Hide substitutions", quarter: "Quarter",
    team: "Team", score: "Score", status: "Status", player: "Player", total: "Total", final: "Final", timeout: "Timeout",
    loading: "Loading…", permNeeded: "Spreadsheet Hoop needs access to ESPN to load scores.", permGrant: "Allow access", loadFailed: "Failed to load", noGames: "No games", noPlays: "No plays",
    sort: "Sort", sortToggle: "Toggle order", time: "Time", play: "Play",
    starters: "Starters", bench: "Bench", onCourt: "On the floor",
    all: "All", quarterN: (p) => `Q${p}`, scoringArg: "Scoring",
    matchup: "Matchup", winProb: "Win prob.", series: "Series", l10: "Last 10", ppg: "PPG", oppg: "Opp PPG",
    leaders: "Leaders", injuries: "Injury report", injury: "Injury", ret: "Back", noInjuries: "No injuries", last5: "Last 5",
    standings: "NBA Standings", East: "East", West: "West", streak: "Strk", home: "Home", road: "Road",
    record: "Record", recordVal: (w, l, p) => `${w}-${l} (${p})`, homeRoad: "Home / Road",
    rank: "Standing", divRank: (div, n) => `${ordinal(n)} in ${div} Division`,
    streakVal: (win, n) => (win ? `Won ${n}` : `Lost ${n}`), avgPts: "Avg PF / PA",
    nextGame: "Next game", liveNow: "Live", recent: "Recent", opp: "Opp", result: "Result",
    pos: "Pos", height: "Ht", age: "Age", espnTeam: "Open team page on ESPN ↗",
    position: "Position", posVal: (s) => s,
    body: "Size", ageVal: (n) => `${n}`, draft: "Draft",
    draftVal: (y, r, p) => `${y} Rd ${r}, Pick ${p}`, undrafted: "Undrafted",
    college: "College", exp: "Exp", expVal: (n) => `${ordinal(Number(n))} season`,
    seasonAvg: "Averages", thisSeason: "Season", playoffs: "Playoffs", career: "Career",
    espnPlayer: "Open player page on ESPN ↗",
    setting: "Setting", value: "Value", language: "Language", favTeam: "Favorite team", none: "(none)",
    nStart: "Alert: tip-off", nClutch: "Alert: clutch (2m · 5pt)", nFinal: "Alert: final", nAll: "Alerts for all games",
    favNote: "Favorite pinned to top · margin on icon badge",
    shortcut: "Shortcut", action: "Action", prevNext: "Previous / next day", refresh: "Refresh",
    toGames: "Back to Games", openAnywhere: "Open from anywhere",
    disclaimer1: (link) => `Data: ESPN public API (${link}). Spreadsheet Hoop is an unofficial app, not affiliated with or endorsed by ESPN or the NBA.`,
    disclaimer2: "Rights to game data and player information belong to ESPN, the NBA and its teams.",
    closeSheet: "Close sheet", tabsHint: "Open a game, team or player to add a sheet here",
    ready: "Ready", updated: "Updated", gamesLive: (n, l) => `${n} games · ${l} live`, gameNotFound: "Game not found",
    nTipoff: (m) => `Tip-off: ${m}`, nClutchTitle: (l) => `Clutch time · ${l}`, nFinalTitle: (l) => `Final · ${l}`,
    nWin: (name) => `${name} win`,
  },
};

export const LANGS = [["ko", "한국어"], ["en", "English"]];
let lang = "ko";

// "" (not chosen yet) follows the browser language
export function resolveLang(pref) {
  if (STR[pref]) return pref;
  return /^ko/i.test(globalThis.navigator?.language || "") ? "ko" : "en";
}
export function setLang(pref) { lang = resolveLang(pref); return lang; }
export function getLang() { return lang; }
export const locale = () => (lang === "ko" ? "ko-KR" : "en-US");   // for dates and times

export function t(key, ...args) {
  const v = STR[lang][key] ?? STR.ko[key] ?? key;
  return typeof v === "function" ? v(...args) : v;
}
