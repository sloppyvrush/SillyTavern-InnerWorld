import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRosterPrompt, mergeRoster, buildSystemPrompt, buildUserPrompt, samePerson, extractPersonaAliases, isPersonaMatch, healSplitPersona, namesMatch, cardMatchesChar, isMain, parseRoster, rosterFind, applyAnalysis, emptyState, responseBudget, cleanMeme, memePlain, cleanCharacter, parseAnalysis, carryOwnEdits, mergeSettings, DEFAULT_SETTINGS, TOKENS_MAX, ageFromText, bornFromText, parseBorn, buildPersonaNotePrompt, parsePersonaNote, applyPersonaChoice, PTYPES, TEMPERS, mergeRel, sanitizeLoadedState, safeFace, signed, loreSectionsFor, resetBornOrientChecks, loreText, compactState, buildDreamPrompt, THINKING_MODEL, THINKING_OPTIONS, includeBodyWithThinking, extractJson, classifyError, charAge, isMinor, isKinPlatonically, shouldSkipLife, shouldSkipAttraction, thinkingBodyFor, mergeTraits, mergeDream, mergeCharacter, memeRule, mergeGoals, MAX_GOALS, pickMemeFormats, buildMemePrompt, MEME_ALIAS, buildWishesPrompt, buildRewardsPrompt, parseRewards, buyReward, buildInjection, buildAttrInjection, buildBuyInjection, responseTemplate, infertileFromText, cleanLife, lifeText, lifeEmpty, MEME_DEFS, hasPropheticGift, propheticChance, rollPropheticDream, attachProphecyBuff, buildProphecyInjection, decayState, cancelReward, cleanNightDream, declineName, prepO, prepS, proseName, genderOf, trimProse, cleanKeepsakeDesc } from '../src/core.js';
import { logInfo, logWarn, logError, getLogs, getLogStats, clearLogs, formatLogText, redactString, sanitizeData } from '../src/logger.js';
import { renderSettingsForm, settingsSchema, applySettingChange } from '../src/settings-ui.js';
import { memeBody, memePost, rumorBody, rumorCard, achIcon, renderPanel, renderHeader, layoutBlocks, renderCharacter, renderNpcList, renderClock, renderTabs, renderInfobarHtml, buffNotes, renderShop, renderToast, nightCard, renderFab, setMemeContext, resolveMemeAvatar } from '../src/render.js';
import { normCalendar, fmtDate, fmtTime, parseCalendarAnswer, sceneTimeFix, parseClockCommand, monthGrid, partOfDay, MONTHS_RU, findSkip, atHour, applySkip, buildCustomCalendar, advance, findStamp, guessStep, clockInjection } from '../src/clock.js';
import { baseUrl, rejectedParamsFromError, rejectedParamFromError, rejectedParamCacheKey, rememberRejectedParam, clearRejectedParamCache, stripRejectedParams, geminiThinkingConfig, chatRequest } from '../src/api.js';
import { THEMES, THEME_IDS, THEME_CARDS, THEME_SWATCHES, validTheme, themeLabels, themeFontUrls, icon, pictIcon, setIconTheme, currencyWord } from '../src/themes.js';
import { ACH_ICON_MEANING, TIER_SIMS_PTS, TIER_ACH_PTS, cleanKeepsakes, sameKeepsake, obtainedKeepsakeTitles, hasObtainedKeepsake, recordObtainedKeepsake, purgeObtainedFromShops } from '../src/showcase.js';
import { cleanArt, buildArtPrompt } from '../src/core.js';
import { ICQ_PICT } from '../src/icq-smiles.js';
import { PATTERNS, SOUND_TEST_ITEMS } from '../src/sound.js';
import { POSE_TO_TPL, poseTemplateOf } from '../src/meme-templates.js';

let n = 0;
function test(name, fn) {
    fn();
    n++;
}
async function testAsync(name, fn) {
    await fn();
    n++;
}

// 1. Логгер: скрытие секретов и базовые операции
test('logger: redactString скрывает ключи, токены и пароли в URL', () => {
    assert.equal(redactString('Authorization: Bearer secret_tok_123456'), 'Authorization: [СКРЫТО]');
    assert.equal(redactString('key=sk-1234567890abcdef12345'), 'key=[СКРЫТО]');
    assert.equal(redactString('key=AIzaSyA123456789012345678901'), 'key=[СКРЫТО]');
    assert.equal(redactString('https://admin:mysecret@139.100.239.18:8000/'), 'https://[СКРЫТО]@139.100.239.18:8000/');
});

test('logger: sanitizeData скрывает поля apiKey/password/token в объектах', () => {
    const clean = sanitizeData({
        model: 'gemini-3.1-pro',
        apiKey: 'sk-supersecret123456789',
        nested: { password: '123', token: 'abc', ok: 'yes' },
    });
    assert.equal(clean.model, 'gemini-3.1-pro');
    assert.equal(clean.apiKey, '[СКРЫТО]');
    assert.equal(clean.nested.password, '[СКРЫТО]');
    assert.equal(clean.nested.token, '[СКРЫТО]');
    assert.equal(clean.nested.ok, 'yes');
});

test('logger: запись, статистика, экспорт и очистка', () => {
    clearLogs();
    logInfo('lore', 'Старт разбора', { apiKey: 'sk-should-be-hidden-12345', sources: ['card'] });
    logWarn('lore', 'Предупреждение');
    logError('analyze', 'Ошибка сети', { err: new Error('500 fail') });
    const st = getLogStats();
    assert.equal(st.total, 3);
    assert.equal(st.errors, 1);
    assert.equal(st.warns, 1);
    const txt = formatLogText({ version: '1.0.0', apiKey: 'secret' });
    assert.ok(txt.includes('Старт разбора'));
    assert.ok(txt.includes('Ошибка сети'));
    assert.ok(!txt.includes('sk-should-be-hidden'));
    assert.ok(!txt.includes('"secret"'));
    assert.ok(txt.includes('[СКРЫТО]'));
    clearLogs();
    assert.equal(getLogs().length, 0);
});

// 2. Баг мультибота / НПС из лорбука персоны
test('buildRosterPrompt: обычный бот запрещает мультибот и людей из лорбука персоны в main', () => {
    const { system } = buildRosterPrompt([{ title: 'Карточка: Витя', text: 'x' }], 'Ева', 'русском', { multi: false, botName: 'Витя' });
    assert.ok(system.includes('НЕ мультибот'));
    assert.ok(system.includes('максимум 1 имя'));
    assert.ok(system.includes('лорбука персоны игрока'));
});

test('buildRosterPrompt: onlyPersona требует пустой main []', () => {
    const { system } = buildRosterPrompt([{ title: 'Лорбук персоны игрока: Ева', text: 'x' }], 'Ева', 'русском', { multi: false, botName: 'Витя', onlyPersona: true });
    assert.ok(system.includes('пустой массив []'));
});

test('mergeRoster: в обычном боте не добавляет лишнего main из fresh', () => {
    const old = { main: ['Витя'], npc: [] };
    const fresh = { main: ['Витя', 'Подруга из лорбука персоны'], npc: [{ name: 'Лёша' }] };
    const mSingle = mergeRoster(old, fresh, { multi: false });
    assert.deepEqual(mSingle.main, ['Витя']);
    assert.equal(mSingle.npc.length, 1);

    const mMulti = mergeRoster(old, fresh, { multi: true });
    assert.deepEqual(mMulti.main, ['Витя', 'Подруга из лорбука персоны']);
});

// 3. Выборочный разбор
test('buildSystemPrompt: onlyPersona исключает бота', () => {
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, {
        botName: 'Витя',
        userName: 'Ева',
        trackNames: ['Витя'],
        trackPersona: true,
        onlyPersona: true,
        onlyPersonaHasBooks: false,
    });
    assert.ok(sys.includes('ТОЛЬКО ПЕРСОНЫ ИГРОКА (Ева)'));
    assert.ok(sys.includes('Главного персонажа карточки (Витя) и других героев НЕ разбирай'));
});

// 4. Вкладка «Лог ошибок» в настройках
test('settingsSchema: вкладка «Лог ошибок» стоит сразу после «Инфоблок»', () => {
    const ids = settingsSchema({}).map(s => s.id);
    const ibIdx = ids.indexOf('infobar');
    const logIdx = ids.indexOf('log');
    assert.ok(ibIdx >= 0);
    assert.equal(logIdx, ibIdx + 1);

    const htmlDiary = renderSettingsForm(DEFAULT_SETTINGS, { variant: 'diary' });
    assert.ok(htmlDiary.includes('Лог ошибок'));
    assert.ok(htmlDiary.includes('data-iw-action="downloadLog"'));
    assert.ok(htmlDiary.includes('data-iw-action="copyLog"'));
    assert.ok(htmlDiary.includes('data-iw-action="clearLog"'));

    const htmlSt = renderSettingsForm(DEFAULT_SETTINGS, { variant: 'st' });
    assert.ok(htmlSt.includes('Лог ошибок'));
    assert.ok(htmlSt.includes('data-iw-action="downloadLog"'));
});

// 5. Персона не путается с созвучным псевдонимом НПС (Diana vs Даня) + цвет Слоппи в Аське
test('samePerson: Diana совпадает с Diana Rakitina, но НЕ с Даня', () => {
    assert.equal(samePerson('Diana', 'Diana'), true);
    assert.equal(samePerson('Diana Rakitina', 'Diana'), true);
    assert.equal(samePerson('Даня', 'Diana'), false);
});

test('ui.css: в теме Аськи задан контрастный цвет для .iw-sign-nick', () => {
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(css.includes('.iw-panel.iw-theme-icq .iw-sign-nick'));
    assert.ok(css.includes('.iw-panel.iw-theme-icq.iw-dark .iw-sign-nick'));
});

// 6. Склейка дубликатов НПС на английском и русском
test('namesMatch: склеивает EN/RU пары (Hawk/Хоук, Yasen/Ясень, Wyatt/Уайатт) и не путает родственников', () => {
    assert.equal(namesMatch('Irina Hawk', 'Ирина Хоук'), true);
    assert.equal(namesMatch('Daniel Hawk', 'Дэниэл Хоук'), true);
    assert.equal(namesMatch('Dmitry Yasen', 'Дмитрий Ясень'), true);
    assert.equal(namesMatch('Wyatt Hawk', 'Уайатт Хоук'), true);
    assert.equal(namesMatch('Lev Morozov', 'Лев Морозов'), true);
    assert.equal(namesMatch('Ирина Хоук', 'Дэниэл Хоук'), false);
});

test('parseRoster и applyAnalysis: не создают дубликаты одного НПС на EN и RU', () => {
    const ros = parseRoster(JSON.stringify({
        main: ['Wyatt Hawk'],
        npc: [
            { name: 'Lev Morozov', who: 'друг' },
            { name: 'Лев Морозов', who: 'друг' },
            { name: 'Irina Hawk', who: 'мать' },
            { name: 'Ирина Хоук', who: 'мать' },
        ],
    }), 'Diana');
    assert.equal(ros.npc.length, 2);

    const { state } = applyAnalysis(emptyState(), [
        { name: 'Wyatt Hawk', mood: 'спокоен' },
        { name: 'Lev Morozov', mood: 'весел' },
        { name: 'Лев Морозов', mood: 'весел' },
        { name: 'Irina Hawk', mood: 'строга' },
        { name: 'Ирина Хоук', mood: 'строга' },
    ], DEFAULT_SETTINGS.modules, { userName: 'Diana', mains: ['Wyatt Hawk'], maxChars: 10 });
    assert.equal(state.order.length, 3);
});

// 7. Мемы (.iw-mr-row без white-space: nowrap), удаление неразобранных НПС и запрет выдумывать фамилии
test('ui.css: .iw-mr-row b переносит длинный текст и не сплющивает левую колонку', () => {
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    const rowB = css.match(/\.iw-mr-row b\s*\{[^}]*\}/);
    assert.ok(rowB && rowB[0].includes('white-space: normal') && rowB[0].includes('max-width:'));
});

test('render.js и core.js: у неразобранных НПС есть крестик удаления, а промпт запрещает выдумывать фамилии', () => {
    const renderSrc = fs.readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
    const seenBlock = renderSrc.slice(renderSrc.indexOf('for (const e of seenOnly)'), renderSrc.indexOf('const unknownTiles'));
    assert.ok((seenBlock.match(/data-iw-npcx=/g) || []).length >= 2);
    const { system } = buildRosterPrompt([{ title: 'Карточка: Витя', text: 'x' }], 'Ева');
    assert.ok(system.includes('НИКОГДА не выдумывай'));
});

// 8. Бюджет токенов: высокий budgetCap реально даёт запас для думающих моделей и профилей + cutBoost
test('responseBudget: поднятый budgetCap и профиль получают достаточный запас токенов', () => {
    const prof = { ...DEFAULT_SETTINGS, source: 'custom', apiKind: 'profile', budgetMode: 'auto', budgetCap: 32000 };
    assert.equal(responseBudget(prof, { kind: 'chat', mains: 2, npcs: 1, model: 'google/gemini-3.8-flash' }), 32000);
    const defProf = { ...DEFAULT_SETTINGS, source: 'custom', apiKind: 'profile', budgetMode: 'auto', budgetCap: 16000 };
    assert.ok(responseBudget(defProf, { kind: 'chat', mains: 2, npcs: 1, model: 'google/gemini-3.8-flash' }) >= 12000);
    assert.equal(responseBudget(defProf, { kind: 'chat', mains: 1, npcs: 0, model: 'plain-model', boost: 12000 }), 16000);
});

// 9. Защита от поломок перед релизом: без UTF-8 BOM, валидный manifest.json, совпадение версий, целые CSS-фиксы
test('release integrity: нет UTF-8 BOM, валидный manifest.json и версии совпадают', () => {
    const root = new URL('../', import.meta.url);
    const checkFiles = ['manifest.json', 'index.js', 'style.css', 'ui.css', 'src/core.js', 'src/api.js', 'src/clock.js', 'src/render.js', 'src/settings-ui.js', 'src/logger.js', 'src/themes.js', 'src/sound.js'];
    for (const rel of checkFiles) {
        const buf = fs.readFileSync(new URL(rel, root));
        assert.ok(!(buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF), `Найден UTF-8 BOM в ${rel}`);
    }
    const manifest = JSON.parse(fs.readFileSync(new URL('manifest.json', root), 'utf8'));
    const indexSrc = fs.readFileSync(new URL('index.js', root), 'utf8');
    const m = indexSrc.match(/const VERSION = '([^']+)'/);
    assert.ok(m && m[1] === manifest.version, `Версия в manifest.json (${manifest.version}) != index.js (${m && m[1]})`);
});

test('release integrity: баланс скобок в ui.css/style.css и ключевые CSS-фиксы на месте', () => {
    const root = new URL('../', import.meta.url);
    for (const rel of ['ui.css', 'style.css']) {
        const css = fs.readFileSync(new URL(rel, root), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
        const opens = (css.match(/\{/g) || []).length;
        const closes = (css.match(/\}/g) || []).length;
        assert.equal(opens, closes, `Несовпадение скобок в ${rel}: {=${opens}, }=${closes}`);
    }
    const uiCss = fs.readFileSync(new URL('ui.css', root), 'utf8');
    assert.ok(uiCss.includes('.iw-panel:is(.iw-theme-sims, .iw-theme-vk, .iw-theme-icq)'));
    assert.ok(uiCss.includes('.iw-range-val'));
    assert.ok(uiCss.includes('scrollbar-gutter: stable'));
});

// 10. Мемы не обрываются на 120/160 символах и режутся аккуратно по границе слова
test('cleanMeme: длинные подписи до 320 символов не обрезаются на полуслове', () => {
    const longTop = 'Поставь лайк, если в 2007-м тоже клеила на набережной загадочного челкаря в рваных узкачах: он пафосно кипятил чайник паром от сигареты и читал стихи под дождём';
    const longLine = 'Он отключил все уведомления от свиты, перемазался в золе у топки и молча таскает твою плитку в темноте, пока ты пытаешься вылечить его детскую травму кремом за триста рублей';
    const m = cleanMeme({ format: 'macro', top: longTop, lines: [{ text: longLine }] });
    assert.equal(m.top, longTop);
    assert.equal(m.lines[0].text, longLine);
    const huge = cleanMeme({ format: 'when', top: 'слово '.repeat(80) });
    assert.ok(huge.top.endsWith('…') && huge.top.length <= 320);
});

test('memeBody: в мемах с картинкой рисуется настоящий мем-шаблон вместо стикмена и голых эмодзи', () => {
    const html = memeBody({ format: 'when', top: 'Поставь лайк, если в 2007-м кипятил чайник', emoji: '🖤🔥🍵', at: 1 });
    assert.ok(html.includes('iw-mtpl-art') && html.includes('data-mtpl='));
    assert.ok(!html.includes('iw-doodle') && !html.includes('iw-meme-doodle'));
    assert.ok(!/<img\b/i.test(html));
    assert.ok(!html.includes('🖤🔥🍵'));
});

test('memeBody: рендер всех ключевых форматов без падений, undefined и разрыва 90-е / 5000 руб.', () => {
    const samples = [
        { format: 'macro', top: 'Верх', bottom: 'Низ', at: 1 },
        { format: 'when', top: 'Когда 90-е', emoji: '😎', at: 2 },
        { format: 'menu', title: 'Бизнес-ланч 90-е', lines: [{ text: 'Пельмени', who: '5000 руб.' }, { text: 'Водка', who: '1 труп' }], at: 3 },
        { format: 'priceless', lines: [{ text: 'Выдержка', who: 'Бесценно' }], bottom: 'Для остального есть карта', at: 4 },
        { format: 'receipt', title: 'Чек', lines: [{ text: 'Кофе', who: '200 руб.' }], at: 5 },
        { format: 'tier', title: 'Тир', lines: [{ who: 'S', text: 'Чай' }], at: 6 },
        { format: 'chat', lines: [{ who: 'А', text: 'Привет' }, { who: 'Б', text: 'Да' }], at: 7 },
        { format: 'quote', text: 'Цитата', who: 'Витя', at: 8 },
    ];
    for (const m of samples) {
        const html = memeBody(m);
        assert.ok(html && html.length > 20, `Пустой рендер для ${m.format}`);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), `Мусор в рендере ${m.format}`);
    }
    const menuHtml = memeBody(samples[2]);
    assert.ok(menuHtml.includes('90\u2011е'));
    assert.ok(menuHtml.includes('5000\u00A0руб.'));
});

test('release integrity: файлы js/css из manifest.json реально существуют', () => {
    const root = new URL('../', import.meta.url);
    const manifest = JSON.parse(fs.readFileSync(new URL('manifest.json', root), 'utf8'));
    assert.ok(fs.existsSync(new URL(manifest.js, root)), `Нет файла ${manifest.js}`);
    assert.ok(fs.existsSync(new URL(manifest.css, root)), `Нет файла ${manifest.css}`);
});

test('memeBody: эмодзи в сценках выбирают разные настроения, а не всегда love', () => {
    const cases = [
        ['🔥', 'iw-ms-fire'],
        ['💀', 'iw-ms-cringe'],
        ['😂', 'iw-ms-joy'],
        ['☕', 'iw-ms-cozy'],
        ['😱', 'iw-ms-panic'],
        ['🤔', 'iw-ms-think'],
    ];
    for (const [emoji, cls] of cases) {
        const html = memeBody({ format: 'when', top: 'Нейтральная строка', emoji, at: 1 });
        assert.ok(html.includes(cls), `Для эмодзи ${emoji} ожидался класс ${cls}`);
        assert.ok(!html.includes('iw-ms-love'), `Для эмодзи ${emoji} ошибочно выбрался love`);
    }
});

test('cleanCharacter / parseAnalysis: "mood": null не роняет парсер', () => {
    const c = cleanCharacter({ name: 'Виктор', mood: null, face: 'neutral' });
    assert.equal(c.name, 'Виктор');
    const arr = parseAnalysis(JSON.stringify({ characters: [{ name: 'Виктор', mood: null }] }));
    assert.equal(arr.length, 1);
});

test('cleanMeme & memeBody: bingo сохраняет пустую 5-ю клетку, macro рисует title/text, sale не падает', () => {
    const bingoLines = Array.from({ length: 9 }, (_, i) => ({ text: i === 4 ? '' : `Клетка ${i}` }));
    const bm = cleanMeme({ format: 'bingo', title: 'Бинго', lines: bingoLines });
    assert.equal(bm.format, 'bingo');
    assert.equal(bm.lines.length, 9);
    const bHtml = memeBody(bm);
    assert.ok(bHtml.includes('СВОБОДНО'));

    const macroHtml = memeBody({ format: 'macro', title: 'Заголовок', text: 'Основной текст', at: 1 });
    assert.ok(macroHtml.includes('Заголовок') && macroHtml.includes('Основной текст'));

    const saleHtml = memeBody({ format: 'sale', title: 'Лот', score: 99, lines: [], at: 1 });
    assert.ok(saleHtml.includes('★★★★★') && !saleHtml.includes('undefined'));
});

test('carryOwnEdits: удалённый вручную сон не возвращается при повторном разборе', () => {
    const base = {
        order: ['Виктор'],
        characters: {
            'Виктор': {
                name: 'Виктор',
                dreams: [{ text: 'Новый сон', at: 2 }],
            },
        },
    };
    const own = {
        characters: {
            'Виктор': {
                name: 'Виктор',
                dreams: [],
                edited: { dreams: 5 },
            },
        },
    };
    const merged = carryOwnEdits(base, own, 5);
    assert.equal(merged.characters['Виктор'].dreams.length, 0);
});

test('mergeSettings: maxChars=4 мигрирует один раз, затем сохраняется при maxCharsV2=true', () => {
    assert.equal(mergeSettings({ maxChars: 4 }).maxChars, 12);
    assert.equal(mergeSettings({ maxChars: 4, maxCharsV2: true }).maxChars, 4);
});

test('logger redactString: маскирует секреты в query-параметрах URL', () => {
    const out = redactString('https://api.example.com/v1/chat?api_key=secret123&token=abc&ok=1');
    assert.ok(!out.includes('secret123') && !out.includes('=abc'));
    assert.ok(out.includes('api_key=[СКРЫТО]') && out.includes('token=[СКРЫТО]') && out.includes('ok=1'));
});

test('settings-ui: npcLimit есть в форме, budgetCap зажимается, toasts синхронизирует popups', () => {
    const allFields = settingsSchema(DEFAULT_SETTINGS).flatMap(sec => sec.fields);
    assert.ok(allFields.some(f => f.key === 'npcLimit'), 'Нет поля npcLimit в settingsSchema');
    const s = mergeSettings({});
    applySettingChange(s, { dataset: { iwSet: 'budgetCap' }, type: 'number', value: '9999999' });
    assert.equal(s.budgetCap, TOKENS_MAX);
    applySettingChange(s, { dataset: { iwSet: 'toasts' }, type: 'checkbox', checked: false });
    assert.equal(s.toasts, false);
    assert.equal(s.popups, false);
});

test('settings-ui & core: тумблеры влияния слухов и снов (rumorInject / dreamInject) присутствуют и переключаются', () => {
    assert.equal(DEFAULT_SETTINGS.rumorInject, true);
    assert.equal(DEFAULT_SETTINGS.dreamInject, true);
    const emoSec = settingsSchema(DEFAULT_SETTINGS).find(sec => sec.id === 'emotions');
    assert.ok(emoSec, 'Нет раздела Влияние на ролевую');
    assert.ok(emoSec.fields.some(f => f.key === 'rumorInject'), 'Нет тумблера rumorInject');
    assert.ok(emoSec.fields.some(f => f.key === 'dreamInject'), 'Нет тумблера dreamInject');
    const s = mergeSettings({ rumorInject: false, dreamInject: false });
    assert.equal(s.rumorInject, false);
    assert.equal(s.dreamInject, false);
    applySettingChange(s, { dataset: { iwSet: 'rumorInject' }, type: 'checkbox', checked: true });
    applySettingChange(s, { dataset: { iwSet: 'dreamInject' }, type: 'checkbox', checked: true });
    assert.equal(s.rumorInject, true);
    assert.equal(s.dreamInject, true);
});

test('ageFromText: подтягивает возраст из английских и русских карточек (Age: 21 и др.)', () => {
    assert.equal(ageFromText('Name: Wyatt\nSex: Male\nHeight: 193 cm\nAge: 21\nSkin: Fair'), 21);
    assert.equal(ageFromText('Возраст: 34 года'), 34);
    assert.equal(ageFromText('Ему 27 лет, работает в отделе.'), 27);
    assert.equal(ageFromText('He is 19 years old.'), 19);
    assert.equal(ageFromText('Нет возраста'), null);
});

test('spoilers: настройки, первый экран, стикеры на спойлерных блоках и отдирание', () => {
    assert.equal(DEFAULT_SETTINGS.spoilers, false);
    const mainSec = settingsSchema(DEFAULT_SETTINGS).find(sec => sec.id === 'main');
    assert.ok(mainSec && mainSec.fields.some(f => f.key === 'spoilers'), 'Нет тумблера spoilers в настройках');

    const sOn = mergeSettings({ spoilers: true });
    const sOff = mergeSettings({ spoilers: false });

    // Пустой чат до первого разбора: переключатель спойлеров есть на стартовой, а в шапке нет глазика и тестовых кнопок
    const waitHtml = renderPanel({ state: emptyState(), settings: sOn, theme: 'diary', view: 'main:Виктор', mains: ['Виктор'], npcKeys: [], roster: null });
    assert.ok(waitHtml.includes('iw-quick-spoilers') && waitHtml.includes('data-iw-quick="spoilers:on" aria-pressed="true"'));
    assert.ok(!waitHtml.includes('iw-tool iw-spoilers') && !waitHtml.includes('iw-vol-test') && !waitHtml.includes('data-iw-test'));

    const bot = {
        name: 'Виктор',
        g: 'm',
        mood: 'спокоен',
        dream: { title: 'Скрытая тайна прошлого', steps: [{ text: 'Шаг 1', done: false }] },
        fears: [{ text: 'Потерять её', strength: 2, status: 'active' }],
        traits: [{ name: 'Скрытный', kind: 'base', about: 'Черта' }],
        ptype: 'INTJ',
        ptypeNote: 'На самом деле работает на два фронта',
        life: { marry: 'yes', kids: 'love', own: 'want', why: 'Секрет семьи из лорбука' },
    };
    const mods = Object.assign({}, DEFAULT_SETTINGS.modules, { life: true, dream: true, fears: true, traits: true, ptype: true });

    // При выключенных спойлерах ни одного стикера нет
    const offHtml = renderCharacter(bot, mods, 'diary', { key: 'Виктор', spoilers: false });
    assert.ok(!offHtml.includes('iw-spoiler-sticker'));

    // При включённых спойлерах закрыты life.why, dream и ptypeNote, но НЕ страхи и черты
    const onHtml = renderCharacter(bot, mods, 'diary', { key: 'Виктор', spoilers: true });
    assert.ok(onHtml.includes('data-iw-peel="life_why:виктор"'));
    assert.ok(onHtml.includes('data-iw-peel="dream:виктор"'));
    assert.ok(onHtml.includes('data-iw-peel="ptype_note:виктор"'));
    assert.ok(onHtml.includes('Потерять её') && !onHtml.includes('data-iw-peel="fears:'));
    assert.ok(onHtml.includes('Скрытный') && !onHtml.includes('data-iw-peel="traits:'));

    // На вкладке персоны игрока стикеры не лепятся
    const pcHtml = renderCharacter(bot, mods, 'diary', { key: 'Ева', persona: true, spoilers: true });
    assert.ok(!pcHtml.includes('iw-spoiler-sticker'));

    // При spoilersOpen стикер отдирается и появляется кнопка повторного закрытия
    const peeledHtml = renderCharacter(bot, mods, 'diary', { key: 'Виктор', spoilers: true, spoilersOpen: { 'life_why:виктор': true } });
    assert.ok(!peeledHtml.includes('data-iw-peel="life_why:виктор"'));
    assert.ok(peeledHtml.includes('data-iw-repeel="life_why:виктор"'));
    assert.ok(peeledHtml.includes('data-iw-peel="dream:виктор"'));

    // Список НПС: компактные стикеры, скрытие статуса «нет в живых», фильтрация неупомянутых knownBefore бота
    const katya = { name: 'Катя', g: 'f', dead: true, who: 'Погибшая студентка', met: true };
    const slava = { name: 'Слава', g: 'm', mood: 'спокоен', who: 'Эмо-поэт', met: true };
    const npcState = { order: ['Катя', 'Слава'], characters: { 'Катя': katya, 'Слава': slava } };
    const rosterMock = {
        multi: false,
        npc: [
            { name: 'Катя', g: 'f', dead: true, who: 'Погибшая студентка' },
            { name: 'Слава', g: 'm', who: 'Эмо-поэт' },
            { name: 'СкрытыйБрат', g: 'm', rel: 'брат', who: 'Тайный брат из лорбука' },
        ],
        find: k => rosterMock.npc.find(x => x.name === k) || null,
    };
    const npcOn = renderNpcList({ state: npcState, npcKeys: ['Катя', 'Слава'], roster: rosterMock, spoilers: true });
    assert.ok(npcOn.includes('data-iw-peel="npc_who:катя"'));
    assert.ok(npcOn.includes('data-iw-peel="npc_who:слава"'));
    assert.ok(!npcOn.includes('нет в живых'), 'При закрытом стикере у НПС статус «нет в живых» должен быть скрыт');
    assert.ok(!npcOn.includes('СкрытыйБрат'), 'Неупомянутый НПС из лорбука бота не должен вылезать при spoilers=true');

    const npcKatyaOpen = renderNpcList({ state: npcState, npcKeys: ['Катя', 'Слава'], roster: rosterMock, spoilers: true, spoilersOpen: { 'npc_who:катя': true } });
    assert.ok(!npcKatyaOpen.includes('data-iw-peel="npc_who:катя"'));
    assert.ok(npcKatyaOpen.includes('нет в живых'), 'После отдирания стикера статус «нет в живых» показывается');
});

// 13. Ручной выбор типа личности (MBTI) и темперамента (кнопки как у зодиака, умный возврат к Авто, замок и заметка)
test('MBTI и темперамент: кнопки-перья, умное Авто с возвратом, замок и заметка под персонажа', () => {
    const mods = Object.assign({}, DEFAULT_SETTINGS.modules, { ptype: true });
    // Пустая карточка персоны показывает кнопки выбора в стиле Знака зодиака (без встроенного <select>)
    const emptyPc = { name: 'Ева', g: 'f', persona: true };
    const hEmpty = renderCharacter(emptyPc, mods, 'diary', { key: 'Ева', persona: true });
    assert.ok(hEmpty.includes('class="iw-born-edit iw-pc-edit" data-iw-ptype="Ева"'));
    assert.ok(hEmpty.includes('class="iw-born-edit iw-pc-edit" data-iw-temper="Ева"'));
    assert.ok(!hEmpty.includes('data-iw-ptype="Ева"') || !hEmpty.includes('<select data-iw-ptype'));
    assert.ok(hEmpty.includes('Тип не выбран'));
    assert.ok(hEmpty.includes('Не выбран'));

    // В открытом дневнике в шапке нет глазика и тестовых пунктов
    const stFull = applyAnalysis(emptyState(), [{ name: 'Виктор', g: 'm', mood: 'спокоен' }], mods, { botName: 'Виктор' }).state;
    const fullHtml = renderPanel({ state: stFull, settings: mergeSettings({ spoilers: true }), theme: 'diary', view: 'main:Виктор', mains: ['Виктор'], npcKeys: [], roster: null });
    assert.ok(!fullHtml.includes('iw-tool iw-spoilers') && !fullHtml.includes('iw-vol-test') && !fullHtml.includes('data-iw-test'));

    // После ручного выбора карточки показывают описание в роде персонажа, пометку «вручную» и статус генерации
    const manualPc = { name: 'Ева', g: 'f', persona: true, ptype: 'ENFP-T', ptypeManual: true, temper: 'choleric', temperManual: true };
    const hManual = renderCharacter(manualPc, mods, 'diary', { key: 'Ева', persona: true, noteBusy: 'temper:Ева' });
    assert.ok(hManual.includes('Активист') && hManual.includes('Энтузиастка') && hManual.includes('Беспокойная'));
    assert.ok(hManual.includes('Холерик') && hManual.includes('Быстрая и горячая'));
    assert.ok(hManual.includes('· вручную'));
    assert.ok(hManual.includes('Подбираю описание под персонажа'));

    // Умный выбор «Авто» (applyPersonaChoice):
    // 1) если ранее было значение от разбора (Auto), при выборе руками запоминается ptypeAuto, а возврат на «Авто» мгновенно его возвращает
    const aiChar = { name: 'Ева', g: 'f', ptype: 'INFJ-A', ptypeNote: 'Тихо считывает чужие паузы.' };
    const toManual = applyPersonaChoice(aiChar, 'ptype', 'ENFP-T');
    assert.equal(toManual.changed, true);
    assert.equal(toManual.needNote, true);
    assert.equal(aiChar.ptypeManual, true);
    assert.deepEqual(aiChar.ptypeAuto, { value: 'INFJ-A', note: 'Тихо считывает чужие паузы.' });
    const backAuto = applyPersonaChoice(aiChar, 'ptype', '');
    assert.equal(backAuto.changed, true);
    assert.equal(backAuto.restored, true);
    assert.equal(aiChar.ptype, 'INFJ-A');
    assert.equal(aiChar.ptypeNote, 'Тихо считывает чужие паузы.');
    assert.ok(!aiChar.ptypeManual);

    // 2) если разбора не было, возврат на «Авто» очищает значение и оставляет пустым до следующего анализа
    const unanalyzed = { name: 'Новый', g: 'm' };
    applyPersonaChoice(unanalyzed, 'temper', 'choleric');
    assert.equal(unanalyzed.temper, 'choleric');
    assert.equal(unanalyzed.temperManual, true);
    const cleared = applyPersonaChoice(unanalyzed, 'temper', '');
    assert.equal(cleared.changed, true);
    assert.equal(cleared.restored, false);
    assert.equal(unanalyzed.temper, undefined);
    assert.ok(!unanalyzed.temperManual);

    // carryOwnEdits и applyAnalysis сохраняют как ручной выбор, так и сохранённое Авто-значение
    const baseSt = applyAnalysis(emptyState(), [{ name: 'Ева', g: 'f', ptype: 'ISTJ-A', ptypeNote: 'ИИ-версия.', temper: 'phlegmatic', mood: 'спокойна' }], mods, { persona: true, userName: 'Ева' }).state;
    const editedOwn = JSON.parse(JSON.stringify(baseSt));
    applyPersonaChoice(editedOwn.characters['Ева'], 'ptype', 'ENFP-T');
    editedOwn.characters['Ева'].ptypeNote = 'Живёт порывами.';
    const carried = carryOwnEdits(baseSt, editedOwn, 5);
    assert.equal(carried.characters['Ева'].ptype, 'ENFP-T');
    assert.equal(carried.characters['Ева'].ptypeManual, true);
    assert.equal(carried.characters['Ева'].ptypeAuto?.value, 'ISTJ-A');
    const reapplied = applyAnalysis(carried, [{ name: 'Ева', g: 'f', ptype: 'INTJ-A', temper: 'melancholic', mood: 'собрана' }], mods, { persona: true, userName: 'Ева', rebuild: true }).state;
    assert.equal(reapplied.characters['Ева'].ptype, 'ENFP-T', 'Модель не должна перезаписывать вручную выбранный MBTI');
    const promptU = buildUserPrompt({ botName: 'Виктор', userName: 'Ева' }, reapplied, mods);
    assert.ok(promptU.includes('ptype_locked') && promptU.includes('ENFP-T'));

    // Промпт и парсер индивидуальной заметки
    const pNote = buildPersonaNotePrompt(manualPc, 'ptype', { persona: 'Смелая студентка-художница' }, 'русском');
    assert.ok(pNote.system.includes('ENFP-T') && pNote.system.includes('женский (она)'));
    assert.ok(pNote.user.includes('Смелая студентка-художница'));
    assert.equal(parsePersonaNote('{"note": "Загорается новой идеей раньше, чем успевает всё взвесить."}'), 'Загорается новой идеей раньше, чем успевает всё взвесить.');
    assert.equal(parsePersonaNote('```json\n{"note": "Короткая заметка."}\n```'), 'Короткая заметка.');
});

// 14. Карточки с тегами/подзаголовками в названии не уводят главного героя в НПС
test('cardMatchesChar & isMain: карточки с тегами («Andrew  first meet» и др.) и защита от ложных склеек', () => {
    assert.equal(cardMatchesChar('Andrew Jones', 'Andrew  first meet'), true);
    assert.equal(isMain('Andrew Jones', ['Andrew  first meet']), true);
    assert.equal(cardMatchesChar('Claude Bass', 'Andrew  first meet'), false);
    assert.equal(cardMatchesChar('Emily Jones', 'Andrew  first meet'), false);

    assert.equal(cardMatchesChar('Ajax Darkh', 'Ajax ALT  clingy bf'), true);
    assert.equal(cardMatchesChar('Аякс Дарх', 'Ajax ALT  clingy bf'), true);
    assert.equal(cardMatchesChar('David', 'Ajax ALT  clingy bf'), false);

    assert.equal(cardMatchesChar('Percival Sinclair', 'Your Amnesic Husband  Percival'), true);
    assert.equal(cardMatchesChar('Персиваль Синклер', 'Your Amnesic Husband  Percival'), true);
    assert.equal(cardMatchesChar('Elena Sinclair', 'Your Amnesic Husband  Percival'), false);
    assert.equal(cardMatchesChar('Mother', 'Your Amnesic Husband  Percival'), false);

    assert.equal(cardMatchesChar('River Smith', 'RIVER  THE VAULT'), true);

    // Обычные двусловные имена без тегов и родственники НЕ склеиваются
    assert.equal(isMain('Ирина Соколова', ['Иван Соколов']), false);
    assert.equal(isMain('Иван Петров', ['Иван Соколов']), false);
    assert.equal(isMain('Дэниэл Хоук', ['Ирина Хоук']), false);

    // mergeRoster в !multi режиме заменяет теговое название карточки реальным именем героя и не пускает второго main
    const updated = mergeRoster({ main: ['Andrew  first meet'], npc: [] }, { main: ['Andrew Jones', 'Claude Bass'], npc: [{ name: 'Andrew Jones' }, { name: 'Claude' }] }, { multi: false });
    assert.deepEqual(updated.main, ['Andrew Jones']);
    assert.ok(!updated.npc.some(e => e.name === 'Andrew Jones'), 'Главный герой не должен дублироваться в НПС');
    assert.ok(updated.npc.some(e => e.name === 'Claude'));
});

// 15. Комплексная матрица: 48 пар EN<->RU, защита односкриптовых созвучий, дедуп гг/НПС/мультибот/персона
test('полная защита границ главный <-> НПС (EN/RU, созвучия, дедупликация, мультибот, персона)', () => {
    // Все 48 распространённых EN <-> RU пар имён должны совпадать в namesMatch и isMain
    const enRuPairs = [
        ['Эндрю', 'Andrew'], ['Энтони', 'Anthony'], ['Эшли', 'Ashley'], ['Эмбер', 'Amber'], ['Элис', 'Alice'], ['Алиса', 'Alice'],
        ['Джон', 'John'], ['Джейк', 'Jake'], ['Джек', 'Jack'], ['Джеймс', 'James'], ['Джексон', 'Jackson'], ['Джейсон', 'Jason'],
        ['Джулиан', 'Julian'], ['Джессика', 'Jessica'], ['Джошуа', 'Joshua'], ['Джереми', 'Jeremy'], ['Джозеф', 'Joseph'],
        ['Генри', 'Henry'], ['Гарри', 'Harry'], ['Гектор', 'Hector'],
        ['Томас', 'Thomas'], ['Теодор', 'Theodore'], ['Мэттью', 'Matthew'],
        ['Чарльз', 'Charles'], ['Чарли', 'Charlie'], ['Чейз', 'Chase'], ['Кристофер', 'Christopher'],
        ['Уильям', 'William'], ['Уайатт', 'Wyatt'], ['Винсент', 'Vincent'], ['Люциан', 'Lucian'],
        ['Кайл', 'Kyle'], ['Кейт', 'Kate'], ['Клэр', 'Claire'], ['Клод', 'Claude'], ['Зак', 'Zach'],
        ['Саймон', 'Simon'], ['Сайлас', 'Silas'], ['Сэм', 'Sam'], ['Аякс', 'Ajax'], ['Персиваль', 'Percival'],
        ['Хоук', 'Hawk'], ['Ясень', 'Yasen'], ['Дамиан', 'Damian'], ['Кассиан', 'Cassian'], ['Ривер', 'River'], ['Дэниэл', 'Daniel'], ['Ева', 'Eva'],
    ];
    for (const [ru, en] of enRuPairs) {
        assert.equal(namesMatch(ru, en), true, `namesMatch(${ru}, ${en}) должен совпадать`);
        assert.equal(isMain(ru, [en]), true, `isMain(${ru}, [${en}]) должен совпадать`);
    }
    assert.equal(isMain('Эндрю Джонс', ['Andrew  first meet']), true);
    assert.equal(isMain('Джон Смит', ['John  roommate']), true);
    assert.equal(isMain('Генри Уолш', ['Henry  college']), true);
    assert.equal(cardMatchesChar('Andrew Jones', '🥀 Andrew | first meet'), true);

    // Ноль ложных срабатываний на односкриптовых созвучиях, родственниках и межъязыковых разных именах
    for (const [a, b] of [
        ['Tim', 'Tom'], ['Кейт', 'Катя'], ['Лена', 'Лина'], ['Бен', 'Бонни'], ['Даня', 'Диана'],
        ['Ирина Соколова', 'Иван Соколов'], ['Emily Jones', 'Andrew  first meet'], ['Эмили Джонс', 'Andrew  first meet'],
        ['Виктор Петров', 'Виктор Громов'], ['Mother', 'Your Amnesic Husband  Percival'], ['Мама', 'Your Amnesic Husband  Percival'],
        ['Марина', 'Mark'], ['Генри', 'Harry'], ['Эндрю', 'Emily'], ['Джейк', 'John'], ['Аякс', 'Alex'],
    ]) {
        assert.equal(isMain(a, [b]), false, `НПС «${a}» НЕ должен попадать в главные «${b}»`);
    }

    // applyAnalysis не плодит дубль главного героя при смене написания («Andrew  first meet» -> «Andrew Jones» -> «Эндрю Джонс»),
    // не вешает на главного met/dead, и держит Клода с Эмили в НПС
    const mods = Object.assign({}, DEFAULT_SETTINGS.modules);
    const mains = ['Andrew Jones', 'Andrew  first meet'];
    let st = applyAnalysis(emptyState(), [
        { name: 'Andrew  first meet', g: 'm', mood: 'напряжён', met: false, dead: true },
        { name: 'Юкико', g: 'f', mood: 'спокойна', met: false, dead: true },
        { name: 'Claude Bass', g: 'm', mood: 'весел', who: 'друг Эндрю', met: true },
    ], mods, { userName: 'Юкико', persona: true, mains }).state;
    st = applyAnalysis(st, [
        { name: 'Andrew Jones', g: 'm', mood: 'смягчился' },
        { name: 'Emily Jones', g: 'f', mood: 'спокойна', who: 'сестра Эндрю', met: false },
    ], mods, { userName: 'Юкико', persona: true, mains }).state;
    st = applyAnalysis(st, [
        { name: 'Эндрю Джонс', g: 'm', mood: 'доволен' },
    ], mods, { userName: 'Юкико', persona: true, mains }).state;
    const nonPcMains = st.order.filter(k => k !== 'Юкико' && isMain(k, mains));
    assert.equal(nonPcMains.length, 1, 'Главный герой должен объединиться в одну карточку без дублей');
    assert.equal(st.characters[nonPcMains[0]].met, undefined);
    assert.equal(st.characters[nonPcMains[0]].dead, undefined);
    assert.equal(st.characters['Юкико'].persona, true);
    assert.equal(st.characters['Юкико'].met, undefined);
    assert.equal(st.characters['Юкико'].dead, undefined);
    assert.ok(st.order.includes('Claude Bass') && !isMain('Claude Bass', mains));
    assert.ok(st.order.includes('Emily Jones') && !isMain('Emily Jones', mains));

    // Мультибот: два главных героя (включая созвучных Том/Тим) не склеиваются, НПС не лезут в главные
    const multiMains = ['Том Райдер', 'Тим Коул', 'Лукаш', 'Макс'];
    const stMulti = applyAnalysis(emptyState(), [
        { name: 'Том Райдер', g: 'm', mood: 'сосредоточен' },
        { name: 'Тим Коул', g: 'm', mood: 'взволнован' },
        { name: 'Борис', g: 'm', mood: 'угрюм', who: 'охранник' },
        { name: 'Клер', g: 'f', mood: 'бодра', who: 'бармен' },
    ], mods, { userName: 'Юкико', persona: true, mains: multiMains }).state;
    assert.ok(stMulti.order.includes('Том Райдер') && stMulti.order.includes('Тим Коул'));
    assert.equal(isMain('Борис', multiMains), false);
    assert.equal(isMain('Клер', multiMains), false);
    assert.equal(applyAnalysis(stMulti, [{ name: 'Юкико', g: 'f', mood: 'удивлена' }], mods, { userName: 'Юкико', persona: true, mains: multiMains }).state.characters['Юкико'].persona, true);

    // Главный герой мультибота не должен отбрасываться лимитом maxChars, даже если до него уже разобраны НПС
    const stCapped = applyAnalysis(emptyState(), [
        { name: 'Борис', g: 'm', mood: 'угрюм', who: 'охранник' },
        { name: 'Клер', g: 'f', mood: 'бодра', who: 'бармен' },
        { name: 'Том Райдер', g: 'm', mood: 'сосредоточен' },
        { name: 'Тим Коул', g: 'm', mood: 'взволнован' },
    ], mods, { userName: 'Юкико', persona: true, maxChars: 2, mains: ['Том Райдер', 'Тим Коул'] }).state;
    assert.ok(stCapped.order.includes('Том Райдер') && stCapped.order.includes('Тим Коул'), 'Главные герои мультибота не должны резаться по maxChars');

    // buildSystemPrompt для мультибота явно перечисляет всех главных героев как обязательных (но не склеивает теги одиночной карточки)
    const multiPrompt = buildSystemPrompt(DEFAULT_SETTINGS, { userName: 'Юкико', botName: 'Squad', mainNames: ['Том Райдер', 'Тим Коул'] });
    assert.ok(multiPrompt.includes('Том Райдер, Тим Коул') && multiPrompt.includes('обязательно верни КАЖДОГО'));
    const singleTagPrompt = buildSystemPrompt(DEFAULT_SETTINGS, { userName: 'Юкико', botName: 'Andrew  first meet', mainNames: ['Andrew Jones', 'Andrew  first meet'] });
    assert.ok(!singleTagPrompt.includes('обязательно верни КАЖДОГО'));
});

// 16. Переключатель режима «в мультибот / в обычный» под наклейкой НПС
test('переключатель режима карточки (в мультибот / в обычный) под стикером НПС', () => {
    const sPts = mergeSettings({ points: true, showNpc: true });

    // На пустом экране приветствия (до первого разбора) кнопка под НПС не дублируется — переключатель уже есть на стартовой
    const waitHtml = renderPanel({ state: emptyState(), settings: sPts, theme: 'diary', view: 'main:Виктор', mains: ['Виктор'], npcKeys: [], roster: null });
    assert.ok(!waitHtml.includes('data-iw-multi-toggle'));
    assert.ok(waitHtml.includes('data-iw-multi="1"'));

    // На заполненной обычной карточке кнопка «в мультибота» стоит НАД НПС, а «вернуть блоки» — ПОД НПС
    const stMain = { order: ['Виктор', 'Слава'], characters: { 'Виктор': { name: 'Виктор', g: 'm', mood: 'спокоен' }, 'Слава': { name: 'Слава', g: 'm', mood: 'мрачен', who: 'поэт', met: true } } };
    const singleHtml = renderPanel({ state: stMain, settings: Object.assign({}, sPts, { blockOrder: ['traits', 'mood'] }), theme: 'diary', view: 'main:Виктор', mains: ['Виктор'], npcKeys: ['Слава'], roster: { multi: false, at: 1, main: ['Виктор'], npc: [] } });
    assert.ok(singleHtml.includes('class="iw-npc-col"') && singleHtml.includes('data-iw-multi-toggle="1"') && singleHtml.includes('в мультибота'));
    const multiPos = singleHtml.indexOf('data-iw-multi-toggle="1"');
    const npcPos = singleHtml.indexOf('class="iw-npc-sticker');
    const resetPos = singleHtml.indexOf('data-iw-order-reset');
    assert.ok(multiPos > 0 && npcPos > multiPos && resetPos > npcPos, 'Порядок в .iw-npc-col: сначала переключатель мультибота, затем НПС, затем «вернуть блоки»');

    // На карточке-рассказчике без главных героев кнопка над НПС НЕ висит, а на месте главного героя слева — скетчевый стикер с кнопкой «Выбрать героя»
    const stNarr = { order: ['Кай', 'Лира'], characters: { 'Кай': { name: 'Кай', g: 'm', mood: 'язвителен', who: 'алхимик', met: true }, 'Лира': { name: 'Лира', g: 'f', mood: 'приветлива', who: 'травница', met: true } }, purse: 145 };
    const narrHtml = renderPanel({ state: stNarr, settings: sPts, theme: 'diary', view: 'npc', mains: [], npcKeys: ['Кай', 'Лира'], roster: { multi: false, at: 1, main: [], npc: [] } });
    assert.ok(!narrHtml.includes('data-iw-multi-toggle="1"'), 'Без главных героев кнопка над НПС скрыта');
    assert.ok(narrHtml.includes('class="iw-nomain-sticker"') && narrHtml.includes('data-iw-pick-main="1"') && narrHtml.includes('Нет главного героя') && narrHtml.includes('Выбрать героя') && narrHtml.includes('iw-nomain-arrow'));
    assert.ok(!narrHtml.includes('data-iw-view="shop:Кай"'));

    // В режиме мультибота кнопка НАД НПС активна и предлагает вернуться «в обычную»
    const multiHtml = renderPanel({ state: stMain, settings: sPts, theme: 'diary', view: 'main:Виктор', mains: ['Виктор'], npcKeys: ['Слава'], roster: { multi: true, picked: true, at: 1, main: ['Виктор'], pickedMain: ['Виктор'], npc: [] } });
    assert.ok(multiHtml.includes('class="iw-multi-switch on" data-iw-multi-toggle="1"') && multiHtml.includes('в обычную'));

    // В pickMainsDialog больше нет кнопки «Как предложила модель»
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(!idxSrc.includes('Как предложила модель'), 'Кнопку «Как предложила модель» убрали — пользователь выбирает главных сам');

    // В групповых чатах переключателя нет
    const groupHtml = renderPanel({ state: stMain, settings: sPts, theme: 'diary', view: 'main:Виктор', mains: ['Виктор'], npcKeys: ['Слава'], roster: { multi: false }, isGroup: true });
    assert.ok(!groupHtml.includes('data-iw-multi-toggle'));

    // При выключенных НПС (showNpc: false) переключатель всё равно остаётся в .iw-npc-col
    const noNpcHtml = renderPanel({ state: stMain, settings: mergeSettings({ showNpc: false }), theme: 'diary', view: 'main:Виктор', mains: ['Виктор'], npcKeys: ['Слава'], roster: { multi: false } });
    assert.ok(noNpcHtml.includes('data-iw-multi-toggle="1"'));
});

// 17. Очки отношений при свайпе, защита от резкого роста и скрытие «день 1» без даты
test('анти-инфляция rel, изоляция свайпов и скрытие «день 1»', () => {
    // bare changed: true без причины не увеличивает шаг; положительный сдвиг даже с причиной ограничен <= 12; предательство по-прежнему роняет сильно
    const rNoWhy = mergeRel({ friend: 10, romance: 5 }, { friend: 90, romance: 90, changed: true });
    assert.ok(rNoWhy.rel.friend - 10 <= 8 && rNoWhy.rel.romance - 5 <= 8, 'changed без why не даёт большого скачка');
    const rBigPos = mergeRel({ friend: 10, romance: 10 }, { friend: 90, romance: 90, changed: true, why: 'поцелуй' });
    assert.ok(rBigPos.rel.friend - 10 <= 12 && rBigPos.rel.romance - 10 <= 12, 'положительный сдвиг за раз ограничен <= 12');
    const rBetray = mergeRel({ friend: 70, romance: 60 }, { friend: 10, romance: 0, changed: true, why: 'предательство' });
    assert.ok(rBetray.rel.friend <= 50 && rBetray.rel.romance <= 40, 'предательство роняет шкалы заметно');

    // Инструкция модели просит оценивать только самое последнее сообщение
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { userName: 'Люба', botName: 'Валера', mainNames: ['Валера'] });
    assert.ok(sys.includes('ТОЛЬКО самое последнее сообщение'));

    // 5 последовательных свайпов одного и того же сообщения читают базу строго от прошлого сообщения и не накапливают rel
    const prevState = applyAnalysis(emptyState(), [{ name: 'Валера', g: 'm', mood: 'спокоен', rel: { friend: 15, romance: 10 } }], DEFAULT_SETTINGS.modules, { userName: 'Люба', mains: ['Валера'] }).state;
    let swipeState = null;
    for (let sid = 0; sid < 5; sid++) {
        swipeState = applyAnalysis(prevState, [{ name: 'Валера', g: 'm', mood: 'теплеет', rel: { friend: 80, romance: 80 } }], DEFAULT_SETTINGS.modules, { userName: 'Люба', mains: ['Валера'], mesId: 62 }).state;
    }
    assert.ok(swipeState.characters['Валера'].rel.romance <= 18, `Романтика за 5 свайпов не должна скапливаться (получили ${swipeState.characters['Валера'].rel.romance})`);

    // Проверка изоляции свайпов в index.js: неразмеченный клон swipe_info[1] не совпадает со свайпом 1, renderPanelNow не ссылается на несуществующий c.groupId
    const indexSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(indexSrc.includes('(fromSwipe.sid ?? 0) === sid'), 'recordOf/clockRecOf не должны принимать чужую запись без sid за текущий свайп');
    assert.ok(!indexSrc.includes('isGroup: !!c.groupId'), 'В renderPanelNow не должно быть обращения к необъявленной переменной c');
    assert.ok(indexSrc.includes('isGroup: !!ctx().groupId'));

    // Карточка без даты (type === 'days'): дата в часах и инфоблоке пустая, «день 1» не показывается, а реальные даты сохраняются
    const daysCal = normCalendar({ type: 'days' });
    const tDays = { d: 1, h: 12, mi: 0 };
    assert.equal(fmtDate(daysCal, tDays), 'день 1'); // внутреннее форматирование не ломаем
    const clkDaysHtml = renderClock({ cal: daysCal, t: tDays, draft: tDays, time: fmtTime(tDays), part: 'день', date: '', draftDate: '' });
    assert.ok(clkDaysHtml.includes('12:00') && clkDaysHtml.includes('день') && !clkDaysHtml.includes('день 1') && !clkDaysHtml.includes('iw-clock-date'));
    const ibDaysHtml = renderInfobarHtml({ clock: { t: tDays, time: '12:00', part: 'день', date: '', wx: null, today: [] }, cast: [], show: { time: true, date: true, clockOn: true } }, 'diary');
    assert.ok(ibDaysHtml.includes('12:00') && !ibDaysHtml.includes('день 1') && !ibDaysHtml.includes('iw-ib-date'));

    const realCal = normCalendar({ type: 'greg' });
    const tReal = { y: 1996, m: 10, d: 8, h: 14, mi: 30 };
    const clkRealHtml = renderClock({ cal: realCal, t: tReal, draft: tReal, time: '14:30', part: 'день', date: fmtDate(realCal, tReal), draftDate: fmtDate(realCal, tReal) });
    assert.ok(clkRealHtml.includes('14:30') && clkRealHtml.includes('вторник, 8 октября 1996'));
});

// 18. Переключение Обычная <-> Мультибот: повышение НПС «понаслышке», сохранность данных, защита аватара и отмена
test('мультибот <-> обычная: повышение met:false, отсутствие путаницы и защита аватара', () => {
    const mods = DEFAULT_SETTINGS.modules;
    // Стартовая одиночная карточка: Эндрю — главный, Клод — НПС понаслышке (met: false), Эмили — обычный НПС
    let st = applyAnalysis(emptyState(), parseAnalysis(JSON.stringify({ characters: [
        { name: 'Andrew Jones', g: 'm', mood: 'сдержан', wants: [{ text: 'дождаться дождя' }], traits: [{ name: 'наблюдательный', kind: 'base', why: 'работает со снимками' }], want_marry: 'maybe', kids_attitude: 'neutral', want_kids: 'later', kids_when: 'later', kids_count: 1, family_why: 'пока занят карьерой', rel: { friend: 20, romance: 10 }, impression: { label: 'интригующая', why: 'задержалась у окна', score: 1 } },
        { name: 'Claude Bass', g: 'm', who: 'коллега по студии', met: false, heard: ['строгий куратор'] },
        { name: 'Emily Jones', g: 'f', mood: 'осторожна', who: 'младшая сестра', wants: [{ text: 'защитить брата' }], traits: [{ name: 'прямолинейная', kind: 'base', why: 'привыкла говорить прямо' }], rel: { friend: 35, romance: 0 }, impression: { label: 'свой человек', why: 'поддержала', score: 2 } },
    ] })), mods, { userName: 'Ева', mains: ['Andrew Jones'] }).state;
    assert.equal(st.characters['Claude Bass'].met, false);

    // 1) Переключили в мультибота и выбрали ONLY НПС (Claude + Emily) главными, а Andrew ушёл в НПС:
    // Claude (даже будучи раньше met: false) раскрывается полностью, получает mood/wants/life и не затирает данные Andrew или Emily
    const npcOnlyMains = ['Claude Bass', 'Emily Jones'];
    const promptPromoted = buildUserPrompt({ botName: 'Andrew  first meet', userName: 'Ева', mainNames: npcOnlyMains, messages: ['#1: Клод вошёл в зал'] }, st, mods);
    assert.ok(/Emily Jones:[^\n]*want_marry/.test(promptPromoted) && promptPromoted.includes('"no_family":true'), 'Повышенный в главные НПС должен добирать блоки главного героя (Брак и дети)');

    st = applyAnalysis(st, parseAnalysis(JSON.stringify({ characters: [
        { name: 'Claude Bass', g: 'm', mood: 'любопытен', who: 'коллега по студии', wants: [{ text: 'увидеть новые снимки' }], traits: [{ name: 'въедливый', kind: 'base', why: 'редактор со стажем' }], want_marry: 'no', kids_attitude: 'dislike', want_kids: 'no', family_why: 'ценит свободу', rel: { friend: 12, romance: 0 }, impression: { label: 'внимательная', why: 'сразу заметил', score: 1 } },
        { name: 'Emily Jones', g: 'f', mood: 'собрана', want_marry: 'yes', kids_attitude: 'love', want_kids: 'want', kids_when: 'later', kids_count: 2, family_why: 'любит семью' },
    ] })), mods, { userName: 'Ева', mains: npcOnlyMains }).state;

    assert.equal(st.characters['Claude Bass'].met, undefined, 'Повышенный met:false НПС должен перестать быть короткой карточкой понаслышке');
    assert.equal(st.characters['Claude Bass'].mood, 'любопытен');
    assert.equal(st.characters['Claude Bass'].life.marry, 'no');
    assert.equal(st.characters['Emily Jones'].wants[0].text, 'защитить брата');
    assert.equal(st.characters['Emily Jones'].life.marry, 'yes');
    // Andrew в роли НПС сохраняет все свои накопленные данные без смешивания
    assert.equal(st.characters['Andrew Jones'].mood, 'сдержан');
    assert.equal(st.characters['Andrew Jones'].life.marry, 'maybe');
    assert.equal(st.characters['Andrew Jones'].rel.friend, 20);

    // 2) Возврат в обычную карточку: данные всех персонажей остаются на своих местах без потерь
    st = applyAnalysis(st, [
        { name: 'Andrew Jones', g: 'm', mood: 'внимателен' },
    ], mods, { userName: 'Ева', mains: ['Andrew Jones'] }).state;
    assert.equal(st.characters['Andrew Jones'].traits[0].name, 'наблюдательный');
    assert.equal(st.characters['Andrew Jones'].life.marry, 'maybe');
    assert.equal(st.characters['Claude Bass'].life.marry, 'no');

    // 3) Защита от утечки аватара карточки на единственного главного из НПС и отката при Отмене
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(idxSrc.includes('mainNames().length === 1 && matchesCard'), 'Общая аватарка карточки не должна ставиться чужому НПС, выбранному единственным главным');
    assert.ok(idxSrc.includes('async function upgradePromotedMains'), 'Повышенные из НПС карточки должны сразу снимать флаг met:false');
    assert.ok(idxSrc.includes('prevPickedMain') && idxSrc.includes('if (!ok) {'), 'Отмена выбора главных при включении мультибота должна откатывать r.multi');
    assert.ok(idxSrc.includes('Превратить в мультибота') && idxSrc.includes('Вернуть в обычную'));
    assert.ok(!idxSrc.includes('Выбрать главных заново') && !idxSrc.includes('Включить и выбрать главных'));
});

// 19. Бережный доразбор при смене режима (fillOnly / fillGaps): существующие поля не перетираются, пустые дописываются
test('fillOnly / fillGaps: сохранение накопленных данных и дозаполнение только недостающих блоков', () => {
    const mods = DEFAULT_SETTINGS.modules;
    const base = applyAnalysis(emptyState(), parseAnalysis(JSON.stringify({ characters: [
        { name: 'Andrew Jones', g: 'm', mood: 'сдержан', wants: [{ text: 'дождаться дождя' }], traits: [{ name: 'наблюдательный', kind: 'base', why: 'студия' }], want_marry: 'maybe', kids_attitude: 'neutral', want_kids: 'later', rel: { friend: 20, romance: 10 }, impression: { label: 'интригующая', why: 'у окна', score: 1 } },
        { name: 'Claude Bass', g: 'm', who: 'коллега по студии', met: false, heard: ['строгий куратор'] },
        {
            name: 'Emily Jones', g: 'f', mood: 'осторожна', who: 'младшая сестра',
            moodlets: [{ emotion: 'настороженность', feel: 'держит дистанцию', why: 'новая гостья', weight: 'medium', tone: 'mid', face: 'suspicious', turns: 4 }],
            wants: [{ text: 'защитить брата', status: 'active' }],
            fears: [{ text: 'потерять брата', level: 'пугает', strength: 2, status: 'active' }],
            dream: { title: 'Открыть свою мастерскую', steps: [{ text: 'Собрать эскизы', done: false }] },
            traits: [{ name: 'прямолинейная', kind: 'base', about: 'привыкла говорить прямо' }],
            ptype: 'ISTJ-A', ptype_note: 'держит слово', temper: 'phlegmatic', temper_note: 'спокойна',
            turn_ons: ['честность'], turn_offs: ['ложь'],
            rel: { friend: 35, romance: 0 },
            impression: { label: 'свой человек', why: 'поддержала', now: 'доверяет', score: 2, now_score: 2 },
        },
    ] })), mods, { userName: 'Ева', mains: ['Andrew Jones'] }).state;

    // 1) Выбираем Emily Jones (у которой нет только life), Claude Bass (met:false) и нового Том Райдер главными при fillOnly: true
    // Модель пытается переписать уже имеющиеся mood, wants, traits, rel, impression.now у Emily — fillOnly должен всё сохранить!
    const next = applyAnalysis(base, parseAnalysis(JSON.stringify({ characters: [
        {
            name: 'Emily Jones', g: 'f', mood: 'в ярости',
            moodlets: [{ emotion: 'злость', feel: 'кипит', why: 'попытка перезаписи', weight: 'deep', tone: 'bad', face: 'angry', turns: 5 }],
            wants: [{ text: 'уехать навсегда', status: 'active' }],
            traits: [{ name: 'жестокая', kind: 'new', why: 'сломалась' }],
            rel: { friend: -40, romance: 50, changed: true, why: 'перезапись' },
            impression: { label: 'враг', why: 'плохо', now: 'ненавидит', score: -3, now_score: -3 },
            want_marry: 'yes', kids_attitude: 'love', want_kids: 'want', kids_when: 'later', kids_count: 2, family_why: 'любит семью',
        },
        {
            name: 'Claude Bass', g: 'm', mood: 'сосредоточен', who: 'совсем другой человек',
            wants: [{ text: 'довести выставку', status: 'active' }],
            fears: [{ text: 'провалить показ', level: 'тревожит', strength: 1, status: 'active' }],
            dream: { title: 'Лучшая галерея года', steps: [{ text: 'Выбрать кадры', done: false }] },
            traits: [{ name: 'въедливый', kind: 'base', about: 'редактор со стажем' }],
            ptype: 'INTJ-A', ptype_note: 'стратег', temper: 'choleric', temper_note: 'требовательный',
            want_marry: 'no', kids_attitude: 'dislike', want_kids: 'no', family_why: 'ценит свободу',
        },
        {
            name: 'Том Райдер', g: 'm', mood: 'бодр', who: 'капитан команды',
            wants: [{ text: 'проверить маршрут', status: 'active' }],
            fears: [{ text: 'подвести отряд', level: 'пугает', strength: 2, status: 'active' }],
            dream: { title: 'Вернуть всех домой', steps: [{ text: 'Пройти перевал', done: false }] },
            traits: [{ name: 'решительный', kind: 'base', about: 'отвечает за людей' }],
            ptype: 'ESTJ-A', ptype_note: 'лидер', temper: 'choleric', temper_note: 'действует сразу',
            turn_ons: ['надёжность'], turn_offs: ['трусость'],
            want_marry: 'maybe', kids_attitude: 'neutral', want_kids: 'later', kids_when: 'later', kids_count: 1, family_why: 'сначала долг',
            unmet: true,
        },
    ] })), mods, { userName: 'Ева', mains: ['Emily Jones', 'Claude Bass', 'Том Райдер'], fillOnly: true }).state;

    // Emily: всё прежнее сохранено, а пустое life дописано
    assert.equal(next.characters['Emily Jones'].mood, base.characters['Emily Jones'].mood);
    assert.equal(next.characters['Emily Jones'].moodlets.length, base.characters['Emily Jones'].moodlets.length);
    assert.equal(next.characters['Emily Jones'].wants.length, 1);
    assert.equal(next.characters['Emily Jones'].wants[0].text, 'защитить брата');
    assert.equal(next.characters['Emily Jones'].traits.length, 1);
    assert.equal(next.characters['Emily Jones'].traits[0].name, 'прямолинейная');
    assert.equal(next.characters['Emily Jones'].rel.friend, 35);
    assert.equal(next.characters['Emily Jones'].impression.now, 'доверяет');
    assert.equal(next.characters['Emily Jones'].life.marry, 'yes');
    assert.equal(next.characters['Emily Jones'].life.why, 'любит семью');

    // Claude (был met:false): сохранил прежний who, но получил недостающие блоки ГГ
    assert.equal(next.characters['Claude Bass'].met, undefined);
    assert.equal(next.characters['Claude Bass'].who, 'коллега по студии');
    assert.equal(next.characters['Claude Bass'].mood, 'сосредоточен');
    assert.equal(next.characters['Claude Bass'].life.marry, 'no');

    // Новый ГГ Том Райдер создан полностью
    assert.equal(next.characters['Том Райдер'].mood, 'бодр');
    assert.equal(next.characters['Том Райдер'].life.marry, 'maybe');
    assert.equal(next.characters['Том Райдер'].unmet, true);

    // Andrew остался нетронутым
    assert.equal(next.characters['Andrew Jones'].mood, 'сдержан');
    assert.equal(next.characters['Andrew Jones'].rel.friend, 20);

    // Промпты при fillGaps: содержат инструкцию дозаполнения, [Новые главные герои] и не просят achievement
    const pCtx = {
        botName: 'Andrew  first meet', userName: 'Ева', mainNames: ['Emily Jones', 'Том Райдер'],
        messages: ['#1 Andrew: Привет'], trackPersona: false, fromLore: true, kind: 'lore',
        fillGaps: true, fillMains: ['Том Райдер'],
    };
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, pCtx);
    const usr = buildUserPrompt(pCtx, base, mods, ['Emily Jones']);
    assert.ok(sys.includes('дозаполнение дневника') && !sys.includes('achievement — достижение'));
    assert.ok(usr.includes('[Новые главные герои') && usr.includes('Том Райдер'));
    assert.ok(usr.includes('[Нужно дописать в этом ответе') && usr.includes('Emily Jones: want_marry'));
});

test('часы: свободный парсинг дат, установка с нуля (sceneTimeFix, /время) и кликабельные пустые часы (renderClock)', () => {
    const cal = normCalendar({ type: 'greg', source: 'model' });
    const a1 = parseCalendarAnswer({ calendar: { type: 'real', country: 'RU' }, now: { date: '2007-09-01', time: '08:30' } });
    assert.deepEqual(a1.now, { y: 2007, m: 9, d: 1, h: 8, mi: 30 });
    const a2 = parseCalendarAnswer({ calendar: { type: 'real' }, now: { date: '08.10.1996', time: '2:40' } });
    assert.deepEqual(a2.now, { y: 1996, m: 10, d: 8, h: 2, mi: 40 });
    const a3 = parseCalendarAnswer({ calendar: { type: 'real' }, now: { date: '15 мая 2003', time: '19:15' } });
    assert.deepEqual(a3.now, { y: 2003, m: 5, d: 15, h: 19, mi: 15 });

    // sceneTimeFix умеет заводить пустые часы (cur === null) и читает DD.MM.YYYY
    const tNull = sceneTimeFix(cal, null, { date: '01.09.2007', time: '14:20', said: '1 сентября 2007' }, 'Сегодня 1 сентября 2007, 14:20.');
    assert.deepEqual(tNull, { y: 2007, m: 9, d: 1, h: 14, mi: 20 });
    const daysCal = normCalendar({ type: 'days' });
    assert.deepEqual(sceneTimeFix(daysCal, null, { day: 3, time: '09:00' }), { d: 3, h: 9, mi: 0 });
    const tShift = sceneTimeFix(cal, { y: 2007, m: 9, d: 1, h: 10, mi: 0 }, { date: '15.09.2007', time: '18:00', said: '15.09.2007' }, 'Наступило 15.09.2007');
    assert.deepEqual(tShift, { y: 2007, m: 9, d: 15, h: 18, mi: 0 });

    // /время работает даже когда cur === null
    assert.deepEqual(parseClockCommand(cal, null, '1996-10-08'), { y: 1996, m: 10, d: 8, h: 12, mi: 0 });
    const cmdTime = parseClockCommand(cal, null, '14:30');
    assert.ok(cmdTime && cmdTime.h === 14 && cmdTime.mi === 30);

    // renderClock при unset=true рисует раскрываемую полосу и активную кнопку «Поставить»
    const draft = { y: 2007, m: 9, d: 1, h: 12, mi: 0 };
    const unsetHtml = renderClock({
        unset: true, cal, t: null, draft,
        draftChanged: true,
        draftDate: fmtDate(cal, draft),
        draftPart: partOfDay(draft.h),
        grid: monthGrid(cal, draft.y, draft.m, []),
        busy: false, open: true, monthNames: MONTHS_RU, today: [], upcoming: [], holidays: [], addOpen: false,
    });
    assert.ok(unsetHtml.includes('iw-clock-unset'));
    assert.ok(unsetHtml.includes('Время не задано'));
    assert.ok(unsetHtml.includes('data-iw-clock="set"') && !/data-iw-clock="set"[^>]*disabled/.test(unsetHtml));
    assert.ok(unsetHtml.includes('data-iw-clock="detect"'));

    // buildSystemPrompt с clockMissing просит scene_time даже без clockNow
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Витя', userName: 'Ева', mainNames: ['Витя'], clockMissing: true });
    assert.ok(sys.includes('scene_time — часы сцены ещё не заведены'));
});

test('имена EN/RU, тёзки, единый язык в промпте и полный переразбор ростера (replace)', () => {
    // 1. Все проблемные EN/RU пары из логов склеиваются, но тёзки (Даниил Фелман vs Даниил Зайцев) не путаются
    assert.equal(namesMatch('Мадс Брехт', 'Mads Brecht'), true);
    assert.equal(namesMatch('Лёня Кравцов', 'Lenya Kravtsov'), true);
    assert.equal(namesMatch('Даниил Зайцев', 'Daniil Zaitsev'), true);
    assert.equal(namesMatch('Элина Цветаева', 'Elina Tsvetaeva'), true);
    assert.equal(namesMatch('Ян Коскинен', 'Yan'), true);
    assert.equal(namesMatch('Дэниэл Хоук', 'Daniel Hawk'), true);
    assert.equal(samePerson('Даниил', 'Daniil'), true);
    assert.equal(namesMatch('Daniil Fellman', 'Daniil Zaitsev'), false);

    // 2. Неоднозначный тёзка в rosterFind возвращает null (не берёт первого попавшегося «Даниила»)
    const twoDan = { npc: [{ name: 'Даниил Фелман' }, { name: 'Даниил Зайцев' }] };
    assert.equal(rosterFind(twoDan, 'Даниил'), null);
    assert.equal(rosterFind(twoDan, 'Daniil Fellman').name, 'Даниил Фелман');
    assert.equal(rosterFind(twoDan, 'Даниил Зайцев').name, 'Даниил Зайцев');

    // 3. mergeRoster с replace: true убирает старого НПС прошлой персоны и русифицирует имя с сохранением латиницы в aliases
    const oldR = {
        main: ['Wyatt Hawk'],
        npc: [
            { name: 'Daniil Fellman', aliases: [], g: 'm', who: 'бывший прошлой персоны', traits: ['упрямый'] },
            { name: 'Lev Morozov', aliases: [], g: 'm', who: 'друг', traits: ['верный'] },
        ],
    };
    const freshR = {
        main: ['Wyatt Hawk'],
        npc: [
            { name: 'Лев Морозов', aliases: [], g: 'm', who: 'друг Уайатта', traits: ['спокойный'] },
            { name: 'Даниил Зайцев', aliases: ['Daniil Zaitsev'], g: 'm', who: 'брат нового игрока', traits: [] },
        ],
    };
    const replaced = mergeRoster(oldR, freshR, { replace: true });
    assert.equal(replaced.npc.length, 2);
    assert.ok(!replaced.npc.some(e => e.name.includes('Fellman') || e.name.includes('Фелман')), 'Старый НПС прошлой персоны должен исчезнуть');
    const lev = replaced.npc.find(e => e.name === 'Лев Морозов');
    assert.ok(lev && lev.aliases.includes('Lev Morozov') && lev.traits.includes('верный'));

    // 4. Промпт ростера требует единый язык имён
    const { system } = buildRosterPrompt([{ title: 'Карточка: Витя', text: 'x' }], 'Ева', 'русском');
    assert.ok(system.includes('транслитерируй') && system.includes('ВСЕ ИМЕНА'));
});

test('ui.css: шкалы отношений в инфоблоке используют subgrid и max-content без жёсткого обрезания цифр', () => {
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(css.includes('.iw-ib-note .iw-ib-relcol .iw-ib-rel'));
    assert.ok(css.includes('grid-template-columns: subgrid'));
    assert.ok(css.includes('auto max-content minmax(24px, 1fr) max-content'));
});

test('безопасность: XSS-пейлоады в сохранённом состоянии и мемах не проходят ни через рендер, ни через sanitizeLoadedState', () => {
    const xss = 'iwxsstest"><img src=x onerror=alert(1)><script>alert(2)</script>';
    const xssAttr = '10%">iwxsstest<img src=x onerror=alert(1)>';
    const badChar = {
        name: 'Витя',
        mood: 'доволен',
        face: xss,
        faceSaid: xss,
        born: { y: xss, m: 5, d: xss },
        ageSaid: 25,
        moodlets: [{ emotion: 'радость', feel: 'тепло', why: 'солнце', face: xss, tone: xss, weight: xss, left: 2 }],
        wants: [{ text: 'кофе', status: 'active' }],
        fears: [{ text: 'темнота', strength: xss, status: xss }],
        traits: [{ name: 'смелый', kind: xss, left: xss }],
        log: [{ type: xss, text: 'встреча' }],
        buffs: [{ id: 'b1', kind: 'gift', title: 'кольцо', left: xss, cost: xss, art: `<svg><script>alert(1)</script><circle cx="32" cy="32" r="10"/><img src=x onerror=alert(1)></svg>` }],
        shop: [{ id: 's1', kind: 'buff', title: 'чай', turns: xss, cost: xss }],
        collection: [{ title: 'письмо', art: `<svg onload="alert(1)"><circle cx="32" cy="32" r="10"/></svg><img src=x onerror=alert(1)>` }],
        chem: { level: 'good', why: 'химия' },
        chemNow: { score: xss, why: 'сейчас' },
        attitude: [{ s: xss }, { s: xss }],
    };
    const badPersona = { name: 'Ева', persona: true, mood: 'ok', impression: { score: 1, label: 'норм' }, attitude: [{ s: xss }, { s: xss }] };
    const badState = { order: ['Витя', 'Ева'], characters: { 'Витя': badChar, 'Ева': badPersona } };
    const panelHtml = renderPanel({
        state: badState,
        settings: DEFAULT_SETTINGS,
        theme: 'diary',
        view: 'main:Витя',
        busy: false,
        status: '',
        mains: ['Витя'],
        npcKeys: [],
        showcase: { got: [], sel: '', fold: {}, art: true, view: 'list' },
    });
    const personaHtml = renderPanel({
        state: badState,
        settings: DEFAULT_SETTINGS,
        theme: 'diary',
        view: 'me:Ева',
        busy: false,
        status: '',
        mains: ['Витя'],
        npcKeys: [],
        persona: { key: 'Ева', name: 'Ева' },
        showcase: { got: [], sel: '', fold: {}, art: true, view: 'list' },
    });
    const showcaseHtml = renderPanel({
        state: badState,
        settings: DEFAULT_SETTINGS,
        theme: 'diary',
        view: 'showcase',
        busy: false,
        status: '',
        mains: ['Витя'],
        npcKeys: [],
        showcase: { got: [], sel: '', fold: {}, art: true, view: 'list' },
    });
    const shopHtml = renderShop(badChar, 'diary', 'Витя', {});
    const buffsHtml = buffNotes(badChar, 'Витя');
    const memeHtml = memeBody({
        format: 'free',
        blocks: [
            { t: 'text', text: 'привет', size: xss },
            { t: 'bar', label: 'уровень', val: xssAttr },
        ],
    });
    const tiktokHtml = memeBody({ format: 'tiktok', text: 'ок', likes: xss });
    const tweetHtml = memeBody({ format: 'tweet', text: 'ок', likes: xss, reposts: xss });
    const storyHtml = memeBody({ format: 'story', text: 'ок', score: xss });
    const mpostHtml = memePost({ format: 'macro', public: 'Паблик', likes: xss }, memeHtml);
    const rumorHtml = rumorBody({ form: 'post', text: 'слух', likes: xss, reposts: xss });
    const ibHtml = renderInfobarHtml({
        clock: null,
        cast: [{ key: 'Витя', name: 'Витя', mood: 'ok', face: xss, face2: xss }],
        show: { moods: true, meme: true },
        meme: { format: 'free', public: 'Паблик', likes: xss, blocks: [{ t: 'text', text: 'ок', size: xss }, { t: 'bar', label: 'x', val: xssAttr }] },
    }, 'diary', true);

    for (const html of [panelHtml, personaHtml, showcaseHtml, shopHtml, buffsHtml, memeHtml, tiktokHtml, tweetHtml, storyHtml, mpostHtml, rumorHtml, ibHtml]) {
        assert.ok(!/<img\b/i.test(html), 'не должно быть <img');
        assert.ok(!/<script\b/i.test(html), 'не должно быть <script');
        const noQuoted = html.replace(/"[^"]*"/g, '""');
        assert.ok(!/<[^>]*\b(?:onerror|onload)\s*=/i.test(noQuoted), 'не должно быть атрибутов onerror/onload в тегах');
        assert.ok(!html.includes('iwxsstest">'), 'не должно быть выхода из HTML-атрибута');
    }

    assert.equal(signed(xss), '0');

    // sanitizeLoadedState тоже очищает объект состояния на месте, и после неё пейлоад исчезает полностью
    const stCopy = JSON.parse(JSON.stringify(badState));
    sanitizeLoadedState(stCopy);
    const sc = stCopy.characters['Витя'];
    assert.equal(sc.face, 'neutral');
    assert.equal(sc.faceSaid, undefined);
    assert.equal(sc.born.y, undefined);
    assert.equal(sc.born.d, undefined);
    assert.equal(sc.moodlets[0].tone, 'mid');
    assert.equal(sc.moodlets[0].weight, 'medium');
    assert.equal(sc.fears[0].strength, 1);
    assert.equal(sc.fears[0].status, 'active');
    assert.equal(sc.traits[0].kind, 'base');
    assert.equal(sc.traits[0].left, 0);
    assert.equal(sc.chemNow.score, 0);
    assert.equal(sc.attitude[0].s, 0);
    assert.ok(!/<script|onload=|onerror=|<img/i.test(sc.collection[0].art));
    const cleanPanelHtml = renderPanel({
        state: stCopy,
        settings: DEFAULT_SETTINGS,
        theme: 'diary',
        view: 'main:Витя',
        busy: false,
        status: '',
        mains: ['Витя'],
        npcKeys: [],
        showcase: { got: [], sel: '', fold: {}, art: true, view: 'list' },
    });
    assert.ok(!/onerror=|onload=|alert\(/i.test(cleanPanelHtml));
    assert.equal(safeFace('toString'), 'neutral');

    // baseUrl отклоняет не-HTTP(S) схемы
    assert.equal(baseUrl({ apiKind: 'openai', apiEndpoint: 'javascript:alert(1)' }), '');
    assert.equal(baseUrl({ apiKind: 'openai', apiEndpoint: 'file:///etc/passwd' }), '');
    assert.equal(baseUrl({ apiKind: 'openai', apiEndpoint: 'https://api.example.com/v1/' }), 'https://api.example.com/v1');
});

test('локальные шрифты: нет ссылок на Google Fonts, удалён imagegen.js, все css и woff2 на месте и без BOM', () => {
    const root = new URL('..', import.meta.url);
    assert.equal(fs.existsSync(new URL('../src/imagegen.js', import.meta.url)), false);

    const codeFiles = [
        'index.js', 'style.css', 'ui.css', 'manifest.json',
        ...fs.readdirSync(new URL('../src', import.meta.url)).filter(f => f.endsWith('.js')).map(f => `src/${f}`),
    ];
    for (const rel of codeFiles) {
        const text = fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
        assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(text), `${rel} не должен обращаться к Google Fonts`);
    }

    const commonUrl = new URL('../fonts/common.css', import.meta.url);
    assert.ok(fs.existsSync(commonUrl), 'fonts/common.css должен существовать');
    const cssUrls = [commonUrl, ...THEME_IDS.flatMap(id => themeFontUrls(id).map(href => new URL(href)))];
    for (const u of cssUrls) {
        assert.ok(fs.existsSync(u), `файл шрифтов не найден: ${u}`);
        const raw = fs.readFileSync(u);
        assert.ok(!(raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF), `UTF-8 BOM в ${u}`);
        const css = raw.toString('utf8');
        const refs = [...css.matchAll(/url\(\.\/([^)]+\.woff2)\)/g)].map(m => m[1]);
        assert.ok(refs.length > 0, `в ${u} нет woff2-ссылок`);
        for (const f of refs) {
            assert.ok(fs.existsSync(new URL(`../fonts/${f}`, import.meta.url)), `отсутствует ${f}`);
        }
    }
});

// #1: Возраст и ориентация из лорбука (loreSectionsFor, loreText, resetBornOrientChecks, buildUserPrompt)
test('loreSectionsFor: не режется на упоминании чужого имени, берёт все секции, алиасы и не путает однофамильцев', () => {
    const entries = [
        { comment: 'Дэниэл Хоук', key: ['Daniel Hawk'], content: 'Брат Ирины. Возраст: 29. Ориентация: гей.' },
        { comment: 'Ирина Хоук — биография', key: ['Irina Hawk', 'Иришка'], content: 'Дружила с Дэниэл Хоук с детства. Любила театр. Age: 26.' },
        { comment: 'Ирина Хоук — личное', key: ['Irina Hawk'], content: 'Orientation: bisexual. Семья строгая.' },
    ];
    const sec = loreSectionsFor(entries, { name: 'Ирина Хоук', aliases: ['Irina Hawk', 'Иришка'] }, ['Дэниэл Хоук']);
    assert.ok(sec.includes('Age: 26'), 'раннее упоминание другого персонажа не должно обрезать секцию');
    assert.ok(sec.includes('Orientation: bisexual'), 'должны собираться все секции персонажа');
    assert.ok(!sec.includes('Возраст: 29'), 'не должно цеплять запись однофамильца Дэниэла Хоук');

    // Текст с буллитами «• » и алиасом
    const bulletLore = [
        '• Дэниэл Хоук: работает в порту. Возраст: 29.',
        '• Иришка: выросла рядом с Дэниэл Хоук, но выбрала сцену. Age: 26.',
        '• Иришка — привычки: Orientation: bi.',
    ].join('\n');
    const bSec = loreSectionsFor(bulletLore, { name: 'Ирина Хоук', aliases: ['Иришка'] }, ['Дэниэл Хоук']);
    assert.ok(bSec.includes('Age: 26') && bSec.includes('Orientation: bi'));
    assert.ok(!bSec.includes('работает в порту'));
});

test('loreText, resetBornOrientChecks и buildUserPrompt: длинные записи >900, сброс и перепроверка с лорбуком', () => {
    const longBio = 'А'.repeat(1100) + '\nAge: 24\nOrientation: pansexual';
    const txt = loreText([{ comment: 'Алиса', key: ['Алиса'], content: longBio }], 9000);
    assert.ok(txt.length > 1000 && txt.includes('Age: 24') && txt.includes('Orientation: pansexual'), 'loreText не должен обрезать поля на 900 символах');

    // Симулируем состояние после обычного чат-разбора без лорбука: bornChecked/orientChecked = true
    let st = applyAnalysis(emptyState(), parseAnalysis(JSON.stringify({
        characters: [{ name: 'Алиса', mood: 'спокойна', born: 'нет', orient: 'нет' }],
    })), DEFAULT_SETTINGS.modules, { kind: 'chat', hasLore: false }).state;
    assert.equal(st.characters['Алиса'].bornChecked, true);
    assert.equal(st.characters['Алиса'].orientChecked, true);

    // Без лорбука повторный chat-разбор не просит born/orient повторно
    const upNoLore = buildUserPrompt({ botName: 'Алиса', userName: 'Ева', mainNames: ['Алиса'], kind: 'chat' }, st, DEFAULT_SETTINGS.modules);
    assert.ok(!upNoLore.includes('no_born') && !upNoLore.includes('born, age'));

    // Когда появился лорбук (hasLore / loreMain), bornChecked !== 'lore' запускает перепроверку и чек-лист
    const upWithLore = buildUserPrompt({ botName: 'Алиса', userName: 'Ева', mainNames: ['Алиса'], kind: 'chat', loreMain: ['• Алиса: Age: 24'] }, st, DEFAULT_SETTINGS.modules);
    assert.ok(upWithLore.includes('"no_born":true') && upWithLore.includes('"no_orient":true'));
    assert.ok(upWithLore.includes('born, age') && upWithLore.includes('orient'));

    // После разбора с hasLore пометка становится 'lore' и больше не спамит
    st = applyAnalysis(st, parseAnalysis(JSON.stringify({
        characters: [{ name: 'Алиса', mood: 'спокойна', born: 'нет', orient: 'нет' }],
    })), DEFAULT_SETTINGS.modules, { kind: 'chat', hasLore: true }).state;
    assert.equal(st.characters['Алиса'].bornChecked, 'lore');
    assert.equal(st.characters['Алиса'].orientChecked, 'lore');
    const upAfterLore = buildUserPrompt({ botName: 'Алиса', userName: 'Ева', mainNames: ['Алиса'], kind: 'chat', loreMain: ['• Алиса: ...'] }, st, DEFAULT_SETTINGS.modules);
    assert.ok(!upAfterLore.includes('"no_born":true') && !upAfterLore.includes('born, age'));

    // resetBornOrientChecks сбрасывает отметки для всех персонажей
    resetBornOrientChecks(st);
    assert.equal(st.characters['Алиса'].bornChecked, undefined);
    assert.equal(st.characters['Алиса'].orientChecked, undefined);
});

// #3 & #6: rejectedParamsFromError, stripRejectedParams, thinkingBodyFor, THINKING_MODEL, classifyError, chatRequest
test('api helpers (#3 & #6): детекция отклонённых параметров 400, stripRejectedParams, thinkingBodyFor, THINKING_MODEL, classifyError', () => {
    assert.deepEqual(rejectedParamsFromError('400: `temperature` is deprecated for this model.'), ['temperature']);
    assert.deepEqual(rejectedParamsFromError('400: `reasoning` is deprecated for this model.'), ['reasoning']);
    assert.deepEqual(rejectedParamsFromError('400: Unknown field `reasoning_effort` and `top_p`'), ['reasoning_effort', 'top_p']);
    assert.deepEqual(rejectedParamsFromError('400: Invalid value at thinkingConfig.thinkingLevel'), ['thinkingConfig']);
    assert.equal(rejectedParamFromError('401: Unauthorized: temperature'), null);
    assert.equal(rejectedParamFromError('400: Prompt exceeded 500 reasoning tokens limit'), null);

    const orig = { model: 'x', temperature: 0.7, reasoning_effort: 'low', reasoning: { effort: 'low' }, generationConfig: { temperature: 0.7, thinkingConfig: { thinkingLevel: 'low' } } };
    const stripped = stripRejectedParams(orig, ['temperature', 'reasoning_effort', 'thinkingConfig']);
    assert.equal('temperature' in stripped, false);
    assert.equal('reasoning_effort' in stripped, false);
    assert.equal('reasoning' in stripped, true);
    assert.equal('temperature' in stripped.generationConfig, false);
    assert.equal('thinkingConfig' in stripped.generationConfig, false);
    assert.equal(orig.temperature, 0.7, 'исходный объект не должен мутировать');

    assert.deepEqual(thinkingBodyFor('low', 'openai'), { reasoning_effort: 'low' });
    assert.deepEqual(thinkingBodyFor('medium', 'openrouter'), { reasoning: { effort: 'medium' } });
    assert.deepEqual(thinkingBodyFor('chat', 'openai'), {});

    assert.deepEqual(geminiThinkingConfig('low', 'gemini-2.5-pro', 8000), { thinkingBudget: 1024 });
    assert.deepEqual(geminiThinkingConfig('high', 'gemini-2.5-flash', 4000), { thinkingBudget: 2000 });
    assert.deepEqual(geminiThinkingConfig('low', 'models/gemini-3.1-pro', 8000), { thinkingLevel: 'low' });

    assert.ok(THINKING_MODEL.test('claude-fable-5-1'));
    assert.ok(THINKING_MODEL.test('opus-4-7'));
    assert.ok(THINKING_MODEL.test('anthropic/sonnet-4-5'));

    assert.equal(classifyError('400: `temperature` is deprecated for this model.').kind, 'param');
    assert.equal(classifyError('400: `reasoning` is not supported').kind, 'param');
});

await testAsync('chatRequest (#3 & #6): OpenAI reasoning_effort + 400 strip/cache, OpenRouter reasoning, Gemini 2.5 vs 3 + 400 strip/cache', async () => {
    clearRejectedParamCache();
    const okJson = data => ({ ok: true, status: 200, headers: new Headers({ 'content-type': 'application/json' }), json: async () => data, text: async () => '' });
    const err400 = msg => ({ ok: false, status: 400, headers: new Headers({ 'content-type': 'application/json' }), text: async () => msg });

    // 1. OpenAI-compat: шлёт reasoning_effort, при 400 отбрасывает temperature -> reasoning_effort, кэширует на следующий вызов
    const openaiBodies = [];
    const openaiFetch = async (_url, init) => {
        const b = JSON.parse(init.body);
        openaiBodies.push(b);
        if ('temperature' in b) return err400('`temperature` is deprecated for this model.');
        if ('reasoning_effort' in b) return err400('`reasoning_effort` is not supported for this model.');
        return okJson({ choices: [{ message: { content: '{"ok":true}' } }] });
    };
    const oaSettings = { apiKind: 'openai', apiEndpoint: 'https://proxy.example/v1', apiKey: 'sk-test-123456', apiModel: 'claude-fable-5-1', thinking: 'medium' };
    const r1 = await chatRequest(oaSettings, 'sys', 'usr', 4000, openaiFetch);
    assert.equal(r1, '{"ok":true}');
    assert.equal(openaiBodies.length, 3);
    assert.equal(openaiBodies[0].reasoning_effort, 'medium');
    assert.equal(openaiBodies[0].temperature, 0.7);
    assert.equal('temperature' in openaiBodies[1], false);
    assert.equal(openaiBodies[1].reasoning_effort, 'medium');
    assert.equal('reasoning_effort' in openaiBodies[2], false);

    // Повторный вызов уже сразу не шлёт закэшированные отклонённые поля
    const r2 = await chatRequest(oaSettings, 'sys', 'usr', 4000, openaiFetch);
    assert.equal(r2, '{"ok":true}');
    assert.equal(openaiBodies.length, 4);
    assert.equal('temperature' in openaiBodies[3], false);
    assert.equal('reasoning_effort' in openaiBodies[3], false);

    // 2. OpenRouter: шлёт reasoning: { effort }
    const orBodies = [];
    const orFetch = async (_url, init) => {
        orBodies.push(JSON.parse(init.body));
        return okJson({ choices: [{ message: { content: 'or-ok' } }] });
    };
    const orRes = await chatRequest({ apiKind: 'openrouter', apiKey: 'sk-or-123456', apiModel: 'deepseek/deepseek-r1', thinking: 'high' }, 'sys', 'usr', 4000, orFetch);
    assert.equal(orRes, 'or-ok');
    assert.deepEqual(orBodies[0].reasoning, { effort: 'high' });
    assert.equal('reasoning_effort' in orBodies[0], false);

    // 3. Gemini 2.5 (thinkingBudget) vs Gemini 3 (thinkingLevel) + 400 strip/cache
    const gemBodies = [];
    const gemFetch = async (_url, init) => {
        const b = JSON.parse(init.body);
        gemBodies.push(b);
        if (b.generationConfig && 'thinkingConfig' in b.generationConfig && _url.includes('gemini-3-pro')) {
            return err400('Unknown field `thinkingConfig`');
        }
        return okJson({ candidates: [{ content: { parts: [{ text: 'gem-ok' }] } }] });
    };
    await chatRequest({ apiKind: 'gemini', apiKey: 'AIzaSyTestKey1234567890', apiModel: 'gemini-2.5-pro', thinking: 'low' }, 'sys', 'usr', 4000, gemFetch);
    assert.deepEqual(gemBodies[0].generationConfig.thinkingConfig, { thinkingBudget: 1024 });

    await chatRequest({ apiKind: 'gemini', apiKey: 'AIzaSyTestKey1234567890', apiModel: 'gemini-3-pro', thinking: 'medium' }, 'sys', 'usr', 4000, gemFetch);
    assert.deepEqual(gemBodies[1].generationConfig.thinkingConfig, { thinkingLevel: 'medium' });
    assert.equal('thinkingConfig' in gemBodies[2].generationConfig, false);

    // Повторный вызов к gemini-3-pro сразу идёт без thinkingConfig из кэша
    await chatRequest({ apiKind: 'gemini', apiKey: 'AIzaSyTestKey1234567890', apiModel: 'gemini-3-pro', thinking: 'medium' }, 'sys', 'usr', 4000, gemFetch);
    assert.equal(gemBodies.length, 4);
    assert.equal('thinkingConfig' in gemBodies[3].generationConfig, false);
    clearRejectedParamCache();
});

// #4: Дети и платоническая родня (isMinor, isKinPlatonically, shouldSkipLife, shouldSkipAttraction, renderCharacter, relPlate)
test('мультибот семья/дети (#4): isMinor, isKinPlatonically, shouldSkipLife/Attraction, скрытие life и шкалы Романтика', () => {
    const clock = { cal: normCalendar({ type: 'greg' }), t: { y: 2026, m: 6, d: 1, h: 12, mi: 0 } };
    const kid = { name: 'Маша', g: 'f', mood: 'весела', born: { y: 2016, m: 4, d: 10 }, impression: { label: 'сестра', score: 2, now: 'доверяет', nowScore: 2 }, rel: { friend: 60, romance: 0, formal: 'kin' }, life: null };
    const adultKin = { name: 'Дэниэл', g: 'm', mood: 'спокоен', ageSaid: 29, impression: { label: 'брат', score: 2, now: 'доверяет', nowScore: 2 }, rel: { friend: 55, romance: 0, formal: 'kin' }, life: { marry: 'no', kids: 'neutral', own: 'no' } };
    const romanceKin = { name: 'Кузен', g: 'm', mood: 'смущён', ageSaid: 25, impression: { label: 'кузен', score: 2, now: 'нравится', nowScore: 2 }, rel: { friend: 40, romance: 12, formal: 'kin' } };

    assert.equal(charAge(kid, { clock }), 10);
    assert.equal(isMinor(kid, { clock }), true);
    assert.equal(isMinor({ name: 'Тим', who: 'школьник 5 класса' }), true);
    assert.equal(isMinor(adultKin), false);

    assert.equal(isKinPlatonically(kid), true);
    assert.equal(isKinPlatonically(adultKin), true);
    assert.equal(isKinPlatonically(romanceKin), false);

    assert.equal(shouldSkipLife(kid, { clock }), true);
    assert.equal(shouldSkipLife(adultKin, { clock }), false);
    assert.equal(shouldSkipAttraction(kid, { clock }), true);
    assert.equal(shouldSkipAttraction(adultKin, { clock }), true);
    assert.equal(shouldSkipAttraction(romanceKin, { clock }), false);

    const mods = { ...DEFAULT_SETTINGS.modules, life: true, impression: true };
    const kidHtml = renderCharacter(kid, mods, 'diary', { key: 'Маша', clock });
    assert.ok(!kidHtml.includes('iw-b-life'), 'у ребёнка не должен рендериться блок «Брак и дети»');
    assert.ok(kidHtml.includes('iw-rel-fr') && !kidHtml.includes('iw-rel-ro'), 'у платонической родни скрывается шкала Романтика');

    const adultKinHtml = renderCharacter(adultKin, mods, 'diary', { key: 'Дэниэл', clock });
    assert.ok(adultKinHtml.includes('iw-b-life'), 'у взрослого брата с заданным life блок «Брак и дети» остаётся');
    assert.ok(adultKinHtml.includes('iw-rel-fr') && !adultKinHtml.includes('iw-rel-ro'));

    const romKinHtml = renderCharacter(romanceKin, mods, 'diary', { key: 'Кузен', clock });
    assert.ok(romKinHtml.includes('iw-rel-ro'), 'если у родни romance > 0, шкала Романтика показывается');
});

// #5: Сны НПС / не-владельца карточки не тянут [Карточка: главный бот]
test('buildDreamPrompt (#5): для НПС не передаётся [Карточка: главный бот], выводится [Досье] и dream.history', () => {
    const npc = {
        name: 'Лёша',
        who: 'младший лейтенант, напарник',
        mood: 'собран',
        traits: [{ name: 'упрямый' }],
        wants: [{ text: 'раскрыть дело' }],
        fears: [{ text: 'подвести отдел' }],
        dream: {
            title: 'Сдать экзамен на старшего',
            history: [{ title: 'Получить табельное', doneAt: 10 }, { title: 'Переехать от родителей', doneAt: 22 }],
        },
    };
    const { system, user } = buildDreamPrompt({
        userName: 'Ева',
        botName: 'Лёша',
        isCardOwner: false,
        card: 'СЕКРЕТНАЯ КАРТОЧКА ГЛАВНОГО БОТА ВИКТОРА: хочет отомстить картелю.',
        dossier: {
            who: 'младший лейтенант милиции',
            age: 23,
            rel: 'напарник Виктора',
            relUser: 'коллега Евы',
            loreTraits: ['наблюдательный', 'честный'],
            cardSnippet: 'Лёша вырос в семье врачей.',
            loreSnippet: '• Лёша: мечтает о собственной квартире.',
        },
        messages: ['Виктор: Я убью босса картеля.'],
        choices: 3,
    }, npc);

    assert.ok(!user.includes('[Карточка:'), 'чужая карточка главного бота не должна попадать в промпт НПС');
    assert.ok(!user.includes('СЕКРЕТНАЯ КАРТОЧКА ГЛАВНОГО БОТА'), 'текст чужой карточки не должен утекать');
    assert.ok(user.includes('[Досье: Лёша]'));
    assert.ok(user.includes('младший лейтенант милиции') && user.includes('Возраст: 23'));
    assert.ok(user.includes('Лёша вырос в семье врачей.') && user.includes('мечтает о собственной квартире.'));
    assert.ok(user.includes('Получить табельное') && system.includes('Получить табельное'), 'dream.history должна учитываться и не повторяться');
    assert.ok(system.includes('принадлежать строго Лёша'));
});

// #7: Стабилизация chemNow (cleanCharacter, mergeCharacter clamp, compactState)
test('chemNow (#7): null/пустое не сбрасывается в 0, mergeCharacter зажимает скачок (±1 / ±2 с changed+why), compactState шлёт chem и why', () => {
    const nullChem = cleanCharacter({ name: 'Виктор', chem_now: { score: null, why: 'ничего' } });
    assert.equal(nullChem.chemNow, undefined);
    const emptyChem = cleanCharacter({ name: 'Виктор', chem_now: { score: '   ', why: 'пусто' } });
    assert.equal(emptyChem.chemNow, undefined);
    const zeroChem = cleanCharacter({ name: 'Виктор', chem_now: { score: 0, why: 'ровно' } });
    assert.equal(zeroChem.chemNow.score, 0);

    let st = applyAnalysis(emptyState(), parseAnalysis(JSON.stringify({
        characters: [{ name: 'Виктор', mood: 'спокоен', impression: { label: 'знакомый', score: 2 }, chem: { level: 'good', why: 'общее дело' }, chem_now: { score: 2, why: 'тёплое доверие' } }],
    })), DEFAULT_SETTINGS.modules).state;

    // Без changed: true скачок 2 -> -3 зажимается до 1 (шаг -1)
    st = applyAnalysis(st, parseAnalysis(JSON.stringify({
        characters: [{ name: 'Виктор', chem_now: { score: -3, why: 'холод' } }],
    })), DEFAULT_SETTINGS.modules).state;
    assert.equal(st.characters['Виктор'].chemNow.score, 1);

    // С changed: true и why скачок 1 -> -3 зажимается до -1 (шаг -2)
    st = applyAnalysis(st, parseAnalysis(JSON.stringify({
        characters: [{ name: 'Виктор', chem_now: { score: -3, changed: true, why: 'жёсткая ссора' } }],
    })), DEFAULT_SETTINGS.modules).state;
    assert.equal(st.characters['Виктор'].chemNow.score, -1);

    // compactState включает chem (level + why) и chem_now.why
    const snap = JSON.parse(compactState(st, DEFAULT_SETTINGS.modules, ['Виктор'])).characters;
    assert.deepEqual(snap[0].chem, { level: 'good', why: 'общее дело' });
    assert.deepEqual(snap[0].chem_now, { score: -1, why: 'жёсткая ссора' });
});

// #8a & #8b: Часы (sceneTimeFix, findSkip, atHour sameDay, FUTURE_RE, renderClock при t: null, cal: null)
test('часы (#8a & #8b): защита от скачков >90 мин без подтверждения, sameDay/FUTURE_RE и ручной старт в renderClock', () => {
    const cal = normCalendar({ type: 'greg' });
    const dinner = { y: 2026, m: 5, d: 10, h: 18, mi: 30 };

    // #8a: model пытается перепрыгнуть с 18:30 на 23:45 во время обычного ужина без времени в тексте
    assert.equal(sceneTimeFix(cal, dinner, { time: '23:45', date: null, said: null }, 'Они ужинали при свечах и спокойно разговаривали.'), null);
    assert.equal(sceneTimeFix(cal, dinner, { time: '23:45', date: null, said: 'ближе к полуночи' }, 'Они ужинали при свечах и спокойно разговаривали.'), null);
    // Но с подтверждённым в тексте временем/сном (>90 мин) или небольшим сдвигом (<=90 мин) — принимается
    assert.deepEqual(sceneTimeFix(cal, dinner, { time: '23:45', date: null, said: 'В 23:45 они наконец разошлись' }, 'В 23:45 они наконец разошлись по домам.'), { y: 2026, m: 5, d: 10, h: 23, mi: 45 });
    assert.deepEqual(sceneTimeFix(cal, dinner, { time: '19:45', date: null, said: null }, 'Они поужинали.'), { y: 2026, m: 5, d: 10, h: 19, mi: 45 });

    // #8a: sameDay не перебрасывает «тем же вечером» в 19:30 и «той же ночью» в 23:20 на завтра
    assert.deepEqual(atHour(cal, { y: 2026, m: 5, d: 10, h: 19, mi: 30 }, 19, { sameDay: true }), { y: 2026, m: 5, d: 10, h: 19, mi: 30 });
    assert.deepEqual(atHour(cal, { y: 2026, m: 5, d: 10, h: 23, mi: 20 }, 23, { sameDay: true }), { y: 2026, m: 5, d: 10, h: 23, mi: 20 });
    assert.deepEqual(atHour(cal, { y: 2026, m: 5, d: 11, h: 1, mi: 15 }, 23, { sameDay: true }), { y: 2026, m: 5, d: 11, h: 1, mi: 15 });
    const sameEv = findSkip('Тем же вечером они заглянули на кухню.');
    assert.deepEqual(sameEv, { at: 19, same: true });
    assert.equal(applySkip(cal, { y: 2026, m: 5, d: 10, h: 19, mi: 40 }, sameEv).d, 10);

    // #8a: планы, модальные глаголы и флешбеки не дают ложных скачков
    assert.equal(findSkip('К вечеру надо успеть закончить отчёт.'), null);
    assert.equal(findSkip('Им нужно вернуться к ночи.'), null);
    assert.equal(findSkip('Он хотел уйти через два часа.'), null);
    assert.equal(findSkip('Прошло три года с тех пор, как они расстались.'), null);
    assert.deepEqual(findSkip('К вечеру они добрались до города.'), { at: 19, same: true });

    // #8b: renderClock при t: null, cal: null (старт чата) всё равно открывает редактор с кнопкой настройки календаря и без «счёта дней»
    const emptyClockHtml = renderClock({ t: null, cal: null, open: true });
    assert.ok(!emptyClockHtml.includes('iw-clock-empty'), 'не должно быть тупикового блока без ручного ввода');
    assert.ok(emptyClockHtml.includes('iw-clock-unset'));
    assert.ok(!emptyClockHtml.includes('data-iw-clock="type:greg"'));
    assert.ok(!emptyClockHtml.includes('data-iw-clock="type:days"'));
    assert.ok(emptyClockHtml.includes('data-iw-clock="cal-open"'));
    assert.ok(emptyClockHtml.includes('data-iw-clock="set"') && !/data-iw-clock="set"[^>]*disabled/.test(emptyClockHtml));
});

// Кастомный календарь (#23): buildCustomCalendar, monthGrid нестандартной недели, чистка ДР НПС из canon, редактор calOpen + XSS
test('кастомный календарь (#23): buildCustomCalendar, monthGrid (5/8/0 дней недели), canon без ДР и renderClock calOpen с экранированием', () => {
    // 1. buildCustomCalendar: пустые месяцы -> null
    assert.equal(buildCustomCalendar({ name: 'Пусто', months: [{ name: '   ', days: 30 }] }), null);

    // 2. buildCustomCalendar: умный родительный падеж, сохранение prev.gen, переименованный месяц, фильтрация праздников (без rule)
    const prevCal = normCalendar({
        type: 'custom',
        name: 'Старый мир',
        era: 'Э1',
        months: [
            { name: 'Травень', gen: 'травня', days: 30 },
            { name: 'Снежень', gen: 'снеженя', days: 28 },
        ],
        weekdays: ['День 1', 'День 2', 'День 3', 'День 4', 'День 5'],
        holidays: [
            { name: 'Жатва', month: 1, day: 15, kind: 'holiday' },
            { name: 'Плавающий', month: 1, day: 1, rule: 'easter_o' },
            { name: 'День 40', month: 2, day: 35, kind: 'holiday' },
        ],
        wdShift: 2,
    });
    const custom = buildCustomCalendar({
        name: '  Астерия  ',
        era: ' г. Света ',
        months: [
            { name: 'Травень', days: 25 },
            { name: 'май', days: 31 },
            { name: 'Хрусталь', days: 120 },
            { name: '   ', days: 10 },
        ],
        weekdays: ['Луна', 'Огонь', 'Вода', 'Ветер', 'Земля'],
    }, prevCal);
    assert.equal(custom.type, 'custom');
    assert.equal(custom.name, 'Астерия');
    assert.equal(custom.era, 'г. Света');
    assert.equal(custom.months.length, 3);
    assert.equal(custom.months[0].gen, 'травня', 'у существующего месяца сохраняется gen из prevCal');
    assert.equal(custom.months[1].gen, 'мая', 'у русского месяца подбирается родительный из MONTHS_RU_GEN');
    assert.equal(custom.months[2].gen, 'Хрусталь', 'у нового произвольного месяца gen равен name');
    assert.equal(custom.months[2].days, 99, 'days зажимаются до 99');
    assert.equal(custom.wdShift, 2);
    assert.equal(custom.holidays.some(h => h.name === 'Жатва'), true);
    assert.equal(custom.holidays.some(h => h.name === 'Плавающий'), false, 'rule-праздники отсеиваются');
    assert.equal(custom.holidays.some(h => h.name === 'День 40'), false, 'праздники вне нового числа дней отсеиваются');

    // 3. monthGrid для 5-дневной, 8-дневной недели и 0 дней недели (без падений)
    const g5 = monthGrid(custom, 100, 1);
    assert.equal(g5.heads.length, 5);
    assert.ok(g5.weeks.every(w => w.length === 5));

    const cal8 = buildCustomCalendar({
        name: 'Октава',
        months: [{ name: 'Первый', days: 32 }],
        weekdays: ['День 1', 'День 2', 'День 3', 'День 4', 'День 5', 'День 6', 'День 7', 'День 8'],
    });
    const g8 = monthGrid(cal8, 1, 1);
    assert.equal(g8.heads.length, 8);
    assert.ok(g8.weeks.every(w => w.length === 8));

    const cal0 = buildCustomCalendar({ name: 'Без недели', months: [{ name: 'Первый', days: 20 }], weekdays: [] });
    const g0 = monthGrid(cal0, 1, 1);
    assert.deepEqual(g0.heads, []);
    assert.ok(g0.weeks.every(w => w.length === 7));

    // 4. parseCalendarAnswer очищает дни рождения НПС/персонажей из canon, но оставляет другие памятные даты
    const parsedCal = parseCalendarAnswer({
        calendar: {
            type: 'real',
            country: 'RU',
            canon: [
                { who: 'НПС Маша', name: 'День рождения', month: 3, day: 12 },
                { who: 'НПС Олег', name: 'др Олега', month: 4, day: 5 },
                { who: 'Алиса', name: 'Birthday party', month: 6, day: 1 },
                { who: 'Виктор', name: 'Годовщина выпуска', month: 5, day: 20 },
            ],
        },
        now: { date: '2026-05-01', time: '10:00' },
    });
    const canonNames = parsedCal.calendar.holidays.filter(h => h.kind === 'canon').map(h => h.name);
    assert.deepEqual(canonNames, ['Годовщина выпуска']);

    // 5. renderClock при calOpen: true (и при t: null, и при t заданном) + XSS-экранирование
    const xss = '"><img src=x onerror=alert(1)>';
    const calDraftXss = {
        name: `Мир ${xss}`,
        era: `Эра ${xss}`,
        months: [{ name: `Месяц ${xss}`, days: 30 }],
        weekdays: [`День ${xss}`],
    };
    const editUnset = renderClock({
        t: null,
        cal: null,
        open: true,
        calOpen: true,
        calDraft: calDraftXss,
    });
    const tNow = { y: 100, m: 1, d: 5, h: 12, mi: 0 };
    const editSet = renderClock({
        unset: false,
        t: tNow,
        cal: custom,
        draft: tNow,
        draftDate: fmtDate(custom, tNow),
        draftPart: partOfDay(tNow.h),
        grid: g5,
        open: true,
        calOpen: true,
        calDraft: calDraftXss,
        today: [],
        upcoming: [],
        holidays: [],
        monthNames: custom.months.map(x => x.name),
    });
    for (const html of [editUnset, editSet]) {
        assert.ok(html.includes('Настроить календарь'));
        assert.ok(!html.includes('data-iw-clock="type:greg"') && !html.includes('data-iw-clock="type:days"'));
        assert.ok(html.includes('<span>Месяц</span>') && !html.includes('<span>+ Месяц</span>'), 'плюсы не должны дублироваться');
        assert.ok(html.includes('<span>День</span>') && !html.includes('<span>+ День</span>'), 'плюсы не должны дублироваться');
        assert.ok(html.includes('iw-clock-caledit'));
        assert.ok(html.includes('data-iw-clock="cal-save"'));
        assert.ok(html.includes('data-iw-clock="cal-reset"'));
        assert.ok(html.includes('data-iw-clock-in="cm-name-0"') && html.includes('data-iw-clock-in="cwd-0"'));
        assert.ok(!/<img\b/i.test(html), 'не должно быть неэкранированного <img');
        assert.ok(!/onerror\s*=/i.test(html.replace(/"[^"]*"/g, '""')), 'не должно быть выхода из атрибута');
    }
});

// Phase 2 audit fixes (#40, #41, #42)
test('аудит Phase 2: buildUserPrompt life-чек, loreSectionsFor (тёзки и один абзац), charAge с null-годом, boolean chem_now и advance многодневный скачок', () => {
    const clock = { cal: normCalendar({ type: 'greg' }), t: { y: 2026, m: 6, d: 1, h: 12, mi: 0 } };
    const stLife = {
        order: ['ВзрослыйГотов', 'ВзрослыйПустой', 'Ребёнок'],
        characters: {
            'ВзрослыйГотов': { name: 'ВзрослыйГотов', mood: 'спокоен', ageSaid: 28, ptype: 'INTJ', temper: 'phlegmatic', life: { marry: 'yes', kids: 'love', own: 'want' }, bornChecked: true, orientChecked: true, orient: 'hetero', rel: { friend: 20, romance: 0 } },
            'ВзрослыйПустой': { name: 'ВзрослыйПустой', mood: 'спокоен', ageSaid: 28, ptype: 'INTJ', temper: 'phlegmatic', life: null, bornChecked: true, orientChecked: true, orient: 'hetero', rel: { friend: 20, romance: 0 } },
            'Ребёнок': { name: 'Ребёнок', mood: 'весел', ageSaid: 11, ptype: 'ENFP', temper: 'sanguine', life: null, bornChecked: true, orientChecked: true, orient: 'none', rel: { friend: 50, romance: 0, formal: 'kin' } },
        },
    };
    const up = buildUserPrompt({ botName: 'ВзрослыйГотов', userName: 'Ева', mainNames: ['ВзрослыйГотов', 'ВзрослыйПустой', 'Ребёнок'], kind: 'chat', clock }, stLife, DEFAULT_SETTINGS.modules);
    assert.ok(!up.includes('ВзрослыйГотов: want_marry'), 'заполненный взрослый ГГ не должен снова просить want_marry');
    assert.ok(up.includes('ВзрослыйПустой: want_marry'), 'пустой взрослый ГГ должен просить want_marry');
    assert.ok(!up.includes('Ребёнок: want_marry'), 'ребёнок не должен просить want_marry');

    // loreSectionsFor: однофамильцы/тёзки по имени и одноабзацное био главного бота
    const sameFirst = [
        { comment: 'Иван Петров', key: ['Иван Петров'], content: 'Age: 31. Кузнец.' },
        { comment: 'Иван Сидоров', key: ['Иван Сидоров'], content: 'Age: 45. Купец.' },
    ];
    const petrovSec = loreSectionsFor(sameFirst, 'Иван Петров', ['Иван Сидоров']);
    assert.ok(petrovSec.includes('Age: 31') && !petrovSec.includes('Age: 45'), 'не должно цеплять тёзку по имени Иван Сидоров');

    const singlePara = 'Лорд Влад — бессмертный вампир и хозяин замка. Однажды он нанял кучера Марка.';
    assert.equal(loreSectionsFor(singlePara, ['Марк'], ['Лорд Влад']), '', 'биография Лорда Влада в одном абзаце не должна утекать Марку');

    // charAge: born.y: null + ageSaid: 14 при fantasy now.y: 100 -> 14 (а не 100)
    assert.equal(charAge({ born: { y: null, m: 5, d: 10 }, ageSaid: 14 }, { now: { y: 100, m: 5, d: 10 } }), 14);

    // cleanCharacter: boolean chem_now.score отклоняется
    const boolChem = cleanCharacter({ name: 'Виктор', chem_now: { score: false, why: 'булево' } });
    assert.equal(boolChem.chemNow, undefined);

    // advance: многодневный скачок + время суток не перепрыгивает лишний день
    const cal = normCalendar({ type: 'greg' });
    const adv = advance(cal, { y: 2026, m: 5, d: 10, h: 9, mi: 0 }, ['Прошло два дня. Утром он проснулся.'], { step: 5 });
    assert.deepEqual(adv.t, { y: 2026, m: 5, d: 12, h: 8, mi: 0 });
});

await testAsync('аудит Phase 2: chatRequest при 400 с несколькими параметрами убирает оба за один ретрай', async () => {
    clearRejectedParamCache();
    const bodies = [];
    const fetchMulti = async (_url, init) => {
        const b = JSON.parse(init.body);
        bodies.push(b);
        if ('temperature' in b || 'reasoning_effort' in b) {
            return { ok: false, status: 400, headers: new Headers({ 'content-type': 'application/json' }), text: async () => '400: Unknown parameters `temperature` and `reasoning_effort`' };
        }
        return { ok: true, status: 200, headers: new Headers({ 'content-type': 'application/json' }), json: async () => ({ choices: [{ message: { content: 'multi-ok' } }] }), text: async () => '' };
    };
    const res = await chatRequest({ apiKind: 'openai', apiEndpoint: 'https://multi.example/v1', apiKey: 'sk-123456', apiModel: 'opus-4-7', thinking: 'low' }, 's', 'u', 4000, fetchMulti);
    assert.equal(res, 'multi-ok');
    assert.equal(bodies.length, 2, 'оба параметра должны сброситься за один ретрай');
    assert.equal('temperature' in bodies[1], false);
    assert.equal('reasoning_effort' in bodies[1], false);
    clearRejectedParamCache();
});

test('аудит Phase 2: renderClock cm-days пустое -> 30, safeCls на evRow, safeBgUrl на аватарках и CSS caledit в ui.css', () => {
    const cal = normCalendar({ type: 'greg' });
    const tNow = { y: 2026, m: 5, d: 10, h: 12, mi: 0 };
    const clockHtml = renderClock({
        unset: false,
        t: tNow,
        cal,
        draft: tNow,
        open: true,
        calOpen: true,
        calDraft: { name: 'Тест', era: '', months: [{ name: 'Май', days: '' }], weekdays: ['Пн'] },
        today: [{ name: 'Событие', month: 5, day: 10, kind: '"><img src=x onerror=alert(1)>' }],
        upcoming: [{ name: 'Скоро', month: 5, day: 11, inDays: 1, dateText: '11 мая', kind: '"><svg onload=alert(1)>' }],
        holidays: [],
        monthNames: MONTHS_RU,
    });
    assert.ok(/data-iw-clock-in="cm-days-0"[^>]*value="30"/.test(clockHtml), 'пустое cm-days должно подставлять 30, а не 0');
    assert.ok(!/<img\b/i.test(clockHtml) && !/<svg[^>]*onload/i.test(clockHtml), 'evRow должен зачищать e.kind через safeCls');

    const tabsBad = renderTabs({
        state: { order: ['Виктор'], characters: { 'Виктор': { name: 'Виктор', mood: 'ок' } } },
        mains: ['Виктор'],
        view: 'main:Виктор',
        avatarFor: () => "javascript:alert(1)",
        persona: { key: 'Ева', name: 'Ева', avatar: "https://example.com/a'\"().png" },
    });
    assert.ok(!tabsBad.includes('javascript:'), 'javascript: URL должен блокироваться в photoHtml');
    assert.ok(tabsBad.includes('%27') && tabsBad.includes('%22') && tabsBad.includes('%28'), 'опасные символы CSS url(...) должны percent-кодироваться');

    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    const styleCss = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
    assert.ok(uiCss.includes('.iw-panel .iw-clock-caledit'), '.iw-clock-caledit должен быть в ui.css');
    assert.ok(!styleCss.includes('.iw-clock-caledit'), '.iw-clock-caledit не должен оставаться в style.css');
});

// Phase 2 fixes (#65, #66): насыщенность генерации, мемы, loreText, regex-ключи в loreSectionsFor, мобильный CSS и z-index
test('богатая генерация (#65): mergeTraits minBase: 4, mergeDream добор шагов, mergeCharacter добор wants/fears, промпты и memeRule', () => {
    // 1. mergeTraits с minBase: 4 добирает недостающие kind: 'base' без паузы и без traitChangedAt, не меняя поведение minBase: 0
    const oldTraits = {
        traits: [{ name: 'упрямый', kind: 'base', about: 'из семьи' }],
        traitChangedAt: 5,
    };
    const freshTraits = {
        traits: [
            { name: 'упрямый', kind: 'base' },
            { name: 'скрытный', kind: 'base', about: 'молчит о прошлом' },
            { name: 'верный', kind: 'base', about: 'держит слово' },
            { name: 'наблюдательный', kind: 'base', about: 'замечает детали' },
            { name: 'лишний', kind: 'base' },
            { name: 'озлобленный', kind: 'new', why: 'ссорa' },
        ],
    };
    const r0 = mergeTraits(oldTraits, freshTraits, 6, { minBase: 0 });
    assert.equal(r0.traits.length, 1, 'при minBase: 0 в кулдаун новые черты не добавляются');
    const r4 = mergeTraits(oldTraits, freshTraits, 6, { minBase: 4 });
    assert.equal(r4.traits.length, 4, 'при minBase: 4 добирает до 4 базовых черт даже внутри TRAIT_COOLDOWN');
    assert.equal(r4.changedAt, 5, 'traitChangedAt не сдвигается при базовом доборе');
    assert.ok(r4.traits.every(t => t.kind === 'base'));

    // 2. mergeDream добирает этапы пока out.steps.length < 3 даже внутри DREAM_COOLDOWN
    const oldDream = {
        dream: { title: 'Открыть мастерскую', steps: [{ text: 'Найти помещение', done: false }], plus: '' },
        dreamChangedAt: 4,
    };
    const nextDream = mergeDream(oldDream, {
        title: 'Открыть мастерскую',
        steps: [{ text: 'Найти помещение', done: false }, { text: 'Купить инструменты', done: false }, { text: 'Набрать учеников', done: false }],
    }, 5);
    assert.equal(nextDream.steps.length, 3, 'при < 3 шагов мечта добирает этапы даже внутри DREAM_COOLDOWN');

    // 3. mergeCharacter разрешает добрать wants и fears (maxNew: MAX_GOALS), когда oldActive < 2
    const oldSparse = {
        name: 'Гена',
        mood: 'собран',
        wants: [{ text: 'выпить кофе', status: 'active' }],
        fears: [{ text: 'опоздать', status: 'active', strength: 1 }],
    };
    const freshGoals = cleanCharacter({
        name: 'Гена',
        mood: 'собран',
        wants: [{ text: 'выпить кофе', status: 'active' }, { text: 'найти работу', status: 'active' }, { text: 'помириться с братом', status: 'active' }],
        fears: [{ text: 'опоздать', status: 'active' }, { text: 'потерять дом', status: 'active' }, { text: 'остаться одному', status: 'active' }],
    });
    const merged = mergeCharacter(oldSparse, freshGoals, DEFAULT_SETTINGS.modules, {});
    assert.equal(merged.wants.filter(w => w.status === 'active').length, 3);
    assert.equal(merged.fears.filter(f => f.status === 'active').length, 3);

    // 4. buildUserPrompt отмечает недозаполненные traits (< 4), wants (< 2), fears (< 2), dream (< 3 этапов)
    const sparseState = {
        order: ['Гена'],
        characters: {
            'Гена': {
                name: 'Гена', mood: 'устал', ptype: 'ISTP', temper: 'phlegmatic', ageSaid: 26, orient: 'hetero',
                bornChecked: true, orientChecked: true, life: { marry: 'no', kids: 'neutral', own: 'no' },
                traits: [{ name: 'упрямый', kind: 'base', about: 'x' }],
                wants: [{ text: 'выспаться', status: 'active' }],
                fears: [{ text: 'сорваться', status: 'active' }],
                dream: { title: 'Уехать', steps: [{ text: 'Собрать вещи', done: false }] },
                rel: { friend: 10, romance: 0 },
            },
        },
    };
    const up = buildUserPrompt({ botName: 'Гена', userName: 'Ева', mainNames: ['Гена'], kind: 'chat' }, sparseState, DEFAULT_SETTINGS.modules);
    assert.ok(up.includes('[Нужно дописать в этом ответе'));
    assert.ok(up.includes('traits (добрать до 4–5)'));
    assert.ok(up.includes('wants (добрать до 3–4)'));
    assert.ok(up.includes('fears (добрать до 3–4)'));
    assert.ok(up.includes('dream (с 3–5 этапами)'));

    // 5. buildSystemPrompt (firstRun) и memeRule при memeDue не поощряют пропуск в обычных сценах
    const sysFirst = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Гена', userName: 'Ева', mainNames: ['Гена'], firstRun: true, memeDue: true, memeEvery: 6, memeOffer: ['macro'] });
    assert.ok(sysFirst.includes('заполни всю основу личности целиком') && sysFirst.includes('4–7 черт'));
    assert.ok(!sysFirst.includes('Если смешного повода совсем нет — не пиши.'));
    const mr = memeRule({ memeOffer: ['macro'], forced: false });
    assert.ok(!mr.includes('Если смешного повода совсем нет — не пиши.') && mr.includes('подбери живой юмористический'));
});

test('loreText, regex-ключи в loreSectionsFor (#65) и мобильный/Phone-ST CSS (#66)', () => {
    // 1. loreText: constant: true вперёд, вырезает /.../ regex-ключи из заголовка, continue при слишком длинной записи
    const entries = [
        { comment: 'Гигант', key: ['Гигант'], order: 200, constant: false, content: 'Г'.repeat(1800) },
        { comment: 'Мелкая запись', key: ['Мелкая'], order: 10, constant: false, content: 'Короткая важная деталь.' },
        { comment: 'Сеттинг', key: ['/^\\bsetting\\b/i', 'Мир'], order: 1, constant: true, content: 'Описание мира и эпохи.' },
    ];
    const lt = loreText(entries, 1200);
    assert.ok(lt.startsWith('• Сеттинг — Мир: Описание мира и эпохи.'), 'constant-запись должна идти первой без regex-ключей');
    assert.ok(lt.includes('Мелкая запись'), 'после слишком длинной записи цикл должен continue, чтобы уместились более короткие');
    assert.ok(!lt.includes('/^\\bsetting\\b/i'), 'regex-ключи не должны засорять title');

    // 2. loreSectionsFor: regex-ключи /\bGleb\b/i матчатся чисто без «bgleb b i»
    const glebSec = loreSectionsFor([
        { comment: 'Инцел', key: ['/\\bGleb\\b/i', 'Глеб'], content: 'Age: 22. Сидит дома.' },
    ], { name: 'Глеб', aliases: ['Gleb'] }, []);
    assert.ok(glebSec.includes('Age: 22'), 'regex-ключ /\\bGleb\\b/i должен матчиться чисто');

    // 3. CSS проверки: мобильный grid для кнопок шапки, mobile/coarse perf-блок и высокий z-index #iw_host
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    const styleCss = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
    assert.ok(!/@media\s*\(max-width:\s*760px\)[\s\S]*?\.iw-panel\s+\.iw-head-acts\s+\.iw-acts[^}]*grid-template-columns:\s*auto/.test(uiCss), 'в @media (max-width: 760px) .iw-acts не должен сжимать «Чат» до auto');
    assert.ok(/@media\s*\(max-width:\s*760px\)[\s\S]*?\.iw-panel\s+\.iw-head-acts\s+\.iw-acts[\s\S]*?grid-template-columns:\s*minmax\(0,\s*\.92fr\)\s*minmax\(0,\s*1\.18fr\)\s*minmax\(0,\s*1\.05fr\)/.test(uiCss), 'в ui.css должен быть мобильный grid-template-columns (.92fr / 1.18fr / 1.05fr) для .iw-acts');
    assert.ok(/@media\s*\(max-width:\s*380px\)[\s\S]*?\.iw-panel\s+\.iw-head-acts\s+\.iw-acts[\s\S]*?grid-template-columns:\s*minmax\(0,\s*\.86fr\)\s*minmax\(0,\s*1\.2fr\)\s*minmax\(0,\s*1\.04fr\)/.test(uiCss), 'в @media (max-width: 380px) должен быть grid-template-columns (.86fr / 1.2fr / 1.04fr) для .iw-acts');
    assert.ok(/@media\s*\(max-width:\s*760px\)\s*,\s*\(pointer:\s*coarse\)[\s\S]*?\.iw-panel\s+\.iw-npc-ico[\s\S]*?filter:\s*none\s*!important/.test(uiCss), 'в ui.css должен быть мобильный perf-блок с filter: none');
    const zMatch = styleCss.match(/#iw_host\[data-iw-open="1"\]\s*\{[^}]*z-index:\s*(\d+)/);
    assert.ok(zMatch && Number(zMatch[1]) >= 2147483150, 'открытый #iw_host должен быть выше #gp-overlay (2147483050)');
});

test('ageFromText (#71): отсекает ложные числа («в 18 лет», «с 18 лет», «18 лет назад», «at age 18») и берёт реальный возраст', () => {
    assert.equal(ageFromText('В 18 лет уехала из дома.'), null);
    assert.equal(ageFromText('С 18 лет работает в архиве.'), null);
    assert.equal(ageFromText('Это случилось 18 лет назад.'), null);
    assert.equal(ageFromText('18 лет спустя они снова встретились.'), null);
    assert.equal(ageFromText('Живёт там 18 лет.'), null);
    assert.equal(ageFromText('Он старше на 18 лет.'), null);
    assert.equal(ageFromText('Left home at age 18.'), null);
    assert.equal(ageFromText('Moved away 18 years ago.'), null);
    assert.equal(ageFromText('В 18 лет уехала, сейчас ей 26 лет.'), 26);
    assert.equal(ageFromText('Возраст: 27'), 27);
    assert.equal(ageFromText('Ева, 24 года'), 24);
    assert.equal(ageFromText('21 years old'), 21);
});

// #85 & #86: застой желаний/страхов, глубина разбора бота, бюджет, Phone-ST смешанные сообщения и стриминг-лаги
test('цели, глубина бота и стриминг/Phone-ST (#85 & #86): mergeGoals pinned headroom, промпты, responseBudget, PHONE_ST_SYS_RE, livePreview', () => {
    // 1. mergeGoals: MAX_GOALS = 4; с 2 закреплёнными cap = 6 (4+2), без закреплённых держится MAX_GOALS = 4
    assert.equal(MAX_GOALS, 4);
    const withPinned = mergeGoals(
        [
            { text: 'Найти брата', status: 'active', pinned: true },
            { text: 'Сохранить архив', status: 'active', pinned: true },
            { text: 'Выпить кофе', status: 'active' },
        ],
        [
            { text: 'Найти брата', status: 'active' },
            { text: 'Сохранить архив', status: 'active' },
            { text: 'Выпить кофе', status: 'active' },
            { text: 'Поговорить с Евой', status: 'active' },
            { text: 'Проверить замок', status: 'active' },
            { text: 'Выйти на балкон', status: 'active' },
        ],
        { done: 'done', dropped: 'dropped', cycle: 4, maxNew: 4 },
    );
    assert.equal(withPinned.filter(w => w.status === 'active').length, 6, 'при 2 закреплённых должен оставаться запас под новые желания (cap = 4 + 2)');

    const unpinnedFull = mergeGoals(
        [
            { text: 'Цель 1', status: 'active' },
            { text: 'Цель 2', status: 'active' },
            { text: 'Цель 3', status: 'active' },
            { text: 'Цель 4', status: 'active' },
        ],
        [
            { text: 'Цель 1', status: 'active' },
            { text: 'Цель 2', status: 'active' },
            { text: 'Цель 3', status: 'active' },
            { text: 'Цель 4', status: 'active' },
            { text: 'Цель 5', status: 'active' },
        ],
        { done: 'done', dropped: 'dropped', cycle: 4, maxNew: 4 },
    );
    assert.equal(unpinnedFull.filter(w => w.status === 'active').length, 4, 'без закреплённых активных желаний не больше MAX_GOALS = 4');

    // 2. buildSystemPrompt и buildWishesPrompt: сценические желания + ротация dropped/gone, chem_now без подавления, 3–4 цели
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Виктор', userName: 'Ева', mainNames: ['Виктор'] });
    assert.ok(sys.includes('желания по текущей сцене') && sys.includes('"dropped"'), 'в wants должна быть ротация с dropped');
    assert.ok(sys.includes('"gone"') && sys.includes('освободить место новому'), 'в fears должна быть ротация с gone');
    assert.ok(!sys.includes('chem_now не пиши вовсе'), 'в chem_now не должно быть запрета писать при отсутствии сдвига');

    const wishes = buildWishesPrompt({ botName: 'Виктор', userName: 'Ева' }, { name: 'Виктор', mood: 'спокоен' });
    assert.ok(wishes.system.includes('wants — 3–4 желания') && wishes.system.includes('fears — 3–4 страха'));

    // 3. responseBudget: расширенный бюджет >= 1200 на 1 главного героя (600 + 1200 = 1800)
    const plainBudget = responseBudget(mergeSettings({ budgetCap: 16000 }), { kind: 'chat', mains: 1, npcs: 0, model: 'plain-model' });
    assert.ok(plainBudget >= 1800, `ожидался бюджет >= 1800 для 1 ГГ, получено ${plainBudget}`);

    // 4. index.js: PHONE_ST_SYS_RE пропускает только silent|log, а livePreview при скрытой панели пропускает тяжёлый разбор и рендерит через renderPanelNow
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(/const PHONE_ST_SYS_RE\s*=\s*\/<!--\\s\*tel:\(\?:silent\|log\)\\s\*-->\/i/.test(idxSrc));
    assert.ok(!idxSrc.includes('PHONE_ST_MARKER_RE'));
    const liveBlock = idxSrc.slice(idxSrc.indexOf('function livePreview('), idxSrc.indexOf('async function analyze('));
    assert.ok(liveBlock.includes('if (!el || el.hidden || live.hidden) return;'));
    assert.ok(liveBlock.includes('renderPanelNow();') && !liveBlock.includes('renderAll();'));
});

test('мобильная кнопка «Лорбук» (#91): углы не режутся, скобки ui.css сходятся, .iw-books/.iw-books-menu выровнены', () => {
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    const cleanCss = uiCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
    const opens = (cleanCss.match(/\{/g) || []).length;
    const closes = (cleanCss.match(/\}/g) || []).length;
    assert.equal(opens, closes, `дисбаланс скобок в ui.css: {=${opens}, }=${closes}`);

    const splitBlocks = [...uiCss.matchAll(/[^\n}]*\.iw-act-split\s*>\s*\.iw-act\s*\{[^}]*\}/g)].map(m => m[0]);
    assert.ok(splitBlocks.length > 0);
    for (const blk of splitBlocks) {
        assert.ok(!/border-(?:top|bottom)-right-radius\s*:\s*10px/i.test(blk), `лепестковые углы не должны перебиваться 10px: ${blk}`);
    }

    const mobIdx = uiCss.indexOf('@media (max-width: 760px)');
    const mobBlock = uiCss.slice(mobIdx);
    assert.ok(/\.iw-panel\s+\.iw-head-acts\s+\.iw-books\s*\{[^}]*display:\s*block/.test(mobBlock));
    assert.ok(/\.iw-panel\s+\.iw-head-acts\s+\.iw-books-btn\s*\{[^}]*position:\s*absolute/.test(mobBlock));
    assert.ok(/\.iw-panel\s+\.iw-head-acts\s+\.iw-books-menu\s*\{[^}]*right:\s*-96px/.test(mobBlock));
});

test('баг-репорт #Б-7, эльфийский возраст и анти-помогатор: bornFromText, ageFromText, loreSectionsFor strictTarget, score 0', () => {
    // 1. #Б-7: Фаина, Алира, София, Андрей, Марина
    assert.deepEqual(bornFromText('Female, Russian, 25 years old (March 13, 2001; Pisces).'), { d: 13, m: 3, y: 2001 });
    assert.equal(ageFromText('Alira Irene Laura Ver (Veronskaya), Алира, 22, female, 172 cm, Russian-Spanish'), 22);
    assert.equal(ageFromText('Sofia Andreyevna Volnova. Female, 3, born April 7, 2023'), 3);
    assert.equal(ageFromText('## Andrey Viktorovich Volnov\n54, 182 cm, design engineer.'), 54);
    assert.equal(ageFromText('## Marina Olegovna Volnova\n51, 169 cm, art teacher.'), 51);
    const lore = [
        { comment: 'Родители Фаины', keys: ['Волнов', 'Волнова', 'Andrey', 'Marina'], content: '## Andrey Viktorovich Volnov\n54, 182 cm, design engineer.\n## Marina Olegovna Volnova\n51, 169 cm, art teacher.' },
        { comment: 'София', keys: ['Sofia', 'София', 'Volnova'], content: 'Sofia Andreyevna Volnova. Female, 3, born April 7, 2023' },
    ];
    assert.equal(loreSectionsFor(lore, ['Faina', 'Фаина'], ['Andrey', 'Marina', 'Sofia', 'Alira'], { strictTarget: true }), '');
    assert.ok(loreSectionsFor(lore, ['Andrey Viktorovich Volnov', 'Андрей Волнов'], ['Faina', 'Marina', 'Sofia', 'Alira'], { strictTarget: true }).includes('54, 182 cm'));
    assert.ok(loreSectionsFor(lore, ['Marina Olegovna Volnova', 'Марина Волнова'], ['Faina', 'Andrey', 'Sofia', 'Alira'], { strictTarget: true }).includes('51, 169 cm'));
    assert.ok(!loreSectionsFor(lore, ['Andrey Viktorovich Volnov'], ['Marina Olegovna Volnova'], { strictTarget: true }).includes('Marina'));

    // 2. Буллит с внутренними ##-подзаголовками тоже режется чисто
    const bulletLore = '• Родители Фаины, Волнов, Волнова: ## Andrey Viktorovich Volnov\n54, 182 cm.\n## Marina Olegovna Volnova\n51, 169 cm.';
    assert.equal(loreSectionsFor(bulletLore, ['Faina', 'Фаина'], ['Andrey', 'Marina'], { strictTarget: true }), '');
    assert.ok(loreSectionsFor(bulletLore, ['Andrey Viktorovich Volnov'], ['Faina', 'Marina'], { strictTarget: true }).includes('54, 182 cm'));

    // 3. Долгоживущие расы / markdown-возраст (**Age:** 73)
    assert.equal(ageFromText('**Age:** 73 (young by elven standards — roughly equivalent to a human in her mid-twenties)'), 73);
    assert.equal(ageFromText('Age: **42**'), 42);
    assert.equal(ageFromText('Мы дружим 4 года.'), null);

    // 4. Анти-помогатор: score: 0 / now_score: 0, директивы в system/inject/attr
    const tpl = JSON.parse(responseTemplate(DEFAULT_SETTINGS.modules));
    assert.equal(tpl.characters[0].impression.score, 0);
    assert.equal(tpl.characters[0].impression.now_score, 0);
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Эскель', userName: 'Илме', mainNames: ['Эскель'] });
    assert.ok(sys.includes('режим «помогатора»'));
    assert.ok(sys.includes('**Age:** 73'));
    assert.ok(!sys.includes('хочется её защитить'));
    assert.ok(!sys.includes('успел перехватить Эвелин'));
    const st = { order: ['Эскель'], characters: { 'Эскель': { name: 'Эскель', g: 'm', mood: 'хмур', traits: [{ name: 'сдержанный', kind: 'base' }], likes: ['тишина'], chem: { level: 'neutral' } } } };
    assert.ok(buildInjection(st, DEFAULT_SETTINGS.modules, 'Илме').includes('eager helpers'));
    assert.ok(buildAttrInjection(st, 'Илме', 'medium', { mode: 'always' }).includes('artificially friendly'));
});

test('система бесплодия: infertileFromText, cleanLife, lifeText, no_family, renderPanel, взрослая персона', () => {
    assert.equal(infertileFromText('Witcher mutations, Trial of the Grasses'), true);
    assert.equal(infertileFromText('Он бесплоден после Испытания Травами.'), true);
    assert.equal(infertileFromText('She is infertile and cannot have children.'), true);
    assert.equal(infertileFromText('не бесплоден'), false);
    assert.equal(infertileFromText('not infertile'), false);
    assert.equal(infertileFromText('стерильная повязка на ране'), false);
    assert.equal(infertileFromText('бесплодная пустыня на севере'), false);

    // can: 'no' сбрасывает when/count, но сохраняет want_kids ('want' — «хочет, но не может»)
    const life = cleanLife({ marry: 'yes', kids: 'love', can: 'no', own: 'want', when: 'now', count: 2 });
    assert.equal(life.can, 'no');
    assert.equal(life.own, 'want');
    assert.equal(life.when, '');
    assert.equal(life.count, 0);
    assert.equal(lifeEmpty(life), false);
    assert.equal(lifeText(life), 'брак: хочет; дети: любит; свои: хочет, но не может иметь детей (бесплодие)');
    assert.equal(lifeText({ can: 'no', own: 'no' }), 'свои: не может иметь детей (бесплодие)');

    // плоские поля от модели (can_kids / infertile)
    const ch = cleanCharacter({ name: 'Эскель', g: 'm', can_kids: 'no', want_kids: 'want', kids_when: 'later', kids_count: 2 });
    assert.equal(ch.life.can, 'no');
    assert.equal(ch.life.own, 'want');
    assert.equal(ch.life.when, '');
    assert.equal(ch.life.count, 0);

    // если заполнено только can: 'no' (автодетект из карточки), no_family всё равно запрашивается
    const onlyCanState = { order: ['Эскель'], characters: { 'Эскель': { name: 'Эскель', g: 'm', life: { can: 'no' }, ageSaid: 80 } } };
    const compact = JSON.parse(compactState(onlyCanState, DEFAULT_SETTINGS.modules, null, { mains: ['Эскель'] }));
    assert.equal(compact.characters[0].no_family, true);
    assert.equal(compact.characters[0].family.can, 'no');
    const up = buildUserPrompt({ botName: 'Эскель', userName: 'Илме', mainNames: ['Эскель'] }, onlyCanState, DEFAULT_SETTINGS.modules);
    assert.ok(up.includes('can_kids'));

    // взрослая персона разрешена в shouldSkipLife
    assert.equal(shouldSkipLife({ name: 'Илме', persona: true, ageSaid: 73 }), false);
    assert.equal(shouldSkipLife({ name: 'София', ageSaid: 3 }), true);

    // renderPanel прячет «Когда»/«Сколько» и показывает заметку о бесплодии
    const html = renderPanel({
        state: onlyCanState,
        settings: DEFAULT_SETTINGS,
        theme: 'diary',
        view: 'main:Эскель',
        mains: ['Эскель'],
        npcKeys: [],
        roster: null,
    });
    assert.ok(html.includes('data-iw-life="can"'));
    assert.ok(!html.includes('iw-life-infertile'));
    assert.ok(html.includes('iw-life-ctl'));
    assert.ok(html.includes('Фертильность'));
    assert.ok(html.includes('бесплодие'));
    assert.ok(html.includes('в норме'));
    assert.ok(!html.includes('Иметь детей'));
    assert.ok(!html.includes('data-iw-life="when"'));
    assert.ok(!html.includes('data-iw-life="count"'));
});

test('часть A: Брак и дети — обёртка .iw-life-ctl при замках, нет .iw-life-infertile, cleanLife до 420 по словам', () => {
    const longWhy = 'Кочевая ведьмачья жизнь и мутации не оставляют ему места для собственных детей, но он мягок и неравнодушен к чужим — однажды спас ребёнка от василиска и хранит старую деревянную лошадку в седельной сумке, хотя никогда в этом никому не признаётся и уходит раньше рассвета.';
    const life = cleanLife({ can: 'no', own: 'want', kids: 'love', why: longWhy });
    assert.equal(life.why, longWhy);
    assert.ok(life.why.length > 200);

    const lockedState = {
        order: ['Геральт'],
        characters: {
            'Геральт': {
                name: 'Геральт',
                g: 'm',
                ageSaid: 90,
                life: { marry: 'no', kids: 'love', can: 'no', own: 'want', why: longWhy },
                lifeLock: { marry: true, kids: true, can: true, own: true },
            },
        },
    };
    const html = renderPanel({ state: lockedState, settings: DEFAULT_SETTINGS, theme: 'diary', view: 'main:Геральт', mains: ['Геральт'], npcKeys: [], roster: null });
    assert.ok(!html.includes('iw-life-infertile'));
    const rows = html.match(/<label class="iw-life-row[^"]*">[\s\S]*?<\/label>/g) || [];
    assert.equal(rows.length, 4);
    for (const r of rows) {
        assert.ok(r.includes('<span class="iw-life-ctl">'));
        assert.ok(r.includes('iw-life-lock'));
    }
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(!css.includes('.iw-life-infertile'));
    assert.ok(css.includes('.iw-life-ctl'));
    assert.ok(css.includes('grid-template-columns: minmax(0, 1fr) 22px;'));
    assert.ok(css.includes('.iw-life-sel.iw-unk { color: var(--iw-muted); }'));
    assert.ok(!css.includes('.iw-life-sel.iw-unk { color: var(--iw-muted); font-style: italic; }'));
    assert.ok(!css.includes('.iw-life-locked .iw-life-sel'));
    assert.ok(css.includes('.iw-life-sel:focus { outline: none; }'));
});

test('часть B: часы сцены — точечный HUD-штамп, clockPace, <think> и запрет округления 12:43→13:00', () => {
    const hud = 'Среда · 20 мая 2026 · 12:43 · Берлин, Митте, офис лейбла, переговорная № 3';
    const st = findStamp(hud, normCalendar({ type: 'greg' }));
    assert.ok(st && st.time && st.time.h === 12 && st.time.mi === 43);
    assert.equal(findStamp('Он сказал, что в 10:30 будет встреча, и ушёл.', normCalendar({ type: 'greg' })), null);

    const reply = '<think>' + 'слово '.repeat(800) + '</think>Он коротко кивнул и посмотрел на часы.';
    assert.equal(guessStep([reply], 'manual'), 0);
    assert.ok(guessStep([reply], 'slow') >= 1 && guessStep([reply], 'slow') <= 2);
    assert.ok(guessStep([reply], 'normal') >= 1 && guessStep([reply], 'normal') <= 5);
    assert.ok(guessStep([reply], 'fast') >= 3 && guessStep([reply], 'fast') <= 15);
    assert.equal(mergeSettings({ clockPace: 'bogus' }).clockPace, 'normal');
    assert.equal(mergeSettings({ clockPace: 'slow' }).clockPace, 'slow');

    const cal = normCalendar({ type: 'greg' });
    const cur = { y: 2026, m: 5, d: 20, h: 12, mi: 43 };
    const fix = sceneTimeFix(cal, cur, { time: '13:00', date: null, said: 'в переговорной № 3' }, ['Они сидели в переговорной № 3 и обсуждали контракт.']);
    assert.equal(fix, null);
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Бот', userName: 'Игрок', mainNames: ['Бот'], clockNow: '2026-05-20 12:43' });
    assert.ok(sys.includes('Не округляй время'));
});

test('часть C: тост слухов без дубля названия и стили .iw-prop/.iw-g-ava в .iw-toasts', () => {
    const rumor = { form: 'post', era: 'modern', source: 'Анонимный берлинский паблик', text: 'На Адмиральбрюкке спокойно.' };
    const postHtml = renderToast({ type: 'rumor', who: rumor.source, text: rumor.text, rumor }, 'dark');
    assert.ok(!postHtml.includes('iw-toast-who'));
    assert.ok(postHtml.includes('iw-g-ava'));

    const newsHtml = renderToast({ type: 'rumor', who: 'Вестник', text: 'Новость дня', rumor: { form: 'news', era: 'retro', source: 'Вестник', text: 'Новость дня' } }, 'diary');
    assert.ok(!newsHtml.includes('iw-toast-who'));
    const talkHtml = renderToast({ type: 'rumor', who: 'Трактирщик', text: 'Тихо стало', rumor: { form: 'talk', era: 'medieval', who: 'Трактирщик', text: 'Тихо стало' } }, 'diary');
    assert.ok(!talkHtml.includes('iw-toast-who'));

    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(css.includes(':is(.iw-panel, .iw-toasts) .iw-pf-post .iw-g-ava'));
    assert.ok(css.includes('.iw-toasts .iw-toast-rumor .iw-prop'));
});

test('часть D: мультибот и НПС — изоляция желаний, страхов и лавки через [Досье]', () => {
    const info = {
        botName: 'Горин',
        userName: 'Марья',
        card: 'СЕКРЕТЫ ГОРИНА ЯЩЕРИЦЫ',
        isCardOwner: false,
        dossier: { who: 'сестра Ванко', age: 19, loreSnippet: 'Любит вышивать и мечтает уехать в город.' },
        messages: ['Горин рычал на Марью.'],
    };
    const w = buildWishesPrompt(info, { name: 'Аня', traits: [{ name: 'упрямая' }] });
    assert.ok(w.system.includes('Аня'));
    assert.ok(w.user.includes('[Досье: Аня]'));
    assert.ok(!w.user.includes('СЕКРЕТЫ ГОРИНА ЯЩЕРИЦЫ'));

    const r = buildRewardsPrompt(info, { name: 'Аня', traits: [{ name: 'упрямая' }] });
    assert.ok(r.system.includes('Аня'));
    assert.ok(r.user.includes('[Досье: Аня]'));
    assert.ok(!r.user.includes('СЕКРЕТЫ ГОРИНА ЯЩЕРИЦЫ'));

    const multiUp = buildUserPrompt({ botName: 'Горин и компания', userName: 'Марья', card: 'Три героя', mainNames: ['Аня', 'Ванко', 'Горин'] }, emptyState(), DEFAULT_SETTINGS.modules);
    assert.ok(multiUp.includes('[Карточка мультибота'));
});

test('часть E: Вещий сон — прок, закреплённый бафф, 3-ступенчатая инъекция, decayState, compactState, cancelReward и UI', () => {
    assert.equal(hasPropheticGift('Обладает даром предвидения и видит вещие сны.'), true);
    assert.equal(hasPropheticGift('Обычный человек, не провидец, нет дара предвидения.'), false);
    assert.equal(propheticChance(true), 0.45);
    assert.equal(propheticChance(false), 0.08);
    assert.equal(rollPropheticDream({ hasGift: true, alreadyActive: true, rng: () => 0.01 }), false);
    assert.equal(rollPropheticDream({ hasGift: true, rng: () => 0.3 }), true);
    assert.equal(rollPropheticDream({ hasGift: false, rng: () => 0.3 }), false);
    assert.equal(rollPropheticDream({ hasGift: false, rng: () => 0.05 }), true);

    const dream = cleanNightDream({ who: 'Гера', tone: 'вещий', text: 'Ворон бьётся в окно.', omen: 'Придёт письмо с чёрной печатью' });
    assert.equal(dream.tone, 'вещий');
    assert.equal(dream.omen, 'Придёт письмо с чёрной печатью');

    const ch = { name: 'Гера', g: 'f', dreams: [dream], buffs: [] };
    const b1 = attachProphecyBuff(ch, dream, { maxTurns: 12 });
    const b2 = attachProphecyBuff(ch, dream, { maxTurns: 12 });
    assert.equal(b1.id, b2.id);
    assert.equal(ch.buffs.length, 1);

    let st = { order: ['Гера'], purse: 50, characters: { 'Гера': ch } };
    assert.ok(buildProphecyInjection(st, 'Игрок').includes('Start subtly leading'));
    const compact = JSON.parse(compactState(st, DEFAULT_SETTINGS.modules, null, { mains: ['Гера'] }));
    assert.deepEqual(compact.characters[0].prophecy_pending, ['Придёт письмо с чёрной печатью']);

    st = decayState(st, 3);
    assert.equal(st.characters['Гера'].buffs.length, 1);
    assert.equal(st.characters['Гера'].buffs[0].age, 3);
    assert.ok(buildProphecyInjection(st, 'Игрок').includes('in this or the next reply'));

    st = decayState(st, 3);
    assert.equal(st.characters['Гера'].buffs[0].age, 6);
    assert.ok(buildProphecyInjection(st, 'Игрок').includes('MUST fulfill this omen'));

    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Гера', userName: 'Игрок', mainNames: ['Гера'], hasProphecies: true, propheticHint: { roll: ['Гера'], gifted: ['Гера'] } });
    assert.ok(sys.includes('prophecy_fulfilled'));
    assert.ok(sys.includes('tone: "вещий"'));

    const bn = buffNotes(st.characters['Гера'], 'Гера');
    assert.ok(bn.includes('iw-note-prophecy'));
    assert.ok(!bn.includes('монеты вернутся'));
    const ncPending = nightCard(dream, 0, true, st.characters['Гера'].buffs);
    assert.ok(ncPending.includes('iw-night-pending'));
    const ncDone = nightCard(Object.assign({}, dream, { fulfilled: true, fulfilledHow: 'гонец принёс письмо' }), 0, true, []);
    assert.ok(ncDone.includes('iw-night-fulfilled'));
    assert.match(ncDone, /гонец принёс письмо/i);

    const cancelled = cancelReward(st.characters['Гера'], b1.id, st);
    assert.equal(cancelled, 0);
    assert.equal(st.purse, 50);
    assert.equal(st.characters['Гера'].buffs.length, 0);

    // защита от вечного зависания: на 12-м ответе снимается
    const ch2 = { name: 'Гера', buffs: [] };
    attachProphecyBuff(ch2, dream, { maxTurns: 12 });
    const expired = decayState({ order: ['Гера'], characters: { 'Гера': ch2 } }, 12);
    assert.equal(expired.characters['Гера'].buffs.length, 0);

    // при снятии вещего сна уведомление не должно писать про возврат 0 монет
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(idxSrc.includes("wasBuff && wasBuff.kind === 'prophecy'"));
    assert.ok(idxSrc.includes('вещий сон снят.'));
    assert.ok(idxSrc.includes('else if (back > 0) notice('));
});

test('кнопка #iw_fab: suppressClick и lastToggle ПОСЛЕ togglePanel против закрытия при долгом рендере', () => {
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    const start = idxSrc.indexOf('function addFab()');
    const end = idxSrc.indexOf('function markFab(', start);
    assert.ok(start > 0 && end > start);
    const body = idxSrc.slice(start, end);
    assert.ok(body.includes('let suppressClick = false;'));
    assert.ok(body.includes('armSuppress()'));
    const puIdx = body.indexOf("else if (e.type === 'pointerup')");
    assert.ok(puIdx > 0);
    const puBlock = body.slice(puIdx, puIdx + 420);
    const supPos = puBlock.indexOf('suppressClick = true;');
    const togPos = puBlock.indexOf('togglePanel();');
    const ltPos = puBlock.indexOf('lastToggle = Date.now();');
    assert.ok(supPos >= 0 && togPos > supPos && ltPos > togPos);
});

test('мемы: все 149 форматов рендерятся со стресс-строками без поломки, и flex-шапки переносятся на мобильных', () => {
    const formats = Object.keys(MEME_DEFS);
    assert.ok(formats.length >= 149, `expected >= 149 formats, got ${formats.length}`);
    const longTitle = 'Новогоднее настроение (из строчки ответа игрока) и очень длинный заголовок';
    const longTop = 'Застряло на этапе внутренней планерки Haru & Rui уже третий час подряд';
    const longBot = 'Очень длинная нижняя подпись для проверки переноса без переполнения';
    const stressLines = [
        { who: 'Отправлено (игрок) — длинное название этапа', text: 'Два коротких абзаца, чуть-чуть паники и надежда дойти до ёлки живыми <img src=x onerror=alert(1)>' },
        { who: 'Перехвачено (бот)', text: 'Очень длинное сообщение с подробностями и белым шумом для проверки ширины карточки' },
        { who: 'Задержано на сортировке', text: 'Ещё одна длинная строка со статусом и комментарием для проверки 360px экрана' },
        { who: 'Ожидается к празднику', text: 'Финальный пункт списка в карточке мема без горизонтального вылета' },
    ];
    for (const f of formats) {
        const html = memeBody({ format: f, title: longTitle, top: longTop, bottom: longBot, who: longTitle, text: longTop, source: longTop, lines: stressLines, score: 4 });
        assert.ok(typeof html === 'string' && html.length > 0, `empty render for ${f}`);
        assert.ok(!html.includes('[object Object]'), `[object Object] in ${f}`);
        assert.ok(!/\bNaN\b/.test(html), `NaN in ${f}`);
        assert.ok(!/\bundefined\b/.test(html), `undefined in ${f}`);
        assert.ok(!/<img\b/i.test(html) || !/onerror=/i.test(html.replace(/&lt;[^&]*&gt;/g, '')), `unescaped img in ${f}`);
    }
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    // ни в одной из 3 новых волн нет overflow-wrap: anywhere (он сплющивает заголовки до 1 буквы)
    const wavesStart = css.indexOf('/* ----- Мемы: интерфейсные и документные форматы');
    assert.ok(wavesStart > 0);
    assert.ok(!css.slice(wavesStart).includes('overflow-wrap: anywhere'), 'overflow-wrap: anywhere found in new meme CSS');
    for (const sel of ['.iw-mdlv-head', '.iw-mhgl-lot', '.iw-mowl-head', '.iw-mdep-row', '.iw-mscr-row', '.iw-ming-row']) {
        const idx = css.indexOf(sel + ' {');
        assert.ok(idx > 0, `missing ${sel}`);
        const block = css.slice(idx, css.indexOf('}', idx));
        assert.ok(block.includes('flex-wrap: wrap'), `${sel} must have flex-wrap: wrap`);
    }
    const dlvI = css.slice(css.indexOf('.iw-mdlv-head i {'), css.indexOf('}', css.indexOf('.iw-mdlv-head i {')));
    assert.ok(!dlvI.includes('flex: none'));
    const hglI = css.slice(css.indexOf('.iw-mhgl-lot i {'), css.indexOf('}', css.indexOf('.iw-mhgl-lot i {')));
    assert.ok(!hglI.includes('flex: none'));
});

test('пресеты подключений API: mergeSettings, рендер без утечки ключа, редактирование зодиака в index.js', () => {
    const s = mergeSettings({
        source: 'custom',
        apiKind: 'openai',
        apiEndpoint: 'https://api.rout.my/v1',
        apiKey: 'sk-SUPER-SECRET-KEY-123456',
        apiModel: 'gemini-3.8-flash',
        apiPresets: [
            { id: 'p1', name: 'Роутер', apiKind: 'openai', apiEndpoint: 'https://api.rout.my/v1', apiKey: 'sk-SUPER-SECRET-KEY-123456', apiModel: 'gemini-3.8-flash', apiModels: ['gemini-3.8-flash'] },
            { id: '', name: 'Битый' },
        ],
        apiPresetId: 'p1',
    });
    assert.equal(s.apiPresets.length, 1);
    assert.equal(s.apiPresetId, 'p1');
    const html = renderSettingsForm(s, { variant: 'diary', open: { connect: true, 'connect-g0': true } });
    assert.ok(html.includes('data-iw-preset-pick="1"'));
    assert.ok(html.includes('saveApiPresetNew') && html.includes('saveApiPresetCur') && html.includes('delApiPreset'));
    assert.ok(html.includes('api.rout.my') && html.includes('gemini-3.8-flash'));
    // ключ API НИКОГДА не попадает в option текста пресета
    const selectPart = html.slice(html.indexOf('data-iw-preset-pick'), html.indexOf('</select>', html.indexOf('data-iw-preset-pick')));
    assert.ok(!selectPart.includes('sk-SUPER-SECRET-KEY-123456'));

    // логгер рекурсивно затирает apiPresets[].apiKey
    const clean = sanitizeData({ apiPresets: s.apiPresets });
    assert.equal(clean.apiPresets[0].apiKey, '[СКРЫТО]');

    // ручная правка даты не привязывается насильно обратно к midZ
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(idxSrc.includes('isApprox && zTouched && midZ'));
    assert.ok(idxSrc.includes('fillLifeFromCards(state)'));
});

test('новые интерфейсные и документные мемы: voice, call, mailru, wiki, notes, rx, bestiary (+ алиасы и XSS)', () => {
    const xss = '<img src=x onerror=alert(1)>';
    const cases = [
        { format: 'voice', cls: 'iw-meme-voice', input: { format: 'voice', who: 'Ева', top: '04:38', text: 'Короче, слушай, вообще не то', bottom: '03:54' } },
        { format: 'call', cls: 'iw-meme-call', input: { format: 'call', who: 'Здравый смысл', top: 'звонит 8-й раз', emoji: '📞', lines: [{ text: 'Сбросить' }, { text: 'Ответить' }] } },
        { format: 'mailru', cls: 'iw-meme-mailru', input: { format: 'otvety', title: 'Зачем я опять это сказал?', who: 'Ученик', text: 'Поздно, теперь живи с этим', source: 'Мудрец (14820)' } },
        { format: 'wiki', cls: 'iw-meme-wiki', input: { format: 'wikipedia', title: 'Ужин в 23:45', top: 'Эта статья — о катастрофе.', text: 'Событие произошло внезапно.', lines: [{ who: 'Причина', text: 'упрямство' }] } },
        { format: 'notes', cls: 'iw-meme-notes', input: { format: 'applenotes', top: 'Сегодня, 04:12', title: 'Черновик извинений', text: 'Прости, но вообще-то…', lines: [{ text: 'переписать утром', val: 0 }] } },
        { format: 'rx', cls: 'iw-meme-rx', input: { format: 'prescription', who: 'Геральт', title: 'Хронический пафос', lines: [{ text: 'Трогать траву 3 раза в день' }], source: 'Лекарь Оксенфурта' } },
        { format: 'bestiary', cls: 'iw-meme-bestiary', input: { format: 'codex', title: 'Усталый ворчун', top: 'Опасность: средняя', emoji: '🐺', lines: [{ who: 'Слабости', text: 'тёплый чай' }], text: 'Не спорить до завтрака.' } },
    ];
    for (const c of cases) {
        const cleaned = cleanMeme(c.input);
        assert.ok(cleaned, `${c.format} не должен возвращать null`);
        assert.equal(cleaned.format, c.format);
        const html = memeBody(cleaned);
        assert.ok(html.includes(c.cls), `${c.format}: ожидался класс ${c.cls}`);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), `${c.format}: не должно быть undefined/NaN`);
        // XSS-проверка по всем полям
        const dirty = cleanMeme({
            format: c.format,
            who: xss,
            top: xss,
            bottom: xss,
            title: xss,
            text: xss,
            source: xss,
            emoji: xss,
            lines: [{ who: xss, text: xss, val: 1 }, { who: xss, text: xss, val: 0 }],
        });
        const dirtyHtml = memeBody(dirty);
        assert.ok(!/<img/i.test(dirtyHtml), `${c.format}: XSS в HTML не экранирован!`);
        assert.ok(/&lt;img/i.test(dirtyHtml), `${c.format}: ожидался экранированный текст &lt;img`);
    }
    // Проверка алиасов
    assert.equal(cleanMeme({ format: 'voicemsg', text: 'тест' }).format, 'voice');
    assert.equal(cleanMeme({ format: 'phonecall', who: 'Совесть', top: 'звонит' }).format, 'call');
    assert.equal(cleanMeme({ format: 'diagnosis', title: 'Усталость', lines: [{ text: 'Спать' }] }).format, 'rx');
    assert.equal(cleanMeme({ format: 'monster', title: 'Драма', text: 'Бежать' }).format, 'bestiary');

    // Проверка NO_POST / POSTLIKE и баланса новых CSS-классов
    const renderSrc = fs.readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
    assert.ok(renderSrc.includes("'call', 'notes'"));
    assert.ok(renderSrc.includes("'likeif', 'mailru'"));
});

test('вторая волна CSS/SVG мемов: 14 форматов (bank..rating), алиасы, score у taxi и XSS-защита', () => {
    const xss = '<img src=x onerror=alert(1)>';
    const cases = [
        { format: 'bank', cls: 'iw-meme-bank', input: { format: 'bankpush', source: 'Банк', title: '−100% достоинства', top: 'Сомнительные решения', bottom: 'Остаток: 0,42' } },
        { format: 'polygraph', cls: 'iw-meme-polygraph', input: { format: 'liedetector', who: 'Геральт', lines: [{ text: 'Я спокоен' }, { text: 'Мне всё равно' }] } },
        { format: 'taxi', cls: 'iw-meme-taxi', input: { format: 'uber', who: 'Плотва', score: 99, title: 'Повышенный спрос', top: 'через 3 мин', bottom: 'ехать молча' } },
        { format: 'wasted', cls: 'iw-meme-wasted', input: { format: 'youdied', top: 'Хотел как лучше', title: 'ПОТРАЧЕНО', bottom: 'сказал не то' } },
        { format: 'simsqueue', cls: 'iw-meme-simsqueue', input: { format: 'sims', who: 'Ева', lines: [{ text: 'Уйти спать' }, { text: 'Устроить драму' }], bottom: '− −' } },
        { format: 'blackbox', cls: 'iw-meme-blackbox', input: { format: 'flightrecorder', title: 'Запись №1', lines: [{ who: '21:04:01', text: 'Всё ок' }, { who: '21:04:05', text: '*треск*' }], bottom: '[СИГНАЛ ПОТЕРЯН]' } },
        { format: 'owl', cls: 'iw-meme-owl', input: { format: 'duolingo', who: 'Здравый смысл', top: '5 дн.', text: 'Мы под дверью', emoji: '🦉' } },
        { format: 'haggle', cls: 'iw-meme-haggle', input: { format: 'avitochat', title: 'Гордость', top: '500 ₽', lines: [{ who: 'Покупатель', text: 'За шоколадку?' }, { who: 'Продавец', text: 'Нет' }] } },
        { format: 'fine', cls: 'iw-meme-fine', input: { format: 'penalty', who: 'Виктор', top: '№ 404', title: 'Превышение пафоса', bottom: 'извинения' } },
        { format: 'credits', cls: 'iw-meme-credits', input: { format: 'directedby', top: 'Что может пойти не так?', who: 'КАРМА', bottom: 'В ролях: мы' } },
        { format: 'tarot', cls: 'iw-meme-tarot', input: { format: 'tarotcards', title: 'Что будет?', lines: [{ who: 'Туз Грабель', text: 'уже было' }, { who: 'Шут', text: 'сейчас' }, { who: 'Башня', text: 'финал' }] } },
        { format: 'complaint', cls: 'iw-meme-complaint', input: { format: 'complaintbook', who: 'Гость', text: 'Шумно!', bottom: 'Принято.', source: 'Администрация' } },
        { format: 'delivery', cls: 'iw-meme-delivery', input: { format: 'parcel', title: 'Здравый смысл', top: 'Задерживается', lines: [{ who: 'Склад', text: 'выбыл' }, { who: 'Утерян', text: 'не нашли' }] } },
        { format: 'rating', cls: 'iw-meme-rating', input: { format: 'netflix', top: '18+', title: 'Серия 4', lines: [{ text: 'плохие решения' }, { text: 'неловкое молчание' }] } },
    ];
    for (const c of cases) {
        const cleaned = cleanMeme(c.input);
        assert.ok(cleaned, `${c.format} не должен возвращать null`);
        assert.equal(cleaned.format, c.format);
        if (c.format === 'taxi') assert.equal(cleaned.score, 5, 'score у taxi должен ограничиваться 1..5');
        const html = memeBody(cleaned);
        assert.ok(html.includes(c.cls), `${c.format}: ожидался класс ${c.cls}`);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), `${c.format}: не должно быть undefined/NaN`);
        const dirty = cleanMeme({
            format: c.format,
            who: xss,
            top: xss,
            bottom: xss,
            title: xss,
            text: xss,
            source: xss,
            emoji: xss,
            score: 3,
            lines: [{ who: xss, text: xss, val: 1 }, { who: xss, text: xss, val: 0 }, { who: xss, text: xss, val: 1 }],
        });
        const dirtyHtml = memeBody(dirty);
        assert.ok(!/<img/i.test(dirtyHtml), `${c.format}: XSS в HTML не экранирован!`);
        assert.ok(/&lt;img/i.test(dirtyHtml), `${c.format}: ожидался экранированный текст &lt;img`);
    }
    const renderSrc = fs.readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
    assert.ok(renderSrc.includes("'bank', 'taxi', 'owl', 'haggle'"));
});

test('третья волна CSS/SVG мемов: 10 форматов (без ballot и triage), алиасы, score и XSS-защита', () => {
    assert.equal(MEME_DEFS.ballot, undefined, 'ballot не должен добавляться');
    assert.equal(MEME_DEFS.triage, undefined, 'triage не должен добавляться');
    const xss = '<img src=x onerror=alert(1)>';
    const cases = [
        { format: 'gmaps', cls: 'iw-meme-gmaps', input: { format: 'googlemaps', title: 'Кухня', score: 0, top: 'Закрыто', text: 'Больше не зайду', bottom: 'Уйти' } },
        { format: 'queue', cls: 'iw-meme-queue', input: { format: 'ticketqueue', top: 'Д-404', title: 'Без драмы', who: '87 человек', bottom: 'вечность' } },
        { format: 'screentime', cls: 'iw-meme-screentime', input: { format: 'screentime', title: '9 ч 48 мин', top: '+340%', lines: [{ who: 'Отрицание', text: '6 ч', val: 60 }, { who: 'Ворчание', text: '3 ч', val: 40 }] } },
        { format: 'wizard', cls: 'iw-meme-wizard', input: { format: 'win98', title: 'Установка', text: 'Мало места', bottom: 'Нужно 2 МБ', lines: [{ text: 'Далее' }] } },
        { format: 'ingredients', cls: 'iw-meme-ingredients', input: { format: 'nutrition', title: 'Герой, 100 г', lines: [{ who: 'Сарказм', text: '78%' }], bottom: 'Следы травм' } },
        { format: 'departures', cls: 'iw-meme-departures', input: { format: 'airport', title: 'Рейсы', lines: [{ who: 'План А', text: 'ОТМЕНЁН' }] } },
        { format: 'subtitles', cls: 'iw-meme-subtitles', input: { format: 'cc', top: 'Герой', text: '[тяжёлый вздох]', pose: 'facepalm' } },
        { format: 'unlock', cls: 'iw-meme-unlock', input: { format: 'gacha', title: 'Невыспавшийся герой', score: 9, top: 'ЛЕГЕНДА', emoji: '✨', text: 'ворчать' } },
        { format: 'shazam', cls: 'iw-meme-shazam', input: { format: 'shazam', top: 'Не найдено', title: 'Тишина', who: 'Тараканы' } },
        { format: 'dsmsg', cls: 'iw-meme-dsmsg', input: { format: 'darksouls', text: 'Попробуй бегство', score: -5 } },
    ];
    for (const c of cases) {
        const cleaned = cleanMeme(c.input);
        assert.ok(cleaned, `${c.format} не должен возвращать null`);
        assert.equal(cleaned.format, c.format);
        if (c.format === 'gmaps') assert.equal(cleaned.score, 1, 'score у gmaps должен зажиматься в 1..5');
        if (c.format === 'unlock') assert.equal(cleaned.score, 5, 'score у unlock должен зажиматься в 1..5');
        if (c.format === 'dsmsg') assert.equal(cleaned.score, 0, 'score у dsmsg должен быть >= 0');
        const html = memeBody(cleaned);
        assert.ok(html.includes(c.cls), `${c.format}: ожидался класс ${c.cls}`);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), `${c.format}: не должно быть undefined/NaN`);
        const dirty = cleanMeme({
            format: c.format,
            who: xss,
            top: xss,
            bottom: xss,
            title: xss,
            text: xss,
            source: xss,
            emoji: xss,
            score: 3,
            lines: [{ who: xss, text: xss, val: 50 }, { who: xss, text: xss, val: 50 }],
        });
        const dirtyHtml = memeBody(dirty);
        assert.ok(!/<img/i.test(dirtyHtml), `${c.format}: XSS в HTML не экранирован!`);
        assert.ok(/&lt;img/i.test(dirtyHtml), `${c.format}: ожидался экранированный текст &lt;img`);
    }
    const renderSrc = fs.readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
    assert.ok(renderSrc.includes("'gmaps', 'screentime', 'unlock', 'shazam'"));
});

test('аудит 1.0.19+: вещий сон не утекает в лавку, life.why и can=no не теряют/не протекают, parseBorn кастомных календарей, полиграф и грамота', () => {
    // 1. buildBuyInjection не должен выводить prophecy-баффы в блок лавки
    const stProp = {
        order: ['Гера'],
        characters: {
            'Гера': {
                name: 'Гера',
                buffs: [
                    { id: 'pr1', kind: 'prophecy', title: 'Вещий сон', effect: 'Найдёт ключ на перроне', left: 1, age: 0, maxAge: 12 },
                ],
            },
        },
    };
    assert.equal(buildBuyInjection(stProp, 'Игрок'), '', 'prophecy не должен попадать в buildBuyInjection');

    // 2. mergeCharacter: приписка life.why ставит filled=true, а can='no' очищает stale when/count
    const oldLife = { name: 'Гера', g: 'm', life: { marry: 'yes', kids: 'love', can: 'no', own: 'want', when: '', count: 0, why: '' } };
    const freshLife = { name: 'Гера', life: { marry: 'yes', kids: 'love', can: 'yes', own: 'want', when: 'later', count: 2, why: 'Ведьмачьи мутации.' } };
    const merged = mergeCharacter(oldLife, freshLife, { life: true }, {});
    assert.equal(merged.life.can, 'no');
    assert.equal(merged.life.why, 'Ведьмачьи мутации.');
    assert.equal(merged.life.when, '');
    assert.equal(merged.life.count, 0);

    // 3. carryOwnEdits сохраняет отметку fulfilled у вещего сна при повторном разборе
    const baseDr = { order: ['Гера'], characters: { 'Гера': { name: 'Гера', dreams: [{ text: 'Разбитые часы', tone: 'вещий', at: 1 }] } } };
    const ownDr = { order: ['Гера'], characters: { 'Гера': { name: 'Гера', buffs: [], dreams: [{ text: 'Разбитые часы', tone: 'вещий', at: 1, fulfilled: true, fulfilledHow: 'Часы разбились' }] } } };
    const carried = carryOwnEdits(baseDr, ownDr, 5);
    assert.equal(carried.characters['Гера'].dreams[0].fulfilled, true);
    assert.equal(carried.characters['Гера'].dreams[0].fulfilledHow, 'Часы разбились');

    // 4. infertileFromText отсекает переносные фразы («бесплодные попытки/усилия/поиски»)
    assert.equal(infertileFromText('Все его бесплодные попытки и бесплодные поиски ничего не дали.'), false);
    assert.equal(infertileFromText('Он бесплоден после Испытания Травами.'), true);

    // 5. parseBorn принимает даты кастомных календарей (>12 месяцев, >31 дня)
    const customCal = buildCustomCalendar({ months: Array.from({ length: 16 }, (_, i) => ({ name: `Мес${i + 1}`, days: 40 })) });
    assert.deepEqual(parseBorn('35.14', customCal), { d: 35, m: 14 });
    assert.equal(parseBorn('35.14'), null);

    // 6. renderToast корректно рендерит слух формы talk без поля form и прячет дубль who у whisper
    const tTalk = renderToast({ type: 'rumor', who: 'Слухи', rumor: { text: 'Говорят, он вернулся.' } }, 'diary');
    assert.ok(tTalk.includes('iw-toast-rumor') && !tTalk.includes('iw-toast-who'));
    const tWhisp = renderToast({ type: 'rumor', who: 'Шепчутся', rumor: { form: 'whisper', text: 'Тихо шепчутся в коридоре.' } }, 'diary');
    assert.ok(!tWhisp.includes('iw-toast-who'));

    // 7. CSS полиграфа (цвет в конце background), грамоты (нижний отступ под печать) и тёмных нативных тем
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(!/\.iw-meme-polygraph\s*\{[^}]*background:\s*#f5f9f2\s+repeating-linear-gradient/.test(uiCss), 'polygraph background color must be in final layer');
    assert.ok(/\.iw-meme-cert\s*\{[^}]*padding:\s*14px 16px 46px/.test(uiCss), 'certificate needs bottom padding for seal');
    assert.ok(uiCss.includes('.iw-theme-arcana, .iw-theme-nav) .iw-night-fulfilled'));
    assert.ok(uiCss.includes('.iw-theme-arcana, .iw-theme-nav) .iw-life-sel option'));

    // 8. index.js & clock.js: fillLifeFromCards в analyze(), защита manual в applySceneTime + sceneTimeFix, сохранение prophecy в buy()
    const calG = normCalendar({ type: 'greg' });
    assert.equal(sceneTimeFix(calG, { y: 2026, m: 12, d: 25, h: 12, mi: 0 }, { time: '12:10', said: 'он вздохнул и посмотрел в окно' }, 'он вздохнул и посмотрел в окно', { pace: 'manual' }), null, 'manual pace не должен сдвигать время без реальной метки времени в said');
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(idxSrc.includes('fillOrientFromCards(state);\n        fillLifeFromCards(state);') || idxSrc.includes('fillOrientFromCards(state);\r\n        fillLifeFromCards(state);'));
    assert.ok(idxSrc.includes("const manualPace = settings().clockPace === 'manual';"));
    assert.ok(idxSrc.includes("b.kind === 'prophecy' ? ((b.age || 0) + lag) < (b.maxAge || 12)"));
    assert.ok(idxSrc.includes("if (kind === 'dreams' && item && Array.isArray(ch.buffs))"));
});

test('часы и кнопка галочки: скрытые summary/thinking/reasoning, сокращённые месяцы, запрет дрейфа +10 мин и контраст .iw-clock-apply', () => {
    const cal = normCalendar({ type: 'greg' });
    const reasonBlock = '<details><summary>reasoning.</summary>' + Array.from({ length: 12 }, (_, i) => `<p>step ${i + 1} 19:00</p>`).join('\n') + '</details>';
    const sceneToggle = '<details><summary><svg viewBox="0 0 24 24"><path d="M1 1"/></svg> Среда · 1 июля 2026 · 21:37 · Центр города</summary>' + Array.from({ length: 12 }, (_, i) => `<div>note ${i + 1}</div>`).join('\n') + '</details>';
    const prose = Array.from({ length: 25 }, (_, i) => `Абзац ${i + 1} истории без часов.`).join('\n');
    const msg1 = `${reasonBlock}\n${sceneToggle}\n${prose}`;
    const st1 = findStamp(msg1, cal);
    assert.deepEqual(st1 && st1.date, { d: 1, m: 7, y: 2026 });
    assert.deepEqual(st1 && st1.time, { h: 21, mi: 37 });
    const adv1 = advance(cal, { y: 2026, m: 7, d: 1, h: 21, mi: 30 }, [msg1], { step: 'auto', pace: 'normal' });
    assert.equal(adv1.why, 'stamp');
    assert.deepEqual(adv1.t, { y: 2026, m: 7, d: 1, h: 21, mi: 37 });

    const prefilled = Array.from({ length: 12 }, (_, i) => `размышление ${i + 1} 04:00`).join('\n') + '\n</thinking>\n' + sceneToggle + '\n' + prose;
    const st2 = findStamp(prefilled, cal);
    assert.deepEqual(st2 && st2.time, { h: 21, mi: 37 });

    const buriedEnd = prose + '\n' + sceneToggle;
    const st3 = findStamp(buriedEnd, cal);
    assert.deepEqual(st3 && st3.date, { d: 1, m: 7, y: 2026 });
    assert.deepEqual(st3 && st3.time, { h: 21, mi: 37 });

    // Разные форматы дат (запятая + день недели, сокращённый месяц, две соседние строки)
    const fmtA = findStamp('1 июля, среда, 2026 | 21:37', cal);
    assert.deepEqual(fmtA && fmtA.date, { d: 1, m: 7, y: 2026 });
    assert.deepEqual(fmtA && fmtA.time, { h: 21, mi: 37 });
    const fmtB = findStamp('01 июл 2026 | 21:37', cal);
    assert.deepEqual(fmtB && fmtB.date, { d: 1, m: 7, y: 2026 });
    assert.deepEqual(fmtB && fmtB.time, { h: 21, mi: 37 });
    const fmtC = findStamp('⏰ 21:37 |\n📆 Ср, 01 июл 2026 |', cal);
    assert.deepEqual(fmtC && fmtC.date, { d: 1, m: 7, y: 2026 });
    assert.deepEqual(fmtC && fmtC.time, { h: 21, mi: 37 });

    // Запрет непроизвольного сдвига на +10 мин без реальной метки времени в said
    const cur = { y: 2026, m: 7, d: 1, h: 21, mi: 37 };
    assert.equal(sceneTimeFix(cal, cur, { time: '21:47', date: null, said: 'гроза над двором' }, 'Гроза над двором не стихает.'), null);
    assert.deepEqual(sceneTimeFix(cal, cur, { time: '21:47', date: null, said: 'на часах было 21:47' }, 'Она глянула — на часах было 21:47.'), { y: 2026, m: 7, d: 1, h: 21, mi: 47 });
    assert.equal(sceneTimeFix(cal, cur, { time: '21:47', date: null, said: null }, 'Спокойный разговор.', { pace: 'manual' }), null);

    // «дошёл до окна» не должно добавлять 25 минут
    assert.ok(guessStep(['Он дошёл до окна и обернулся.'], 'normal') <= 5);

    // Активная кнопка применения времени не должна использовать --iw-block-bg для цвета галочки
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    const applyRules = uiCss.split(/\r?\n/).filter(l => l.includes('iw-clock-apply:not(:disabled)') && l.includes('color:'));
    assert.ok(applyRules.length >= 1);
    for (const r of applyRules) {
        assert.ok(!r.includes('var(--iw-block-bg'), `Непрозрачный цвет галочки обязателен: ${r}`);
    }
});

test('GLM off/low thinking, repairJson, английские инъекции, персона life, мемы и бейдж работы', () => {
    // 1. Упрощённый THINKING_OPTIONS (4 опции), миграция high → medium, умное 'авто' для любых моделей
    assert.deepEqual(THINKING_OPTIONS.map(x => x[0]), ['low', 'medium', 'off', 'chat']);
    assert.equal(mergeSettings({ thinking: 'high' }).thinking, 'medium');
    assert.deepEqual(thinkingBodyFor('low', 'openai', 'mistral-large'), {});
    assert.deepEqual(thinkingBodyFor('low', 'openai', 'claude-opus-4-6'), { reasoning_effort: 'low' });
    assert.deepEqual(thinkingBodyFor('low', 'openai', 'glm-5.3'), { thinking: { type: 'disabled' } });
    assert.deepEqual(thinkingBodyFor('off', 'openai', 'glm-5.4'), { thinking: { type: 'disabled' } });
    assert.deepEqual(thinkingBodyFor('off', 'openrouter', 'glm-5.4'), { reasoning: { enabled: false } });
    assert.equal(includeBodyWithThinking('', 'low', 'glm-5.3'), 'thinking:\n  type: disabled');
    assert.equal(includeBodyWithThinking('top_k: 40', 'low', 'mistral-large'), 'top_k: 40');
    assert.equal(includeBodyWithThinking('{"top_k":40}', 'off', 'glm-5.4'), '{"top_k":40,"thinking":{"type":"disabled"}}');
    assert.deepEqual(geminiThinkingConfig('off', 'gemini-3.1-pro', 4000), { thinkingLevel: 'minimal' });
    assert.deepEqual(geminiThinkingConfig('off', 'gemini-2.5-flash', 4000), { thinkingBudget: 0 });
    const glmLow = responseBudget(mergeSettings({ budgetCap: 32000, thinking: 'low', source: 'custom', apiKind: 'openai' }), { kind: 'chat', mains: 1, npcs: 0, model: 'glm-5.4' });
    const glmOff = responseBudget(mergeSettings({ budgetCap: 32000, thinking: 'off', source: 'custom', apiKind: 'openai' }), { kind: 'chat', mains: 1, npcs: 0, model: 'glm-5.4' });
    assert.ok(glmLow < 16000, `GLM low не должен раздувать бюджет до 32000, получено ${glmLow}`);
    assert.ok(glmOff < 16000, `GLM off не должен раздувать бюджет до 32000, получено ${glmOff}`);

    // 2. repairJson: неэкранированные кавычки перед ':' и ',' в русском тексте
    const broken = '{"characters":[{"name":"Олег","mood":"спокоен","wants":[{"text":"Сказать: "пойдём", потом уйти","why":"просто: "пора", устал"}]}]}';
    const parsed = extractJson(broken);
    assert.equal(parsed.characters[0].name, 'Олег');
    assert.ok(parsed.characters[0].wants[0].text.includes('пойдём'));

    // 3. Персона: «Брак и дети» (life + family_why) запрашивается, пишется, но не утекает в RP-инъекции
    const evaSt = { order: ['Ева'], characters: { 'Ева': { name: 'Ева', persona: true, g: 'f', ageSaid: 24, mood: 'смущена' } } };
    const evaCompact = JSON.parse(compactState(evaSt, DEFAULT_SETTINGS.modules, null, { mains: ['Олег'] }));
    assert.equal(evaCompact.characters[0].no_family, true);
    const evaSys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Олег', userName: 'Ева', trackPersona: true, mainNames: ['Олег'] });
    assert.ok(/family_why/.test(evaSys) && /для взрослой персоны/i.test(evaSys));
    const evaUp = buildUserPrompt({ botName: 'Олег', userName: 'Ева', trackPersona: true, mainNames: ['Олег'] }, evaSt, DEFAULT_SETTINGS.modules);
    assert.ok(evaUp.includes('Ева:') && evaUp.includes('want_marry') && evaUp.includes('family_why'));
    const evaApplied = applyAnalysis(evaSt, parseAnalysis(JSON.stringify({
        characters: [{ name: 'Ева', family: { marry: 'yes', kids: 'love', can: 'yes', own: 'want', when: 'later', count: 3, why: 'Мечтает о тёплой семье' } }],
    })), DEFAULT_SETTINGS.modules, { userName: 'Ева', persona: true, mains: ['Олег'] }).state;
    assert.equal(evaApplied.characters['Ева'].life.marry, 'yes');
    assert.equal(evaApplied.characters['Ева'].life.own, 'want');
    assert.equal(buildInjection(evaApplied, DEFAULT_SETTINGS.modules, 'Ева'), '');
    assert.equal(buildAttrInjection(evaApplied, 'Ева', 'strong', { mode: 'always' }), '');

    // 4. Компактные английские RP-инъекции (часы, настроение, покупки, вещий сон)
    const cal = normCalendar({ type: 'greg' });
    const ci = clockInjection(cal, { y: 1996, m: 12, d: 28, h: 20, mi: 0 }, { lastSkip: 180 });
    assert.ok(ci.includes('Scene time:') && ci.includes('Elapsed since last scene:'));
    assert.ok(clockInjection(cal, { y: 1996, m: 12, d: 28, h: 20, mi: 0 }, { lastSkip: 180, lang: 'ru' }).includes('Время сцены:'));

    // 5. Разметка мемов без обрезки/скролла/наслоений и тематический индикатор записи
    const povHtml = memeBody({ format: 'pov', top: 'POV: проверяешь дневник', bottom: 'А мем наконец не обрезается' });
    assert.ok(povHtml.includes('iw-mm-stage') && povHtml.includes('iw-mm-top') && povHtml.includes('iw-mm-bot'));
    const mwHtml = memeBody({ format: 'meanwhile', top: 'Тем временем', bottom: 'два запроса в очереди' });
    assert.ok(mwHtml.includes('iw-mmw-top') && mwHtml.includes('iw-mm-stage') && mwHtml.includes('iw-mmw-sub'));
    const ttHtml = memeBody({ format: 'tiktok', who: '@user', text: 'длинное описание' });
    assert.ok(ttHtml.includes('iw-mtt-top') && ttHtml.indexOf('iw-mtt-top') < ttHtml.indexOf('iw-mtt-cap'));
    const trHtml = memeBody({ format: 'trolley', title: 'Выбор', lines: [{ text: 'А' }, { text: 'Б' }] });
    assert.ok(trHtml.includes('iw-mtr-fork') && trHtml.includes('iw-mtr-tracks'));
    const vnHtml = memeBody({ format: 'venn', text: 'Общее', lines: [{ text: 'Левое' }, { text: 'Правое' }] });
    assert.ok(vnHtml.includes('iw-mvn-stage') && vnHtml.includes('iw-mvn-svg') && vnHtml.includes('iw-mvn-mid'));
    const laid = layoutBlocks(['<section class="iw-block iw-b-rumors"></section>', '<section class="iw-block iw-b-memes"></section>'], {});
    assert.ok(laid.includes('iw-b-rumors iw-solo'), 'rumors без пары растягивается, потому что memes полноширинный');
    const hdrBusy = renderHeader(DEFAULT_SETTINGS, 'diary', true);
    assert.ok(!hdrBusy.includes('iw-work-pill'), 'В шапке не должно быть iw-work-pill');
    const panelLive = renderPanel({
        state: { order: ['Олег'], characters: { 'Олег': { name: 'Олег Баринов', mood: 'спокоен' } } },
        settings: DEFAULT_SETTINGS,
        theme: 'diary',
        view: 'main:Олег',
        busy: true,
        busyKind: 'chat',
        avatarFor: () => '',
        mains: ['Олег'],
        npcKeys: [],
        live: { hidden: true, stage: 'write', kind: 'chat', t0: Date.now() - 4000, chars: [{ name: 'Олег Баринов', parts: [] }] },
    });
    assert.ok(panelLive.includes('iw-peek-ring') && panelLive.includes('pathLength="100"') && !panelLive.includes('iw-peek-dot') && panelLive.includes('Пишу: Олег') && panelLive.includes('iw-live-secs'));
    const panelTask = renderPanel({
        state: { order: ['Олег'], characters: { 'Олег': { name: 'Олег Баринов', mood: 'спокоен' } } },
        settings: DEFAULT_SETTINGS,
        theme: 'diary',
        view: 'main:Олег',
        busy: false,
        avatarFor: () => '',
        mains: ['Олег'],
        npcKeys: [],
        live: null,
        writing: true,
        writeText: 'Придумываю мем…',
    });
    assert.ok(panelTask.includes('iw-live-peek iw-live-task') && panelTask.includes('Придумываю мем'));
    const fabHtml = renderFab();
    assert.ok(fabHtml.includes('iw-fab-work') && fabHtml.includes('iw-fab-spin') && fabHtml.includes('pathLength="100"') && !fabHtml.includes('iw-fab-core'));
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(uiCss.includes('overflow-x: clip') && uiCss.includes('overflow-y: visible !important'));
    assert.ok(uiCss.includes('.iw-b-memes { grid-column: 1 / -1; }'));
    assert.ok(!/\.iw-meme[^\{]*\{[^}]*overflow-wrap:\s*anywhere/.test(uiCss), 'В мемах не должно быть overflow-wrap: anywhere');
    assert.ok(!/\.iw-meme :where\([^)]+\)\s*\{[^}]*overflow-x:\s*hidden/.test(uiCss), 'В :where(...) мемов не должно быть overflow-x: hidden');
    assert.ok(uiCss.includes('.iw-peek-ring') && uiCss.includes('@keyframes iw-peek-spin') && uiCss.includes('@keyframes iw-peek-dash') && !uiCss.includes('.iw-work-pill'));
    const styleCss = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
    assert.ok(styleCss.includes('#iw_fab .iw-fab-work') && styleCss.includes('#iw_fab.iw-working .iw-fab-dot') && styleCss.includes('@keyframes iw-fab-spin') && styleCss.includes('@keyframes iw-fab-dash'));
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    for (const needle of ["thinking: ['low', 'medium', 'off', 'chat']", 'function personaHasGaps()', 'function waitAfterCharacterRendered(', 'function diaryWorkLabel()', 'function isDiaryWorking()', 'function syncFabWork()', 'async function flushAutoMeme(', '!personaHasGaps()', 'autoMemeDue', 'if (loreOk)']) {
        assert.ok(idxSrc.includes(needle), `В index.js отсутствует ${needle}`);
    }
});

test('четвёртая волна CSS/SVG мемов: 12 форматов (bunnydream..verdict, без karaoke), алиасы, score и XSS', () => {
    assert.ok(Object.keys(MEME_DEFS).length >= 161, `Ожидалось >= 161 формата, получено ${Object.keys(MEME_DEFS).length}`);
    assert.equal(MEME_DEFS.karaoke, undefined, 'karaoke не должен добавляться');
    const xss = '<img src=x onerror=alert(1)>';
    const cases = [
        { format: 'bunnydream', cls: 'iw-meme-bunnydream', input: { format: 'aobuta', top: 'Этот глупый ведьмак', title: 'не понимает мечту выспаться', text: 'Том о хроническом недосыпе.', source: 'ТОМ 1 · РАНОБЭ' } },
        { format: 'sledstvie', cls: 'iw-meme-sledstvie', input: { format: 'kanevsky', top: '1996 год. Кухня.', text: 'Никто не догадывался, что чайник сгорит.', title: 'Впрочем, это уже совсем другая история.' } },
        { format: 'mchs', cls: 'iw-meme-mchs', input: { format: 'rschs', top: 'ЭКСТРЕННО', title: 'Шквалистый пафос', text: 'Укройтесь под пледом.', source: 'RSCHS · 112' } },
        { format: 'gosuslugi', cls: 'iw-meme-gosuslugi', input: { format: 'mfc', title: 'Спокойный вечер', top: 'Отказ · № 404', text: 'Нет справки о здравом смысле.', source: 'Канцелярия' } },
        { format: 'pvz', cls: 'iw-meme-pvz', input: { format: 'ozon', title: 'Мешок терпения', top: 'Готов к выдаче', who: 'Код: 404-00', bottom: 'Пакет нужен?' } },
        { format: 'feelslike', cls: 'iw-meme-feelslike', input: { format: 'weather', who: 'Кухня', title: '+18°', top: 'Ощущается как −45°', text: 'Ледяное молчание.', emoji: '🌨️' } },
        { format: 'loadtip', cls: 'iw-meme-loadtip', input: { format: 'gametip', top: 'Глава 5', score: 150, text: 'Не верьте словам «всё нормально».' } },
        { format: 'lyrics', cls: 'iw-meme-lyrics', input: { format: 'spotify', top: 'Свет гаснет…', text: 'Я опять всё испортил', title: 'Драма 2026', who: 'Внутренний голос' } },
        { format: 'dashboard', cls: 'iw-meme-dashboard', input: { format: 'checkengine', who: 'Олег', lines: [{ who: 'CHECK КУКУХА', text: 'МИГАЕТ' }, { who: 'ЧАЙ', text: '0%' }], bottom: 'Едем на честном слове' } },
        { format: 'notrobot', cls: 'iw-meme-notrobot', input: { format: 'recaptcha', title: 'Я спокойный человек', top: 'Проверка не пройдена', bottom: 'reDRAMA' } },
        { format: 'match', cls: 'iw-meme-match', input: { format: 'itsamatch', score: 120, lines: [{ who: 'Герой', text: 'устал' }, { who: 'Драма', text: 'тут как тут' }], bottom: 'Написать первым' } },
        { format: 'verdict', cls: 'iw-meme-verdict', input: { format: 'court', who: 'Герой', top: 'ст. 404', title: 'ВИНОВЕН', text: 'Приговорить ко сну и чаю.', source: 'Суд Здравого Смысла' } },
    ];
    for (const c of cases) {
        const cleaned = cleanMeme(c.input);
        assert.ok(cleaned, `${c.format} не должен возвращать null`);
        assert.equal(cleaned.format, c.format);
        if (c.format === 'loadtip' || c.format === 'match') assert.equal(cleaned.score, 100, `score у ${c.format} должен ограничиваться 0..100`);
        const html = memeBody(cleaned);
        assert.ok(html.includes(c.cls), `${c.format}: ожидался класс ${c.cls}`);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), `${c.format}: не должно быть undefined/NaN`);
        const dirty = cleanMeme({
            format: c.format,
            who: xss,
            top: xss,
            bottom: xss,
            title: xss,
            text: xss,
            source: xss,
            emoji: xss,
            score: 50,
            lines: [{ who: xss, text: xss, val: 1 }, { who: xss, text: xss, val: 0 }],
        });
        const dirtyHtml = memeBody(dirty);
        assert.ok(!/<img/i.test(dirtyHtml), `${c.format}: XSS в HTML не экранирован!`);
        assert.ok(/&lt;img/i.test(dirtyHtml), `${c.format}: ожидался экранированный текст &lt;img`);
    }
    const renderSrc = fs.readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
    assert.ok(renderSrc.includes("'mchs', 'gosuslugi', 'pvz', 'feelslike', 'lyrics', 'notrobot', 'match'"));
});

test('Б-15: ложный 4-летний скачок времени в обычном диалоге, точные календарные годы и локальное время суток', () => {
    const cal = normCalendar({ type: 'greg' });
    const sep10 = { y: 2026, m: 9, d: 10, h: 20, mi: 21 };

    // Обычные реплики и ретроспектива с «четыре года» НЕ должны двигать часы
    const falseSkips = [
        '*— Прошло четыре года!* — тихо выдохнул он.',
        'Спустя четыре года он снова стоял перед ней на кухне, хотя с утра не спал.',
        'И вот, спустя четыре года, они сидели друг напротив друга.',
        'Даже через четыре года эта обида не остыла.',
        'Четыре года спустя после их разрыва он всё так же отводил взгляд.',
        'Прошло четыре года, а он так и не научился говорить прямо.',
        'Прошло четыре года после расставания.',
        'Он ответил тихо.\n\nПрошло четыре года с тех пор. Они просто молчали.',
        'Разговор затянулся. „Прошло четыре года!“ — напомнила она.',
    ];
    for (const msg of falseSkips) {
        assert.equal(findSkip(msg), null, `Не должно быть скачка для: ${msg}`);
        const adv = advance(cal, sep10, [msg], { step: 'auto', pace: 'normal' });
        assert.equal(adv.t.y, 2026, `Год не должен прыгать для: ${msg}`);
        assert.equal(adv.t.m, 9, `Месяц не должен прыгать для: ${msg}`);
        assert.equal(adv.t.d, 10, `День не должен прыгать для: ${msg}`);
        assert.equal(adv.why, 'step', `Ожидался обычный step для: ${msg}`);
    }

    // Настоящий таймскип в начале сообщения или после разделителя сцены сохраняется с учётом високосного 2028
    for (const real of ['*Прошло четыре года.*', '***\n\nПрошло четыре года.']) {
        const adv = advance(cal, sep10, [real], { step: 'auto', pace: 'normal' });
        assert.equal(adv.why, 'skip');
        assert.deepEqual([adv.t.y, adv.t.m, adv.t.d, adv.t.h, adv.t.mi], [2030, 9, 10, 20, 21]);
    }

    // Далёкое «с утра» в другом абзаце не сбивает час скачка; рядом со скачком — срабатывает
    const farTod = advance(cal, sep10, ['Прошло два дня. Они ехали молча.\n\nОн вспомнил, как тогда с утра шёл дождь.'], { step: 'auto', pace: 'normal' });
    assert.deepEqual([farTod.t.y, farTod.t.m, farTod.t.d, farTod.t.h], [2026, 9, 12, 20]);
    const nearTod = advance(cal, sep10, ['Прошло два дня. Утром он проснулся.'], { step: 'auto', pace: 'normal' });
    assert.deepEqual([nearTod.t.y, nearTod.t.m, nearTod.t.d, nearTod.t.h], [2026, 9, 12, 8]);
});

test('пятая волна CSS/SVG мемов: 7 форматов (bsod..checkin), 212 всего, алиасы, score и XSS', () => {
    assert.equal(Object.keys(MEME_DEFS).length, 212, `Ожидалось 212 форматов, получено ${Object.keys(MEME_DEFS).length}`);
    const xss = '<img src=x onerror=alert(1)>';
    const cases = [
        { format: 'bsod', cls: 'iw-meme-bsod', input: { format: 'bluescreen', title: 'Перегрузка драмой', top: 'DRAMA_OVERFLOW', score: 150, text: 'Собираем оправдания.' } },
        { format: 'millionaire', cls: 'iw-meme-millionaire', input: { format: 'wwtbam', title: 'Что выбрать?', top: '50:50', lines: [{ text: 'Поговорить' }, { text: 'Выспаться' }, { text: 'Промолчать' }, { text: 'Надумать', val: 1 }] } },
        { format: 'polechudes', cls: 'iw-meme-polechudes', input: { format: 'yakubovich', top: 'Что мешает?', title: 'гордость', who: 'Сектор ДРАМА', text: 'Шкатулка!' } },
        { format: 'kinopoisk', cls: 'iw-meme-kinopoisk', input: { format: 'letterboxd', title: 'Ссора на кухне', top: '2026 · драма', who: '9.2', bottom: 'Без титров', text: 'Шедевр.' } },
        { format: 'antivirus', cls: 'iw-meme-antivirus', input: { format: 'kaspersky', title: 'Чувства.exe', top: 'КРИТИЧЕСКАЯ', text: 'Угроза сну.', lines: [{ text: 'В карантин' }, { text: 'Игнорировать' }] } },
        { format: 'navigator', cls: 'iw-meme-navigator', input: { format: 'yandexnav', top: 'Поверните не туда', title: 'Перестроен', who: '+4 ч', text: 'Камера пафоса.' } },
        { format: 'checkin', cls: 'iw-meme-checkin', input: { format: 'foursquare', who: 'Герой', title: 'Одни и те же грабли', top: 'Мэр · 48-й визит', text: 'Зашёл на минутку.' } },
    ];
    for (const c of cases) {
        const cleaned = cleanMeme(c.input);
        assert.ok(cleaned, `${c.format} не должен возвращать null`);
        assert.equal(cleaned.format, c.format);
        if (c.format === 'bsod') assert.equal(cleaned.score, 100, 'score у bsod должен ограничиваться 0..100');
        const html = memeBody(cleaned);
        assert.ok(html.includes(c.cls), `${c.format}: ожидался класс ${c.cls}`);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), `${c.format}: не должно быть undefined/NaN`);
        const dirty = cleanMeme({
            format: c.format,
            who: xss,
            top: xss,
            bottom: xss,
            title: xss,
            text: xss,
            source: xss,
            emoji: xss,
            score: 50,
            lines: [{ who: xss, text: xss, val: 1 }, { who: xss, text: xss, val: 0 }, { who: xss, text: xss, val: 0 }, { who: xss, text: xss, val: 0 }],
        });
        const dirtyHtml = memeBody(dirty);
        assert.ok(!/<img/i.test(dirtyHtml), `${c.format}: XSS в HTML не экранирован!`);
        assert.ok(/&lt;img/i.test(dirtyHtml), `${c.format}: ожидался экранированный текст &lt;img`);
    }
    const renderSrc = fs.readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
    assert.ok(renderSrc.includes("'bsod', 'kinopoisk', 'antivirus', 'navigator', 'checkin'"));
});

test('1:1 плюмбоб Sims, думающий смайлик ICQ и полное удаление пиксельной темы', () => {
    assert.equal(THEMES.pixel, undefined, 'pixel не должен быть в THEMES');
    assert.equal(validTheme('pixel'), 'diary', 'старый выбор pixel должен переезжать в diary');
    assert.equal(THEME_CARDS.length, 16, `Ожидалось 16 карточек тем (17 базовых включая dark), получено ${THEME_CARDS.length}`);
    assert.equal(THEME_IDS.filter(k => !THEMES[k].base).length, 17, 'Должно быть 17 базовых тем (включая dark)');
    assert.ok(!fs.existsSync(new URL('../src/pixel-icons.js', import.meta.url)), 'src/pixel-icons.js должен быть удалён');

    const styleCss = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8');
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(!styleCss.includes('.iw-theme-pixel'), 'в style.css не должно остаться .iw-theme-pixel');
    assert.ok(!uiCss.includes('.iw-theme-pixel'), 'в ui.css не должно остаться .iw-theme-pixel');
    assert.ok(uiCss.includes('.iw-mfr-f-pixel'), 'шрифт pixel для свободных мемов должен сохраниться');
    assert.ok(!uiCss.includes('#iw-pixelate'), 'не должно остаться #iw-pixelate');

    const fabHtml = renderFab();
    assert.ok(fabHtml.includes('iw-plumbob iw-fab-sims') && fabHtml.includes('iw-pb-orbit-fg'), 'FAB Sims должен быть 3D-плюмбобом SVG с орбитой');
    assert.ok(fabHtml.includes('iw-icq-think iw-fab-icq-think'), 'FAB ICQ должен быть векторным думающим колобком SVG');
    assert.ok(!fabHtml.includes('fab.webp'), 'FAB Sims не должен использовать старый fab.webp');
    assert.ok(styleCss.includes('#iw_fab.iw-theme-sims .iw-fab-work { display: none !important; }'));
    assert.ok(styleCss.includes('@keyframes iw-pb-u0') && styleCss.includes('@keyframes iw-pb-l3'));
    assert.ok(!styleCss.includes('smiles/icq/cs.gif'), 'В style.css не должно остаться обрезанного cs.gif');
    assert.ok(uiCss.includes('smiles/icq/dt.gif') && uiCss.includes('smiles/icq/cs.gif'), 'Внутри окна «Аськи» должны остаться родные гифки QIP');
    assert.ok(/\.iw-theme-sims \.iw-tab \.iw-photo-wrap::before\s*\{[^}]*data:image\/svg\+xml/.test(uiCss), 'плюмбоб над аватаркой Sims должен быть SVG');
    assert.ok(!/\.iw-theme-sims\.iw-dark \.iw-tab \.iw-photo-wrap::before\s*\{[^}]*linear-gradient/.test(uiCss), 'в sims_dark не должно быть старого linear-gradient поверх SVG-плюмбоба');

    const simsPanel = renderPanel({
        state: { order: ['Олег'], characters: { 'Олег': { name: 'Олег Баринов', mood: 'спокоен' } } },
        settings: DEFAULT_SETTINGS,
        theme: 'sims',
        view: 'main:Олег',
        busy: false,
        avatarFor: () => '',
        mains: ['Олег'],
        npcKeys: [],
        live: null,
        writing: true,
        writeText: 'Пишу дневник…',
    });
    assert.ok(simsPanel.includes('iw-peek-sims') && !simsPanel.includes('iw-peek-ring'), 'в Sims live-peek должен быть плюмбоб');
    assert.ok(!/<img\b/i.test(simsPanel), 'в renderPanel не должно быть <img>');

    const icqPanel = renderPanel({
        state: { order: ['Олег'], characters: { 'Олег': { name: 'Олег Баринов', mood: 'спокоен' } } },
        settings: DEFAULT_SETTINGS,
        theme: 'icq',
        view: 'main:Олег',
        busy: false,
        avatarFor: () => '',
        mains: ['Олег'],
        npcKeys: [],
        live: null,
        writing: true,
        writeText: 'Пишу дневник…',
    });
    assert.ok(icqPanel.includes('iw-peek-smile') && icqPanel.includes('cs.png') && icqPanel.includes('cs.gif') && !icqPanel.includes('iw-peek-ring'), 'в ICQ live-peek должен быть родной смайлик cs');
    assert.ok(!/<img\b/i.test(icqPanel), 'в renderPanel не должно быть <img>');
});

test('Б-16: кросс-скриптовый samePerson для йотированных имён и негативные проверки', () => {
    const pairs = [
        ['Ульяна', 'Ulyana'],
        ['Ульяна', 'Uliana'],
        ['Илья', 'Ilya'],
        ['Татьяна', 'Tatyana'],
        ['Дарья', 'Darya'],
        ['Наталья', 'Natalya'],
        ['Софья', 'Sofya'],
        ['София', 'Sofia'],
        ['Юлия', 'Julia'],
        ['Юлия', 'Yulia'],
        ['Ксения', 'Xenia'],
        ['Ксения', 'Ksenia'],
        ['Евгения', 'Yevgenia'],
        ['Дмитрий', 'Dmitry'],
    ];
    for (const [cyr, lat] of pairs) {
        assert.equal(samePerson(cyr, lat), true, `${cyr} должно совпадать с ${lat}`);
        assert.equal(samePerson(lat, cyr), true, `${lat} должно совпадать с ${cyr}`);
    }
    assert.equal(samePerson('Ульяна', 'Елена'), false);
    assert.equal(samePerson('Алира', 'Алина'), false);
    assert.equal(samePerson('Мария', 'Марина'), false);
});

test('Б-16: extractPersonaAliases, isPersonaMatch и parseRoster не пускают персону в NPC', () => {
    const desc = '- Full Name: Ulyana Volkova (Ульяна Волкова)\n- Age: 24';
    const aliases = extractPersonaAliases('Ulyana', desc);
    assert.ok(aliases.some(a => a.includes('Ульяна Волкова')), `aliases=${JSON.stringify(aliases)}`);
    assert.equal(isPersonaMatch('Ульяна', 'Ulyana', aliases), true);
    assert.equal(isPersonaMatch('Ульяна Волкова', 'Ulyana', aliases), true);
    assert.equal(isPersonaMatch('Ульяна Петрова', 'Ulyana', aliases), false, 'другая фамилия не должна склеиваться с однословным именем при известном полном имени персоны');

    const ros = parseRoster(JSON.stringify({
        main: ['Виктор'],
        npc: [
            { name: 'Ульяна', aliases: ['Ulyana'], g: 'f', who: 'главная героиня', role: 'key' },
            { name: 'Ульяна Волкова', g: 'f', who: 'молодая художница', role: 'key' },
            { name: 'Ульяна Петрова', g: 'f', who: 'мать Ульяны', knows_player: 'мать', role: 'minor' },
            { name: 'Антон', g: 'm', who: 'друг Виктора', role: 'major' },
        ],
    }), 'Ulyana', { personaAliases: aliases });
    assert.deepEqual(ros.npc.map(x => x.name), ['Ульяна Петрова', 'Антон']);
});

test('Б-16: applyAnalysis даёт персоне >= 4 черт и сливает дубль через healSplitPersona', () => {
    const broken = {
        order: ['Виктор', 'Ulyana', 'Ульяна'],
        characters: {
            'Виктор': { name: 'Виктор', mood: 'спокоен' },
            'Ulyana': { name: 'Ulyana', persona: true, mood: 'устала', moodlets: [{ emotion: 'усталость', why: 'сцена', weight: 'light', left: 1 }] },
            'Ульяна': {
                name: 'Ульяна',
                g: 'f',
                ptype: 'INFJ-T',
                temper: 'melancholic',
                ptypeNote: 'чуткая',
                temperNote: 'ранимый склад',
                zodiac: 'Скорпион',
                orient: 'hetero',
                life: { marry: 'yes', kids: 'love', can: 'yes', own: 'want', when: 'later', count: 2, why: 'хочет семью' },
                traits: [
                    { name: 'тихая', kind: 'base', about: 'из детства' },
                    { name: 'упрямая', kind: 'base', about: 'держит слово' },
                    { name: 'добрая', kind: 'base', about: 'помогает другим' },
                    { name: 'осторожная', kind: 'base', about: 'обожглась раньше' },
                ],
                wants: [{ text: 'разобраться с прошлым', status: 'active' }],
                fears: [{ text: 'остаться одной', status: 'active', strength: 2 }],
                dream: { title: 'найти дом', steps: [{ text: 'переехать', done: false }, { text: 'устроиться', done: false }, { text: 'завести семью', done: false }] },
            },
        },
    };
    const didHeal = healSplitPersona(broken, 'Ulyana', ['Ульяна Волкова']);
    assert.equal(didHeal, true);
    assert.equal(broken.characters['Ульяна'], undefined, 'дубль НПС «Ульяна» должен быть удалён');
    assert.equal(broken.order.includes('Ульяна'), false);
    const p = broken.characters['Ulyana'];
    assert.equal(p.persona, true);
    assert.equal(p.ptype, 'INFJ-T');
    assert.equal(p.temper, 'melancholic');
    assert.equal(p.life.own, 'want');
    assert.equal(p.traits.length, 4);
    assert.equal(p.dream.steps.length, 3);

    const applied = applyAnalysis(emptyState(), [{
        name: 'Ульяна',
        g: 'f',
        mood: 'взволнована',
        traits: [
            { name: 'тихая', kind: 'base' },
            { name: 'гордая', kind: 'base' },
            { name: 'умная', kind: 'base' },
            { name: 'верная', kind: 'base' },
        ],
    }], { mood: true, traits: true }, { userName: 'Ulyana', persona: true, mains: ['Виктор'] });
    assert.equal(applied.state.characters['Ulyana'].persona, true);
    assert.equal(applied.state.characters['Ulyana'].traits.length, 4, 'персона должна сохранять минимум 4 базовых черты');
});

await testAsync('Б-16: chatRequest прерывает зависший SSE-поток по stall timeout', async () => {
    const hungFetch = async () => ({
        ok: true,
        headers: new Headers({ 'content-type': 'text/event-stream' }),
        body: new ReadableStream({
            start(controller) {
                const enc = new TextEncoder();
                controller.enqueue(enc.encode('data: {"choices":[{"delta":{"content":"{\\"ch"}}]}\n\n'));
                // специально не закрываем поток и не шлём новые чанки
            },
        }),
    });
    const t0 = Date.now();
    await assert.rejects(
        () => chatRequest({ apiKind: 'openai', apiEndpoint: 'https://example.invalid/v1', apiKey: 'testkey123', apiModel: 'test', timeoutMs: 80, stallTimeoutMs: 80 }, 'sys', 'usr', 100, hungFetch, () => {}),
        /Превышено время ожидания/,
    );
    assert.ok(Date.now() - t0 < 2000, 'таймаут зависшего потока должен срабатывать быстро');
});

test('Sims 4 ассеты: все referenced icons/sims/*.webp и sounds/sims-*.mp3 существуют и не пустые', () => {
    const renderSrc = fs.readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
    const soundSrc = fs.readFileSync(new URL('../src/sound.js', import.meta.url), 'utf8');
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');

    const iconDir = new URL('../icons/sims/', import.meta.url);
    const missingIcons = [];
    for (const [varName, prefix] of [['SIMS_W', 'w'], ['SIMS_W_ANY', 'w'], ['SIMS_F', 'f'], ['SIMS_F_ANY', 'f'], ['SIMS_T', 't'], ['SIMS_T_ANY', 't'], ['SIMS_D', 'd'], ['SIMS_D_ANY', 'd']]) {
        const m = renderSrc.match(new RegExp(`const ${varName} = \\[([\\s\\S]*?)\\];`));
        assert.ok(m, `${varName} должен быть найден в src/render.js`);
        const names = [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map(x => x[1]);
        assert.ok(names.length > 0, `${varName} не должен быть пустым`);
        for (const nm of names) {
            const fp = new URL(`${prefix}-${nm}.webp`, iconDir);
            if (!fs.existsSync(fp) || fs.statSync(fp).size < 400) missingIcons.push(`${prefix}-${nm}.webp`);
        }
    }
    for (const m of uiCss.matchAll(/url\(['"]?icons\/sims\/([^'")]+)['"]?\)/g)) {
        const fp = new URL(m[1], iconDir);
        if (!fs.existsSync(fp) || fs.statSync(fp).size < 400) missingIcons.push(m[1]);
    }
    assert.deepEqual([...new Set(missingIcons)], [], 'все иконки Sims должны существовать и быть > 400 байт');

    const sBlock = soundSrc.match(/const SIMS_SOUNDS = \{([\s\S]*?)\};/);
    assert.ok(sBlock, 'SIMS_SOUNDS должен быть в src/sound.js');
    for (const removed of ['sims-burglar', 'sims-excitement', 'sims-sul']) {
        assert.ok(!sBlock[1].includes(removed), `удалённый клип ${removed} не должен использоваться`);
        assert.equal(fs.existsSync(new URL(`../sounds/${removed}.mp3`, import.meta.url)), false, `файл sounds/${removed}.mp3 должен быть удалён`);
    }
    assert.ok(!/src\.start\(\s*t0\s*,\s*off\s*,\s*dur/.test(soundSrc), 'playBuffer не должен преждевременно обрезать сэмплы');
    const simsEntries = [...sBlock[1].matchAll(/(\w+):\s*\['(sims-[a-z0-9-]+)',\s*([0-9.]+)(?:,\s*([0-9.]+))?\]/g)];
    assert.equal(simsEntries.length, 23, 'в SIMS_SOUNDS должно быть 23 события');
    const clips = simsEntries.map(x => x[2]);
    assert.equal(new Set(clips).size, clips.length, 'клипы в SIMS_SOUNDS должны быть уникальны без дублей');
    for (const added of ['sims-inspired.mp3', 'sims-focused.mp3']) {
        const fp = new URL(`../sounds/${added}`, import.meta.url);
        assert.ok(fs.existsSync(fp) && fs.statSync(fp).size > 10000, `новый звук ${added} отсутствует или слишком мал`);
    }
    for (const [themeName, set] of Object.entries(PATTERNS)) {
        if (!set.fear_real || set.fear_real.some(p => p.smp)) continue;
        const len = set.fear_real.reduce((m, p) => Math.max(m, (p.t || 0) + (p.d || 0.3)), 0);
        assert.ok(len <= 1.5, `PATTERNS.${themeName}.fear_real слишком длинный (${len.toFixed(2)}s > 1.5s)`);
    }
    const soundDir = new URL('../sounds/', import.meta.url);
    for (const clip of clips) {
        const fp = new URL(`${clip}.mp3`, soundDir);
        assert.ok(fs.existsSync(fp) && fs.statSync(fp).size > 2000, `звук ${clip}.mp3 отсутствует или пуст`);
    }
    assert.ok(THEMES.dossier_dark && THEMES.dossier_dark.dark && THEMES.dossier_dark.base === 'dossier', 'dossier_dark должен быть зарегистрирован');
});

test('UI-полировка: тест звуков, защита лавки на ПК, цветные пламбобы, компактные черты, контраст мемов, dossier_dark и cyber скролл', () => {
    const headHtml = renderHeader({ sound: true, volume: 50, popups: true }, 'sims', false, false, { purse: 0, list: [] }, { key: 'Виктор', on: false }, '');
    assert.ok(headHtml.includes('iw-snd-test'), 'в шапке должен быть раскрывающийся блок «Тест звуков»');
    assert.ok(!headHtml.includes('iw-vol-test') && !headHtml.includes('data-iw-test'), 'старые имена тестера не должны возвращаться');
    assert.equal(SOUND_TEST_ITEMS.length, 23, 'должны быть все 23 уведомления в тесте звуков');
    for (const [id] of SOUND_TEST_ITEMS) {
        assert.ok(headHtml.includes(`data-iw-snd-test="${id}"`), `кнопка прослушивания ${id} должна быть в меню звука`);
    }

    const tabsHtml = renderTabs({
        state: {
            characters: {
                'Анна': { name: 'Анна', mood: 'радость', moodlets: [{ emotion: 'радость', face: 'joy', tone: 'good', weight: 'medium', left: 3 }] },
                'Борис': { name: 'Борис', mood: 'злость', moodlets: [{ emotion: 'злость', face: 'angry', tone: 'bad', weight: 'medium', left: 3 }] },
                'Юзер': { name: 'Юзер', persona: true, mood: 'смущение', moodlets: [{ emotion: 'флирт', face: 'flirty', tone: 'good', weight: 'medium', left: 3 }] },
            },
        },
        mains: ['Анна', 'Борис'],
        view: 'main:Анна',
        persona: { key: 'Юзер', name: 'Юзер' },
        noActs: true,
    });
    assert.ok(tabsHtml.includes('iw-tab-pb iw-pb-joy'), 'у Анны должен быть зелёный пламбоб joy');
    assert.ok(tabsHtml.includes('iw-tab-pb iw-pb-angry'), 'у Бориса должен быть красный пламбоб angry');
    assert.ok(tabsHtml.includes('iw-tab-pb iw-pb-flirty'), 'у персоны должен быть розовый пламбоб flirty');
    assert.ok(tabsHtml.includes('iw-photo-wrap iw-pb-joy'), 'у Анны обёртка аватарки должна наследовать палитру joy для круглой рамочки Sims');
    assert.ok(tabsHtml.includes('iw-photo-wrap iw-pb-angry'), 'у Бориса обёртка аватарки должна наследовать палитру angry для круглой рамочки Sims');
    assert.ok(tabsHtml.includes('iw-photo-wrap iw-pb-flirty'), 'у персоны обёртка аватарки должна наследовать палитру flirty для круглой рамочки Sims');

    const panelHtml = renderPanel({
        state: {
            characters: {
                'Виктор': {
                    name: 'Виктор',
                    mood: 'ровно',
                    moodlets: [],
                    wants: [{ text: 'Найти работу под чужой фамилией', status: 'open', pinned: false }],
                    fears: [{ text: 'Что Сирил найдёт её в Даскхолме', strength: 3, level: 'В ужасе', status: 'active' }],
                    traits: [
                        { name: 'Спокойный', kind: 'base', about: 'Держит себя в руках.' },
                        { name: 'Смелость', kind: 'base', kept: true, about: 'Приобретена в сцене.', why: 'Заступился за друга.' },
                        { name: 'Доверчивость', kind: 'new', about: 'Верит людям.', why: 'Принял помощь.' },
                    ],
                },
            },
            order: ['Виктор'],
        },
        settings: mergeSettings({}),
        theme: 'sims',
        view: 'main:Виктор',
        busy: false,
        mains: ['Виктор'],
        npcKeys: [],
        memes: { every: 5, list: [{ at: 42, format: 'err', title: 'Тест.exe', text: 'Ошибка', lines: [{ text: 'ОК' }] }] },
    });
    assert.ok(panelHtml.includes('iw-trait-row-base') && panelHtml.includes('iw-trait-row-gained'), 'черты должны быть в компактных строках по образцу «Привлекает и отталкивает»');
    assert.match(panelHtml, /<li class="iw-want[\s\S]*?<span class="iw-item-main"><span class="iw-row-tools">/, 'в желаниях должен быть .iw-item-main с обтекаемым .iw-row-tools');
    assert.match(panelHtml, /<li class="iw-fear[\s\S]*?<span class="iw-item-main"><span class="iw-row-tools">[\s\S]*?<\/span><span class="iw-fear-text">[\s\S]*?<\/span> <span class="iw-fear-power">В ужасе<\/span>/, 'в страхах .iw-fear-power должен идти инлайн после текста вне .iw-row-tools');
    assert.match(panelHtml, /<summary class="iw-trait-name"[^>]*>[\s\S]*?Смелость[\s\S]*?iw-trait-kept[\s\S]*?<\/summary>/, 'бейдж «Приобретена» должен быть инлайн в summary');
    assert.match(panelHtml, /<div class="iw-meme-meta">[\s\S]*?data-iw-meme-save="42"[\s\S]*?<\/div>/, 'кнопка скачивания мема должна находиться внутри .iw-meme-meta');
    assert.ok(!panelHtml.includes('data-iw-meme-del'), 'кнопка удаления мема должна быть убрана');

    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(!uiCss.includes('iw-sims-fear-pulse'), 'пульсация страхов в Sims должна быть удалена');
    assert.ok(!uiCss.toLowerCase().includes('#ff9f2e'), 'оранжевый #ff9f2e в Sims должен быть убран');
    assert.ok(/@media \(min-width: 761px\)\s*\{\s*\.iw-panel \.iw-head \.iw-shop-tool\s*\{\s*display:\s*none\s*!important;/.test(uiCss), 'на ПК круглая кнопка лавки должна быть скрыта');
    assert.match(uiCss, /\.iw-dark \.iw-merr-btns span\s*\{[^}]*#f6f6f6[^}]*color:\s*#111111/, 'в тёмной теме кнопки WinXP-мема должны быть светлыми с тёмным текстом');
    assert.match(uiCss, /\.iw-theme-cyber\s*\{[^}]*--iw-scroll-glow:\s*none/, 'в cyber скроллбар не должен иметь outer glow');
    assert.match(uiCss, /\.iw-panel\.iw-theme-sims \.iw-tab \.iw-photo-wrap > \.iw-photo\s*\{[^}]*var\(--pb-5/, 'в светлой теме Sims круглая рамочка аватарки должна краситься в цвет настроения --pb-5');
    assert.match(uiCss, /\.iw-panel\.iw-theme-sims\.iw-dark \.iw-tab \.iw-photo-wrap > \.iw-photo\s*\{[^}]*var\(--pb-2/, 'в тёмной теме Sims круглая рамочка аватарки должна краситься в цвет настроения --pb-2');
});

test('Б-17: слухи общие на всю ролевую (одинаковая лента у бота, героев мультибота и персоны + грамотная плашка about)', () => {
    const state = {
        order: ['Никита Тоскарев', 'Кирилл Ветров', 'Faina'],
        characters: {
            'Никита Тоскарев': { name: 'Никита Тоскарев', g: 'm', mood: 'умиротворён' },
            'Кирилл Ветров': { name: 'Кирилл Ветров', g: 'm', mood: 'спокоен' },
            'Faina': { name: 'Faina', g: 'f', persona: true, mood: 'умиротворена' },
        },
    };
    const rumors = [
        { form: 'post', era: 'modern', source: 'Соседка по подъезду', about: 'Никита Тоскарев', text: 'Девчат, у художницы с третьего всё серьёзно!', truth: 'half', date: 'четверг, 10 сентября 2026', at: 1 },
        { form: 'post', era: 'modern', source: '@berlin_beats_insider', via: 'Telegram', about: '', text: 'Инсайдеры шепчутся, что студия REALLY¿WHY обрастает детскими рисунками на скотче.', truth: 'true', date: 'четверг, 10 сентября 2026', at: 2 },
    ];
    const baseArgs = {
        state, settings: DEFAULT_SETTINGS, theme: 'dark', busy: false, status: '',
        mains: ['Никита Тоскарев'], npcKeys: [],
        roster: { multi: false, main: ['Никита Тоскарев', 'Kit'], npc: [] },
        persona: { key: 'Faina', name: 'Faina' },
        rumors,
    };
    const botHtml = renderPanel({ ...baseArgs, view: 'main:Никита Тоскарев' });
    const meHtml = renderPanel({ ...baseArgs, view: 'me:Faina' });
    for (const [label, html] of [['бот', botHtml], ['персона', meHtml]]) {
        assert.ok(html.includes('REALLY¿WHY'), `${label}: должен быть свежий общий слух`);
        assert.ok(html.includes('Прошлые слухи'), `${label}: должен быть блок прошлых слухов`);
        assert.ok(html.indexOf('REALLY¿WHY') < html.indexOf('художницы с третьего'), `${label}: свежий слух должен идти первым`);
    }

    // Мультибот: оба главных героя и персона видят единую ленту слухов (в т.ч. с about: Kit / Faina / о Никите)
    const multiRumors = [
        { form: 'talk', who: 'Бариста', about: 'Kit', text: 'Кит вчера забыл наушники.', truth: 'true', at: 10 },
        { form: 'talk', who: 'Соседка', about: 'Faina', text: 'Фаина принесла рисунки.', truth: 'true', at: 11 },
        { form: 'talk', who: 'Случайный', about: 'о Никите', text: 'В студии опять ночная сессия.', truth: 'half', at: 12 },
    ];
    const multiBase = {
        ...baseArgs,
        mains: ['Никита Тоскарев', 'Кирилл Ветров'],
        roster: { multi: true, main: ['Никита Тоскарев', 'Кирилл Ветров'], npc: [] },
        rumors: multiRumors,
    };
    for (const view of ['main:Никита Тоскарев', 'main:Кирилл Ветров', 'me:Faina']) {
        const html = renderPanel({ ...multiBase, view });
        assert.ok(html.includes('ночная сессия') && html.includes('принесла рисунки') && html.includes('забыл наушники'), `${view}: должны отображаться все слухи ролевой`);
    }

    // Плашка about: не подставляет «о » перед именительным падежом и не удваивает «о о»
    const cardNom = rumorCard({ about: 'Никита Тоскарев', text: 'Слух 1', truth: 'true', at: 21 }, 'Никита Тоскарев', false);
    assert.ok(cardNom.includes('<span class="iw-rumor-about">Никита Тоскарев</span>'), 'для именительного падежа не должно быть «о Никита Тоскарев»');
    assert.ok(!cardNom.includes('о Никита Тоскарев'), 'неграмотное «о Никита Тоскарев» запрещено');
    const cardPrep = rumorCard({ about: 'о Никите', text: 'Слух 2', truth: 'true', at: 22 }, 'Faina', true);
    assert.ok(cardPrep.includes('<span class="iw-rumor-about">о Никите</span>'), 'уже склонённое «о Никите» должно сохраняться без удвоения');
    assert.ok(!cardPrep.includes('о о Никите'), 'удвоение предлога «о о» запрещено');
    const cardEmpty = rumorCard({ about: '', text: 'Слух 3', truth: 'true', at: 23 }, 'Faina', true);
    assert.ok(!cardEmpty.includes('iw-rumor-about'), 'пустой about не должен рисовать плашку');
    const cardTown = rumorCard({ about: 'город', town: true, text: 'Слух 4', truth: 'true', at: 24 }, 'Faina', true);
    assert.ok(!cardTown.includes('iw-rumor-about'), 'town-слух не должен рисовать плашку about');
    const cardWordTown = rumorCard({ about: 'Весь город', text: 'Слух 5', truth: 'true', at: 25 }, 'Никита Тоскарев', false);
    assert.ok(!cardWordTown.includes('iw-rumor-about'), 'общие слова вроде «Весь город» не должны рисовать плашку about');

    // Промпт и защита очереди авто-мемов/свайпов
    const sysPrompt = buildSystemPrompt(DEFAULT_SETTINGS, { userName: 'Faina', botName: 'Никита', mainNames: ['Никита'], rumorDue: 'now' });
    assert.ok(sysPrompt.includes('в именительном падеже'), 'в промпте должно быть уточнение про именительный падеж about');
    const idxSrc = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    assert.ok(idxSrc.includes('function isActiveMesSwipe('), 'должен быть хелпер фильтрации по активному свайпу');
    assert.ok(idxSrc.includes('takeExtras(raw, state, messageId, startSid)'), 'takeExtras должен получать startSid');
    assert.ok(idxSrc.includes('lastAnalyzeAutoMeme = -1;\n                if ((!chatId'), 'перед запуском pending analyze должен сбрасываться lastAnalyzeAutoMeme');
});

test('авто-мемы: непустой memePlain у free, компактный бюджет meme и снятие thinking при 400 от glm-5.3', () => {
    const freeMeme = cleanMeme({
        format: 'free',
        name: 'Объявление в общаге',
        blocks: [
            { t: 'text', text: 'Не трогать кота на мониторе' },
            { t: 'bubble', who: 'Никита', text: 'Он хотя бы попадает в ритм' },
            { t: 'list', items: ['Чай', 'Фломастер'] },
        ],
    });
    assert.ok(freeMeme && freeMeme.format === 'free');
    const plain = memePlain(freeMeme);
    assert.ok(plain.includes('Объявление в общаге') && plain.includes('Не трогать кота') && plain.includes('Никита: Он хотя бы попадает в ритм') && plain.includes('Чай'), `memePlain(free) не должен быть пустым: ${plain}`);

    const params = rejectedParamsFromError('400: Reasoning must be enabled for this endpoint and cannot be turned off.');
    assert.ok(params.includes('reasoning') && params.includes('thinking'), `должны сниматься и reasoning, и thinking: ${params}`);
    const stripped = stripRejectedParams({ model: 'z-ai/glm-5.3@main', thinking: { type: 'disabled' }, temperature: 0.7 }, params);
    assert.equal('thinking' in stripped, false, 'thinking должен удаляться при 400');

    const memeMax = responseBudget({ ...DEFAULT_SETTINGS, source: 'custom', apiKind: 'openai', budgetMode: 'auto', budgetCap: 48000, thinking: 'medium' }, { kind: 'meme', model: 'google/gemini-4-hydrogen' });
    assert.ok(memeMax <= 6000, `бюджет для одиночного мема не должен раздуваться до 48000 (получено ${memeMax})`);
});

test('Sims 4 достижения: 102 оригинальных значка, файлы на диске, фоллбэки в других темах, тост и витрина с очками', () => {
    const keys = Object.keys(ACH_ICON_MEANING);
    assert.ok(keys.length >= 100, `ожидалось >= 100 значков достижений, получено ${keys.length}`);
    for (const k of keys) {
        const fp = new URL(`../icons/sims/a-${k}.webp`, import.meta.url);
        assert.ok(fs.existsSync(fp) && fs.statSync(fp).size > 500, `отсутствует или пустой файл icons/sims/a-${k}.webp`);
        assert.ok(Object.hasOwn(ICQ_PICT, k), `нет ICQ_PICT маппинга для ${k}`);
        setIconTheme('diary');
        const svgHtml = pictIcon(k);
        assert.ok(svgHtml.includes('<svg'), `нет SVG-фоллбэка для ${k}`);
    }
    const toastSims = renderToast({ type: 'achievement', text: 'Ночь на кофе', desc: 'Не спал до рассвета.', icon: 'coffee', tier: 'gold', kind: 'funny' }, 'sims');
    assert.ok(toastSims.includes('icons/sims/a-coffee.webp'), 'в тосте Sims 4 должен быть оригинальный значок a-coffee.webp');
    assert.ok(toastSims.includes('Достижение открыто') && toastSims.includes('+100') && toastSims.includes('симолеонов') && toastSims.includes('iw-ach-pb'), 'в тосте Sims 4 должны быть заголовок, плюмбоб, +100 и симолеонов');
    const toastSimsDark = renderToast({ type: 'achievement', text: 'Ночь на кофе', desc: 'x', icon: 'coffee', tier: 'silver', kind: 'funny' }, 'sims_dark');
    assert.ok(toastSimsDark.includes('icons/sims/a-coffee.webp') && toastSimsDark.includes('+50') && toastSimsDark.includes('симолеонов'), 'sims_dark должен наследовать склонение симолеонов и иконки Sims 4');
    assert.ok(renderToast({ type: 'achievement', text: 'A', tier: 'gold' }, 'diary').includes('монеток'), 'diary должен писать валюту монеток');
    assert.ok(renderToast({ type: 'achievement', text: 'A', tier: 'silver' }, 'vk').includes('голосов'), 'vk должен писать валюту голосов');
    assert.ok(renderToast({ type: 'achievement', text: 'A', tier: 'bronze' }, 'cyber').includes('кредитов'), 'cyber должен писать валюту кредитов');
    assert.equal(currencyWord('sims', 1), 'симолеон');
    assert.equal(currencyWord('sims', 2), 'симолеона');
    assert.equal(currencyWord('sims', 11), 'симолеонов');
    assert.equal(currencyWord('sims_dark', 25), 'симолеонов');
    assert.equal(currencyWord('grid', 1), 'звёздочка');
    assert.equal(currencyWord('grid', 4), 'звёздочки');
    assert.equal(currencyWord('grid', 275), 'звёздочек');
    assert.equal(currencyWord('diary', 175), 'монеток');
    assert.equal(currencyWord('dark', 2), 'лунные монетки');
    assert.equal(currencyWord('vk_dark', 1), 'голос');
    assert.equal(currencyWord('vk_dark', 3), 'голоса');
    assert.equal(currencyWord('vk_dark', 50), 'голосов');
    assert.equal(currencyWord('medieval', 1), 'золотой');
    assert.equal(currencyWord('medieval', 100), 'золотых');
    assert.equal(currencyWord('cyber', 2), 'кредита');
    assert.equal(currencyWord('bimbo', 5), 'блестяшек');
    assert.equal(currencyWord('china', 1), 'медный цянь');
    assert.equal(currencyWord('china', 3), 'медных цяня');
    assert.equal(currencyWord('china', 12), 'медных цяней');
    assert.equal(currencyWord('herbal', 5), 'крупиц');
    assert.equal(currencyWord('arcana', 2), 'знака');
    assert.equal(currencyWord('nav', 5), 'нитей');
    assert.equal(currencyWord('seance', 5), 'свечей');
    assert.equal(currencyWord('dossier', 2), 'жетона');
    assert.equal(currencyWord('logbook', 1), 'кредит снабжения');
    assert.equal(currencyWord('logbook', 3), 'кредита снабжения');
    assert.equal(currencyWord('logbook', 25), 'кредитов снабжения');
    assert.equal(currencyWord('icq', 5), 'цветочков');
    assert.equal(currencyWord('noir', 5), 'жемчужин');
    assert.equal(themeLabels('sims_dark', 'm').currency, 'симолеоны');
    assert.equal(themeLabels('vk_dark', 'm').currency, 'голоса');
    assert.equal(themeLabels('dark', 'm').currency, 'лунные монетки');
    assert.equal(TIER_ACH_PTS.bronze, 25);
    assert.equal(TIER_ACH_PTS.silver, 50);
    assert.equal(TIER_ACH_PTS.gold, 100);
    assert.equal(TIER_SIMS_PTS.gold, 100);

    const showcaseHtml = renderPanel({
        state: {
            order: ['Виктор'],
            characters: {
                'Виктор': {
                    name: 'Виктор', g: 'm', mood: 'ровно', moodlets: [],
                    collection: [{ title: 'Латунная зажигалка', icon: 'flame', origin: 'Найдена у пристани', from: 'Марк', how: 'found', desc: 'Потёртая зажигалка с выгравированным якорем. Виктор крутит её в пальцах, когда не спится, вспоминая ту ночь у залива.', mes: 2, story: true }],
                },
            },
        },
        settings: DEFAULT_SETTINGS,
        theme: 'sims',
        view: 'showcase',
        busy: false,
        status: '',
        mains: ['Виктор'],
        npcKeys: [],
        showcase: {
            got: [
                { id: 'a1', title: 'Не в этот раз', desc: 'Ушёл от Жнеца.', icon: 'reaper', tier: 'gold', kind: 'feat', at: 1 },
                { id: 'a2', title: 'Кольцо в кармане', desc: 'Сделал предложение.', icon: 'ring', tier: 'silver', kind: 'romance', at: 2 },
                { id: 'a3', title: 'Эмоциональные качели', desc: 'Три настроения за час.', icon: 'masks', tier: 'bronze', kind: 'funny', at: 3 },
            ],
            fold: { ach: true, gold: true, silver: true, bronze: true, items: true, gifts: false },
            view: 'list',
            pointsOn: true,
        },
    });
    const cntIdx = showcaseHtml.indexOf('iw-case-count');
    const totIdx = showcaseHtml.indexOf('iw-case-totalpts');
    assert.ok(cntIdx > 0 && totIdx > cntIdx, 'в шапке витрины сначала должно быть количество достижений, потом суммарная валюта');
    assert.ok(showcaseHtml.includes('iw-sims-totalpts') && showcaseHtml.includes('>175<') && showcaseHtml.includes('симолеонов'), 'в шапке витрины Sims 4 должна быть сумма 175 симолеонов');
    assert.ok(showcaseHtml.includes('+100') && showcaseHtml.includes('+50') && showcaseHtml.includes('+25'), 'в заголовках рангов должны быть награды за одну ачивку (+100/+50/+25)');
    assert.ok(!showcaseHtml.includes('iw-sims-pts'), 'внутри карточек ачивок не должно быть дублирования очков');
    assert.ok(showcaseHtml.includes('Найдена у пристани') && showcaseHtml.includes('у Виктора'), 'памятная вещь должна показывать источник и владельца');
    assert.ok(showcaseHtml.includes('icons/sims/a-reaper.webp') && showcaseHtml.includes('icons/sims/a-ring.webp') && showcaseHtml.includes('icons/sims/a-masks.webp'), 'в витрине Sims 4 должны рендериться новые значки Sims 4');

    const gridHtml = renderPanel({
        state: { order: ['Виктор'], characters: { 'Виктор': { name: 'Виктор', g: 'm', mood: 'ровно', moodlets: [] } } },
        settings: DEFAULT_SETTINGS,
        theme: 'sims_dark',
        view: 'showcase',
        busy: false,
        status: '',
        mains: ['Виктор'],
        npcKeys: [],
        showcase: {
            got: [{ id: 'a1', title: 'Не в этот раз', desc: 'Ушёл от Жнеца.', icon: 'reaper', tier: 'gold', kind: 'feat', at: 1 }],
            sel: 'a:a1',
            fold: { ach: true, gold: true, silver: false, bronze: false, items: false, gifts: false },
            view: 'grid',
            pointsOn: true,
        },
    });
    const tileBody = gridHtml.slice(gridHtml.indexOf('iw-case-tile-more'));
    assert.ok(!tileBody.slice(0, 400).includes('+100') && !tileBody.slice(0, 400).includes('iw-case-stars'), 'в раскрытой плитке сетки не должно быть дубля очков/звёзд');

    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(uiCss.includes('iw-ach-toast .iw-ach-medal::before') && uiCss.includes('display: none !important;'), 'звезда-маска в тосте Sims 4 должна быть отключена');
    assert.ok(uiCss.includes('.iw-case-ach.iw-tier-gold .iw-case-ico::after') && uiCss.includes('viewBox=\'0 0 10 10\''), 'золотые сияшки должны рисоваться цельным SVG-плюсиком через ::after без обрезки');
    assert.ok(!uiCss.includes('calc(100% - 7.7px)'), 'старый смещённый градиент сияшки (делавший ⊥) должен быть удалён');
    assert.ok(uiCss.includes('.iw-dark .iw-theme-dnb.iw-dn-night.on') && uiCss.includes('#1d1836'), 'в тёмной теме у активного месяца должен быть тёмный контрастный цвет на светлом кружке');
    assert.equal(THEME_SWATCHES.dossier_dark[1], '#ece3d3', 'у dossier_dark должен быть светлый цвет текста/иконки');
});

test('памятные вещи из сцены и лавки: cleanKeepsakes, длинные описания в parseRewards, carryOwnEdits и промпты', () => {
    const ks = cleanKeepsakes([
        { title: 'Серебряный медальон', owner: 'Ева', from: 'Олег', how: 'gifted', origin: 'Подарен после грозы на набережной', desc: 'Старинный медальон на тонкой цепочке, который Олег хранил с юности. Ева прячет его под воротом свитера и сжимает в пальцах, когда волнуется.', icon: 'ring' },
        { title: 'Записка на трамвайном билете', owner: 'Виктор', desc: 'Короткий адрес, написанный в спешке синей ручкой на обороте билета.', icon: 'unknown_icon' },
        { title: 'Лишняя третья вещь', owner: 'Ева', desc: 'Не должна попасть в лимит 2.' },
    ]);
    assert.equal(ks.length, 2);
    assert.equal(ks[0].how, 'gifted');
    assert.equal(ks[0].icon, 'ring');
    assert.equal(ks[1].icon, 'letter', 'неизвестный значок должен подбираться по смыслу');

    const longDesc = 'Потёртая записная книжка в клеёнчатой обложке, которую он носил во внутреннем кармане ещё с первых дежурств на Лиговском. В ней записаны чужие телефоны, обрывки стихов и дата их первой встречи; раскрывая её, он на миг снова слышит шум зимнего трамвая.';
    const parsedR = parseRewards(JSON.stringify({ rewards: [{ title: 'Записная книжка', desc: longDesc, kind: 'collect', cost: 45, icon: 'detective' }] }));
    assert.equal(parsedR.length, 1);
    assert.ok(parsedR[0].desc.length > 200, `длинное описание памятной вещи не должно резаться на 140 знаках (${parsedR[0].desc.length})`);
    assert.equal(parsedR[0].icon, 'detective', 'parseRewards должен принимать расширенные иконки ACH_ICON_MEANING');

    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { userName: 'Ева', botName: 'Олег', messages: ['Олег протянул ей старый ключ.'], trackNames: [], mainNames: ['Олег'], hasGifts: true, keptTitles: ['Старый компас'] });
    assert.ok(sys.includes('keepsakes') && sys.includes('Старый компас') && sys.includes('meaning'), 'системный промпт должен описывать сюжетные keepsakes и gift_given.meaning');

    const ownState = {
        order: ['Виктор'],
        characters: {
            'Виктор': {
                name: 'Виктор',
                collection: [
                    { title: 'Покупка из лавки', desc: 'Куплено', got: 1 },
                    { title: 'Сюжетная находка с этого сообщения', desc: 'Найдено', mes: 5, story: true, got: 2 },
                    { title: 'Прошлая сюжетная находка', desc: 'Найдено раньше', mes: 3, story: true, got: 3 },
                ],
            },
        },
    };
    const carried = carryOwnEdits(emptyState(), ownState, 5);
    const titles = carried.characters['Виктор'].collection.map(x => x.title);
    assert.deepEqual(titles, ['Покупка из лавки', 'Прошлая сюжетная находка'], 'при переразборе сообщения #5 сюжетная вещь с mes:5 должна сбрасываться, а покупки и прошлые вещи — сохраняться');

    const rpPersona = buildRewardsPrompt({ userName: 'Ева', persona: 'Тихая девушка' }, { name: 'Ева', persona: true });
    assert.ok(!rpPersona.system.includes('одной фразой, почему эта вещь ей дорога') && rpPersona.system.includes('2–3 живых предложения'));
    const rpBot = buildRewardsPrompt({ userName: 'Ева', botName: 'Олег' }, { name: 'Олег', traits: [], wants: [], fears: [] });
    assert.ok(rpBot.system.includes('ЗАПРЕЩЕНО писать в desc мета-фразы') && rpBot.system.includes('«просто на память»'));

    const settingsUi = fs.readFileSync(new URL('../src/settings-ui.js', import.meta.url), 'utf8');
    assert.ok(settingsUi.includes("icon('sun')") && settingsUi.includes("icon('moon')"), 'переключатель день/ночь должен использовать SVG sun/moon');
});

test('склонение имён, выравнивание счётчика ранга и непрерывное волнистое подчёркивание', () => {
    const cases = [
        ['Виктор Громов', 'm', ['Виктора Громова', 'Виктору Громову', 'Виктора Громова', 'Виктором Громовым', 'Викторе Громове']],
        ['Олег Баринов', 'm', ['Олега Баринова', 'Олегу Баринову', 'Олега Баринова', 'Олегом Бариновым', 'Олеге Баринове']],
        ['Ева Андреевна Гринёва', 'f', ['Евы Андреевны Гринёвой', 'Еве Андреевне Гринёвой', 'Еву Андреевну Гринёву', 'Евой Андреевной Гринёвой', 'Еве Андреевне Гринёвой']],
        ['Ева 90е', 'f', ['Евы 90е', 'Еве 90е', 'Еву 90е', 'Евой 90е', 'Еве 90е']],
        ['Фаина Волнова', 'f', ['Фаины Волновой', 'Фаине Волновой', 'Фаину Волнову', 'Фаиной Волновой', 'Фаине Волновой']],
        ['Никита Тоскарев', 'm', ['Никиты Тоскарева', 'Никите Тоскареву', 'Никиту Тоскарева', 'Никитой Тоскаревым', 'Никите Тоскареве']],
        ['София', 'f', ['Софии', 'Софии', 'Софию', 'Софией', 'Софии']],
        ['Дарья', 'f', ['Дарьи', 'Дарье', 'Дарью', 'Дарьей', 'Дарье']],
        ['Илья', 'm', ['Ильи', 'Илье', 'Илью', 'Ильёй', 'Илье']],
        ['Лев', 'm', ['Льва', 'Льву', 'Льва', 'Львом', 'Льве']],
        ['Павел', 'm', ['Павла', 'Павлу', 'Павла', 'Павлом', 'Павле']],
        ['Пётр', 'm', ['Петра', 'Петру', 'Петра', 'Петром', 'Петре']],
        ['Дмитрий', 'm', ['Дмитрия', 'Дмитрию', 'Дмитрия', 'Дмитрием', 'Дмитрии']],
        ['Игорь', 'm', ['Игоря', 'Игорю', 'Игоря', 'Игорем', 'Игоре']],
        ['Андрей', 'm', ['Андрея', 'Андрею', 'Андрея', 'Андреем', 'Андрее']],
        ['Ольга', 'f', ['Ольги', 'Ольге', 'Ольгу', 'Ольгой', 'Ольге']],
        ['Наташа', 'f', ['Наташи', 'Наташе', 'Наташу', 'Наташей', 'Наташе']],
        ['Любовь', 'f', ['Любови', 'Любови', 'Любовь', 'Любовью', 'Любови']],
        ['Алира Веронская', 'f', ['Алиры Веронской', 'Алире Веронской', 'Алиру Веронскую', 'Алирой Веронской', 'Алире Веронской']],
        ['Алира Вер', 'f', ['Алиры Вер', 'Алире Вер', 'Алиру Вер', 'Алирой Вер', 'Алире Вер']],
        ['Эвелин Гринвелл', 'f', ['Эвелин Гринвелл', 'Эвелин Гринвелл', 'Эвелин Гринвелл', 'Эвелин Гринвелл', 'Эвелин Гринвелл']],
        ['Йеннифэр', 'f', ['Йеннифэр', 'Йеннифэр', 'Йеннифэр', 'Йеннифэр', 'Йеннифэр']],
        ['Шевченко', 'm', ['Шевченко', 'Шевченко', 'Шевченко', 'Шевченко', 'Шевченко']],
        ['Черных', 'm', ['Черных', 'Черных', 'Черных', 'Черных', 'Черных']],
        ['Джошуа', 'm', ['Джошуа', 'Джошуа', 'Джошуа', 'Джошуа', 'Джошуа']],
        ['Eva', 'f', ['Eva', 'Eva', 'Eva', 'Eva', 'Eva']],
        // Универсальные имена: предлоги, частицы, титулы, апострофы, западные/фэнтези/восточноазиатские, беглые гласные, прозвища
        ['Геральт из Ривии', 'm', ['Геральта из Ривии', 'Геральту из Ривии', 'Геральта из Ривии', 'Геральтом из Ривии', 'Геральте из Ривии']],
        ['Эмгыр вар Эмрейс', 'm', ['Эмгыра вар Эмрейса', 'Эмгыру вар Эмрейсу', 'Эмгыра вар Эмрейса', 'Эмгыром вар Эмрейсом', 'Эмгыре вар Эмрейсе']],
        ['Жанна д’Арк', 'f', ['Жанны д’Арк', 'Жанне д’Арк', 'Жанну д’Арк', 'Жанной д’Арк', 'Жанне д’Арк']],
        ['д’Артаньян', 'm', ['д’Артаньяна', 'д’Артаньяну', 'д’Артаньяна', 'д’Артаньяном', 'д’Артаньяне']],
        ['Сэр Ланселот', 'm', ['Сэра Ланселота', 'Сэру Ланселоту', 'Сэра Ланселота', 'Сэром Ланселотом', 'Сэре Ланселоте']],
        ['Мистер Дарси', 'm', ['Мистера Дарси', 'Мистеру Дарси', 'Мистера Дарси', 'Мистером Дарси', 'Мистере Дарси']],
        ['Доктор Лиза', 'f', ['Доктора Лизы', 'Доктору Лизе', 'Доктора Лизу', 'Доктором Лизой', 'Докторе Лизе']],
        ['Капитан Марвел', 'f', ['Капитана Марвел', 'Капитану Марвел', 'Капитана Марвел', 'Капитаном Марвел', 'Капитане Марвел']],
        ['Драко Малфой', 'm', ['Драко Малфоя', 'Драко Малфою', 'Драко Малфоя', 'Драко Малфоем', 'Драко Малфое']],
        ['Виктор Цой', 'm', ['Виктора Цоя', 'Виктору Цою', 'Виктора Цоя', 'Виктором Цоем', 'Викторе Цое']],
        ['Лев Толстой', 'm', ['Льва Толстого', 'Льву Толстому', 'Льва Толстого', 'Львом Толстым', 'Льве Толстом']],
        ['Дмитрий Донской', 'm', ['Дмитрия Донского', 'Дмитрию Донскому', 'Дмитрия Донского', 'Дмитрием Донским', 'Дмитрии Донском']],
        ['Чжун Ли', 'm', ['Чжун Ли', 'Чжун Ли', 'Чжун Ли', 'Чжун Ли', 'Чжун Ли']],
        ['Дань Хэн', 'm', ['Дань Хэна', 'Дань Хэну', 'Дань Хэна', 'Дань Хэном', 'Дань Хэне']],
        ['Вэй Усянь', 'm', ['Вэй Усяня', 'Вэй Усяню', 'Вэй Усяня', 'Вэй Усянем', 'Вэй Усяне']],
        ['Лань Ванцзи', 'm', ['Лань Ванцзи', 'Лань Ванцзи', 'Лань Ванцзи', 'Лань Ванцзи', 'Лань Ванцзи']],
        ['Шэнь Цинцю', 'm', ['Шэнь Цинцю', 'Шэнь Цинцю', 'Шэнь Цинцю', 'Шэнь Цинцю', 'Шэнь Цинцю']],
        ['Ким Тэхён', 'm', ['Ким Тэхёна', 'Ким Тэхёну', 'Ким Тэхёна', 'Ким Тэхёном', 'Ким Тэхёне']],
        ['Пак Чимин', 'm', ['Пак Чимина', 'Пак Чимину', 'Пак Чимина', 'Пак Чимином', 'Пак Чимине']],
        ['Микаса Аккерман', 'f', ['Микасы Аккерман', 'Микасе Аккерман', 'Микасу Аккерман', 'Микасой Аккерман', 'Микасе Аккерман']],
        ['Леви Аккерман', 'm', ['Леви Аккермана', 'Леви Аккерману', 'Леви Аккермана', 'Леви Аккерманом', 'Леви Аккермане']],
        ['Илья Муромец', 'm', ['Ильи Муромца', 'Илье Муромцу', 'Илью Муромца', 'Ильёй Муромцем', 'Илье Муромце']],
        ['Богдан Кравец', 'm', ['Богдана Кравца', 'Богдану Кравцу', 'Богдана Кравца', 'Богданом Кравцем', 'Богдане Кравце']],
        ['Кузнец', 'm', ['Кузнеца', 'Кузнецу', 'Кузнеца', 'Кузнецом', 'Кузнеце']],
        ['Жнец', 'm', ['Жнеца', 'Жнецу', 'Жнеца', 'Жнецом', 'Жнеце']],
        ['Стрелок', 'm', ['Стрелка', 'Стрелку', 'Стрелка', 'Стрелком', 'Стрелке']],
        ['Пепел', 'm', ['Пепла', 'Пеплу', 'Пепла', 'Пеплом', 'Пепле']],
        ['Ветер', 'm', ['Ветра', 'Ветру', 'Ветра', 'Ветром', 'Ветре']],
        ['Огонь', 'm', ['Огня', 'Огню', 'Огня', 'Огнём', 'Огне']],
        ['Капитан Джек Воробей', 'm', ['Капитана Джека Воробья', 'Капитану Джеку Воробью', 'Капитана Джека Воробья', 'Капитаном Джеком Воробьём', 'Капитане Джеке Воробье']],
        ['Тень', 'f', ['Тени', 'Тени', 'Тень', 'Тенью', 'Тени']],
        ['Светлячок', 'f', ['Светлячок', 'Светлячок', 'Светлячок', 'Светлячок', 'Светлячок']],
        ['Светлячок', 'm', ['Светлячка', 'Светлячку', 'Светлячка', 'Светлячком', 'Светлячке']],
        ['Саша Белов', '', ['Саши Белова', 'Саше Белову', 'Сашу Белова', 'Сашей Беловым', 'Саше Белове']],
        ['Саша Белова', '', ['Саши Беловой', 'Саше Беловой', 'Сашу Белову', 'Сашей Беловой', 'Саше Беловой']],
        ['Шэдоухарт', '', ['Шэдоухарт', 'Шэдоухарт', 'Шэдоухарт', 'Шэдоухарт', 'Шэдоухарт']],
        ['Карлах', '', ['Карлах', 'Карлах', 'Карлах', 'Карлах', 'Карлах']],
        ['Морриган', '', ['Морриган', 'Морриган', 'Морриган', 'Морриган', 'Морриган']],
        ['Ахерон', '', ['Ахерон', 'Ахерон', 'Ахерон', 'Ахерон', 'Ахерон']],
    ];
    const order = ['gen', 'dat', 'acc', 'ins', 'pre'];
    for (const [name, g, expected] of cases) {
        for (let i = 0; i < order.length; i++) {
            assert.equal(declineName(name, order[i], g), expected[i], `${name} (${order[i]})`);
        }
    }
    assert.equal(genderOf('', 'Рейн', 'Sex/Gender: Female, she/her'), 'f');
    assert.equal(declineName('Рейн', 'gen', '', 'Sex/Gender: Female, she/her'), 'Рейн');
    assert.equal(declineName('Рейн', 'gen', '', 'Gender: Male, he/him'), 'Рейна');
    assert.equal(proseName('Ева 90е'), 'Ева');
    assert.equal(prepO('Олеге'), 'об');
    assert.equal(prepO('Анне'), 'об');
    assert.equal(prepO('Еве'), 'о');
    assert.equal(prepO('Викторе'), 'о');
    assert.equal(prepS('Львом'), 'со');
    assert.equal(prepS('Светланой'), 'со');
    assert.equal(prepS('Евой'), 'с');

    const shopBotHtml = renderShop({
        name: 'Олег Баринов', g: 'm', points: 200,
        shop: [
            { id: 'g1', title: 'Шарф', kind: 'gift', cost: 40, icon: 'gift', desc: 'Тёплый шарф' },
            { id: 'c1', title: 'Билет', kind: 'collect', cost: 20, icon: 'gem', forUser: true, desc: 'В оперу' },
        ],
    }, 'diary', 'Олег Баринов', { purse: 200, personaName: 'Ева Гринёва', personaG: 'f' });
    assert.ok(shopBotHtml.includes('для Евы Гринёвой') && shopBotHtml.includes('Подарок для Евы Гринёвой'), 'в лавке бота имя персоны должно склоняться в родительном падеже');

    const shopOwnHtml = renderShop({
        name: 'Ева Гринёва', g: 'f', persona: true, points: 200,
        shop: [{ id: 'c2', title: 'Гарнитур', kind: 'collect', cost: 30, icon: 'gem', desc: 'Память' }],
    }, 'diary', 'Ева Гринёва', { purse: 200, personaName: 'Ева Гринёва', personaG: 'f' });
    assert.ok(shopOwnHtml.includes('Памятные вещи для Евы Гринёвой') && shopOwnHtml.includes('вещи для Евы Гринёвой'), 'в лавке персоны имя должно склоняться в родительном падеже');

    const showcaseDeclHtml = renderPanel({
        state: {
            order: ['Виктор Громов', 'Ева Гринёва', 'Эвелин Гринвелл', 'Олег Баринов'],
            characters: {
                'Виктор Громов': { name: 'Виктор Громов', g: 'm', mood: 'ровно', moodlets: [], collection: [{ title: 'Компас', icon: 'compass', desc: 'Старый компас.' }] },
                'Ева Гринёва': { name: 'Ева Гринёва', g: 'f', persona: true, mood: 'ровно', moodlets: [], collection: [{ title: 'Платок', icon: 'gift', gift: true, from: 'Олег Баринов', desc: 'Подарок от Олега Баринова: пуховый.' }, { title: 'Брошь', icon: 'gem', desc: 'Бабушкина брошь.' }] },
                'Эвелин Гринвелл': { name: 'Эвелин Гринвелл', g: 'f', mood: 'ровно', moodlets: [], collection: [{ title: 'Ключ', icon: 'key', desc: 'Латунный ключ.' }] },
                'Олег Баринов': { name: 'Олег Баринов', g: 'm', mood: 'ровно', moodlets: [] },
            },
        },
        settings: DEFAULT_SETTINGS, theme: 'diary', view: 'showcase', busy: false, status: '', mains: ['Виктор Громов'], npcKeys: [],
        showcase: { got: [], fold: { ach: false, items: true, gifts: true }, view: 'list', pointsOn: true },
    });
    assert.ok(showcaseDeclHtml.includes('у Виктора Громова'), 'владелец Виктор Громов должен склоняться');
    assert.ok(showcaseDeclHtml.includes('у Евы Гринёвой'), 'владелец Ева Гринёва должна склоняться');
    assert.ok(showcaseDeclHtml.includes('у Эвелин Гринвелл'), 'несклоняемое женское имя Эвелин Гринвелл должно сохраняться');
    assert.ok(showcaseDeclHtml.includes('подарок · от Олега Баринова'), 'даритель в подарке должен склоняться как «подарок · от Олега Баринова»');

    const npcDeclHtml = renderNpcList({
        state: {
            order: ['Фаина Волнова', 'Алира Вер'],
            characters: {
                'Фаина Волнова': { name: 'Фаина Волнова', g: 'f', mood: 'спокойна', who: 'подруга', met: true },
                'Алира Вер': { name: 'Алира Вер', g: 'f', met: false, heard: [{ fact: 'Слышала о ней' }] },
            },
        },
        npcKeys: ['Фаина Волнова', 'Алира Вер'], roster: null, rosterBusy: false, avatarFor: () => '', personaName: 'Ева Гринёва', personaG: 'f',
    });
    assert.ok(npcDeclHtml.includes('Знакомы лично с Евой Гринёвой'), 'заголовок знакомых должен склонять персону в творительном падеже');
    assert.ok(npcDeclHtml.includes('aria-label="Убрать Фаину Волнову из НПС"'), 'aria-label удаления НПС должен склонять имя в винительном падеже');

    const ibHtml = renderInfobarHtml({
        clock: null,
        cast: [{ key: 'Олег Баринов', name: 'Олег Баринов', g: 'm', mood: 'спокоен', face: 'calm', wants: ['разобраться'] }],
        changes: [{ who: 'Олег', kind: 'want', sign: '+', text: 'разобраться' }],
        show: { moods: true, wants: true, changes: true },
    }, 'diary', true, 'Олег Баринов');
    assert.ok(ibHtml.includes('Что изменилось у Олега в дневнике после этого ответа'), 'в инфоблоке имя должно склоняться в родительном падеже');

    const sysPrompt = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Олег Баринов', userName: 'Ева 90е', trackPersona: true, mainNames: ['Олег Баринов'] });
    assert.ok(sysPrompt.includes('Склонение имён:') && sysPrompt.includes('«для Евы»') && sysPrompt.includes('«к Еве»') && sysPrompt.includes('«с Евой»'), 'системный промт должен содержать правило склонения и примеры для персоны без «90е»');
    assert.ok(buildWishesPrompt({ botName: 'Олег', userName: 'Ева' }, { name: 'Олег' }).system.includes('правильно склоняй имена'));
    assert.ok(buildDreamPrompt({ botName: 'Олег', userName: 'Ева' }, { name: 'Олег' }).system.includes('правильно склоняй имена'));
    assert.ok(buildRewardsPrompt({ botName: 'Олег', userName: 'Ева' }, { name: 'Олег' }).system.includes('правильно склоняй имена'));
    assert.ok(buildRewardsPrompt({ userName: 'Ева' }, { name: 'Ева', persona: true }).system.includes('правильно склоняй имена'));

    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(uiCss.includes('.iw-b-showcase .iw-case-tier-head .iw-case-stars') && uiCss.includes('font-size: 13.5px;'), 'звёзды/название ранга должны иметь явный font-size: 13.5px');
    assert.ok(uiCss.includes('font-variant-numeric: lining-nums tabular-nums;') && uiCss.includes('display: inline-flex;'), 'счётчик ранга должен быть выровнен по одной линии с названием');
    assert.ok(uiCss.includes('text-decoration-skip-ink: none;') && uiCss.includes('text-underline-offset: 5px;'), 'волнистое подчёркивание не должно разрываться выносными элементами букв');
});

test('Регрессии 30.12: авто-зодиак, полнота эмоций/желаний/страхов, graph/receipt/скачать, витрина вещей и мобильные черты', () => {
    // 1. Авто-зодиак при cleanCharacter, mergeCharacter и рендере без ручного ввода
    const cleaned = cleanCharacter({ name: 'Ева', born: '19.05.1972' });
    assert.equal(cleaned.zodiac, 'taurus', 'cleanCharacter должен вычислять знак зодиака из полной даты');
    const cleanedWrongZ = cleanCharacter({ name: 'Ева', born: '19.05.1972', zodiac: 'Лев' });
    assert.equal(cleanedWrongZ.zodiac, 'taurus', 'при известной дате знак зодиака должен считаться по дате');
    const merged = mergeCharacter(
        { name: 'Ева', born: { y: 1972 } },
        { name: 'Ева', born: { d: 19, m: 5, y: 1972 } },
        DEFAULT_SETTINGS.modules,
    );
    assert.equal(merged.zodiac, 'taurus', 'mergeCharacter должен подставлять знак зодиака при появлении дня и месяца');
    const profileNoZodiacHtml = renderCharacter(
        { name: 'Ева', g: 'f', born: { d: 19, m: 5, y: 1972 }, mood: 'спокойна', face: 'calm' },
        { key: 'Ева', persona: false, theme: 'diary', modules: DEFAULT_SETTINGS.modules },
    );
    assert.ok(profileNoZodiacHtml.includes('Телец'), 'рендер досье должен подставлять знак зодиака из даты даже в старом сохранении без zodiac');

    // 2. Промты и чек-лист для эмоций, желаний и страхов (чистое Sims-затухание без продления старых)
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Олег', userName: 'Ева', mainNames: ['Олег'], trackPersona: true });
    assert.ok(!sys.includes('продлить срок') && sys.includes('угасают сами'), 'buildSystemPrompt не должен продлевать старые эмоции — только чистая Sims-ротация');
    const sparse = {
        order: ['Олег'],
        characters: {
            'Олег': {
                name: 'Олег', mood: 'насторожен', face: 'suspicious', ptype: 'ISTJ', temper: 'phlegmatic', ageSaid: 34, orient: 'hetero',
                bornChecked: true, orientChecked: true, life: { marry: 'maybe', kids: 'neutral', own: 'maybe' },
                traits: [{ name: 'сдержанный', kind: 'base', about: 'a' }, { name: 'резкий', kind: 'base', about: 'b' }, { name: 'верный', kind: 'base', about: 'c' }, { name: 'собранный', kind: 'base', about: 'd' }],
                moodlets: [{ emotion: 'тревога', feel: 'сжато', why: 'шорох', weight: 'medium', left: 1 }],
                wants: [{ text: 'проверить замок', status: 'active' }, { text: 'найти письмо', status: 'active' }],
                fears: [{ text: 'подстава', status: 'active' }, { text: 'потеря контроля', status: 'active' }],
                dream: { title: 'Покой', steps: [{ text: '1', done: false }, { text: '2', done: false }, { text: '3', done: false }] },
                rel: { friend: 20, romance: 0 },
            },
        },
    };
    const up = buildUserPrompt({ botName: 'Олег', userName: 'Ева', mainNames: ['Олег'], kind: 'chat' }, sparse, DEFAULT_SETTINGS.modules);
    assert.ok(up.includes('moodlets (1–2 новые эмоции текущей сцены'), 'чек-лист должен добирать свежие moodlets при < 2');
    assert.ok(up.includes('wants (добрать до 3–4)'), 'чек-лист должен добирать wants до 3–4 при 2 активных');
    assert.ok(up.includes('fears (добрать до 3–4)'), 'чек-лист должен добирать fears до 3–4 при 2 активных');

    // 3. Мем graph: длинные/5 точек — нумерованная легенда, короткие 3 точки — обычные подписи оси
    const gLong = memeBody({
        format: 'graph',
        title: 'Прогноз: масштаб аптечки',
        lines: [
            { text: 'До неё: один бинт', val: 10 },
            { text: 'Январь: опасный конфликт с зеленью', val: 35 },
            { text: 'Март: пластыри с балеринами оптом', val: 58 },
            { text: 'Осень: жгут и перекись', val: 76 },
            { text: 'Через год: личный хирург у плиты', val: 92 },
        ],
    });
    assert.ok(gLong.includes('iw-mgr-legend') && !gLong.includes('iw-mgr-labels'), 'длинный график из 5 точек должен рендерить нумерованную легенду');
    assert.ok(gLong.includes('<text x="') && gLong.includes('>5</text>'), 'длинный график должен рисовать номера точек на оси X');
    const gShort = memeBody({
        format: 'graph',
        title: 'Настрой',
        lines: [{ text: 'Пн', val: 20 }, { text: 'Вт', val: 50 }, { text: 'Ср', val: 85 }],
    });
    assert.ok(gShort.includes('iw-mgr-labels') && !gShort.includes('iw-mgr-legend'), 'короткий график из 3 точек должен оставлять подписи под осью');

    // 4. Мем receipt: короткий итог парой и длинный итог отдельной заметкой
    const rLong = memeBody({
        format: 'receipt',
        title: 'ОЖИДАНИЕ / РЕАЛЬНОСТЬ: ЯНВАРЬ',
        lines: [{ text: 'Ожидание: рилс с ужином', who: '10к лайков' }, { text: 'Реальность: укроп и бинт', who: '-1 палец' }],
        bottom: 'ИТОГО: 0 лайков в сети, а прежние зрители вдруг решили выспаться',
    });
    assert.ok(rLong.includes('iw-mr-total-note') && rLong.includes('<b>ИТОГО:</b>'), 'длинный ИТОГО должен выводиться блоком iw-mr-total-note');
    const rShort = memeBody({
        format: 'receipt',
        title: 'Чек',
        lines: [{ text: 'Чай', who: '120 ₽' }],
        bottom: 'Итого: 120 ₽',
    });
    assert.ok(rShort.includes('iw-mr-total-pair'), 'короткий ИТОГО должен выводиться строкой iw-mr-total-pair');

    // 5. Витрина: предметы в .iw-case-items с .iw-case-item-media/.iw-case-item-foot и .iw-case-tile-sub; ачивки не тронуты
    const sampleState = {
        order: ['Ева'],
        characters: {
            'Ева': {
                name: 'Ева', g: 'f',
                collection: [
                    { title: 'Гранатовые серьги', desc: 'От бабушки', icon: 'gem', how: 'found' },
                    { title: 'Тёплый шарф', desc: 'Подарок от Олега: мягкий кашемир', icon: 'gift', from: 'Олег', gift: true },
                ],
            },
        },
    };
    const showcaseBase = {
        state: sampleState,
        settings: mergeSettings({ caseView: 'list' }),
        theme: 'diary',
        view: 'showcase',
        busy: false,
        mains: ['Ева'],
        npcKeys: [],
        showcase: { got: [{ id: 'a1', title: 'Первый шаг', desc: 'Начало пути', tier: 'gold', icon: 'trophy' }], view: 'list', art: true },
    };
    const scList = renderPanel(showcaseBase);
    assert.ok(scList.includes('iw-case-items') && scList.includes('iw-case-item-media') && scList.includes('iw-case-item-foot'), 'список вещей должен использовать новую обёртку .iw-case-items');
    assert.ok(scList.includes('iw-case-ach') && scList.includes('Первый шаг'), 'блок достижений должен оставаться на месте');
    const scGrid = renderPanel({ ...showcaseBase, showcase: { ...showcaseBase.showcase, view: 'grid' } });
    assert.ok(scGrid.includes('iw-case-grid iw-case-items') && scGrid.includes('iw-case-tile-sub'), 'сетка вещей должна включать подпись владельца .iw-case-tile-sub');

    // 6. Мобильные черты характера: скрытие .iw-trait-tools на закрытых чипах под 600px
    const uiCss = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.match(uiCss, /@media \(max-width: 600px\)[\s\S]*?\.iw-trait:not\(:has\(\.iw-trait-det\[open\]\)\) \.iw-trait-tools\s*\{\s*display:\s*none\s*!important;/, 'на мобилке кнопки управления чертой должны скрываться на закрытых чипах');
    assert.ok(uiCss.includes('iw-case-item-media') && uiCss.includes('iw-mgr-legend') && uiCss.includes('iw-mr-total-note'), 'ui.css должен содержать стили новых блоков');
});

test('Классический пак мем-шаблонов: 140+ WebP на диске, 30 новых форматов, 0 <img> и 0 палочных человечков', () => {
    const imgDir = new URL('../img/memes/', import.meta.url);
    const tplSrc = fs.readFileSync(new URL('../src/meme-templates.js', import.meta.url), 'utf8');
    const match = tplSrc.match(/MEME_TPL_SIZE = (\{[\s\S]*?\});/);
    assert.ok(match, 'должен существовать MEME_TPL_SIZE');
    const sizes = JSON.parse(match[1]);
    const keys = Object.keys(sizes);
    assert.ok(keys.length >= 140, `ожидалось >= 140 шаблонов и нарезок, получено ${keys.length}`);
    for (const k of keys) {
        const fp = new URL(`${k}.webp`, imgDir);
        assert.ok(fs.existsSync(fp), `нет файла img/memes/${k}.webp`);
        assert.ok(fs.statSync(fp).size > 500, `слишком мелкий/битый файл img/memes/${k}.webp`);
    }
    const cases = [
        { format: 'thisisfine', top: 'Дедлайн горит', bottom: 'Всё нормально' },
        { format: 'boyfriend', lines: [{ text: 'Новый чат' }, { text: 'Я' }, { text: 'Сон' }] },
        { format: 'womancat', lines: [{ text: 'Ложись спать' }, { text: 'Ещё один ход' }] },
        { format: 'clown', lines: [{ text: '1' }, { text: '2' }, { text: '3' }, { text: '4' }] },
        { format: 'anakin', top: 'Я пойду на 5 минут', text: 'И ляжешь спать, да?', bottom: 'И ляжешь спать?..' },
        { format: 'gru', lines: [{ text: 'План' }, { text: 'Действие' }, { text: 'Сюрприз' }] },
        { format: 'astronaut', top: 'Это всё драма?', bottom: 'Всегда так было' },
        { format: 'changemymind', who: 'Олег', text: 'Чай лучше кофе' },
        { format: 'pooh', lines: [{ text: 'Молчание' }, { text: 'Концептуальная пауза' }] },
        { format: 'panik', lines: [{ text: 'Звонок' }, { text: 'Ошиблись' }, { text: 'Начальник' }] },
        { format: 'bus', lines: [{ text: 'Скептик' }, { text: 'Оптимист' }] },
        { format: 'twopaths', who: 'Герой', lines: [{ text: 'Уйти домой' }, { text: 'Устроить драму' }] },
        { format: 'uno', text: 'Поговорить спокойно', who: 'Олег' },
        { format: 'spiderman', lines: [{ text: 'Я' }, { text: 'Тоже я' }] },
        { format: 'handshake', lines: [{ text: 'Герой' }, { text: 'Злодей' }], text: 'Не спать до утра' },
        { format: 'samepic', who: 'Олег', lines: [{ text: 'Вчера' }, { text: 'Сегодня' }] },
        { format: 'gus', top: 'Ты молчишь из гордости', text: 'Я молчу потому что уснул', bottom: 'Мы на разных уровнях' },
        { format: 'boardroom', title: 'Что делаем?', lines: [{ text: 'Драму' }, { text: 'Пафос' }, { text: 'Поговорим' }] },
        { format: 'batman', lines: [{ text: 'А может…' }, { text: 'Нет.' }] },
        { format: 'dragon3', lines: [{ text: 'Логика' }, { text: 'Осторожность' }, { text: 'Я' }] },
        { format: 'pool', lines: [{ text: 'Сцена' }, { text: 'Сон' }, { text: 'План' }] },
        { format: 'tapsign', who: 'Дневник', text: 'Сначала кофе' },
        { format: 'theydontknow', who: 'Герой', text: 'у него 200 вкладок открыто' },
        { format: 'cinema', top: 'Ссора на кухне', bottom: 'АБСОЛЮТНОЕ КИНО' },
        { format: 'bike', lines: [{ text: 'Еду' }, { text: 'Палка' }, { text: 'Ну вот' }] },
        { format: 'trophy', top: 'За выдержку', bottom: 'ЕСЛИ БЫ ОН БЫЛ!' },
        { format: 'reaper', lines: [{ text: 'Сон' }, { text: 'Планы' }, { text: 'Нервы' }] },
        { format: 'disaster', top: 'План А', bottom: 'Красиво же' },
        { format: 'pablo', top: 'Ждёт ответа', bottom: 'Прошло 5 минут' },
        { format: 'compare', lines: [{ text: 'Нет' }, { text: 'Да' }] },
        { format: 'brain', lines: [{ text: '1' }, { text: '2' }, { text: '3' }, { text: '4' }] },
        { format: 'buttons', who: 'Олег', lines: [{ text: 'Чай' }, { text: 'Кофе' }] },
        { format: 'isthis', who: 'Олег', top: 'Флирт', text: 'Это что, вежливость?' },
        { format: 'mock', who: 'Он', top: 'Я не волнуюсь', text: 'я не волнуюсь' },
        { format: 'facepalm', who: 'Герой', top: 'Опять' },
        { format: 'shrug', top: 'Ну бывает', text: 'Пожали плечами' },
        { format: 'buff', lines: [{ who: 'Тогда', text: 'Смело' }, { who: 'Сейчас', text: 'Ой' }] },
        { format: 'bellcurve', lines: [{ who: '55', text: 'Просто' }, { who: '100', text: 'Сложно' }, { who: '145', text: 'Просто' }] },
        { format: 'scroll', who: 'Герой', text: 'Надо лечь спать' },
        { format: 'exit', who: 'Я', lines: [{ text: 'Дела' }, { text: 'Драма' }] },
        { format: 'macro', top: 'Верх', bottom: 'Низ', img: 'harold' },
        { format: 'subtitles', top: 'Герой', text: 'тяжёлый вздох' },
        { format: 'meanwhile', top: 'Тем временем', bottom: 'На кухне' },
        { format: 'sobachka', top: 'Решил всё по-быстрому', bottom: 'Вот такая вот хуйня, собачка' },
        { format: 'okak', top: 'Сказал, что на пять минут', bottom: 'ОКАК' },
        { format: 'chillguy', top: 'Все вокруг строят интриги', bottom: 'А я просто чилловый парень' },
        { format: 'sadlion', top: 'Лев ходит на совещания', bottom: 'Но без суеты и удовольствия' },
        { format: 'sadhamster', top: 'Попросили ответить ртом', bottom: 'Я маленький' },
        { format: 'trade', who: 'Олег', lines: [{ text: 'кофе' }, { text: 'спокойствие' }] },
        { format: 'burnpaper', who: 'Олег', text: 'План А' },
        { format: 'dayswithout', score: 0, text: 'новой драмы' },
        { format: 'peacegrave', who: 'Олег', text: 'Моя гордость' },
        { format: 'headaches', text: 'Всё сразу' },
        { format: 'maskreveal', who: 'Виктор', lines: [{ text: 'Проблема' }, { text: 'Я сам' }] },
    ];
    for (const c of cases) {
        const cleaned = cleanMeme(c);
        assert.ok(cleaned, `cleanMeme вернул null для ${c.format}`);
        const html = memeBody(cleaned);
        assert.ok(html.includes('data-mtpl="'), `${c.format}: должен рендерить настоящий мем-шаблон data-mtpl`);
        assert.ok(!/<img\b/i.test(html), `${c.format}: запрещён <img> (используется CSS --mtpl)`);
        assert.ok(!html.includes('iw-doodle'), `${c.format}: палочных человечков быть не должно`);
    }
    const sobNorm = memeBody(cleanMeme({ format: 'sobachka', top: 'Опоздал на бал', bottom: 'Вот такая вот фигня, собачка' }));
    assert.ok(sobNorm.includes('Вот такая вот хуйня, собачка'), 'sobachka должен заменять фигня на хуйня');
    const chillNorm = memeBody(cleanMeme({ format: 'chillguy', top: 'Все строят интриги', bottom: 'Просто чилловый парень' }));
    assert.ok(chillNorm.includes('А я просто чилловый парень'), 'chillguy должен добавлять противопоставление «А я …»');
    const boardHtml = memeBody(cleanMeme({ format: 'boardroom', title: 'Игрок прислала 3 строчки. Как отвечает герой?', lines: [{ text: 'Три абзаца' }, { text: 'Смотреть в окно' }, { text: 'Ответить коротко' }] }));
    assert.ok(!boardHtml.includes('iw-mslot-tight'), 'boardroom не должен добавлять внутреннюю рамку iw-mslot-tight');
    const batHtml = memeBody(cleanMeme({ format: 'batman', lines: [{ text: 'Может просто поговорим спокойно?' }, { text: 'Нет, будем молчать!' }] }));
    assert.ok(!batHtml.includes('iw-mslot-tight'), 'batman не должен добавлять внутреннюю рамку iw-mslot-tight');
});

test('производительность мобилки (lazyPop часов, content-visibility), ровные картинки и печати в мемах', () => {
    const cal = normCalendar({ type: 'greg', source: 'user' });
    const t = { y: 2026, m: 12, d: 30, h: 17, mi: 58 };
    const lazyClosed = renderClock({ cal, t, time: '17:58', part: 'вечер', date: '30 декабря 2026', open: false, lazyPop: true, today: [] });
    assert.ok(lazyClosed.includes('17:58') && !lazyClosed.includes('iw-clock-cols'), 'при lazyPop и закрытых часах календарь не должен рендериться');
    const lazyOpen = renderClock({ cal, t, draft: t, time: '17:58', part: 'вечер', date: '30 декабря 2026', open: true, lazyPop: true, today: [] });
    assert.ok(lazyOpen.includes('iw-clock-cols'), 'при открытых часах календарь обязан рендериться');
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(!css.includes('content-visibility: auto;'), 'мобильные блоки не должны использовать content-visibility: auto (вызывает скачки скролла и пропажу иконок на iOS)');
    assert.ok(/\.iw-mfr-stamp\s*\{[^}]*padding:\s*10px 8px/.test(css) && /\.iw-mfr-stamp span\s*\{[^}]*max-width:\s*calc\(100% - 12px\)/.test(css), 'печать .iw-mfr-stamp должна иметь отступ и max-width');
    assert.ok(css.includes('.iw-mhow-pic .iw-mtpl-cellart') && css.includes('.iw-mfr-item .iw-mtpl-pose') && css.includes('aspect-ratio: 4 / 3 !important;'), 'мультикартиночные мемы должны иметь единые пропорции');
    assert.ok(!css.includes('.iw-meme-save-preview'), 'устаревшие стили превью модалки сохранения мема должны быть удалены');
    assert.ok(!css.includes('rotateY(32deg)'), '3D rotateY на пламбобе должен быть заменён на 2D scaleX');
    const idx = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    const dlSlice = idx.slice(idx.indexOf('async function downloadMemePng('), idx.indexOf('async function rerollMeme('));
    assert.ok(dlSlice.includes("'image/jpeg', 0.95") && dlSlice.includes('navigator.canShare'), 'экспорт мема должен сохранять в JPG и поддерживать Web Share на телефоне');
    assert.ok(!dlSlice.includes('iwDialog') && !dlSlice.includes('Сохранить мем в галерею'), 'скачивание мема должно идти в 1 клик без промежуточного окна iwDialog');
    assert.ok(idx.includes('memeCssForLiveViewport'), 'экспорт мема обязан применять @media правила под реальный viewport');
    const bannedReact = new Set(['tap-sign', 'scroll', 'cmm', 'burning-paper', 'home', 'headaches', 'reveal', 'wkh']);
    for (const pose of Object.keys(POSE_TO_TPL)) {
        for (let seed = 0; seed <= 10; seed++) {
            const pick = poseTemplateOf(pose, seed);
            assert.ok(!bannedReact.has(pick), `pose=${pose} seed=${seed} не должен выбирать многопанельный/пустой шаблон ${pick}`);
        }
    }
    assert.ok(!idx.includes('?v=${VERSION}-${Date.now()}'), 'ui.css не должен сбрасывать кэш по Date.now() при открытии дневника');
    assert.ok(idx.includes("const extBase = new URL('./', UI_CSS).href;") && idx.includes('sheet.replace(absCss)'), 'getSharedUiSheet обязан резолвить относительные url() относительно UI_CSS');
});

test('impression.now без графомании/обрубания, витрина SVG/иконки без 0x0 и компактные мемы', () => {
    // 1. trimProse + cleanCharacter + sanitizeLoadedState (без обрывов посреди слова)
    const sample1 = 'Увидела зал Мариинки и расцвела от неподдельного восторга; сразу узнала арфу и челесту в оркестре, а её тихая благодарность за прихожую и профиль в золотистом полумраке ложи по-настоящему согревают его душу.';
    const sample2 = 'Оказалась удивительно тонким и живым слушателем: сто раз играла «Щелкунчика» на пианино, расплакалась от живого оркестра и смущённо боялась испачкать его платок; рядом с ней даже воспоминание об отце перестало колоть.';
    const ch1 = cleanCharacter({ name: 'Олег Баринов', impression: { label: 'Застенчивая барышня', score: 1, now: sample1, now_score: 3 } });
    const ch2 = cleanCharacter({ name: 'Олег Баринов', impression: { label: 'Застенчивая барышня', score: 1, now: sample2, now_score: 3 } });
    assert.ok(ch1.impression.now.length <= 165 && !ch1.impression.now.endsWith(' ег'), `обрыв sample1: ${ch1.impression.now}`);
    assert.ok(ch2.impression.now.length <= 165 && /[.!…]$/.test(ch2.impression.now), `обрыв sample2: ${ch2.impression.now}`);
    assert.ok(trimProse(sample1, 165).endsWith('.'), 'trimProse должен резать по смысловой паузе ";"/"." без обрыва слова');
    const broken = sanitizeLoadedState({
        order: ['Олег Баринов'],
        characters: {
            'Олег Баринов': {
                name: 'Олег Баринов',
                impression: { label: 'Застенчивая барышня', score: 1, now: sample1.slice(0, 200), nowScore: 3 },
            },
        },
    });
    assert.ok(!broken.characters['Олег Баринов'].impression.now.endsWith(' ег'), 'sanitizeLoadedState обязан лечить обрубленный по 200 знаков impression.now');
    const sysPrompt = buildSystemPrompt({ ...DEFAULT_SETTINGS, modules: { ...DEFAULT_SETTINGS.modules, impression: true } }, { userName: 'Ева' });
    assert.ok(sysPrompt.includes('ЗАПРЕЩЕНО пересказывать в now сюжет') && sysPrompt.includes('ОДНОЙ короткой ёмкой фразой'), 'промпт impression.now должен запрещать пересказ сцены');

    // 2. Витрина: cleanArt для кириллических uid, width/height, без двойного префикса, компактный бюджет
    const rawSvg = '<svg viewBox="0 0 64 64"><defs><linearGradient id="g"><stop offset="0" stop-color="#444"/></linearGradient></defs><rect x="8" y="8" width="48" height="48" fill="url(#g)"/></svg>';
    const sEva = cleanArt(rawSvg, 'Ева Гринёва');
    const sOleg = cleanArt(rawSvg, 'Олег Баринов');
    assert.ok(sEva.includes('width="64" height="64"') && sOleg.includes('width="64" height="64"'), 'cleanArt обязан оставлять width="64" height="64"');
    const idEva = (sEva.match(/id="([^"]+)"/) || [])[1] || '';
    const idOleg = (sOleg.match(/id="([^"]+)"/) || [])[1] || '';
    assert.ok(idEva && idEva !== 'iwa-g' && idOleg && idOleg !== idEva, `кириллические uid должны давать разные id: ${idEva} / ${idOleg}`);
    const twice = cleanArt(sEva, 'Ева Гринёва');
    assert.equal((twice.match(/id="([^"]+)"/) || [])[1], idEva, 'повторный cleanArt не должен плодить двойной префикс');
    const artBudget = responseBudget({ ...DEFAULT_SETTINGS, budgetMode: 'auto', budgetCap: 48000, thinking: 'medium' }, { kind: 'art', model: 'gemini-3-pro' });
    assert.ok(artBudget >= 9000 && artBudget <= 13000, `бюджет SVG-арта должен давать место для thinking и детального SVG (без 48k): ${artBudget}`);
    const artPrompt = buildArtPrompt({ title: 'Турка', desc: 'Медная' }, 'Олег', '');
    assert.ok(!artPrompt.system.includes('Крась прямыми цветами') && artPrompt.system.includes('linearGradient, radialGradient'), 'buildArtPrompt должен сохранять поддержку градиентов');
    const idxArt = fs.readFileSync(new URL('../index.js', import.meta.url), 'utf8');
    const drawSlice = idxArt.slice(idxArt.indexOf('async function drawItemArt('), idxArt.indexOf('async function drawAllArt('));
    assert.ok(drawSlice.includes("withBudget('art')") && !drawSlice.includes("thinking:"), 'drawItemArt не должен принудительно занижать thinking до low');

    const showcaseHtml = renderPanel({
        state: {
            order: ['Ева Гринёва'],
            characters: {
                'Ева Гринёва': {
                    name: 'Ева Гринёва',
                    g: 'f',
                    collection: [
                        { title: 'Пальто', icon: 'gift', desc: 'Тёплое пальто.', art: rawSvg },
                        { title: 'Берет', icon: 'ribbon', desc: 'Серый берет.', art: rawSvg },
                        { title: 'Жетон', icon: 'coin', desc: 'Без арта.' },
                    ],
                },
            },
        },
        settings: DEFAULT_SETTINGS,
        theme: 'sims_dark',
        view: 'showcase',
        busy: false,
        mains: ['Ева Гринёва'],
        npcKeys: [],
        showcase: { got: [], sel: '', fold: { ach: true, items: true, gifts: true }, art: true, artBusy: '', view: 'list', pointsOn: true },
    });
    assert.ok(!/<img\b/i.test(showcaseHtml), 'витрина не должна содержать <img> теги (используется CSS --art)');
    const artUrls = [...showcaseHtml.matchAll(/--art:url\('(data:image\/svg\+xml;charset=utf-8,[^']+)'\)/g)].map(m => decodeURIComponent(m[1]));
    assert.equal(artUrls.length, 2, 'у двух нарисованных вещей должно быть 2 SVG data-URL в --art');
    const ids = artUrls.map(s => (s.match(/id="(iwa[^"]+)"/) || [])[1] || '');
    assert.ok(ids[0] && ids[1], 'оба декодированных SVG data-URL обязаны иметь префиксированный id');
    assert.notEqual(ids[0], ids[1], 'SVG id двух вещей одного героя с кириллическим именем не должны совпадать');
    const dirtySvg = '<svg viewBox="0 0 64 64"><defs><linearGradient id="g"><stop offset="0" style="stop-color:#aa5500;stop-opacity:0.9"/></linearGradient><clipPath id="c"><rect x="0" y="0" width="64" height="64" fill="#000"/></clipPath><mask id="m"><rect x="0" y="0" width="64" height="64" fill="#fff"/></mask></defs><path d="M8 8 L56 8 L56 56 Z" style="fill:url(#g);stroke:#332211;stroke-width:2"/></svg>';
    const cleanedDirty = cleanArt(dirtySvg, 'test1');
    assert.ok(!cleanedDirty.includes('clipPath') && !cleanedDirty.includes('<rect'), 'cleanArt обязан удалять содержимое <clipPath> и <mask> целиком');
    assert.ok(cleanedDirty.includes('fill="url(#iwatest1-g)"') && cleanedDirty.includes('stroke="#332211"') && cleanedDirty.includes('stop-color="#aa5500"'), 'cleanArt обязан извлекать безопасные SVG-свойства из style');
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.match(css, /\.iw-b-showcase \.iw-case-item-media\s*\{[^}]*display:\s*flex\s*!important/, 'iw-case-item-media должен использовать flex (без WebKit 0x0 grid collapse)');
    assert.match(css, /\.iw-b-showcase \.iw-case-item-media \.iw-case-art\s*\{[^}]*display:\s*flex\s*!important/, 'iw-case-art должен использовать flex');
    assert.match(css, /\.iw-b-showcase \.iw-case-item-media \.iw-case-art\s*\{[^}]*background-image:\s*var\(--art,\s*none\)\s*!important/, 'iw-case-art обязан рисоваться через background-image: var(--art, none)');
    assert.match(css, /@media\s*\(max-width:\s*760px\),\s*\(pointer:\s*coarse\)\s*\{[^}]*\.iw-panel\s+\.iw-case-art[^}]*filter:\s*none\s*!important/, 'на мобилке у .iw-case-art должен быть отключён filter: drop-shadow');

    // 3. Анти-перегруз мемов: free (<= 4 блока, <= 1 draw, 0 pose в row), wikihow (ровно 1 картинка), stick (<= 2 кадра)
    const overloaded = cleanMeme({
        format: 'free',
        name: 'Битва экстрасенсов',
        blocks: [
            { t: 'text', text: 'Заголовок', size: 'l' },
            { t: 'text', text: 'Подзаголовок', size: 's' },
            { t: 'row', items: [{ pose: 'happy', label: 'Зина' }, { pose: 'rage', label: 'Галина' }, { pose: 'facepalm', label: 'Артём' }] },
            { t: 'draw', pose: 'cool', label: 'Фото 1' },
            { t: 'draw', pose: 'scared', label: 'Фото 2' },
            { t: 'bubble', who: 'Олег', text: 'Стоп' },
            { t: 'bar', label: 'Шанс', val: 99 },
        ],
    });
    assert.ok(overloaded && overloaded.blocks.filter(b => b.t !== 'divider').length <= 4, 'free обязан ограничиваться 4 смысловыми блоками');
    const rowBlock = overloaded.blocks.find(b => b.t === 'row');
    assert.ok(rowBlock && rowBlock.items.every(it => !it.pose), 'в row у free не должно быть pose-картинок');
    assert.ok(overloaded.blocks.filter(b => b.t === 'draw').length <= 1, 'в free разрешён максимум 1 блок draw');
    const freeHtml = memeBody(overloaded);
    assert.ok((freeHtml.match(/data-mtpl="/g) || []).length <= 1, 'в free должно рендериться максимум 1 мем-изображение');

    const howCleaned = cleanMeme({
        format: 'wikihow',
        title: 'Как выжить',
        img: 'fine',
        lines: [{ pose: 'point', text: 'Шаг 1' }, { pose: 'think', text: 'Шаг 2' }, { pose: 'scared', text: 'Шаг 3' }],
    });
    const howHtml = memeBody(howCleaned);
    assert.equal((howHtml.match(/data-mtpl="/g) || []).length, 1, 'wikihow обязан рендерить ровно 1 общую мем-картинку вместо 3 разных');
    assert.ok(howHtml.includes('data-mtpl="fine"'), 'wikihow должен использовать выбранную картинку img');

    const stickCleaned = cleanMeme({
        format: 'stick',
        lines: [{ text: 'Кадр 1' }, { text: 'Кадр 2' }, { text: 'Кадр 3' }, { text: 'Кадр 4' }],
    });
    assert.equal(stickCleaned.lines.length, 2, 'stick обязан ограничиваться 2 контрастными кадрами');
});

test('очистка мета-подписей у памятных вещей (cleanKeepsakeDesc, parseRewards, cleanKeepsakes, sanitizeLoadedState, промпт, витрина)', () => {
    assert.equal(cleanKeepsakeDesc('Памятная вещица в коллекцию Олега, на сюжет не влияет.'), '');
    assert.equal(cleanKeepsakeDesc('Милая памятная вещица для Эвелин, на сюжет не влияет.'), '');
    assert.equal(cleanKeepsakeDesc('Памятная вещица в коллекцию Олега, на сюжет не влияет. Старый пейджер с потёртой клипсой.'), 'Старый пейджер с потёртой клипсой.');
    assert.equal(cleanKeepsakeDesc('Старый пейджер Олега с потёртой клипсой, на сюжет не влияет.'), 'Старый пейджер Олега с потёртой клипсой.');
    assert.equal(cleanKeepsakeDesc('Потёртая медная турка матери с тонким ободком.'), 'Потёртая медная турка матери с тонким ободком.');

    const parsedRw = parseRewards(JSON.stringify({
        rewards: [
            { title: 'Пейджер', desc: 'Памятная вещица в коллекцию Олега, на сюжет не влияет.', kind: 'collect', cost: 20, icon: 'gem' },
            { title: 'Письмо', desc: 'Найдено на чердаке, на поведение не влияет.', kind: 'collect', cost: 30, icon: 'note' },
            { title: 'Зелье', desc: 'На ответы не влияет, но бодрит.', kind: 'buff', cost: 40, icon: 'potion' },
        ],
    }));
    assert.equal(parsedRw[0].desc, '');
    assert.equal(parsedRw[1].desc, 'Найдено на чердаке.');
    assert.equal(parsedRw[2].desc, 'На ответы не влияет, но бодрит.');

    const ks = cleanKeepsakes([
        { title: 'Пейджер', owner: 'Олег', desc: 'Памятная вещица в коллекцию Олега, на сюжет не влияет.', icon: 'gem' },
        { title: 'Медальон', owner: 'Ева', desc: 'Мамин медальон из старой шкатулки, на сюжет не влияет.', icon: 'locket' },
    ]);
    assert.equal(ks.length, 1);
    assert.equal(ks[0].desc, 'Мамин медальон из старой шкатулки.');

    const healed = sanitizeLoadedState({
        order: ['Олег Баринов'],
        characters: {
            'Олег Баринов': {
                name: 'Олег Баринов',
                g: 'm',
                collection: [{ title: 'Пейджер «Невский сигнал»', icon: 'gem', desc: 'Памятная вещица в коллекцию Олега, на сюжет не влияет.' }],
                shop: [{ id: 'r1', title: 'Брелок', kind: 'collect', cost: 25, desc: 'Милая памятная вещица для Эвелин, на сюжет не влияет.' }],
            },
        },
    });
    assert.equal(healed.characters['Олег Баринов'].collection[0].desc, '');
    assert.equal(healed.characters['Олег Баринов'].shop[0].desc, '');

    const html = renderPanel({
        state: {
            order: ['Олег Баринов'],
            characters: {
                'Олег Баринов': {
                    name: 'Олег Баринов',
                    g: 'm',
                    collection: [{ title: 'Пейджер «Невский сигнал»', icon: 'gem', desc: 'Памятная вещица в коллекцию Олега, на сюжет не влияет.' }],
                },
            },
        },
        settings: DEFAULT_SETTINGS,
        theme: 'sims',
        view: 'showcase',
        busy: false,
        mains: ['Олег Баринов'],
        npcKeys: [],
        showcase: { got: [], sel: '', fold: { ach: true, items: true, gifts: true }, art: true, artBusy: '', view: 'list', pointsOn: true },
    });
    assert.ok(html.includes('Пейджер «Невский сигнал»') && !html.includes('на сюжет не влияет') && !html.includes('Памятная вещица в коллекцию'), 'на витрине не должно быть мета-подписей у памятных вещей');

    const rwPrompt = buildRewardsPrompt({ userName: 'Ева', botName: 'Олег' }, { name: 'Олег', g: 'm' });
    assert.ok(!rwPrompt.system.includes(', на поведение не влияет') && rwPrompt.system.includes('ЗАПРЕЩЕНО писать в desc мета-фразы'), 'промпт лавки обязан запрещать мета-подписи');
    const rwPersonaPrompt = buildRewardsPrompt({ userName: 'Ева', persona: 'Скромная' }, { name: 'Ева', persona: true });
    assert.ok(rwPersonaPrompt.system.includes('ЗАПРЕЩЕНО писать в desc мета-фразы'), 'промпт лавки персоны обязан запрещать мета-подписи');
});

test('мемы: починка call/venn, текст в облачках и наклонных плакатах, аватарки героев и новые форматы 2025–2026', () => {
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    // 1. call: без box-shadow на круглых элементах и с .iw-mcl-ava-ring
    const callHtml = memeBody(cleanMeme({ format: 'call', who: 'Субординация', top: 'Ромком', lines: [{ text: 'Сбросить' }, { text: 'Принять' }] }));
    assert.ok(callHtml.includes('iw-mcl-ava-ring') && callHtml.includes('iw-mcl-ava'), 'call должен использовать обёртку .iw-mcl-ava-ring');
    assert.match(css, /\.iw-mcl-ava\s*\{[^}]*box-shadow:\s*none\s*!important/, 'у .iw-mcl-ava не должно быть box-shadow (ломает WebKit export)');

    // 2. venn: настоящие пересекающиеся круги без закорючки ∩
    const vennHtml = memeBody(cleanMeme({ format: 'venn', lines: [{ text: 'Балет' }, { text: 'Кофе' }], text: 'Зову на свадьбу' }));
    assert.ok(vennHtml.includes('iw-mvn-svg') && vennHtml.includes('<circle') && vennHtml.includes('На пересечении'), 'venn обязан рисовать пересекающиеся круги');
    assert.ok(!vennHtml.includes('∩'), 'в venn не должно быть закорючки ∩');

    // 3. Наклонные плакаты, карты, листы и речевые облачка
    const cmmHtml = memeBody(cleanMeme({ format: 'changemymind', who: 'Олег', text: 'Чай лучше кофе' }));
    assert.ok(cmmHtml.includes('iw-mtpl-ov') && cmmHtml.includes('--rot:-19deg') && cmmHtml.includes('Чай лучше кофе'), 'changemymind обязан класть текст прямо на наклонный плакат (-19deg)');
    const brHtml = memeBody(cleanMeme({ format: 'boardroom', title: 'Что делаем?', lines: [{ text: 'Пафос' }, { text: 'Драма' }, { text: 'Поговорим' }] }));
    assert.equal((brHtml.match(/iw-mslot-bubble/g) || []).length, 4, 'boardroom обязан иметь 4 речевых облачка поверх картинки');
    const unoHtml = memeBody(cleanMeme({ format: 'uno', who: 'Олег', text: 'Поговорить спокойно или возьми 25 карт' }));
    assert.ok(unoHtml.includes('--rot:-19deg') && !/возьми 25 карт/i.test(unoHtml), 'uno обязан наклонять текст на карте и убирать дубль «или возьми 25 карт»');
    const sameHtml = memeBody(cleanMeme({ format: 'samepic', who: 'Пэм', lines: [{ text: 'Вчера' }, { text: 'Сегодня' }] }));
    assert.equal((sameHtml.match(/--rot:10deg/g) || []).length, 2, 'samepic обязан наклонять оба листа на +10deg');
    const btnHtml = memeBody(cleanMeme({ format: 'buttons', who: 'Олег', lines: [{ text: 'Спать' }, { text: 'Ролить' }] }));
    assert.equal((btnHtml.match(/--rot:-13deg/g) || []).length, 2, 'buttons обязан наклонять надписи над обеими кнопками');
    const batHtml = memeBody(cleanMeme({ format: 'batman', lines: [{ text: 'А может?' }, { text: 'Нет.' }] }));
    assert.equal((batHtml.match(/iw-mslot-bubble/g) || []).length, 2, 'batman обязан иметь 2 речевых облачка');

    // 4. Аватарки героев и персоны в мемах (и отсутствие на абстракциях)
    setMemeContext({
        state: { characters: { 'Виктор Громов': { name: 'Виктор Громов' } } },
        mains: ['Виктор Громов'],
        persona: { name: 'Ева Гринёва', avatar: '/thumbnail?type=avatar&file=eva.png' },
        avatarFor: n => (n === 'Виктор Громов' ? '/thumbnail?type=avatar&file=viktor.png' : ''),
        roster: { npc: [] },
    });
    try {
        assert.ok(resolveMemeAvatar('Виктор').includes('viktor.png'), 'по первому имени должно находиться фото героя');
        assert.ok(resolveMemeAvatar('Ева').includes('eva.png'), 'по первому имени должно находиться фото персоны');
        assert.equal(resolveMemeAvatar('Субординация'), '', 'для абстракции аватарка не должна подставляться');
        const spHtml = memeBody(cleanMeme({ format: 'spiderman', lines: [{ who: 'Виктор', text: 'Я прав' }, { who: 'Ева', text: 'Нет я' }] }));
        assert.ok(spHtml.includes('iw-mava-head') && spHtml.includes('viktor.png') && spHtml.includes('eva.png'), 'spiderman должен ставить круглые аватарки на маски');
        const auraHtml = memeBody(cleanMeme({ format: 'aura', who: 'Виктор Громов', title: '+10 000 АУРЫ', text: 'Спас кота', lines: [{ who: '+5000', text: 'Спокойный взгляд' }, { who: '+5000', text: 'Без драмы' }] }));
        assert.ok(auraHtml.includes('iw-mava-aura') && auraHtml.includes('viktor.png') && !/<img\b/i.test(auraHtml), 'aura должна показывать портрет без <img>');
        const chillAva = memeBody(cleanMeme({ format: 'chillguy', who: 'Виктор', top: 'Все строят интриги', bottom: 'А я просто чилловый парень' }));
        assert.ok(chillAva.includes('iw-mava-head') && chillAva.includes('viktor.png') && !/<img\b/i.test(chillAva), 'chillguy должен ставить круглую аватарку прямо на голову без <img>');
        const chillNoAva = memeBody(cleanMeme({ format: 'chillguy', who: 'Неизвестный', top: 'Все строят интриги', bottom: 'А я просто чилловый парень' }));
        assert.ok(!chillNoAva.includes('iw-mava-head'), 'без совпадения имени chillguy не должен рисовать пустой кружок');
        const trophyHtml = memeBody(cleanMeme({ format: 'trophy', who: 'Виктор Громов', top: 'Мистер спокойствие', bottom: 'ЕСЛИ БЫ ОН У МЕНЯ БЫЛ!' }));
        assert.ok(trophyHtml.includes('iw-mava-chip') && trophyHtml.includes('viktor.png') && trophyHtml.includes('Виктор Громов') && !/<img\b/i.test(trophyHtml), 'trophy должен показывать плашку с аватаркой и именем героя без <img>');
    } finally {
        setMemeContext(null);
    }

    // 5. Новые актуальные форматы без картинок
    for (const sample of [
        { format: 'gosrasstrel', title: 'Разбор декабря', top: 'Талон № 001', text: 'При себе иметь СНИЛС', source: 'Канцелярия' },
        { format: 'sixseven', top: 'Кульминация драмы', title: '6 — 7', text: 'Снова эти цифры' },
        { format: 'aura', who: 'Олег', title: '−10 000 АУРЫ', text: 'Споткнулся', lines: [{ who: '−5000', text: 'Упал' }, { who: '−5000', text: 'Молчал' }] },
        { format: 'otkrytka', top: 'С Добрым Утром!', title: 'Здоровья и терпения!', text: 'Пусть нервы будут железными.', bottom: 'От всей души!' },
    ]) {
        const cleaned = cleanMeme(sample);
        assert.ok(cleaned, `cleanMeme должен принимать ${sample.format}`);
        const h = memeBody(cleaned);
        assert.ok(!/<img\b/i.test(h) && h.length > 40, `рендер ${sample.format} должен быть валиден без <img>`);
    }
});

test('регрессии глобального аудита: otkrytka, удаление boofriend/persian, баланс мемов, dreaming без сценического мусора, ротация целей и CSS фиксации мобилки/Sims', () => {
    // 1. otkrytka: блестящая открытка WhatsApp, XSS-защита, без <img>, алиасы и удаление boofriend/persian
    assert.equal(MEME_ALIAS.boofriend, 'okak');
    assert.equal(MEME_ALIAS.whatsapp, 'otkrytka');
    assert.ok(MEME_DEFS.otkrytka && !MEME_DEFS.boofriend);
    const otk = cleanMeme({ format: 'whatsappcard', top: 'С <script>1</script> Утром!', title: 'Счастья', text: 'Пусть <img src=x onerror=alert(1)> будет хорошо', bottom: 'Ура!', emoji: '🌹', at: 11 });
    assert.equal(otk.format, 'otkrytka');
    const otkHtml = memeBody(otk);
    assert.ok(otkHtml.includes('iw-meme-otkrytka') && otkHtml.includes('iw-motk-glitter') && otkHtml.includes('iw-motk-tw') && otkHtml.includes('Переслано много раз'));
    assert.ok(!/<script|<img\b/i.test(otkHtml) && otkHtml.includes('&lt;script&gt;') && otkHtml.includes('&lt;img'), 'otkrytka не должна пропускать сырой HTML/IMG');
    const bannedCats = new Set(['boofriend', 'persian']);
    for (const pose of Object.keys(POSE_TO_TPL)) {
        for (let seed = 0; seed <= 12; seed++) {
            assert.ok(!bannedCats.has(poseTemplateOf(pose, seed)), `boofriend/persian не должны выпадать из реакций (${pose}/${seed})`);
        }
    }

    // 2. pickMemeFormats: живой баланс n=10 (не одни картинки/палочки)
    const livePick = pickMemeFormats([], 10, (() => { let s = 17; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; })());
    assert.ok(livePick.length >= 10 && livePick.length <= 11, `ожидалось 10–11 форматов, получено ${livePick.length}`);
    assert.ok(!livePick.includes('boofriend'), 'boofriend не должен попадать в выборку');
    const richCount = livePick.filter(k => MEME_DEFS[k] && !MEME_DEFS[k].pic && !MEME_DEFS[k].tpl && !MEME_DEFS[k].draw).length;
    assert.ok(richCount >= 6, `ожидалось >= 6 богатых текстовых/UI форматов из 10, получено ${richCount}: ${livePick.join(', ')}`);

    // 3. buildMemePrompt: разделение текущей сцены и предыстории
    const mp = buildMemePrompt({ background: ['Олег: старый разговор'], currentScene: ['Ева: уронила кружку прямо на стол'], cast: ['Олег — ошарашен'] }, 'русском');
    assert.ok(mp.user.includes('Краткая предыстория') && mp.user.includes('ТЕКУЩАЯ СЦЕНА СЕЙЧАС'));
    assert.ok(mp.user.indexOf('Краткая предыстория') < mp.user.indexOf('ТЕКУЩАЯ СЦЕНА СЕЙЧАС'));

    // 4. buildDreamPrompt: опора на личность и вехи, без сиюминутного настроения и желаний
    const dp = buildDreamPrompt(
        { botName: 'Олег Баринов', userName: 'Ева', card: 'Старый музыкант и хранитель театра', milestones: 'Помирился с братом; защитил сцену', messages: [] },
        { name: 'Олег Баринов', mood: 'взбешён из-за чашки', wants: [{ text: 'Пойти заварить чай', status: 'active' }], traits: [{ name: 'Верный', about: 'Держит слово' }] },
        'русском',
    );
    assert.ok(dp.user.includes('Вехи прожитой истории') && dp.user.includes('Помирился с братом'));
    assert.ok(!dp.user.includes('взбешён из-за чашки') && !dp.user.includes('Пойти заварить чай'), 'временное настроение и сценическое желание не должны попадать в промпт мечты');

    // 5. mergeGoals: ротация старых неподтверждённых незакреплённых целей при полном лимите
    const rotated = mergeGoals(
        [
            { text: 'Старая 1', status: 'active', addedAt: 1 },
            { text: 'Старая 2', status: 'active', addedAt: 1 },
            { text: 'Закреплённая', status: 'active', pinned: true, addedAt: 1 },
            { text: 'Подтверждённая', status: 'active', addedAt: 1 },
        ],
        [
            { text: 'Подтверждённая', status: 'active' },
            { text: 'Свежая А', status: 'active' },
            { text: 'Свежая Б', status: 'active' },
        ],
        { done: 'done', dropped: 'dropped', cycle: 5, maxNew: 2, rotateUnconfirmed: true, rotateAfter: 0, freshReplaceMin: 2 },
    );
    const activeTexts = rotated.filter(w => w.status === 'active').map(w => w.text);
    assert.ok(activeTexts.includes('Закреплённая') && activeTexts.includes('Подтверждённая'));
    assert.ok(activeTexts.includes('Свежая А') || activeTexts.includes('Свежая Б'), `свежие цели должны вытеснять старые неподтверждённые: ${activeTexts.join(', ')}`);

    // 6. CSS-инварианты мобилки и Sims 4
    const css = fs.readFileSync(new URL('../ui.css', import.meta.url), 'utf8');
    assert.ok(/\.iw-panel\s+\.iw-head\s*>\s*\.iw-shopbar\s*\{\s*display:\s*none\s*!important;/.test(css), 'на мобилке .iw-shopbar в шапке должен быть всегда скрыт');
    assert.ok(css.includes('.iw-books-btn::marker') && css.includes('.iw-books:not(.iw-books-wide)'), 'кнопка лорбука должна сбрасывать ::marker и быть изолирована от .iw-books-wide');
    const dreamRule = css.slice(css.indexOf('.iw-panel.iw-theme-sims .iw-si-dream'), css.indexOf('.iw-panel.iw-theme-sims .iw-dream-bar'));
    assert.ok(dreamRule.includes('clip-path: none !important;') && dreamRule.includes('filter: none !important;'), 'иконка мечты Sims не должна использовать clip-path/drop-shadow');
    assert.ok(css.includes('overflow-anchor: none;'), 'сетка черт характера должна выключать scroll anchoring');
});

test('защита памятных вещей и лавки от дублей: sameKeepsake, постоянный реестр, промпты, renderShop, buyReward и sanitizeLoadedState', () => {
    // 1. Совпадающие формулировки (падежи, эпитеты, родство, беглая гласная)
    for (const [a, b] of [
        ['Мамина жестяная аптечка', 'Мамина аптечка'],
        ['Мамина жестяная аптечка', 'Жестяная аптечка мамы'],
        ['Мамина жестяная аптечка', 'Потёртая аптечка'],
        ['Томик «Иоланты»', 'Старый томик Иоланты'],
        ['Программка «Иоланты»', 'Театральная программка к опере «Иоланта»'],
        ['Шарф Виктора', 'Тёплый шерстяной шарф Виктора'],
        ['Шёлковый платок', 'Платка'],
    ]) {
        assert.equal(sameKeepsake(a, b), true, `ожидалось совпадение: «${a}» ↔ «${b}»`);
    }
    // 2. Не должны ложно склеиваться разные предметы
    for (const [a, b] of [
        ['Томик «Иоланты»', 'Программка «Иоланты»'],
        ['Письмо от сестры', 'Письмо от Виктора'],
        ['Старое письмо', 'Письмо от Виктора'],
        ['Золотое кольцо', 'Серебряное кольцо'],
        ['Ключ от подвала', 'Ключ от архива'],
    ]) {
        assert.equal(sameKeepsake(a, b), false, `не должны склеиваться: «${a}» vs «${b}»`);
    }

    // 3. Постоянный реестр + cleanKeepsakes + переживание удаления с витрины
    const st = {
        purse: 100,
        order: ['Олег', 'Ева'],
        characters: {
            Олег: {
                name: 'Олег',
                g: 'm',
                collection: [],
                shop: [
                    { id: 's1', title: 'Мамина аптечка', kind: 'collect', cost: 20, icon: 'gift', desc: 'Жестяная коробка.' },
                    { id: 's2', title: 'Театральная программка Иоланты', kind: 'gift', cost: 30, icon: 'scroll', desc: 'Подарит после спектакля.' },
                    { id: 's3', title: 'Серебряное кольцо', kind: 'collect', cost: 40, icon: 'ring', desc: 'Тонкое кольцо.' },
                ],
                buffs: [],
            },
            Ева: { name: 'Ева', g: 'f', persona: true, collection: [], buffs: [] },
        },
    };
    recordObtainedKeepsake(st, 'Мамина жестяная аптечка', { mes: 3, story: true });
    recordObtainedKeepsake(st, 'Программка «Иоланты»', { mes: 4, story: true });
    assert.deepEqual(
        cleanKeepsakes([{ title: 'Мамина аптечка', owner: 'Ева', desc: 'Оставила себе после дороги.' }], obtainedKeepsakeTitles(st)),
        [],
        'cleanKeepsakes обязан отсекать нечёткий дубль из полученного реестра',
    );
    // Даже при пустой collection (после ручного удаления) вещь остаётся заблокированной
    assert.equal(hasObtainedKeepsake(st, 'Мамина аптечка'), true);

    // 4. renderShop скрывает и collect, и gift во вкладке любого персонажа
    const stShop = JSON.parse(JSON.stringify(st));
    stShop.characters.Олег.shop.push(
        { id: 'd1', title: 'Мамина аптечка', kind: 'collect', cost: 20, icon: 'gift', desc: 'Повтор.' },
        { id: 'd2', title: 'Театральная программка Иоланты', kind: 'gift', cost: 30, icon: 'scroll', desc: 'Повтор.' },
    );
    const shopHtml = renderShop(stShop.characters.Олег, 'sims', 'Олег', { purse: 100, allOwned: obtainedKeepsakeTitles(stShop) });
    assert.ok(!shopHtml.includes('Мамина аптечка') && !shopHtml.includes('Театральная программка Иоланты'), 'renderShop обязан скрывать уже полученные collect и gift');
    assert.ok(shopHtml.includes('Серебряное кольцо'), 'renderShop должен оставлять неполученные вещи');

    // 5. buyReward блокирует покупку дубля и не списывает монеты
    const err = buyReward(stShop.characters.Олег, { id: 'd1', title: 'Мамина аптечка', kind: 'collect', cost: 20, icon: 'gift', desc: 'Повтор.' }, stShop, true);
    assert.ok(err && err.includes('уже получена'), `ожидался отказ buyReward, получено: ${err}`);
    assert.equal(stShop.purse, 100, 'при отказе монеты не должны списываться');

    // 6. Промпты включают список уже полученных вещей с явным запретом
    const sys = buildSystemPrompt(DEFAULT_SETTINGS, { botName: 'Олег', userName: 'Ева', messages: ['Олег: держи'], keptTitles: ['Мамина жестяная аптечка'] });
    assert.ok(sys.includes('ВПЕРВЫЕ') && sys.includes('Мамина жестяная аптечка') && sys.includes('СТРОГО ЗАПРЕЩЕНО повторять'));
    const rp = buildRewardsPrompt({ botName: 'Олег', userName: 'Ева', obtainedTitles: ['Мамина жестяная аптечка'] }, st.characters.Олег, 'русском');
    assert.ok(rp.system.includes('СТРОГО ЗАПРЕЩЕНО предлагать в collect и gift') && rp.system.includes('Мамина жестяная аптечка'));
    const rpPersona = buildRewardsPrompt({ botName: 'Ева', userName: 'Ева', obtainedTitles: ['Программка «Иоланты»'] }, st.characters.Ева, 'русском');
    assert.ok(rpPersona.system.includes('СТРОГО ЗАПРЕЩЕНО предлагать уже полученные предметы') && rpPersona.system.includes('Программка «Иоланты»'));

    // 7. carryOwnEdits отфильтровывает obtainedItems текущего переразбираемого сообщения, но сохраняет прошлые
    const carried = carryOwnEdits({ order: ['Олег'], characters: { Олег: { name: 'Олег' } } }, { obtainedItems: [{ title: 'Старая вещь', mes: 1, story: true }, { title: 'Свайпнутая вещь', mes: 5, story: true }], characters: {} }, 5);
    assert.deepEqual(carried.obtainedItems.map(x => x.title), ['Старая вещь']);

    // 8. sanitizeLoadedState схлопывает старые дубли на витрине и переносит SVG-арт
    const dirty = {
        order: ['Ева'],
        characters: {
            Ева: {
                name: 'Ева',
                persona: true,
                collection: [
                    { title: 'Мамина жестяная аптечка', desc: 'Из дома.' },
                    { title: 'Мамина аптечка', desc: 'Дубль с рисунком.', art: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>' },
                    { title: 'Жестяная аптечка мамы', desc: 'Третий дубль.' },
                    { title: 'Томик «Иоланты»', desc: 'С пометками.' },
                    { title: 'Старый томик Иоланты', desc: 'Дубль.' },
                ],
                shop: [{ id: 'x1', title: 'Мамина аптечка', kind: 'collect', cost: 25 }],
            },
        },
    };
    sanitizeLoadedState(dirty);
    assert.equal(dirty.characters.Ева.collection.length, 2, `ожидалось 2 уникальных предмета, получено ${dirty.characters.Ева.collection.length}`);
    assert.ok(dirty.characters.Ева.collection[0].art && dirty.characters.Ева.collection[0].art.includes('<svg'), 'при схлопывании дубля SVG-арт обязан сохраниться');
    assert.equal(dirty.characters.Ева.shop.length, 0, 'sanitizeLoadedState обязан вычищать уже полученные вещи из лавки');
});

console.log(`fixes-and-log: ${n} проверок прошло`);
