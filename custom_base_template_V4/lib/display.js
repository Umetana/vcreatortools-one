// 表示方式の配置と寿命を管理する。SDK購読や本文整形は本体が所有する。
(function () {
  'use strict';
  const limit = (v, fallback, min, max) => Math.min(max, Math.max(min, Number.isFinite(Number(v)) ? Number(v) : fallback));
  const popup = c => c.DISPLAY_MODE === 'popup';
  const capacity = c => popup(c) ? Math.round(limit(c.POPUP_MAX_ITEMS, 12, 1, 50)) : Math.max(1, Number(c.MAX_ITEMS) || 10);
  const duration = c => popup(c) ? limit(c.POPUP_DURATION, 6, 1, 30) * 1000 : Math.max(0, Number(c.AUTO_HIDE_MS) || 0);
  const createSeed = () => ({ x: Math.random(), y: Math.random() });
  const style = (comment, c) => {
    if (!popup(c)) return {};
    const seed = comment.popupSeed;
    const random = c.POPUP_PLACEMENT !== 'anchor';
    const x = random ? seed.x * 100 : limit(c.POPUP_X, 50, 0, 100) + (seed.x * 2 - 1) * limit(c.POPUP_SPREAD_X, 8, 0, 100);
    const y = random ? seed.y * 100 : limit(c.POPUP_Y, 50, 0, 100) + (seed.y * 2 - 1) * limit(c.POPUP_SPREAD_Y, 6, 0, 100);
    if (comment.popupAngle === undefined) {
      const tilt = limit(c.POPUP_TILT, 0, 0, 15);
      comment.popupAngle = tilt ? Math.round((Math.random() * 2 - 1) * tilt * 10) / 10 : 0;
    }
    return { left: x + '%', top: y + '%', width: limit(c.POPUP_WIDTH, 420, 160, 1200) + 'px',
      '--popup-scale': limit(c.POPUP_SCALE, 100, 25, 200) / 100, '--popup-angle': comment.popupAngle + 'deg',
      zIndex: comment.displayOrder };
  };
  // 表示用の一意キーで管理し、同一コメントID再受信に古いタイマーを当てない。
  const createLifetime = (remove, clock = { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: id => clearTimeout(id), now: () => Date.now() }) => {
    const timers = new Map();
    const clear = () => { timers.forEach(t => clock.clearTimeout(t.handle)); timers.clear(); };
    const sync = (comments, c) => {
      const keys = new Set(comments.map(x => x.displayOrder));
      for (const [key, t] of timers) if (!keys.has(key)) { clock.clearTimeout(t.handle); timers.delete(key); }
      for (const item of comments) {
        const ms = duration(c), deadline = ms ? item.displayStartedAt + ms : 0;
        const previous = timers.get(item.displayOrder);
        if (previous?.deadline === deadline) continue;
        if (previous) { clock.clearTimeout(previous.handle); timers.delete(item.displayOrder); }
        if (!deadline) continue;
        const handle = clock.setTimeout(() => { timers.delete(item.displayOrder); remove(item.displayOrder); }, Math.max(0, deadline - clock.now()));
        timers.set(item.displayOrder, { handle, deadline });
      }
    };
    return { sync, clear };
  };
  function createStackFit(root) {
    function update() {
      const bounds = root.getBoundingClientRect();
      let spaceLeft = true;
      const cards = Array.from(root.children);
      const hidden = cards.map((card, index) => {
        const box = card.getBoundingClientRect();
        const fits = box.top >= bounds.top - .1 && box.bottom <= bounds.bottom + .1;
        spaceLeft &&= fits;
        return index > 0 && !spaceLeft;
      });
      // 高さを変えずに隠す。枠を広げたときは、残っているコメントを再表示できる。
      cards.forEach((card, index) => card.classList.toggle('stack-overflow-hidden', hidden[index]));
    }
    const resize = new ResizeObserver(update);
    return {
      start() {
        resize.observe(root);
        for (const card of root.children) resize.observe(card);
        update();
      },
      add(card) { resize.observe(card); update(); },
      remove(card) { if (card) resize.unobserve(card); },
      reset() { resize.disconnect(); },
      update
    };
  }
  function createMessageScroller(root) {
    const pause = 750;
    const records = new Map();
    const resize = new ResizeObserver(entries => {
      for (const { target } of entries) {
        const record = records.get(target) ?? records.get(target.parentElement);
        if (!record) continue;
        const { viewport, track, speed, loop } = record;
        const distance = Math.max(0, track.offsetWidth - viewport.clientWidth);
        if (distance === record.distance) continue;
        record.distance = distance;
        record.animation?.cancel();
        if (distance === 0) continue;
        const start = { transform: 'translateX(0)' };
        const end = { transform: `translateX(${-distance}px)` };
        const travel = distance / speed * 1000;
        if (loop) {
          const duration = travel + 2 * pause;
          record.animation = track.animate([
            start, { ...start, offset: pause / duration }, { ...end, offset: 1 - pause / duration }, end
          ], { duration, iterations: Infinity });
        } else {
          record.animation = track.animate([start, end], { duration: travel, delay: pause, fill: 'forwards' });
        }
      }
    });
    const visibility = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        const record = records.get(target) ?? records.get(target.parentElement);
        if (!record || !isIntersecting) continue;
        visibility.unobserve(target);
        resize.observe(record.viewport);
        resize.observe(record.track);
      }
    }, { root });

    function observe(card, speed, loop) {
      const track = card.querySelector('.message-scroll-track');
      if (!track) return;
      const viewport = track.parentElement;
      // Underbarは逆方向に流れる場合も、本文の先頭が画面に入るまで待つ。
      const entry = viewport.querySelector('.message-scroll-start') ?? viewport;
      records.set(viewport, { viewport, track, entry, speed, loop, distance: 0 });
      visibility.observe(entry);
    }
    function remove(card) {
      const track = card?.querySelector('.message-scroll-track');
      if (!track) return;
      const viewport = track.parentElement;
      const record = records.get(viewport);
      if (!record) return;
      record.animation?.cancel();
      visibility.unobserve(record.entry);
      resize.unobserve(viewport);
      resize.unobserve(track);
      records.delete(viewport);
    }
    function clear() {
      visibility.disconnect();
      resize.disconnect();
      for (const { animation } of records.values()) animation?.cancel();
      records.clear();
    }
    return { observe, remove, clear };
  }
  window.VCT_DISPLAY = Object.freeze({ popup, capacity, duration, createSeed, style, createLifetime, createStackFit, createMessageScroller });
})();
