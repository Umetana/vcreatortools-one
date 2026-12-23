// 表示方式の配置と寿命を管理する。SDK購読や本文整形は本体が所有する。
(function () {
  'use strict';
  const limit = (v, fallback, min, max) => Math.min(max, Math.max(min, Number.isFinite(Number(v)) ? Number(v) : fallback));
  const popup = c => c.DISPLAY_MODE === 'popup';
  const capacity = c => {
    if (c.DISPLAY_MODE === 'motion') return 24;
    return popup(c) ? Math.round(limit(c.POPUP_MAX_ITEMS, 12, 1, 50)) : Math.max(1, Number(c.MAX_ITEMS) || 10);
  };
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
  function createFall(root, remove) {
    let records = [];
    let frame = null;
    let previousTime = null;
    let speed;
    let slope = 0;
    let rising = false;
    let sliding = false;
    const gap = 12;
    const swayPeriod = 3000;
    const tailLength = 150;
    const slideSpeed = 2400;
    const fullLineFadeDuration = 450;

    function reset() {
      if (frame !== null) cancelAnimationFrame(frame);
      records = [];
      frame = previousTime = null;
    }
    function place(record, older) {
      for (const other of older) {
        const reach = record.sway + other.sway + gap;
        if (record.x < other.x + other.width + reach && record.x + record.width + reach > other.x) {
          record.y = Math.min(record.y, other.y - record.height - gap);
        }
      }
    }
    function paint(record) {
      const x = positionX(record);
      record.card.style.transform = `translate(${x}px, ${record.y}px) rotate(${record.angle}deg)`;
      const awaitingFullLine = record.fullLine && record.fullLineStartedAt === undefined;
      if ((record.typing || awaitingFullLine) && typingCanStart(record, x)) {
        if (awaitingFullLine) record.fullLineStartedAt = record.elapsed;
        if (record.typing) {
          record.comment.verticalTypingStartedAt = Date.now();
          record.typing.classList.remove('message-typing-waiting');
          record.typing = null;
        }
      }
      if (rising && !record.fullLine) {
        const progress = (record.start - record.y) / Math.max(1, record.start + record.height);
        record.card.style.opacity = String(limit((1 - progress) / .4, 1, 0, 1));
      } else if (Number.isFinite(record.fadeDelay)) {
        const progress = fadeElapsed(record) / fullLineFadeDuration;
        record.card.style.opacity = String(limit(1 - progress, 1, 0, 1));
      }
    }
    function fadeElapsed(record) {
      return record.elapsed - (record.fullLineStartedAt ?? Infinity) - record.fadeDelay;
    }
    function typingCanStart(record, x) {
      if (record.slide) return record.elapsed >= record.slide.enter;
      if (rising) return true;
      if (record.y + record.typingTop < 0) return false;
      if (record.typingX === undefined) return true;
      const startX = x + record.typingX;
      return startX >= 0 && startX <= record.viewportWidth;
    }
    function positionX(record) {
      if (record.slide) {
        const { from, to, enter, leaveAt, leave } = record.slide;
        if (record.elapsed < enter) return record.x + (from - record.x) * (1 - record.elapsed / enter) ** 2;
        if (record.elapsed < leaveAt) return record.x;
        return record.x + (to - record.x) * Math.min(1, (record.elapsed - leaveAt) / leave) ** 2;
      }
      return record.x + slope * (record.y + record.height / 2) +
        record.sway * Math.sin(record.elapsed * 2 * Math.PI / swayPeriod);
    }
    function tick(time) {
      frame = null;
      const elapsed = previousTime === null ? 0 : time - previousTime;
      const distance = elapsed * speed / 1000 * (rising ? -1 : 1);
      previousTime = time;
      const height = root.clientHeight;
      const width = root.clientWidth;
      const active = [];
      for (const record of records) {
        if (!sliding) record.y += distance;
        record.elapsed += elapsed;
        const x = positionX(record);
        const outside = sliding ? record.elapsed >= record.slide.leaveAt + record.slide.leave
          : rising ? record.y + record.height <= 0 : record.y - record.padY - record.tailY >= height ||
          (slope > 0 && x - record.padX - record.tailX >= width) ||
          (slope < 0 && x + record.width + record.padX + record.tailX <= 0);
        if (outside || fadeElapsed(record) >= fullLineFadeDuration) remove(record.id);
        else {
          paint(record);
          active.push(record);
        }
      }
      records = active;
      if (records.length) frame = requestAnimationFrame(tick);
      else previousTime = null;
    }
    function sync(comments, settings) {
      if (!comments.length) { reset(); return; }
      const nextRising = settings.fall === 'rise';
      const nextSliding = settings.fall === 'slide';
      if (rising !== nextRising || sliding !== nextSliding) reset();
      rising = nextRising;
      sliding = nextSliding;
      speed = rising ? settings.riseSpeed : settings.speed;
      const meteor = settings.fall === 'meteor';
      const fallRadians = meteor ? settings.fallAngle * Math.PI / 180 : 0;
      slope = Math.tan(fallRadians);
      const angle = meteor ? settings.cardAngle : 0;
      const localTailAngle = meteor ? -settings.fallAngle - angle : 0;
      const radians = angle * Math.PI / 180;
      const cosine = Math.cos(radians);
      const sine = Math.abs(Math.sin(radians));
      const width = root.clientWidth;
      const viewportHeight = root.clientHeight;
      const previous = new Map(records.map(record => [record.id, record]));
      records = [];
      // 先着順に配置し、横幅が重なるカードは先着カードの上で間隔を空ける。
      for (let i = comments.length - 1; i >= 0; i--) {
        const comment = comments[i];
        const card = root.children[i];
        const old = previous.get(comment.displayOrder);
        const seed = comment.popupSeed;
        const center = old?.center ?? width * (sliding
          ? settings.slideX + (seed.x * 2 - 1) * settings.slideSpreadX
          : settings.x + (seed.x * 2 - 1) * settings.spreadX) / 100;
        const cardWidth = card.offsetWidth;
        const height = card.offsetHeight;
        const tail = card.querySelector('.meteor-tail');
        let tailX = 0;
        let tailY = 0;
        if (tail) {
          const radians = localTailAngle * Math.PI / 180;
          const dx = Math.sin(radians);
          const dy = -Math.cos(radians);
          const halfAcross = (Math.abs(dy) * cardWidth + Math.abs(dx) * height) / 2;
          const halfAlong = (Math.abs(dx) * cardWidth + Math.abs(dy) * height) / 2;
          const entry = tail.dataset.style === 'entry';
          const travel = entry ? 2 * halfAlong + tailLength : tailLength;
          const sideReach = entry ? halfAcross + 26 : 16;
          tail.style.setProperty('--meteor-tail-angle', localTailAngle + 'deg');
          tail.style.setProperty('--meteor-tail-length', travel + 'px');
          const emitters = [...tail.children];
          for (const [i, emitter] of emitters.entries()) {
            // 枠の交点が求まる範囲に起点を散らし、先端側か後端側に配置する。
            const spread = (2 * i / (emitters.length - 1) - 1) * halfAcross * (entry ? .34 : .75);
            const ox = -dy * spread;
            const oy = dx * spread;
            const direction = entry ? -1 : 1;
            const vx = dx * direction;
            const vy = dy * direction;
            const tx = Math.abs(vx) < .0001 ? Infinity : (Math.sign(vx) * cardWidth / 2 - ox) / vx;
            const ty = Math.abs(vy) < .0001 ? Infinity : (Math.sign(vy) * height / 2 - oy) / vy;
            const edge = Math.min(tx, ty);
            emitter.style.left = cardWidth / 2 + ox + edge * vx + 'px';
            emitter.style.top = height / 2 + oy + edge * vy + 'px';
            if (entry) {
              const acrossFace = i % 4 === 0;
              const drift = acrossFace ? halfAcross * .22 : halfAcross + 12 + i % 5 * 3;
              emitter.style.setProperty('--particle-side', Math.sign(spread) * drift + 'px');
            }
          }
          tailX = travel * Math.abs(Math.sin(fallRadians)) + sideReach;
          tailY = travel * Math.cos(fallRadians) + sideReach;
        }
        const space = Math.max(0, width - cardWidth);
        const sway = settings.fall === 'sway' || rising ? Math.min(rising ? 30 : settings.swayWidth, space / 2) : 0;
        const padX = Math.max(0, (cardWidth * cosine + height * sine - cardWidth) / 2);
        const padY = Math.max(0, (cardWidth * sine + height * cosine - height) / 2);
        const margin = Math.min(space / 2, sway + padX);
        const x = limit(center - cardWidth / 2, margin, margin, space - margin);
        const start = old?.start ?? (rising || sliding
          ? limit(viewportHeight * (sliding ? settings.slideY + (seed.y * 2 - 1) * settings.slideSpreadY
            : settings.riseY + (seed.y * 2 - 1) * settings.riseSpreadY) / 100 - height / 2,
            0, 0, Math.max(0, viewportHeight - height))
          : Math.min(0, settings.y + (seed.y * 2 - 1) * settings.spreadY) - height - padY);
        const fullLine = card.classList.contains('motion-full-line');
        const record = { id: comment.displayOrder, card, center, x, start, y: old?.y ?? start,
          width: cardWidth, height, sway, angle, padX, padY, tailX, tailY, elapsed: old?.elapsed ?? 0,
          fullLine, fullLineStartedAt: fullLine ? old?.fullLineStartedAt : undefined,
          fadeDelay: fullLine && settings.fullLineExit === 'fade' ? settings.fullLineFadeAfter * 1000 : Infinity };
        const typing = card.querySelector('.message-typing-waiting');
        const message = typing ?? (fullLine ? card.querySelector('.vertical-message-full-column') : null);
        if (message) {
          record.comment = comment;
          record.typing = typing;
          record.typingTop = message.offsetTop;
          if (message.classList.contains('vertical-message-bottom-start')) record.typingTop += message.offsetHeight;
          if (meteor) {
            const first = message.querySelector('.message-typing-step') ?? message;
            const localX = first.offsetLeft + first.offsetWidth / 2 - cardWidth / 2;
            const localY = first.offsetTop - height / 2;
            const signedSine = Math.sin(radians);
            record.typingX = cardWidth / 2 + cosine * localX - signedSine * localY;
            record.typingTop = height / 2 + signedSine * localX + cosine * localY;
            record.viewportWidth = width;
          }
        }
        if (sliding) {
          const left = -cardWidth - 16;
          const right = width + 16;
          const rtl = settings.slideDirection === 'rtl';
          const from = rtl ? right : left;
          const to = rtl ? left : right;
          const enter = Math.max(.12, Math.abs(x - from) / slideSpeed) * 1000;
          const leave = Math.max(.12, Math.abs(to - x) / slideSpeed) * 1000;
          record.slide = old?.slide ?? { from, to, enter, leave, leaveAt: enter + settings.slideHold * 1000 };
        } else if (!meteor && !rising) place(record, records);
        paint(record);
        records.push(record);
      }
      if (frame === null) frame = requestAnimationFrame(tick);
    }
    return { sync, reset };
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
  window.VCT_DISPLAY = Object.freeze({ popup, capacity, duration, createSeed, style, createLifetime, createStackFit, createFall, createMessageScroller });
})();
