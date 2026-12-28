/* scroll.js — 각 장면의 진행도(--p)를 계산해 CSS 에 넘기고, 숫자·말풍선·진행 막대만 직접 갱신 */
(() => {
  const scenes = [...document.querySelectorAll(".scene")];
  const count = document.getElementById("count");
  const say = document.getElementById("say");
  const bar = document.getElementById("bar");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let hideSay;

  // web 카드: 카드 i 는 자기 구간에서 아래로부터 올라옴 (첫 카드는 처음부터 보임)
  const cards = [...document.querySelectorAll(".s4 .card")];
  const k = cards.length - 1;
  cards.forEach((c, i) => {
    if (!i) return;
    const a = ((i - 1) / k) * 0.92;
    c.classList.add("a");
    c.style.setProperty("--a", a);
    c.style.setProperty("--b", a + (0.92 / k) * 0.7);
  });

  // 움직임 줄이기 설정이면 모두 끝난 상태로 두고 스크롤 연동은 하지 않음
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) {
    scenes.forEach((s) => s.style.setProperty("--p", 1));
    count.textContent = "10";
    say.parentElement.hidden = true;
  }

  const menu = [...document.querySelectorAll("#menu a")];
  let cur = -1, queued = false;

  function update() {
    queued = false;
    const y = scrollY, h = innerHeight;
    let now = 0;

    scenes.forEach((s, i) => {
      // 구간 길이 = 장면 높이 - 고정 화면 높이 (모바일 주소창으로 화면 높이가 변해도 맞음)
      const span = s.offsetHeight - s.firstElementChild.offsetHeight;
      const p = span > 0 ? clamp((y - s.offsetTop) / span) : 0;
      s.style.setProperty("--p", p.toFixed(4));
      if (y + h * 0.5 >= s.offsetTop) now = i;
      if (s.id === "s2") s.style.setProperty('--reveal',clamp((y - s.offsetTop + h * .66) / (h * .61)).toFixed(3));
    });

    if (now !== cur) {
      cur = now;
      say.textContent = scenes[now].dataset.say || "";
      say.style.animation = "none"; void say.offsetWidth; say.style.animation = ""; // 말풍선 팝 다시 재생
      say.classList.remove("off"); clearTimeout(hideSay); hideSay = setTimeout(() => say.classList.add("off"), 4500); // 콘텐츠를 가리지 않게 잠깐만 보임
      menu.forEach((m) => m.classList.toggle("on", +m.dataset.go.split(",")[0] === now));
    }
    bar.style.width = (y / (document.documentElement.scrollHeight - h)) * 100 + "%";
  }

  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  if (!still) {
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    update();
  }

  // 상단 메뉴: 장면 안에서 내용이 보이는 지점으로 바로 이동 (긴 거리라 부드러운 스크롤은 쓰지 않음)
  function openLinkedScene() {
    const link = menu.find((a) => a.hash === location.hash);
    if (link) link.click();
  }
  window.addEventListener("load", () => requestAnimationFrame(openLinkedScene));
  window.addEventListener("hashchange", openLinkedScene);
  menu.forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const [i, p] = a.dataset.go.split(",").map(Number);
    const s = scenes[i];
    scrollTo(0, s.offsetTop + p * (s.offsetHeight - s.firstElementChild.offsetHeight));
  }));

  // 뷰어: 누른 이미지의 원본을 보여주고, 같은 종류(배너/상세페이지/메인 비주얼) 안에서 이전·다음 이동
  const lb = document.getElementById("lb"), lbi = document.getElementById("lbi");
  const list = window.GALLERY || [];
  let kindList = [], idx = 0;
  const name = (u) => u.split("/").pop().replace(/\.\w+$/, "");

  function show(i) {
    idx = (i + kindList.length) % kindList.length;
    const g = kindList[idx];
    lbi.src = "../" + g.src;
    lbi.alt = g.title;
    document.getElementById("lbk").textContent = g.kind;
    document.getElementById("lbt").textContent = g.title;
    document.getElementById("lbd").textContent = g.desc;
    document.getElementById("lbv").scrollTop = 0;
  }
  function open(img) {
    const g = list.find((x) => name(x.thumb) === name(img.src));
    if (!g) return;
    kindList = list.filter((x) => x.kind === g.kind);
    show(kindList.indexOf(g));
    document.body.style.overflow = "hidden"; // 뒤 페이지가 같이 스크롤되지 않게
    lb.showModal();
  }
  lb.addEventListener("close", () => { document.body.style.overflow = ""; lbi.removeAttribute("src"); });
  document.getElementById("lbx").onclick = () => lb.close();
  document.getElementById("lbp").onclick = () => show(idx - 1);
  document.getElementById("lbn").onclick = () => show(idx + 1);
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.id === "lbv") lb.close(); });
  document.querySelectorAll(".col img").forEach((img) => {
    img.tabIndex = 0;
    img.addEventListener("click", () => open(img));
    img.addEventListener("keydown", (e) => { if (e.key === "Enter") open(img); });
  });

  // 이메일 주소 복사
  document.getElementById("copy").addEventListener("click", (e) => {
    navigator.clipboard?.writeText("oyoonsik@gmail.com");
    e.target.textContent = "복사됨 ✓";
  });
})();
