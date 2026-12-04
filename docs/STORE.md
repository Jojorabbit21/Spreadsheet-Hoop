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

## Chrome 웹 스토어 등록

- 개발자 등록비 $5 (1회), 심사 보통 1~3일
- 엣지 애드온 스토어(무료)에도 같은 zip으로 등록 가능
- 이름·설명은 `extension/_locales/{ko,en}/messages.json`에서 브라우저 언어에 맞춰 표시됨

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
