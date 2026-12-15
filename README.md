# 오윤식 포트폴리오

압축을 풀고 index.html을 열면 됩니다. 별도 빌드 없이 GitHub Pages에서 사용할 수 있습니다.
배포할 때는 index.html과 assets, css, data, js 폴더를 같은 경로에 둡니다.

- index.html에서 소개글, 메일 주소와 웹 프로젝트 링크를 관리합니다.
- data/gallery.js에 작품명, 분류, 설명, 원본과 썸네일 경로, 원본 크기가 들어 있습니다. 첫 네 작품이 메인과 대표작에 노출됩니다.
- assets/preview에 웹 프로젝트 PC·모바일 캡처와 광고 썸네일이 있습니다. 원본은 assets/images/design에 유지했습니다.
- js/guide.js에서 모바일 메뉴, 윤이 표시 설정, 이메일 복사를 처리합니다.
- js/gallery.js에서 탭과 상세보기, 확대 및 키보드·터치 탐색을 처리합니다.
- assets/share.jpg는 기존 GitHub Pages 주소 기준으로 연결했습니다. 사이트 주소가 바뀌면 og:image도 갱신하세요.

작품별 설명은 이미지에 보이는 구성을 토대로 작성한 초안입니다. 게시 전 실제 작업 의도와 대조해 주세요.
인터랙션은 css/motion.css 및 js/motion.js에서 조정합니다. 첫 화면 카드는 클릭으로 확대하고 좌우 드래그로 넘깁니다.
