# Spreadsheet Hoop — 설치·스토어 등록 메모

## 지금 바로 써보기 (개발자 모드)

1. 크롬 주소창에 `chrome://extensions` (엣지: `edge://extensions`, 웨일: `whale://extensions`)
2. 오른쪽 위 **개발자 모드** 켜기
3. **압축해제된 확장 프로그램을 로드합니다** → 이 저장소의 `extension` 폴더 선택
4. 툴바 퍼즐 아이콘 → Spreadsheet Hoop **고정(📌)**
5. `Alt+Shift+N`으로 어디서든 열기

## 업로드용 zip 만들기

```bash
./scripts/build-zip.sh
```

`release/spreadsheet-hoop-<버전>.zip`이 만들어집니다 (버전은 `extension/manifest.json`에서 읽음).
`preview.html`(개발용 미리보기)은 zip에 넣지 않습니다.

## 다른 브라우저 스토어

같은 zip 하나로 모든 스토어에 올릴 수 있습니다. 매니페스트에 크롬용 `background.service_worker`와 파이어폭스용 `background.scripts`, `browser_specific_settings.gecko`가 함께 들어 있습니다.

| 브라우저 | 스토어 | 비용 | 메모 |
|---|---|---|---|
| 파이어폭스 | https://addons.mozilla.org/developers/ | 무료 | 최소 버전 140. 데이터 수집 항목은 매니페스트에 `none`으로 선언되어 있음. 제출 전 `npx web-ext lint --source-dir extension`으로 확인 |
| 엣지 | https://partner.microsoft.com/dashboard/microsoftedge/overview | 무료 | 크롬 웹스토어 등록 문구·이미지를 그대로 사용 |
| 웨일 | https://store.whale.naver.com/ (개발자 센터) | 무료 | 웨일은 크롬 웹스토어 확장도 설치할 수 있음 |

스토어가 공개되면 `site/stores.js`의 `STORES`에 각 주소를 넣으면 홈페이지 버튼이 켜집니다.

## Chrome 웹 스토어 등록

- 개발자 등록비 $5 (1회), 심사 보통 1~3일
- 이름·설명은 `extension/_locales/{ko,en}/messages.json`에서 브라우저 언어에 맞춰 표시됨

### 등록 이미지 (`docs/store/`)

| 항목 | 파일 | 규격 |
|---|---|---|
| 스크린샷 (영어 등록 정보) | `en-1-games.png` ~ `en-5-standings.png` | 1280×800, 5장 |
| 스크린샷 (한국어 등록 정보) | `ko-1-games.png` ~ `ko-5-standings.png` | 1280×800, 5장 |
| 작은 프로모션 타일 | `en-promo-440x280.png` / `ko-promo-440x280.png` | 440×280 |
| 스토어 아이콘 | `extension/icons/icon128.png` | 128×128 |

### 상세 설명 (영어)

```
NBA scores, box scores and play-by-play in a popup that looks like a spreadsheet.

• Games: every game of the day with records, scores and live status. Browse other days with ◀ ▶.
• Game sheet: quarter scores, a full box score (MIN, PTS, REB, AST, FG, 3PT, FT, STL, BLK, TO, PF, TS%, +/-) and the play-by-play. During live games, the players on the floor are marked and new stats are highlighted.
• Before tip-off: win probability, season series, team comparison, injury report and season averages for both rosters.
• Team, player and standings sheets, opened as tabs like a workbook.
• Favorite team: its score margin on the toolbar badge, with optional alerts for tip-off, clutch time and the final.
• Korean and English.

No account, no server and no data collection. Data comes from ESPN's public API.
Spreadsheet Hoop is an unofficial project and is not affiliated with ESPN, the NBA or any team.
```

### 상세 설명 (한국어)

```
엑셀 시트처럼 생긴 팝업으로 보는 NBA 점수, 박스스코어, 플레이별 기록.

• Games: 그날의 모든 경기를 전적, 점수, 진행 상황과 함께 보여줍니다. ◀ ▶로 다른 날짜를 볼 수 있습니다.
• 경기 시트: 쿼터별 점수, 박스스코어(MIN, PTS, REB, AST, FG, 3PT, FT, STL, BLK, TO, PF, TS%, +/-), 플레이별 기록. 라이브 경기에서는 코트 위 선수와 방금 바뀐 기록이 표시됩니다.
• 경기 전: 승리 확률, 시즌 맞대결, 두 팀 기록 비교, 부상자 명단, 양 팀 선수의 시즌 평균.
• 팀·선수·순위 시트를 통합 문서처럼 탭으로 열 수 있습니다.
• 응원 팀: 툴바 배지에 점수 차를 표시하고, 경기 시작·접전·종료 알림을 받을 수 있습니다.
• 한국어·영어 지원.

계정도, 서버도 없고 데이터를 수집하지 않습니다. 데이터는 ESPN의 공개 API에서 가져옵니다.
Spreadsheet Hoop은 비공식 프로젝트이며 ESPN, NBA 및 각 구단과 관련이 없습니다.
```

- 카테고리: 라이프스타일 > 엔터테인먼트 (Lifestyle > Entertainment). 스토어에 스포츠 카테고리는 따로 없음
- 홈페이지 URL: https://jojorabbit21.github.io/Spreadsheet-Hoop/
- 개인정보 처리방침 URL: https://jojorabbit21.github.io/Spreadsheet-Hoop/privacy.html

### 단일 목적

NBA 경기 점수와 기록을 스프레드시트 모양의 팝업으로 보여줌.

### 권한 사유 (스토어 양식에 그대로 사용)

| 권한 | 사유 |
|---|---|
| `alarms` | 경기 중 30초마다 점수를 갱신해 툴바 배지를 업데이트 |
| `storage` | 언어, 응원 팀, 알림 설정 저장 |
| `notifications` | 응원 팀 경기의 시작·접전·종료 알림 |
| host `site.api.espn.com` | 경기 점수·박스스코어·순위·팀 일정 조회 (읽기 전용) |
| host `site.web.api.espn.com` | 선수 프로필·시즌 기록 조회 (읽기 전용) |
| host `sports.core.api.espn.com` | 경기 전 시트의 선수별 시즌 평균 조회 (읽기 전용) |

### 개인정보

- 개인 데이터를 수집·전송하지 않음. 설정은 사용자의 브라우저 동기화 저장소에만 저장.
- 원격 코드 사용 안 함.

### 이름·상표 주의

- 이름과 아이콘에 "NBA", 팀 로고, 리그 로고를 쓰지 않았습니다 (상표 사칭으로 심사 거절될 수 있음).
- 설명문에서 "NBA 경기 점수"처럼 서술적으로 언급하는 정도는 일반적으로 허용됩니다.
- 스토어 설명에도 ESPN·NBA와 무관한 비공식 앱이라는 문장을 넣는 것이 안전합니다.
