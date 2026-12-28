# 작업 규칙

- 꼬마 식당(`bistro/`)을 고칠 때마다 작업 브랜치와 `main`에 같이 올린다.
- 올리기 전에 항상 모바일과 PC를 둘 다 점검한다. UI 겹침, 글씨 겹침과 잘림, 잘 안 보이는 화면을 찾는다.
  1. 저장소 맨 위에서 `python3 -m http.server 8123`
  2. `node bistro/check-ui.js 그림폴더` (느리면 `ONLY=작은폰,폰`처럼 크기를 나눠 동시에 돌린다)
  3. 찍힌 그림도 눈으로 확인한다.
- 새 화면을 만들면 `bistro/check-ui.js`에도 넣는다.
- 파일을 고치면 `bistro/sw.js`의 `N`과 `bistro/index.html`의 `?v=`를 같이 올린다.
- 버전을 올릴 때 `bistro/ui.js`의 `NOTES`(패치 창에 보이는 바뀐 점)도 고친다.
