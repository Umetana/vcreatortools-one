// 実コメントのまとまりを保ち、疑似ログを速度・方向の異なる断片にする。
window.TerminalPunk = {
  create({ viewport, makeRow, releaseRow }) {
    const root = document.createElement('div');
    root.id = 'punk-space';
    root.hidden = true;
    viewport.append(root);
    const tracks = [850, 430, 1350].map((interval, index) => {
      const element = document.createElement('div');
      element.className = `punk-track punk-track-${index}`;
      root.append(element);
      return { element, interval, index, lastStep: 0 };
    });
    let settings;
    let nextNoise = 0;
    let noiseEnd = 0;

    function remove(row) {
      if (!row) return;
      releaseRow(row);
      row.remove();
    }

    function fragment(comment) {
      const row = makeRow(comment);
      row.style.width = `${68 + Math.random() * 30}%`;
      row.style.marginLeft = `${Math.random() * 16}%`;
      if (!comment && settings.source !== 'comments' && Math.random() < .2) {
        // 文字の欠損は演出専用の疑似データに限定する。
        const text = row.textContent;
        const at = Math.floor(text.length / 3);
        row.textContent = text.slice(0, at) + ' ▒▒ ' + text.slice(at + 3);
      }
      return row;
    }

    function reset(next, now) {
      for (const track of tracks) {
        for (const row of [...track.element.children]) remove(row);
        track.element.style.transform = '';
        track.lastStep = now;
      }
      settings = next;
      root.hidden = !settings;
      root.classList.remove('has-interference');
      nextNoise = now + 6000;
      noiseEnd = 0;
      if (!settings) return;
      for (const track of tracks) {
        track.element.hidden = track.index > 0 && (!settings.showBack || settings.source === 'comments');
      }
      root.classList.toggle('single-lane', tracks[1].element.hidden);
    }

    function tick(now, nextComment) {
      if (!settings) return;
      if (now >= nextNoise) {
        noiseEnd = now + 180;
        nextNoise = now + 6000 + Math.random() * 4000;
      }
      root.classList.toggle('has-interference', now < noiseEnd);
      for (const track of tracks) {
        if (track.element.hidden) continue;
        const rowHeight = parseFloat(getComputedStyle(track.element).lineHeight);
        const capacity = Math.max(1, Math.ceil(viewport.clientHeight / rowHeight) + 2);
        const newestAtTop = settings.motion === 'top' || (settings.motion === 'scroll' && track.index === 1);
        const oldest = () => newestAtTop ? track.element.lastElementChild : track.element.firstElementChild;
        while (track.element.children.length > capacity) remove(oldest());
        if (settings.motion === 'scroll') {
          while (track.element.children.length < capacity) {
            const row = fragment();
            if (newestAtTop) track.element.append(row);
            else track.element.prepend(row);
          }
        }
        if (now - track.lastStep >= track.interval) {
          track.lastStep = now;
          const comment = track.index === 0 ? nextComment() : null;
          if (comment || settings.source !== 'comments' || settings.motion === 'scroll') {
            if (track.element.children.length >= capacity) remove(oldest());
            const row = fragment(comment);
            if (newestAtTop) track.element.prepend(row);
            else track.element.append(row);
          }
        }
        if (settings.motion === 'scroll') {
          const progress = (now - track.lastStep) / track.interval;
          const extra = capacity * rowHeight - viewport.clientHeight;
          const offset = newestAtTop ? -rowHeight + progress * rowHeight : -extra - progress * rowHeight;
          track.element.style.transform = `translateY(${offset}px)`;
        }
      }
    }

    function clearComments() {
      for (const row of [...root.querySelectorAll('.is-comment')]) {
        if (settings.motion === 'scroll') row.replaceWith(fragment());
        else row.remove();
        releaseRow(row);
      }
    }

    return { reset, tick, clearComments };
  }
};
