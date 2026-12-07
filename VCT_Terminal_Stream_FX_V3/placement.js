(() => {
  'use strict';

  const stage = document.querySelector('#stage');
  const viewport = document.querySelector('#stream-window');
  const outline = document.querySelector('#placement-outline');
  const launcher = document.querySelector('#placement-launcher');
  const panel = document.querySelector('#placement-panel');
  const fields = panel.elements;
  const fieldset = panel.querySelector('#window-placement');
  const header = document.querySelector('#stream-header');
  const fullAngle = document.querySelector('#full-angle');
  const fullDepth = document.querySelector('#full-depth');
  const fullYaw = document.querySelector('#full-yaw');
  const version = document.querySelector('#placement-version');
  version.textContent = `VCT Terminal Stream FX v${window.TERMINAL_STREAM_FX_VERSION}`;
  version.hidden = false;
  const status = document.querySelector('#placement-status');
  const storageKey = 'vct-terminal-stream-fx-v3:placement';
  const params = new URLSearchParams(location.search);
  const urlFormat = params.get('mode');
  const fallbackFormat = window.TERMINAL_STREAM_FX_MODE === 'json' ? 'json' : 'flow';
  const perspective = 2400;
  const defaultColors = { frontColor: '#84e9d9', backColor: '#75dad0', backgroundColor: '#0a161c' };
  const opacityValue = document.querySelector('#log-opacity-value');
  const textOpacityFields = { frontOpacity: 'front', backOpacity: 'back' };
  const picker = window.VCTInlineColorPicker?.create({ mount: document.querySelector('#log-color-picker') });
  picker?.attach(fields.namedItem('frontColor'), { label: '手前の文字色' });
  picker?.attach(fields.namedItem('backColor'), { label: '奥の文字色' });
  picker?.attach(fields.namedItem('backgroundColor'), { label: '背景色' });
  const choiceMount = document.querySelector('#settings-choice-dialog');
  const choiceDialog = window.VCTChoiceDialog?.create({ mount: choiceMount });
  const displayChoice = fields.namedItem('mode');
  let displayTrigger = displayChoice;
  if (choiceDialog) {
    for (const select of panel.querySelectorAll('select')) {
      const label = select.parentElement.firstChild.textContent.trim();
      const trigger = choiceDialog.attach(select, { label });
      trigger.setAttribute('aria-haspopup', 'dialog');
      select.tabIndex = -1;
      select.setAttribute('aria-hidden', 'true');
      if (select === displayChoice) displayTrigger = trigger;
    }
    const alignChoiceDialog = () => {
      if (panel.hidden) return;
      choiceMount.style.setProperty('--choice-panel-top', `${panel.getBoundingClientRect().top}px`);
    };
    panel.addEventListener('click', event => {
      if (event.target.closest('.vct-cd-trigger')) alignChoiceDialog();
    }, true);
    window.addEventListener('resize', alignChoiceDialog);
  }

  const isHex = value => /^#[0-9a-f]{6}$/i.test(value);
  const streamOptions = {
    visual: ['cyber', 'terminal', 'sf', 'punk', 'hologram'],
    motion: ['scroll', 'top', 'bottom'],
    source: ['mixed', 'comments', 'pseudo']
  };
  const panelSizes = ['standard', 'medium', 'large'];
  const fonts = {
    consolas: 'Consolas, "Courier New", monospace',
    courier: '"Courier New", monospace',
    meiryo: 'Meiryo, sans-serif',
    custom: 'monospace'
  };
  const limits = {
    x: [-1920, 1920, 100],
    y: [-1080, 1080, 140],
    width: [240, 3840, 1000],
    height: [120, 2160, 700],
    angle: [-30, 30, 0],
    fullAngle: [-30, 30, 0],
    depth: [-35, 35, 0],
    fullDepth: [-35, 35, 0],
    yaw: [-35, 35, 0],
    fullYaw: [-35, 35, 0],
    logOpacity: [0, 100, 100],
    frontOpacity: [0, 100, 55],
    backOpacity: [0, 100, 25],
    backgroundOpacity: [0, 100, 0],
    fontScale: [50, 300, 100],
    hologramGlow: [0, 100, 40],
    punkGlow: [0, 100, 45],
    speed: [25, 300, 100],
    scale: [1, 1, 1]
  };

  function normalize(value) {
    const result = {
      mode: value?.mode === 'window' ? 'window' : 'full',
      panelSize: panelSizes.includes(value?.panelSize) ? value.panelSize : 'standard',
      format: ['flow', 'json'].includes(value?.format) ? value.format : fallbackFormat,
      frameStyle: ['none', 'solid', 'dashed'].includes(value?.frameStyle)
        ? value.frameStyle : (value?.frame === true ? 'solid' : 'none'),
      header: typeof value?.header === 'boolean' ? value.header : value?.frame === true,
      showBack: value?.showBack !== false,
      font: Object.hasOwn(fonts, value?.font) ? value.font : 'consolas',
      customFont: typeof value?.customFont === 'string' ? value.customFont.slice(0, 100).trim() : ''
    };
    for (const [key, options] of Object.entries(streamOptions)) {
      result[key] = options.includes(value?.[key]) ? value[key] : options[0];
    }
    for (const [key, fallback] of Object.entries(defaultColors)) {
      result[key] = isHex(value?.[key]) ? value[key].toLowerCase() : fallback;
    }
    for (const [key, [min, max, fallback]] of Object.entries(limits)) {
      result[key] = Number.isFinite(value?.[key])
        ? Math.min(max, Math.max(min, Math.round(value[key]))) : fallback;
    }
    return result;
  }

  let saved = normalize();
  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(storageKey));
    saved = normalize(stored);
  } catch (error) {
    console.warn('[Terminal Stream FX] 配置を読み込めませんでした', error);
  }
  let draft = saved;
  const library = window.TerminalSettingsLibrary.create({
    panel, status, normalize,
    initialPresets: stored?.presets,
    getSettings: () => normalize({ ...draft, format: stage.dataset.commentFormat || draft.format }),
    applySettings(value) {
      draft = normalize(value);
      render();
    }
  });

  const editor = window.VCTPlacementEditor?.create({
    element: outline,
    getCanvasRect: () => stage.getBoundingClientRect(),
    canvasWidth: 1920,
    canvasHeight: 1080,
    limits,
    value: saved,
    onChange(value) {
      draft = normalize({ ...draft, ...value });
      render();
    }
  });
  const resizeEditor = window.TerminalResize.create({
    outline, viewport, stage, limits,
    getValue: () => draft,
    onChange(value) {
      draft = normalize({ ...draft, ...value });
      render();
    }
  });

  function fullExtent(transform) {
    const matrix = new DOMMatrix(transform);
    let halfWidth = 0;
    let halfHeight = 0;
    // 画面の四隅を回転・投影前の平面へ逆算する。
    for (const x of [-960, 960]) {
      for (const y of [-540, 540]) {
        const a = matrix.m11 - x * matrix.m14;
        const b = matrix.m21 - x * matrix.m24;
        const c = matrix.m12 - y * matrix.m14;
        const d = matrix.m22 - y * matrix.m24;
        const determinant = a * d - b * c;
        const localX = (x * d - b * y) / determinant;
        const localY = (a * y - x * c) / determinant;
        halfWidth = Math.max(halfWidth, Math.abs(localX));
        halfHeight = Math.max(halfHeight, Math.abs(localY));
      }
    }
    return { width: Math.ceil(2 * halfWidth), height: Math.ceil(2 * halfHeight) };
  }

  function render() {
    panel.dataset.size = draft.panelSize;
    fields.namedItem('panelSize').value = draft.panelSize;
    const isWindow = draft.mode === 'window';
    const { x, y, width, height, angle } = draft;
    const rotation = isWindow ? angle : draft.fullAngle;
    const depth = isWindow ? draft.depth : draft.fullDepth;
    const yaw = isWindow ? draft.yaw : draft.fullYaw;
    // 複合角度でも描画平面が視点をまたがないよう、左右角に応じて距離を広げる。
    const viewDistance = perspective + Math.abs(yaw) / 35 * 1600;
    const transform = depth || yaw
      ? `perspective(${viewDistance}px) rotate(${rotation}deg) rotateY(${yaw}deg) rotateX(${depth}deg)`
      : `rotate(${rotation}deg)`;
    const extent = isWindow ? { width, height } : fullExtent(transform);
    Object.assign(viewport.style, {
      inset: isWindow ? `${y}px auto auto ${x}px` : `${(1080 - extent.height) / 2}px auto auto ${(1920 - extent.width) / 2}px`,
      width: `${extent.width}px`,
      height: `${extent.height}px`,
      transform
    });
    header.hidden = !isWindow || !draft.header;
    viewport.classList.toggle('has-header', !header.hidden);
    viewport.dataset.frame = isWindow ? draft.frameStyle : 'none';
    fields.namedItem('mode').value = draft.mode;
    const lockedFormat = urlFormat === 'json' || urlFormat === 'flow';
    const format = lockedFormat ? urlFormat : draft.format;
    fields.namedItem('format').value = format;
    fields.namedItem('format').disabled = lockedFormat;
    fields.namedItem('format').title = lockedFormat ? 'URLの mode 指定を使用中' : '';
    if (stage.dataset.commentFormat !== format) {
      stage.dataset.commentFormat = format;
      stage.dispatchEvent(new Event('commentformatchange'));
    }
    let streamChanged = false;
    fields.namedItem('showBack').checked = draft.showBack;
    fields.namedItem('showBack').disabled = draft.visual === 'terminal' || draft.source === 'comments';
    const backVisible = draft.showBack && !fields.namedItem('showBack').disabled;
    if (stage.dataset.showBack !== String(backVisible)) streamChanged = true;
    stage.dataset.showBack = String(backVisible);
    for (const key of Object.keys(streamOptions)) {
      fields.namedItem(key).value = draft[key];
      if (stage.dataset[key] !== draft[key]) streamChanged = true;
      stage.dataset[key] = draft[key];
    }
    if (streamChanged) stage.dispatchEvent(new Event('streamsettingschange'));
    fieldset.disabled = !isWindow;
    fieldset.hidden = !isWindow;
    fullAngle.hidden = isWindow;
    fullDepth.hidden = isWindow;
    fullYaw.hidden = isWindow;
    fields.namedItem('header').checked = draft.header;
    fields.namedItem('frameStyle').value = draft.frameStyle;
    for (const key of ['x', 'y', 'width', 'height', 'angle', 'fullAngle', 'depth', 'fullDepth', 'yaw', 'fullYaw']) {
      fields.namedItem(key).value = draft[key];
    }
    outline.hidden = panel.hidden || !isWindow || !editor;
    editor?.setValue(draft);
    editor?.setEnabled(!outline.hidden);
    if (outline.hidden) resizeEditor.end();
    for (const key of Object.keys(defaultColors)) fields.namedItem(key).value = draft[key];
    fields.namedItem('logOpacity').value = draft.logOpacity;
    fields.namedItem('backgroundOpacity').value = draft.backgroundOpacity;
    const hologramSettings = document.querySelector('#hologram-settings');
    hologramSettings.hidden = draft.visual !== 'hologram';
    hologramSettings.disabled = hologramSettings.hidden;
    fields.namedItem('hologramGlow').value = draft.hologramGlow;
    const punkSettings = document.querySelector('#punk-settings');
    punkSettings.hidden = draft.visual !== 'punk';
    punkSettings.disabled = punkSettings.hidden;
    fields.namedItem('punkGlow').value = draft.punkGlow;
    fields.namedItem('backColor').disabled = !backVisible;
    fields.namedItem('backOpacity').disabled = fields.namedItem('backColor').disabled;
    for (const key of Object.keys(textOpacityFields)) fields.namedItem(key).value = draft[key];
    picker?.refresh();
    library.refresh();
    renderAppearance();
  }

  function renderAppearance() {
    stage.dataset.speed = draft.speed;
    fields.namedItem('speed').value = draft.speed;
    document.querySelector('#speed-value').textContent = `${draft.speed}%`;
    viewport.style.setProperty('--hologram-glow', draft.hologramGlow / 100);
    document.querySelector('#hologram-glow-value').textContent = `${draft.hologramGlow}%`;
    viewport.style.setProperty('--punk-glow', draft.punkGlow / 100);
    document.querySelector('#punk-glow-value').textContent = `${draft.punkGlow}%`;
    fields.namedItem('font').value = draft.font;
    fields.namedItem('customFont').value = draft.customFont;
    fields.namedItem('customFont').disabled = draft.font !== 'custom';
    fields.namedItem('fontScale').value = draft.fontScale;
    choiceDialog?.refresh();
    const fontFamily = draft.font === 'custom' && draft.customFont
      ? `${JSON.stringify(draft.customFont)}, monospace` : fonts[draft.font];
    const previousScale = viewport.style.getPropertyValue('--font-scale');
    viewport.style.setProperty('--log-font', fontFamily);
    viewport.style.setProperty('--font-scale', draft.fontScale / 100);
    if (previousScale !== String(draft.fontScale / 100)) stage.dispatchEvent(new Event('streamtypographychange'));
    viewport.style.setProperty('--front-color', draft.frontColor);
    viewport.style.setProperty('--back-color', draft.backColor);
    viewport.style.setProperty('--log-opacity', draft.logOpacity / 100);
    viewport.style.setProperty('--background-color', draft.backgroundColor);
    viewport.style.setProperty('--background-opacity', `${draft.backgroundOpacity}%`);
    document.querySelector('#background-opacity-value').textContent = `${draft.backgroundOpacity}%`;
    opacityValue.textContent = `${draft.logOpacity}%`;
    for (const [key, layer] of Object.entries(textOpacityFields)) {
      viewport.style.setProperty(`--${layer}-opacity`, `${draft[key]}%`);
      document.querySelector(`#${layer}-opacity-value`).textContent = `${draft[key]}%`;
    }
  }

  function close() {
    choiceDialog?.close();
    picker?.close();
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    draft = saved;
    library.cancel();
    render();
  }

  launcher.hidden = params.get('ui') === '0';
  launcher.addEventListener('click', () => {
    if (!panel.hidden) {
      close();
      return;
    }
    status.textContent = '';
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    render();
    displayTrigger.focus();
  });

  function updateField(field) {
    const key = field.name;
    if (key === 'mode' || key === 'format' || key === 'panelSize' || key === 'frameStyle' || key === 'font' || key === 'customFont' || Object.hasOwn(streamOptions, key)) {
      draft = normalize({ ...draft, [key]: field.value });
    }
    else if (key === 'header' || key === 'showBack') draft = normalize({ ...draft, [key]: field.checked });
    else if (Object.hasOwn(defaultColors, key) && isHex(field.value)) {
      draft = normalize({ ...draft, [key]: field.value });
    }
    else if (Object.hasOwn(limits, key)) {
      const value = field.valueAsNumber;
      if (Number.isFinite(value)) draft = normalize({ ...draft, [key]: value });
    }
    render();
  }

  panel.addEventListener('change', event => updateField(event.target));
  panel.addEventListener('input', ({ target }) => {
    const key = target.name;
    if (key === 'speed' || key === 'logOpacity' || key === 'backgroundOpacity' || key === 'hologramGlow' || key === 'punkGlow' || Object.hasOwn(textOpacityFields, key)) {
      draft = normalize({ ...draft, [key]: target.valueAsNumber });
    }
    else if (Object.hasOwn(defaultColors, key) && isHex(target.value)) {
      draft = normalize({ ...draft, [key]: target.value });
    } else return;
    renderAppearance();
  });
  panel.addEventListener('submit', event => {
    event.preventDefault();
    if (panel.contains(document.activeElement)) updateField(document.activeElement);
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...draft, presets: library.snapshot() }));
      saved = draft;
      library.commit();
      close();
    } catch {
      status.textContent = '設定とプリセットを保存できませんでした。';
    }
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
  document.querySelector('#placement-cancel').addEventListener('click', close);
  document.querySelector('#appearance-reset').addEventListener('click', () => {
    draft = normalize({
      ...draft, ...defaultColors, logOpacity: limits.logOpacity[2],
      frontOpacity: limits.frontOpacity[2], backOpacity: limits.backOpacity[2],
      backgroundOpacity: limits.backgroundOpacity[2]
    });
    render();
  });
  document.querySelector('#placement-reset').addEventListener('click', () => {
    const { x, y, width, height, angle, depth, yaw } = normalize();
    draft = normalize({ ...draft, x, y, width, height, angle, depth, yaw });
    render();
  });
  render();
})();
