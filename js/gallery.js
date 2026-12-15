/* 광고 디자인 갤러리: 탭 전환 + 더보기 + 라이트박스
 * 이미지 목록은 data/gallery.js 에서 관리합니다. */
(() => {
  const { base, tabs: SETS, tall, more = {} } = window.GALLERY;
  const gal = $("gal"), tabBar = $("tabs"), moreBtn = $("more"), lb = $("lb");

  const makeImg = (file, label) => {
    const img = new Image();
    img.src = base + file;
    img.alt = label;
    img.loading = "lazy";
    img.decoding = "async";
    return img;
  };

  function show(name) {
    tabBar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.textContent === name));
    gal.classList.toggle("tall", tall.includes(name));
    gal.replaceChildren(...SETS[name].map((f, i) => makeImg(f, `${name} ${i + 1}`)));

    const extra = more[name] || [];
    moreBtn.hidden = !extra.length;
    moreBtn.textContent = `더보기 +${extra.length}`;
    moreBtn.dataset.tab = name;
  }

  // 더보기: 같은 탭에 이미지를 이어 붙이고 버튼은 숨김
  moreBtn.addEventListener("click", () => {
    const name = moreBtn.dataset.tab, start = SETS[name].length;
    gal.append(...more[name].map((f, i) => makeImg(f, `${name} ${start + i + 1}`)));
    moreBtn.hidden = true;
  });

  Object.keys(SETS).forEach(name => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.onclick = () => show(name);
    tabBar.append(b);
  });
  show(Object.keys(SETS)[0]);

  // 라이트박스: 클릭으로 열고, 클릭/ESC 로 닫기
  gal.addEventListener("click", e => {
    if (e.target.tagName === "IMG") { lb.firstElementChild.src = e.target.src; lb.hidden = false; }
  });
  lb.addEventListener("click", () => { lb.hidden = true; });
  addEventListener("keydown", e => { if (e.key === "Escape") lb.hidden = true; });
})();
