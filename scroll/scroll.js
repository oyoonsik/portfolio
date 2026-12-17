/* scroll.js — 각 장면의 진행도(--p)를 계산해 CSS 에 넘기고, 숫자·말풍선·진행 막대만 직접 갱신 */
(() => {
  const scenes = [...document.querySelectorAll(".scene")];
  const count = document.getElementById("count");
  const say = document.getElementById("say");
  const bar = document.getElementById("bar");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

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
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scenes.forEach((s) => s.style.setProperty("--p", 1));
    count.textContent = "10";
    say.parentElement.hidden = true;
    return;
  }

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
      if (s.id === "s2") count.textContent = Math.round(10 * (1 - (1 - clamp((p - 0.05) / 0.45)) ** 3));
    });

    if (now !== cur) {
      cur = now;
      say.textContent = scenes[now].dataset.say || "";
      say.style.animation = "none"; void say.offsetWidth; say.style.animation = ""; // 말풍선 팝 다시 재생
    }
    bar.style.width = (y / (document.documentElement.scrollHeight - h)) * 100 + "%";
  }

  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  update();

  // 이메일 주소 복사
  document.getElementById("copy").addEventListener("click", (e) => {
    navigator.clipboard?.writeText("oyoonsik@gmail.com");
    e.target.textContent = "복사됨 ✓";
  });
})();
