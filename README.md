# 한울림교회 홈페이지

정적 HTML/CSS 사이트입니다. 서버나 빌드 없이 GitHub Pages에 그대로 올릴 수 있습니다.

## 주보 올리기 (매주)

1. GitHub에서 `bulletins` 폴더를 엽니다.
2. **Add file → Upload files**를 누르고 주보 PDF를 끌어다 놓습니다. 파일 이름에 날짜를 넣어 주세요. 예: `2026-12-20.pdf`
3. **Commit changes**를 누릅니다.

1~2분 뒤 홈페이지의 "이번 주 주보"와 `bulletins.html`(주보 모아보기)이 자동으로 바뀝니다.
2026년 1월~12월 13일 주보 49개는 기존 사이트(hanullim.org)의 파일을 가리키도록 `bulletins/archive.json`에 들어 있습니다.

## 사진 앨범 올리기 (갤러리)

사진 파일은 구글 포토에 그대로 두고, 홈페이지에는 앨범 링크만 적습니다. (`v2/gallery.html`)

1. 구글 포토에서 앨범을 열고 **공유 → 링크 만들기**를 눌러 링크를 복사합니다.
2. GitHub에서 `gallery/albums.json`을 열고 연필(수정) 버튼을 누릅니다.
3. 맨 위 `[` 다음 줄에 한 줄을 넣습니다. 앨범이 여럿이면 줄 끝에 쉼표(,)를 붙입니다.

```json
[
  { "link": "https://photos.app.goo.gl/여기에링크", "title": "성탄 축하 예배", "date": "2026-12-25", "place": "본당" },
  { "link": "https://photos.app.goo.gl/다른링크" }
]
```

4. **Commit changes**를 누릅니다. 1~2분 뒤 갤러리에 앨범이 생깁니다.

- `link`만 있어도 됩니다. 제목·날짜를 비우면 앨범 이름에서 가져옵니다. 앨범 이름을 `2026.12.25 성탄 축하 예배 @ 본당`처럼 지으면 날짜·제목·장소가 알아서 나뉩니다.
- `"cover": 3` 갤러리에 보이는 3번째 사진을 표지로 씁니다.
- `"hide": [5, 12]` 5번째, 12번째 사진을 홈페이지에서 뺍니다.
- 구글 포토 앨범에 사진을 더 넣으면 다음 날 아침(매일 1번)에 홈페이지에도 반영됩니다. 바로 반영하려면 Actions → Update photo gallery → Run workflow.
- 앨범을 지우려면 그 줄을 지웁니다.
- 링크로 공유한 앨범은 링크를 아는 누구나 볼 수 있습니다. 아이들 얼굴이 나온 사진은 올리기 전에 꼭 확인해 주세요.

## 파일

- `index.html` 홈페이지, `bulletins.html` 주보 모아보기
- `photos/` 교회 사진 (원본: 교회 공유 드라이브)
- `assets/` 디자인 시스템 (tasteskill 키트)
- `tools/build-bulletins.mjs`, `.github/workflows/bulletins.yml` 주보 목록 자동 생성
- `gallery/albums.json` 앨범 링크 목록, `tools/build-gallery.mjs`, `.github/workflows/gallery.yml` 구글 포토 공유 앨범 → `gallery/index.json`, `gallery/albums/*.json` 자동 생성
