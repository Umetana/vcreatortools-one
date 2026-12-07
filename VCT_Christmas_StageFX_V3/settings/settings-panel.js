(function () {
  'use strict';

  const runtime = window.VCT_CONFIG_RUNTIME;
  const schema = window.VCT_SETTINGS_SCHEMA;
  if (!runtime || !schema) return;

  let draft = { ...runtime.effective };
  let root;
  let controls;
  let sourceText;
  let statusText;
  let colorPicker;
  let colorPickerMount;
  const panelSideKey = `${runtime.storageKey}.panel-side`;
  let panelSide = 'right';
  let panelCollapsed = false;
  let activeTab = 'placement', tabBar, placementPresets;
  let placementEditing = false, placementOverlay, editButton, placementEditor;
  // 配置対象は演出の有効設定ではなく、最後に編集していた対象を示すUI状態。
  const placementTargetKey = `${runtime.storageKey}.placement-target`;
  const defaultPlacementTarget = () => window.VCTStage.registry.get('christmas_tree') ? 'christmas_tree'
    : window.VCTStage.registry.get(runtime.effective.STAGE_EFFECT_ID) ? runtime.effective.STAGE_EFFECT_ID : 'sample_effect';
  let placementTarget = defaultPlacementTarget(), editorTarget = null;
  try {
    const saved = window.localStorage.getItem(placementTargetKey);
    if (window.VCTStage.registry.get(saved)) placementTarget = saved;
  } catch (_) {}
  const placementKeys = () => activeTab === 'effectPlacement'
    ? Object.fromEntries(['X','Y','WIDTH','HEIGHT','SCALE'].map(name => [name.toLowerCase(), window.VCTStage.effectKey(placementTarget, name)]))
    : { x:'COMMENT_X', y:'COMMENT_Y', width:'COMMENT_WIDTH', height:'COMMENT_HEIGHT', scale:'COMMENT_SCALE' };
  const placementValue = () => Object.fromEntries(Object.entries(placementKeys()).map(([name, key]) => [name, draft[key]]));
  const endDrag = () => placementEditor?.end();
  const syncPlacementEditor = () => {
    if (!placementOverlay) return;
    const effectMode = activeTab === 'effectPlacement';
    const unavailable = !effectMode && (draft.DISPLAY_MODE === 'underbar' || (draft.DISPLAY_MODE === 'popup' && draft.POPUP_PLACEMENT !== 'anchor'));
    if (unavailable || !['placement', 'effectPlacement'].includes(activeTab) || root.hidden) placementEditing = false;
    const target = effectMode ? placementTarget : 'comments';
    if (editorTarget !== target) {
      placementEditor?.destroy();
      const keys = placementKeys();
      const fields = effectMode ? schema[`layout:${placementTarget}`]?.fields : schema.comments.fields;
      if (!fields) return;
      placementEditor = window.VCTPlacementEditor.create({ element: placementOverlay,
        getCanvasRect: () => document.getElementById('stage').getBoundingClientRect(), canvasWidth: 1920, canvasHeight: 1080,
        limits: Object.fromEntries(Object.entries(keys).map(([name,key]) => [name, [fields[key].min, fields[key].max, runtime.baseline[key]]])),
        value: placementValue(), onChange: (value, changed) => { for (const name of changed) setPlacementValue(keys[name], value[name]); }
      });
      editorTarget = target;
    }
    editButton.disabled = unavailable;
    editButton.setAttribute('aria-pressed', String(placementEditing));
    editButton.textContent = placementEditing ? 'マウス配置を終了' : 'マウスで配置調整';
    placementOverlay.hidden = !placementEditing;
    const value = placementValue();
    placementOverlay.textContent = `${effectMode ? window.VCTStage.registry.get(placementTarget)?.manifest.name : 'コメント領域'}：ドラッグで移動／ホイールで倍率`;
    placementEditor?.setValue(value);
    placementEditor?.setEnabled(placementEditing);
    if (!placementEditing) { endDrag(); return; }
    const rect = document.getElementById('stage').getBoundingClientRect();
    const scale = rect.width / 1920;
    Object.assign(placementOverlay.style, {
      left: (rect.left + value.x * scale) + 'px', top: (rect.top + value.y * scale) + 'px',
      width: (value.width * value.scale * scale) + 'px',
      height: (value.height * value.scale * scale) + 'px'
    });
  };
  // 既存の数値入力を経由し、丸め・下書き・保存・取消を一本化する。
  const setPlacementValue = (key, value) => {
    const input = controls.querySelector('[data-range-key="' + key + '"]');
    input.value = value;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const tabs = { stage: 'ステージ', placement: 'コメント配置', display: 'コメント表示', decoration: 'コメント装飾', effects: '画面演出', effectPlacement: '演出配置' };
  const updateVisibility = () => {
    syncPlacementEditor();
    const fullscreen = draft.DISPLAY_MODE === 'underbar' || (draft.DISPLAY_MODE === 'popup' && draft.POPUP_PLACEMENT !== 'anchor');
    controls.querySelectorAll('[data-config-field]').forEach(field => {
      if (!['COMMENT_X','COMMENT_Y','COMMENT_WIDTH','COMMENT_HEIGHT','COMMENT_SCALE'].includes(field.dataset.configField)) return;
      field.classList.toggle('is-disabled', fullscreen);
      field.querySelectorAll('input').forEach(input => { input.disabled = fullscreen; });
    });
    placementPresets?.querySelectorAll('button').forEach(button => { button.disabled = activeTab === 'placement' && fullscreen; });
    controls.querySelectorAll('[data-section]').forEach(group => {
      const section = schema[group.dataset.section];
      if (!section) return;
      group.hidden = section.tab !== activeTab || (!!section.effect && section.effect !== draft.COMMENT_EFFECT) || (!!section.display && section.display !== draft.DISPLAY_MODE) || (!!section.plugin && !section.layoutPlugin && section.plugin !== draft.STAGE_EFFECT_ID) || (!!section.layoutPlugin && section.layoutPlugin !== placementTarget);
      group.querySelectorAll('[data-config-field]').forEach(field => {
        const key = field.dataset.configField;
        const ticker = ['UNDERBAR_SPEED','UNDERBAR_QUEUE','UNDERBAR_LANES','UNDERBAR_LANE_MODE','UNDERBAR_LANE_GAP'];
        const stack = ['UNDERBAR_SLIDE_MS','UNDERBAR_EXIT_CARDS'];
        field.hidden = (['SHOW_STAGE_BACKGROUND','BG_COLOR','BACKGROUND_IMAGE'].includes(key) && draft.CHRISTMAS_BACKGROUND !== 'legacy') || (key === 'BACKGROUND_IMAGE' && draft.CHRISTMAS_ASSET_MODE === 'plain') || (key === 'STAGE_EFFECT_COUNT' && window.VCTStage.registry.get(draft.STAGE_EFFECT_ID)?.manifest.usesCommonCount === false) || (ticker.includes(key) && draft.UNDERBAR_MODE === 'stack') || (stack.includes(key) && draft.UNDERBAR_MODE !== 'stack') || (['POPUP_X','POPUP_Y','POPUP_SPREAD_X','POPUP_SPREAD_Y'].includes(key) && draft.POPUP_PLACEMENT !== 'anchor');
      });
    });
    const note = controls.querySelector('[data-section="comments"] .vct-placement-note');
    if (note) note.textContent = draft.DISPLAY_MODE === 'underbar' || (draft.DISPLAY_MODE === 'popup' && draft.POPUP_PLACEMENT !== 'anchor')
      ? '現在はステージ全面を使用しています。下の指定領域の数値は保持され、縦積み・ポップアップ基準位置に戻すと適用されます。'
      : '縦積み・ポップアップ基準位置で使う領域です。全面表示へ切り替えても数値は保持されます。';
    const targets = controls.querySelector('[data-placement-targets]'); if (targets) targets.hidden = activeTab !== 'effectPlacement';
    const backgroundNote = controls.querySelector('[data-background-note]');
    if (backgroundNote) backgroundNote.textContent = draft.CHRISTMAS_ASSET_MODE === 'plain'
      ? '生成素材なしでは、背景プリセットと画像は表示しません。透明、または既存設定の背景色を使えます。'
      : '背景は静止画です。透明ではOBSの背景をそのまま使い、既存の背景設定では色や画像を指定できます。';
    const treeTools = controls.querySelector('[data-tree-tools]');
    if (treeTools) treeTools.hidden = activeTab !== 'effectPlacement' || placementTarget !== 'christmas_tree';
    const manager = controls.querySelector('.vct-effect-manager'); if (manager) manager.hidden = activeTab !== 'effects';
    tabBar?.querySelectorAll('[role="tab"]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.tab === activeTab)));
    const toolsParent = controls.querySelector(activeTab === 'effectPlacement' ? '[data-placement-targets]' : '[data-section="comments"]');
    if (toolsParent && placementPresets && placementPresets.parentElement !== toolsParent) toolsParent.append(placementPresets);
    placementPresets?.toggleAttribute('hidden', !['placement','effectPlacement'].includes(activeTab));
    placementPresets?.querySelectorAll('button').forEach(button => { if (button !== editButton) button.hidden = activeTab === 'effectPlacement'; });
  };

  try {
    panelSide = window.localStorage.getItem(panelSideKey) === 'left' ? 'left' : 'right';
  } catch (_) {}

  const setStatus = (message, isError = false) => {
    statusText.textContent = message || '';
    statusText.classList.toggle('is-error', isError);
  };

  const fieldKeys = () => Object.values(schema).flatMap(section => Object.keys(section.fields));

  const normalizedConfig = (source) => {
    const result = {};
    for (const key of fieldKeys()) {
      if (Object.prototype.hasOwnProperty.call(source || {}, key)) result[key] = source[key];
    }
    return result;
  };

  const updateSource = () => {
    const labels = {
      localStorage: 'ローカル設定を適用中',
      'config.js': 'config.js を適用中',
      'config_default.js': '初期設定を適用中'
    };
    sourceText.textContent = `編集中：${runtime.profileId} ／ ${labels[runtime.source] || runtime.source}${runtime.profileWarning ? " ／ " + runtime.profileWarning : ""}`;
  };

  const normalizeHexColor = (value) => {
    const text = String(value || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(text)) return text;
    if (/^[0-9a-f]{6}$/i.test(text)) return `#${text}`;
    return text;
  };

  const makeInput = (key, field) => {
    const wrap = document.createElement('label');
    wrap.className = 'vct-settings-field';
    wrap.dataset.configField = key;
    const title = document.createElement('span');
    title.textContent = field.label;
    wrap.appendChild(title);

    const row = document.createElement('span');
    row.className = 'vct-settings-input-row';
    const input = document.createElement('input');
    input.dataset.configKey = key;

    if (field.type === 'checkbox') {
      input.type = 'checkbox';
      input.checked = !!draft[key];
    } else if (field.type === 'color') {
      const value = draft[key] ?? '';
      const picker = document.createElement('input');
      const text = document.createElement('input');
      const colorValue = normalizeHexColor(value);
      picker.type = 'color';
      picker.value = /^#[0-9a-f]{6}$/i.test(colorValue) ? colorValue : '#ffffff';
      picker.className = 'vct-settings-color-picker';
      text.type = 'text';
      text.value = value;
      text.dataset.configKey = key;
      text.className = 'vct-settings-color-text';
      if (colorPicker) {
        colorPicker.attach(text, { label: field.label });
      }
      picker.addEventListener('input', () => {
        text.value = picker.value;
        text.dispatchEvent(new Event('input', { bubbles: true }));
      });
      text.addEventListener('input', () => {
        const normalized = normalizeHexColor(text.value);
        if (/^#[0-9a-f]{6}$/i.test(normalized)) {
          picker.value = normalized;
        }
      });
      text.addEventListener('blur', () => {
        text.value = normalizeHexColor(text.value);
      });
      row.append(picker, text);
      wrap.appendChild(row);
      return wrap;
    } else if (field.type === 'range' || field.type === 'range-number') {
      input.type = 'range';
      input.min = field.min;
      input.max = field.max;
      input.step = field.step;
      input.value = draft[key];
      const number = document.createElement('input');
      number.type = 'number';
      number.className = 'vct-settings-range-number';
      number.dataset.rangeKey = key;
      number.setAttribute('aria-label', field.label + '（数値入力）');
      input.setAttribute('aria-label', field.label + '（スライダー）');
      number.min = input.min; number.max = input.max; number.step = field.numberStep ?? input.step;
      if (field.numberStep !== undefined) {
        // スライダーの目盛と保存値を分離し、1pxで合わせた値を丸め戻さない。
        let committed = Number(draft[key]);
        const normalizer = document.createElement('input');
        normalizer.type = 'range'; normalizer.min = field.min; normalizer.max = field.max; normalizer.step = field.numberStep;
        const sync = value => {
          normalizer.value = value;
          committed = Number(normalizer.value);
          input.value = committed; input.dataset.preciseValue = committed; number.value = committed;
        };
        sync(committed);
        const commit = () => {
          sync(number.value.trim() !== '' && Number.isFinite(number.valueAsNumber) ? number.value : committed);
          number.dispatchEvent(new Event('change', { bubbles: true }));
        };
        number.addEventListener('input', event => event.stopPropagation());
        number.addEventListener('change', () => { sync(number.value.trim() !== '' && Number.isFinite(number.valueAsNumber) ? number.value : committed); });
        number.addEventListener('blur', commit);
        number.addEventListener('keydown', event => {
          if (event.key === 'Enter') { event.preventDefault(); commit(); }
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault();
            normalizer.value = number.value.trim() !== '' && Number.isFinite(number.valueAsNumber) ? number.value : committed;
            if (event.key === 'ArrowUp') normalizer.stepUp(); else normalizer.stepDown();
            number.value = normalizer.value; commit();
          }
        });
        input.addEventListener('input', () => sync(input.value));
        row.append(input, number); wrap.appendChild(row); return wrap;
      }
      number.value = input.value;
      const commitNumber = () => {
        // range自身の範囲・刻みへの補正を利用し、小数の誤差も揃える。
        if (number.value.trim() !== '' && Number.isFinite(number.valueAsNumber)) input.value = number.value;
        number.value = input.value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      // 入力途中の空欄や小数は設定へ流さず、確定時に反映する。
      number.addEventListener('input', event => event.stopPropagation());
      number.addEventListener('change', commitNumber);
      number.addEventListener('blur', commitNumber);
      number.addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); commitNumber(); }
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          if (number.value.trim() !== '' && Number.isFinite(number.valueAsNumber)) input.value = number.value;
          if (event.key === 'ArrowUp') input.stepUp(); else input.stepDown();
          number.value = input.value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      input.addEventListener('input', () => { number.value = input.value; });
      row.append(input, number);
      wrap.appendChild(row);
      return wrap;
    } else if (field.type === 'select') {
      const select = document.createElement('select');
      select.dataset.configKey = key;
      for (const optionValue of field.options) {
        const option = document.createElement('option');
        option.value = optionValue;
        option.textContent = field.labels?.[optionValue] || optionValue;
        option.selected = draft[key] === optionValue;
        select.appendChild(option);
      }
      row.appendChild(select);
      wrap.appendChild(row);
      return wrap;
    } else {
      input.type = field.type === 'color' && /^#[0-9a-f]{6}$/i.test(draft[key] || '') ? 'color' : field.type;
      input.value = draft[key] ?? '';
    }

    row.appendChild(input);
    wrap.appendChild(row);
    return wrap;
  };

  const renderEffectManager = () => {
    const group = document.createElement('section');
    group.className = 'vct-settings-section vct-effect-manager';
    const title = document.createElement('h3'); title.textContent = '演出の追加・登録解除';
    const help = document.createElement('p'); help.textContent = 'effects内にフォルダを置き、IDを入力します。一覧の変更は即時保存されます。';
    const input = document.createElement('input'); input.type = 'text'; input.placeholder = 'Effect ID（フォルダ名）'; input.setAttribute('aria-label', 'Effect ID');
    async function change(id, enabled) {
      draft = collect();
      group.querySelectorAll('button').forEach(button => { button.disabled = true; });
      try {
        await window.VCTStage.catalog.change(id, enabled);
        render(); emitPreview(draft); setStatus('演出一覧を保存しました（演出フォルダは変更しません）');
      } catch (error) { setStatus(error.message, true); }
      finally { group.querySelectorAll('button').forEach(button => { button.disabled = false; }); }
    }
    const add = createButton('演出IDを追加', 'is-secondary', () => change(input.value.trim(), true));
    group.append(title, help, input, add);
    for (const entry of window.VCTStage.catalog.entries()) {
      const row = document.createElement('p');
      const name = document.createElement('span'); name.textContent = `${entry.name} (${entry.id}) `;
      row.append(name);
      if (entry.id !== 'sample_effect') row.append(createButton(entry.standard ? (entry.enabled ? '無効化' : '有効化') : '登録解除', 'is-secondary', () => change(entry.id, entry.standard && !entry.enabled)));
      group.append(row);
    }
    for (const [id, message] of window.VCTStage.catalog.errors) {
      const text = document.createElement('p'); text.textContent = `${id}: ${message}`; group.append(text);
    }
    controls.append(group);
  };

  const render = () => {
    window.VCT_REFRESH_EFFECT_SCHEMA();
    draft = { ...runtime.effective, ...draft };
    if (!window.VCTStage.registry.get(draft.STAGE_EFFECT_ID)) draft.STAGE_EFFECT_ID = 'sample_effect';
    controls.replaceChildren();
    renderEffectManager();
    if (!window.VCTStage.registry.get(placementTarget)) placementTarget = defaultPlacementTarget();
    const targetGroup = document.createElement('section'); targetGroup.dataset.placementTargets = '';
    const targetLabel = document.createElement('label'); targetLabel.className = 'vct-settings-field';
    const targetTitle = document.createElement('span'); targetTitle.textContent = '配置する演出'; targetLabel.append(targetTitle);
    const targetSelect = document.createElement('select'); targetSelect.setAttribute('aria-label', '配置する演出');
    for (const [id, Effect] of window.VCTStage.registry.effects) {
      const option = document.createElement('option'); option.value = id;
      option.textContent = `${Effect.manifest.name}${Effect.manifest.lifecycle === 'persistent' ? '（常設）' : ''}`;
      option.selected = id === placementTarget; targetSelect.append(option);
    }
    targetSelect.addEventListener('change', () => {
      endDrag(); placementEditing = false; placementTarget = targetSelect.value; updateVisibility();
      try { window.localStorage.setItem(placementTargetKey, placementTarget); }
      catch (_) { setStatus('配置対象は切り替えましたが、次回起動用の選択を保存できませんでした。', true); }
    });
    const targetRow = document.createElement('span'); targetRow.className = 'vct-settings-input-row'; targetRow.append(targetSelect);
    targetLabel.append(targetRow); targetGroup.append(targetLabel); controls.append(targetGroup);
    for (const [sectionId, section] of Object.entries(schema)) {
      const group = document.createElement('section');
      group.className = 'vct-settings-section';
      group.dataset.section = sectionId;
      const heading = document.createElement('h3');
      heading.textContent = section.title;
      group.appendChild(heading);
      if (sectionId === 'stage') {
        const note = document.createElement('p'); note.dataset.backgroundNote = ''; note.className = 'vct-placement-note'; group.append(note);
      }
      if (sectionId === 'comments') {
        const note = document.createElement('p'); note.className = 'vct-placement-note'; group.append(note);
        if (placementPresets) group.append(placementPresets);
      }
      for (const [key, field] of Object.entries(section.fields)) {
        group.appendChild(makeInput(key, field));
      }
      controls.appendChild(group);
    }
    if (window.VCTStage.registry.get('christmas_tree') && window.VCT_STAGE_PREVIEW?.treeTest) {
      const tools = document.createElement('section'); tools.dataset.treeTools = ''; tools.className = 'vct-settings-section';
      const heading = document.createElement('h3'); heading.textContent = 'ツリーの成長確認';
      const help = document.createElement('p'); help.textContent = '通常コメントは1P。支援は基準×1・2・3・5を加算し、本文付きならさらに1Pです。ギフト飾りは別に残ります。上限を下げて保存すると、古い飾りから整理します。';
      const status = document.createElement('p'); status.dataset.treeStatus = ''; status.textContent = window.VCT_STAGE_PREVIEW.treeStatus();
      tools.append(heading, help, status,
        createButton('成長を試す（保存しない）', 'is-secondary', () => { window.VCT_STAGE_PREVIEW.treeTest(); }),
        createButton('ギフト飾りを試す（保存しない）', 'is-secondary', () => { window.VCT_STAGE_PREVIEW.treeGiftTest(); }),
        createButton('実際の成長に戻す', 'is-secondary', () => { window.VCT_STAGE_PREVIEW.treeEndTest(); }),
        createButton('ツリーの成長をリセット', 'is-secondary', () => requestConfirmation({
          title: 'ツリーの成長リセット',
          message: '保存済みのポイントとギフト飾りを0に戻します。表示・配置などの設定は残ります。この操作は取り消せません。',
          confirmLabel: 'ツリーをリセットする', cancelLabel: 'リセットを取消',
          execute: () => { window.VCT_STAGE_PREVIEW.treeReset(); setStatus('保存済みのツリーの成長をリセットしました。'); }
        })));
      controls.append(tools);
    }
    updateVisibility();
    colorPicker?.refresh();
  };

  const collect = () => {
    const next = { ...draft };
    controls.querySelectorAll('[data-config-key]').forEach(input => {
      const key = input.dataset.configKey;
      if (input.type === 'checkbox') next[key] = input.checked;
      else if (input.type === 'number' || input.type === 'range') next[key] = Number(input.dataset.preciseValue ?? input.value);
      else if (input.classList.contains('vct-settings-color-text')) next[key] = normalizeHexColor(input.value);
      else next[key] = input.value;
    });
    return next;
  };

  const emitPreview = (nextConfig) => {
    if(root?.hidden) return;
    window.dispatchEvent(new CustomEvent('vct-settings-preview', {
      detail: { ...(nextConfig || collect()) }
    }));
    syncPlacementEditor();
  };

  const loadDraft = (source, message) => {
    draft = { ...runtime.defaults, ...normalizedConfig(source) };
    render();
    emitPreview(draft);
    setStatus(message);
  };

  const parseConfigFile = (text) => {
    const match = String(text).trim().replace(/^\/\/[^\n]*\n/gm, '').trim().match(/^window\.CONFIG\s*=\s*([\s\S]*?);?\s*$/);
    if (!match) throw new Error('window.CONFIG = JSON形式の設定を指定してください');
    const result = JSON.parse(match[1]);
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('window.CONFIG が見つかりません。');
    return result;
  };

  const createButton = (label, className, handler) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.addEventListener('click', handler);
    return button;
  };


  // OBS内で使える確認UI。背後のフッターや設定項目への誤操作を防ぐ。
  let cancelConfirmation = null;
  const requestConfirmation = ({ title, message, confirmLabel, cancelLabel, execute }) => {
    if (cancelConfirmation) return;
    const previousFocus = document.activeElement;
    const background = [...root.children].map(element => [element, element.inert]);
    background.forEach(([element]) => { element.inert = true; });
    const overlay = document.createElement('div'); overlay.className = 'vct-settings-confirm-overlay';
    const dialog = document.createElement('section'); dialog.className = 'vct-settings-confirm-dialog';
    dialog.setAttribute('role', 'alertdialog'); dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'vct-confirm-title'); dialog.setAttribute('aria-describedby', 'vct-confirm-message');
    const heading = document.createElement('h3'); heading.id = 'vct-confirm-title'; heading.textContent = title;
    const description = document.createElement('p'); description.id = 'vct-confirm-message'; description.textContent = message;
    const error = document.createElement('p'); error.className = 'vct-settings-confirm-error'; error.setAttribute('role', 'status');
    const finish = () => {
      overlay.remove(); background.forEach(([element, inert]) => { element.inert = inert; });
      cancelConfirmation = null;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
    cancelConfirmation = finish;
    const cancel = createButton(cancelLabel, 'is-secondary', finish);
    const confirm = createButton(confirmLabel, 'is-danger', () => {
      if (confirm.disabled) return;
      confirm.disabled = true;
      try { execute(); finish(); }
      catch (_) { error.textContent = '処理を完了できませんでした。保存状態を確認してから再度お試しください。'; confirm.disabled = false; }
    });
    const actions = document.createElement('div'); actions.className = 'vct-settings-confirm-actions'; actions.append(cancel, confirm);
    dialog.append(heading, description, error, actions); overlay.append(dialog); root.append(overlay);
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(); }
      else if (event.key === 'Tab') {
        event.preventDefault(); (document.activeElement === cancel ? confirm : cancel).focus();
      }
    });
    cancel.focus({ preventScroll: true });
  };

  const updatePanelUi = () => {
    if (!root) return;
    root.classList.toggle('is-left', panelSide === 'left');
    root.classList.toggle('is-collapsed', panelCollapsed);
    const sideButton = root.querySelector('.vct-settings-side-toggle');
    const collapseButton = root.querySelector('.vct-settings-collapse-toggle');
    if (sideButton) {
      sideButton.title = panelSide === 'right' ? '設定パネルを左へ移動' : '設定パネルを右へ移動';
      sideButton.setAttribute('aria-label', sideButton.title);
    }
    if (collapseButton) {
      collapseButton.textContent = panelCollapsed ? '▣' : '—';
      collapseButton.title = panelCollapsed ? '設定パネルを展開' : '設定パネルを折りたたんで確認';
      collapseButton.setAttribute('aria-label', collapseButton.title);
    }
  };

  const togglePanelSide = () => {
    panelSide = panelSide === 'right' ? 'left' : 'right';
    try { window.localStorage.setItem(panelSideKey, panelSide); } catch (_) {}
    updatePanelUi();
  };

  const togglePanelCollapsed = () => {
    panelCollapsed = !panelCollapsed;
    updatePanelUi();
  };

  const applyPlacementPreset = (placement, label) => {
    const next = collect();
    const width = Math.max(Number(next.COMMENT_WIDTH) || 760, 240);
    const height = Math.max(Number(next.COMMENT_HEIGHT) || 880, 200);
    const scale = Math.max(Number(next.COMMENT_SCALE) || 1, 0.1);
    const marginX = 70;
    const marginY = 80;
    const right = Math.max(0, Math.round(1920 - width * scale - marginX));
    const bottom = Math.max(0, Math.round(1080 - height * scale - marginY));
    const centerX = Math.max(0, Math.round((1920 - width * scale) / 2));
    const centerY = Math.max(0, Math.round((1080 - height * scale) / 2));
    const positions = {
      'left-top': [marginX, marginY],
      'left-bottom': [marginX, bottom],
      'right-top': [right, marginY],
      'right-bottom': [right, bottom],
      center: [centerX, centerY]
    };
    const [x, y] = positions[placement] || positions['left-bottom'];
    loadDraft({ ...next, COMMENT_X: x, COMMENT_Y: y }, `${label}へ配置しました。保存するまで確定されません。`);
  };

  const build = () => {
    root = document.createElement('div');
    root.id = 'vct-settings-root';
    root.hidden = true;

    const backdrop = document.createElement('button');
    backdrop.type = 'button';
    backdrop.className = 'vct-settings-backdrop';
    backdrop.setAttribute('aria-label', '設定を閉じる');
    backdrop.addEventListener('click', close);

    const panel = document.createElement('aside');
    panel.className = 'vct-settings-panel';
    panel.setAttribute('aria-label', '表示設定');

    const header = document.createElement('header');
    const headingWrap = document.createElement('div');
    headingWrap.className = 'vct-settings-heading';
    const heading = document.createElement('h2');
    heading.textContent = '表示設定';
    sourceText = document.createElement('p');
    sourceText.className = 'vct-settings-source';
    const versionText = document.createElement('p');
    versionText.className = 'vct-settings-version';
    versionText.textContent = 'VCT Christmas Stage FX V3 · 0.2.0（開発版）';
    headingWrap.append(heading, versionText, sourceText);
    const closeButton = createButton('\u00d7', 'vct-settings-close', close);
    closeButton.title = '閉じる';
    const headerActions = document.createElement('div');
    headerActions.className = 'vct-settings-header-actions';
    const sideButton = createButton('⇆', 'vct-settings-side-toggle', togglePanelSide);
    const collapseButton = createButton('—', 'vct-settings-collapse-toggle', togglePanelCollapsed);
    headerActions.append(sideButton, collapseButton, closeButton);
    header.append(headingWrap, headerActions);

    controls = document.createElement('div');
    controls.className = 'vct-settings-controls';
    controls.addEventListener('input', () => {
      draft = collect();
      emitPreview(draft);
      updateVisibility();
      setStatus('プレビュー中です。保存するまで確定されません。');
    });
    controls.addEventListener('change', () => {
      draft = collect();
      emitPreview(draft);
      updateVisibility();
    });

    const tools = document.createElement('div');
    tools.append(createButton('変更を保存','is-primary',()=>{
      try { runtime.commitLocal(collect()); refreshSaved(); setStatus('変更をローカルへ保存・適用しました。再読み込みはしていません。'); }
      catch(error){setStatus('ローカル設定を保存できませんでした。',true);}
    }));
    tools.className = 'vct-settings-tools';
    const loadTools = document.createElement('details');
    loadTools.className = 'vct-settings-load-tools';
    const loadSummary = document.createElement('summary'); loadSummary.textContent = '設定の読込・初期化';
    loadTools.append(loadSummary);
    tools.append(loadTools);
    loadTools.append(
      createButton('現在の設定', 'is-secondary', () => loadDraft(runtime.effective, '現在の適用値を読み込みました。')),
      createButton('config.js', 'is-secondary', () => loadDraft(runtime.baseline, 'config.js の値を読み込みました。')),
      createButton('初期設定', 'is-secondary', () => loadDraft(runtime.defaults, '初期設定を読み込みました。')),
      createButton('背景・枠を透明', 'is-secondary', () => loadDraft({
        ...collect(), SHOW_STAGE_BACKGROUND: false, SHOW_COMMENT_FRAME: false, CHRISTMAS_BACKGROUND: 'transparent'
      }, 'ステージ背景と領域の外枠を非表示にしています。'))
    );

    const placementTools = document.createElement('div');
    placementTools.className = 'vct-settings-placement-tools vct-settings-placement-presets';
    const placementLabel = document.createElement('span');
    placementLabel.textContent = '配置';
    placementTools.append(
      placementLabel,
      createButton('左上', 'is-secondary', () => applyPlacementPreset('left-top', '左上')),
      createButton('左下', 'is-secondary', () => applyPlacementPreset('left-bottom', '左下')),
      createButton('中央', 'is-secondary', () => applyPlacementPreset('center', '中央')),
      createButton('右上', 'is-secondary', () => applyPlacementPreset('right-top', '右上')),
      createButton('右下', 'is-secondary', () => applyPlacementPreset('right-bottom', '右下'))
    );
    // 配置ショートカットは初回renderから配置タブに挿入する。
    editButton = createButton('マウスで配置調整', 'is-secondary', () => {
      draft = collect(); placementEditing = !placementEditing; syncPlacementEditor();
      setStatus('枠内をドラッグで移動、ホイールで倍率調整。数値で微調整し、保存で確定します。');
    });
    placementTools.append(editButton);
    placementPresets = placementTools;

    const previewTools = document.createElement('div');
    previewTools.className = 'vct-settings-placement-tools';
    const previewApi = window.VCT_STAGE_PREVIEW;
    if (previewApi) {
      previewTools.append(
        createButton('コメントを試す', 'is-secondary', () => previewApi.comment()),
        createButton('演出を試す', 'is-secondary', () => {
          const result = previewApi.effect(activeTab === 'effectPlacement' ? placementTarget : undefined);
          const labels = { started: '演出を開始しました', queued: '演出を待機に追加しました' };
          const reasons = {
            'plugin-off': 'この演出は個別設定でOFFになっています。',
            'wrong-lifecycle': '常設演出は個別のONで表示します。',
            'effects-paused': '画面演出を全停止中です。「画面演出を再開」を使ってください。',
            'effects-off': 'イベント演出がOFFのため再生しませんでした。',
            'reduced-motion': 'テンプレートの「動きを抑える」がONのため再生しませんでした。',
            'page-hidden': 'ページが非表示のため再生しませんでした。',
            busy: '再生中の演出があるため受け付けませんでした。',
            capacity: '同時実行数または待機数の上限に達しています。',
            'unknown-effect': '選択した演出を読み込めていません。',
            'invalid-params': '演出の設定値が不正です。',
            'execution-error': '演出の開始処理でエラーが発生しました。',
            disabled: '演出の実行基盤が停止しています。'
          };
          setStatus(result.status === 'rejected' ? (reasons[result.reason] || '演出を開始できませんでした。') : labels[result.status], result.status === 'rejected');
        }),
        createButton('直前の演出を停止', 'is-secondary', () => previewApi.stopLast()),
        createButton('画面演出を全停止', 'is-secondary', () => { previewApi.stopAll(); setStatus('画面演出を停止しました。ツリーのポイント加算は続きます。'); }),
        createButton('画面演出を再開', 'is-secondary', () => { previewApi.resumeEffects(); setStatus('全停止を解除しました。個別のON/OFFと動き抑制に従います。'); }),
        createButton('状態を確認', 'is-secondary', () => setStatus(previewApi.status()))
      );
      tools.appendChild(previewTools);
    }

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.js,text/javascript';
    fileInput.hidden = true;
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        loadDraft(parseConfigFile(await file.text()), `${file.name} を読み込み、プレビューしています。保存するまで確定されません。`);
      } catch (error) {
        setStatus(`読み込みに失敗しました: ${error.message}`, true);
      } finally {
        fileInput.value = '';
      }
    });
    loadTools.append(createButton('ファイルから読込', 'is-secondary', () => fileInput.click()), fileInput);

    colorPickerMount = document.createElement('div');
    colorPickerMount.className = 'vct-settings-inline-color-picker';
    if (window.VCTInlineColorPicker?.create) {
      colorPicker = window.VCTInlineColorPicker.create({ mount: colorPickerMount });
    }

    statusText = document.createElement('p');
    statusText.className = 'vct-settings-status';

    const footer = document.createElement('footer');
    footer.append(
      createButton('ローカル設定を削除', 'is-danger', () => requestConfirmation({
        title: 'ローカル設定の削除',
        message: 'このプロファイルの保存済み設定を削除し、config.jsの設定へ戻します。未保存の変更も失われます。 ツリーのポイントとギフト飾りは削除しません。',
        confirmLabel: 'ローカル設定を削除する', cancelLabel: '削除を取消',
        execute: () => { runtime.clearLocal(); runtime.broadcastReload?.('settings-cleared'); window.location.reload(); }
      })),
      createButton('保存して再読み込み', 'is-primary', () => {
        try {
          runtime.writeLocal(collect());
          runtime.broadcastReload?.('settings-saved');
          window.location.reload();
        } catch (error) {
          setStatus('ローカル設定を保存できませんでした。', true);
        }
      })
    );

    tabBar = document.createElement('nav');
    tabBar.className = 'vct-settings-tabs'; tabBar.setAttribute('role', 'tablist'); tabBar.setAttribute('aria-label', '設定分類');
    controls.id = 'vct-settings-tab-content'; controls.setAttribute('role', 'tabpanel');
    for (const [id, label] of Object.entries(tabs)) {
      const button = createButton(label, 'is-secondary', () => { draft = collect(); activeTab = id; updateVisibility(); controls.scrollTop = 0; colorPicker?.close?.(); });
      button.dataset.tab = id; button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', controls.id); tabBar.append(button);
    }
    panel.append(header, tabBar, tools);
    window.VCT_TEMPLATE_LINK?.attach(tools);
    panel.append(colorPickerMount, controls, statusText, footer);
    placementOverlay = document.createElement('div');
    placementOverlay.className = 'vct-placement-editor';
    placementOverlay.hidden = true;
    placementOverlay.textContent = 'コメント領域：ドラッグで移動／ホイールで倍率';
    window.addEventListener('resize', () => { endDrag(); syncPlacementEditor(); });
    window.addEventListener('blur', endDrag);
    window.addEventListener('pagehide', () => { placementEditing = false; syncPlacementEditor(); placementEditor?.destroy(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { placementEditing = false; syncPlacementEditor(); } });
    root.append(backdrop, placementOverlay, panel);
    document.body.appendChild(root);
    window.addEventListener('vct-tree-status', () => {
      const status = controls.querySelector('[data-tree-status]'); if (status) status.textContent = window.VCT_STAGE_PREVIEW.treeStatus();
    });
    updateSource();
    render();
    updatePanelUi();
  };

  function open() {
    cancelConfirmation?.();
    if (!root) build();
    draft = { ...runtime.effective };
    panelCollapsed = false;
    render();
    setStatus('設定変更は画面へ一時反映されます。保存するまで確定されません。');
    root.hidden = false;
    updatePanelUi();
    document.documentElement.classList.add('vct-settings-open');
  }

  function close() {
    cancelConfirmation?.();
    if (!root) return;
    root.hidden = true;
    window.dispatchEvent(new CustomEvent('vct-settings-reset-preview'));
    draft = { ...runtime.effective };
    root.hidden = true;
    syncPlacementEditor();
    document.documentElement.classList.remove('vct-settings-open');
    document.getElementById('vct-settings-launcher')?.blur();
  }

  function isDirty() { return !!root && !root.hidden && JSON.stringify(normalizedConfig(collect())) !== JSON.stringify(normalizedConfig(runtime.effective)); }
  function refreshSaved() { if(root){draft={...runtime.effective};render();updateSource();} }
  window.VCT_SETTINGS_PANEL = Object.freeze({ open, close, isDirty, refreshSaved });
})();
