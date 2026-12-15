/* 안내 캐릭터 '윤이'
 *  1) 말풍선 대사 (섹션/카드의 data-say)
 *  2) 스크롤 진행도에 따라 비행 경로를 따라 이동
 *  3) 눈동자 추적, 깜빡임
 */
(() => {
  const pilot = $("pilot"), mascot = $("mascot"), bubble = $("bubble");

  /* ── 1. 말풍선: 한 글자씩 타자 효과 ── */
  let timer, current = "";
  function say(text) {
    clearInterval(timer);
    if (calm) { bubble.textContent = text; return; }
    let i = 0; bubble.textContent = "";
    timer = setInterval(() => {
      bubble.textContent = text.slice(0, ++i);
      if (i >= text.length) clearInterval(timer);
    }, 28);
  }
  const setSay = t => { if (t !== current) { current = t; say(t); } };

  // 화면 중앙에 들어온 섹션의 대사로 교체
  const secObs = new IntersectionObserver(
    es => es.forEach(e => { if (e.isIntersecting) setSay(e.target.dataset.say); }),
    { rootMargin: "-45% 0px -45% 0px" }
  );
  document.querySelectorAll("[data-say]").forEach(el => { if (!el.classList.contains("card")) secObs.observe(el); });

  // 카드에 마우스를 올리면 놀란 표정 + 그 카드의 대사
  document.querySelectorAll(".card").forEach(c => {
    c.addEventListener("mouseenter", () => { mascot.classList.add("wow"); setSay(c.dataset.say); });
    c.addEventListener("mouseleave", () => { mascot.classList.remove("wow"); setSay(c.closest("section").dataset.say); });
  });

  /* ── 2. 비행 경로 ──
   * 스크롤 진행도 p(0~1)에 대해 x(p)는 코사인으로 좌우로 굽이치고,
   * y는 화면의 58% 높이에 고정. 문서에 그려진 경로(#trail)는 y가 p에 선형이라
   * 스크롤하면 경로가 캐릭터 아래로 지나가는 것처럼 보임. */
  const SAMPLES = 140, Y_FIX = 0.58;
  const trail = $("trail"), full = $("trailFull"), done = $("trailDone");
  let pts = [], docH = 0, vh = 0, vw = 0;

  const isMobile = () => vw <= 820;
  const X = p => 0.5 + (isMobile() ? 0.22 : 0.32) * Math.cos(p * Math.PI * 5); // p=0 → 오른쪽 끝에서 출발

  function build() {
    vw = innerWidth; vh = innerHeight; docH = document.documentElement.scrollHeight;
    trail.setAttribute("viewBox", `0 0 1000 ${docH}`);
    trail.style.height = docH + "px";
    pts = Array.from({ length: SAMPLES + 1 }, (_, i) => {
      const p = i / SAMPLES;
      return [X(p) * 1000, p * (docH - vh) + vh * Y_FIX];
    });
    full.setAttribute("d", "M" + pts.map(q => q.join(" ")).join("L"));
    update();
  }

  function update() {
    const max = Math.max(1, docH - vh);
    const p = Math.min(1, Math.max(0, scrollY / max));
    const x = X(p) * vw, y = vh * Y_FIX;
    const slope = (X(Math.min(1, p + .004)) - X(Math.max(0, p - .004))) / .008; // 진행 방향 기울기
    const tilt = calm ? 0 : Math.max(-14, Math.min(14, slope * -3));

    pilot.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    mascot.style.transform = `rotate(${tilt}deg)`;
    const dir = x > vw / 2 ? "l" : "r"; // 말풍선은 항상 화면 안쪽으로 뻗음
    pilot.className = bubble.className = dir;
    if (isMobile()) {
      bubble.style.cssText = ""; // 모바일은 CSS 의 하단 고정을 사용
    } else {
      const w = pilot.offsetWidth, h = pilot.offsetHeight;
      bubble.style.top = "auto";
      bubble.style.bottom = (vh - (y - h / 2 - 12)) + "px"; // 아래 기준: 글자가 늘어나도 캐릭터를 가리지 않고 위로 자람
      if (dir === "l") { bubble.style.right = (vw - (x + w / 2 + 14)) + "px"; bubble.style.left = "auto"; }
      else             { bubble.style.left = (x - w / 2 - 14) + "px"; bubble.style.right = "auto"; }
    }

    const k = Math.round(p * SAMPLES);
    done.setAttribute("d", "M" + pts.slice(0, k + 1).map(q => q.join(" ")).join("L"));
  }

  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", build);
  new ResizeObserver(build).observe(document.body); // 이미지 로딩 등으로 문서 높이가 바뀌면 재계산
  build();

  /* ── 3. 눈동자 추적 / 깜빡임 ── */
  const pupils = mascot.querySelectorAll(".p");
  addEventListener("mousemove", e => {
    const r = mascot.getBoundingClientRect();
    const a = Math.atan2(e.clientY - (r.top + r.height * .52), e.clientX - (r.left + r.width / 2));
    pupils.forEach(p => { p.style.transform = `translate(${Math.cos(a) * 5}px,${Math.sin(a) * 5}px)`; });
  });
  if (!calm) setInterval(() => {
    mascot.classList.add("blink");
    setTimeout(() => mascot.classList.remove("blink"), 140);
  }, 3600);
})();
