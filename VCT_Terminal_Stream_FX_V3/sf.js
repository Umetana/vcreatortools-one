// 受信ブロックを整列させ、補助ログを別レーンで更新する。
window.TerminalSF = {
  create({ viewport, makeRow, releaseRow }) {
    const root = document.createElement('div');
    root.id = 'sf-space';
    root.hidden = true;
    const feed = document.createElement('div');
    feed.className = 'sf-feed';
    const system = document.createElement('div');
    system.className = 'sf-system';
    root.append(feed, system);
    viewport.append(root);
    let settings;
    let lastFeed = 0;
    let lastSystem = 0;

    function remove(element) {
      for (const row of element.querySelectorAll('.is-comment')) releaseRow(row);
      element.remove();
    }

    function clear() {
      for (const element of [...feed.children, ...system.children]) remove(element);
    }

    function trimFeed() {
      const available = viewport.clientHeight * .94;
      while (feed.children.length > 1 && feed.offsetHeight > available) {
        remove(settings.motion === 'top' ? feed.lastElementChild : feed.firstElementChild);
      }
    }

    function trimSystem() {
      while (system.children.length > 1 && system.scrollHeight > system.clientHeight) remove(system.firstElementChild);
    }

    function reset(next, now) {
      clear();
      settings = next;
      root.hidden = !settings;
      if (!settings) return;
      system.hidden = !settings.showBack || settings.source === 'comments';
      root.classList.toggle('single-lane', system.hidden);
      lastFeed = now - 850;
      lastSystem = now - 1600;
    }

    function tick(now, nextComment) {
      if (!settings) return;
      trimFeed();
      if (now - lastFeed >= 850) {
        lastFeed = now;
        const comment = nextComment();
        if (comment || settings.source !== 'comments') {
          const previousPositions = new Map([...feed.children].map(block => [block, block.offsetTop]));
          const block = document.createElement('section');
          block.className = comment ? 'sf-block is-reception' : 'sf-block';
          block.append(makeRow(comment));
          if (settings.motion === 'top') feed.prepend(block);
          else feed.append(block);
          trimFeed();
          if (settings.motion === 'scroll') {
            for (const [block, top] of previousPositions) {
              if (!block.isConnected || top === block.offsetTop) continue;
              block.animate(
                [{ transform: `translateY(${top - block.offsetTop}px)` }, { transform: 'translateY(0)' }],
                { duration: 350, easing: 'ease-out' }
              );
            }
          }
        }
      }
      if (!system.hidden && now - lastSystem >= 1600) {
        lastSystem = now;
        const block = document.createElement('div');
        block.append(makeRow());
        system.append(block);
      }
      if (!system.hidden) trimSystem();
    }

    function clearComments() {
      for (const block of [...feed.children]) {
        if (block.querySelector('.is-comment')) remove(block);
      }
    }

    return { reset, tick, clearComments };
  }
};
