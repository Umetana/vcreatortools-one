// Stage FXのカード装飾と紙吹雪の見せ方を、V4のDOMに接続する。
(() => {
  'use strict';
  const svgNS = 'http://www.w3.org/2000/svg';
  const starColors = ['#fff7ad', '#ffd166', '#7dd3fc'];
  const paperColors = ['#ff6685', '#ffd166', '#68dfb0', '#69bfff', '#bc94ff'];
  const fallDirection = motion => motion === 'down-left' ? -1 : motion === 'down-right' ? 1 : 0;
  function particleRandom(seed) {
    // 再描画しても粒の位置が変わらないように表示順から乱数を得る。
    let state = (seed || 1) >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function decorateEmoji(card, settings, random) {
    const { emoji, motion, count, size, speed, opacity } = settings;
    const floating = motion === 'float';
    const fluttering = motion === 'flutter';
    const direction = fallDirection(motion);
    const layer = document.createElement('span');
    layer.className = 'card-emoji-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.fontSize = size + 'px';
    layer.style.opacity = opacity + '%';
    for (let i = 0; i < count; i++) {
      const particle = document.createElement('span');
      particle.className = 'card-emoji-particle';
      if (fluttering) particle.classList.add('emoji-flutter');
      particle.textContent = emoji;
      const duration = ((floating ? 2.8 : 2.1) + random() * .9) * 100 / speed;
      const left = (direction < 0 ? 30 : 8) + random() * (direction === 0 ? 78 : 58);
      Object.assign(particle.style, { left: left + '%',
        top: ((floating ? 55 : 3) + random() * (floating ? 30 : 27)) + '%',
        animationDuration: duration + 's', animationDelay: -random() * duration + 's' });
      const drift = floating ? (random() - .5) * 24 : direction * (24 + random() * 54);
      particle.style.setProperty('--card-emoji-dx', drift + 'px');
      particle.style.setProperty('--card-emoji-dy', (floating ? -1 : 1) * (32 + random() * 36) + 'px');
      if (fluttering) particle.style.setProperty('--flutter-sway', (i % 2 ? -1 : 1) * size * (0.55 + random() * .45) + 'px');
      layer.append(particle);
    }
    const still = document.createElement('span');
    still.className = 'card-emoji-still';
    still.textContent = emoji;
    layer.append(still);
    card.classList.add('has-card-effect', 'card-emoji');
    card.append(layer);
  }

  function decorateFlash(card, flash = {}) {
    const mode = flash.mode ?? 'classic';
    const classic = mode === 'classic';
    if (classic) card.classList.add('glow');
    else card.classList.add('has-card-effect');
    if (classic && !Object.keys(flash).length) return;
    const color = flash.colorMode === 'comment'
      ? 'var(--card-emphasis-color, var(--card-border, var(--card-frame-color, #82daca)))'
      : flash.color ?? '#ffd56b';
    const layer = classic ? card : document.createElement('div');
    layer.style.setProperty('--flash-color', color);
    layer.style.setProperty('--flash-duration', (flash.duration ?? (classic ? 0.9 : 3)) + 's');
    layer.style.setProperty('--flash-strength', (flash.strength ?? (classic ? 100 : 75)) / 100);
    if (classic) return;

    const append = (parent, className, svgTag) => {
      const node = svgTag ? document.createElementNS(svgNS, svgTag) : document.createElement('div');
      node.setAttribute('class', className);
      parent.append(node);
      return node;
    };
    layer.className = 'v3-flash-layer';
    layer.dataset.flashMode = mode;
    layer.setAttribute('aria-hidden', 'true');
    append(layer, 'v3-flash-glow');
    if (mode === 'shimmer' || mode === 'sweep') {
      append(append(layer, 'v3-flash-clip'), mode === 'shimmer' ? 'v3-flash-band' : 'v3-flash-sweep');
    } else if (mode === 'trace') {
      const svg = append(layer, 'v3-flash-trace', 'svg');
      for (const part of ['halo', 'core']) append(svg, 'v3-flash-trace-' + part, 'rect').setAttribute('pathLength', '100');
    } else if (mode === 'halo') {
      append(append(layer, 'v3-flash-aurora'), 'v3-flash-aurora-ribbon');
    } else if (mode === 'aurora') {
      card.classList.add('flash-background');
      layer.classList.add('v3-flash-background-layer');
      append(layer, 'v3-flash-aurora-background');
    } else if (mode === 'glint') {
      const group = append(layer, 'v3-flash-glints');
      for (const size of ['large', 'small']) {
        const svg = append(group, 'v3-flash-glint v3-flash-glint--' + size, 'svg');
        svg.setAttribute('viewBox', '0 0 40 40');
        append(svg, 'v3-flash-glint-shape', 'path').setAttribute('d', 'M20 0L24 15L40 20L24 25L20 40L16 25L0 20L16 15Z');
        append(svg, 'v3-flash-glint-core', 'path').setAttribute('d', 'M20 8L22 18L32 20L22 22L20 32L18 22L8 20L18 18Z');
      }
    }
    card.append(layer);
  }

  function decorate(card, kind, seed, options) {
    if (kind === 'glow') {
      decorateFlash(card, options);
      return;
    }
    const random = particleRandom(seed);
    if (kind === 'emoji') {
      decorateEmoji(card, options, random);
      return;
    }
    const heart = kind === 'heart';
    const layer = document.createElement('span');
    layer.className = heart ? 'v3-heart-layer' : 'v3-stars-layer';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (heart ? 6 : 12); i++) {
      const particle = heart ? document.createElementNS(svgNS, 'svg') : document.createElement('span');
      if (heart) {
        particle.setAttribute('class', 'v3-heart-particle');
        particle.setAttribute('viewBox', '0 0 24 24');
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', 'M12 21C9 18 2 13 2 7.5 2 1.5 9 0 12 5 15 0 22 1.5 22 7.5 22 13 15 18 12 21Z');
        particle.append(path);
        Object.assign(particle.style, { left: random() * 100 + '%', top: random() * 100 + '%',
          width: (22 + random() * 20) + 'px', color: '#ff416c', animationDelay: -random() * 2.5 + 's' });
        particle.style.setProperty('--heart-rise', 45 + random() * 25 + 'px');
        particle.style.setProperty('--heart-spin', random() < 0.5 ? '-360deg' : '360deg');
        particle.style.setProperty('--heart-drift', -18 + random() * 36 + 'px');
        particle.style.setProperty('--heart-tilt', -20 + random() * 40 + 'deg');
      } else {
        particle.className = 'v3-star';
        particle.textContent = '★';
        Object.assign(particle.style, { left: (-10 + random() * 95) + '%', top: (-38 + random() * 28) + '%',
          fontSize: (14 + random() * 14) + 'px', color: starColors[i % starColors.length],
          animationDelay: -random() * 2 + 's', animationDuration: (1.8 + random() * 1.4) + 's' });
        particle.style.setProperty('--star-dx', 36 + random() * 68 + 'px');
        particle.style.setProperty('--star-dy', 58 + random() * 78 + 'px');
        particle.style.setProperty('--star-rotate', 120 + random() * 300 + 'deg');
      }
      layer.append(particle);
    }
    card.classList.add('has-card-effect');
    card.append(layer);
  }

  function styleScreenEmoji(particle, effect, width, height) {
    const floating = effect.motion === 'float';
    const rising = effect.motion === 'rise';
    const fluttering = effect.motion === 'flutter';
    const origin = effect.origin === 'auto' ? (rising ? 'below' : floating ? 'screen' : 'above') : effect.origin;
    const size = effect.size;
    const top = -1.6 * size;
    const bottom = height + 0.4 * size;
    const originY = {
      above: () => top,
      below: () => bottom,
      top: () => Math.random() * height * 0.2,
      screen: () => height * (0.08 + Math.random() * 0.8)
    };
    const y = originY[origin]();
    const dy = floating ? -height * (0.1 + Math.random() * 0.1) : (rising ? top : bottom) - y;
    const diagonal = fallDirection(effect.motion);
    const dx = floating ? (Math.random() - 0.5) * size * 2 : diagonal * Math.min(Math.abs(dy) * 0.45, width * 0.33);
    const startX = Math.max(0, -dx);
    const endX = width * 0.96 - Math.max(0, dx);
    const x = startX + Math.random() * Math.max(0, endX - startX);
    particle.textContent = effect.emoji;
    particle.classList.toggle('emoji-float', floating);
    particle.classList.toggle('emoji-flutter', fluttering);
    Object.assign(particle.style, { left: x + 'px', top: y + 'px', fontSize: size + 'px',
      animationDelay: Math.random() * (origin === 'screen' ? 0.8 : 0.45) + 's',
      animationDuration: (1.8 + Math.random() * 0.8) * 100 / effect.speed + 's' });
    particle.style.setProperty('--particle-dx', dx + 'px');
    particle.style.setProperty('--particle-dy', dy + 'px');
    if (fluttering) particle.style.setProperty('--flutter-sway', (Math.random() < .5 ? -1 : 1) * (34 + Math.random() * 56) + 'px');
  }

  function createScreenPlayer(layer) {
    const maxParticles = 60;
    const waiting = [];
    const available = () => maxParticles - layer.childElementCount;
    function start(effect, count) {
      const width = layer.clientWidth;
      const height = layer.clientHeight;
      const particles = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const particle = document.createElement('span');
        particle.className = effect.kind;
        if (effect.kind === 'emoji-rain') {
          styleScreenEmoji(particle, effect, width, height);
        } else {
          particle.style.animationDelay = Math.random() * 0.45 + 's';
          particle.style.animationDuration = (1.8 + Math.random() * 0.8) + 's';
          const size = 11 + Math.random() * 10;
          Object.assign(particle.style, { left: 5 + Math.random() * 90 + '%', top: 8 + Math.random() * 70 + '%',
            width: size + 'px', height: size * (0.4 + Math.random() * 0.6) + 'px',
            backgroundColor: paperColors[i % paperColors.length] });
          particle.style.setProperty('--fall', 240 + Math.random() * 180 + 'px');
          particle.style.setProperty('--paper-spin', 540 + Math.random() * 720 + 'deg');
        }
        particles.append(particle);
      }
      layer.append(particles);
    }
    function finish(event) {
      if (event.target.parentElement !== layer) return;
      event.target.remove();
      while (waiting.length && available() >= waiting[0].count) {
        const effect = waiting.shift();
        start(effect, effect.count);
      }
    }
    layer.addEventListener('animationend', finish);
    layer.addEventListener('animationcancel', finish);
    return {
      play(effect) {
        if (waiting.length || !available()) {
          if (waiting.length < 6) waiting.push(effect);
        } else start(effect, Math.min(effect.count, available()));
      },
      stop() {
        waiting.length = 0;
        layer.replaceChildren();
      }
    };
  }
  window.VCTEffects = Object.freeze({ decorate, createScreenPlayer });
})();
