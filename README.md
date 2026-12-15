# 오윤식 포트폴리오

광고 디자인 6년 + 웹 퍼블리싱 4년. 안내 캐릭터 **윤이**가 스크롤 경로를 따라 날아다니며 작업물을 소개하는 포트폴리오 사이트입니다.

> **English** — A single-page portfolio built with plain HTML, CSS and JavaScript (no framework, no build step).
> A mascot flies along a curved path as you scroll, and reacts to the section you're in.

## 특징

- **빌드 없음** — 프레임워크·번들러 없이 HTML/CSS/JS만 사용. `index.html`을 열면 바로 동작합니다.
- **스크롤 연동 캐릭터** — 스크롤 진행도에 따라 경로를 따라 이동하고, 섹션마다 대사가 바뀌며, 눈동자가 마우스를 따라갑니다.
- **광고 디자인 갤러리** — 탭 전환(탭당 6개), 상세페이지 '더보기', 메이슨리 레이아웃, 라이트박스, `loading="lazy"`.
- **접근성** — `prefers-reduced-motion` 을 존중하고(애니메이션 끔), 이미지에 `alt`, 외부 링크에 `rel="noopener"`.
- **반응형** — 820px 이하에서 카드가 1열로, 말풍선은 하단 고정으로 바뀝니다.

## 폴더 구조

```
portfolio/
├─ index.html            # 마크업만 (스타일·스크립트는 외부 파일)
├─ css/
│  ├─ base.css           # 변수, 리셋, 공통 타이포, 스크롤 등장
│  ├─ layout.css         # 네비, 히어로, 마키, 작업 방식, 연락, 푸터
│  ├─ components.css     # 웹 작업물 카드, 갤러리, 라이트박스
│  └─ guide.css          # 캐릭터, 말풍선, 비행 경로
├─ js/
│  ├─ util.js            # 공용 헬퍼 ($, calm)
│  ├─ guide.js           # 캐릭터: 대사 · 비행 경로 · 눈동자/깜빡임
│  ├─ gallery.js         # 갤러리 탭 · 라이트박스
│  └─ reveal.js          # 스크롤 등장 효과
├─ data/
│  └─ gallery.js         # 갤러리 이미지 목록 (여기만 고치면 됨)
└─ assets/images/design/
   ├─ banner/            # 배너
   ├─ main/              # 메인 비주얼
   └─ detail/            # 상세페이지
```

## 동작 원리 (캐릭터 비행 경로)

스크롤 진행도 `p ∈ [0, 1]` 에 대해 캐릭터의 가로 위치는 `x(p) = 0.5 + A·cos(5πp)` 로 좌우로 굽이치고,
세로는 화면의 58% 높이에 고정됩니다. 배경 SVG 경로는 문서 전체 높이에 그려지고 `y` 가 `p` 에 선형이라,
스크롤하면 길이 캐릭터 아래로 지나가는 것처럼 보입니다. 문서 높이가 바뀌면(이미지 로딩 등) `ResizeObserver` 로 경로를 다시 계산합니다.
자세한 코드는 [`js/guide.js`](js/guide.js) 를 보세요.

## 수정하기

| 하고 싶은 것 | 고칠 곳 |
|---|---|
| 캐릭터 대사 | `index.html` 의 `data-say` 속성 |
| 갤러리 이미지 추가/삭제 | `data/gallery.js` 의 `tabs`(처음 보이는 것) / `more`(더보기) + `assets/images/design/` 에 파일 추가 |
| 색상 | `css/base.css` 의 `:root` 변수 |
| 경로가 굽이치는 횟수·폭 | `js/guide.js` 의 `X(p)` |

## 실행하기

```bash
# 방법 1: index.html 을 브라우저로 열기 (빌드·서버 불필요)

# 방법 2: 로컬 서버
npx serve .
```

## 배포 (GitHub Pages)

저장소 **Settings → Pages → Branch: `main` / root** 를 선택하면 `https://<아이디>.github.io/<저장소명>/` 로 배포됩니다.
모든 경로가 상대 경로라서 저장소 이름과 무관하게 동작합니다.

## 저작권 / 사용 안내

- `assets/images/design/` 의 광고 디자인 이미지는 포트폴리오 소개 목적으로만 게시한 작업물이며, 각 저작권은 해당 클라이언트에 있습니다.
- 사이트 코드(HTML/CSS/JS)의 라이선스는 아직 지정하지 않았습니다.

## 연락

oyoonsik@gmail.com · [GitHub](https://github.com/oyoonsik)
