/* 스크롤 등장: .rv 요소가 화면에 들어오면 .in 을 붙여 CSS 트랜지션을 실행 */
(() => {
  const obs = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); }
  }), { threshold: .15 });

  document.querySelectorAll(".rv").forEach((el, i) => {
    el.style.transitionDelay = (i % 3) * .08 + "s"; // 3개씩 순차 지연
    obs.observe(el);
  });
})();
