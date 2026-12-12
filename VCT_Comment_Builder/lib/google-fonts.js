// 選択されたGoogle Fontsの書体だけをブラウザーで読み込む。
(() => {
  'use strict';
  const families = Object.freeze(['Noto Sans JP', 'Noto Serif JP', 'Zen Maru Gothic']);
  const validName = name => typeof name === 'string' && name === name.trim() &&
    /^[\p{L}\p{N}][\p{L}\p{M}\p{N} .'-]{0,127}$/u.test(name);
  const sample = 'Aa09 日本語あいうえおカタカナ';

  function create(onChange) {
    let current;
    function clear() {
      if (!current) return;
      clearTimeout(current.timer);
      current.link.onload = current.link.onerror = null;
      current.link.remove();
      current = undefined;
    }
    function load(name) {
      if (!validName(name) || current?.name === name) return;
      clear();
      const link = document.createElement('link');
      const request = { name, link, status: 'loading' };
      current = request;
      const url = new URL('https://fonts.googleapis.com/css2');
      const listed = families.includes(name);
      url.searchParams.set('family', listed ? name + ':wght@400;700' : name);
      url.searchParams.set('display', 'swap');
      link.rel = 'stylesheet';
      link.referrerPolicy = 'no-referrer';
      link.href = url.href;
      request.timer = setTimeout(() => finish('failed'), 10000);
      function finish(status) {
        if (current !== request || request.status !== 'loading') return;
        request.status = status;
        clearTimeout(request.timer);
        link.onload = link.onerror = null;
        if (status === 'failed') link.remove();
        onChange(name, status);
      }
      link.onerror = () => finish('failed');
      link.onload = async () => {
        try {
          const weights = listed ? [400, 700] : [400];
          const faces = await Promise.all(weights.map(weight =>
            document.fonts.load(`${weight} 24px ${JSON.stringify(name)}`, sample)));
          finish(faces.every(group => group.length) ? 'ready' : 'failed');
        } catch {
          finish('failed');
        }
      };
      document.head.append(link);
    }
    return {
      load,
      clear,
      status: name => current?.name === name ? current.status : undefined,
      retry(name) {
        if (current?.name !== name || current.status !== 'failed') return;
        clear();
        load(name);
      }
    };
  }
  window.VCTGoogleFonts = Object.freeze({ families, validName, create });
})();
