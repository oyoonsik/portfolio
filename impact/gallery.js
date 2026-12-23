(() => {
  'use strict';

  const gallery = document.getElementById('gallery');
  const works = window.GALLERY || [];
  if (!gallery || !works.length) return;

  // 두 줄씩 세로 작업 네 점과 가로 배너 두 점을 함께 보여 준다.
  const kinds = [...new Set(works.map(item => item.kind))];
  const groups = kinds.map(kind => works.filter(item => item.kind === kind));
  const details = works.filter(item => item.kind === '상세페이지');
  const banners = works.filter(item => item.kind === '배너');
  const main = works.filter(item => item.kind === '메인 비주얼');
  const mixed = [];
  for (let i = 0; i < Math.max(details.length, main.length, banners.length); i += 2) {
    mixed.push(details[i], main[i], details[i + 1], main[i + 1], ...banners.slice(i, i + 2));
  }

  const order = mixed.filter(Boolean);
  const firstAdId = document.querySelectorAll("#work .target").length + 1;
  gallery.innerHTML = `
    <div class="ad-filters" role="group" aria-label="광고 디자인 분류"></div>
    <div class="ad-grid"></div>
    <button type="button" class="ad-more"></button>
  `;
  const filters = gallery.querySelector('.ad-filters');
  const grid = gallery.querySelector('.ad-grid');
  const more = gallery.querySelector('.ad-more');
  const viewer = document.createElement('dialog');
  viewer.id = 'ad-viewer';
  viewer.setAttribute('aria-labelledby', 'ad-title');
  viewer.innerHTML = `
    <div class="ad-bar">
      <span class="ad-position"></span>
      <button type="button" aria-label="이전 작품">←</button>
      <button type="button" aria-label="다음 작품">→</button>
      <button type="button" aria-label="닫기" autofocus>✕</button>
    </div>
    <div class="ad-scroll" tabindex="0" role="region" aria-label="광고 원본">
      <div class="ad-info" aria-live="polite" aria-atomic="true">
        <div class="ad-role"></div>
        <strong id="ad-title"></strong>
        <p></p>
      </div>
      <img alt="">
    </div>
  `;
  document.body.append(viewer);

  const [prev, next, close] = viewer.querySelectorAll('button');
  const scroller = viewer.querySelector('.ad-scroll');
  const full = viewer.querySelector('img');
  let list, current;

  function display(index) {
    current = (index + list.length) % list.length;
    const item = list[current];
    viewer.querySelector('.ad-position').textContent = item.kind + '   ' + (current + 1) + ' / ' + list.length;
    viewer.querySelector('.ad-role').textContent = '담당  /  '+item.kind+' 디자인';
    viewer.querySelector('#ad-title').textContent = item.title;
    viewer.querySelector('p').textContent = item.desc;
    full.alt = item.title + ' ' + item.kind;
    full.width = item.width;
    full.height = item.height;
    full.src = item.src;
    scroller.scrollTop = 0;
  }

  prev.onclick = () => display(current - 1);
  next.onclick = () => display(current + 1);
  close.onclick = () => window.dismissCase(viewer);
  viewer.addEventListener('click', event => {
    if (event.target === viewer) window.dismissCase(viewer);
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') display(current - 1);
    if (event.key === 'ArrowRight') display(current + 1);
  });
  viewer.addEventListener('close', () => { if (!viewer.open) full.removeAttribute('src'); });

  function appendBatch() {
    const start = grid.childElementCount;
    list.slice(start, start + 6).forEach((item, offset) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'ad-tile';
      tile.setAttribute('aria-haspopup', 'dialog');
      if (item.kind === '배너') tile.classList.add('ad-wide');
      tile.style.setProperty('--ad-index', offset);
      tile.innerHTML = '<span class="ad-frame"><img loading="lazy" alt=""></span><span class="ad-caption"></span>';
      tile.querySelector('img').src = item.thumb;
      tile.querySelector('.ad-caption').textContent = item.title;
      const id = order.indexOf(item) + firstAdId;
      window.aimTarget(tile, id, viewer, () => display(start + offset));
      grid.append(tile);
    });
    const count = grid.childElementCount;
    more.hidden = count === list.length;
    more.textContent = '작품 더 보기   ' + count + ' / ' + list.length + '   ＋';
    if (start) grid.children[start].focus({ preventScroll: true });
  }

  more.onclick = appendBatch;
  ['전체', ...kinds].forEach((label, index) => {
    const items = index ? groups[index - 1] : order;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    const count = document.createElement('span');
    count.textContent = ' ' + items.length;
    button.append(count);
    button.onclick = () => {
      if (list === items) return;
      list = items;
      for (const option of filters.children) option.setAttribute('aria-pressed', option === button);
      grid.classList.toggle('ad-mixed', !index);
      grid.replaceChildren();
      appendBatch();
    };
    filters.append(button);
  });
  filters.firstElementChild.click();
})();
