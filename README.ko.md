<p align="center">
  <img src="extension/icons/icon128.png" width="96" alt="Spreadsheet Hoop 아이콘">
</p>

<h1 align="center">Spreadsheet Hoop</h1>

<p align="center">
  엑셀 시트처럼 생긴 크롬 팝업으로 보는 NBA 점수, 박스스코어, 플레이별 기록.
  <br>
  <a href="https://jojorabbit21.github.io/Spreadsheet-Hoop/?lang=ko">홈페이지</a> · <a href="README.md">English</a>
</p>

<p align="center">
  <img src="docs/screenshots/ko-games.png" width="270" alt="Games 시트">
  <img src="docs/screenshots/ko-game.png" width="270" alt="경기 시트와 박스스코어">
  <img src="docs/screenshots/ko-team.png" width="270" alt="팀 시트">
</p>

## 기능

- **Games**: 그날의 모든 경기를 전적, 점수, 상태와 함께 보여줍니다. 진행 중인 경기는 쿼터와 남은 시간이 빨간색으로 나오고, ◀ ▶로 다른 날짜를 볼 수 있습니다.
- **경기 전**: 경기 시트가 프리뷰로 바뀝니다. 승리 확률, 시즌 맞대결, 두 팀 기록 비교, 팀 리더, 부상자 명단(부상 부위·복귀 예정일), 양 팀 선수의 시즌 평균, 양 팀 최근 5경기를 보여줍니다.
- **경기 시트**: 쿼터별 점수, 선발·벤치로 나눈 박스스코어(MIN, PTS, REB, AST, FG, 3PT, FT, STL, BLK, TO, PF, TS%, +/-), 팀 성공률, 그 아래 전체 PbP(플레이별 기록)를 보여줍니다.
  - PbP는 득점 플레이만 보거나 쿼터별로 거를 수 있고, 시간순·역순으로 정렬할 수 있습니다.
  - 라이브 경기에서는 코트에 있는 다섯 명에 ●가 붙습니다. 직전 새로고침 이후 바뀐 기록은 색으로 표시됩니다. 좋은 변화는 초록, 나쁜 변화는 빨강, 출전시간 같은 중립 변화는 노랑입니다.
- **팀 시트**: 성적, 홈/원정 성적, 디비전 순위, 연승·연패, 평균 득실, 다음 경기, 최근 5경기, 부상 상태가 포함된 로스터를 보여줍니다. 로스터는 헤더를 눌러 정렬할 수 있습니다.
- **선수 시트**: 프로필, 이번 시즌·플레이오프·통산 평균(TS% 포함), 최근 5경기 기록을 보여줍니다.
- **Standings**: 동·서부 순위를 승패, 승률, 승차, 최근 10경기, 연속, 홈·원정 성적과 함께 보여줍니다.
- **응원 팀**: Games 맨 위에 고정되고, 툴바 배지에 점수 차가 표시됩니다. 경기 시작, 접전(4쿼터 2분 이내·5점 차 이내), 경기 종료 알림을 켤 수 있습니다.
- **통합 문서 같은 시트**: 연 경기·팀·선수는 아래쪽 시트 탭으로 쌓입니다(최대 10개).
- **한국어·영어 지원**: Settings에서 바꿀 수 있고, 처음에는 브라우저 언어를 따릅니다.

모든 것이 브라우저 안에서 동작합니다. 서버도, 계정도 없고, 데이터를 수집하지 않습니다.

## 설치

**[크롬 웹스토어에서 설치하기](https://chromewebstore.google.com/detail/jcidipbpgdolodpblhajmiblfailmcdh)**. 엣지, 웨일 등 다른 크로미움 브라우저도 같은 페이지에서 설치합니다(엣지는 처음 한 번 **다른 스토어의 확장 허용**을 눌러야 합니다).

파이어폭스(140 이상)에서도 동작하지만 아직 파이어폭스 스토어 버전은 없습니다. 소스에서 직접 설치하려면:

1. 이 저장소를 클론하거나 다운로드합니다.
2. 크롬·엣지·웨일: `chrome://extensions`(`edge://extensions`, `whale://extensions`)를 열고 **개발자 모드**를 켠 뒤, **압축해제된 확장 프로그램을 로드합니다**를 눌러 `extension` 폴더를 선택합니다.
3. 파이어폭스: `about:debugging#/runtime/this-firefox`를 열고 **임시 부가 기능 로드…**를 눌러 `extension/manifest.json`을 선택합니다(파이어폭스를 다시 시작하면 사라집니다).
4. 툴바에 Spreadsheet Hoop을 고정합니다.

## 단축키

| 키 | 기능 |
|---|---|
| `Alt`+`Shift`+`N` | 어디서든 팝업 열기 |
| `←` `→` | 이전 / 다음 날짜 |
| `T` | 오늘 |
| `R` | 새로고침 |
| `Alt`+`G` / `S` / `T` | Games / Standings / Settings |
| `⌫` | Games 시트로 |

## 개발

빌드 과정이 없습니다. 확장 프로그램은 `extension/` 안의 순수 자바스크립트 모듈입니다.

```
extension/
├── manifest.json     # Manifest V3
├── popup.html/.css/.js
├── api.js            # ESPN 요청과 파싱
├── background.js     # 툴바 배지와 알림
├── i18n.js           # 한국어 / 영어 UI 문구
├── _locales/         # 언어별 스토어 이름·설명
└── preview.html      # 개발용: 팝업을 일반 탭에서 열기
```

확장을 다시 로드하지 않고 팝업을 고치려면, 폴더를 로컬 서버로 띄우고 미리보기 페이지를 여세요. 미리보기 페이지가 `chrome.*` API를 대신합니다.

```bash
python3 -m http.server 8765 --directory extension
```

그다음 <http://localhost:8765/preview.html>을 엽니다.

크롬 웹스토어용 zip은 다음 명령으로 만듭니다. 결과물은 `release/`에 생깁니다.

```bash
./scripts/build-zip.sh
```

스토어 등록 메모(권한 사유, 개인정보)는 [docs/STORE.md](docs/STORE.md)에 있습니다.

## 데이터와 고지

데이터는 ESPN의 공개(비공식 문서) API([espn.com/nba](https://www.espn.com/nba/))에서 가져옵니다. 예고 없이 바뀌거나 막힐 수 있습니다.

Spreadsheet Hoop은 비공식 프로젝트이며, ESPN, NBA 및 각 구단과 제휴하거나 승인·후원을 받지 않았습니다. 경기 기록, 선수 정보, 팀 이름의 권리는 각 권리자에게 있습니다.

## 라이선스

[MIT](LICENSE) © 2026 Jor
