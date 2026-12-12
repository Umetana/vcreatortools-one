(() => {
  'use strict';
  const limit = 5;

  function setup({ storageKey, getSettings, applySettings }) {
    const picker = document.querySelector('#my-settings');
    const find = selector => picker.querySelector(selector);
    const list = find('#my-settings-list');
    const message = find('#my-settings-status');
    const confirmation = find('#my-settings-confirm');
    const actionText = find('#my-settings-action');
    const nameField = find('#my-settings-name-field');
    const nameInput = find('#my-settings-name');
    const submit = find('#my-settings-submit');
    const cancel = find('#my-settings-cancel');
    const slotKey = index => `${storageKey}.my-settings.${index}`;
    let pending;

    function report(text) {
      message.textContent = text;
      message.hidden = !text;
    }
    function endConfirmation() {
      const previous = pending;
      pending = undefined;
      confirmation.hidden = true;
      return previous;
    }
    function ask(slot, action, trigger) {
      const deleting = action === 'delete';
      pending = { ...slot, action, trigger };
      actionText.textContent = action === 'new' ? `空き枠 ${slot.index + 1} に、編集中の設定を保存します。`
        : `「${slot.entry.name}」を${deleting ? '削除' : '編集中の設定で上書き'}します。`;
      nameInput.value = slot.entry?.name ?? '';
      nameField.hidden = deleting;
      nameInput.required = !deleting;
      submit.textContent = deleting ? '削除する' : action === 'new' ? '保存する' : '上書きする';
      confirmation.hidden = false;
      report('');
      (deleting ? cancel : nameInput).focus();
    }
    function actionButton(label, onClick) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => onClick(button));
      return button;
    }
    function render() {
      const rows = [];
      for (let index = 0; index < limit; index++) {
        const raw = localStorage.getItem(slotKey(index));
        const entry = raw === null ? null : JSON.parse(raw);
        if (raw !== null && (typeof entry?.name !== 'string' || !entry.name.trim() || typeof entry.source !== 'string')) {
          throw Error('保存内容の形式が不正です。');
        }
        const slot = { index, raw, entry };
        const row = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = entry?.name ?? `空き枠 ${index + 1}`;
        const actions = document.createElement('div');
        actions.className = 'my-settings-actions';
        if (entry) {
          actions.append(actionButton('呼び出す', () => {
            try {
              if (localStorage.getItem(slotKey(index)) !== raw) {
                render();
                report('別の画面で保存内容が変わりました。一覧から選び直してください。');
                return;
              }
              applySettings(entry.name, entry.source);
              picker.close();
            } catch { report('保存された設定を読み込めませんでした。'); }
          }), actionButton('上書き', button => ask(slot, 'overwrite', button)),
          actionButton('削除', button => ask(slot, 'delete', button)));
        } else actions.append(actionButton('今の設定を保存', button => ask(slot, 'new', button)));
        row.append(title, actions);
        rows.push(row);
      }
      list.replaceChildren(...rows);
    }

    document.querySelector('#open-my-settings').onclick = () => {
      endConfirmation();
      report('');
      try { render(); }
      catch {
        list.replaceChildren();
        report('マイ設定を読み込めませんでした。');
      }
      picker.showModal();
    };
    cancel.onclick = () => endConfirmation()?.trigger.focus();
    confirmation.onsubmit = event => {
      event.preventDefault();
      if (!pending) return;
      const { index, raw, action, entry } = pending;
      const key = slotKey(index);
      const name = nameInput.value.trim();
      if (action !== 'delete' && !name) {
        report('設定名を入力してください。');
        nameInput.focus();
        return;
      }
      try {
        if (localStorage.getItem(key) !== raw) {
          endConfirmation();
          render();
          report('別の画面で保存内容が変わりました。一覧から選び直してください。');
          return;
        }
        if (action === 'delete') localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify({ name, source: JSON.stringify(getSettings()) }));
      } catch {
        report('マイ設定を更新できませんでした。');
        return;
      }
      endConfirmation();
      try { render(); }
      catch { list.replaceChildren(); }
      report(action === 'delete' ? `「${entry.name}」を削除しました。` : `「${name}」を保存しました。`);
    };
  }

  window.VCT_BUILDER_SETTINGS = Object.freeze({ setup });
})();
