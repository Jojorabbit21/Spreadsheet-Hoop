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

## 업데이트 배포

`git push`만으로는 사용자 확장 프로그램이 바뀌지 않습니다. 스토어에 새 zip을 올려 심사를 통과해야, 사용자 브라우저가 몇 시간 안에 자동으로 업데이트합니다. 설정(`storage.sync`)은 그대로 유지됩니다.

### 버전 번호 (`주.부.수`)

| 바꾼 것 | 올리는 자리 | 예 |
|---|---|---|
| 버그 수정, 문구 수정 | 마지막 | 1.0.0 → 1.0.1 |
| 새 기능 | 가운데 | 1.0.1 → 1.1.0 |
| 큰 변화 (권한 추가, 설정 초기화 등) | 첫 자리 | 1.4.2 → 2.0.0 |

평소 커밋에서는 버전을 건드리지 않고, 스토어에 올릴 때만 올립니다. 바뀐 내용은 그때그때 `CHANGELOG.md`의 `[Unreleased]` 아래에 적어 둡니다.

### 순서

1. 개발자 모드로 `extension` 폴더를 다시 로드해 직접 써 보기 (스토어에는 롤백이 없음)
2. `extension/manifest.json`의 `"version"` 올리기
3. `CHANGELOG.md`의 `[Unreleased]`를 `[1.0.1] - 날짜`로 바꾸고, 맨 아래 비교 링크 갱신
4. 커밋 → 태그 → 푸시
   ```bash
   git commit -am "Spreadsheet Hoop 1.0.1"
   git tag v1.0.1
   git push && git push origin v1.0.1
   ```
5. `./scripts/build-zip.sh` → `release/spreadsheet-hoop-1.0.1.zip`
6. 개발자 대시보드 → 항목 → **패키지** → **새 패키지 업로드** → **검토를 위해 제출**
7. (선택) 깃허브 릴리스에 zip 첨부: `gh release create v1.0.1 release/spreadsheet-hoop-1.0.1.zip --title 1.0.1 --notes "…"` (노트에는 CHANGELOG의 해당 버전 내용)

### 주의

- **권한 추가 금지에 가깝게.** `permissions`나 `host_permissions`가 늘면 크롬이 사용자가 승인할 때까지 확장을 꺼 둡니다. 꼭 필요하면 첫 자리 버전을 올리고 설명에 이유를 적습니다.
- **설정 키를 바꾸면 이전 값 옮기기.** `background.js`에서 `chrome.runtime.onInstalled`의 `reason === "update"`일 때 예전 키를 새 키로 옮깁니다.
- 잘못 나간 버전은 되돌릴 수 없으니, 고친 다음 버전을 바로 올립니다.
- 같은 버전 번호로는 다시 업로드할 수 없습니다.

## 배포 범위

**크롬 웹스토어 한 곳만 운영합니다.** 엣지, 웨일, 브레이브, 오페라, 비발디는 크롬 웹스토어에서 바로 설치할 수 있어서 따로 스토어에 올리지 않습니다 (엣지는 처음 한 번 "다른 스토어의 확장 허용"을 눌러야 함). 스토어가 늘면 업데이트 업로드, 심사, 리뷰 응대, 정책 대응이 스토어 수만큼 늘기 때문입니다.

파이어폭스는 Mozilla 스토어(AMO)로만 설치할 수 있어서, 사용자 요청이 생기면 그때 추가합니다. 코드는 이미 파이어폭스에서도 동작하도록 되어 있어(매니페스트에 `background.scripts`와 `browser_specific_settings.gecko`) 아래 메모대로 바로 제출할 수 있습니다.

스토어 주소가 생기면 `site/stores.js`의 `STORES`에 넣으면 홈페이지 버튼이 켜집니다 (`chrome` 하나로 크롬·엣지·웨일 버튼이 모두 켜짐).

홈페이지는 지금 설치 영역에 크롬 항목만 보이고, CTA 위 브라우저 로고 줄도 숨겨 두었습니다. 다시 보이려면 `site/index.html`에서 `.browsers`와 파이어폭스·엣지·웨일 `details`의 `hidden` 속성을 지우면 됩니다. 숨긴 항목으로 가는 링크와 CTA는 자동으로 크롬 항목을 엽니다.

### 나중에: Firefox 부가 기능 (AMO)

- 등록: https://addons.mozilla.org/developers/ → Firefox 계정으로 로그인 → **Submit a New Add-on**
- 비용: 무료. 심사: 자동 검사 후 공개, 이후 사람이 검토할 수 있음
- 배포 방식: **On this site** (AMO에 공개)
- 업로드: 같은 zip. 제출 전 확인: `npx web-ext lint --source-dir extension` (오류 0, 경고 7: 크롬 전용 `service_worker` 무시 안내 1, 이스케이프된 `innerHTML` 6)
- 소스 코드 제출: **아니요**. 빌드·압축·난독화 단계가 없어 zip 안의 파일이 곧 소스입니다.
- 확장 ID `spreadsheet-hoop@jor`, 최소 버전 Firefox 140, 데이터 수집 `none`은 매니페스트에 선언되어 있음

| 항목 | 입력값 |
|---|---|
| Name | Spreadsheet Hoop (매니페스트에서 자동) |
| Summary (250자 이내) | `NBA scores, box scores and play-by-play in a popup that looks like a spreadsheet, with a toolbar badge and alerts for your favorite team.` |
| Description | 크롬 웹스토어 상세 설명(영어) 그대로. 한국어 등록 정보에는 한국어 설명 |
| Categories | Games & Entertainment, Alerts & Updates |
| Support email | 비워도 됨 |
| Support website | https://github.com/Jojorabbit21/Spreadsheet-Hoop/issues |
| Homepage | https://jojorabbit21.github.io/Spreadsheet-Hoop/ |
| License | MIT License |
| Privacy policy | **있음**: 처리방침 페이지 내용을 붙여 넣기 (https://jojorabbit21.github.io/Spreadsheet-Hoop/privacy.html) |
| Screenshots | `docs/store/en-1-games.png` ~ `en-5-standings.png` |

검토자 메모(Notes to Reviewer):

```
No build step: the files in the package are the source (also at https://github.com/Jojorabbit21/Spreadsheet-Hoop).
The extension only reads public sports data from ESPN (site.api.espn.com, site.web.api.espn.com, sports.core.api.espn.com) and stores user settings in storage.sync.
The innerHTML warnings are for spreadsheet tables built from ESPN data; text from ESPN is escaped with the esc() helper (popup.js, top of file) before it is inserted.
To test: open the popup, click any game to see the box score and play-by-play, and pick a favorite team in Settings to see the toolbar badge.
```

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
