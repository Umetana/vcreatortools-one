// 文字群を小さな投影面にまとめ、一定の寿命で奥から手前へ移動させる。
window.TerminalHologram = {
  create({ viewport, makeRow, releaseRow }) {
    const root = document.createElement('div');
    root.id = 'hologram-space';
    root.hidden = true;
    viewport.append(root);
    const panels = [];
    const positions = [[5, 12], [43, 44], [9, 70], [46, 8], [18, 38]];
    let settings;
    let lastFront = 0;
    let lastBack = 0;
    let sequence = 0;
    let currentPanel = null;

    function remove(panel) {
      for (const row of panel.element.querySelectorAll('.is-comment')) releaseRow(row);
      panel.element.remove();
      panels.splice(panels.indexOf(panel), 1);
      if (currentPanel === panel) currentPanel = null;
    }

    function reset(next, now) {
      for (const panel of [...panels]) remove(panel);
      settings = next;
      root.hidden = !settings;
      lastFront = now - 850;
      lastBack = now - 2000;
      sequence = 0;
    }

    function createPanel(now, background) {
      if (panels.length >= 8) remove(panels[0]);
      const element = document.createElement('section');
      element.className = background ? 'hologram-panel is-background' : 'hologram-panel';
      const [x, y] = positions[sequence++ % positions.length];
      element.style.left = `${background ? 55 - x / 3 : x}%`;
      element.style.top = `${background ? 14 + y / 2 : y}%`;
      const content = document.createElement('div');
      content.className = 'hologram-panel-content';
      element.append(content);
      root.append(element);
      const panel = { element, content, born: now, duration: background ? 16000 : 12000, background, count: 0 };
      panels.push(panel);
      return panel;
    }

    function addRow(panel, comment) {
      const row = makeRow(comment);
      if (settings.motion === 'top') panel.content.prepend(row);
      else panel.content.append(row);
      panel.count++;
    }

    function tick(now, nextComment) {
      if (!settings) return;
      // 長時間の非表示から復帰した場合も、期限切れの面へ新着を入れない。
      for (const panel of [...panels]) {
        if (now - panel.born >= panel.duration) remove(panel);
      }
      if (now - lastFront >= 850) {
        lastFront = now;
        const comment = nextComment();
        if (comment || settings.source !== 'comments') {
          if (!currentPanel || currentPanel.count >= 3) currentPanel = createPanel(now, false);
          addRow(currentPanel, comment);
        }
      }
      if (settings.showBack && settings.source !== 'comments' && now - lastBack >= 2000) {
        lastBack = now;
        const panel = createPanel(now, true);
        addRow(panel);
        addRow(panel);
      }
      for (const panel of [...panels]) {
        const progress = Math.max(0, (now - panel.born) / panel.duration);
        const fade = Math.min(1, progress / .12, (1 - progress) / .22);
        const z = panel.background ? -1300 + progress * 900 : -900 + progress * 1100;
        const drift = settings.motion === 'scroll' ? -progress * 80
          : (settings.motion === 'top' ? -progress * 20 : progress * 20);
        panel.element.style.opacity = fade;
        panel.element.style.setProperty('--hologram-nearness', (panel.background ? .45 : 1) * (.2 + .8 * progress));
        panel.element.style.transform = `translateY(${drift}px) translateZ(${z}px) rotateY(${panel.background ? -12 : 8}deg)`;
      }
    }

    function clearComments() {
      for (const panel of [...panels]) {
        if (panel.element.querySelector('.is-comment')) remove(panel);
      }
    }

    return { reset, tick, clearComments };
  }
};
