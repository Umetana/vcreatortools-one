// ギフトカードの配置と保存を通常ログから独立して管理する。
(() => {
  'use strict';
  window.VCTGiftBoard = function create({ stage, key, renderCard, report, onEditing }) {
    const layer = document.createElement('div');
    layer.className = 'gift-board';
    layer.hidden = true;
    stage.append(layer);
    let entries = [];
    let enabled = false;
    let editing = false;
    let width = 420;
    let drag;
    try {
      const stored = key && localStorage.getItem(key);
      if (stored) {
        const value = JSON.parse(stored);
        if (value?.version !== 1 || !Array.isArray(value.entries) ||
            !value.entries.every(entry => entry?.comment && Number.isFinite(entry.x) && Number.isFinite(entry.y))) throw Error();
        entries = value.entries;
      }
    } catch { report('保存したギフトカードを読み込めませんでした。'); }

    function save(next) {
      try {
        if (key) {
          if (next.length) localStorage.setItem(key, JSON.stringify({ version: 1, entries: next }));
          else localStorage.removeItem(key);
        }
        entries = next;
        return true;
      } catch {
        report('ギフトカードの保存に失敗しました。');
        return false;
      }
    }

    function clamp(element, x, y) {
      return {
        x: Math.round(Math.min(Math.max(0, stage.clientWidth - element.offsetWidth), Math.max(0, x))),
        y: Math.round(Math.min(Math.max(0, stage.clientHeight - element.offsetHeight), Math.max(0, y)))
      };
    }
    function place(element, position) {
      Object.assign(element.style, { left: position.x + 'px', top: position.y + 'px' });
    }
    function createCard(entry) {
      const wrapper = document.createElement('div');
      wrapper.className = 'gift-board-card';
      wrapper.append(renderCard(entry.comment));
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.setAttribute('aria-label', '配置したギフトカードを削除');
      remove.onclick = () => {
        if (editing && save(entries.filter(other => other !== entry))) render();
      };
      wrapper.append(remove);
      wrapper.onpointerdown = event => {
        if (!editing || drag || event.button !== 0 || event.target.closest('button')) return;
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        event.preventDefault();
        drag = { entry, wrapper, id: event.pointerId, x: event.clientX, y: event.clientY,
          left: wrapper.offsetLeft, top: wrapper.offsetTop,
          scaleX: stage.clientWidth / rect.width, scaleY: stage.clientHeight / rect.height };
        wrapper.style.zIndex = '1';
        wrapper.setPointerCapture(event.pointerId);
      };
      wrapper.onpointermove = event => {
        if (drag?.id !== event.pointerId) return;
        const x = drag.left + (event.clientX - drag.x) * drag.scaleX;
        const y = drag.top + (event.clientY - drag.y) * drag.scaleY;
        place(wrapper, clamp(wrapper, x, y));
      };
      wrapper.onpointerup = event => {
        if (drag?.id !== event.pointerId) return;
        drag = null;
        save([...entries.filter(other => other !== entry), { ...entry, x: wrapper.offsetLeft, y: wrapper.offsetTop }]);
        render();
      };
      wrapper.onlostpointercapture = () => {
        if (drag?.wrapper !== wrapper) return;
        drag = null;
        render();
      };
      return wrapper;
    }
    function render() {
      drag = undefined;
      layer.hidden = !enabled;
      layer.classList.toggle('is-editing', editing);
      layer.style.setProperty('--gift-board-width', width + 'px');
      layer.replaceChildren(...(enabled ? entries.map(createCard) : []));
      for (const [index, element] of Array.from(layer.children).entries()) {
        const entry = entries[index];
        place(element, clamp(element, entry.x, entry.y));
      }
    }
    return {
      configure(options) {
        enabled = !!options?.enabled;
        width = options?.width ?? 420;
        if (!enabled && editing) this.setEditing(false);
        else render();
      },
      setEditing(next) {
        editing = enabled && !!next;
        render();
        onEditing(editing);
      },
      add(comment) {
        if (!enabled) return;
        const entry = { comment };
        const element = createCard(entry);
        layer.append(element);
        Object.assign(entry, clamp(element, Math.random() * Math.max(0, stage.clientWidth - element.offsetWidth),
          Math.random() * Math.max(0, stage.clientHeight - element.offsetHeight)));
        if (save([...entries, entry])) place(element, entry);
        else element.remove();
      },
      clear() {
        if (!save([])) return false;
        render();
        return true;
      }
    };
  };
})();
