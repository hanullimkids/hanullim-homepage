# 한울림교회 새 홈페이지 (hanullim-homepage)

GitHub Pages로 운영하는 정적 사이트입니다. 빌드 도구 없이 HTML·CSS·JS 파일을 그대로 올립니다.
관리자: 차유미 목사 (한국어로 대화, 쉬운 말로 설명)

## 구조
- 페이지: 저장소 맨 위의 `*.html` (index, about, vision, worship, wednesday, choir, next, news, bulletins, columns, resources, gallery, sermons, videos, offering 등)
- 공통 스타일·스크립트: `v2.css`, `v2.js` — 모든 html이 `?v=날짜` 붙여서 불러옴. 고치면 모든 html의 `?v=` 값을 새로 바꿔 캐시를 비울 것
- 사진: `photos/` (영어·숫자·`-`만 쓴 파일 이름)
- 주보·칼럼: `columns/archive.json`(2014–2021 수작업), `tools/build-bulletins.mjs`가 주보 PDF에서 `columns/all.json`, `index.json`을 만듦 (bulletin-bot)
- 갤러리: `gallery/albums.json`에 구글 포토 공유 링크 → `tools/build-gallery.mjs`가 매일 빌드 (gallery-bot)
- 찬양 녹음: `praise/choir.json`, `praise/wednesday.json`
- 교회 일정: `events.json`(연간 계획, 손으로 고침) + 최근 주보의 교회 일정(자동) → 메인 '한 주의 리듬'과 `calendar.html`. 형식 `{date, end?, title, time?, place?, instead?}`, `instead: true`는 그날 정기 모임을 대신함. 매달 마지막 수요일 수요찬양예배는 자동. 고친 뒤 `node tools/events.test.mjs`

## 꼭 지킬 것
- 브랜드: 공식 로고(한울림로고2020)만 쓰고 새로 그리지 말 것. 글꼴 Hahmlet + Noto Sans KR. 색은 v2.css의 변수 그대로.
- 메인 첫 화면의 리듬(울림) 막대 그대로 둘 것.
- 사용자가 일부러 넣은 디자인: 가치 옆 01–05 번호, 바로가기 카드의 화살표(→), 카드 hover 움직임, 스크롤하면 떠오르는 효과. 임의로 빼지 말 것.
- 사용자가 GitHub에서 직접 고친 내용(예: "목장 공동체")을 덮어쓰지 말 것. 작업 전에 항상 `git pull`.
- 공개 저장소이므로 교인 명단, 연락처, 헌금 내역, 기도제목 같은 개인정보를 올리지 말 것.
- 아이 사진은 부모 동의가 있는 것만, 아이 이름은 공개하지 말 것.
- 선교지·선교사 이름(T국, TB, NK, 중국인 선교, "공안" 등)은 공개 페이지에 쓰지 말 것.
- 저작권: 워터마크 있는 사진 금지, 찬양 녹음은 허락받은 것만. CCLI 라이선스 22455517, 스트리밍 22455490.
- 디자인을 바꿀 때는 frontend-design 스킬을 먼저 불러와 AI가 만든 것 같지 않게.

## 확인
- 고친 뒤 `python3 -m http.server`로 띄워 데스크톱·모바일 화면을 직접 확인하고 올릴 것.
- 커밋 메시지는 한국어로 무엇을 바꿨는지 짧게.
