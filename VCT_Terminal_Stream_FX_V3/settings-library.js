// プリセットとJSONの入出力。確定保存は設定パネル側の一回の書き込みで行う。
window.TerminalSettingsLibrary = {
  create({ panel, status, normalize, initialPresets, getSettings, applySettings }) {
    const fields = panel.elements;
    const selection = fields.namedItem('presetSelection');
    const nameInput = fields.namedItem('presetName');
    const jsonInput = document.querySelector('#settings-json');
    const deleteButton = document.querySelector('#preset-delete');
    const defaults = normalize();
    let pendingDelete = '';

    function validateSettings(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('設定はJSONオブジェクトで指定してください。');
      const keys = Object.keys(defaults).filter(key => Object.hasOwn(value, key));
      if (!keys.length) throw new Error('このテンプレートの設定項目がありません。');
      const result = normalize(value);
      for (const key of keys) {
        if (typeof value[key] !== typeof defaults[key]) throw new Error(`設定項目「${key}」の形式が不正です。`);
        if (typeof value[key] === 'number' && !Number.isFinite(value[key])) throw new Error(`設定項目「${key}」の値が不正です。`);
        if (typeof value[key] === 'string' && key !== 'customFont' &&
          value[key].toLowerCase() !== String(result[key]).toLowerCase()) {
          throw new Error(`設定項目「${key}」の値を使用できません。`);
        }
      }
      return result;
    }

    function validatePresets(value) {
      if (!Array.isArray(value) || value.length > 100) throw new Error('プリセットは100件までの配列で指定してください。');
      const names = new Set();
      return value.map(item => {
        const name = typeof item?.name === 'string' ? item.name.trim() : '';
        if (!name || name.length > 60 || names.has(name)) throw new Error('プリセット名が空欄・重複、または長すぎます。');
        names.add(name);
        return { name, settings: validateSettings(item.settings) };
      });
    }

    let savedPresets = [];
    try {
      if (initialPresets !== undefined) savedPresets = validatePresets(initialPresets);
    } catch (error) {
      status.textContent = `保存済みプリセットを読み込めませんでした。 ${error.message}`;
    }
    let presets = savedPresets.slice();

    function resetDelete() {
      pendingDelete = '';
      deleteButton.textContent = '選択を削除';
    }

    function refresh() {
      const selected = selection.value;
      selection.replaceChildren(new Option('選択してください', ''),
        ...presets.map(preset => new Option(preset.name, preset.name)));
      selection.value = presets.some(preset => preset.name === selected) ? selected : '';
      selection.disabled = presets.length === 0;
      document.querySelector('#preset-apply').disabled = !selection.value;
      deleteButton.disabled = !selection.value;
    }

    function guard(action) {
      return () => {
        try { action(); }
        catch (error) { status.textContent = error.message || '設定を処理できませんでした。'; }
      };
    }

    selection.addEventListener('change', () => {
      resetDelete();
      if (selection.value) nameInput.value = selection.value;
    });

    document.querySelector('#preset-register').addEventListener('click', guard(() => {
      const name = nameInput.value.trim();
      if (!name || name.length > 60) throw new Error('プリセット名を1〜60文字で入力してください。');
      const existing = presets.findIndex(preset => preset.name === name);
      if (existing < 0 && presets.length >= 100) throw new Error('プリセットは100件まで登録できます。');
      const preset = { name, settings: getSettings() };
      if (existing < 0) presets = [...presets, preset];
      else presets = presets.map((item, index) => index === existing ? preset : item);
      resetDelete();
      refresh();
      selection.value = name;
      selection.dispatchEvent(new Event('change', { bubbles: true }));
      status.textContent = 'プリセットを登録しました。「保存」で確定します。';
    }));

    document.querySelector('#preset-apply').addEventListener('click', guard(() => {
      const preset = presets.find(item => item.name === selection.value);
      if (!preset) throw new Error('プリセットを選択してください。');
      resetDelete();
      applySettings(preset.settings);
      status.textContent = 'プリセットをプレビューしています。「保存」で確定します。';
    }));

    deleteButton.addEventListener('click', guard(() => {
      const name = selection.value;
      if (!name) return;
      if (pendingDelete !== name) {
        pendingDelete = name;
        deleteButton.textContent = '削除を確定';
        status.textContent = `「${name}」を削除するには、もう一度「削除を確定」を押してください。`;
        return;
      }
      presets = presets.filter(item => item.name !== name);
      resetDelete();
      refresh();
      selection.dispatchEvent(new Event('change', { bubbles: true }));
      status.textContent = 'プリセットを削除しました。「保存」で確定します。';
    }));

    function exportJson() {
      return JSON.stringify({
        type: 'vct-terminal-stream-fx',
        schemaVersion: 1,
        templateVersion: window.TERMINAL_STREAM_FX_VERSION,
        settings: getSettings(),
        presets
      }, null, 2);
    }

    document.querySelector('#settings-export').addEventListener('click', () => {
      jsonInput.value = exportJson();
      jsonInput.focus();
      jsonInput.select();
      status.textContent = '現在の設定とプリセットを書き出しました。JSON欄をコピーできます。';
    });

    document.querySelector('#settings-download').addEventListener('click', guard(() => {
      jsonInput.value = exportJson();
      const url = URL.createObjectURL(new Blob([jsonInput.value], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Terminal_Stream_FX_${window.TERMINAL_STREAM_FX_VERSION}_settings.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'ファイル保存を開始しました。保存できない場合はJSON欄をコピーしてください。';
    }));

    document.querySelector('#settings-import').addEventListener('click', guard(() => {
      if (jsonInput.value.length > 512000) throw new Error('JSONは512KB以内で読み込んでください。');
      let data;
      try { data = JSON.parse(jsonInput.value); }
      catch { throw new Error('JSONの構文を確認してください。'); }
      let settings;
      let nextPresets = presets;
      if (data?.type === 'vct-terminal-stream-fx') {
        if (data.schemaVersion !== 1) throw new Error('この設定ファイルの形式には対応していません。');
        settings = validateSettings(data.settings);
        if (Object.hasOwn(data, 'presets')) nextPresets = validatePresets(data.presets);
      } else {
        settings = validateSettings(data);
      }
      // 全項目を検証した後に一括でプレビューへ反映する。
      presets = nextPresets;
      resetDelete();
      applySettings(settings);
      status.textContent = '設定を読み込みました。「保存」で確定、「取消」で元に戻ります。';
    }));

    return {
      refresh,
      snapshot: () => presets,
      commit() { savedPresets = presets.slice(); resetDelete(); },
      cancel() { presets = savedPresets.slice(); resetDelete(); }
    };
  }
};
