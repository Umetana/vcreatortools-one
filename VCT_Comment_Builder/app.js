(() => {
  'use strict';
  const builder = document.body.dataset.mode === 'builder';
  const templateVersion = '4.3.0';
  const popupMessageEffectsVersion = '4.1.0';
  const motionVersion = '4.2.0';
  const verticalWritingVersion = '4.3.0';
  const trialLetterSpacing = false;
  const firstTemplateVersion = '4.0.0';
  const labels = { avatar: 'アイコン', name: '名前', message: '本文' };
  const giftColorDefaults = { enabled: false, background: 90, border: 100 };
  const validStrength = value => Number.isInteger(value) && value >= 0 && value <= 100;
  const categoryPalette = [
    { id: 'member', label: 'メンバーの通常投稿', background: '#123f3d', border: '#61d2b0' },
    { id: 'membership', label: 'メンバーイベント', background: '#0f9d58', border: '#0f9d58' },
    { id: 'support', label: '支援・ギフト', background: '#4a3523', border: '#ffc071' }
  ];
  const categoryColorFields = [{ key: 'background', label: '背景色' }, { key: 'border', label: '左枠の色' }];
  const isHexColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const glowColors = { base: '元の色', custom: '指定色' };
  const lightingFields = [
    { key: 'gradient', label: '背景のグラデーション', initial: 'none', options: { none: 'なし', linear: '直線', radial: '中央から周囲へ' } },
    { key: 'gradientColor', label: 'グラデーションの終点色', initial: '#ff3ca4' },
    { key: 'gradientAngle', label: '直線の角度（度）', initial: 135, max: 360, step: 1 },
    { key: 'frameGlow', label: '輪郭の発光幅（px・0で無効）', initial: 0, max: 40, step: 1 },
    { key: 'frameGlowSource', label: '輪郭の発光色', initial: 'base', options: glowColors },
    { key: 'frameGlowColor', label: '輪郭の指定色', initial: '#00eaff' },
    { key: 'frameGlowMotion', label: '輪郭の発光の動き', initial: 'steady', options: { steady: '一定', pulse: 'ゆっくり明滅' } }
  ];
  const textLightingFields = [
    { key: 'textGlow', label: '文字の発光幅（px・0で無効）', initial: 0, max: 24, step: 1 },
    { key: 'textGlowSource', label: '文字の発光色', initial: 'base', options: glowColors },
    { key: 'textGlowColor', label: '文字の指定色', initial: '#00eaff' }
  ];
  const areaCorners = [
    { key: 'topLeft', label: '左上' }, { key: 'topRight', label: '右上' },
    { key: 'bottomLeft', label: '左下' }, { key: 'bottomRight', label: '右下' }
  ];
  const areaDecorationFields = [
    ...areaCorners.flatMap(({ key, label }) => [
      { key, label: label + 'の絵文字・短い文字', initial: '', text: true },
      { key: key + 'Image', label: label + 'の画像', initial: '', asset: true }
    ]),
    { key: 'decorationSize', label: '飾りの大きさ（px）', initial: 32, min: 8, max: 120, step: 1 },
    { key: 'decorationOpacity', label: '飾りの不透明度（%）', initial: 100, max: 100, step: 1 },
    { key: 'decorationInset', label: '角からの距離（px）', initial: 12, max: 120, step: 1 }
  ];
  const imageRotationField = { key: 'imageRotation', label: '画像の回転', initial: '0',
    options: { 0: '0°', 90: '90°', 180: '180°', 270: '270°' } };
  const areaImageFields = [
    { key: 'image', label: '台紙画像', initial: '', asset: true },
    imageRotationField,
    { key: 'imageFit', label: '枠への合わせ方', initial: 'stretch', options: {
      stretch: '枠に合わせて伸縮', cover: '比率を保って枠を埋める', contain: '比率を保って全体を表示', slice: '四隅を保つ（9スライス）'
    } },
    { key: 'imageOpacity', label: '画像の不透明度（%）', initial: 100, max: 100, step: 1 },
    { key: 'imageScale', label: '画像倍率（%）', initial: 100, min: 50, max: 300, step: 1 },
    { key: 'imageX', label: '画像の横位置（%）', initial: 50, max: 100, step: 1 },
    { key: 'imageY', label: '画像の縦位置（%）', initial: 50, max: 100, step: 1 },
    { key: 'imageSlice', label: '元画像の切取幅（px）', initial: 48, min: 1, max: 512, step: 1 },
    { key: 'imageEdge', label: '表示する縁の幅（px）', initial: 24, min: 1, max: 160, step: 1 }
  ];
  const maxCardImages = 8;
  const cardImageFields = [
    { key: 'image', label: 'カード背景画像', initial: '', asset: true },
    { key: 'images', label: 'ランダム背景の候補（1行1枚・最大8枚）', initial: [], assetList: true },
    imageRotationField,
    { key: 'imageFit', label: '枠への合わせ方', initial: 'stretch', options: {
      stretch: '枠に合わせて伸縮', cover: '比率を保って枠を埋める', contain: '比率を保って全体を表示'
    } },
    { key: 'imageOpacity', label: '画像の不透明度（%）', initial: 100, max: 100, step: 1 },
    { key: 'imageX', label: '画像の横位置（%）', initial: 50, max: 100, step: 1 },
    { key: 'imageY', label: '画像の縦位置（%）', initial: 50, max: 100, step: 1 }
  ];
  const cardInsetFields = [
    { key: 'insetTop', label: '上（%）', initial: 0, max: 30, step: 1 },
    { key: 'insetBottom', label: '下（%）', initial: 0, max: 30, step: 1 },
    { key: 'insetLeft', label: '左（%）', initial: 0, max: 30, step: 1 },
    { key: 'insetRight', label: '右（%）', initial: 0, max: 30, step: 1 }
  ];
  const cardStyleFields = [
    { key: 'background', label: '背景色', initial: '#192638' },
    { key: 'opacity', label: '背景の不透明度（%）', initial: 94.12, max: 100, step: 0.01 },
    { key: 'nameColor', label: '名前の色', initial: '#eef5fb' },
    { key: 'messageColor', label: '本文の色', initial: '#eef5fb' },
    { key: 'paddingX', label: '左右の余白（em）', initial: 0.7, max: 2, step: 0.05 },
    { key: 'paddingY', label: '上下の余白（em）', initial: 0.5, max: 2, step: 0.05 },
    { key: 'radius', label: '角丸（px）', initial: 8, max: 64, step: 1 },
    { key: 'borderColor', label: '枠線の色', initial: '#82daca' },
    { key: 'borderWidth', label: '枠線の太さ（px）', initial: 4, max: 24, step: 1 },
    { key: 'borderOpacity', label: '枠線の不透明度（%）', initial: 100, max: 100, step: 1 },
    ...(trialLetterSpacing ? [{ key: 'letterSpacing', label: 'カードの文字間隔（px・試験）', initial: 0, max: 8, step: 1 }] : []),
    ...lightingFields, ...textLightingFields, ...cardImageFields, ...cardInsetFields
  ];
  const areaStyleFields = [
    { key: 'background', label: '背景色', initial: '#192638' },
    { key: 'opacity', label: '背景の不透明度（%）', initial: 0, max: 100, step: 1 },
    { key: 'borderColor', label: '外枠の色', initial: '#82daca' },
    { key: 'borderWidth', label: '外枠の太さ（px）', initial: 0, max: 24, step: 1 },
    { key: 'borderOpacity', label: '外枠の不透明度（%）', initial: 100, max: 100, step: 1 },
    { key: 'radius', label: '角丸（px）', initial: 0, max: 64, step: 1 },
    { key: 'paddingX', label: '欄の左右の余白（px）', initial: 0, max: 160, step: 1 },
    { key: 'paddingY', label: '欄の上下の余白（px）', initial: 0, max: 160, step: 1 },
    ...lightingFields, ...areaDecorationFields, ...areaImageFields
  ];
  const appearanceGroups = [
    { key: 'cardStyle', id: 'card-style', label: 'カードの見た目', fields: cardStyleFields },
    { key: 'areaStyle', id: 'area-style', label: 'コメント欄の見た目', fields: areaStyleFields }
  ];
  function validCardStyleValue(field, value) {
    if (field.options) return typeof value === 'string' && Object.hasOwn(field.options, value);
    if (field.asset) return typeof value === 'string' && (value === '' || Boolean(styleAssetUrl(value)));
    if (field.assetList) return Array.isArray(value) && value.length <= maxCardImages &&
      value.every(path => typeof path === 'string' && Boolean(styleAssetUrl(path))) && new Set(value).size === value.length;
    if (field.text) return typeof value === 'string' && value.length <= 16 && !/[\r\n]/.test(value) &&
      (!field.required || value.trim().length > 0);
    if (field.max === undefined) return isHexColor(value);
    const steps = value / field.step;
    return Number.isFinite(value) && value >= (field.min ?? 0) && value <= field.max && Math.abs(steps - Math.round(steps)) < 1e-8;
  }
  function styleAssetUrl(value) {
    if (value.length > 512 || /[\r\n\t\\]/.test(value)) return '';
    try {
      if (/^https:\/\//i.test(value)) {
        const url = new URL(value);
        return url.username || url.password ? '' : url.href;
      }
      if (value.startsWith('assets/')) {
        const base = new URL('assets/', location.href);
        const url = new URL(value, location.href);
        if (url.href.startsWith(base.href) && url.pathname !== base.pathname) return url.href;
      }
    } catch { /* 不正な画像URLは設定に使わない。 */ }
    return '';
  }
  function rgbChannels(color) {
    return color.slice(1).match(/../g).map(channel => parseInt(channel, 16)).join(' ');
  }
  function backgroundGradient(style, start, opacity) {
    const end = `rgb(${rgbChannels(style.gradientColor ?? '#ff3ca4')} / ${opacity})`;
    if (style.gradient === 'linear') return `linear-gradient(${style.gradientAngle ?? 135}deg, ${start}, ${end})`;
    if (style.gradient === 'radial') return `radial-gradient(ellipse at center, ${start}, ${end})`;
    return '';
  }
  function frameGlow(style, baseColor) {
    const width = style.frameGlow || 0;
    const color = style.frameGlowSource === 'custom' ? (style.frameGlowColor ?? '#00eaff') : baseColor;
    return width ? `0 0 ${width}px ${color}, inset 0 0 ${width / 2}px ${color}` : '';
  }
  function appearanceFields(group, fields) {
    return fields.map(field => {
      const id = group.id + '-' + field.key;
      if (field.assetList) return `<label class="card-asset-list">${field.label}<textarea id="${id}" rows="3" spellcheck="false" placeholder="https://… または assets/…"></textarea></label>`;
      const control = field.options
        ? `<select id="${id}">${Object.entries(field.options).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select>`
        : `<input id="${id}" ${field.asset ? 'type="text" maxlength="512" placeholder="https://… または assets/…" spellcheck="false"'
          : field.text ? 'type="text" maxlength="16"'
          : field.max !== undefined
          ? `type="number" min="${field.min ?? 0}" max="${field.max}" step="${field.step}"`
          : builder ? 'type="color"' : 'type="text" maxlength="7" placeholder="#RRGGBB" spellcheck="false"'}>`;
      return `<label>${field.label}${control}</label>`;
    }).join('');
  }
  const placementFields = [
    { key: 'x', label: '左から（px）', min: 0, max: 1920, initial: 58 },
    { key: 'y', label: '上から（px）', min: 0, max: 1080, initial: 32 },
    { key: 'width', label: '幅（px）', min: 160, max: 1920, initial: 440 },
    { key: 'height', label: '高さ（px）', min: 80, max: 1080, initial: 1015 },
    { key: 'scale', label: '倍率', min: 0.1, max: 3, initial: 1 }
  ];
  const defaultPlacement = () => Object.fromEntries(placementFields.map(f => [f.key, f.initial]));
  const fontChoices = {
    default: { label: '標準', family: '' },
    sans: { label: 'ゴシック', family: 'Meiryo, "Hiragino Kaku Gothic ProN", var(--default-font)' },
    serif: { label: '明朝', family: '"Yu Mincho", "Hiragino Mincho ProN", serif' },
    mono: { label: '等幅', family: 'Consolas, "MS Gothic", monospace' }
  };
  const maxFontNameLength = 128;
  const validFontName = name => typeof name === 'string' && name.length > 0 &&
    name.length <= maxFontNameLength && name === name.trim() && !/[\p{Cc}\u2028\u2029]/u.test(name);
  const { families: googleFonts, validName: validGoogleFontName, create: createGoogleFontLoader } = window.VCTGoogleFonts;
  const fontSources = { standard: '標準候補', local: 'ローカル', google: 'Google Fonts（試験）' };
  const googleFontLoader = createGoogleFontLoader((name, state) => {
    if (config.font?.kind !== 'google' || config.font.name !== name) return;
    const register = pendingGoogleFontRegistration === name;
    if (register) pendingGoogleFontRegistration = undefined;
    refreshGoogleFontStatus();
    if (state === 'ready') {
      render();
      if (register) updateGoogleFontFavorite(name, true);
    }
  });
  function cardFont(font) {
    if (font?.kind !== 'google' || font.name !== pendingGoogleFontRegistration) pendingGoogleFontRegistration = undefined;
    if (font?.kind === 'google') {
      googleFontLoader.load(font.name);
      return googleFontLoader.status(font.name) === 'ready' ? JSON.stringify(font.name) + ', var(--default-font)' : '';
    }
    googleFontLoader.clear();
    if (font?.kind === 'local') return font.name ? JSON.stringify(font.name) + ', var(--default-font)' : '';
    return fontChoices[font?.kind ?? 'default'].family;
  }
  function validFont(font) {
    if (!font || typeof font.kind !== 'string') return false;
    const count = Object.keys(font).length;
    if (font.kind === 'local') return count === 2 && (font.name === '' || validFontName(font.name));
    if (font.kind === 'google') return count === 2 && validGoogleFontName(font.name);
    return count === 1 && Object.hasOwn(fontChoices, font.kind);
  }
  const preset = () => ({
    schemaVersion: 1, layout: 'vertical-stack', fontSize: 24,
    underbar: { textMode: 'ellipsis' },
    components: Object.keys(labels).map(id => ({ id, enabled: true }))
  });
  const messageModes = { ellipsis: '1行で省略', wrap: '折り返して全文表示', scroll: '1行で横スクロール' };
  const messageSpeed = { initial: 55, min: 20, max: 250 };
  const storageKey = 'vct-comment-v4:' + location.pathname + location.search;
  const compatibleSettingsKey = `${storageKey}:compatible:${templateVersion}`;
  const cards = document.querySelector('#cards');
  const stage = document.querySelector('#stage');
  const areaBackdrop = document.createElement('div');
  areaBackdrop.className = 'comment-area-backdrop';
  areaBackdrop.setAttribute('aria-hidden', 'true');
  function createAreaImage() {
    const image = document.createElement('img');
    image.alt = '';
    image.hidden = true;
    image.onload = () => { image.hidden = false; };
    image.onerror = () => { image.hidden = true; };
    return image;
  }
  function updateAreaImage(image, url) {
    if ((image.getAttribute('src') || '') === url) return;
    image.hidden = true;
    if (url) image.src = url;
    else image.removeAttribute('src');
  }
  const areaArt = document.createElement('div');
  areaArt.className = 'area-art';
  const areaImage = createAreaImage();
  const areaArtFrame = document.createElement('div');
  areaArtFrame.className = 'area-art-frame';
  areaArtFrame.append(areaImage);
  areaArt.append(areaArtFrame);
  areaBackdrop.append(areaArt);
  const cornerDecorations = areaCorners.map(({ key }) => {
    const ornament = document.createElement('span');
    ornament.className = 'area-ornament';
    ornament.dataset.corner = key;
    areaBackdrop.append(ornament);
    const image = createAreaImage();
    const fallback = document.createElement('span');
    ornament.append(image, fallback);
    return { image, fallback };
  });
  cards.before(areaBackdrop);
  const boardKinds = {
    superchat: 'スーパーチャット', supersticker: 'スーパーステッカー', jewel: 'ジュエル',
    membership_gift: 'メンギフ送信', membership_gift_received: 'メンギフ受取', unknown: 'その他のギフト'
  };
  const defaultBoard = { enabled: false, width: 420, kinds: ['superchat'] };
  let board;
  const items = [];
  let config = preset();
  const defaultMessageMode = () => config.layout === 'underbar' ? config.underbar?.textMode ?? 'wrap' : 'wrap';
  const stackFields = [
    { key: 'direction', initial: 'down', label: '積み方向', options: { down: '下積み', up: '上積み' } },
    { key: 'limit', initial: 5, label: '最大表示件数', min: 1, max: 50 },
    { key: 'gap', initial: 8, label: 'カード間隔（px）', min: 0, max: 100 },
    { key: 'seconds', initial: 0, label: '自動非表示（秒・0で無効）', min: 0, max: 600 },
    { key: 'topInset', initial: '', label: '上から除く（%）', min: 0, max: 95, optional: true },
    { key: 'bottomInset', initial: '', label: '下から除く（%）', min: 0, max: 95, optional: true },
    { key: 'fit', initial: false, label: '収まらない古いカードを隠す', checkbox: true }
  ];
  const messageMotionField = { key: 'messageMotion', initial: 'none', label: '表示中の本文の動き（試験）',
    options: { none: 'なし', sway: 'ゆっくり左右に傾く', float: 'ふわっと浮き沈み', shake: '小さく震える' } };
  const messageTiltField = { key: 'messageTilt', initial: 3, label: '本文の傾き（±°）', min: 1, max: 8 };
  const messageMotionFields = [messageMotionField, messageTiltField];
  const defaultVerticalHeight = 300;
  const verticalFields = [
    { key: 'writing', initial: 'horizontal', label: '本文の書字方向', options: { horizontal: '横書き', vertical: '縦書き（試験）' } },
    { key: 'verticalOrientation', initial: 'mixed', label: '縦書きの英数字',
      options: { mixed: '横倒し', upright: '一文字ずつ正立' } },
    { key: 'verticalHeight', initial: defaultVerticalHeight, label: '縦書き本文の高さ（px）', min: 120, max: 720 },
    { key: 'verticalLayout', initial: 'body', label: '縦書きカードの配置',
      options: { body: '本文のみ縦組み', columns: '表示要素を右から縦組み',
        'badge-top': '上段に横書きバッジ' } },
    { key: 'verticalWidth', initial: 'fixed', label: '縦組みカードの幅',
      options: { fixed: '固定幅', auto: '本文の列数に合わせる' } }
  ];
  const motionVerticalWidth = { key: 'verticalMaxWidth', initial: 280, label: '縦組みカード幅（px）', min: 160, max: 1200 };
  const popupFields = [
    ...verticalFields,
    { key: 'position', initial: 'random', label: '表示位置', options: { random: '画面全体にランダム', anchor: 'コメント欄の基準位置付近' } },
    { key: 'x', initial: 50, label: '中心X（%）', min: 0, max: 100, anchorOnly: true },
    { key: 'y', initial: 50, label: '中心Y（%）', min: 0, max: 100, anchorOnly: true },
    { key: 'spreadX', initial: 8, label: '左右のばらつき（±%）', min: 0, max: 100, anchorOnly: true },
    { key: 'spreadY', initial: 6, label: '上下のばらつき（±%）', min: 0, max: 100, anchorOnly: true },
    { key: 'width', initial: 420, label: 'カード幅（px）', min: 160, max: 1200 },
    { key: 'scale', initial: 100, label: 'カード倍率（%）', min: 25, max: 200 },
    { key: 'tilt', initial: 0, label: '傾きのばらつき（±°）', min: 0, max: 15 },
    { key: 'seconds', initial: 6, label: '保持時間（秒）', min: 1, max: 30 },
    { key: 'limit', initial: 12, label: '最大表示件数', min: 1, max: 50 }
  ];
  const underbarFields = [
    { key: 'direction', initial: 'rtl', label: '流れる方向', options: { rtl: '右から左', ltr: '左から右' } },
    { key: 'lanes', initial: 1, label: 'レーン数', min: 1, max: 5 },
    { key: 'laneMode', initial: 'available', label: 'レーンの振り分け', options: { available: '空き優先', sequence: '順番', random: 'ランダム' } },
    { key: 'laneGap', initial: 20, label: 'レーン間の上下間隔（px）', min: 0, max: 200 },
    { key: 'speed', initial: 140, label: '移動速度（px/秒）', min: 30, max: 600 },
    { key: 'gap', initial: 60, label: 'カード間隔（px）', min: 0, max: 300 },
    { key: 'width', initial: 600, label: 'カード最大幅（px）', min: 180, max: 1200 },
    { key: 'scale', initial: 100, label: 'カード倍率（%）', min: 25, max: 200 },
    { key: 'bottom', initial: 28, label: '画面下端から（px）', min: 0, max: 500 },
    { key: 'queue', initial: 20, label: '待機上限', min: 1, max: 100 }
  ];
  const layoutOptions = [
    { key: 'stack', layout: 'vertical-stack', label: '縦積み', fields: stackFields },
    { key: 'popup', layout: 'popup', label: 'ポップアップ', fields: popupFields },
    { key: 'underbar', layout: 'underbar', label: 'Underbar横流し', fields: underbarFields },
    { key: 'motion', layout: 'motion', label: 'モーション表示', fields: [
      ...verticalFields,
      motionVerticalWidth,
      { key: 'fall', initial: 'straight', label: 'カードの動き',
        options: { straight: '真下に降る', sway: '左右に揺れながら降る', meteor: '斜めに降る（流星）',
          rise: '下からふわっと浮く', slide: '横から入って止まる' } },
      { key: 'typingDirection', initial: 'reading', label: '縦書きの文字送り方向',
        options: { reading: '読む順（先頭から）', travel: '進行方向に合わせる（試験）' } },
      { key: 'typingOverflow', initial: 'ellipsis', label: '進行方向に合わせる時の長文',
        options: { ellipsis: '一列に省略（…）', full: '全文を一列で流す' } },
      { key: 'fullLineExit', initial: 'natural', label: '全文一列の終了方法',
        options: { natural: '画面外まで流す', fade: '指定秒数でフェードアウト' } },
      { key: 'fullLineFadeAfter', initial: 3, label: 'フェード開始まで（秒）', min: .5, max: 30, step: .5 },
      { key: 'swayWidth', initial: 42, label: '左右の揺れ幅（±px）', min: 0, max: 180 },
      { key: 'fallAngle', initial: 25, label: '進行角度（度・右が＋）', min: -50, max: 50 },
      { key: 'cardAngle', initial: 8, label: 'カードの傾き（度）', min: -30, max: 30 },
      { key: 'tail', initial: false, label: '流星に光の尾を付ける', checkbox: true },
      { key: 'tailStyle', initial: 'rear', label: '光の粒の出方',
        options: { rear: '後端から広がる', entry: '先端から両脇に流れる（大気圏突入）' } },
      { key: 'tailStrength', initial: 100, label: '光の粒の量（%）', min: 25, max: 250 },
      { key: 'x', initial: 50, label: '出現位置X（画面の%）', min: 0, max: 100 },
      { key: 'y', initial: -48, label: '出現位置Y（画面上端からのpx）', min: -1080, max: 0 },
      { key: 'spreadX', initial: 36, label: 'Xのばらつき（±%）', min: 0, max: 50 },
      { key: 'spreadY', initial: 32, label: 'Yのばらつき（±px）', min: 0, max: 540 },
      { key: 'speed', initial: 200, label: '落下速度（px/秒）', min: 40, max: 900 },
      { key: 'riseY', initial: 82, label: '浮上する出現位置Y（画面の%）', min: 0, max: 100, riseOnly: true },
      { key: 'riseSpreadY', initial: 8, label: '浮上するYのばらつき（±%）', min: 0, max: 50, riseOnly: true },
      { key: 'riseSpeed', initial: 120, label: '浮上速度（px/秒）', min: 40, max: 900, riseOnly: true },
      { key: 'slideDirection', initial: 'ltr', label: '入る方向', options: { ltr: '左から右', rtl: '右から左' }, slideOnly: true },
      { key: 'slideX', initial: 50, label: '停止位置X（画面の%）', min: 0, max: 100, slideOnly: true },
      { key: 'slideY', initial: 60, label: '停止位置Y（画面の%）', min: 0, max: 100, slideOnly: true },
      { key: 'slideSpreadX', initial: 12, label: '停止位置Xのばらつき（±%）', min: 0, max: 50, slideOnly: true },
      { key: 'slideSpreadY', initial: 18, label: '停止位置Yのばらつき（±%）', min: 0, max: 50, slideOnly: true },
      { key: 'slideHold', initial: 1.5, label: '停止時間（秒）', min: .5, max: 10, step: .5, slideOnly: true }
    ] }
  ];
  function layoutValues(group, fields) {
    return Object.fromEntries(fields.map(field => [field.key, config[group]?.[field.key] ?? field.initial]));
  }
  function messageMotionValue(field) {
    const legacy = config.layout === 'popup' && config.messageMotion === undefined ? config.popup : undefined;
    return config[field.key] ?? legacy?.[field.key] ?? field.initial;
  }
  function validLayoutValue(field, value) {
    if (field.checkbox) return typeof value === 'boolean';
    return field.options ? typeof value === 'string' && Object.hasOwn(field.options, value)
      : typeof value === 'number' && Number.isInteger(value / (field.step ?? 1)) && value >= field.min && value <= field.max;
  }
  function validStackInsets(stack) {
    return (stack.topInset ?? 0) + (stack.bottomInset ?? 0) <= 95;
  }
  function hasStackInsets() {
    return config.layout === 'vertical-stack' &&
      (config.stack?.topInset !== undefined || config.stack?.bottomInset !== undefined);
  }
  const rainDefaults = { enabled: false, emoji: '♥️', count: 12 };
  const rainMotionFields = [
    { key: 'origin', label: '出現位置', initial: 'auto', options: {
      auto: '動きに合わせる', above: '画面外の上', top: '画面内の上部', screen: '画面全体', below: '画面外の下'
    } },
    { key: 'motion', label: '絵文字の動き', initial: 'fall', options: {
      fall: 'まっすぐ降る', 'down-left': '左下へ降る', 'down-right': '右下へ降る',
      rise: '上へ昇る', float: 'ふわっと浮いて消える', flutter: '葉・羽根のように舞い落ちる'
    } },
    { key: 'size', label: '大きさ（px）', initial: 40, min: 12, max: 120, step: 1 },
    { key: 'speed', label: '速さ（%）', initial: 100, min: 50, max: 250, step: 1 }
  ];
  function rainSettings() {
    return { ...rainDefaults, ...layoutValues('rain', rainMotionFields), ...config.rain };
  }
  const decorationKinds = ['plain', 'glow', 'heart', 'stars', 'emoji'];
  const decorationTargets = ['support', 'support-membership', 'all'];
  const cardEmojiFields = [
    { key: 'emoji', label: '絵文字', initial: '🌸', text: true, required: true },
    { key: 'motion', label: '絵文字の動き', initial: 'float', options: {
      float: 'ふわっと浮く', fall: 'まっすぐ降る', 'down-left': '左下へ降る', 'down-right': '右下へ降る',
      flutter: '葉・羽根のように舞い落ちる'
    } },
    { key: 'count', label: '個数', initial: 4, min: 1, max: 12, step: 1 },
    { key: 'size', label: '大きさ（px）', initial: 24, min: 8, max: 56, step: 1 },
    { key: 'speed', label: '速さ（%）', initial: 100, min: 50, max: 250, step: 1 },
    { key: 'opacity', label: '不透明度（%）', initial: 70, max: 100, step: 1 }
  ];
  const flashFields = [
    { key: 'mode', label: '光り方', initial: 'classic', options: {
      classic: '従来の枠発光', glow: '一定の枠発光', shimmer: '光の帯',
      trace: '枠を巡る光', halo: 'Halo（枠の光彩）', aurora: 'Aurora（背景を流れる光）',
      sweep: '光のスキャン', glint: 'きらめき'
    } },
    { key: 'colorMode', label: '発光色の方式', initial: 'fixed', options: { fixed: '指定色', comment: 'コメントの左枠色に連動' } },
    { key: 'color', label: '指定色', initial: '#ffd56b' },
    { key: 'strength', label: '光の強さ（%）', initial: 100, max: 100, step: 1 },
    { key: 'duration', label: '動きの時間（秒）', initial: .9, min: .5, max: 12, step: .1 }
  ];
  function flashValue(field) {
    const flash = config.flash || {};
    if ((flash.mode ?? 'classic') !== 'classic') {
      if (field.key === 'duration') return flash.duration ?? 3;
      if (field.key === 'strength') return flash.strength ?? 75;
    }
    return flash[field.key] ?? field.initial;
  }
  const cardDecoration = () => config.cardDecoration ||
    { kind: config.glow ? 'glow' : 'plain', target: 'support-membership' };
  const rainLayer = document.createElement('div');
  rainLayer.className = 'rain-layer';
  rainLayer.setAttribute('aria-hidden', 'true');
  cards.after(rainLayer);
  function validRain(rain) {
    return rain && Object.keys(rain).every(key => Object.hasOwn(rainDefaults, key) ||
      rainMotionFields.some(field => field.key === key && validLayoutValue(field, rain[key]))) &&
      typeof rain.enabled === 'boolean' &&
      typeof rain.emoji === 'string' && rain.emoji.trim().length > 0 && rain.emoji.length <= 32 &&
      Number.isInteger(rain.count) && rain.count >= 1 && rain.count <= 40;
  }
  const effects = window.VCTEffects;
  const screen = effects.createScreenPlayer(rainLayer);
  window.addEventListener('pagehide', screen.stop);
  const display = window.VCT_DISPLAY;
  const stackFit = display.createStackFit(cards);
  const messageScroller = display.createMessageScroller(cards);
  const observeMessage = card => messageScroller.observe(card, config.messageDisplay?.speed ?? messageSpeed.initial, config.messageDisplay?.loop);
  let serial = 0;
  function removeItem(id) {
    const index = items.findIndex(item => item.displayOrder === id);
    if (index < 0) return;
    items.splice(index, 1);
    const card = cards.children[index];
    messageScroller.remove(card);
    card?.remove();
    if (config.layout === 'vertical-stack' && config.stack?.fit) {
      stackFit.remove(card);
      stackFit.update();
    }
  }
  const lifetime = display.createLifetime(removeItem);
  const fall = display.createFall(cards, removeItem);
  const motionFields = layoutOptions.find(group => group.key === 'motion').fields;
  function syncFall() {
    fall.sync(items, layoutValues('motion', motionFields));
  }
  window.addEventListener('pagehide', fall.reset);
  const ticker = window.VCT_UNDERBAR.create(removeItem, {
    now: () => performance.now(), frame: fn => requestAnimationFrame(fn),
    cancel: id => cancelAnimationFrame(id), width: () => cards.clientWidth
  });
  let tickerSettings;
  function syncTicker() {
    ticker.sync(Array.from(cards.children).reverse(), tickerSettings);
  }
  function displaySettings() {
    const p = layoutValues('popup', popupFields);
    const stack = layoutValues('stack', stackFields);
    return { DISPLAY_MODE: config.layout, MAX_ITEMS: stack.limit, AUTO_HIDE_MS: stack.seconds * 1000,
      POPUP_PLACEMENT: p.position, POPUP_X: p.x, POPUP_Y: p.y, POPUP_SPREAD_X: p.spreadX, POPUP_SPREAD_Y: p.spreadY,
      POPUP_WIDTH: p.width, POPUP_SCALE: p.scale, POPUP_TILT: p.tilt, POPUP_DURATION: p.seconds, POPUP_MAX_ITEMS: p.limit };
  }

  function parseConfig(source) {
    if (source.length > 16384) throw Error('設定が大きすぎます。');
    let value;
    try { value = JSON.parse(source); } catch { throw Error('JSONの形式を確認してください。'); }
    if (value?.schemaVersion !== 1) throw Error('対応していない設定バージョンです。');
    if (!layoutOptions.some(group => group.layout === value.layout)) throw Error('未対応の表示方式です。');
    if (value.popup?.verticalLayout === 'ofuda') value.popup.verticalLayout = 'badge-top';
    if (value.popup?.verticalLayout === 'badge-side') value.popup.verticalLayout = 'columns';
    if (Object.keys(value).some(k => !['layout', 'schemaVersion', 'fontSize', 'font', 'components', 'messageDisplay', 'messageTyping', 'glow', 'flash', 'cardEmoji', 'placement', 'rain', 'confetti', 'cardDecoration', 'categoryColors', 'categoryPalette', 'memberCommentColor', 'cardStyle', 'areaStyle', 'giftColor', 'showBadges', 'showUserFlags', 'giftBoard'].includes(k)
        && !layoutOptions.some(group => group.key === k) && !messageMotionFields.some(field => field.key === k))) {
      throw Error('未対応の設定項目があります。');
    }
    for (const field of messageMotionFields) {
      if (Object.hasOwn(value, field.key) && !validLayoutValue(field, value[field.key])) throw Error(field.label + 'の設定を確認してください。');
    }
    if ('messageTyping' in value && typeof value.messageTyping !== 'boolean') throw Error('本文の入力演出の設定を確認してください。');
    if (typeof value.popup?.messageTiltEnabled === 'boolean') {
      if (!Object.hasOwn(value.popup, 'messageMotion')) value.popup.messageMotion = value.popup.messageTiltEnabled ? 'sway' : 'none';
      delete value.popup.messageTiltEnabled;
    }
    if ('messageDisplay' in value) {
      const options = value.messageDisplay;
      if (!options || typeof options.mode !== 'string' || !Object.hasOwn(messageModes, options.mode) ||
          !Object.entries(options).every(([key, entry]) => key === 'mode' ||
            (key === 'speed' && validLayoutValue(messageSpeed, entry)) || (key === 'loop' && typeof entry === 'boolean'))) {
        throw Error('長文の表示設定を確認してください。');
      }
    }
    for (const { key, label, fields } of layoutOptions) {
      if (!(key in value)) continue;
      const options = value[key];
      const allowedFields = key === 'popup' ? [...fields, ...messageMotionFields] : fields;
      if (!options || typeof options !== 'object' || Array.isArray(options) ||
          !Object.entries(options).every(([name, entry]) => key === 'underbar' && name === 'textMode'
            ? ['ellipsis', 'wrap'].includes(entry) : allowedFields.some(field => field.key === name && validLayoutValue(field, entry)))) {
        throw Error(label + 'の設定を確認してください。');
      }
      if (key === 'stack' && !validStackInsets(options)) throw Error('上下から除く割合の合計は95%以下にしてください。');
    }
    if ('giftColor' in value) {
      const gift = value.giftColor;
      if (!gift || Object.keys(gift).length !== 3 || typeof gift.enabled !== 'boolean' ||
          !validStrength(gift.background) || !validStrength(gift.border)) throw Error('ギフトカラーの設定を確認してください。');
    }
    if ('giftBoard' in value) {
      const options = value.giftBoard;
      if (!options || Object.keys(options).length !== 3 || typeof options.enabled !== 'boolean' ||
          !Number.isInteger(options.width) || options.width < 180 || options.width > 1200 ||
          !Array.isArray(options.kinds) || !options.kinds.every(kind => typeof kind === 'string' && Object.hasOwn(boardKinds, kind)) ||
          new Set(options.kinds).size !== options.kinds.length) throw Error('ギフトカード配置の設定を確認してください。');
    }
    for (const group of appearanceGroups) {
      if (!(group.key in value)) continue;
      const style = value[group.key];
      if (!style || typeof style !== 'object' || Array.isArray(style) || !Object.entries(style).every(([key, entry]) =>
        group.fields.some(field => field.key === key && validCardStyleValue(field, entry)))) {
        throw Error(group.label + 'の設定を確認してください。');
      }
    }
    if ('categoryColors' in value && typeof value.categoryColors !== 'boolean') throw Error('種別の色分け設定を確認してください。');
    if ('categoryPalette' in value) {
      const palette = value.categoryPalette;
      if (!palette || typeof palette !== 'object' || Array.isArray(palette) ||
          !Object.entries(palette).every(([id, colors]) => categoryPalette.some(category => category.id === id) &&
            colors && typeof colors === 'object' && !Array.isArray(colors) &&
            Object.entries(colors).every(([key, color]) => categoryColorFields.some(field => field.key === key) && isHexColor(color)))) {
        throw Error('コメント種別の配色を確認してください。');
      }
    }
    if ('memberCommentColor' in value && typeof value.memberCommentColor !== 'boolean') throw Error('メンバー通常投稿の色分け設定を確認してください。');
    if (['showBadges', 'showUserFlags'].some(key => key in value && typeof value[key] !== 'boolean')) {
      throw Error('バッジの表示設定を確認してください。');
    }
    if ('rain' in value && !validRain(value.rain)) throw Error('画面の絵文字演出の設定を確認してください。');
    if ('confetti' in value && typeof value.confetti !== 'boolean') throw Error('紙吹雪の設定を確認してください。');
    if ('cardDecoration' in value) {
      const decoration = value.cardDecoration;
      if (!decoration || Object.keys(decoration).length !== 2 || !decorationKinds.includes(decoration.kind) ||
          !decorationTargets.includes(decoration.target)) throw Error('カード装飾の設定を確認してください。');
    }
    if ('glow' in value && typeof value.glow !== 'boolean') throw Error('枠発光の指定を確認してください。');
    if ('flash' in value && (!value.flash || typeof value.flash !== 'object' || Array.isArray(value.flash) ||
        !Object.entries(value.flash).every(([key, entry]) =>
          flashFields.some(field => field.key === key && validCardStyleValue(field, entry))))) throw Error('枠発光の設定を確認してください。');
    if ('cardEmoji' in value && (!value.cardEmoji || typeof value.cardEmoji !== 'object' || Array.isArray(value.cardEmoji) ||
        !Object.entries(value.cardEmoji).every(([key, entry]) =>
          cardEmojiFields.some(field => field.key === key && validCardStyleValue(field, entry))))) throw Error('カードの絵文字装飾の設定を確認してください。');
    if ('placement' in value) {
      const p = value.placement;
      if (!p || typeof p !== 'object' || Object.keys(p).some(key => !placementFields.some(f => f.key === key)) ||
          !placementFields.filter(f => f.key !== 'height' || 'height' in p).every(f => Number.isFinite(p[f.key]) && p[f.key] >= f.min && p[f.key] <= f.max &&
            (f.key === 'scale' || Number.isInteger(p[f.key])))) throw Error('配置と倍率を確認してください。');
    }
    if (!Number.isInteger(value.fontSize) || value.fontSize < 12 || value.fontSize > 64) throw Error('文字サイズは12～64の整数で指定してください。');
    if ('font' in value && !validFont(value.font)) throw Error('コメントの書体設定を確認してください。');
    const parts = value.components;
    if (!Array.isArray(parts) || parts.length !== 3 ||
        !parts.every(p => p && typeof p.id === 'string' && Object.hasOwn(labels, p.id) && typeof p.enabled === 'boolean' && Object.keys(p).length === 2) ||
        new Set(parts.map(p => p.id)).size !== 3) throw Error('表示要素の種類・重複・表示指定を確認してください。');
    return value;
  }

  function safeImage(src, alt) {
    if (!/^https?:\/\//i.test(src || '')) return null;
    const img = document.createElement('img');
    img.alt = alt;
    img.addEventListener('error', () => img.replaceWith(alt), { once: true });
    img.src = src;
    return img;
  }
  function eventLabel(item) {
    const { event, membership } = item;
    switch (event?.kind) {
      case 'superchat':
        return event.displayLabel && event.displayLabel !== 'スパチャ' ? `スパチャ ${event.displayLabel}` : 'スパチャ';
      case 'supersticker':
        return event.displayLabel && event.displayLabel !== 'ステッカー' ? `ステッカー ${event.displayLabel}` : 'ステッカー';
      case 'jewel': return event.displayLabel || 'ジュエル';
      case 'unknown': return event.isSupport ? event.displayLabel || 'ギフト' : '';
      case 'member_join': return 'メンバー加入';
      case 'membership_gift_received': return 'メンギフ受取';
      case 'membership_gift': return membership?.giftCount ? `メンギフ ${membership.giftCount}件` : 'メンギフ';
      case 'member_milestone':
      case 'membership_event': {
        const source = `${membership?.primary || ''} ${membership?.sub || ''}`;
        const match = source.match(/(\d+|N)\s*(?:か月|ヶ月|カ月|ヵ月|月|年)/u);
        return match ? `メンバー ${match[1]}${match[0].includes('年') ? '年' : 'ヶ月'}` : 'メンバー';
      }
      default: return '';
    }
  }
  function renderUserBadges(user) {
    const badges = [];
    if (config.showBadges !== false) {
      for (const badge of user?.badges || []) {
        const label = typeof badge?.label === 'string' ? badge.label : '';
        const image = typeof badge?.url === 'string' ? safeImage(badge.url, label) : null;
        if (!image && !label) continue;
        const badgeElement = document.createElement('span');
        badgeElement.className = 'card-service-badge';
        badgeElement.append(image || label);
        badges.push(badgeElement);
      }
    }
    const { owner, moderator } = user?.roles || {};
    if (config.showUserFlags !== false && (owner || moderator)) {
      const flag = document.createElement('span');
      flag.className = 'card-user-flag';
      flag.dataset.role = owner ? 'owner' : 'moderator';
      flag.textContent = owner ? 'OWNER' : 'MOD';
      badges.push(flag);
    }
    return badges;
  }
  const typingSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const typingSteps = 40;
  const typingInterval = 35;
  const messageMotionSteps = 80;
  const messageMotionStagger = 90;

  function animateMessageParts(content, elapsed, typing, motion, revealLimit = typingSteps) {
    const reveal = typing && elapsed < revealLimit * typingInterval;
    if (!typingSegmenter || (!reveal && !motion)) return;
    const limit = motion ? messageMotionSteps : revealLimit;
    let step = 0;
    function decorate(node, move = true) {
      step += 1;
      if (motion && move && step <= messageMotionSteps) {
        const glyph = document.createElement('span');
        glyph.className = 'popup-message-glyph popup-message-motion popup-message-' + motion;
        glyph.style.animationDelay = -(elapsed + (step - 1) * messageMotionStagger) + 'ms';
        glyph.append(node);
        node = glyph;
      }
      const delay = reveal ? Math.min(step, revealLimit) * typingInterval - elapsed : 0;
      if (delay <= 0) return node;
      const span = document.createElement('span');
      span.className = 'message-typing-step';
      span.style.animationDelay = delay + 'ms';
      span.append(node);
      return span;
    }
    for (const node of [...content.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        const replacement = document.createDocumentFragment();
        let end = 0;
        for (const { segment, index } of typingSegmenter.segment(text)) {
          if (step >= limit) break;
          replacement.append(decorate(segment, /\S/u.test(segment)));
          end = index + segment.length;
        }
        if (end < text.length) replacement.append(decorate(text.slice(end), false));
        node.replaceWith(replacement);
      } else {
        const decorated = decorate(node.cloneNode(true));
        node.replaceWith(decorated);
      }
    }
  }

  function verticalWritingOptions() {
    if (config.layout === 'popup') return config.popup;
    if (config.layout === 'motion') return config.motion;
  }

  function supportsMessageTyping(vertical, messageMode) {
    if (vertical) return config.layout === 'popup' || config.layout === 'motion';
    return config.layout !== 'underbar' && messageMode !== 'scroll';
  }

  function renderCard(item, placed = false) {
    const card = document.createElement('article');
    card.className = 'card';
    if (!placed && config.layout === 'motion' && config.motion?.fall === 'meteor' && config.motion.tail) {
      const tail = document.createElement('span');
      tail.className = 'meteor-tail';
      tail.dataset.style = config.motion.tailStyle ?? 'rear';
      tail.setAttribute('aria-hidden', 'true');
      const particleCount = Math.round(20 * (config.motion.tailStrength ?? 100) / 100);
      for (let i = 0; i < particleCount; i++) {
        const emitter = document.createElement('span');
        emitter.className = 'meteor-tail-emitter';
        const particle = document.createElement('span');
        particle.className = 'meteor-tail-particle';
        particle.style.setProperty('--particle-drift', ((i * 7) % 29 - 14) + 'px');
        particle.style.setProperty('--particle-size', (3 + i % 3) + 'px');
        particle.style.animationDuration = (410 + (i % 4) * 70) + 'ms';
        particle.style.animationDelay = -(i * 57) + 'ms';
        emitter.append(particle);
        tail.append(emitter);
      }
      card.append(tail);
    }
    if (trialLetterSpacing && config.cardStyle?.letterSpacing !== undefined) {
      card.style.letterSpacing = config.cardStyle.letterSpacing + 'px';
    }
    const pool = config.cardStyle?.images;
    if (pool?.length) {
      // コメントの初回描画で選び、再描画を挟んでも保持する。
      item.cardBackgroundImage ??= pool[Math.floor(Math.random() * pool.length)];
      const source = styleAssetUrl(item.cardBackgroundImage);
      if (source) card.style.setProperty('--card-art-source', `url(${JSON.stringify(source)})`);
    }
    const imageRotation = config.cardStyle?.imageRotation;
    if (imageRotation && imageRotation !== '0' && (config.cardStyle?.image || pool?.length)) {
      card.classList.add('card-art-rotated');
      const image = document.createElement('span');
      image.className = 'card-art-rotation';
      image.setAttribute('aria-hidden', 'true');
      image.style.setProperty('--card-art-angle', imageRotation + 'deg');
      if (imageRotation === '90' || imageRotation === '270') image.classList.add('card-art-quarter-turn');
      card.append(image);
    }
    const writing = verticalWritingOptions();
    const vertical = !placed && writing?.writing === 'vertical';
    const topBadge = vertical && writing.verticalLayout === 'badge-top';
    const sideBadge = vertical && writing.verticalLayout === 'columns';
    const verticalColumns = topBadge || sideBadge;
    card.classList.toggle('vertical-card', vertical);
    if (verticalColumns) {
      card.classList.add('vertical-columns');
      card.classList.toggle('vertical-badge-top', topBadge);
      card.classList.toggle('vertical-badge-side', sideBadge);
      card.classList.toggle('vertical-columns-auto', writing.verticalWidth === 'auto');
      card.style.setProperty('--vertical-column-height', (writing.verticalHeight ?? defaultVerticalHeight) + 'px');
      if (config.layout === 'motion') {
        card.style.setProperty('--motion-vertical-width', (writing.verticalMaxWidth ?? motionVerticalWidth.initial) + 'px');
      }
    }
    const messageMode = placed || vertical ? 'wrap' : config.messageDisplay?.mode ?? defaultMessageMode();
    if (messageMode !== 'wrap') card.classList.add('compact-card');
    const gift = config.giftColor;
    const receivedColor = item.style?.receivedColor;
    const membershipColor = config.categoryColors && item.event?.isMembership;
    if (gift?.enabled && item.event?.isSupport && receivedColor && !membershipColor) {
      card.classList.add('received-gift-color');
      card.style.setProperty('--received-gift-color', `${receivedColor.r} ${receivedColor.g} ${receivedColor.b}`);
      card.style.setProperty('--gift-background-strength', gift.background + '%');
      card.style.setProperty('--gift-border-strength', gift.border + '%');
    }
    if (membershipColor) card.dataset.category = 'membership';
    else if (config.categoryColors && item.event?.isSupport) card.dataset.category = 'support';
    else if (!item.event?.isSupport && !item.event?.isMembership && item.user?.roles?.member && config.memberCommentColor) {
      card.dataset.category = 'member';
    } else if (config.categoryColors) card.dataset.category = 'normal';
    if (!placed && config.layout === 'popup') {
      const style = display.style(item, displaySettings());
      Object.assign(card.style, { left: style.left, top: style.top, zIndex: style.zIndex });
      card.style.setProperty('--popup-width', style.width);
      card.style.setProperty('--popup-scale', style['--popup-scale']);
      card.style.setProperty('--popup-angle', style['--popup-angle']);
    }
    const name = item.user?.displayName || '匿名';
    const label = eventLabel(item);
    const body = item.message?.text || (label ? item.event.announcementText : '') || '';
    const { insetTop = 0, insetBottom = 0, insetLeft = 0, insetRight = 0 } = config.cardStyle ?? {};
    let contentHost = card;
    if (verticalColumns || insetTop || insetBottom || insetLeft || insetRight) {
      contentHost = document.createElement('div');
      contentHost.className = 'card-content-inset';
      contentHost.style.padding = `${insetTop}% ${insetRight}% ${insetBottom}% ${insetLeft}%`;
      card.append(contentHost);
    }
    const badgeColumn = verticalColumns ? document.createElement('div') : null;
    if (badgeColumn) badgeColumn.className = 'vertical-badges';
    let identityHost = contentHost;
    if (verticalColumns) {
      const columns = document.createElement('div');
      columns.className = 'vertical-content-row';
      identityHost = document.createElement('div');
      identityHost.className = 'vertical-identity';
      columns.append(identityHost);
      if (topBadge) contentHost.append(badgeColumn);
      else columns.append(badgeColumn);
      contentHost.append(columns);
      contentHost = columns;
    }
    for (const field of config.components) {
      if (field.id === 'name') {
        const badges = renderUserBadges(item.user);
        const nameElement = document.createElement('strong');
        nameElement.className = 'name';
        nameElement.textContent = name;
        if (verticalColumns) {
          if (field.enabled) {
            if (writing.verticalOrientation === 'upright') nameElement.classList.add('vertical-message-upright');
            identityHost.append(nameElement);
          }
          const imageBadges = document.createElement('span');
          imageBadges.className = 'vertical-name-badges';
          for (const badge of badges) {
            if (badge.querySelector('img')) imageBadges.append(badge);
            else badgeColumn.append(badge);
          }
          if (imageBadges.childElementCount) identityHost.append(imageBadges);
        } else if (badges.length) {
          const identity = document.createElement('div');
          identity.className = 'card-identity';
          if (field.enabled) identity.append(nameElement);
          identity.append(...badges);
          contentHost.append(identity);
        } else if (field.enabled) contentHost.append(nameElement);
        continue;
      }
      if (field.id === 'message' && label) {
        const badge = document.createElement('span');
        badge.className = 'event-label';
        if (item.event.isSupport || item.event.kind === 'membership_gift_received') badge.classList.add('event-label-gift');
        badge.textContent = label;
        (badgeColumn ?? contentHost).append(badge);
        if (!item.message?.parts?.length && !body) continue;
      }
      if (!field.enabled) continue;
      const el = document.createElement('span');
      el.className = field.id;
      if (field.id === 'message' && vertical) {
        el.classList.add('vertical-message');
        if (writing.verticalOrientation === 'upright') el.classList.add('vertical-message-upright');
        const fall = writing.fall ?? 'straight';
        const height = (writing.verticalHeight ?? defaultVerticalHeight) + 'px';
        el.style.height = height;
        if (config.layout === 'motion' && (fall === 'straight' || fall === 'rise') &&
            writing.typingDirection === 'travel' && config.messageTyping) {
          if (writing.typingOverflow === 'full') {
            card.classList.add('motion-full-line');
            el.classList.add('vertical-message-full-column');
            el.style.minHeight = height;
            el.style.height = 'max-content';
          } else el.classList.add('vertical-message-single-column');
          if (fall === 'straight') el.classList.add('vertical-message-bottom-start');
        }
      }
      const content = field.id === 'message' && messageMode === 'scroll' ? document.createElement('span') : el;
      if (content !== el) {
        content.className = 'message-scroll-track';
        el.classList.add('message-scroll');
        el.append(content);
        if (config.layout === 'underbar') {
          const start = document.createElement('span');
          start.className = 'message-scroll-start';
          start.setAttribute('aria-hidden', 'true');
          el.append(start);
        }
      }
      if (field.id === 'avatar') {
        const initial = Array.from(name)[0];
        el.append(safeImage(item.user?.profileImage, initial) || initial);
      } else if (item.message?.parts?.length) {
        for (const part of item.message.parts) {
          if (part.type === 'text') content.append(part.content);
          if (part.type === 'emoji') content.append(safeImage(part.url, part.alt || '絵文字') || part.alt || '絵文字');
        }
      } else content.textContent = body;
      if (field.id === 'message' && !placed && vertical &&
          supportsMessageTyping(vertical, messageMode) && config.messageTyping &&
          Number.isFinite(item.messageTypingStartedAt)) {
        const started = config.layout === 'motion' ? item.verticalTypingStartedAt : item.messageTypingStartedAt;
        if (started === undefined) el.classList.add('message-typing-waiting');
        animateMessageParts(content, started === undefined ? 0 : Math.max(0, Date.now() - started), true, undefined, Infinity);
      }
      if (field.id === 'message' && !placed && !vertical && Number.isFinite(item.displayStartedAt)) {
        const elapsed = Math.max(0, Date.now() - item.displayStartedAt);
        const typing = config.messageTyping && config.layout !== 'underbar' && messageMode !== 'scroll' &&
          Number.isFinite(item.messageTypingStartedAt);
        const motion = messageMotionValue(messageMotionField);
        if (motion === 'shake') {
          el.classList.add('popup-message-motion', 'popup-message-shake');
          el.style.animationDelay = -elapsed + 'ms';
        }
        if (motion === 'sway') el.style.setProperty('--popup-message-angle', messageMotionValue(messageTiltField) + 'deg');
        animateMessageParts(content, elapsed, typing, motion === 'sway' || motion === 'float' ? motion : undefined);
      }
      if (verticalColumns && field.id === 'avatar') identityHost.append(el);
      else contentHost.append(el);
    }
    if (badgeColumn && !badgeColumn.childElementCount) badgeColumn.remove();
    if (verticalColumns && !identityHost.childElementCount) identityHost.remove();
    const decoration = cardDecoration();
    if (decoration.kind !== 'plain' && (decoration.target === 'all' || item.event?.isSupport ||
        (decoration.target === 'support-membership' && item.event?.isMembership))) {
      const options = decoration.kind === 'emoji' ? layoutValues('cardEmoji', cardEmojiFields) : config.flash;
      effects.decorate(card, decoration.kind, item.displayOrder, options);
    }
    return card;
  }
  function displayElement(item) {
    const card = renderCard(item);
    if (config.layout !== 'underbar') return card;
    const wrapper = document.createElement('div');
    wrapper.className = 'ticker-item';
    wrapper.dataset.displayOrder = item.displayOrder;
    card.classList.add('cmt');
    wrapper.append(card);
    return wrapper;
  }
  function render() {
    stackFit.reset();
    messageScroller.clear();
    syncExportedJson();
    const fontSize = config.fontSize + 'px';
    const family = cardFont(config.font);
    const textMetricsChanged = stage.style.fontSize !== fontSize || stage.style.getPropertyValue('--comment-font') !== family;
    stage.style.fontSize = fontSize;
    stage.style.setProperty('--comment-font', family);
    applyCardStyle();
    applyCategoryPalette();
    board.configure(config.giftBoard);
    const settings = displaySettings();
    const popup = display.popup(settings);
    const underbar = config.layout === 'underbar';
    const falling = config.layout === 'motion';
    const wasUnderbar = cards.classList.contains('underbar');
    const full = falling || underbar || (popup && settings.POPUP_PLACEMENT === 'random');
    if (!falling) fall.reset();
    const stack = layoutValues('stack', stackFields);
    cards.classList.toggle('stack-up', config.layout === 'vertical-stack' && stack.direction === 'up');
    cards.style.setProperty('--stack-gap', stack.gap + 'px');
    cards.classList.toggle('underbar', underbar);
    cards.classList.toggle('fall', falling);
    cards.classList.toggle('popup', popup);
    cards.classList.toggle('full', full);
    const p = full ? null : config.placement;
    const position = {
      left: p ? p.x + 'px' : '', top: p ? p.y + 'px' : '',
      height: p?.height ? p.height + 'px' : '', maxHeight: p?.height ? 'none' : '',
      width: p ? p.width + 'px' : '', transform: p ? 'scale(' + p.scale + ')' : ''
    };
    Object.assign(areaBackdrop.style, { ...position, height: position.height || '94%' });
    const width = p?.width ?? 440;
    const height = p?.height ?? 1015.2;
    const areaStyle = full ? null : config.areaStyle;
    const padX = Math.min(areaStyle?.paddingX || 0, Math.floor((width - 32) / 2));
    const padY = Math.min(areaStyle?.paddingY || 0, Math.floor((height - 32) / 2));
    const useStackInsets = hasStackInsets();
    const top = config.stack?.topInset ?? 0;
    const bottom = config.stack?.bottomInset ?? 0;
    const pixelsPerPercent = Math.min(height / 100, (height - 32) / Math.max(1, top + bottom));
    const insetTop = useStackInsets ? top * pixelsPerPercent : padY;
    const insetBottom = useStackInsets ? bottom * pixelsPerPercent : padY;
    const scale = p?.scale ?? 1;
    Object.assign(cards.style, position, {
      left: padX ? (p ? (p.x + padX * scale) + 'px' : `calc(3% + ${padX}px)`) : position.left,
      top: insetTop ? (p ? (p.y + insetTop * scale) + 'px' : `calc(3% + ${insetTop}px)`) : position.top,
      width: padX ? (width - 2 * padX) + 'px' : position.width,
      height: useStackInsets || padY ? (height - insetTop - insetBottom) + 'px' : position.height
    });
    applyAreaStyle();
    if (underbar) {
      lifetime.clear();
      const u = layoutValues('underbar', underbarFields);
      const next = { UNDERBAR_DIRECTION: u.direction, UNDERBAR_LANES: u.lanes, UNDERBAR_LANE_MODE: u.laneMode,
        UNDERBAR_LANE_GAP: u.laneGap, UNDERBAR_SPEED: u.speed, UNDERBAR_GAP: u.gap, UNDERBAR_SCALE: u.scale,
        UNDERBAR_BOTTOM: u.bottom, UNDERBAR_QUEUE: u.queue, UNDERBAR_WIDTH: u.width };
      if (textMetricsChanged || Object.keys(next).some(key => tickerSettings?.[key] !== next[key])) ticker.reset();
      tickerSettings = next;
      cards.style.setProperty('--ticker-width', u.width + 'px');
      if (wasUnderbar && items.length === cards.children.length) {
        items.forEach((item, i) => {
          const card = renderCard(item);
          card.classList.add('cmt');
          cards.children[i].replaceChildren(card);
        });
      } else {
        ticker.reset();
        cards.replaceChildren(...items.map(displayElement));
      }
      syncTicker();
      Array.from(cards.children).forEach(observeMessage);
      updateUnderbarGuide();
      return;
    }
    if (wasUnderbar) ticker.reset();
    items.splice(display.capacity(settings));
    cards.replaceChildren(...items.map(item => renderCard(item)));
    Array.from(cards.children).forEach(observeMessage);
    if (falling) {
      lifetime.clear();
      syncFall();
      return;
    }
    if (config.layout === 'vertical-stack' && stack.fit) stackFit.start();
    lifetime.sync(items, settings);
  }
  function receive(item, { canTrigger = true } = {}) {
    const entry = { ...item, displayOrder: ++serial, displayStartedAt: Date.now(), popupSeed: display.createSeed() };
    if (config.messageTyping && supportsMessageTyping(verticalWritingOptions()?.writing === 'vertical',
        config.messageDisplay?.mode ?? defaultMessageMode())) entry.messageTypingStartedAt = entry.displayStartedAt;
    const settings = displaySettings();
    const limit = display.capacity(settings);
    items.unshift(entry);
    const card = displayElement(entry);
    cards.prepend(card);
    observeMessage(card);
    if (config.layout === 'underbar') syncTicker();
    else {
      items.splice(limit);
      if (cards.children.length > limit) {
        const discarded = cards.lastElementChild;
        messageScroller.remove(discarded);
        discarded.remove();
        if (config.layout === 'vertical-stack' && config.stack?.fit) stackFit.remove(discarded);
      }
      if (config.layout === 'vertical-stack' && config.stack?.fit) stackFit.add(card);
      if (config.layout === 'motion') syncFall();
      else lifetime.sync(items, settings);
    }
    if (canTrigger && item.event?.isSupport) {
      if (config.rain?.enabled) screen.play({ kind: 'emoji-rain', ...rainSettings() });
      if (config.confetti) screen.play({ kind: 'confetti', count: 36 });
    }
    const kind = item.event?.kind;
    if (canTrigger && config.giftBoard?.enabled && config.giftBoard.kinds.includes(kind) &&
        (kind !== 'unknown' || item.event.isSupport)) {
      const { user, message, event, membership, style } = item;
      board.add({
        displayOrder: entry.displayOrder,
        cardBackgroundImage: entry.cardBackgroundImage,
        user: { displayName: user?.displayName, profileImage: user?.profileImage, roles: user?.roles,
          badges: user?.badges?.filter(badge => badge && typeof badge === 'object').map(({ label, url }) => ({ label, url })) },
        message: { text: message?.text, parts: message?.parts },
        event, membership: { primary: membership?.primary, sub: membership?.sub, giftCount: membership?.giftCount },
        style: { receivedColor: style?.receivedColor }
      });
    }
  }

  const panel = document.createElement('aside');
  panel.hidden = !builder;
  panel.innerHTML = `<h2>${builder ? 'コメントの編集' : 'コメント表示設定'}</h2>
    <div class="groups"><fieldset><legend>デザイン</legend>
    <label>表示方式 <select id="layout"><option value="vertical-stack">縦積み</option><option value="popup">ポップアップ</option><option value="underbar">Underbar（横流し）</option><option value="motion">モーション表示</option></select></label>
    <label><input type="checkbox" id="category-colors"> コメント種別で色分け</label>
    <label><input type="checkbox" id="member-comment-color"> メンバーの通常投稿を色分け</label>
    <details class="lighting-options"><summary>コメント種別の配色</summary>
      ${categoryPalette.map(category => `<fieldset class="category-palette-row"><legend>${category.label}</legend>
        <div class="positions card-style-fields">${appearanceFields({ id: 'palette-' + category.id }, categoryColorFields)}</div></fieldset>`).join('')}
      <button id="reset-category-palette" type="button">種別の配色を標準に戻す</button>
    </details>
    <label>カード装飾 <select id="preset"><option value="plain">なし</option><option value="glow">枠発光</option><option value="heart">ハート</option><option value="stars">Stars</option><option value="emoji">絵文字</option></select></label>
    <label>装飾の対象 <select id="decoration-target"><option value="support">支援のみ</option><option value="support-membership">支援＋メンバーイベント</option><option value="all">すべて</option></select></label>
    <fieldset id="flash-options" hidden><legend>枠発光</legend>
      <div class="positions card-style-fields">${appearanceFields({ id: 'flash' }, flashFields)}</div>
    </fieldset>
    <fieldset id="card-emoji-options" hidden><legend>カードの絵文字装飾</legend>
      <div class="positions card-style-fields">${appearanceFields({ id: 'card-emoji' }, cardEmojiFields)}</div>
    </fieldset>
    <div class="font-choices" role="group" aria-label="書体の指定方法">
      ${Object.entries(fontSources).map(([source, label]) => `<button type="button" data-font-source="${source}" aria-pressed="false">${label}</button>`).join('')}
    </div>
    <div class="positions font-fields">
      <div>
        <div id="font-standard-options" class="font-choices" role="group" aria-label="コメントの書体">
          ${Object.entries(fontChoices).map(([kind, { label }]) => `<button type="button" data-font-kind="${kind}" aria-pressed="false">${label}</button>`).join('')}
        </div>
        <label id="font-local-options" hidden>フォント名（手入力） <input id="font-name" type="text" maxlength="${maxFontNameLength}" spellcheck="false"></label>
        <div id="font-google-options" hidden>
          <label>Google Fontsの書体 <select id="font-google">${googleFonts.map(name => `<option>${name}</option>`).join('')}</select></label>
          <div class="google-font-entry">
            <label>Google Fonts名（手入力） <input id="font-google-name" type="text" maxlength="${maxFontNameLength}" spellcheck="false"></label>
            <button id="font-google-apply" type="button" aria-label="Google Fonts名を適用">適用</button>
          </div>
          ${builder ? '<button id="font-google-favorite" type="button" disabled>書体を登録</button>' : ''}
        </div>
      </div>
      <label>文字サイズ（px） <input id="size" type="number" min="12" max="64" step="1"></label>
    </div>
    <p id="font-google-status" role="status" hidden></p>
    <button id="font-google-retry" type="button" hidden>Google Fontsを再試行</button>
    </fieldset>
    ${appearanceGroups.map(group => `<fieldset id="${group.id}-options"><legend>${group.label}</legend>
      ${group.key === 'areaStyle' ? '<p id="area-style-hint" hidden>ここでの変更は、縦積みと基準位置ポップアップに反映されます。</p>' : ''}
      <div class="positions card-style-fields">${appearanceFields(group, group.fields.filter(field => !lightingFields.includes(field) && !textLightingFields.includes(field) && !areaDecorationFields.includes(field) && !areaImageFields.includes(field) && !cardImageFields.includes(field) && !cardInsetFields.includes(field)))}</div>
      ${group.key === 'cardStyle' ? `<details class="lighting-options"><summary>カード内の追加余白（%）</summary>
        <p>各辺に、カードの内幅を基準にした余白を足します。</p>
        <div class="positions card-style-fields">${appearanceFields(group, cardInsetFields)}</div></details>` : ''}
      <details class="lighting-options"><summary>グラデーションと発光</summary>
      <div class="positions card-style-fields">${appearanceFields(group, group.fields.filter(field => lightingFields.includes(field) || textLightingFields.includes(field)))}</div>
      </details>
      ${group.key === 'areaStyle' ? `<details class="lighting-options"><summary>台紙の画像</summary>
        <div class="positions card-style-fields">${appearanceFields(group, areaImageFields)}</div>
        </details><details class="lighting-options"><summary>四隅の飾り</summary>
        <div class="positions card-style-fields">${appearanceFields(group, areaDecorationFields)}</div>
        </details>` : `<details class="lighting-options"><summary>カードの背景画像</summary>
        <div class="positions card-style-fields">${appearanceFields(group, cardImageFields)}</div></details>`}
      <button id="reset-${group.id}">見た目を標準に戻す</button></fieldset>`).join('')}
    <fieldset><legend>ギフトカラー</legend>
    <label><input type="checkbox" id="gift-color-enabled"> 受信したギフト色を使う</label>
    <div class="positions">
    <label>背景への反映（%）<input id="gift-color-background" type="number" min="0" max="100"></label>
    <label>枠への反映（%）<input id="gift-color-border" type="number" min="0" max="100"></label>
    </div></fieldset>
    <fieldset><legend>支援時の画面演出</legend>
    <label><input type="checkbox" id="rain-enabled"> 絵文字演出を使う</label>
    <label>絵文字<input type="text" maxlength="32" id="rain-emoji"></label>
    <label>個数<input type="number" min="1" max="40" id="rain-count"></label>
    <div class="positions card-style-fields">${appearanceFields({ id: 'rain' }, rainMotionFields)}</div>
    <label><input id="confetti-enabled" type="checkbox"> 紙吹雪を出す</label>
    <button id="screen-stop" type="button">再生中の画面演出を停止</button></fieldset>
    <fieldset><legend>ギフトカード配置</legend>
    <label><input id="board-enabled" type="checkbox"> ギフトカードを残す</label>
    <label>配置カードの幅（px）<input id="board-width" type="number" min="180" max="1200"></label>
    ${Object.entries(boardKinds).map(([kind, label]) => `<label><input type="checkbox" value="${kind}" class="board-kind"> ${label}</label>`).join('')}
    <button id="board-edit" type="button" aria-pressed="false">配置を編集</button>
    <button id="board-clear" type="button">配置カードを全消去</button>
    <div id="board-confirm" hidden>
      <button id="board-clear-confirm" type="button">全消去を実行</button>
      <button id="board-clear-cancel" type="button">取消</button>
    </div></fieldset>
    ${layoutOptions.map(group => `<fieldset id="${group.key}-options" hidden><legend>${group.label}</legend><div class="positions">
      ${group.fields.map(field => {
        const id = group.key + '-' + field.key;
        if (field.checkbox) return `<label class="stack-fit-input"><input id="${id}" type="checkbox"> ${field.label}</label>`;
        return `<label>${field.label}${field.options
          ? `<select id="${id}">${Object.entries(field.options).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select>`
          : `<input id="${id}" type="number" min="${field.min}" max="${field.max}" step="${field.step ?? 1}"${field.optional ? ' placeholder="未指定" aria-describedby="stack-inset-hint"' : ''}>`}</label>`;
      }).join('')}</div>${group.key === 'stack'
        ? '<p id="stack-inset-hint">上下の%を両方空欄にすると、コメント欄の上下の余白（px）を使います。</p>'
        : group.key === 'motion' ? '<p id="motion-y-hint"></p>'
        : `<label><input id="edit-${group.key}" type="checkbox"> ${builder ? 'プレビューで配置を編集' : 'マウスで配置を編集'}</label>`}</fieldset>`).join('')}
    <fieldset id="placement"><legend>コメント欄の配置</legend><div class="positions">${placementFields.map(f =>
      `<label>${f.label}<input id="pos-${f.key}" type="number" min="${f.min}" max="${f.max}" step="${f.key === 'scale' ? 'any' : 1}"></label>`
    ).join('')}</div><label><input id="edit-area" type="checkbox"> ${builder ? 'プレビューで配置を編集' : 'マウスで配置を編集'}</label></fieldset>
    <fieldset><legend>表示要素と並び順</legend>
    <label>長文の表示<select id="message-mode"><option value=""></option>${Object.entries(messageModes).map(([mode, label]) => `<option value="${mode}">${label}</option>`).join('')}</select></label>
    <label><input id="message-typing" type="checkbox">本文を一文字ずつ表示（試験）</label>
    <label>${messageMotionField.label}<select id="message-motion">${Object.entries(messageMotionField.options).map(([value, label]) =>
      `<option value="${value}">${label}</option>`).join('')}</select></label>
    <label>${messageTiltField.label}<input id="message-tilt" type="number" min="${messageTiltField.min}" max="${messageTiltField.max}"></label>
    <div id="message-scroll-options" hidden>
      <label>本文スクロールの繰り返し<select id="message-scroll-loop"><option value="stop">末尾で停止</option><option value="loop">ループ</option></select></label>
      <label>本文スクロール速度（px/秒）<input id="message-scroll-speed" type="number" min="${messageSpeed.min}" max="${messageSpeed.max}"></label>
    </div>
    <div id="parts"></div>
    <label><input id="showBadges" type="checkbox"> 配信サービスのバッジ</label>
    <label><input id="showUserFlags" type="checkbox"> OWNER／MODバッジ</label></fieldset>
    <fieldset><legend>設定の受け渡し</legend>
    ${builder ? '<p id="minimum-template-version" role="status"></p>' : ''}
    <label>設定JSON<textarea id="json" spellcheck="false"></textarea></label>
    <div class="json-actions"><button id="load" type="button">JSONを適用</button><button id="dump" type="button">書き出す</button></div>
    <div class="json-actions"><button id="json-copy" type="button">コピー</button>
      <button id="json-paste" type="button">${builder ? '貼り付け' : '貼り付け（Ctrl+V）'}</button>
      <button id="json-clear" type="button">入力欄をクリア</button></div>
    </fieldset></div>
    <div id="samples"><button id="sample">通常を試す</button> <button id="member">メンバー投稿を試す</button> <button id="support">支援を試す</button> <button id="membership">メンバー加入を試す</button></div>
    <p id="settings-protection" role="status" hidden></p>
    <button id="save">設定を保存</button>
    <output aria-live="polite"></output>`;
  document.body.append(panel);
  panel.dataset.templateVersion = templateVersion;
  const choiceDialog = builder ? null : window.VCTChoiceDialog?.create({ mount: document.querySelector('#settings-choice-dialog') });
  if (choiceDialog) {
    for (const select of panel.querySelectorAll('select')) {
      const label = select.labels[0];
      const caption = document.createElement('span');
      caption.id = select.id + '-caption';
      caption.textContent = label.firstChild.textContent.trim();
      label.firstChild.replaceWith(caption);
      const trigger = choiceDialog.attach(select, { label: caption.textContent });
      trigger.id = select.id + '-choice';
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-labelledby', caption.id + ' ' + trigger.id);
      label.htmlFor = trigger.id;
      select.hidden = true;
    }
    const overlay = choiceDialog.overlay;
    const title = overlay.querySelector('.vct-cd-title');
    title.id = 'settings-choice-title';
    overlay.setAttribute('aria-labelledby', title.id);
    overlay.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const first = overlay.querySelector('input:checked:not(:disabled)') ?? overlay.querySelector('input:not(:disabled)') ??
        overlay.querySelector('.vct-cd-cancel');
      const last = overlay.querySelector('.vct-cd-confirm');
      if (event.shiftKey && event.target === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }
  const get = selector => panel.querySelector(selector);
  const status = message => { get('output').textContent = message; };
  const size = get('#size');
  const fontName = get('#font-name');
  const fontButtons = panel.querySelectorAll('[data-font-kind]');
  const fontSourceButtons = panel.querySelectorAll('[data-font-source]');
  const googleFontSelect = get('#font-google');
  const googleFontInput = get('#font-google-name');
  const googleFontFavorite = get('#font-google-favorite');
  const googleFontFavoritesKey = 'vct-comment-v4:google-font-favorites';
  let googleFontFavorites = builder ? readGoogleFontFavorites() : [];
  let pendingGoogleFontRegistration;
  let standardFont = 'default';
  let localFontName = '';
  let googleFontName = googleFonts[0];
  const json = get('#json');
  const minimumTemplateVersion = get('#minimum-template-version');
  let followSettings = false;
  function showMinimumVersion(settings) {
    if (!minimumTemplateVersion) return;
    // 配布版で新設した設定項目は、実際にJSONへ含まれる場合だけ必要版を引き上げる。
    const popup = settings.popup ?? {};
    const motion = settings.motion ?? {};
    const cardStyle = settings.cardStyle ?? {};
    const hasVerticalWriting = verticalFields.some(({ key }) => Object.hasOwn(popup, key) || Object.hasOwn(motion, key)) ||
      [motionVerticalWidth.key, 'typingDirection', 'typingOverflow', 'fullLineExit', 'fullLineFadeAfter']
        .some(key => Object.hasOwn(motion, key));
    const hasImageRotation = Object.hasOwn(cardStyle, 'imageRotation') ||
      Object.hasOwn(settings.areaStyle ?? {}, 'imageRotation');
    const hasCardInsets = cardInsetFields.some(({ key }) => Object.hasOwn(cardStyle, key));
    const hasPopupMessageEffects = Object.hasOwn(settings, 'messageTyping') ||
      Object.hasOwn(popup, 'messageMotion') || Object.hasOwn(popup, 'messageTilt');
    const hasMotion = settings.layout === 'motion' || Object.hasOwn(settings, 'motion') ||
      Object.hasOwn(settings, 'messageMotion') || Object.hasOwn(settings, 'messageTilt');
    let required = hasMotion ? motionVersion : hasPopupMessageEffects ? popupMessageEffectsVersion : firstTemplateVersion;
    if (hasVerticalWriting || hasImageRotation || hasCardInsets) required = verticalWritingVersion;
    if (trialLetterSpacing && Object.hasOwn(settings.cardStyle ?? {}, 'letterSpacing')) required = templateVersion;
    minimumTemplateVersion.textContent = `設定JSONの最小対応テンプレート版 ${required}`;
  }
  function showInputMinimumVersion() {
    if (!minimumTemplateVersion) return;
    try {
      showMinimumVersion(json.value.trim() ? parseConfig(json.value) : config);
    } catch {
      minimumTemplateVersion.textContent = '設定JSONの最小対応テンプレート版は判定できません。';
    }
  }
  function writeConfigJson() {
    const source = JSON.stringify(config, null, 2);
    if (json.value !== source) json.value = source;
    showMinimumVersion(config);
  }
  function syncExportedJson() {
    if (followSettings) writeConfigJson();
    else if (!json.value.trim()) showMinimumVersion(config);
  }
  json.oninput = () => { followSettings = false; showInputMinimumVersion(); };
  function applyCategoryPalette() {
    for (const category of categoryPalette) {
      for (const { key } of categoryColorFields) {
        const color = config.categoryPalette?.[category.id]?.[key] ?? category[key];
        stage.style.setProperty('--category-' + category.id + '-' + key, rgbChannels(color));
      }
    }
  }
  const categoryInput = (category, key) => get('#palette-' + category.id + '-' + key);
  function refreshCategoryInputs() {
    for (const category of categoryPalette) {
      for (const { key } of categoryColorFields) {
        categoryInput(category, key).value = config.categoryPalette?.[category.id]?.[key] ?? category[key];
      }
    }
  }
  for (const category of categoryPalette) {
    for (const { key } of categoryColorFields) {
      const input = categoryInput(category, key);
      input.addEventListener(builder ? 'input' : 'change', () => {
        const color = input.value.trim();
        if (isHexColor(color)) {
          config.categoryPalette = { ...config.categoryPalette,
            [category.id]: { ...config.categoryPalette?.[category.id], [key]: color } };
          applyCategoryPalette();
          syncExportedJson();
        } else {
          status('色は #RRGGBB 形式で入力してください。');
          input.value = config.categoryPalette?.[category.id]?.[key] ?? category[key];
        }
      });
    }
  }
  get('#reset-category-palette').onclick = () => {
    delete config.categoryPalette;
    applyCategoryPalette();
    refreshCategoryInputs();
    syncExportedJson();
  };
  const boardLauncher = builder ? null : document.createElement('button');
  const boardEdit = get('#board-edit');
  const boardConfirm = get('#board-confirm');
  board = window.VCTGiftBoard({
    stage, key: builder ? null : storageKey + '.gift-board', renderCard: item => renderCard(item, true), report: status,
    onEditing(editing) {
      for (const element of [boardEdit, boardLauncher]) element?.setAttribute('aria-pressed', String(editing));
      boardEdit.textContent = editing ? '配置編集を終了' : '配置を編集';
    }
  });
  const toggleBoardEditing = () => board.setEditing(boardEdit.getAttribute('aria-pressed') !== 'true');
  boardEdit.onclick = toggleBoardEditing;
  if (boardLauncher) {
    boardLauncher.id = 'board-launcher';
    boardLauncher.type = 'button';
    boardLauncher.textContent = '⚙';
    boardLauncher.setAttribute('aria-label', 'ギフトカードの配置編集');
    boardLauncher.setAttribute('aria-pressed', 'false');
    boardLauncher.onclick = toggleBoardEditing;
    document.body.append(boardLauncher);
  }
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape' && boardEdit.getAttribute('aria-pressed') === 'true') board.setEditing(false);
  });
  const boardInputs = [...panel.querySelectorAll('.board-kind')];
  function refreshBoardInputs() {
    const options = config.giftBoard || defaultBoard;
    get('#board-enabled').checked = options.enabled;
    get('#board-width').value = options.width;
    for (const input of boardInputs) input.checked = options.kinds.includes(input.value);
    boardEdit.disabled = !options.enabled;
    if (boardLauncher) boardLauncher.hidden = !options.enabled;
  }
  function editBoardSettings() {
    const width = get('#board-width').valueAsNumber;
    if (!Number.isInteger(width) || width < 180 || width > 1200) status('配置カードの幅は180～1200pxです。');
    else {
      config.giftBoard = { enabled: get('#board-enabled').checked, width,
        kinds: boardInputs.filter(input => input.checked).map(input => input.value) };
      board.configure(config.giftBoard);
      syncExportedJson();
    }
    refreshBoardInputs();
  }
  for (const input of [get('#board-enabled'), get('#board-width'), ...boardInputs]) input.onchange = editBoardSettings;
  get('#board-clear').onclick = () => { boardConfirm.hidden = false; };
  get('#board-clear-cancel').onclick = () => { boardConfirm.hidden = true; };
  get('#board-clear-confirm').onclick = () => {
    if (board.clear()) {
      boardConfirm.hidden = true;
      status('配置したギフトカードを消去しました。');
    }
  };
  const giftToggle = get('#gift-color-enabled');
  const giftBackground = get('#gift-color-background');
  const giftBorder = get('#gift-color-border');
  function refreshGiftColor() {
    const gift = config.giftColor || giftColorDefaults;
    giftToggle.checked = gift.enabled;
    giftBackground.value = gift.background;
    giftBorder.value = gift.border;
    giftBackground.disabled = giftBorder.disabled = !gift.enabled;
  }
  function editGiftColor() {
    const background = giftBackground.valueAsNumber;
    const border = giftBorder.valueAsNumber;
    if (validStrength(background) && validStrength(border)) {
      config.giftColor = { enabled: giftToggle.checked, background, border };
      render();
    } else status('ギフトカラーの反映率は0～100の整数で指定してください。');
    refreshGiftColor();
  }
  for (const input of [giftToggle, giftBackground, giftBorder]) input.onchange = editGiftColor;
  function applyCardStyle() {
    const style = config.cardStyle || {};
    const source = styleAssetUrl(style.image ?? '');
    const { background, opacity, nameColor, messageColor, paddingX, paddingY, radius,
      borderColor, borderOpacity, borderWidth, textGlow } = style;
    const customBorder = borderColor !== undefined || borderOpacity !== undefined || borderWidth !== undefined;
    const textGlowColor = style.textGlowSource === 'custom' ? (style.textGlowColor ?? '#00eaff') : 'currentColor';
    stage.classList.toggle('card-gradient-linear', style.gradient === 'linear');
    stage.classList.toggle('card-gradient-radial', style.gradient === 'radial');
    stage.classList.toggle('card-frame-glow', !!style.frameGlow);
    stage.classList.toggle('card-frame-pulse', !!style.frameGlow && style.frameGlowMotion === 'pulse');
    stage.classList.toggle('has-card-image', Boolean(source || style.images?.length));
    const properties = {
      '--card-background': background && rgbChannels(background),
      '--card-opacity': opacity === undefined ? undefined : opacity + '%',
      '--card-name-color': nameColor, '--card-message-color': messageColor,
      '--card-padding-x': paddingX === undefined ? undefined : paddingX + 'em',
      '--card-padding-y': paddingY === undefined ? undefined : paddingY + 'em',
      '--card-radius': radius === undefined ? undefined : radius + 'px',
      '--card-frame-color': customBorder ? `rgb(${rgbChannels(borderColor ?? '#82daca')} / ${borderOpacity ?? 100}%)` : undefined,
      '--card-border-width': customBorder ? (borderWidth ?? 4) + 'px' : undefined,
      '--card-border-alpha': borderOpacity === undefined ? undefined : borderOpacity + '%',
      '--card-text-shadow': textGlow ? `0 0 ${textGlow}px ${textGlowColor}` : undefined,
      '--card-frame-glow': frameGlow(style, borderColor ?? '#82daca'),
      '--card-art-source': source ? `url(${JSON.stringify(source)})` : undefined,
      '--card-art-size': style.imageFit && style.imageFit !== 'stretch' ? style.imageFit : '100% 100%',
      '--card-art-position': `${style.imageX ?? 50}% ${style.imageY ?? 50}%`,
      '--card-art-opacity': (style.imageOpacity ?? 100) / 100,
      '--card-gradient-angle': (style.gradientAngle ?? 135) + 'deg',
      '--card-gradient-end': `rgb(${rgbChannels(style.gradientColor ?? '#ff3ca4')} / ${opacity === undefined ? 'calc(240 / 255)' : opacity + '%'})`
    };
    for (const [property, value] of Object.entries(properties)) stage.style.setProperty(property, value ?? '');
  }
  function applyAreaStyle() {
    const style = config.areaStyle || {};
    const { background = '#192638', opacity = 0, borderColor = '#82daca', borderOpacity = 100,
      borderWidth = 0, radius = 0 } = style;
    const full = cards.classList.contains('full');
    areaBackdrop.hidden = full || !config.areaStyle;
    get('#area-style-hint').hidden = !full;
    const fill = `rgb(${rgbChannels(background)} / ${opacity}%)`;
    areaBackdrop.classList.toggle('area-frame-glow', !!style.frameGlow);
    areaBackdrop.classList.toggle('area-frame-pulse', !!style.frameGlow && style.frameGlowMotion === 'pulse');
    areaBackdrop.style.setProperty('--area-frame-glow', frameGlow(style, borderColor));
    Object.assign(areaBackdrop.style, {
      background: backgroundGradient(style, fill, opacity + '%') || fill,
      borderColor: `rgb(${rgbChannels(borderColor)} / ${borderOpacity}%)`,
      borderWidth: borderWidth + 'px',
      borderRadius: radius + 'px'
    });
    const source = full ? '' : styleAssetUrl(style.image ?? '');
    updateAreaImage(areaImage, source);
    areaArt.dataset.fit = style.imageFit ?? 'stretch';
    const rotation = style.imageRotation ?? '0';
    areaArtFrame.classList.toggle('area-art-quarter-turn', rotation === '90' || rotation === '270');
    areaArtFrame.style.setProperty('--area-art-angle', rotation + 'deg');
    areaArt.style.opacity = (style.imageOpacity ?? 100) / 100;
    const imagePosition = `${style.imageX ?? 50}% ${style.imageY ?? 50}%`;
    Object.assign(areaImage.style, {
      objectPosition: imagePosition,
      transformOrigin: imagePosition,
      transform: `scale(${(style.imageScale ?? 100) / 100})`
    });
    areaArt.style.setProperty('--area-art-source', source ? `url(${JSON.stringify(source)})` : 'none');
    areaArt.style.setProperty('--area-art-slice', style.imageSlice ?? 48);
    areaArt.style.setProperty('--area-art-edge', (style.imageEdge ?? 24) + 'px');
    areaBackdrop.style.setProperty('--area-ornament-size', (style.decorationSize ?? 32) + 'px');
    areaBackdrop.style.setProperty('--area-ornament-opacity', (style.decorationOpacity ?? 100) + '%');
    areaBackdrop.style.setProperty('--area-ornament-inset', (style.decorationInset ?? 12) + 'px');
    for (const [index, { key }] of areaCorners.entries()) {
      const { image, fallback } = cornerDecorations[index];
      updateAreaImage(image, full ? '' : styleAssetUrl(style[key + 'Image'] ?? ''));
      fallback.textContent = style[key] ?? '';
    }
  }
  const appearanceInput = (group, field) => get('#' + group.id + '-' + field.key);
  function updateAreaImageInputs() {
    const slicing = config.areaStyle?.imageFit === 'slice';
    for (const key of ['imageScale', 'imageX', 'imageY']) get('#area-style-' + key).closest('label').hidden = slicing;
    for (const key of ['imageSlice', 'imageEdge']) get('#area-style-' + key).closest('label').hidden = !slicing;
  }
  function refreshAppearanceInputs() {
    for (const group of appearanceGroups) {
      for (const field of group.fields) updateAppearanceInput(group, field);
    }
    updateAreaImageInputs();
  }
  function updateAppearanceInput(group, field) {
    const value = config[group.key]?.[field.key] ?? field.initial;
    appearanceInput(group, field).value = field.assetList ? value.join('\n') : value;
  }
  for (const group of appearanceGroups) {
    for (const field of group.fields) {
      const input = appearanceInput(group, field);
      const commit = () => {
        const value = field.assetList ? input.value.split(/\r?\n/).map(path => path.trim()).filter(Boolean)
          : field.max === undefined ? input.value.trim() : input.valueAsNumber;
        if (validCardStyleValue(field, value)) {
          config[group.key] = { ...config[group.key], [field.key]: value };
          if (field.assetList && !value.length) delete config[group.key][field.key];
          if (group.key === 'areaStyle' && (field.key === 'paddingX' || field.key === 'paddingY')) {
            render();
            updatePlacementControls();
          } else if (group.key === 'cardStyle') render();
          else {
            applyAreaStyle();
            if (field.key === 'imageFit') updateAreaImageInputs();
            syncExportedJson();
          }
        } else status(field.label + 'の入力を確認してください。');
        updateAppearanceInput(group, field);
      };
      input.addEventListener(input.type === 'color' ? 'input' : 'change', commit);
    }
    get('#reset-' + group.id).onclick = () => {
      delete config[group.key];
      refresh();
    };
  }
  const popupMarker = document.createElement('div');
  popupMarker.className = 'popup-origin';
  popupMarker.title = 'ドラッグで起点を移動、ホイールでカード倍率を変更';
  const popupRange = document.createElement('div');
  popupRange.className = 'popup-range';
  const underbarGuide = document.createElement('div');
  underbarGuide.className = 'underbar-guide';
  underbarGuide.title = '上下にドラッグで移動、ホイールでカード倍率を変更';
  const laneGuides = Array.from({ length: 5 }, () => document.createElement('div'));
  underbarGuide.append(...laneGuides);
  popupMarker.hidden = popupRange.hidden = underbarGuide.hidden = true;
  function updateUnderbarGuide() {
    if (underbarGuide.hidden) return;
    const u = layoutValues('underbar', underbarFields);
    const probe = renderCard({ user: { displayName: '名前' }, message: { text: '本文' } });
    probe.classList.add('ticker-probe');
    cards.append(probe);
    const laneHeight = probe.offsetHeight * u.scale / 100;
    probe.remove();
    underbarGuide.style.bottom = u.bottom + 'px';
    underbarGuide.style.gap = u.laneGap + 'px';
    for (const [index, lane] of laneGuides.entries()) {
      lane.hidden = index >= u.lanes;
      lane.style.height = Math.max(4, laneHeight) + 'px';
    }
    underbarEditor.setValue({ y: 1080 - u.bottom, scale: u.scale / 100 });
  }
  function updateModeGuides() {
    const popup = layoutValues('popup', popupFields);
    const popupToggle = get('#edit-popup');
    const underbarToggle = get('#edit-underbar');
    popupToggle.disabled = popup.position !== 'anchor';
    if (config.layout !== 'popup' || popupToggle.disabled) popupToggle.checked = false;
    if (config.layout !== 'underbar') underbarToggle.checked = false;
    popupMarker.hidden = popupRange.hidden = !popupToggle.checked;
    underbarGuide.hidden = !underbarToggle.checked;
    popupEditor.setEnabled(popupToggle.checked);
    underbarEditor.setEnabled(underbarToggle.checked);
    if (popupToggle.checked) {
      const scale = config.placement?.scale ?? 1;
      const width = cards.offsetWidth * scale / 100;
      const height = cards.offsetHeight * scale / 100;
      const x = cards.offsetLeft + width * popup.x;
      const y = cards.offsetTop + height * popup.y;
      Object.assign(popupMarker.style, { left: x + 'px', top: y + 'px' });
      Object.assign(popupRange.style, { left: x + 'px', top: y + 'px',
        width: 2 * width * popup.spreadX + 'px', height: 2 * height * popup.spreadY + 'px' });
      popupEditor.setValue({ x: popup.x, y: popup.y, scale: popup.scale / 100 });
    }
    updateUnderbarGuide();
  }
  const frame = document.createElement('div');
  frame.className = 'placement-frame';
  frame.hidden = true;
  for (const corner of ['nw', 'ne', 'sw', 'se']) {
    const handle = document.createElement('span');
    handle.className = 'placement-resize';
    handle.dataset.resizeCorner = corner;
    frame.append(handle);
  }
  function updatePlacementControls() {
    const p = { ...defaultPlacement(), ...config.placement };
    for (const f of placementFields) get('#pos-' + f.key).value = p[f.key];
    const toggle = get('#edit-area');
    if (get('#placement').disabled) toggle.checked = false;
    frame.hidden = !toggle.checked;
    cards.classList.toggle('stack-content-outline', toggle.checked && hasStackInsets());
    Object.assign(frame.style, { left: p.x + 'px', top: p.y + 'px', width: p.width + 'px',
      height: p.height + 'px', transform: 'scale(' + p.scale + ')' });
    frame.style.setProperty('--area-scale', p.scale);
    editor.setValue(p);
    editor.setEnabled(toggle.checked);
    updateModeGuides();
  }
  stage.append(frame, popupRange, popupMarker, underbarGuide);
  const editor = window.VCTPlacementEditor.create({ element: frame, canvasWidth: 1920, canvasHeight: 1080, resize: true,
    getCanvasRect: () => stage.getBoundingClientRect(),
    value: defaultPlacement(), limits: Object.fromEntries(placementFields.map(f => [f.key, [f.min, f.max, f.initial]])),
    onChange(value) { config.placement = value; render(); updatePlacementControls(); }
  });
  get('#edit-area').onchange = updatePlacementControls;
  const sizeLimits = { width: [0, 0, 0], height: [0, 0, 0], scale: [.25, 2, 1] };
  const popupEditor = window.VCTPlacementEditor.create({
    element: popupMarker, canvasWidth: 100, canvasHeight: 100, getCanvasRect: () => cards.getBoundingClientRect(),
    value: {}, limits: { ...sizeLimits, x: [0, 100, 50], y: [0, 100, 50] },
    onChange({ x, y, scale }) { config.popup = { ...config.popup, x, y, scale: Math.round(scale * 100) }; refresh(); }
  });
  const underbarEditor = window.VCTPlacementEditor.create({
    element: underbarGuide, canvasWidth: 1920, canvasHeight: 1080, getCanvasRect: () => stage.getBoundingClientRect(),
    value: {}, limits: { ...sizeLimits, x: [0, 0, 0], y: [580, 1080, 1052] },
    onChange({ y, scale }) { config.underbar = { ...config.underbar, bottom: 1080 - y, scale: Math.round(scale * 100) }; refresh(); }
  });
  get('#edit-popup').onchange = get('#edit-underbar').onchange = updateModeGuides;
  function refresh() {
    render();
    refreshCategoryInputs();
    refreshBoardInputs();
    refreshGiftColor();
    refreshAppearanceInputs();
    size.value = config.fontSize;
    refreshFontInputs();
    const rain = rainSettings();
    get('#rain-enabled').checked = rain.enabled;
    get('#rain-emoji').value = rain.emoji;
    get('#rain-count').value = rain.count;
    for (const field of rainMotionFields) get('#rain-' + field.key).value = rain[field.key];
    get('#confetti-enabled').checked = !!config.confetti;
    const popup = layoutValues('popup', popupFields);
    get('#layout').value = config.layout;
    const mode = get('#message-mode');
    const vertical = verticalWritingOptions()?.writing === 'vertical';
    mode.disabled = vertical;
    mode.options[0].textContent = '表示方式の既定（' + messageModes[defaultMessageMode()] + '）';
    mode.value = config.messageDisplay?.mode ?? '';
    const typing = get('#message-typing');
    typing.checked = config.messageTyping === true;
    typing.disabled = !supportsMessageTyping(vertical, mode.value || defaultMessageMode());
    const motion = messageMotionValue(messageMotionField);
    get('#message-motion').value = motion;
    get('#message-tilt').value = messageMotionValue(messageTiltField);
    get('#message-motion').disabled = vertical;
    get('#message-tilt').disabled = vertical || motion !== 'sway';
    get('#message-scroll-options').hidden = vertical || mode.value !== 'scroll';
    get('#message-scroll-loop').value = config.messageDisplay?.loop ? 'loop' : 'stop';
    get('#message-scroll-speed').value = config.messageDisplay?.speed ?? messageSpeed.initial;
    for (const group of layoutOptions) {
      get('#' + group.key + '-options').hidden = config.layout !== group.layout;
      for (const field of group.fields) {
        const input = get('#' + group.key + '-' + field.key);
        const value = config[group.key]?.[field.key] ?? field.initial;
        if (field.checkbox) input.checked = value;
        else input.value = value;
        if (field.anchorOnly) input.closest('label').hidden = popup.position !== 'anchor';
        if (verticalFields.includes(field) || field === motionVerticalWidth) {
          const groupedOnly = field.key === 'verticalWidth' || field === motionVerticalWidth;
          const writing = config[group.key];
          input.disabled = (field.key !== 'writing' && writing?.writing !== 'vertical') ||
            (groupedOnly && (writing?.verticalLayout ?? 'body') === 'body');
        }
        if (group.key === 'motion' && field.key === 'swayWidth') input.disabled = config.motion?.fall !== 'sway';
        if (group.key === 'motion') {
          const rising = config.motion?.fall === 'rise';
          const sliding = config.motion?.fall === 'slide';
          if (['typingDirection', 'typingOverflow', 'fullLineExit', 'fullLineFadeAfter'].includes(field.key)) {
            const settings = config.motion;
            const supported = rising || (settings?.fall ?? 'straight') === 'straight';
            const directional = supported && vertical && config.messageTyping && settings?.typingDirection === 'travel';
            const full = directional && settings.typingOverflow === 'full';
            input.closest('label').hidden = !supported;
            if (field.key === 'typingDirection') input.disabled = !supported || !vertical || !config.messageTyping;
            else if (field.key === 'typingOverflow') input.disabled = !directional;
            else input.disabled = !full || (field.key === 'fullLineFadeAfter' && settings?.fullLineExit !== 'fade');
          }
          if (field.riseOnly) input.closest('label').hidden = !rising;
          else if (field.slideOnly) input.closest('label').hidden = !sliding;
          else if (['x', 'spreadX'].includes(field.key)) input.closest('label').hidden = sliding;
          else if (['y', 'spreadY', 'speed'].includes(field.key)) input.closest('label').hidden = rising || sliding;
        }
        if (group.key === 'motion' && ['fallAngle', 'cardAngle', 'tail', 'tailStyle', 'tailStrength'].includes(field.key)) {
          input.disabled = config.motion?.fall !== 'meteor' ||
            (['tailStyle', 'tailStrength'].includes(field.key) && !config.motion.tail);
        }
      }
    }
    get('#motion-y-hint').textContent = config.motion?.fall === 'rise'
      ? '浮上位置Yは画面上端を0%としたカード中心の位置です。'
      : config.motion?.fall === 'slide' ? '停止位置X/Yは画面の左上を0%としたカード中心の位置です。'
      : '落下位置Yは画面上端に対するカード下端の位置です。0でもカード全体が画面外から入ります。';
    get('#placement').disabled = config.layout === 'motion' || config.layout === 'underbar' ||
      (config.layout === 'popup' && popup.position === 'random');
    get('#category-colors').checked = !!config.categoryColors;
    get('#member-comment-color').checked = !!config.memberCommentColor;
    for (const key of ['showBadges', 'showUserFlags']) get('#' + key).checked = config[key] !== false;
    const decoration = cardDecoration();
    get('#preset').value = decoration.kind;
    get('#decoration-target').value = decoration.target;
    refreshDecorationInputs();
    updatePlacementControls();
    const rows = config.components.map((part, index) => {
      const row = document.createElement('div');
      row.className = 'row';
      const label = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = part.enabled;
      check.onchange = () => { part.enabled = check.checked; render(); };
      label.append(check, labels[part.id]);
      row.append(label);
      for (const [direction, offset] of [['前へ', -1], ['後へ', 1]]) {
        const target = index + offset;
        const button = document.createElement('button');
        button.textContent = direction;
        button.setAttribute('aria-label', labels[part.id] + 'を' + direction);
        button.disabled = target < 0 || target >= config.components.length;
        button.onclick = () => {
          config.components.splice(index, 1);
          config.components.splice(target, 0, part);
          refresh();
        };
        row.append(button);
      }
      return row;
    });
    get('#parts').replaceChildren(...rows);
  }
  function refreshGoogleFontStatus() {
    const active = config.font?.kind === 'google';
    const state = active && googleFontLoader.status(config.font.name);
    const message = get('#font-google-status');
    message.hidden = !active;
    message.textContent = state === 'ready' ? 'Google Fontsを読み込みました。'
      : state === 'failed' ? '書体を読み込めなかったため、標準書体で表示しています。'
      : active ? '書体を読み込んでいます。' : '';
    get('#font-google-retry').hidden = state !== 'failed';
    refreshGoogleFontFavorite();
  }
  function refreshGoogleFontFavorite() {
    if (!googleFontFavorite) return;
    const name = googleFontInput.value.trim();
    const applied = config.font?.kind === 'google' && config.font.name === name;
    const registered = applied && googleFontFavorites.includes(name);
    googleFontFavorite.textContent = registered ? '登録を解除' : '書体を登録';
    googleFontFavorite.disabled = !validGoogleFontName(name) ||
      (applied && !registered && googleFontLoader.status(name) !== 'ready');
  }
  function readGoogleFontFavorites() {
    try {
      const saved = JSON.parse(localStorage.getItem(googleFontFavoritesKey));
      return Array.isArray(saved) ? [...new Set(saved.filter(validGoogleFontName))] : [];
    } catch { return []; }
  }
  function refreshGoogleFontOptions() {
    googleFontSelect.replaceChildren(...googleFonts.map(name => new Option(name, name)));
    if (googleFontFavorites.length) {
      const group = document.createElement('optgroup');
      group.label = '登録済み';
      group.append(...googleFontFavorites.map(name => new Option(name, name)));
      googleFontSelect.append(group);
    }
    if (!googleFonts.includes(googleFontName) && !googleFontFavorites.includes(googleFontName)) {
      googleFontSelect.add(new Option(googleFontName, googleFontName));
    }
    googleFontSelect.value = googleFontName;
    choiceDialog?.refresh(googleFontSelect);
  }
  function refreshFontInputs() {
    const kind = config.font?.kind ?? 'default';
    const source = kind === 'local' || kind === 'google' ? kind : 'standard';
    if (source === 'standard') standardFont = kind;
    if (source === 'local') localFontName = config.font.name;
    if (source === 'google') googleFontName = config.font.name;
    for (const button of fontSourceButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.fontSource === source));
      get('#font-' + button.dataset.fontSource + '-options').hidden = button.dataset.fontSource !== source;
    }
    for (const button of fontButtons) button.setAttribute('aria-pressed', String(button.dataset.fontKind === standardFont));
    fontName.value = localFontName;
    refreshGoogleFontOptions();
    googleFontInput.value = googleFontName;
    refreshGoogleFontStatus();
  }
  function setFont(font, register = false) {
    pendingGoogleFontRegistration = register ? font.name : undefined;
    if (font.kind === 'default') delete config.font;
    else config.font = font;
    render();
    refreshFontInputs();
  }
  for (const button of fontSourceButtons) {
    button.onclick = () => {
      const source = button.dataset.fontSource;
      setFont(source === 'standard' ? { kind: standardFont } :
        { kind: source, name: source === 'local' ? localFontName : googleFontName });
    };
  }
  for (const button of fontButtons) button.onclick = () => setFont({ kind: button.dataset.fontKind });
  fontName.onchange = () => {
    const name = fontName.value.trim();
    if (!name || validFontName(name)) setFont({ kind: 'local', name });
    else {
      fontName.value = localFontName;
      status('インストール済みフォントの名前を確認してください。');
    }
  };
  googleFontSelect.onchange = () => setFont({ kind: 'google', name: googleFontSelect.value });
  function applyGoogleFontName() {
    const name = googleFontInput.value.trim();
    if (validGoogleFontName(name)) setFont({ kind: 'google', name });
    else get('#font-google-status').textContent = 'Google Fontsの書体名を1つ入力してください。';
  }
  get('#font-google-apply').onclick = applyGoogleFontName;
  googleFontInput.onkeydown = event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    applyGoogleFontName();
  };
  get('#font-google-retry').onclick = () => {
    googleFontLoader.retry(googleFontName);
    refreshGoogleFontStatus();
  };
  function updateGoogleFontFavorite(name, register) {
    const saved = readGoogleFontFavorites().filter(font => font !== name);
    const next = register ? [...saved, name] : saved;
    try {
      localStorage.setItem(googleFontFavoritesKey, JSON.stringify(next));
    } catch {
      get('#font-google-status').textContent = '書体の登録を更新できませんでした。';
      return;
    }
    googleFontFavorites = next;
    refreshGoogleFontOptions();
    refreshGoogleFontStatus();
    get('#font-google-status').textContent = register ? '書体を登録しました。' : '書体の登録を解除しました。';
  }
  if (googleFontFavorite) {
    googleFontInput.addEventListener('input', refreshGoogleFontFavorite);
    googleFontFavorite.onclick = () => {
      const name = googleFontInput.value.trim();
      if (!validGoogleFontName(name)) return;
      if (config.font?.kind !== 'google' || config.font.name !== name) {
        setFont({ kind: 'google', name }, !googleFontFavorites.includes(name));
      } else {
        const registered = googleFontFavorites.includes(name);
        if (registered || googleFontLoader.status(name) === 'ready') updateGoogleFontFavorite(name, !registered);
      }
    };
    window.addEventListener('storage', event => {
      if (event.key !== googleFontFavoritesKey && event.key !== null) return;
      googleFontFavorites = readGoogleFontFavorites();
      refreshGoogleFontOptions();
      refreshGoogleFontStatus();
    });
  }
  size.onchange = () => {
    if (size.value && size.validity.valid) config.fontSize = size.valueAsNumber;
    else status('文字サイズは12～64の整数で指定してください。');
    size.value = config.fontSize;
    render();
  };
  function editRain() {
    const next = { enabled: get('#rain-enabled').checked, emoji: get('#rain-emoji').value.trim(), count: get('#rain-count').valueAsNumber };
    for (const field of rainMotionFields) {
      const input = get('#rain-' + field.key);
      next[field.key] = field.options ? input.value : input.valueAsNumber;
    }
    if (validRain(next)) {
      config.rain = next;
      screen.stop();
    } else status('絵文字、個数、大きさ、速さの設定を確認してください。');
    refresh();
  }
  for (const key of Object.keys(rainDefaults)) get('#rain-' + key).onchange = editRain;
  for (const field of rainMotionFields) get('#rain-' + field.key).onchange = editRain;
  get('#confetti-enabled').onchange = e => {
    config.confetti = e.target.checked;
    screen.stop();
    syncExportedJson();
  };
  get('#screen-stop').onclick = screen.stop;
  function editCardDecoration() {
    config.cardDecoration = { kind: get('#preset').value, target: get('#decoration-target').value };
    delete config.glow;
    render();
    refreshDecorationInputs();
  }
  get('#preset').onchange = get('#decoration-target').onchange = editCardDecoration;
  function refreshDecorationInputs() {
    const kind = cardDecoration().kind;
    get('#flash-options').hidden = kind !== 'glow';
    get('#card-emoji-options').hidden = kind !== 'emoji';
    for (const field of flashFields) get('#flash-' + field.key).value = flashValue(field);
    for (const field of cardEmojiFields) get('#card-emoji-' + field.key).value = config.cardEmoji?.[field.key] ?? field.initial;
    choiceDialog?.refresh();
  }
  for (const field of flashFields) {
    const input = get('#flash-' + field.key);
    input.addEventListener(input.type === 'color' ? 'input' : 'change', () => {
      const value = field.max === undefined ? input.value.trim() : input.valueAsNumber;
      if (validCardStyleValue(field, value)) {
        config.flash = { ...config.flash, [field.key]: value };
        render();
      } else status(field.label + 'の入力を確認してください。');
      refreshDecorationInputs();
    });
  }
  for (const field of cardEmojiFields) {
    const input = get('#card-emoji-' + field.key);
    input.onchange = () => {
      const value = field.max === undefined ? input.value.trim() : input.valueAsNumber;
      if (validCardStyleValue(field, value)) {
        config.cardEmoji = { ...config.cardEmoji, [field.key]: value };
        render();
      } else status(field.label + 'の入力を確認してください。');
      refreshDecorationInputs();
    };
  }
  get('#layout').onchange = e => { config.layout = e.target.value; refresh(); };
  get('#message-motion').onchange = e => {
    const angle = messageMotionValue(messageTiltField);
    if (angle !== messageTiltField.initial) config.messageTilt = angle;
    config.messageMotion = e.target.value;
    refresh();
  };
  get('#message-tilt').onchange = e => {
    const angle = e.target.valueAsNumber;
    if (validLayoutValue(messageTiltField, angle)) config.messageTilt = angle;
    else status(messageTiltField.label + 'の設定範囲を確認してください。');
    refresh();
  };
  get('#message-typing').onchange = e => {
    if (e.target.checked) config.messageTyping = true;
    else delete config.messageTyping;
    refresh();
  };
  get('#message-mode').onchange = e => {
    if (e.target.value) config.messageDisplay = { ...config.messageDisplay, mode: e.target.value };
    else delete config.messageDisplay;
    refresh();
  };
  get('#message-scroll-speed').onchange = e => {
    const speed = e.target.valueAsNumber;
    if (config.messageDisplay?.mode === 'scroll' && validLayoutValue(messageSpeed, speed)) config.messageDisplay.speed = speed;
    else status('本文スクロール速度の設定範囲を確認してください。');
    refresh();
  };
  get('#message-scroll-loop').onchange = e => {
    if (config.messageDisplay?.mode !== 'scroll') return;
    config.messageDisplay.loop = e.target.value === 'loop';
    refresh();
  };
  get('#category-colors').onchange = e => { config.categoryColors = e.target.checked; refresh(); };
  get('#member-comment-color').onchange = e => { config.memberCommentColor = e.target.checked; render(); };
  for (const key of ['showBadges', 'showUserFlags']) {
    get('#' + key).onchange = e => { config[key] = e.target.checked; render(); };
  }
  for (const group of layoutOptions) {
    for (const field of group.fields) {
      const input = get('#' + group.key + '-' + field.key);
      input.onchange = () => {
        const value = field.checkbox ? input.checked : field.options ? input.value : input.valueAsNumber;
        const next = { ...config[group.key], [field.key]: value };
        if (field.optional && input.value === '' && !input.validity.badInput) delete next[field.key];
        if (Object.hasOwn(next, field.key) && !validLayoutValue(field, value)) status(field.label + 'の設定範囲を確認してください。');
        else if (group.key === 'stack' && !validStackInsets(next)) status('上下から除く割合の合計は95%以下にしてください。');
        else config[group.key] = next;
        refresh();
      };
    }
  }
  for (const f of placementFields) {
    const input = get('#pos-' + f.key);
    input.onchange = () => {
      if (input.value && input.validity.valid) {
        config.placement = { ...(config.placement || defaultPlacement()), [f.key]: input.valueAsNumber };
      } else status(f.label + 'の範囲を確認してください。');
      refresh();
    };
  }
  get('#load').onclick = () => {
    try { config = parseConfig(json.value); screen.stop(); refresh(); status('適用しました。次回も使う場合は保存してください。'); }
    catch (error) { status(error.message); }
  };
  get('#dump').onclick = () => {
    followSettings = builder;
    writeConfigJson();
    json.focus(); json.select(); status('選択したJSONをコピーできます。');
  };
  get('#json-copy').onclick = async () => {
    if (!json.value.trim()) { status('コピーするJSONがありません。「書き出す」で現在の設定を表示できます。'); return; }
    try {
      await navigator.clipboard.writeText(json.value);
      status('JSONをコピーしました。');
    } catch {
      json.focus();
      json.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* キーボードでコピーできる状態を保つ。 */ }
      status(copied ? 'JSONをコピーしました。' : 'Ctrl+Cで選択したJSONをコピーできます。');
    }
  };
  get('#json-paste').onclick = async () => {
    if (builder) {
      try {
        const text = await navigator.clipboard.readText();
        if (!text.trim()) { status('クリップボードに貼り付ける文字がありません。'); return; }
        followSettings = false;
        json.value = text;
        showInputMinimumVersion();
        json.focus();
        status('JSONを貼り付けました。「JSONを適用」で反映します。');
        return;
      } catch { /* クリップボードへアクセスできない場合はキーボードを使う。 */ }
    }
    json.focus();
    json.select();
    status('Ctrl+Vで設定JSONを貼り付けてください。');
  };
  get('#json-clear').onclick = () => {
    followSettings = false;
    json.value = '';
    showMinimumVersion(config);
    json.focus();
    status('JSONの入力欄をクリアしました。「書き出す」で現在の設定を表示できます。');
  };
  function readCompatibleSettings(source) {
    if (source === null) return null;
    try { return parseConfig(source); }
    catch { return null; }
  }
  const protectionNotice = get('#settings-protection');
  get('#save').onclick = () => {
    try {
      const stored = localStorage.getItem(storageKey);
      const serialized = JSON.stringify(config);
      const protectedSettings = stored !== null && !readCompatibleSettings(stored);
      localStorage.setItem(compatibleSettingsKey, serialized);
      if (protectedSettings) {
        protectionNotice.hidden = false;
        protectionNotice.textContent = '共通の保存設定を保護しています。この版の設定を別に保存しました。';
        status('この版の設定を保存しました。');
        return;
      }
      localStorage.setItem(storageKey, serialized);
      protectionNotice.hidden = true;
      status('設定を保存しました。');
    } catch { status('設定を保存できません。JSONを書き出して控えてください。'); }
  };
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored !== null) {
      const compatible = readCompatibleSettings(stored);
      if (compatible) {
        config = compatible;
        try { localStorage.setItem(compatibleSettingsKey, stored); }
        catch { /* 共通の設定は読み込めているため表示を続ける。 */ }
      } else {
        const fallback = readCompatibleSettings(localStorage.getItem(compatibleSettingsKey));
        if (fallback) config = fallback;
        protectionNotice.hidden = false;
        protectionNotice.textContent = fallback
          ? '共通の保存設定はこの版で読み込めないため保護しています。この版の保存設定を適用しました。'
          : '共通の保存設定はこの版で読み込めないため保護しています。標準設定を適用しました。';
      }
    }
  } catch { status('保存設定を読み込めないため、標準設定で開始しました。'); }
  refresh();
  const sample = () => receive({ user: { displayName: 'リスナー' }, message: { text: 'こんばんは！🌙 今日も配信を楽しみにしていました。長いコメントの折り返しも確認できます。' } });
  get('#sample').onclick = sample;
  get('#member').onclick = () => receive({ user: { displayName: 'メンバー', roles: { member: true } }, message: { text: '今日も楽しみにしていました！' } });
  get('#support').onclick = () => receive({
    user: { displayName: '支援リスナー' }, message: { text: '配信を応援しています！' },
    event: { kind: 'superchat', isSupport: true, displayLabel: '￥500' },
    style: { receivedColor: { r: 232, g: 84, b: 129 } }
  });
  get('#membership').onclick = () => receive({
    user: { displayName: '新メンバー' },
    event: { kind: 'member_join', isMembership: true, announcementText: 'メンバーに加入しました！' }
  });
  function applySelectedSettings(source) {
    config = parseConfig(source);
    followSettings = builder;
    screen.stop();
    refresh();
    if (builder && !items.length) sample();
  }
  function setupPresetPicker(trigger) {
    const picker = document.createElement('dialog');
    picker.id = 'preset-picker';
    picker.setAttribute('aria-labelledby', 'preset-picker-title');
    picker.innerHTML = `<div class="preset-picker-heading">
      <h2 id="preset-picker-title">${builder ? 'プリセット' : '公開プリセット'}</h2>
      <form method="dialog"><button type="submit" autofocus>閉じる</button></form>
    </div>
    <p>選んだプリセットで編集中の設定を置き換えます。適用後に調整・保存できます。</p>
    <div class="preset-filters" role="group" aria-label="表示方式で絞り込む">
      <button type="button" data-layout-filter="all" aria-pressed="true">すべて</button>
      <button type="button" data-layout-filter="vertical-stack" aria-pressed="false">縦積み</button>
      <button type="button" data-layout-filter="popup" aria-pressed="false">ポップアップ</button>
      <button type="button" data-layout-filter="motion" aria-pressed="false">モーション表示</button>
      <button type="button" data-layout-filter="underbar" aria-pressed="false">Underbar</button>
    </div>
    ${builder ? '<div id="preset-list"></div>' : ''}
    <section class="online-presets" aria-label="公開カタログ">
      <button id="load-catalog" type="button">公開カタログを読み込む</button>
      <p id="catalog-status" role="status" hidden></p>
      <div id="online-preset-list"></div>
      <section class="event-presets" aria-labelledby="event-presets-title" hidden>
        <h3 id="event-presets-title">イベント向け</h3>
        <div id="event-preset-list"></div>
      </section>
    </section>
    <p class="preset-filter-empty" role="status" hidden>この表示方式のプリセットはありません。</p>`;
    document.body.append(picker);
    const onlineList = picker.querySelector('#online-preset-list');
    const eventList = picker.querySelector('#event-preset-list');
    const eventSection = eventList.parentElement;
    const loadCatalog = picker.querySelector('#load-catalog');
    const catalogStatus = picker.querySelector('#catalog-status');
    const filters = picker.querySelectorAll('[data-layout-filter]');
    const emptyFilter = picker.querySelector('.preset-filter-empty');
    const catalogUrl = new URL('https://umetana.github.io/vct-v4-catalog/catalog.json');
    const versionParts = version => /^([0-9]+)\.([0-9]+)\.([0-9]+)(?:-dev\.([0-9]+))?$/.exec(version);
    const currentVersion = versionParts(templateVersion);
    const bundledButtons = new Map();
    let presetRequest;
    let listRequest;
    let selectedLayout = 'all';

    function updatePresetFilter() {
      const buttons = [...picker.querySelectorAll('[data-preset-id]:not([hidden])')];
      for (const button of buttons) {
        button.classList.toggle('preset-filtered', selectedLayout !== 'all' && button.dataset.layout !== selectedLayout);
      }
      eventSection.hidden = !eventList.querySelector('[data-preset-id]:not(.preset-filtered)');
      emptyFilter.hidden = loadCatalog.disabled || selectedLayout === 'all' ||
        buttons.some(button => !button.classList.contains('preset-filtered'));
    }
    for (const filter of filters) {
      filter.onclick = () => {
        selectedLayout = filter.dataset.layoutFilter;
        for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
        updatePresetFilter();
      };
    }

    function showCatalogStatus(message) {
      catalogStatus.hidden = false;
      catalogStatus.textContent = message;
    }
    function supportsVersion(required) {
      for (let i = 1; i <= 4; i++) {
        const current = Number(currentVersion[i] ?? Infinity);
        const minimum = Number(required[i] ?? Infinity);
        if (current !== minimum) return current > minimum;
      }
      return true;
    }
    function applyPreset(name, source) {
      applySelectedSettings(source);
      picker.close();
      status(`「${name}」を適用しました。次回も使う場合は設定を保存してください。`);
    }
    function presetButton({ id, name, description, layout, aiAssets, thumbnail, event }) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.presetId = id;
      if (layoutOptions.some(group => group.layout === layout)) button.dataset.layout = layout;
      button.innerHTML = '<span class="preset-example" aria-hidden="true"><span></span><span></span><span></span></span><strong></strong><span></span>';
      if (typeof thumbnail === 'string' && /^thumbnails\/[a-z0-9-]+\.webp$/.test(thumbnail)) {
        const image = document.createElement('img');
        image.alt = '';
        image.className = 'preset-thumbnail';
        image.loading = 'lazy';
        image.onload = () => { image.classList.add('is-loaded'); };
        image.src = new URL(thumbnail, catalogUrl).href;
        button.querySelector('.preset-example').append(image);
      }
      button.querySelector('strong').textContent = name;
      button.lastElementChild.textContent = description;
      if (typeof event === 'string' && event.trim()) {
        const label = document.createElement('span');
        label.className = 'preset-event-label';
        label.textContent = event;
        button.insertBefore(label, button.lastElementChild);
      }
      if (aiAssets === true) {
        const badge = document.createElement('span');
        badge.className = 'preset-ai-badge';
        badge.textContent = 'AI画像素材';
        button.insertBefore(badge, button.lastElementChild);
      }
      return button;
    }
    trigger.onclick = () => {
      picker.showModal();
      if (!builder) loadCatalog.click();
    };
    picker.addEventListener('close', () => {
      presetRequest?.abort();
      listRequest?.abort();
      presetRequest = undefined;
      listRequest = undefined;
      loadCatalog.disabled = false;
    });
    for (const entry of builder ? window.VCT_BUILDER_PRESETS : []) {
      const button = presetButton({ ...entry, layout: entry.settings.layout ?? 'vertical-stack' });
      button.onclick = () => applyPreset(entry.name, JSON.stringify({ ...preset(), ...entry.settings }));
      bundledButtons.set(entry.id, button);
      picker.querySelector('#preset-list').append(button);
    }
    loadCatalog.onclick = async () => {
      presetRequest?.abort();
      presetRequest = undefined;
      onlineList.replaceChildren();
      eventList.replaceChildren();
      for (const button of bundledButtons.values()) button.hidden = false;
      const request = new AbortController();
      listRequest = request;
      const timer = setTimeout(() => request.abort(), 10000);
      loadCatalog.disabled = true;
      updatePresetFilter();
      showCatalogStatus('公開カタログを読み込んでいます。');
      try {
        const response = await fetch(catalogUrl, { cache: 'no-cache', signal: request.signal });
        if (!response.ok) throw Error();
        const catalog = await response.json();
        if (request !== listRequest) return;
        if (catalog?.catalogVersion !== 1 || !Array.isArray(catalog.presets)) throw Error();
        const buttons = [];
        const eventButtons = [];
        const seen = new Set();
        for (const entry of catalog.presets) {
          if (!entry || typeof entry.id !== 'string' || !/^[a-z0-9-]+$/.test(entry.id) || seen.has(entry.id) || typeof entry.name !== 'string' ||
              typeof entry.description !== 'string' || typeof entry.path !== 'string' ||
              !/^presets\/[a-z0-9-]+\.json$/.test(entry.path) || typeof entry.minVersion !== 'string') continue;
          const required = versionParts(entry.minVersion);
          if (!required) continue;
          const supported = supportsVersion(required);
          const bundled = bundledButtons.get(entry.id);
          if (bundled && !supported) continue;
          seen.add(entry.id);
          const button = presetButton(entry);
          button.disabled = !supported;
          if (bundled) bundled.hidden = true;
          if (button.disabled) button.lastElementChild.textContent += `（${entry.minVersion} 以降が必要）`;
          button.onclick = async () => {
            presetRequest?.abort();
            const request = new AbortController();
            presetRequest = request;
            const timer = setTimeout(() => request.abort(), 10000);
            showCatalogStatus(`「${entry.name}」を読み込んでいます。`);
            try {
              const result = await fetch(new URL(entry.path, catalogUrl), {
                signal: request.signal
              });
              if (!result.ok) throw Error();
              const source = await result.text();
              if (picker.open && !request.signal.aborted) applyPreset(entry.name, source);
            } catch {
              if (picker.open && request === presetRequest) {
                showCatalogStatus(`「${entry.name}」の設定を読み込めませんでした。${bundled ? '同梱版を選べます。' : ''}`);
                if (bundled) {
                  button.remove();
                  bundled.hidden = false;
                  updatePresetFilter();
                  if (bundled.classList.contains('preset-filtered')) {
                    picker.querySelector('[data-layout-filter][aria-pressed="true"]').focus();
                  } else {
                    bundled.focus();
                  }
                }
              }
            } finally {
              clearTimeout(timer);
            }
          };
          (typeof entry.event === 'string' && entry.event.trim() ? eventButtons : buttons).push(button);
        }
        onlineList.replaceChildren(...buttons);
        eventList.replaceChildren(...eventButtons);
        const count = buttons.length + eventButtons.length;
        showCatalogStatus(count ? `公開カタログから${count}件を読み込みました。` : '表示できる公開プリセットがありません。');
      } catch {
        if (picker.open && request === listRequest) showCatalogStatus(builder
          ? '公開カタログを読み込めませんでした。同梱プリセットは引き続き使えます。'
          : '公開カタログを読み込めませんでした。設定は現在のままです。');
      } finally {
        clearTimeout(timer);
        if (request === listRequest) {
          loadCatalog.disabled = false;
          updatePresetFilter();
        }
      }
    };
  }
  if (builder) {
    document.querySelector('#builder-version').textContent = templateVersion;
    document.querySelector('#preview-controls').append(get('#samples'));
    setupPresetPicker(document.querySelector('#open-presets'));
    window.VCT_BUILDER_SETTINGS.setup({ storageKey, getSettings: () => config,
      applySettings(name, source) {
        applySelectedSettings(source);
        status(`「${name}」を呼び出しました。`);
      }
    });
    const viewport = document.querySelector('#viewport');
    const fit = () => { document.querySelector('#stage').style.transform = 'scale(' + viewport.clientWidth / 1920 + ')'; };
    new ResizeObserver(fit).observe(viewport);
    fit();
    sample();
  }
  else {
    const stage = document.querySelector('#stage');
    const fit = () => {
      const viewport = document.documentElement;
      stage.style.setProperty('--stage-fit', Math.min(viewport.clientWidth / 1920, viewport.clientHeight / 1080));
    };
    window.addEventListener('resize', fit);
    fit();
    const launcher = document.querySelector('#launcher');
    launcher.onclick = () => { panel.hidden = false; launcher.hidden = true; };
    const sideKey = storageKey + '.panel-side';
    const header = document.createElement('header');
    header.className = 'obs-panel-header';
    const heading = get('h2');
    const version = document.createElement('small');
    version.className = 'obs-panel-version';
    version.textContent = templateVersion;
    heading.append(version);
    const sideButton = document.createElement('button');
    sideButton.type = 'button';
    sideButton.textContent = '⇆';
    function setPanelSide(side) {
      panel.dataset.side = side;
      sideButton.title = side === 'left' ? '設定パネルを右へ移動' : '設定パネルを左へ移動';
      sideButton.setAttribute('aria-label', sideButton.title);
    }
    let initialSide = 'right';
    try {
      if (localStorage.getItem(sideKey) === 'left') initialSide = 'left';
    } catch { /* 保存領域が使えない場合は右側で開く。 */ }
    setPanelSide(initialSide);
    sideButton.onclick = () => {
      const side = panel.dataset.side === 'left' ? 'right' : 'left';
      setPanelSide(side);
      try { localStorage.setItem(sideKey, side); } catch { /* このページ内の切替は有効。 */ }
    };
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '閉じる';
    close.onclick = () => {
      choiceDialog?.close();
      for (const id of ['#edit-area', '#edit-popup', '#edit-underbar']) get(id).checked = false;
      updatePlacementControls();
      panel.hidden = true;
      launcher.hidden = false;
    };
    header.append(heading, sideButton, close);
    panel.prepend(header);
    const publicPresets = document.createElement('button');
    publicPresets.type = 'button';
    publicPresets.className = 'obs-public-presets';
    publicPresets.textContent = '公開プリセットを選ぶ';
    publicPresets.setAttribute('aria-haspopup', 'dialog');
    header.after(publicPresets);
    setupPresetPicker(publicPresets);
    const adapter = new window.VCTStage.OneCommeAdapter({
      onComment: receive, onClear: () => { items.length = 0; screen.stop(); render(); },
      onStatus: message => { panel.dataset.connection = message; connection.textContent = message; }
    });
    const connection = document.createElement('p');
    panel.append(connection);
    adapter.start();
    window.addEventListener('pagehide', () => adapter.destroy(), { once: true });
  }
})();
