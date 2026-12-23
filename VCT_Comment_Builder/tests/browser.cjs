// 一時Chromeプロファイルでfile起動し、OneSDKの購読境界だけを模擬する。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { readFileSync } = require('node:fs');
const template = require('../template.json');
const url = name => pathToFileURL(path.join(__dirname, '..', name)).href;

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const errors = [];
    context.on('page', p => p.on('pageerror', error => errors.push(error.message)));
    await context.route('**/onesdk.js', route => route.fulfill({ contentType: 'text/javascript',
      body: 'window.callbacks = {}; window.OneSDK = { setup(){}, subscribe(s){callbacks[s.action]=s.callback}, ready(){return Promise.resolve()}, connect(){}, unsubscribe(){} };' }));
    await context.route(/^https?:/, route => route.abort());
    const builder = await context.newPage();
    await builder.goto(url('builder.html'));
    const version = await builder.locator('#builder-version').textContent();
    assert.match(version, /^\d+\.\d+\.\d+$/);
    assert.ok(template.name.endsWith(`(${version})`));
    assert.ok(readFileSync(path.join(__dirname, '../README.md'), 'utf8').split(/\r?\n/)[0].endsWith(version));
    assert.ok(readFileSync(path.join(__dirname, '../CHANGELOG.md'), 'utf8').split(/\r?\n/).includes(`## ${version}`));
    const obs = await context.newPage();
    await obs.goto(url('index.html'));
    const panel = obs.locator('aside');
    assert.equal(await panel.isVisible(), false);
    await obs.locator('#launcher').click();
    assert.ok((await panel.boundingBox()).x > 960);
    await obs.getByRole('button', { name: '設定パネルを左へ移動' }).click();
    assert.equal((await panel.boundingBox()).x, 12);
    await obs.getByRole('button', { name: '閉じる', exact: true }).click();
    await obs.locator('#launcher').click();
    assert.equal((await panel.boundingBox()).x, 12);
    await obs.reload();
    await obs.locator('#launcher').click();
    assert.equal((await panel.boundingBox()).x, 12);
    await obs.getByRole('button', { name: '設定パネルを右へ移動' }).click();
    assert.ok((await panel.boundingBox()).x > 960);
    await obs.locator('#sample').click();
    async function size(page, value) {
      await page.locator('#size').fill(value);
      await page.locator('#size').press('Enter');
      await page.locator('#size').blur();
    }
    async function dump(page) {
      await page.locator('#dump').click();
      return page.locator('#json').inputValue();
    }
    async function load(page, source) {
      await page.locator('#json').fill(source);
      await page.locator('#load').click();
    }
    const minimumVersion = builder.locator('#minimum-template-version');
    const oldSettings = JSON.parse(await dump(builder));
    for (const [settings, required] of [
      [{ ...oldSettings, layout: 'popup', popup: { x: 50 } }, '4.0.0'],
      [{ ...oldSettings, layout: 'popup', messageTyping: true }, '4.1.0'],
      [{ ...oldSettings, layout: 'motion', motion: { fall: 'straight', speed: 200 } }, '4.2.0'],
      [{ ...oldSettings, layout: 'popup', popup: { writing: 'vertical', verticalLayout: 'badge-top' } }, '4.3.0'],
      [{ ...oldSettings, layout: 'motion', motion: { fullLineExit: 'fade' } }, '4.3.0'],
      [{ ...oldSettings, cardStyle: { insetTop: 10 } }, '4.3.0'],
      [{ ...oldSettings, cardStyle: { imageRotation: '90' } }, '4.3.0'],
      [{ ...oldSettings, areaStyle: { imageRotation: '270' } }, '4.3.0']
    ]) {
      const source = JSON.stringify(settings);
      await builder.locator('#json').fill(source);
      assert.ok((await minimumVersion.textContent()).endsWith(required));
      await load(obs, source);
      assert.deepEqual(JSON.parse(await dump(obs)), settings);
    }
    await load(builder, JSON.stringify(oldSettings));
    await load(obs, JSON.stringify(oldSettings));
    async function selectObs(page, id, value) {
      const trigger = page.locator(`#${id}-choice`);
      await trigger.click();
      const dialog = page.locator('.vct-cd-overlay');
      await dialog.locator(`input[value="${value}"]`).check();
      await dialog.getByRole('button', { name: '決定', exact: true }).click();
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await page.locator(`#${id}`).inputValue(), value);
    }
    assert.equal(await panel.evaluate(el => Math.round(el.getBoundingClientRect().width)), 520);
    assert.equal(await obs.locator('#layout').isVisible(), false);
    const layoutChoice = obs.getByRole('button', { name: '表示方式 縦積み' });
    await layoutChoice.click();
    const layoutDialog = obs.getByRole('dialog', { name: '表示方式', exact: true });
    await layoutDialog.getByRole('radio', { name: 'ポップアップ', exact: true }).check();
    await obs.keyboard.press('Escape');
    await layoutDialog.waitFor({ state: 'hidden' });
    assert.equal(await obs.locator('#layout').inputValue(), 'vertical-stack');
    assert.ok(await layoutChoice.evaluate(el => document.activeElement === el));
    await size(builder, '31');
    await builder.getByRole('button', { name: '本文を前へ' }).click();
    await builder.getByLabel('アイコン', {exact:true}).uncheck();
    const settings = await dump(builder);
    await load(obs, settings);
    const card = page => page.locator('.card').first().evaluate(el => ({
      html: el.innerHTML, font: getComputedStyle(el).fontSize,
      width: el.offsetWidth, height: el.offsetHeight, messageHeight: el.querySelector('.message').offsetHeight
    }));
    assert.deepEqual(await card(builder), await card(obs));
    assert.equal((await card(obs)).font, '31px');
    assert.deepEqual(await obs.locator('.card > *').evaluateAll(els => els.map(el => el.className)), ['message','name']);
    const family = page => page.locator('#cards .card').first().evaluate(el => getComputedStyle(el).fontFamily);
    const fontChoices = page => page.getByRole('group', { name: 'コメントの書体' });
    const fontSources = page => page.getByRole('group', { name: '書体の指定方法' });
    await fontChoices(builder).getByRole('button', { name: '明朝' }).click();
    assert.match(await family(builder), /Yu Mincho/);
    assert.deepEqual(JSON.parse(await dump(builder)).font, { kind: 'serif' });
    await fontSources(builder).getByRole('button', { name: 'ローカル' }).click();
    const fontName = builder.getByLabel('フォント名（手入力）');
    await fontName.fill('  Courier New  ');
    await fontName.press('Enter');
    const localFontSettings = await dump(builder);
    assert.deepEqual(JSON.parse(localFontSettings).font, { kind: 'local', name: 'Courier New' });
    await load(obs, localFontSettings);
    assert.match(await family(obs), /^"Courier New", "Yu Gothic UI"/);
    assert.equal(await family(obs), await family(builder));
    assert.equal(await obs.getByLabel('フォント名（手入力）').inputValue(), 'Courier New');
    await load(obs, JSON.stringify({ ...JSON.parse(localFontSettings), font: { kind: 'local', name: 'Courier\nNew' } }));
    assert.match(await obs.locator('output').innerText(), /書体設定/);
    assert.match(await family(obs), /^"Courier New"/);
    await fontSources(obs).getByRole('button', { name: '標準候補' }).click();
    await fontChoices(obs).getByRole('button', { name: '標準' }).click();
    assert.equal(JSON.parse(await dump(obs)).font, undefined);
    assert.match(await family(obs), /^"Yu Gothic UI"/);
    const fontEndpoint = 'https://fonts.googleapis.com/css2?**';
    const fontRequests = [];
    let allowFont = false;
    await builder.route(fontEndpoint, route => {
      const params = new URL(route.request().url()).searchParams;
      fontRequests.push([...params]);
      const name = params.get('family').split(':')[0];
      return allowFont ? route.fulfill({ contentType: 'text/css',
        body: `@font-face { font-family: "${name}"; src: local("Arial"); font-weight: 400 700; }` })
        : route.abort();
    });
    allowFont = true;
    await fontSources(builder).getByRole('button', { name: 'Google Fonts（試験）' }).click();
    await builder.getByText('Google Fontsを読み込みました。').waitFor();
    const registerFont = builder.getByRole('button', { name: '書体を登録' });
    const registeredFonts = page => page.locator('#font-google optgroup[label="登録済み"] option');
    const googleNameField = builder.getByLabel('Google Fonts名（手入力）');
    await googleNameField.fill('Hachi Maru Pop');
    await registerFont.click();
    await builder.getByText('書体を登録しました。', { exact: true }).waitFor();
    assert.deepEqual(await registeredFonts(builder).allTextContents(), ['Hachi Maru Pop']);
    assert.equal(await builder.locator('#font-google').inputValue(), 'Hachi Maru Pop');
    await builder.getByRole('button', { name: '登録を解除' }).click();
    allowFont = false;
    await builder.locator('#font-google').selectOption('Noto Serif JP');
    const failedFont = /標準書体で表示しています/;
    await builder.getByText(failedFont).waitFor();
    assert.match(await family(builder), /^"Yu Gothic UI"/);
    const googleConfig = await dump(builder);
    assert.deepEqual(JSON.parse(googleConfig).font, { kind: 'google', name: 'Noto Serif JP' });
    await load(obs, googleConfig);
    await obs.getByText(failedFont).waitFor();
    assert.equal(await obs.locator('#font-google-choice').textContent(), 'Noto Serif JP');
    assert.deepEqual(JSON.parse(await dump(obs)).font, JSON.parse(googleConfig).font);
    await load(obs, JSON.stringify({ ...JSON.parse(googleConfig), font: { kind: 'google', name: 'Noto Serif JP:wght@400' } }));
    assert.match(await obs.locator('output').textContent(), /書体設定/);
    allowFont = true;
    await builder.getByRole('button', { name: 'Google Fontsを再試行' }).click();
    await builder.getByText('Google Fontsを読み込みました。').waitFor();
    assert.match(await family(builder), /^"Noto Serif JP"/);
    assert.deepEqual(fontRequests.at(-1), [['family', 'Noto Serif JP:wght@400;700'], ['display', 'swap']]);
    allowFont = false;
    await googleNameField.fill('  Dela Gothic One  ');
    await googleNameField.press('Enter');
    await builder.getByText(failedFont).waitFor();
    const customGoogleConfig = await dump(builder);
    assert.deepEqual(JSON.parse(customGoogleConfig).font, { kind: 'google', name: 'Dela Gothic One' });
    assert.deepEqual(fontRequests.at(-1), [['family', 'Dela Gothic One'], ['display', 'swap']]);
    await load(obs, customGoogleConfig);
    await obs.getByText(failedFont).waitFor();
    assert.equal(await obs.locator('#font-google-choice').textContent(), 'Dela Gothic One');
    assert.equal(await obs.getByLabel('Google Fonts名（手入力）').inputValue(), 'Dela Gothic One');
    assert.match(await family(obs), /^"Yu Gothic UI"/);
    assert.equal(await obs.locator('#font-google-favorite').count(), 0);
    assert.equal(await registeredFonts(builder).count(), 0);
    assert.ok(await registerFont.isDisabled());
    allowFont = true;
    await builder.getByRole('button', { name: 'Google Fontsを再試行' }).click();
    await builder.getByText('Google Fontsを読み込みました。').waitFor();
    await registerFont.click();
    assert.deepEqual(await registeredFonts(builder).allTextContents(), ['Dela Gothic One']);
    assert.deepEqual(JSON.parse(await dump(builder)), JSON.parse(customGoogleConfig));
    await builder.locator('#font-google').selectOption('Noto Serif JP');
    await builder.getByText('Google Fontsを読み込みました。').waitFor();
    await registerFont.click();
    assert.deepEqual(await builder.locator('#font-google > option').allTextContents(),
      ['Noto Sans JP', 'Noto Serif JP', 'Zen Maru Gothic']);
    const reopenedBuilder = await context.newPage();
    await reopenedBuilder.goto(url('builder.html'));
    await fontSources(reopenedBuilder).getByRole('button', { name: 'Google Fonts（試験）' }).click();
    assert.deepEqual(await registeredFonts(reopenedBuilder).allTextContents(), ['Dela Gothic One', 'Noto Serif JP']);
    await reopenedBuilder.locator('#font-google').selectOption('Dela Gothic One');
    await reopenedBuilder.getByText(failedFont).waitFor();
    await reopenedBuilder.getByRole('button', { name: '登録を解除' }).click();
    assert.deepEqual(await registeredFonts(reopenedBuilder).allTextContents(), ['Noto Serif JP']);
    assert.equal(JSON.parse(await dump(reopenedBuilder)).font.name, 'Dela Gothic One');
    await reopenedBuilder.close();
    await builder.bringToFront();
    await fontSources(builder).getByRole('button', { name: 'ローカル' }).click();
    assert.equal(await fontName.inputValue(), 'Courier New');
    await fontSources(obs).getByRole('button', { name: '標準候補' }).click();
    await load(builder, settings);
    await size(obs, '28');
    await obs.locator('#save').click();
    const adjusted = await dump(obs);
    await load(builder, adjusted);
    assert.equal(await builder.locator('#size').inputValue(), '28');
    await load(obs, adjusted.replace('vertical-stack', 'unknown'));
    assert.match(await obs.locator('output').innerText(), /未対応/);
    assert.equal(await dump(obs), adjusted);
    await obs.reload();
    await obs.locator('#launcher').click();
    assert.equal(await dump(obs), adjusted);
    const other = await context.newPage();
    await other.goto(url('index.html') + '?profile=second');
    await other.locator('#launcher').click();
    assert.equal(await other.locator('#size').inputValue(), '24');
    await size(other, '40');
    await other.locator('#save').click();
    await other.reload();
    assert.equal(await other.locator('#size').inputValue(), '40');
    await obs.bringToFront();
    await obs.reload();
    assert.equal(await obs.locator('#size').inputValue(), '28');
    await obs.evaluate(() => {
      const raw = { id: 'source', data: { id: '1', name: '視聴者', comment: '模擬受信🌟' } };
      window.callbacks.comments([raw, raw]);
    });
    assert.equal(await obs.locator('.card').count(), 1);
    assert.equal(await obs.locator('.message').innerText(), '模擬受信🌟');
    await obs.evaluate(() => window.callbacks.clear());
    assert.equal(await obs.locator('.card').count(), 0);
    await builder.locator('#preset').selectOption('glow');
    for (const [key, value] of Object.entries({ x: '120', y: '90', width: '600', scale: '1.25' })) {
      const input = builder.locator('#pos-' + key);
      await input.fill(value);
      await input.blur();
    }
    await obs.locator('#launcher').click();
    await load(obs, await dump(builder));
    await obs.locator('#sample').click();
    await obs.locator('#support').click();
    await obs.locator('#membership').click();
    assert.deepEqual(await obs.locator('.card').evaluateAll(nodes => nodes.map(n => n.classList.contains('glow'))), [true,true,false]);
    const rect = await obs.locator('#cards').boundingBox();
    assert.deepEqual([rect.x, rect.y, rect.width], [120,90,750]);
    for (let i = 0; i < 5; i++) await obs.locator('#sample').click();
    assert.equal(await obs.locator('.glow').count(), 0);
    const old = JSON.parse(adjusted);
    delete old.glow;
    delete old.placement;
    await load(obs, JSON.stringify(old));
    assert.equal(await obs.locator('#preset').inputValue(), 'plain');
    await builder.locator('#layout').selectOption('popup');
    await builder.locator('#popup-limit').fill('2');
    await builder.locator('#popup-limit').blur();
    await builder.locator('#popup-seconds').fill('1');
    await builder.locator('#popup-seconds').blur();
    const popupJson = await dump(builder);
    await load(obs, popupJson);
    await obs.clock.install();
    await obs.clock.pauseAt(new Date(Date.now() + 2000));
    await obs.evaluate(() => window.callbacks.clear());
    await obs.locator('#support').click();
    await obs.clock.runFor(500);
    await obs.locator('#sample').click();
    await obs.locator('#membership').click();
    assert.equal(await obs.locator('.card').count(), 2);
    assert.equal(await obs.locator('.name').count(), 2);
    assert.equal(await obs.locator('.card.glow').count(), 1);
    await obs.clock.runFor(600);
    assert.equal(await obs.locator('.card').count(), 2);
    await obs.clock.runFor(500);
    assert.equal(await obs.locator('.card').count(), 0);
    await selectObs(obs, 'popup-position', 'anchor');
    assert.equal(await obs.locator('#pos-x').isEnabled(), true);
    await obs.locator('#sample').click();
    await selectObs(obs, 'layout', 'vertical-stack');
    await obs.clock.runFor(2000);
    assert.equal(await obs.locator('.card').count(), 1);
    assert.equal(await obs.locator('#pos-x').inputValue(), '120');
    await builder.locator('#rain-enabled').check();
    await builder.locator('#rain-emoji').fill('⭐');
    await builder.locator('#rain-count').fill('4');
    await builder.locator('#rain-count').blur();
    await builder.locator('#support').click();
    assert.deepEqual(await builder.locator('.rain-layer span').allTextContents(), Array(4).fill('⭐'));
    await builder.waitForFunction(() => !document.querySelector('.rain-layer span'), { }, { timeout: 6000 });
    const rainConfig = await dump(builder);
    await load(obs, rainConfig);
    assert.equal(await dump(obs), rainConfig);
    await selectObs(obs, 'layout', 'vertical-stack');
    await obs.locator('#sample').click();
    await obs.locator('#membership').click();
    assert.equal(await obs.locator('.rain-layer span').count(), 0);
    await obs.evaluate(() => {
      for (let i = 0; i < 18; i++) document.querySelector('#support').click();
    });
    assert.equal(await obs.locator('.rain-layer span').count(), 60);
    assert.equal(await obs.locator('.card.glow').count(), 5);
    await obs.evaluate(() => window.callbacks.clear());
    assert.equal(await obs.locator('.rain-layer span').count(), 0);
    await load(obs, JSON.stringify(old));
    await obs.locator('#support').click();
    assert.equal(await obs.locator('.rain-layer span').count(), 0);
    for (const width of [390, 1024, 1920]) {
      await builder.setViewportSize({ width, height: 900 });
      assert.equal(await builder.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await builder.locator('#layout').selectOption('vertical-stack');
    await builder.locator('#pos-height').fill('160');
    await builder.locator('#pos-height').blur();
    await builder.locator('#edit-area').check();
    const frame = builder.locator('.placement-frame');
    const bounds = await frame.boundingBox();
    const ratio = (await builder.locator('#stage').boundingBox()).width / 1920;
    await builder.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await builder.mouse.down();
    await builder.mouse.move(bounds.x + bounds.width / 2 + 100 * ratio, bounds.y + bounds.height / 2 + 60 * ratio);
    await builder.mouse.up();
    assert.ok(Math.abs(Number(await builder.locator('#pos-x').inputValue()) - 220) <= 2);
    assert.ok(Math.abs(Number(await builder.locator('#pos-y').inputValue()) - 150) <= 2);
    await load(obs, await dump(builder));
    assert.equal((await obs.locator('#cards').boundingBox()).height, 200);
    const legacy = JSON.parse(await dump(builder));
    delete legacy.placement.height;
    await load(obs, JSON.stringify(legacy));
    assert.equal(await obs.locator('#pos-height').inputValue(), '1015');
    await obs.locator('#category-colors').check();
    await obs.evaluate(() => {
      window.callbacks.clear();
      const data = [{}, { isMember: true }, { giftType: 'subscribe' }, { giftType: 'superchat', isMember: true }];
      window.callbacks.comments(data.map((fields, i) => ({ id: 'source', data: { id: 'kind-' + i, comment: '本文', ...fields } })));
    });
    assert.equal(await obs.locator('#member-comment-color').isChecked(), false);
    assert.equal(await obs.locator('.card[data-category="member"]').count(), 0);
    await obs.locator('#member-comment-color').check();
    assert.deepEqual(await obs.locator('.card').evaluateAll(els => els.map(el => el.dataset.category)), ['support','membership','member','normal']);
    await obs.locator('#member-comment-color').uncheck();
    assert.equal(await obs.locator('.card[data-category="member"]').count(), 0);
    assert.equal(await obs.locator('.card[data-category="membership"]').count(), 1);
    await obs.evaluate(() => {
      window.callbacks.clear();
      const payloads = [
        { giftType: 'subscribe', membership: { primary: '加入しました', sub: 'ようこそ！' } },
        { giftType: 'milestonechat', membership: { primary: 'メンバー歴 6 か月' }, comment: '半年ありがとう' },
        { giftType: 'giftreceived', comment: 'ギフトを受け取りました' },
        { giftType: 'subscribe' }
      ];
      window.callbacks.comments(payloads.map((data, i) => ({
        id: 'source', data: { id: 'membership-display-' + i, name: '視聴者', ...data }
      })));
    });
    assert.deepEqual(await obs.locator('.event-label').allTextContents(),
      ['メンバー加入', 'メンギフ受取', 'メンバー 6ヶ月', 'メンバー加入']);
    assert.deepEqual(await obs.locator('.card > .message').allTextContents(),
      ['ギフトを受け取りました', '半年ありがとう', 'ようこそ！']);
    assert.equal(await obs.locator('.card[data-category="membership"]').count(), 4);
    await obs.locator('#category-colors').uncheck();
    await obs.locator('#member-comment-color').check();
    await obs.locator('#member').click();
    assert.equal(await obs.locator('.card[data-category="member"]').count(), 1);
    assert.equal(await obs.locator('.card[data-category="membership"]').count(), 0);
    await obs.locator('#category-colors').check();
    await obs.evaluate(() => {
      window.callbacks.clear();
      const payloads = [
        { giftType: 'superchat', paidText: '￥500', comment: '応援しています' },
        { giftType: 'supersticker', paidText: '￥200' },
        { giftType: 'sponsorgift', giftCount: 5 },
        { giftType: 'superchat' },
        { comment: '通常投稿' }
      ];
      window.callbacks.comments(payloads.map((data, i) => ({
        id: 'source', data: { id: 'gift-label-' + i, name: '視聴者', ...data }
      })));
    });
    assert.deepEqual(await obs.locator('.event-label-gift').allTextContents(),
      ['スパチャ', 'メンギフ 5件', 'ステッカー ￥200', 'スパチャ ￥500']);
    assert.equal(await obs.locator('.card').first().locator('.event-label').count(), 0);
    await builder.locator('#support').click();
    assert.equal(await builder.locator('.card').first().locator('.event-label-gift').textContent(), 'スパチャ ￥500');
    await obs.evaluate(() => {
      window.callbacks.clear();
      const users = [{ isOwner: true, isModerator: true }, { isModerator: true }, {}];
      window.callbacks.comments(users.map((user, i) => ({
        id: 'source', data: { id: 'badge-' + i, name: '視聴者', comment: '本文',
          badges: [{ label: 'メンバーバッジ' }], ...user }
      })));
    });
    assert.deepEqual(await obs.locator('.card-user-flag').allTextContents(), ['MOD', 'OWNER']);
    assert.equal(await obs.locator('.card-service-badge').count(), 3);
    await obs.locator('#showBadges').uncheck();
    assert.equal(await obs.locator('.card-service-badge').count(), 0);
    assert.equal(await obs.locator('.card-user-flag').count(), 2);
    await obs.locator('#showUserFlags').uncheck();
    assert.equal(await obs.locator('.card-user-flag').count(), 0);
    const badgeSettings = await dump(obs);
    const builderSettings = await dump(builder);
    await load(builder, badgeSettings);
    assert.equal(await builder.locator('#showBadges').isChecked(), false);
    assert.equal(await builder.locator('#showUserFlags').isChecked(), false);
    await load(builder, builderSettings);
    await obs.evaluate(() => window.callbacks.clear());
    await selectObs(obs, 'layout', 'underbar');
    await obs.evaluate(() => window.callbacks.comments(['長い本文'.repeat(90), '短文'].map((comment, i) => ({
      id: 'source', data: { id: 'ticker-' + i, comment }
    }))));
    await obs.clock.runFor(32);
    const active = obs.locator('[data-underbar-state="active"]');
    assert.equal(await active.count(), 1);
    assert.ok((await active.innerText()).includes('長い本文'));
    await obs.clock.runFor(5100);
    assert.equal(await active.count(), 2);
    const [newer, older] = await active.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
    assert.ok(newer.left >= older.right + 59);
    await obs.clock.fastForward(30000);
    assert.equal(await obs.locator('.ticker-item').count(), 0);
    await load(builder, await dump(obs));
    assert.equal(await builder.locator('#layout').inputValue(), 'underbar');
    assert.equal(await frame.isVisible(), false);
    assert.equal(await builder.locator('#pos-height').isDisabled(), true);
    await obs.locator('#sample').click();
    await obs.clock.runFor(32);
    await selectObs(obs, 'layout', 'vertical-stack');
    await obs.clock.fastForward(30000);
    assert.equal(await obs.locator('.card').count(), 1);
    await builder.locator('#layout').selectOption('vertical-stack');
    await builder.locator('#card-style-background').fill('#123456');
    await builder.locator('#card-style-nameColor').fill('#ffee99');
    await builder.locator('#card-style-messageColor').fill('#bbffdd');
    await builder.locator('#card-style-opacity').fill('50');
    await builder.locator('#card-style-paddingX').fill('1');
    await builder.locator('#card-style-paddingY').fill('0');
    await builder.locator('#card-style-radius').fill('16');
    await builder.locator('#card-style-radius').blur();
    const styled = await dump(builder);
    const readStyle = locator => locator.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.borderRadius, style.paddingTop,
        getComputedStyle(el.querySelector('.name')).color, getComputedStyle(el.querySelector('.message')).color];
    });
    for (const layout of ['vertical-stack', 'popup', 'underbar']) {
      await load(obs, JSON.stringify({ ...JSON.parse(styled), layout }));
      await obs.evaluate(() => {
        window.callbacks.clear();
        document.querySelector('#sample').click();
      });
      assert.deepEqual(await readStyle(obs.locator('.card')), [
        'rgba(18, 52, 86, 0.5)', '16px', '0px', 'rgb(255, 238, 153)', 'rgb(187, 255, 221)'
      ]);
    }
    await load(obs, styled);
    await obs.locator('#card-style-messageColor').fill('#abcdef');
    await obs.locator('#card-style-messageColor').blur();
    const editedStyle = await dump(obs);
    await load(builder, editedStyle);
    assert.equal(await builder.locator('#card-style-messageColor').inputValue(), '#abcdef');
    await load(obs, editedStyle.replace('#abcdef', 'red'));
    assert.match(await obs.locator('output').innerText(), /カードの見た目/);
    assert.equal(await dump(obs), editedStyle);
    await obs.locator('#support').click();
    assert.equal((await readStyle(obs.locator('.card').first()))[0], 'rgba(74, 53, 35, 0.5)');
    await obs.locator('#reset-card-style').click();
    assert.equal(JSON.parse(await dump(obs)).cardStyle, undefined);
    assert.equal((await readStyle(obs.locator('.card').first()))[0], 'rgba(74, 53, 35, 0.94)');
    await builder.locator('#gift-color-enabled').check();
    await builder.locator('#gift-color-background').fill('100');
    await builder.locator('#gift-color-background').blur();
    const giftConfig = await dump(builder);
    await builder.locator('#support').click();
    assert.equal(await builder.locator('.card').first().evaluate(el => getComputedStyle(el).borderLeftColor),
      'color(srgb 0.909804 0.329412 0.505882)');
    await load(obs, giftConfig);
    await obs.evaluate(() => {
      window.callbacks.clear();
      const samples = [
        { giftType: 'superchat', colors: { headerBackgroundColor: '#ff0000' } },
        { giftType: 'superchat', colors: { headerBackgroundColor: '#0000ff' } },
        { giftType: 'superchat' },
        { colors: { headerBackgroundColor: '#00ff00' } }
      ];
      window.callbacks.comments(samples.map((sample, i) => ({
        id: 'source', data: { id: 'gift-color-' + i, comment: 'テスト', ...sample }
      })));
    });
    const giftCards = obs.locator('.card.received-gift-color');
    assert.deepEqual(await giftCards.evaluateAll(els => els.map(el => getComputedStyle(el).borderLeftColor)),
      ['color(srgb 0 0 1)', 'color(srgb 1 0 0)']);
    assert.deepEqual(await giftCards.evaluateAll(els => els.map(el => getComputedStyle(el).backgroundColor)),
      ['color(srgb 0 0 1 / 0.5)', 'color(srgb 1 0 0 / 0.5)']);
    await obs.locator('#gift-color-border').fill('0');
    await obs.locator('#gift-color-border').blur();
    await load(builder, await dump(obs));
    assert.equal(await builder.locator('#gift-color-border').inputValue(), '0');
    await load(obs, JSON.stringify({ ...JSON.parse(styled), placement: { x: 1458, y: 24, width: 440, height: 1015, scale: 1 } }));
    await obs.setViewportSize({ width: 2560, height: 1440 });
    await obs.waitForFunction(() => document.querySelector('#stage').getBoundingClientRect().width === 2560);
    const scaled = await obs.locator('#cards').boundingBox();
    assert.ok(Math.abs(scaled.x / 2560 - 1458 / 1920) < 0.0001);
    assert.ok(Math.abs(scaled.width / 2560 - 440 / 1920) < 0.0001);
    await obs.setViewportSize({ width: 1920, height: 1080 });
    const layoutConfig = { ...JSON.parse(styled), layout: 'vertical-stack',
      placement: { x: 80, y: 80, width: 600, height: 400, scale: 1 } };
    await load(builder, JSON.stringify(layoutConfig));
    await builder.locator('#stack-direction').selectOption('up');
    for (const [key, value] of Object.entries({ limit: '2', gap: '16', seconds: '2' })) {
      await builder.locator('#stack-' + key).fill(value);
      await builder.locator('#stack-' + key).blur();
    }
    const stackJson = await dump(builder);
    await load(obs, stackJson);
    await obs.evaluate(() => {
      window.callbacks.clear();
      for (const id of ['member', 'sample', 'support']) document.querySelector('#' + id).click();
    });
    const cards = obs.locator('.card');
    assert.equal(await cards.count(), 2);
    const [latest, olderStack] = await cards.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
    assert.equal(latest.bottom, 480);
    assert.equal(latest.top - olderStack.bottom, 16);
    await obs.clock.runFor(2000);
    assert.equal(await cards.count(), 0);
    const insetConfig = {
      ...layoutConfig,
      areaStyle: { ...layoutConfig.areaStyle, opacity: 75 },
      stack: { direction: 'up', limit: 5, gap: 8, topInset: 20, bottomInset: 10 }
    };
    await load(builder, JSON.stringify(insetConfig));
    await builder.locator('#edit-area').check();
    assert.ok(await builder.locator('#cards.stack-content-outline').count());
    await builder.locator('#edit-area').uncheck();
    await builder.locator('#stack-topInset').fill('90');
    await builder.locator('#stack-topInset').blur();
    assert.match(await builder.locator('output').innerText(), /95%/);
    assert.equal(await builder.locator('#stack-topInset').inputValue(), '20');
    await load(obs, await dump(builder));
    assert.equal((await obs.locator('#cards').boundingBox()).y, 160);
    assert.equal((await obs.locator('#cards').boundingBox()).height, 280);
    assert.equal((await obs.locator('.comment-area-backdrop').boundingBox()).height, 400);
    await obs.evaluate(() => {
      for (let i = 0; i < 5; i++) document.querySelector('#sample').click();
    });
    assert.equal(await obs.locator('#cards > .stack-overflow-hidden').count(), 0);
    await obs.locator('#stack-fit').check();
    const hiddenStack = obs.locator('#cards > .stack-overflow-hidden');
    assert.ok(await hiddenStack.count() > 0);
    assert.equal(await obs.locator('#cards > .card').first().isVisible(), true);
    await selectObs(obs, 'stack-direction', 'down');
    assert.ok(await hiddenStack.count() > 0);
    assert.equal(await obs.locator('#cards > .card').first().isVisible(), true);
    await obs.locator('#pos-height').fill('1015');
    await obs.locator('#pos-height').blur();
    assert.equal(await hiddenStack.count(), 0);
    await obs.evaluate(() => window.callbacks.clear());
    await load(obs, JSON.stringify({ ...JSON.parse(stackJson), layout: 'popup',
      popup: { position: 'anchor', x: 25, y: 75, spreadX: 0, spreadY: 0, width: 300, scale: 150, seconds: 6 } }));
    await obs.evaluate(() => document.querySelector('#sample').click());
    const popup = await cards.boundingBox();
    assert.equal(popup.width, 450);
    assert.ok(Math.abs(popup.x + popup.width / 2 - 230) < 0.1);
    assert.ok(Math.abs(popup.y + popup.height / 2 - 380) < 0.1);
    const popupAngles = () => obs.locator('#cards .card').evaluateAll(els =>
      els.map(el => el.style.getPropertyValue('--popup-angle')));
    assert.deepEqual(await popupAngles(), ['0deg']);
    await obs.locator('#popup-tilt').fill('8');
    await obs.locator('#popup-tilt').blur();
    assert.deepEqual(await popupAngles(), ['0deg']);
    await obs.evaluate(() => {
      const random = Math.random;
      try {
        Math.random = () => .25;
        document.querySelector('#sample').click();
      } finally {
        Math.random = random;
      }
    });
    assert.deepEqual(await popupAngles(), ['-4deg', '0deg']);
    await obs.locator('#popup-tilt').fill('0');
    await obs.locator('#popup-tilt').blur();
    await obs.evaluate(() => document.querySelector('#sample').click());
    assert.deepEqual(await popupAngles(), ['0deg', '-4deg', '0deg']);
    assert.equal(JSON.parse(await dump(obs)).popup.tilt, 0);
    await load(obs, JSON.stringify({ ...JSON.parse(stackJson), layout: 'underbar',
      underbar: { direction: 'ltr', lanes: 2, laneMode: 'sequence', speed: 300, width: 350, bottom: 44, laneGap: 24, queue: 2 } }));
    await obs.evaluate(() => {
      window.callbacks.clear();
      for (const id of ['member', 'sample', 'support']) document.querySelector('#' + id).click();
    });
    await obs.clock.runFor(32);
    const running = obs.locator('.ticker-item[data-underbar-state="active"]');
    assert.deepEqual(await running.evaluateAll(els => els.map(el => el.dataset.underbarLane)), ['0', '1']);
    const xBefore = (await running.first().boundingBox()).x;
    await obs.clock.runFor(250);
    assert.ok((await running.first().boundingBox()).x > xBefore);
    await obs.locator('#underbar-lanes').fill('1');
    await obs.locator('#underbar-lanes').blur();
    await obs.clock.runFor(32);
    assert.deepEqual(await running.evaluateAll(els => els.map(el => el.dataset.underbarLane)), ['0']);
    const updatedLayouts = await dump(obs);
    await load(builder, updatedLayouts);
    assert.equal(await builder.locator('#underbar-lanes').inputValue(), '1');
    assert.equal(await builder.locator('#underbar-direction').inputValue(), 'ltr');
    await load(obs, updatedLayouts.replace('"lanes": 1', '"lanes": 6'));
    assert.match(await obs.locator('output').innerText(), /Underbar横流し/);
    assert.equal(await dump(obs), updatedLayouts);
    // 本文を動かしても、長文は1行で省略し、同じレーンのカード間隔を保つ。
    for (const direction of ['rtl', 'ltr']) {
      const settings = JSON.parse(updatedLayouts);
      const gap = 47;
      Object.assign(settings.underbar, { direction, lanes: 1, width: 300, gap, speed: 300, scale: 125 });
      settings.components.find(part => part.id === 'message').enabled = true;
      Object.assign(settings, { messageMotion: 'float', messageDisplay: { mode: 'ellipsis' } });
      await load(obs, JSON.stringify(settings));
      await obs.evaluate(() => {
        window.callbacks.clear();
        const sample = document.querySelector('#sample');
        sample.click();
        sample.click();
      });
      await obs.clock.runFor(32);
      const waiting = await obs.locator('.ticker-item[data-underbar-state="waiting"]').evaluateAll(els =>
        els.map(el => getComputedStyle(el.querySelector('.popup-message-glyph')).animationPlayState));
      assert.deepEqual(waiting, ['paused']);
      await obs.clock.runFor(1800);
      const rows = await running.evaluateAll(els => els.map(el => {
        const card = el.querySelector('.card');
        const message = card.querySelector('.message');
        const glyph = message.querySelector('.popup-message-glyph');
        const { left, right } = card.getBoundingClientRect();
        return { left, right, width: card.offsetWidth, clipped: message.scrollWidth > message.clientWidth,
          ellipsis: getComputedStyle(message).textOverflow, oneLine: getComputedStyle(message).whiteSpace === 'nowrap',
          motion: getComputedStyle(glyph).animationName };
      }).sort((a, b) => a.left - b.left));
      assert.equal(rows.length, 2);
      for (const row of rows) {
        assert.equal(row.width, 300);
        assert.ok(row.clipped && row.oneLine);
        assert.equal(row.ellipsis, 'ellipsis');
        assert.equal(row.motion, 'popup-message-float');
      }
      const distance = rows[1].left - rows[0].right;
      assert.ok(distance >= gap - 1 && distance <= gap + 7, `${direction}: ${distance}px`);
    }
    // 最下段に長文がいても、それより上の短文レーン同士は指定した間隔にする。
    for (const laneGap of [10, 36]) {
      const settings = JSON.parse(updatedLayouts);
      Object.assign(settings.underbar, { lanes: 4, laneGap, queue: 4, scale: 125, textMode: 'wrap' });
      await load(obs, JSON.stringify(settings));
      await obs.evaluate(gap => {
        window.callbacks.clear();
        const messages = ['長文のテスト'.repeat(18), '短文A', '短文B', '短文C'];
        window.callbacks.comments(messages.map((comment, index) => ({
          id: 'source', data: { id: `lane-gap-${gap}-${index}`, name: '視聴者', comment }
        })));
      }, laneGap);
      await obs.clock.runFor(32);
      const rows = await running.evaluateAll(elements => elements.map(element => ({
        lane: Number(element.dataset.underbarLane),
        bottom: parseFloat(getComputedStyle(element).bottom),
        height: element.querySelector('.card').offsetHeight * 1.25
      })).sort((a, b) => a.lane - b.lane));
      assert.equal(rows.length, 4);
      assert.ok(rows[0].height > rows[1].height);
      for (let lane = 1; lane < rows.length; lane++) {
        assert.equal(rows[lane].bottom - rows[lane - 1].bottom - rows[lane - 1].height, laneGap);
      }
    }
    await builder.locator('#message-mode').selectOption('ellipsis');
    await builder.locator('#edit-underbar').check();
    const guide = builder.locator('.underbar-guide');
    const guideRect = await guide.boundingBox();
    const previewScale = (await builder.locator('#stage').boundingBox()).height / 1080;
    await builder.mouse.move(guideRect.x + 20, guideRect.y + guideRect.height / 2);
    await builder.mouse.down();
    await builder.mouse.move(guideRect.x + 20, guideRect.y + guideRect.height / 2 - 100 * previewScale);
    await builder.mouse.up();
    await builder.mouse.wheel(0, -100);
    assert.ok(Math.abs(Number(await builder.locator('#underbar-bottom').inputValue()) - 144) <= 2);
    await builder.waitForFunction(() => document.querySelector('#underbar-scale').value === '105');
    await load(obs, await dump(builder));
    await obs.evaluate(() => {
      window.callbacks.clear();
      window.callbacks.comments(['長い本文'.repeat(60), '短文'].map((comment, i) => ({
        id: 'source', data: { id: 'text-mode-' + i, name: i ? '短い名前' : '長い名前'.repeat(30), comment }
      })));
    });
    const compactCards = obs.locator('.compact-card');
    const heights = await compactCards.evaluateAll(nodes => nodes.map(node => node.offsetHeight));
    assert.equal(heights.length, 2);
    assert.equal(heights[0], heights[1]);
    await builder.locator('#layout').selectOption('popup');
    assert.equal(await guide.isVisible(), false);
    await builder.locator('#popup-position').selectOption('anchor');
    await builder.locator('#edit-popup').check();
    const marker = await builder.locator('.popup-origin').boundingBox();
    const popupArea = await builder.locator('#cards').boundingBox();
    const markerX = marker.x + marker.width / 2;
    const markerY = marker.y + marker.height / 2;
    await builder.mouse.move(markerX, markerY);
    await builder.mouse.down();
    await builder.mouse.move(markerX + popupArea.width / 5, markerY - popupArea.height / 5);
    await builder.mouse.up();
    await builder.mouse.wheel(0, -100);
    assert.ok(Math.abs(Number(await builder.locator('#popup-x').inputValue()) - 70) <= 1);
    assert.ok(Math.abs(Number(await builder.locator('#popup-y').inputValue()) - 30) <= 1);
    await builder.waitForFunction(() => document.querySelector('#popup-scale').value === '105');
    await builder.locator('#popup-position').selectOption('random');
    assert.equal(await builder.locator('.popup-origin').isVisible(), false);
    const placement = { x: 300, y: 240, width: 480, height: 320, scale: 1.5 };
    for (const [layout, corner] of [['vertical-stack', 'nw'], ['popup', 'se']]) {
      await load(builder, JSON.stringify({ ...layoutConfig, layout, placement, popup: { position: 'anchor' } }));
      await builder.locator('#edit-area').check();
      const stageWidth = (await builder.locator('#stage').boundingBox()).width;
      const previewRatio = stageWidth / 1920;
      const handle = await builder.locator('[data-resize-corner="' + corner + '"]').boundingBox();
      const startX = handle.x + handle.width / 2;
      const startY = handle.y + handle.height / 2;
      await builder.mouse.move(startX, startY);
      await builder.mouse.down();
      await builder.mouse.move(startX + 120 * previewRatio, startY + 90 * previewRatio);
      await builder.mouse.up();
      const json = await dump(builder);
      const resized = JSON.parse(json).placement;
      const expected = corner === 'nw'
        ? { x: 420, y: 330, width: 400, height: 260 }
        : { x: 300, y: 240, width: 560, height: 380 };
      for (const key of Object.keys(expected)) assert.ok(Math.abs(resized[key] - expected[key]) <= 2, key);
      assert.equal(resized.scale, 1.5);
      await load(obs, json);
      const area = await obs.locator('#cards').boundingBox();
      assert.equal(area.width, resized.width * 1.5);
      assert.equal(area.height, resized.height * 1.5);
    }
    const boardPage = await context.newPage();
    await boardPage.goto(url('index.html') + '?profile=gift-board');
    await boardPage.locator('#launcher').click();
    await boardPage.locator('#board-enabled').check();
    await boardPage.locator('#save').click();
    await boardPage.evaluate(() => {
      const random = Math.random;
      Math.random = () => 0.2;
      try {
        window.callbacks.comments([
          { data: { id: 'sticker', giftType: 'supersticker', comment: '対象外' } },
          { data: { id: 'superchat', giftType: 'superchat', comment: '保存するカード' } }
        ]);
      } finally { Math.random = random; }
      window.callbacks.clear();
    });
    const placed = boardPage.locator('.gift-board-card');
    assert.equal(await placed.count(), 1);
    assert.match(await placed.innerText(), /保存するカード/);
    assert.equal(await boardPage.locator('#cards .card').count(), 0);
    await boardPage.locator('#board-launcher').click();
    const original = await placed.boundingBox();
    await boardPage.mouse.move(original.x + 30, original.y + 20);
    await boardPage.mouse.down();
    await boardPage.mouse.move(original.x + 100, original.y + 60);
    await boardPage.mouse.up();
    const moved = await placed.boundingBox();
    assert.equal(moved.x, original.x + 70);
    assert.equal(moved.y, original.y + 40);
    await boardPage.reload();
    assert.deepEqual(await placed.boundingBox(), moved);
    await boardPage.locator('#launcher').click();
    await boardPage.locator('#board-enabled').uncheck();
    assert.equal(await placed.count(), 0);
    await boardPage.locator('#board-enabled').check();
    assert.equal(await placed.count(), 1);
    await boardPage.locator('#board-edit').click();
    await placed.getByRole('button', { name: '配置したギフトカードを削除' }).click();
    assert.equal(await placed.count(), 0);
    await boardPage.locator('#support').click();
    assert.equal(await placed.count(), 1);
    await boardPage.locator('#board-clear').click();
    await boardPage.locator('#board-clear-cancel').click();
    assert.equal(await placed.count(), 1);
    await boardPage.locator('#board-clear').click();
    await boardPage.locator('#board-clear-confirm').click();
    assert.equal(await placed.count(), 0);
    assert.equal(await boardPage.locator('#cards .card').count(), 1);
    await boardPage.reload();
    assert.equal(await placed.count(), 0);
    await load(builder, settings);
    await builder.locator('#preset').selectOption('heart');
    await builder.locator('#decoration-target').selectOption('support');
    await builder.locator('#rain-enabled').check();
    await builder.locator('#confetti-enabled').check();
    await builder.locator('#membership').click();
    assert.equal(await builder.locator('#cards .card').first().locator('.v3-heart-layer').count(), 0);
    await builder.locator('#support').click();
    assert.equal(await builder.locator('#cards .card').first().locator('.v3-heart-particle').count(), 6);
    assert.equal(await builder.locator('.rain-layer .emoji-rain').count(), 12);
    assert.equal(await builder.locator('.rain-layer .confetti').count(), 36);
    const animationJson = await dump(builder);
    const fxPage = await context.newPage();
    await fxPage.goto(url('index.html') + '?profile=effects');
    await fxPage.locator('#launcher').click();
    await load(fxPage, animationJson);
    assert.equal(await fxPage.locator('#preset').inputValue(), 'heart');
    assert.equal(await fxPage.locator('#decoration-target').inputValue(), 'support');
    await fxPage.evaluate(() => {
      const support = document.querySelector('#support');
      support.click();
      support.click();
    });
    assert.equal(await fxPage.locator('.rain-layer > span').count(), 60);
    await fxPage.evaluate(() => {
      for (const particle of document.querySelectorAll('.rain-layer > span')) {
        particle.dispatchEvent(new Event('animationend', { bubbles: true }));
      }
    });
    assert.equal(await fxPage.locator('.rain-layer .confetti').count(), 36);
    await fxPage.locator('#screen-stop').click();
    assert.equal(await fxPage.locator('.rain-layer > span').count(), 0);
    assert.equal(await fxPage.locator('.v3-heart-layer').count(), 2);
    await selectObs(fxPage, 'preset', 'stars');
    await selectObs(fxPage, 'decoration-target', 'all');
    await fxPage.locator('#sample').click();
    assert.equal(await fxPage.locator('#cards .card').first().locator('.v3-star').count(), 12);
    await load(fxPage, JSON.stringify({ ...JSON.parse(settings), glow: true }));
    await fxPage.locator('#membership').click();
    assert.equal(await fxPage.locator('#cards .card').first().locator('.v3-stars-layer').count(), 0);
    assert.equal(await fxPage.locator('#cards .card').first().evaluate(card => card.classList.contains('glow')), true);
    await fxPage.emulateMedia({ reducedMotion: 'reduce' });
    await builder.emulateMedia({ reducedMotion: 'reduce' });
    for (const [kind, ornament, particle, symbol] of [
      ['heart', '.v3-heart-layer', '.v3-heart-particle', '♥'],
      ['stars', '.v3-stars-layer', '.v3-star', '★']
    ]) {
      await selectObs(fxPage, 'preset', kind);
      const layer = fxPage.locator('#cards .card').first().locator(ornament);
      assert.equal(await layer.isVisible(), true);
      assert.equal(await layer.locator(particle).first().isVisible(), true);
      assert.notEqual(await layer.locator(particle).first().evaluate(el => getComputedStyle(el).animationName), 'none');
      await builder.locator('#preset').selectOption(kind);
      const previewLayer = builder.locator('#cards .card').first().locator(ornament);
      assert.equal(await previewLayer.locator(particle).first().isVisible(), false);
      assert.equal(await previewLayer.evaluate(el => getComputedStyle(el, '::after').content), `"${symbol}"`);
      await builder.emulateMedia({ reducedMotion: 'no-preference' });
      assert.equal(await previewLayer.locator(particle).first().isVisible(), true);
      await builder.emulateMedia({ reducedMotion: 'reduce' });
    }
    await load(builder, JSON.stringify({
      ...JSON.parse(settings), placement: { x: 80, y: 70, width: 600, height: 300, scale: 1 },
      cardStyle: { borderColor: '#ff0044', borderWidth: 6, borderOpacity: 30 }
    }));
    await builder.locator('#area-style-background').fill('#224466');
    await builder.locator('#area-style-borderColor').fill('#08abcf');
    for (const [key, value] of Object.entries({ opacity: '45', borderWidth: '3', borderOpacity: '70', radius: '12' })) {
      const input = builder.locator('#area-style-' + key);
      await input.fill(value);
      await input.blur();
    }
    const appearance = await dump(builder);
    await load(fxPage, appearance);
    const backdrop = fxPage.locator('.comment-area-backdrop');
    assert.deepEqual(await backdrop.boundingBox(), { x: 80, y: 70, width: 600, height: 300 });
    assert.deepEqual(await backdrop.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.borderTopColor, style.borderTopWidth, style.borderRadius];
    }), ['rgba(34, 68, 102, 0.45)', 'rgba(8, 171, 207, 0.7)', '3px', '12px']);
    await fxPage.locator('#sample').click();
    assert.deepEqual(await fxPage.locator('#cards .card').first().evaluate(el => {
      const style = getComputedStyle(el);
      return [style.borderTopWidth, style.borderLeftWidth, style.borderRightColor];
    }), ['6px', '6px', 'rgba(255, 0, 68, 0.3)']);
    await selectObs(fxPage, 'layout', 'underbar');
    assert.equal(await backdrop.isVisible(), false);
    assert.equal(await fxPage.locator('#area-style-hint').isVisible(), true);
    const areaOpacity = fxPage.locator('#area-style-opacity');
    await areaOpacity.fill('62');
    await areaOpacity.blur();
    await selectObs(fxPage, 'layout', 'popup');
    assert.equal(await backdrop.isVisible(), false);
    assert.equal(await areaOpacity.isEnabled(), true);
    assert.equal(await areaOpacity.inputValue(), '62');
    await selectObs(fxPage, 'popup-position', 'anchor');
    assert.equal(await backdrop.isVisible(), true);
    assert.equal(await fxPage.locator('#area-style-hint').isVisible(), false);
    assert.equal(await backdrop.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(34, 68, 102, 0.62)');
    await fxPage.locator('#reset-area-style').click();
    await fxPage.locator('#reset-card-style').click();
    assert.equal(await backdrop.isVisible(), false);
    assert.deepEqual(await fxPage.locator('#cards .card').first().evaluate(el => {
      const style = getComputedStyle(el);
      return [style.borderTopWidth, style.borderLeftWidth, style.borderLeftColor];
    }), ['0px', '4px', 'rgb(130, 218, 202)']);
    await builder.locator('#card-style-options').getByText('グラデーションと発光', { exact: true }).click();
    await builder.locator('#card-style-gradient').selectOption('linear');
    await builder.locator('#card-style-gradientColor').fill('#ff80b0');
    await builder.locator('#card-style-frameGlow').fill('18');
    await builder.locator('#card-style-frameGlowSource').selectOption('custom');
    await builder.locator('#card-style-frameGlowColor').fill('#00aaff');
    await builder.locator('#card-style-frameGlowMotion').selectOption('pulse');
    await builder.locator('#card-style-textGlow').fill('7');
    await builder.locator('#card-style-textGlow').blur();
    const neon = JSON.parse(await dump(builder));
    Object.assign(neon.areaStyle, { gradient: 'radial', gradientColor: '#0a2b6e', frameGlow: 14 });
    await load(fxPage, JSON.stringify(neon));
    await fxPage.locator('#sample').click();
    const neonCard = fxPage.locator('#cards .card').first();
    const nightStyle = await neonCard.evaluate(el => ({
      gradient: getComputedStyle(el).backgroundImage,
      frameGlow: getComputedStyle(el, '::after').boxShadow,
      pulse: getComputedStyle(el, '::after').animationName,
      textGlow: getComputedStyle(el.querySelector('.message')).textShadow,
      textColor: getComputedStyle(el.querySelector('.message')).color
    }));
    assert.match(nightStyle.gradient, /linear-gradient\(135deg,[^\n]*255, 128, 176/);
    assert.match(nightStyle.frameGlow, /rgb\(0, 170, 255\).*18px/);
    assert.equal(nightStyle.pulse, 'frame-pulse');
    assert.equal(nightStyle.textGlow, nightStyle.textColor + ' 0px 0px 7px');
    assert.match(await backdrop.evaluate(el => getComputedStyle(el).backgroundImage),
      /^radial-gradient\(.*rgba\(34, 68, 102, 0\.45\), rgba\(10, 43, 110, 0\.45\)\)$/);
    assert.match(await backdrop.evaluate(el => getComputedStyle(el, '::after').boxShadow), /rgb\(8, 171, 207\).*14px/);
    await fxPage.locator('#card-style-options').getByText('グラデーションと発光', { exact: true }).click();
    await selectObs(fxPage, 'card-style-textGlowSource', 'custom');
    await fxPage.locator('#card-style-textGlowColor').fill('#ffcc00');
    await fxPage.locator('#card-style-textGlowColor').blur();
    assert.match(await neonCard.locator('.message').evaluate(el => getComputedStyle(el).textShadow), /rgb\(255, 204, 0\).*7px/);
    await fxPage.locator('#reset-card-style').click();
    assert.equal(await neonCard.evaluate(el => getComputedStyle(el).backgroundImage), 'none');
    assert.equal(await neonCard.locator('.message').evaluate(el => getComputedStyle(el).textShadow), 'none');
    const picker = builder.getByRole('dialog', { name: 'プリセット' });
    const openPicker = () => builder.locator('#open-presets').click();
    const beforePreset = await dump(builder);
    const builderStorage = () => builder.evaluate(() => localStorage.getItem('vct-comment-v4:' + location.pathname + location.search));
    const beforePresetStorage = await builderStorage();
    await openPicker();
    await picker.getByRole('button', { name: '閉じる' }).click();
    assert.equal(await dump(builder), beforePreset);
    await openPicker();
    await picker.getByRole('button', { name: /Underbar グラス/ }).click();
    assert.equal(await picker.isVisible(), false);
    const builderJson = builder.locator('#json');
    const glass = await builderJson.inputValue();
    assert.equal(JSON.parse(glass).layout, 'underbar');
    assert.equal(JSON.parse(glass).underbar.lanes, 4);
    await load(fxPage, glass);
    assert.equal(await fxPage.locator('#layout').inputValue(), 'underbar');
    assert.equal(await fxPage.locator('#underbar-lanes').inputValue(), '4');
    assert.equal(await fxPage.locator('#card-style-opacity').inputValue(), '45');
    await size(builder, '36');
    assert.equal(JSON.parse(await builderJson.inputValue()).fontSize, 36);
    await builder.locator('#confetti-enabled').check();
    assert.equal(JSON.parse(await builderJson.inputValue()).confetti, true);
    await builder.locator('#json-clear').click();
    await size(builder, '37');
    assert.equal(await builderJson.inputValue(), '');
    assert.equal(JSON.parse(await dump(builder)).fontSize, 37);
    await builderJson.fill('{"編集中":true}');
    await size(builder, '38');
    assert.equal(await builderJson.inputValue(), '{"編集中":true}');
    for (const [name, effect] of [
      [/Flash 光の帯/, '.v3-flash-band'],
      [/Stars 星降り/, '.v3-stars-layer'],
      [/Heart ハート/, '.v3-heart-layer']
    ]) {
      await openPicker();
      await picker.getByRole('button', { name }).click();
      const source = await builderJson.inputValue();
      const selected = JSON.parse(source);
      assert.equal(selected.layout, 'vertical-stack');
      assert.equal(selected.stack.direction, 'up');
      assert.ok(!selected.underbar.lanes);
      await load(fxPage, source);
      await fxPage.evaluate(() => window.callbacks.clear());
      await fxPage.locator('#sample').click();
      assert.equal(await fxPage.locator('#cards .card').first().locator(effect).count(), 0);
      await fxPage.locator('#support').click();
      assert.equal(await fxPage.locator('#cards .card').first().locator(effect).count(), 1);
      await fxPage.locator('#membership').click();
      assert.equal(await fxPage.locator('#cards .card').first().locator(effect).count(), 1);
    }
    await openPicker();
    await picker.getByRole('button', { name: /ネオンの台紙/ }).click();
    const neonPresetJson = await builderJson.inputValue();
    assert.equal(await builder.locator('#gift-color-enabled').isChecked(), false);
    assert.equal(await builder.locator('.comment-area-backdrop.area-frame-glow').isVisible(), true);
    await load(fxPage, neonPresetJson);
    await fxPage.evaluate(() => window.callbacks.clear());
    assert.deepEqual(await backdrop.boundingBox(), { x: 96, y: 108, width: 512, height: 850 });
    assert.equal(await backdrop.locator('[data-corner="topLeft"]').textContent(), '✦');
    assert.match(await backdrop.evaluate(el => getComputedStyle(el, '::after').boxShadow), /rgb\(85, 233, 250\).*16px/);
    for (const id of ['sample', 'member', 'membership', 'support']) await fxPage.locator('#' + id).click();
    const neonCards = fxPage.locator('#cards .card');
    assert.deepEqual(await neonCards.evaluateAll(els => els.map(el => [el.dataset.category, getComputedStyle(el).borderLeftColor])), [
      ['support', 'rgba(255, 135, 220, 0.72)'], ['membership', 'rgba(201, 162, 255, 0.72)'],
      ['normal', 'rgba(102, 204, 230, 0.72)'], ['normal', 'rgba(102, 204, 230, 0.72)']
    ]);
    assert.equal(await neonCards.locator('.v3-flash-trace').count(), 1);
    assert.equal(await neonCards.first().locator('.message').evaluate(el => getComputedStyle(el).color), 'rgb(240, 245, 255)');
    await builder.locator('#member-comment-color').check();
    await openPicker();
    await picker.getByRole('button', { name: /桜の台紙/ }).click();
    assert.equal(await builderStorage(), beforePresetStorage);
    assert.equal(await builder.locator('#member-comment-color').isChecked(), false);
    const sakura = await builderJson.inputValue();
    assert.equal(JSON.parse(sakura).memberCommentColor, false);
    await load(fxPage, sakura);
    await fxPage.evaluate(() => window.callbacks.clear());
    assert.equal(await fxPage.locator('#cards .card').count(), 0);
    assert.equal(await backdrop.isVisible(), true);
    assert.equal(await backdrop.locator('[data-corner="topLeft"]').textContent(), '🌸');
    assert.equal(await backdrop.locator('[data-corner="bottomRight"]').textContent(), '🌸');
    assert.equal(await backdrop.locator('[data-corner="topRight"]').textContent(), '');
    const cardArea = fxPage.locator('#cards');
    assert.deepEqual(await cardArea.boundingBox(), { x: 1348, y: 162, width: 424, height: 688 });
    const flower = await backdrop.locator('[data-corner="bottomRight"]').boundingBox();
    assert.ok(flower.y >= 850);
    await fxPage.evaluate(() => window.callbacks.comments([
      { data: { id: 'sakura-long', name: '視聴者', comment: '長文の折り返しを確認します。'.repeat(30) } },
      { data: { id: 'sakura-short', name: '視聴者', comment: 'こんにちは！' } }
    ]));
    assert.equal(await cardArea.locator('.card').count(), 2);
    const newestCard = await cardArea.locator('.card').first().boundingBox();
    assert.equal(newestCard.y + newestCard.height, 850);
    await selectObs(fxPage, 'layout', 'popup');
    await selectObs(fxPage, 'popup-position', 'anchor');
    assert.deepEqual(await cardArea.boundingBox(), { x: 1348, y: 162, width: 424, height: 688 });
    await fxPage.locator('#area-style-paddingX').fill('20');
    await fxPage.locator('#area-style-paddingX').blur();
    assert.equal((await cardArea.boundingBox()).width, 480);
    assert.equal((await backdrop.boundingBox()).width, 520);
    await fxPage.locator('#reset-area-style').click();
    assert.equal(await backdrop.isVisible(), false);
    assert.equal((await cardArea.boundingBox()).width, 520);
    await load(builder, JSON.stringify({
      ...JSON.parse(settings), cardStyle: { opacity: 100, borderOpacity: 50 },
      categoryColors: true, memberCommentColor: true
    }));
    await builder.getByText('コメント種別の配色', { exact: true }).click();
    await builder.locator('#palette-member-background').fill('#391842');
    await builder.locator('#palette-membership-background').fill('#5a2946');
    await builder.locator('#palette-support-background').fill('#6d3347');
    await builder.locator('#palette-support-border').fill('#fcaac5');
    const customPalette = await dump(builder);
    await load(fxPage, customPalette);
    await fxPage.evaluate(() => {
      window.callbacks.clear();
      for (const id of ['sample', 'member', 'membership', 'support']) document.querySelector('#' + id).click();
    });
    const colors = await fxPage.locator('#cards .card').evaluateAll(cards => cards.map(card => {
      const style = getComputedStyle(card);
      return [card.dataset.category, style.backgroundColor, style.borderLeftColor];
    }));
    assert.deepEqual(colors, [
      ['support', 'rgb(109, 51, 71)', 'rgba(252, 170, 197, 0.5)'],
      ['membership', 'rgb(90, 41, 70)', 'rgba(15, 157, 88, 0.5)'],
      ['member', 'rgb(57, 24, 66)', 'rgba(97, 210, 176, 0.5)'],
      ['normal', 'rgb(25, 38, 56)', 'rgba(130, 218, 202, 0.5)']
    ]);
    await fxPage.locator('#category-colors').uncheck();
    assert.equal(await fxPage.locator('#cards [data-category="support"]').count(), 0);
    assert.equal(await fxPage.locator('#cards [data-category="member"]').count(), 1);
    await fxPage.locator('#category-colors').check();
    await fxPage.getByText('コメント種別の配色', { exact: true }).click();
    await fxPage.locator('#reset-category-palette').click();
    assert.equal(await fxPage.locator('#cards [data-category="support"]').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(74, 53, 35)');
    assert.equal(JSON.parse(await dump(fxPage)).categoryPalette, undefined);
    await load(fxPage, sakura);
    assert.equal(await fxPage.locator('#rain-motion').inputValue(), 'float');
    await fxPage.locator('#support').click();
    const screenEmojis = fxPage.locator('.rain-layer .emoji-rain');
    assert.deepEqual(await screenEmojis.allTextContents(), Array(12).fill('🌸'));
    const particlePath = particle => particle.evaluate(el => ({
      top: parseFloat(el.style.top), dx: parseFloat(el.style.getPropertyValue('--particle-dx')),
      dy: parseFloat(el.style.getPropertyValue('--particle-dy')), size: parseFloat(el.style.fontSize),
      seconds: parseFloat(el.style.animationDuration), animation: getComputedStyle(el).animationName
    }));
    const blossom = await particlePath(screenEmojis.first());
    assert.ok(blossom.top > 0 && blossom.top < 1080);
    assert.ok(blossom.dy < 0);
    assert.equal(blossom.animation, 'emoji-float');
    const rainBase = { enabled: true, emoji: '★', count: 3 };
    await load(fxPage, JSON.stringify({ ...JSON.parse(settings), rain: rainBase }));
    await fxPage.locator('#support').click();
    const legacyRain = await particlePath(screenEmojis.first());
    assert.deepEqual([legacyRain.top, legacyRain.dx, legacyRain.dy, legacyRain.size], [-64, 0, 1160, 40]);
    const paths = await fxPage.evaluate(() => {
      const get = id => document.getElementById(id);
      const set = (id, value) => {
        const field = get(id);
        field.value = value;
        field.dispatchEvent(new Event('change'));
      };
      set('rain-size', '60');
      set('rain-speed', '200');
      const result = [];
      for (const [origin, motion] of [['top', 'down-left'], ['above', 'down-right'], ['below', 'rise']]) {
        set('rain-origin', origin);
        set('rain-motion', motion);
        get('support').click();
        const style = document.querySelector('.rain-layer .emoji-rain').style;
        result.push([parseFloat(style.top), parseFloat(style.getPropertyValue('--particle-dx')),
          parseFloat(style.getPropertyValue('--particle-dy')), parseFloat(style.fontSize), parseFloat(style.animationDuration)]);
      }
      return result;
    });
    assert.ok(paths[0][0] >= 0 && paths[0][0] < 216 && paths[0][1] < 0 && paths[0][2] > 0);
    assert.ok(paths[1][0] < 0 && paths[1][1] > 0 && paths[1][2] > 0);
    assert.ok(paths[2][0] > 1080 && paths[2][1] === 0 && paths[2][2] < 0);
    assert.ok(paths.every(([, , , size, seconds]) => size === 60 && seconds >= .9 && seconds <= 1.3));
    const movementSettings = await dump(fxPage);
    await load(builder, movementSettings);
    assert.equal(await builder.locator('#rain-origin').inputValue(), 'below');
    assert.equal(await builder.locator('#rain-motion').inputValue(), 'rise');
    assert.equal(await builder.locator('#rain-speed').inputValue(), '200');
    await load(builder, settings);
    await builder.locator('#preset').selectOption('glow');
    await builder.locator('#decoration-target').selectOption('support');
    await builder.locator('#flash-mode').selectOption('trace');
    await builder.locator('#flash-color').fill('#dd33aa');
    await builder.locator('#flash-strength').fill('62');
    await builder.locator('#flash-duration').fill('2.5');
    await builder.locator('#flash-duration').blur();
    const flashJson = await dump(builder);
    await load(fxPage, flashJson);
    await fxPage.evaluate(() => window.callbacks.clear());
    await fxPage.locator('#sample').click();
    assert.equal(await fxPage.locator('.v3-flash-layer').count(), 0);
    await fxPage.locator('#support').click();
    const flash = fxPage.locator('.v3-flash-layer');
    assert.equal(await flash.locator('.v3-flash-trace rect').count(), 2);
    assert.equal(await flash.evaluate(el => getComputedStyle(el).opacity), '0.62');
    assert.equal(await flash.locator('.v3-flash-glow').evaluate(el => getComputedStyle(el).borderTopColor), 'rgb(221, 51, 170)');
    assert.equal(await flash.locator('.v3-flash-trace-core').evaluate(el => getComputedStyle(el).animationDuration), '2.5s');
    await selectObs(fxPage, 'flash-colorMode', 'comment');
    assert.equal(await flash.locator('.v3-flash-glow').evaluate(el => getComputedStyle(el).borderTopColor), 'rgb(130, 218, 202)');
    for (const [mode, element] of [
      ['shimmer', '.v3-flash-band'], ['halo', '.v3-flash-aurora-ribbon'], ['aurora', '.v3-flash-aurora-background'],
      ['sweep', '.v3-flash-sweep'], ['glint', '.v3-flash-glints'], ['glow', '.v3-flash-glow']
    ]) {
      await selectObs(fxPage, 'flash-mode', mode);
      assert.equal(await flash.locator(element).isVisible(), true);
      if (mode === 'aurora') assert.equal(await flash.evaluate(el => getComputedStyle(el).zIndex), '-1');
    }
    await selectObs(fxPage, 'preset', 'heart');
    assert.equal(await fxPage.locator('#flash-options').isVisible(), false);
    assert.equal(await JSON.parse(await dump(fxPage)).flash.mode, 'glow');
    await load(builder, settings);
    await builder.locator('#preset').selectOption('emoji');
    await builder.locator('#decoration-target').selectOption('support');
    await builder.locator('#card-emoji-emoji').fill('🍁');
    await builder.locator('#card-emoji-emoji').blur();
    await builder.locator('#card-emoji-motion').selectOption('down-left');
    await builder.locator('#card-emoji-count').fill('3');
    await builder.locator('#card-emoji-size').fill('28');
    await builder.locator('#card-emoji-opacity').fill('65');
    await builder.locator('#card-emoji-opacity').blur();
    await builder.locator('#support').click();
    assert.equal(await builder.locator('#cards .card').first().locator('.card-emoji-still').textContent(), '🍁');
    const cardEmojiJson = await dump(builder);
    await load(fxPage, cardEmojiJson);
    await fxPage.evaluate(() => window.callbacks.clear());
    await fxPage.locator('#membership').click();
    assert.equal(await fxPage.locator('.card-emoji-layer').count(), 0);
    await fxPage.locator('#support').click();
    const cardEmojis = fxPage.locator('.card-emoji-particle');
    assert.deepEqual(await cardEmojis.allTextContents(), ['🍁', '🍁', '🍁']);
    const cardEmojiStyle = await cardEmojis.first().evaluate(el => ({
      origin: el.style.left,
      x: parseFloat(el.style.getPropertyValue('--card-emoji-dx')),
      y: parseFloat(el.style.getPropertyValue('--card-emoji-dy')),
      opacity: getComputedStyle(el.parentElement).opacity,
      size: getComputedStyle(el).fontSize,
      z: getComputedStyle(el.parentElement).zIndex
    }));
    assert.ok(cardEmojiStyle.x < 0 && cardEmojiStyle.y > 0);
    assert.deepEqual([cardEmojiStyle.opacity, cardEmojiStyle.size, cardEmojiStyle.z], ['0.65', '28px', '-1']);
    await selectObs(fxPage, 'layout', 'underbar');
    assert.equal(await cardEmojis.first().evaluate(el => el.style.left), cardEmojiStyle.origin);
    await selectObs(fxPage, 'card-emoji-motion', 'float');
    assert.ok(await cardEmojis.first().evaluate(el => parseFloat(el.style.getPropertyValue('--card-emoji-dy')) < 0));
    await fxPage.evaluate(() => window.callbacks.clear());
    assert.equal(await cardEmojis.count(), 0);

    const flutterSettings = JSON.parse(cardEmojiJson);
    Object.assign(flutterSettings.cardEmoji, { emoji: '🍃', motion: 'flutter' });
    flutterSettings.rain = { enabled: true, emoji: '🪶', count: 3, motion: 'flutter' };
    await load(fxPage, JSON.stringify(flutterSettings));
    await fxPage.locator('#support').click();
    assert.deepEqual(await cardEmojis.allTextContents(), ['🍃', '🍃', '🍃']);
    assert.deepEqual(await screenEmojis.allTextContents(), ['🪶', '🪶', '🪶']);
    for (const particles of [cardEmojis, screenEmojis]) {
      assert.ok(await particles.first().evaluate(el => getComputedStyle(el).animationName === 'emoji-flutter' &&
        Math.abs(parseFloat(el.style.getPropertyValue('--flutter-sway'))) > 0));
    }
    assert.ok(await screenEmojis.first().evaluate(el => parseFloat(el.style.top) < 0));

    const clipboardSource = JSON.stringify({ ...JSON.parse(settings), fontSize: 42 });
    const previousSize = await builder.locator('#size').inputValue();
    await builder.evaluate(source => Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { readText: async () => source, writeText: async text => { window.copiedJson = text; } }
    }), clipboardSource);
    await builder.locator('#json-paste').click();
    assert.equal(await builder.locator('#json').inputValue(), clipboardSource);
    assert.equal(await builder.locator('#size').inputValue(), previousSize);
    await builder.locator('#json-copy').click();
    assert.equal(await builder.evaluate(() => window.copiedJson), clipboardSource);
    await size(builder, '40');
    assert.equal(await builder.locator('#json').inputValue(), clipboardSource);
    await builder.locator('#load').click();
    await builder.locator('#json-clear').click();
    assert.equal(await builder.locator('#json').inputValue(), '');
    assert.equal(await builder.locator('#size').inputValue(), '42');

    await fxPage.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { readText: async () => { window.clipboardRead = true; return ''; } }
    }));
    await fxPage.locator('#json-paste').click();
    assert.ok(await fxPage.locator('#json').evaluate(el => document.activeElement === el &&
      el.selectionStart === 0 && el.selectionEnd === el.value.length && !window.clipboardRead));

    const messageConfig = { ...JSON.parse(settings), components: ['avatar', 'name', 'message'].map(id => ({ id, enabled: true })),
      placement: { x: 80, y: 80, width: 450, height: 550, scale: 1 },
      popup: { position: 'anchor', x: 50, y: 50, spreadX: 0, spreadY: 0, seconds: 30, width: 260 },
      underbar: { textMode: 'ellipsis', direction: 'ltr', speed: 600, lanes: 1, width: 300 } };
    await load(builder, JSON.stringify(messageConfig));
    assert.equal(await builder.locator('#message-scroll-options').isVisible(), false);
    await builder.locator('#layout').selectOption('underbar');
    assert.match(await builder.locator('#message-mode option').first().textContent(), /1行で省略/);
    await builder.locator('#layout').selectOption('vertical-stack');
    assert.match(await builder.locator('#message-mode option').first().textContent(), /折り返し/);
    await builder.locator('#message-mode').selectOption('scroll');
    assert.equal(await builder.locator('#message-scroll-loop').inputValue(), 'stop');
    const scrollSpeed = builder.locator('#message-scroll-speed');
    await scrollSpeed.fill('100');
    await scrollSpeed.blur();
    const scrollingConfig = JSON.parse(await dump(builder));
    assert.deepEqual(scrollingConfig.messageDisplay, { mode: 'scroll', speed: 100 });
    await fxPage.bringToFront();
    for (const layout of ['vertical-stack', 'popup', 'underbar']) {
      await load(fxPage, JSON.stringify({ ...scrollingConfig, layout }));
      const waitingForEntry = await fxPage.evaluate(layout => {
        window.callbacks.clear();
        window.callbacks.comments(['長いコメントを本文だけ横にスクロールします。'.repeat(12), '短文'].map((comment, i) => ({
          data: { id: `${layout}-scroll-${i}`, name: '視聴者', comment }
        })));
        return [...document.querySelectorAll('.message-scroll-track')].every(track => !track.getAnimations().length);
      }, layout);
      assert.ok(waitingForEntry);
      const track = fxPage.locator('.message-scroll-track').filter({ hasText: '長いコメント' });
      assert.equal(await track.count(), 1, layout);
      // 共有コンテキストでは既存の退場テストが時計を停止している。
      if (layout === 'underbar') await fxPage.clock.runFor(640);
      await fxPage.waitForFunction(() => [...document.querySelectorAll('.message-scroll-track')].some(el => el.getAnimations().length > 0),
        null, { timeout: 5000 }).catch(error => { throw new Error(`本文スクロールが始まりません（${layout}）`, { cause: error }); });
      if (layout === 'underbar') assert.ok(await track.evaluate(el =>
        el.parentElement.getBoundingClientRect().left >= document.querySelector('#cards').getBoundingClientRect().left));
      assert.deepEqual(await track.evaluate(el => {
        const [animation] = el.getAnimations();
        const distance = el.offsetWidth - el.parentElement.clientWidth;
        const { duration, delay } = animation.effect.getTiming();
        animation.finish();
        return [Math.abs(duration - 10 * distance) < .01, delay, new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 === -distance];
      }), [true, 750, true]);
      assert.equal(await fxPage.locator('.message-scroll-track').filter({ hasText: '短文' }).evaluate(el => el.getAnimations().length), 0);
    }
    await builder.locator('#message-scroll-loop').selectOption('loop');
    const loopSettings = await dump(builder);
    assert.equal(JSON.parse(loopSettings).messageDisplay.loop, true);
    await fxPage.bringToFront();
    await load(fxPage, loopSettings);
    assert.equal(await fxPage.locator('#message-scroll-loop').inputValue(), 'loop');
    const loopTrack = fxPage.locator('.message-scroll-track').filter({ hasText: '長いコメント' });
    await fxPage.waitForFunction(() => [...document.querySelectorAll('.message-scroll-track')].some(el => el.getAnimations().length > 0));
    assert.deepEqual(await loopTrack.evaluate(el => {
      const [animation] = el.getAnimations();
      const distance = el.offsetWidth - el.parentElement.clientWidth;
      const { duration, iterations } = animation.effect.getTiming();
      animation.pause();
      const translateAt = time => {
        animation.currentTime = time;
        return new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
      };
      return [iterations === Infinity, Math.abs(duration - 10 * distance - 1500) < .01,
        translateAt(400), translateAt(duration - 300) === -distance, translateAt(duration + 400)];
    }), [true, true, 0, true, 0]);
    await selectObs(fxPage, 'message-mode', 'wrap');
    assert.equal(await fxPage.locator('.message-scroll-track').count(), 0);

    const publicCatalog = 'https://umetana.github.io/vct-v4-catalog/';
    const thumbnailUrl = publicCatalog + 'thumbnails/neon.webp';
    const thumbnailImage = Buffer.from('UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoBAAEAAgA0JaACdLoB+AADsAD+8MQL/yC5YXXI1/8gP+QH/ID/+PIAAAA=', 'base64');
    let catalogOffline = true;
    let presetUnavailable = true;
    await builder.route(publicCatalog + '**', route => {
      if (catalogOffline) return route.abort();
      if (route.request().url() === thumbnailUrl) return route.fulfill({ contentType: 'image/webp', body: thumbnailImage });
      if (route.request().url().endsWith('/catalog.json')) return route.fulfill({ json: {
        catalogVersion: 1, presets: [
          { id: 'neon', layout: 'vertical-stack', aiAssets: true, thumbnail: 'thumbnails/neon.webp', name: '公開ネオン', description: '公開作例', minVersion: '4.0.0-dev.4', path: 'presets/neon.json' },
          { id: 'neon', name: '重複ネオン', description: '重複した項目', minVersion: '4.0.0-dev.4', path: 'presets/neon.json' },
          { id: 'sakura', name: '新版の桜', description: '新版の作例', minVersion: '5.0.0', path: 'presets/sakura.json' },
          { id: 'future', name: '新版限定', description: '新版の作例', minVersion: '5.0.0', path: 'presets/future.json' },
          { id: 'holiday', event: 'クリスマス', layout: 'underbar', name: 'イベント作例', description: 'イベント向けの作例', minVersion: '4.0.0-dev.14', path: 'presets/holiday.json' }
        ]
      } });
      if (presetUnavailable) return route.fulfill({ status: 404 });
      return route.fulfill({ contentType: 'application/json', body: neonPresetJson });
    });
    await openPicker();
    await builder.locator('#load-catalog').click();
    await builder.getByText('公開カタログを読み込めませんでした。同梱プリセットは引き続き使えます。').waitFor();
    assert.ok(await picker.getByRole('button', { name: /桜の台紙/ }).isEnabled());
    catalogOffline = false;
    await builder.locator('#load-catalog').click();
    await builder.getByText('公開カタログから3件を読み込みました。').waitFor();
    const loadedThumbnail = picker.locator('.preset-thumbnail.is-loaded');
    await loadedThumbnail.waitFor();
    assert.equal(await loadedThumbnail.getAttribute('src'), thumbnailUrl);
    assert.ok(await picker.getByRole('button', { name: /新版限定/ }).isDisabled());
    assert.equal(await picker.getByRole('button', { name: /ネオンの台紙|重複ネオン|新版の桜/ }).count(), 0);
    assert.ok(await picker.getByRole('button', { name: /桜の台紙/ }).isEnabled());
    const filters = picker.getByRole('group', { name: '表示方式で絞り込む' });
    const events = picker.getByRole('region', { name: 'イベント向け' });
    assert.ok(await events.getByRole('button', { name: /イベント作例 クリスマス/ }).isEnabled());
    await filters.getByRole('button', { name: 'Underbar' }).click();
    assert.equal(await picker.getByRole('button', { name: /公開ネオン/ }).count(), 0);
    assert.equal(await picker.getByRole('button', { name: /Underbar グラス/ }).count(), 1);
    await filters.getByRole('button', { name: 'ポップアップ' }).click();
    assert.ok(await picker.getByRole('button', { name: /短冊コメント/ }).isEnabled());
    assert.equal(await events.count(), 0);
    await filters.getByRole('button', { name: '縦積み' }).click();
    assert.equal(await filters.getByRole('button', { name: '縦積み' }).getAttribute('aria-pressed'), 'true');
    assert.equal(await picker.getByRole('button', { name: /新版限定/ }).count(), 0);
    await picker.getByRole('button', { name: /公開ネオン AI画像素材/ }).click();
    await builder.getByText('「公開ネオン」の設定を読み込めませんでした。同梱版を選べます。').waitFor();
    assert.ok(await picker.getByRole('button', { name: /ネオンの台紙/ }).isEnabled());
    assert.equal(await picker.getByRole('button', { name: /公開ネオン/ }).count(), 0);
    presetUnavailable = false;
    await builder.locator('#load-catalog').click();
    await picker.getByRole('button', { name: /公開ネオン/ }).click();
    await picker.waitFor({ state: 'hidden' });
    assert.deepEqual(JSON.parse(await builderJson.inputValue()), JSON.parse(neonPresetJson));

    const catalogObs = await context.newPage();
    let obsCatalogRequests = 0;
    await catalogObs.route(publicCatalog + '**', route => {
      if (route.request().url() === thumbnailUrl) return route.fulfill({ status: 404 });
      obsCatalogRequests++;
      if (catalogOffline) return route.abort();
      if (route.request().url().endsWith('/catalog.json')) return route.fulfill({ json: {
        catalogVersion: 1, presets: [
          { id: 'neon', layout: 'vertical-stack', thumbnail: 'thumbnails/neon.webp', name: '公開ネオン', description: '公開作例', minVersion: '4.0.0-dev.4', path: 'presets/neon.json' }
        ]
      } });
      return route.fulfill({ contentType: 'application/json', body: neonPresetJson });
    });
    await catalogObs.goto(url('index.html') + '?profile=direct-catalog');
    assert.equal(obsCatalogRequests, 0);
    await catalogObs.locator('#launcher').click();
    const obsPicker = catalogObs.getByRole('dialog', { name: '公開プリセット' });
    const obsPresetButton = catalogObs.getByRole('button', { name: '公開プリセットを選ぶ' });
    await obsPresetButton.click();
    assert.ok((await obsPicker.boundingBox()).width > 1000);
    assert.equal(await obsPicker.locator('#online-preset-list').evaluate(el =>
      getComputedStyle(el).gridTemplateColumns.split(' ').length), 5);
    const obsFilters = obsPicker.getByRole('group', { name: '表示方式で絞り込む' });
    await obsFilters.getByRole('button', { name: 'Underbar' }).click();
    await obsPicker.getByText('この表示方式のプリセットはありません。').waitFor();
    await obsFilters.getByRole('button', { name: '縦積み' }).click();
    const failedThumbnail = obsPicker.locator('.preset-thumbnail');
    await failedThumbnail.waitFor();
    assert.equal(await failedThumbnail.evaluate(el => getComputedStyle(el).opacity), '0');
    await obsPicker.getByRole('button', { name: /公開ネオン/ }).click();
    await obsPicker.waitFor({ state: 'hidden' });
    assert.equal(obsCatalogRequests, 2);
    assert.equal(await catalogObs.locator('.comment-area-backdrop').isVisible(), true);
    assert.equal(await catalogObs.locator('#cards .card').count(), 0);
    const savedCatalog = () => catalogObs.evaluate(() => localStorage.getItem('vct-comment-v4:' + location.pathname + location.search));
    assert.equal(await savedCatalog(), null);
    await catalogObs.locator('#save').click();
    assert.deepEqual(JSON.parse(await savedCatalog()), JSON.parse(neonPresetJson));
    catalogOffline = true;
    await catalogObs.reload();
    assert.equal(await catalogObs.locator('.comment-area-backdrop').isVisible(), true);
    assert.equal(obsCatalogRequests, 2);
    await catalogObs.locator('#launcher').click();
    await obsPresetButton.click();
    await obsPicker.getByText('公開カタログを読み込めませんでした。設定は現在のままです。').waitFor();
    await obsPicker.getByRole('button', { name: '閉じる' }).click();
    assert.deepEqual(JSON.parse(await dump(catalogObs)), JSON.parse(neonPresetJson));

    await catalogObs.setViewportSize({ width: 960, height: 540 });
    const obsEditFrame = catalogObs.locator('.placement-frame');
    const obsOrigin = catalogObs.locator('.popup-origin');
    const obsGuide = catalogObs.locator('.underbar-guide');
    async function dragObs(x, y, dx, dy) {
      await catalogObs.mouse.move(x, y);
      await catalogObs.mouse.down();
      await catalogObs.mouse.move(x + dx, y + dy);
      await catalogObs.mouse.up();
    }
    await catalogObs.locator('#edit-area').check();
    const editRect = await obsEditFrame.boundingBox();
    await dragObs(editRect.x + 50, editRect.y + 50, 20, 15);
    assert.equal(await catalogObs.locator('#pos-x').inputValue(), '136');
    assert.equal(await catalogObs.locator('#pos-y').inputValue(), '138');
    const cornerRect = await obsEditFrame.locator('[data-resize-corner="se"]').boundingBox();
    await dragObs(cornerRect.x + 5, cornerRect.y + 5, 12, -25);
    assert.equal(await catalogObs.locator('#pos-width').inputValue(), '536');
    assert.equal(await catalogObs.locator('#pos-height').inputValue(), '800');
    await catalogObs.mouse.move(editRect.x + 75, editRect.y + 75);
    await catalogObs.mouse.wheel(0, -100);
    await catalogObs.waitForFunction(() => document.querySelector('#pos-scale').value === '1.05');
    await catalogObs.getByRole('button', { name: '閉じる', exact: true }).click();
    assert.equal(await obsEditFrame.isVisible(), false);
    await catalogObs.locator('#launcher').click();
    assert.equal(await catalogObs.locator('#edit-area').isChecked(), false);

    await selectObs(catalogObs, 'layout', 'popup');
    await selectObs(catalogObs, 'popup-position', 'anchor');
    await catalogObs.locator('#edit-popup').check();
    const originRect = await obsOrigin.boundingBox();
    const popupRect = await catalogObs.locator('#cards').boundingBox();
    await dragObs(originRect.x + originRect.width / 2, originRect.y + originRect.height / 2, popupRect.width / 10, 0);
    assert.equal(await catalogObs.locator('#popup-x').inputValue(), '60');
    await selectObs(catalogObs, 'layout', 'underbar');
    assert.equal(await obsOrigin.isVisible(), false);
    await catalogObs.locator('#edit-underbar').check();
    const laneRect = await obsGuide.locator('div').first().boundingBox();
    await dragObs(laneRect.x + 40, laneRect.y + laneRect.height / 2, 0, -40);
    assert.equal(await catalogObs.locator('#underbar-bottom').inputValue(), '108');
    await catalogObs.locator('#save').click();
    await catalogObs.reload();
    assert.equal(await obsGuide.isVisible(), false);
    await catalogObs.locator('#launcher').click();
    assert.equal(await catalogObs.locator('#underbar-bottom').inputValue(), '108');

    const artUrl = publicCatalog + 'assets/board-test.svg';
    const cornerUrl = publicCatalog + 'assets/corner-test.svg';
    const missingArt = publicCatalog + 'assets/missing.svg';
    for (const page of [builder, catalogObs]) {
      await page.route('**/assets/*-test.svg', route => route.fulfill({ contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150"><rect width="100" height="150" fill="navy"/></svg>' }));
      await page.route(missingArt, route => route.fulfill({ status: 404 }));
    }
    const artSettings = JSON.parse(neonPresetJson);
    Object.assign(artSettings.areaStyle, { image: artUrl, imageFit: 'cover', imageOpacity: 74, imageX: 30,
      topLeftImage: cornerUrl, bottomRightImage: missingArt });
    await load(builder, JSON.stringify(artSettings));
    await builder.locator('.area-art img:not([hidden])').waitFor();
    const photo = builder.locator('.area-art img');
    assert.deepEqual(await photo.evaluate(el => [getComputedStyle(el).objectFit,
      getComputedStyle(el).objectPosition, getComputedStyle(el.closest('.area-art')).opacity]), ['cover', '30% 50%', '0.74']);
    await builder.locator('.area-ornament[data-corner="topLeft"] img').waitFor();
    await builder.locator('.area-ornament[data-corner="bottomRight"] span').waitFor();
    await builder.getByText('台紙の画像', { exact: true }).click();
    await builder.locator('#area-style-imageFit').selectOption('slice');
    assert.equal(await builder.locator('#area-style-imageScale').isVisible(), false);
    await builder.locator('#area-style-imageSlice').fill('20');
    await builder.locator('#area-style-imageSlice').blur();
    await load(catalogObs, await dump(builder));
    await catalogObs.locator('.area-art img:not([hidden])').waitFor({ state: 'attached' });
    assert.deepEqual(await catalogObs.locator('.area-art-frame').evaluate(el => {
      const style = getComputedStyle(el, '::before');
      return [style.borderImageSlice, style.borderImageWidth];
    }), ['20 fill', '24px']);
    artSettings.areaStyle.image = missingArt;
    await load(catalogObs, JSON.stringify(artSettings));
    assert.equal(await catalogObs.locator('.area-art img').isVisible(), false);
    assert.match(await catalogObs.locator('.comment-area-backdrop').evaluate(el => getComputedStyle(el).backgroundImage), /linear-gradient/);

    artSettings.cardStyle = { ...artSettings.cardStyle, image: artUrl, imageFit: 'contain', imageOpacity: 62, imageX: 90 };
    await load(builder, JSON.stringify(artSettings));
    await builder.getByText('カードの背景画像', { exact: true }).click();
    assert.equal(await builder.locator('#card-style-imageFit').inputValue(), 'contain');
    await builder.locator('#card-style-imageFit').selectOption('stretch');
    const cardArtJson = await dump(builder);
    for (const layout of ['vertical-stack', 'popup', 'underbar']) {
      await load(catalogObs, JSON.stringify({ ...JSON.parse(cardArtJson), layout }));
      await catalogObs.evaluate(() => window.callbacks.clear());
      await catalogObs.locator('#sample').click();
      assert.deepEqual(await catalogObs.locator('#cards .card').evaluate(el => {
        const art = getComputedStyle(el, '::before');
        return [art.backgroundImage.includes('board-test.svg'), art.backgroundSize, art.backgroundPosition, art.opacity];
      }), [true, '100% 100%', '90% 50%', '0.62']);
    }
    const pool = [artUrl, cornerUrl, publicCatalog + 'assets/third-test.svg', publicCatalog + 'assets/fourth-test.svg'];
    const candidateField = builder.locator('#card-style-images');
    await candidateField.fill(pool.join('\n'));
    await candidateField.blur();
    const randomArtJson = await dump(builder);
    assert.deepEqual(JSON.parse(randomArtJson).cardStyle.images, pool);
    await load(catalogObs, randomArtJson);
    await catalogObs.evaluate(() => {
      window.callbacks.clear();
      const random = Math.random;
      try {
        for (const value of [.1, .3, .6, .9]) {
          Math.random = () => value;
          document.querySelector('#sample').click();
        }
      } finally {
        Math.random = random;
      }
    });
    const selectedArt = () => catalogObs.locator('#cards .card').evaluateAll(els =>
      els.map(el => getComputedStyle(el, '::before').backgroundImage));
    const selected = await selectedArt();
    assert.deepEqual(selected, [...pool].reverse().map(url => 'url("' + url + '")'));
    await size(catalogObs, '31');
    assert.deepEqual(await selectedArt(), selected);
    await load(catalogObs, JSON.stringify({
      ...JSON.parse(randomArtJson), cardStyle: { ...JSON.parse(randomArtJson).cardStyle, images: [cornerUrl] }
    }));
    assert.deepEqual(await selectedArt(), selected);
    await catalogObs.locator('#sample').click();
    assert.equal((await selectedArt())[0], 'url("' + cornerUrl + '")');
    await candidateField.fill('');
    await candidateField.blur();
    assert.equal(JSON.parse(await dump(builder)).cardStyle.images, undefined);
    await load(catalogObs, neonPresetJson);
    assert.equal(await catalogObs.locator('#stage').evaluate(el => el.classList.contains('has-card-image')), false);

    await builder.bringToFront();
    await size(builder, '32');
    await builder.locator('#save').click();
    await size(builder, '39');
    const mySettingsTrigger = builder.getByRole('button', { name: 'マイ設定', exact: true });
    await mySettingsTrigger.click();
    const mySettings = builder.getByRole('dialog', { name: 'マイ設定' });
    const slots = mySettings.getByRole('listitem');
    const slotName = mySettings.getByLabel('設定名');
    assert.equal(await slots.count(), 5);
    for (const [index, name] of ['雑談用', '企画用', 'イベント用', '横流し用', '予備'].entries()) {
      await slots.nth(index).getByRole('button', { name: '今の設定を保存' }).click();
      await slotName.fill(name);
      await mySettings.getByRole('button', { name: '保存する', exact: true }).click();
      assert.match(await slots.nth(index).textContent(), new RegExp(name));
    }
    assert.equal(await mySettings.getByRole('button', { name: '今の設定を保存' }).count(), 0);
    await mySettings.getByRole('button', { name: '閉じる', exact: true }).click();
    await builder.reload();
    assert.equal(await builder.locator('#size').inputValue(), '32');
    await mySettingsTrigger.click();
    await slots.first().getByRole('button', { name: '呼び出す' }).click();
    assert.equal(await builder.locator('#size').inputValue(), '39');
    assert.equal(JSON.parse(await builder.locator('#json').inputValue()).fontSize, 39);
    await size(builder, '41');
    await mySettingsTrigger.click();
    await slots.first().getByRole('button', { name: '上書き', exact: true }).click();
    assert.match(await mySettings.locator('#my-settings-action').textContent(), /雑談用/);
    await slotName.fill('夜の雑談');
    await mySettings.getByRole('button', { name: '上書きする' }).click();
    await slots.first().getByRole('button', { name: '削除', exact: true }).click();
    await mySettings.getByRole('button', { name: 'キャンセル' }).click();
    assert.match(await slots.first().textContent(), /夜の雑談/);
    assert.equal(await catalogObs.locator('#open-my-settings').count(), 0);
    await slots.first().getByRole('button', { name: '呼び出す' }).click();
    assert.equal(JSON.parse(await builder.locator('#json').inputValue()).fontSize, 41);
    await mySettingsTrigger.click();
    await slots.first().getByRole('button', { name: '削除', exact: true }).click();
    await mySettings.getByRole('button', { name: '削除する' }).click();
    assert.ok(await slots.first().getByRole('button', { name: '今の設定を保存' }).isEnabled());
    // モーション表示は両入口で共通の設定を使い、重なりと退場を制御する。
    const motionBuilder = await context.newPage();
    await motionBuilder.goto(url('builder.html') + '?profile=fall-test');
    await motionBuilder.locator('#layout').selectOption('motion');
    for (const [key, value] of Object.entries({ x: 40, y: -50, spreadX: 20, spreadY: 40, speed: 400 })) {
      await motionBuilder.locator('#motion-' + key).fill(String(value));
      await motionBuilder.locator('#motion-' + key).blur();
    }
    const motionConfig = JSON.parse(await dump(motionBuilder));
    assert.deepEqual(motionConfig.motion, { x: 40, y: -50, spreadX: 20, spreadY: 40, speed: 400 });

    const motionObs = await context.newPage();
    await motionObs.goto(url('index.html') + '?profile=fall-test');
    await motionObs.locator('#launcher').click();
    await motionObs.clock.install();
    await load(motionObs, JSON.stringify(motionConfig));
    assert.equal(await motionObs.locator('#motion-speed').inputValue(), '400');
    const motionCards = motionObs.locator('#cards.fall > .card');
    async function sendFall(randomValues) {
      await motionObs.evaluate(values => {
        const original = Math.random;
        try {
          Math.random = () => values.shift() ?? .5;
          document.querySelector('#sample').click();
        } finally { Math.random = original; }
      }, randomValues);
    }
    const boxes = () => motionCards.evaluateAll(elements => elements.map(el => {
      const rect = el.getBoundingClientRect();
      return { center: (rect.left + rect.right) / 2, top: rect.top, bottom: rect.bottom };
    }));
    await sendFall([.25, .25]);
    await sendFall([.25, .75]);
    const beforeFall = (await boxes()).sort((a, b) => a.top - b.top);
    assert.equal(beforeFall.length, 2);
    assert.ok(beforeFall.every(box => Math.abs(box.center - 576) < .1 && box.bottom <= 0));
    assert.ok(Math.abs(beforeFall[1].bottom - (-70)) < 10);
    assert.ok(beforeFall[1].top - beforeFall[0].bottom >= 11);
    await motionObs.clock.runFor(500);
    const afterFall = (await boxes()).sort((a, b) => a.top - b.top);
    assert.ok(Math.abs(afterFall[1].top - beforeFall[1].top - 200) < 20);
    assert.equal(afterFall[1].center, beforeFall[1].center);
    assert.ok(afterFall[1].top - afterFall[0].bottom >= 11);
    await motionObs.clock.runFor(5000);
    assert.equal(await motionCards.count(), 0);
    await load(motionObs, JSON.stringify({ ...motionConfig, layout: 'vertical-stack' }));
    assert.equal(await motionObs.locator('#cards .card').count(), 0);
    await load(motionObs, JSON.stringify(motionConfig));
    await sendFall([.75, .75]);
    assert.ok(Math.abs((await boxes())[0].center - 960) < .1);
    assert.ok(Math.abs((await boxes())[0].bottom - (-30)) < 10);
    await motionObs.evaluate(() => window.callbacks.clear());
    await motionObs.clock.runFor(5000);
    assert.equal(await motionCards.count(), 0);
    await motionBuilder.locator('#motion-fall').selectOption('sway');
    await motionBuilder.locator('#motion-swayWidth').fill('70');
    await motionBuilder.locator('#motion-swayWidth').blur();
    const swayConfig = JSON.parse(await dump(motionBuilder));
    assert.equal(swayConfig.motion.fall, 'sway');
    assert.equal(swayConfig.motion.swayWidth, 70);
    Object.assign(swayConfig.motion, { x: 50, y: 0, spreadX: 25, spreadY: 0, speed: 200 });
    await load(motionObs, JSON.stringify(swayConfig));
    await sendFall([.25, .5]);
    await sendFall([.75, .5]);
    const initialSway = (await boxes()).sort((a, b) => a.center - b.center);
    // 中心が480px離れていても、揺れ幅を含めると重なるので縦の間隔を取る。
    assert.ok(initialSway[0].top - initialSway[1].bottom >= 11);
    await motionObs.clock.runFor(750);
    const rightSway = (await boxes()).sort((a, b) => a.center - b.center);
    assert.ok(rightSway[0].center - initialSway[0].center > 65);
    assert.ok(rightSway[0].top - rightSway[1].bottom >= 11);
    await motionObs.clock.runFor(1500);
    const leftSway = (await boxes()).sort((a, b) => a.center - b.center);
    assert.ok(leftSway[0].center - initialSway[0].center < -65);
    await motionObs.clock.runFor(7000);
    assert.equal(await motionCards.count(), 0);
    await motionBuilder.locator('#motion-fall').selectOption('meteor');
    await motionBuilder.locator('#motion-fallAngle').fill('35');
    await motionBuilder.locator('#motion-fallAngle').blur();
    await motionBuilder.locator('#motion-cardAngle').fill('-12');
    await motionBuilder.locator('#motion-cardAngle').blur();
    const meteor = JSON.parse(await dump(motionBuilder));
    assert.equal(meteor.motion.fall, 'meteor');
    assert.equal(meteor.motion.fallAngle, 35);
    assert.equal(meteor.motion.cardAngle, -12);
    for (const direction of [1, -1]) {
      Object.assign(meteor.motion, { x: 50, y: 0, spreadX: 0, spreadY: 0, speed: 400, fallAngle: 35 * direction });
      await load(motionObs, JSON.stringify(meteor));
      await sendFall([.5, .5]);
      const start = (await boxes())[0];
      assert.ok(start.bottom <= .1);
      assert.match(await motionCards.first().evaluate(el => el.style.transform), /rotate\(-12deg\)/);
      await motionObs.clock.runFor(1000);
      const end = (await boxes())[0];
      assert.ok(Math.abs((end.center - start.center) / (end.top - start.top) - Math.tan(35 * Math.PI / 180) * direction) < .01);
      await motionObs.clock.runFor(2700);
      assert.equal(await motionCards.count(), 0);
    }
    await motionBuilder.locator('#motion-tail').check();
    const withTail = JSON.parse(await dump(motionBuilder));
    assert.equal(withTail.motion.tail, true);
    Object.assign(withTail.motion, { x: 50, y: 0, spreadX: 0, spreadY: 0, speed: 400, fallAngle: 0, cardAngle: 12 });
    await load(motionObs, JSON.stringify(withTail));
    await sendFall([.5, .5]);
    const tail = motionCards.locator('.meteor-tail');
    assert.equal(await tail.count(), 1);
    assert.equal(await tail.locator('.meteor-tail-particle').count(), 20);
    const emitters = tail.locator('.meteor-tail-emitter');
    const rearPositions = await emitters.evaluateAll(els => els.map(el => [el.offsetLeft, el.offsetTop]));
    assert.ok(Math.max(...rearPositions.map(p => p[0])) - Math.min(...rearPositions.map(p => p[0])) > 100);
    assert.equal(await tail.locator('.meteor-tail-particle').first().evaluate(el => getComputedStyle(el).animationName), 'meteor-tail-particle');
    assert.equal(await tail.evaluate(el => getComputedStyle(el).getPropertyValue('--meteor-tail-angle').trim()), '-12deg');
    const top = (await boxes())[0].top;
    await motionObs.clock.runFor(Math.ceil((1080 - top) / 400 * 1000) + 75);
    assert.equal(await tail.count(), 1);
    await motionObs.clock.runFor(450);
    assert.equal(await motionCards.count(), 0);
    await load(motionObs, JSON.stringify({ ...withTail, motion: { ...withTail.motion, tail: false } }));
    await sendFall([.5, .5]);
    assert.equal(await motionCards.count(), 1);
    assert.equal(await tail.count(), 0);
    await motionObs.evaluate(() => window.callbacks.clear());
    await load(motionObs, JSON.stringify({ ...withTail, motion: { ...withTail.motion, tailStyle: 'entry' } }));
    // 同一の出現位置で連投しても、流星は待機用に上へずらさない。
    await motionObs.evaluate(() => {
      document.querySelector('#sample').click();
      document.querySelector('#sample').click();
    });
    const overlapping = await boxes();
    assert.equal(overlapping.length, 2);
    assert.ok(Math.abs(overlapping[0].top - overlapping[1].top) < .1);
    const entry = tail.first();
    assert.equal(await entry.getAttribute('data-style'), 'entry');
    assert.equal(await entry.locator('.meteor-tail-particle').first().evaluate(el => getComputedStyle(el).animationName), 'meteor-entry-particle');
    const sides = await entry.locator('.meteor-tail-emitter').evaluateAll(els =>
      els.map(el => parseFloat(el.style.getPropertyValue('--particle-side'))));
    assert.ok(sides.some(side => side < 0) && sides.some(side => side > 0));
    assert.ok(sides.some(side => Math.abs(side) < 50));
    for (const tailStyle of ['rear', 'entry']) {
      for (const [tailStrength, count] of [[25, 5], [250, 50]]) {
        await motionObs.evaluate(() => window.callbacks.clear());
        await load(motionObs, JSON.stringify({ ...withTail, motion: { ...withTail.motion, tailStyle, tailStrength } }));
        await sendFall([.5, .5]);
        assert.equal(await tail.locator('.meteor-tail-particle').count(), count);
      }
    }
    await motionBuilder.locator('#motion-fall').selectOption('rise');
    assert.ok(!(await motionBuilder.locator('#motion-y').isVisible()));
    assert.equal(await motionBuilder.locator('#motion-riseY').inputValue(), '82');
    for (const [key, value] of Object.entries({ riseY: 80, riseSpreadY: 10, riseSpeed: 300 })) {
      await motionBuilder.locator('#motion-' + key).fill(String(value));
      await motionBuilder.locator('#motion-' + key).blur();
    }
    const rise = JSON.parse(await dump(motionBuilder));
    assert.equal(rise.motion.fall, 'rise');
    assert.equal(rise.motion.riseSpreadY, 10);
    await motionObs.evaluate(() => window.callbacks.clear());
    await load(motionObs, JSON.stringify(rise));
    assert.equal(await motionObs.locator('#motion-riseSpeed').inputValue(), '300');
    await sendFall([.25, .25]);
    const initialRise = (await boxes())[0];
    assert.ok(Math.abs((initialRise.top + initialRise.bottom) / 2 - 810) < 10);
    await motionObs.clock.runFor(750);
    const floating = (await boxes())[0];
    assert.ok(Math.abs(initialRise.top - floating.top - 225) < 20);
    assert.ok(Math.abs(floating.center - initialRise.center) > 20);
    assert.equal(await motionCards.first().evaluate(el => Number(el.style.opacity)), 1);
    await motionObs.clock.runFor(1600);
    const fading = await motionCards.first().evaluate(el => Number(el.style.opacity));
    assert.ok(fading > 0 && fading < .7);
    await motionObs.clock.runFor(1500);
    assert.equal(await motionCards.count(), 0);
    await motionBuilder.locator('#motion-fall').selectOption('slide');
    assert.equal(await motionBuilder.locator('#motion-slideHold').inputValue(), '1.5');
    await motionBuilder.locator('#motion-slideHold').fill('2.5');
    await motionBuilder.locator('#motion-slideHold').blur();
    const slide = JSON.parse(await dump(motionBuilder));
    assert.equal(slide.motion.slideHold, 2.5);
    for (const direction of ['ltr', 'rtl']) {
      Object.assign(slide.motion, { slideDirection: direction, slideX: 50, slideY: 60, slideSpreadX: 12, slideSpreadY: 10 });
      await load(motionObs, JSON.stringify(slide));
      await sendFall([.25, .25]);
      await sendFall([.25, .25]);
      const entry = await boxes();
      assert.equal(entry.length, 2);
      assert.ok(entry.every(box => direction === 'ltr' ? box.center < 0 : box.center > 1920));
      await motionObs.clock.runFor(800);
      const stop = await boxes();
      assert.ok(stop.every(box => Math.abs(box.center - 844.8) < .5 && Math.abs((box.top + box.bottom) / 2 - 594) < .5));
      await motionObs.clock.runFor(1700);
      assert.deepEqual(await boxes(), stop);
      await motionObs.clock.runFor(650);
      const leave = await boxes();
      assert.ok(leave.every(box => direction === 'ltr' ? box.center > stop[0].center : box.center < stop[0].center));
      await motionObs.clock.runFor(600);
      assert.equal(await motionCards.count(), 0);
    }
    assert.deepEqual(errors, []);
    console.log('成功：設定往復・保存、表示・演出、配置枠ドラッグ、受信分類、Underbarの間隔・退場・切替');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
