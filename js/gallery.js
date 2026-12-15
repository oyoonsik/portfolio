/* 광고 디자인 갤러리: 탭 전환 + 라이트박스
 * 이미지 목록은 data/gallery.js 에서 관리합니다. */
(() => {
  const { base, tabs: SETS, tall } = window.GALLERY;
  const gal = $("gal"), tabBar = $("tabs"), lb = $("lb");

  function show(name) {
    tabBar.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.textContent === name));
    gal.classList.toggle("tall", tall.includes(name));
    gal.replaceChildren(...SETS[name].map((file, i) => {
      const img = new Image();
      img.src = base + file;
      img.alt = `${name} ${i + 1}`;
      img.loading = "lazy";
      img.decoding = "async";
      return img;
    }));
  }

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
