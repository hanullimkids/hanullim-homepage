# 한울림교회 홈페이지

정적 HTML/CSS 사이트입니다. 서버나 빌드 없이 GitHub Pages에 그대로 올릴 수 있습니다.

## 주보 올리기 (매주)

1. GitHub에서 `bulletins` 폴더를 엽니다.
2. **Add file → Upload files**를 누르고 주보 PDF를 끌어다 놓습니다. 파일 이름에 날짜를 넣어 주세요. 예: `2026-12-20.pdf`
3. **Commit changes**를 누릅니다.

1~2분 뒤 홈페이지의 "이번 주 주보"와 `bulletins.html`(주보 모아보기)이 자동으로 바뀝니다.
2026년 1월~12월 13일 주보 49개는 기존 사이트(hanullim.org)의 파일을 가리키도록 `bulletins/archive.json`에 들어 있습니다.

## 파일

- `index.html` 홈페이지, `bulletins.html` 주보 모아보기
- `photos/` 교회 사진 (원본: 교회 공유 드라이브)
- `assets/` 디자인 시스템 (tasteskill 키트)
- `tools/build-bulletins.mjs`, `.github/workflows/bulletins.yml` 주보 목록 자동 생성
