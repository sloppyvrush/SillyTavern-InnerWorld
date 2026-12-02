import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRosterPrompt, mergeRoster, buildSystemPrompt, buildUserPrompt, samePerson, namesMatch, cardMatchesChar, isMain, parseRoster, applyAnalysis, emptyState, responseBudget, cleanMeme, cleanCharacter, parseAnalysis, carryOwnEdits, mergeSettings, DEFAULT_SETTINGS, TOKENS_MAX, ageFromText, buildPersonaNotePrompt, parsePersonaNote, applyPersonaChoice, PTYPES, TEMPERS } from '../src/core.js';
import { logInfo, logWarn, logError, getLogs, getLogStats, clearLogs, formatLogText, redactString, sanitizeData } from '../src/logger.js';
import { renderSettingsForm, settingsSchema, applySettingChange } from '../src/settings-ui.js';
import { memeBody, renderPanel, renderCharacter, renderNpcList } from '../src/render.js';

let n = 0;
function test(name, fn) {
    fn();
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
    const checkFiles = ['manifest.json', 'index.js', 'style.css', 'ui.css', 'src/core.js', 'src/render.js', 'src/settings-ui.js', 'src/logger.js', 'src/themes.js', 'src/sound.js'];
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

test('memeBody: в мемах с картинкой рисуется HTML/CSS/SVG-сцена вместо голых эмодзи', () => {
    const html = memeBody({ format: 'when', top: 'Поставь лайк, если в 2007-м кипятил чайник', emoji: '🖤🔥🍵', at: 1 });
    assert.ok(html.includes('iw-meme-scene'));
    assert.ok(html.includes('iw-meme-doodle'));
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

console.log(`fixes-and-log: ${n} проверок прошло`);
