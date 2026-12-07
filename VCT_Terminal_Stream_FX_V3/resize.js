// 傾き・遠近投影を含む四隅のリサイズ。反対側の角を固定する。
window.TerminalResize = {
  create({ outline, viewport, stage, limits, getValue, onChange }) {
    let drag = null;
    const clamp = (value, range) => Math.min(range[1], Math.max(range[0], value));

    function project(matrix, x, y) {
      const point = matrix.transformPoint(new DOMPoint(x, y));
      return { x: point.x / point.w, y: point.y / point.w };
    }

    function end() {
      const previous = drag;
      drag = null;
      if (previous?.handle.hasPointerCapture(previous.id)) previous.handle.releasePointerCapture(previous.id);
    }

    outline.addEventListener('pointerdown', event => {
      const handle = event.target.closest('.resize-handle');
      if (!handle || outline.hidden || event.button !== 0 || drag) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      const value = getValue();
      const rect = stage.getBoundingClientRect();
      const matrix = new DOMMatrix(getComputedStyle(viewport).transform);
      const sx = handle.dataset.corner.includes('e') ? 1 : -1;
      const sy = handle.dataset.corner.includes('s') ? 1 : -1;
      const opposite = project(matrix, -sx * value.width / 2, -sy * value.height / 2);
      const selected = project(matrix, sx * value.width / 2, sy * value.height / 2);
      drag = {
        handle, id: event.pointerId, value, matrix, sx, sy,
        clientX: event.clientX, clientY: event.clientY,
        scaleX: rect.width / 1920, scaleY: rect.height / 1080,
        anchorX: value.x + value.width / 2 + opposite.x,
        anchorY: value.y + value.height / 2 + opposite.y,
        vectorX: selected.x - opposite.x, vectorY: selected.y - opposite.y
      };
      handle.setPointerCapture(event.pointerId);
    }, true);

    outline.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const d = drag;
      const targetX = d.vectorX + (event.clientX - d.clientX) / d.scaleX;
      const targetY = d.vectorY + (event.clientY - d.clientY) / d.scaleY;
      function vector(width, height) {
        const a = project(d.matrix, d.sx * width / 2, d.sy * height / 2);
        const b = project(d.matrix, -d.sx * width / 2, -d.sy * height / 2);
        return { x: a.x - b.x, y: a.y - b.y };
      }
      let { width, height } = d.value;
      // 投影後の対角ベクトルに一致する寸法を求める。
      for (let i = 0; i < 8; i++) {
        const v = vector(width, height);
        const dx = vector(width + 1, height);
        const dy = vector(width, height + 1);
        const a = dx.x - v.x, b = dy.x - v.x;
        const c = dx.y - v.y, e = dy.y - v.y;
        const determinant = a * e - b * c;
        if (Math.abs(determinant) < .00001) return;
        const errorX = targetX - v.x, errorY = targetY - v.y;
        width = clamp(width + (errorX * e - b * errorY) / determinant, limits.width);
        height = clamp(height + (a * errorY - errorX * c) / determinant, limits.height);
      }
      width = Math.round(width);
      height = Math.round(height);
      const opposite = project(d.matrix, -d.sx * width / 2, -d.sy * height / 2);
      onChange({
        width, height,
        x: Math.round(d.anchorX - width / 2 - opposite.x),
        y: Math.round(d.anchorY - height / 2 - opposite.y)
      });
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) outline.addEventListener(type, end);
    for (const type of ['blur', 'resize', 'pagehide']) window.addEventListener(type, end);
    document.addEventListener('visibilitychange', () => { if (document.hidden) end(); });
    return { end };
  }
};
