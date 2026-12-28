async () => {
  const fixture = window.detailFixture;
  const assert = (value, reason) => { if (!value) throw Error(innerWidth + 'px ' + reason); };
  const visible = el => el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const one = selector => {
    const el = document.querySelector(selector);
    assert(visible(el), 'missing or hidden ' + selector);
    return el;
  };
  function inspect() {
    const root = one(fixture.root);
    const cards = [...root.querySelectorAll('[data-hn-card]')].filter(visible);
    const badges = [...root.querySelectorAll('[data-hn-badge], [data-hn-badges] > span')].filter(visible);
    assert(cards.length && badges.length, 'no cards or badges');
    const normalize = text => text.replace(/\s+/g, ' ').trim();
    const text = normalize(root.innerText);
    for (const [selector, label] of fixture.expected) {
      const nodes = [...root.querySelectorAll(selector)].filter(visible);
      assert(nodes.some(el => normalize(el.innerText).includes(label)), selector + ' missing ' + label);
    }
    const retired = ['상태 집계 기준', '10분 이내 확인한 상태만', '1분마다 상태를 확인',
      '최대 2분간 공유', '원본 응답이 없으면 확인 시각', '주차면 점유', ...(fixture.retired || [])];
    for (const phrase of retired) assert(!text.includes(phrase), 'retired text: ' + phrase);
    const seen = new Set();
    for (const el of root.querySelectorAll('p, [role="note"], .detail-explanation')) {
      if (!visible(el) || el.closest('article') || el.querySelector('p')) continue;
      const message = normalize(el.innerText);
      if (message.length < 18) continue;
      assert(!seen.has(message), 'duplicate explanation: ' + message);
      seen.add(message);
    }
    const pane = fixture.scroller();
    assert(visible(pane), 'no scroll pane');
    function checkBounds() {
      const bounds = pane.getBoundingClientRect();
      assert(bounds.left >= -1 && bounds.right <= innerWidth + 1, 'pane outside viewport');
      for (const el of new Set([pane, root, ...cards, ...badges])) {
        const rect = el.getBoundingClientRect();
        const parent = el.closest('[data-hn-card]') || pane;
        const box = parent === el ? bounds : parent.getBoundingClientRect();
        assert(rect.left >= box.left - 1 && rect.right <= box.right + 1 &&
          el.scrollWidth <= el.clientWidth + 1, 'overflow ' + el.tagName + '.' + el.className +
          ' ' + el.scrollWidth + '/' + el.clientWidth + ' x=' + rect.left + '..' + rect.right);
        if (badges.includes(el)) assert(el.scrollHeight <= el.clientHeight + 1, 'clipped badge ' + el.className);
      }
    }
    checkBounds();
    const badge = one(fixture.badge);
    assert(badges.includes(badge), 'stress target outside badge set');
    const long = document.createTextNode('장기이용조건및대상제한'.repeat(12));
    badge.append(long);
    try { checkBounds(); } finally { long.remove(); }
    fixture.verify?.(root);
  }
  await fixture.open();
  await frame();
  inspect();
  await fixture.prepare?.();
  await frame();
  const old = one(fixture.target);
  const pane = fixture.scroller();
  old.focus({preventScroll:true});
  assert(document.activeElement === old, 'initial focus');
  pane.scrollTo({top:127, behavior:'instant'});
  await frame();
  const before = pane.scrollTop;
  assert(before >= 10, 'no measurable scroll on ' + pane.className);
  await fixture.refresh();
  await frame();
  assert(!old.isConnected, 'refresh did not replace control');
  assert(document.activeElement === one(fixture.target), 'lost focus ' + fixture.target);
  assert(Math.abs(fixture.scroller().scrollTop - before) <= 1, 'scroll ' + before + ' -> ' + fixture.scroller().scrollTop);
  inspect();
}
