import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRosterPrompt, mergeRoster, buildSystemPrompt, buildUserPrompt, samePerson, namesMatch, cardMatchesChar, isMain, parseRoster, rosterFind, applyAnalysis, emptyState, responseBudget, cleanMeme, cleanCharacter, parseAnalysis, carryOwnEdits, mergeSettings, DEFAULT_SETTINGS, TOKENS_MAX, ageFromText, buildPersonaNotePrompt, parsePersonaNote, applyPersonaChoice, PTYPES, TEMPERS, mergeRel, sanitizeLoadedState, safeFace, signed } from '../src/core.js';
import { logInfo, logWarn, logError, getLogs, getLogStats, clearLogs, formatLogText, redactString, sanitizeData } from '../src/logger.js';
import { renderSettingsForm, settingsSchema, applySettingChange } from '../src/settings-ui.js';
import { memeBody, memePost, rumorBody, renderPanel, renderCharacter, renderNpcList, renderClock, renderInfobarHtml, buffNotes, renderShop } from '../src/render.js';
import { normCalendar, fmtDate, fmtTime, parseCalendarAnswer, sceneTimeFix, parseClockCommand, monthGrid, partOfDay, MONTHS_RU } from '../src/clock.js';
import { baseUrl } from '../src/api.js';
import { THEME_IDS, themeFontUrls } from '../src/themes.js';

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
    assert.ok(css.includes('.iw-ib-wrap.iw-theme-pixel .iw-ib-note .iw-ib-rel'));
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

console.log(`fixes-and-log: ${n} проверок прошло`);
