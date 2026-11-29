import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRosterPrompt, mergeRoster, buildSystemPrompt, samePerson, namesMatch, parseRoster, applyAnalysis, emptyState, responseBudget, DEFAULT_SETTINGS } from '../src/core.js';
import { logInfo, logWarn, logError, getLogs, getLogStats, clearLogs, formatLogText, redactString, sanitizeData } from '../src/logger.js';
import { settingsSchema, renderSettingsForm } from '../src/settings-ui.js';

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

console.log(`fixes-and-log: ${n} проверок прошло`);
