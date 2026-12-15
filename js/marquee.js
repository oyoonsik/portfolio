/* 키워드 띠: 한 묶음을 반복해서 '반쪽'이 화면 폭 이상이 되게 채움.
 * CSS 는 전체를 -50% 이동시키므로, 반쪽이 화면보다 짧으면 넓은 화면에서 오른쪽 끝이 비어 보임. */
(() => {
  const track = document.querySelector(".marq div");
  const unit = track.innerHTML;
  const SPEED = 60; // px/초

  function fill() {
    track.innerHTML = unit;
    const w = track.scrollWidth;                     // 한 묶음의 너비
    const k = Math.max(1, Math.ceil(innerWidth / w)); // 반쪽에 들어갈 묶음 수
    track.innerHTML = unit.repeat(2 * k);
    track.style.animationDuration = (w * k / SPEED) + "s";
  }

  fill();
  addEventListener("resize", fill);
  document.fonts?.ready.then(fill); // 폰트가 늦게 로드되면 너비가 달라지므로 다시 계산
})();
