/* 광고 디자인 갤러리 목록 — 이미지를 추가/삭제할 땐 이 파일만 고치면 됩니다.
 *  base : 이미지 경로의 기준 폴더
 *  tall : 세로로 긴 이미지용 카드 레이아웃을 쓸 탭
 *  tabs : 탭별로 처음에 보여줄 이미지 (6개씩)
 *  more : '더보기'를 눌렀을 때 추가로 보여줄 이미지 (선택) */
window.GALLERY = {
  base: "assets/images/design/",
  tall: ["상세페이지"],
  tabs: {
    "배너": [
      "banner/banner_01.jpg", "banner/banner_02.jpg", "banner/banner_07.jpg",
      "banner/banner_08.jpg", "banner/banner_10.jpg", "banner/banner_04.jpg"
    ],
    "메인 비주얼": [
      "main/main_02.jpg", "main/main_03.jpg", "main/main_05.gif",
      "main/main_07.gif", "main/main_06.jpg", "main/main_01.gif"
    ],
    "상세페이지": [
      "detail/cont_00.jpg", "detail/cont_19.jpg", "detail/cont_34.jpg",
      "detail/cont_18.jpg", "detail/cont_09.jpg", "detail/cont_11.jpg"
    ]
  },
  more: {
    "상세페이지": [
      "detail/cont_02.jpg", "detail/cont_45.jpg", "detail/cont_46.jpg",
      "detail/cont_23.jpg", "detail/cont_33.jpg"
    ]
  }
};
