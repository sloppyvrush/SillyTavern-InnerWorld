// Разметка дневника и всплывашек. Только строки — без обращений к таверне.
import { buyBlock, dedupeSteps, settleMood, cleanKnown, purseOf, isHearsay, isDead, npcWeight, loveFor, loveToAttitude, moodletLeftLabel, WEIGHT_NAMES, WEIGHT_TURNS, eventTitle, eventText, signed, shownAliases, SHOWN_MOODLETS, FACE_NAMES, guessFace, moodFaces, plural, genderOf, gw, declineName, prepO, prepS, PTYPES, PTYPE_GROUPS, ptypeGroup, TEMPERS, ZODIAC, zodiacOn, bornText, CHEM_NAMES, ATTRACT_CATALOG, CHEM_SCORE, CHEM_NOW_NAMES, chemLevelOf, CONTEXT_OPTIONS, CATCHUP_OPTIONS, catchUpTokens, BUDGET_CAP_OPTIONS, RESPONSE_LENGTH_OPTIONS, MODULES, MODULE_NAMES, LIFE_FIELDS, COUNT_WORDS, relStatus, friendLevel, romanceLevel, seedRel, ORIENTS, orientName, MEME_PIC, rumorPlain as rumorPlainIb, EXTRA_MODULES, cleanArt, cleanKeepsakeDesc, safeFace, shouldSkipLife, isKinPlatonically, samePerson, sameName, namesMatch, rosterFind } from './core.js';
import { ageNow, annivText } from './clock.js';
import { themeLabels, themeFamily, themeParts, EVENT_ICONS, BLOCK_ICONS, toastKicker, errorKicker, icon, pictIcon, smileHtml, faceIcon, currencyIcon, currencyWord, bimboNicks, setIconTheme, iconStyle, simsPlumbobSvg, icqThinkSvg } from './themes.js';
import { npcBadge } from './npc-icons.js';
import { tokenPick } from './settings-ui.js';
import { REL_THEMED } from './rel-themes.js';
import { collectionOf, sameKeepsake, obtainedKeepsakeTitles, TIER_NAMES_RU, TIER_TITLES_RU, TIER_ACH_PTS, KEEPSAKE_HOW, ACH_FACES, ACH_ICON_MEANING, ACH_KINDS } from './showcase.js';
import { SOUND_TEST_ITEMS } from './sound.js';
import { MEME_TPL_SIZE, pickReactionTemplate, poseTemplateOf } from './meme-templates.js';

const MEME_IMG_BASE = (() => {
    try { return new URL('../img/memes/', import.meta.url).href; }
    catch { return 'img/memes/'; }
})();
function tplArt(id, cls = '') {
    const safeId = Object.hasOwn(MEME_TPL_SIZE, id) ? id : 'harold';
    const [w, h] = MEME_TPL_SIZE[safeId] || [4, 3];
    return `<span class="iw-mtpl-art${cls ? ' ' + cls : ''}" data-mtpl="${safeId}" style="--mtpl:url('${MEME_IMG_BASE}${safeId}.webp?v=3');--mtpl-ar:${w} / ${h}" aria-hidden="true"></span>`;
}
function tplCapPair(items, cls = '') {
    return `<div class="iw-mtpl-caps${cls ? ' ' + cls : ''}">${items.map(it => `<div class="iw-mtpl-cap">${it.lbl ? `<small>${esc(it.lbl)}</small>` : ''}<span>${ce(it.text || '')}</span></div>`).join('')}</div>`;
}
// Контекст аватарок для мемов (выставляется в renderPanel и может быть задан в тестах)
let MEME_CTX = null;
export function setMemeContext(ctxObj) {
    MEME_CTX = ctxObj || null;
}
const MEME_AVA_STOP = /^(я|мы|ты|вы|он|она|оно|они|кто|кто-то|никто|все|автор|босс|шеф|начальник|друг|подруга|герой|героиня|персонаж|игрок|кот|пёс|пес|собака|мама|папа|бабушка|учитель|врач|робин|бэтмен|пэм|грю|тимми|здравый смысл|совесть|проблемы|судьба|карма|жизнь|работа|сон|драма|пафос|хаос|любовь|план|реальность|ожидание|вчера|сегодня|тогда|сейчас|лево|право|слева|справа|любимчик|тонет|на дне|сторона \d|фото \d|кричит|неизв\p{L}*|аноним|покупатель|продавец)$/iu;
export function resolveMemeAvatar(rawWho) {
    if (!MEME_CTX || !rawWho) return '';
    let q = String(rawWho).replace(/^@/, '').replace(/[«»"'()[\]]/g, '').trim();
    q = q.split(/\s*[:—–]\s*/)[0].trim();
    if ([...q].length < 2 || MEME_AVA_STOP.test(q)) return '';
    const { state, persona, avatarFor, roster } = MEME_CTX;
    if (persona && persona.name && persona.avatar) {
        const pFirst = String(persona.name).trim().split(/\s+/)[0] || '';
        const pHit = samePerson(q, persona.name) || (pFirst.length >= 3 && sameName(q, pFirst));
        if (pHit) {
            const pUrl = safeBgUrl(persona.avatar);
            if (pUrl) return pUrl;
        }
    }
    if (!avatarFor) return '';
    const chars = Object.values((state && state.characters) || {}).filter(Boolean);
    let target = '';
    const exact = chars.find(c => sameName(c.name, q) || namesMatch(c.name, q));
    if (exact) target = exact.name;
    else if (roster && roster.npc) {
        const rHit = rosterFind(roster, q);
        if (rHit && rHit.name) target = rHit.name;
    }
    if (!target) {
        const firstHits = chars.filter(c => {
            const f = String(c.name || '').trim().split(/\s+/)[0] || '';
            return f.length >= 3 && sameName(f, q);
        });
        if (firstHits.length === 1) target = firstHits[0].name;
    }
    if (!target && roster && Array.isArray(roster.npc)) {
        const rHits = roster.npc.filter(e => {
            const f = String((e && e.name) || '').trim().split(/\s+/)[0] || '';
            return f.length >= 3 && sameName(f, q);
        });
        if (rHits.length === 1) target = rHits[0].name;
    }
    return target ? safeBgUrl(avatarFor(target) || '') : '';
}
function memeAvaHtml(who, cls = '', { x = null, y = null, size = null, rot = 0 } = {}) {
    const url = resolveMemeAvatar(who);
    if (!url) return '';
    const pos = x !== null && y !== null && size !== null
        ? `left:${x}%;top:${y}%;width:${size}%;aspect-ratio:1/1;transform:translate(-50%,-50%) rotate(${rot}deg);`
        : '';
    return `<span class="iw-mava${cls ? ' ' + cls : ''}" data-mava="${esc(url)}" style="${pos}--mava:url('${esc(url)}')" aria-hidden="true"></span>`;
}
function avaChip(who) {
    return memeAvaHtml(who, 'iw-mava-chip');
}
// Автоподбор размера шрифта под площадь облачка/таблички/плаката (в cqi с учётом пропорций картинки + px-фолбэк для экспорта)
function slotFontSizes(text, w, hCqi, maxCqi = 4.4, minCqi = 2.1) {
    const s = String(text ?? '').trim();
    const len = Math.max(1, [...s].length);
    const longest = Math.max(1, ...s.split(/\s+/).map(p => [...p].length));
    const area = Math.max(28, w * hCqi);
    let cqi = Math.sqrt(area / (len * 1.05)) * 1.0;
    const wordCap = (w / Math.max(2.6, longest * 0.57)) * 0.96;
    cqi = Math.min(cqi, wordCap, maxCqi);
    cqi = Math.max(minCqi, cqi);
    const f = Number(cqi.toFixed(2));
    const px = Number((f * 3.4).toFixed(1));
    return { cqi: f, px };
}
// Универсальная сцена-картинка с текстом прямо в облачках, на наклонных плакатах и на героях
function tplStage(tplId, slots = [], { cls = '', head = '', foot = '', heads = [] } = {}) {
    const safeId = Object.hasOwn(MEME_TPL_SIZE, tplId) ? tplId : 'harold';
    const [tw, th] = MEME_TPL_SIZE[safeId] || [4, 3];
    const ar = th / Math.max(1, tw);
    const items = slots.map(sl => {
        const txt = String(sl.text ?? '').trim();
        const chip = sl.showAva && sl.who ? avaChip(sl.who) : '';
        if (!txt && !chip) return '';
        const kind = sl.kind || 'ink';
        const { cqi, px } = slotFontSizes(txt || (sl.who || ''), sl.w, sl.h * ar, sl.maxCqi ?? (kind === 'bubble' ? 3.7 : kind === 'hwy' ? 3.7 : 4.4), sl.minCqi ?? 2.0);
        const rot = Number(sl.rot) || 0;
        const align = sl.align || 'center';
        const st = `left:${sl.x}%;top:${sl.y}%;width:${sl.w}%;height:${sl.h}%;--rot:${rot}deg;--fs-cqi:${cqi}cqi;--fs-px:${px}px;text-align:${align};`;
        return `<div class="iw-mslot iw-mslot-${kind}" style="${st}"><span class="iw-mslot-in">${chip}${txt ? ce(txt) : ''}</span></div>`;
    }).join('');
    const stickers = heads.map(hd => memeAvaHtml(hd.who, 'iw-mava-head', hd)).join('');
    return `<div class="iw-mtpl-card iw-mtpl-staged${cls ? ' ' + cls : ''}">${head ? `<div class="iw-mtpl-head">${head}</div>` : ''}<div class="iw-mtpl-stagebox" style="--mtpl-ar:${tw} / ${th}">${tplArt(safeId, 'iw-mtpl-full')}<div class="iw-mtpl-ov">${items}${stickers}</div></div>${foot ? `<div class="iw-mtpl-foot">${foot}</div>` : ''}</div>`;
}

// Всё, что стоит отдельной строкой или плашкой, — с заглавной буквы (модель пишет со строчной).
function cap(v) {
    const t = String(v ?? '');
    return t.replace(/^([^\p{L}\p{N}]*)(\p{L})/u, (m, a, b) => a + b.toUpperCase());
}
const ce = v => esc(cap(v));
const safeTone = t => (t === 'good' || t === 'bad' || t === 'mid' ? t : 'mid');
const safeWeight = w => (w === 'light' || w === 'medium' || w === 'deep' ? w : 'medium');
const safeNum = (v, def = 0) => {
    if (v === '' || v === null || v === undefined || typeof v === 'boolean') return def;
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
};
const safeCls = (v, def = '') => String(v ?? '').replace(/[^a-z0-9_-]/gi, '') || def;
function safeBgUrl(url) {
    const raw = String(url ?? '').trim();
    if (!raw || raw.startsWith('//')) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
        if (!/^https?:\/\//i.test(raw) && !/^data:image\/(?:png|jpe?g|gif|webp|avif)[;,]/i.test(raw)) return '';
    }
    return raw.replace(/[\r\n]/g, '').replace(/[\\'"()]/g, ch => '%' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
}
// Длинное слово в заголовке карточки (ориентация, знак) — чуть мельче, чтобы не залезало под кнопку
const pnLong = t => { const w = Math.max(...String(t || '').split(/\s+/).map(x => x.length)); return w >= 17 ? ' iw-pn-xlong' : (w >= 13 ? ' iw-pn-long' : ''); };

// Данные для подбора значка НПС: роль из лорбука или от модели, черты, имя, пол.
function badgeInfo(c, entry) {
    return { who: (entry && entry.who) || c.who || '', traits: (entry && entry.traits) || [], name: c.name, g: genderOf(c.g && c.g !== 'n' ? c.g : (entry && entry.g), c.name, (entry && entry.who) || c.who || '') };
}

// Невидимый фильтр «дрожащей линии» для рисованных тем.
const ROUGH_FILTER = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="iw-ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter><filter id="iw-rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter><filter id="iw-brush"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="8" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.2"/></filter><filter id="iw-stamp"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.6" result="holes"/><feComposite in="SourceGraphic" in2="holes" operator="in"/></filter></svg>';

export function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

const ICON_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13c2 1.4 3.4 3 4.6 5 3-5.6 6.6-9.6 11.4-12.5"/></svg>';
const SCRIBBLE = '<svg class="iw-scribble" width="220" height="12" viewBox="0 0 260 12" fill="none" aria-hidden="true"><path d="M2 8c20-6 40 4 60-1s40-5 60 0 40 4 60-1 40-4 76 0" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

function delBtn(kind, i) {
    return `<button type="button" class="iw-del" data-iw-del="${kind}:${i}" title="Убрать из дневника" aria-label="Убрать из дневника">${icon('x')}</button>`;
}

// Система спойлеров: стикер «Спойлер» поверх потенциально спойлерных мест; пользователь сам отдирает его кликом.
let SPOILERS = { on: false, open: {} };
const spoilerId = (kind, key) => `${kind}:${String(key || '').trim().toLowerCase()}`;
const isSpoilerHidden = id => !!(SPOILERS.on && !(SPOILERS.open && SPOILERS.open[id]));
function spoilerWrap(id, innerHtml, { compact = false, inline = false, cls = '' } = {}) {
    if (!SPOILERS.on) return innerHtml;
    const tag = inline || compact ? 'span' : 'div';
    const btnTag = compact ? 'span' : 'button';
    const btnAttrs = compact ? 'role="button" tabindex="0"' : 'type="button"';
    if (SPOILERS.open && SPOILERS.open[id]) {
        return `<${tag} class="iw-spoiler iw-spoiler-open${compact ? ' iw-spoiler-compact' : ''}${cls ? ' ' + cls : ''}">${innerHtml}<${btnTag} ${btnAttrs} class="iw-spoiler-repeel" data-iw-repeel="${esc(id)}" title="Снова закрыть стикером «Спойлер»" aria-label="Снова закрыть спойлер">${icon('eye_off')}</${btnTag}></${tag}>`;
    }
    return `<${tag} class="iw-spoiler iw-spoiler-closed${compact ? ' iw-spoiler-compact' : ''}${cls ? ' ' + cls : ''}" data-iw-spoiler="${esc(id)}"><${tag} class="iw-spoiler-blur" aria-hidden="true">${innerHtml}</${tag}><${btnTag} ${btnAttrs} class="iw-spoiler-sticker" data-iw-peel="${esc(id)}" title="Нажми, чтобы отодрать стикер «Спойлер»">${icon('eye_off')}<b class="iw-spoiler-title">Спойлер</b>${compact ? '' : '<small class="iw-spoiler-hint">отодрать</small>'}</${btnTag}></${tag}>`;
}

// Имя не рвётся посреди слова: чем длиннее самое длинное слово, тем мельче шрифт.
// Короткое имя для превью: «Виктор Громов» → «Виктор Г.», «Анна Сергеевна Белова» → «Анна Б.».
// Обращения («Мастер Кубин», «леди Ровена») и одно слово не трогаем; полное имя — в досье и подсказке.
const NAME_TITLES = /^(мастер|госпожа|господин|госпожой|леди|лорд|сэр|мисс|миссис|мистер|мадам|месье|доктор|док|профессор|капитан|майор|генерал|сержант|лейтенант|полковник|тётя|тетя|дядя|баба|бабушка|дед|дедушка|отец|мать|сестра|брат|святой|святая|король|королева|принц|принцесса|князь|княгиня|граф|графиня|барон|баронесса|lady|lord|sir|miss|mrs|mr|dr|master|captain)$/i;
export function shortName(name) {
    const words = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (words.length < 2 || NAME_TITLES.test(words[0])) return words.join(' ');
    const rest = words.slice(1).filter(w => /^\p{Lu}/u.test(w));
    if (!rest.length) return words.join(' ');
    const last = rest[rest.length - 1];
    return `${words[0]} ${[...last][0]}.`;
}

// Статус для превью: первая часть «кто это» — «мама Вити», «экономка Роберта».
export function shortStatus(who) {
    let t = String(who || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    t = t.split(/\s*[,;.(]\s*|\s+[—–-]\s+/)[0].trim();
    if ([...t].length > 34) t = [...t].slice(0, 33).join('').replace(/\s+\S*$/, '') + '…';
    return t;
}

function nameFit(name) {
    const longest = Math.max(0, ...String(name || '').split(/[\s-]+/).map(w => w.length));
    if (longest >= 13) return ' iw-name-xxl';
    if (longest >= 10) return ' iw-name-xl';
    if (longest >= 8) return ' iw-name-l';
    return '';
}

// Сворачивание блоков: какие свёрнуты. У свёрнутого блока виден только заголовок.
let FOLD = { collapsed: {} };

function blockHead(kind, label, extra = '') {
    const folded = !!FOLD.collapsed[kind];
    const grip = FOLD.drag ? `<span class="iw-drag" data-iw-drag="${kind}" title="Перетащить блок" aria-label="Перетащить блок">${icon('grip')}</span>` : '';
    const btn = kind === 'rewards' ? '' : `<button type="button" class="iw-fold" data-iw-fold="${kind}" title="${folded ? 'Развернуть' : 'Свернуть'}" aria-label="${folded ? 'Развернуть' : 'Свернуть'}" aria-expanded="${!folded}">${icon(folded ? 'plus' : 'minus')}</button>`;
    // приписка в скобках («Стена (Дуров, верни стену)») — мелко, справа от заголовка
    const m = /^(.+?)\s*\(([^()]+)\)$/.exec(String(label));
    const aside = m ? `<span class="iw-label-aside">${m[2]}</span>` : '';
    return `<div class="iw-block-head">${grip}<span class="iw-block-icon">${icon(BLOCK_ICONS[kind])}</span><span class="iw-label">${m ? m[1] : label}</span>${aside}${folded ? '' : extra}${btn}</div>`;
}

function groupHead(label, hint = '') {
    return `<div class="iw-group-head"><span>${esc(label)}</span>${hint ? `<span class="iw-group-hint">${esc(hint)}</span>` : ''}</div>`;
}

// Кошелёк в шапке: крупный значок валюты и очки текущего персонажа;
// по нажатию — что это за валюта в этой теме, за что даётся и на что тратится.
function renderWallet(wallet, theme = '') {
    const coin = icon(currencyIcon(theme));
    if (!wallet || !wallet.list.length) return '';
    const L = themeLabels(theme, 'm');
    const cur = { points: wallet.purse ?? ((wallet.list.find(x => x.key === wallet.current) || wallet.list[0]).points) };
    const name = L.currency || 'монетки';
    const Name = name.charAt(0).toUpperCase() + name.slice(1);
    return `<details class="iw-wallet"><summary title="${esc(Name)}: что это">${coin}<b>${shortPoints(cur.points)}</b></summary>
      <div class="iw-wallet-info">
        <div class="iw-wallet-title"><span class="iw-cheat-coin" data-iw-cheat="1">${coin}</span><span>${esc(Name)}</span></div>
        <p>Общий кошелёк этого чата. Монеты падают, когда что-то сбывается у любого — у персонажа, НПС или твоего героя: исполненное желание <b>+10</b>, преодолённый страх <b>+5</b>, шаг к мечте <b>+25</b>, мечта целиком <b>+100</b>, достижение <b>+25 / +50 / +100</b>.</p>
        <p>Тратится на награды для персонажа: открой «${esc(L.shop || 'Магазин наград')}» рядом, там настроение, события и вещи в коллекцию.</p>
        <p class="iw-wallet-now"><span>Сейчас:</span><b>${coin}<span>${Number(cur.points || 0).toLocaleString('ru-RU')}</span></b></p>
      </div></details>`;
}

// acts — кнопки разбора: на телефоне они живут в шапке (прилипают сверху вместе с ней), на компьютере — под вкладками.
let CASE_BTN = null; // { on, fresh } — значок витрины в шапке
export function renderHeader(settings, theme, busy, inSettings = false, wallet = null, shop = null, acts = '') {
    const L = themeLabels(theme, 'm');
    const sound = settings.sound !== false;
    // на телефоне кошелёк прячется, а монеты видны цифрой-кружком на значке лавки
    const purse = shop && wallet ? { points: wallet.purse ?? 0 } : null;
    const badge = purse ? `<b class="iw-shop-badge" aria-label="${esc(`${Number(purse.points || 0)} ${currencyWord(theme, purse.points)}`)}">${shortPoints(purse.points)}</b>` : '';
    return `
<div class="iw-head">
  <div class="iw-titlebox"><div class="iw-title${[...String(L.title || '')].length > 9 ? ' iw-title-long' : ''}">${esc(L.title)}</div>${SCRIBBLE}</div>
  ${shop || (wallet && wallet.list && wallet.list.length) ? `<div class="iw-shopbar">
    ${shop ? `<button type="button" class="iw-shop-sticker${shop.on ? ' on' : ''}" data-iw-view="shop:${esc(shop.key)}" aria-pressed="${shop.on}" title="${esc(L.shop || 'Магазин наград')}">${icon('shop')}<span>${esc(L.shop || 'Магазин наград')}</span></button>` : ''}
    ${renderWallet(wallet, theme)}
  </div>` : ''}
  <div class="iw-tools">
    ${shop ? `<button type="button" class="iw-tool iw-shop-tool${shop.on ? ' on' : ''}" data-iw-view="shop:${esc(shop.key)}" aria-pressed="${shop.on}" title="${esc(L.shop || 'Магазин наград')}" aria-label="${esc(L.shop || 'Магазин наград')}">${icon('shop')}${badge}</button>` : ''}
    ${CASE_BTN ? `<button type="button" class="iw-tool iw-case-tool${CASE_BTN.on ? ' on' : ''}" data-iw-view="${CASE_BTN.on ? 'back' : 'showcase'}" aria-pressed="${CASE_BTN.on}" title="Витрина: памятные вещи и достижения" aria-label="Витрина">${icon('trophy')}${CASE_BTN.fresh ? `<b class="iw-case-new" aria-label="новых достижений: ${CASE_BTN.fresh}">${CASE_BTN.fresh}</b>` : ''}</button>` : ''}
    <details class="iw-vol${sound ? '' : ' off'}">
      <summary class="iw-tool" title="Звук и громкость" aria-label="Звук и громкость">${icon(sound ? 'sound' : 'mute')}</summary>
      <div class="iw-vol-menu">
        <button type="button" class="iw-vol-toggle iw-sound${sound ? '' : ' off'}" aria-pressed="${sound}">${icon(sound ? 'sound' : 'mute')}<span>${sound ? 'Звук включён' : 'Звук выключен'}</span></button>
        <div class="iw-vol-row"><span>Громкость</span><output class="iw-range-val">${Number(settings.volume ?? 50)}%</output></div>
        <input type="range" class="iw-range iw-vol-range" data-iw-volume min="0" max="100" step="1" value="${Number(settings.volume ?? 50)}" aria-label="Громкость звуков"${sound ? '' : ' disabled'}>
        <button type="button" class="iw-vol-toggle iw-popups${settings.popups === false ? ' off' : ''}" aria-pressed="${settings.popups !== false}">${icon(settings.popups === false ? 'bell_off' : 'bell')}<span>${settings.popups === false ? 'Всплывашки выключены' : 'Всплывашки включены'}</span></button>
        <details class="iw-snd-test">
          <summary class="iw-vol-toggle iw-snd-test-sum">${icon('note')}<span>Тест звуков</span><span class="iw-snd-chev" aria-hidden="true">${icon('chevron')}</span></summary>
          <div class="iw-snd-test-grid" role="group" aria-label="Прослушать звуки уведомлений">
            ${SOUND_TEST_ITEMS.map(([id, label]) => `<button type="button" class="iw-vol-snd" data-iw-snd-test="${esc(id)}" title="Прослушать: ${esc(label)}"><span class="iw-vol-snd-play" aria-hidden="true">▶</span><span>${esc(label)}</span></button>`).join('')}
          </div>
        </details>
      </div>
    </details>
    <button type="button" class="iw-tool iw-anim${settings.animations === false ? ' off' : ''}" title="${settings.animations === false ? 'Анимации выключены: нажми, чтобы включить' : 'Выключить анимации'}" aria-label="Анимации" aria-pressed="${settings.animations !== false}">${icon(settings.animations === false ? 'sparkle_off' : 'sparkle')}</button>
    <button type="button" class="iw-tool iw-gear${inSettings ? ' on' : ''}" title="${inSettings ? 'Вернуться к дневнику' : 'Настройки'}" aria-label="Настройки" aria-pressed="${inSettings}">${icon('gear')}</button>
    <button type="button" class="iw-tool iw-close" title="Закрыть" aria-label="Закрыть">${icon('x')}</button>
  </div>${acts ? `<div class="iw-head-acts">${acts}</div>` : ''}
</div>`;
}

// Лицо-смайлик на вкладке: цвет и выражение по настроению.
// Смайлик эмоции рядом с именем в открытом НПС.
function titleFace(c) {
    const [raw] = moodFaces(c);
    if (!raw) return '';
    const face = safeFace(raw);
    return ` <span class="iw-title-face iw-face-${face}" title="${esc(FACE_NAMES[face] || '')}">${faceIcon(face, '', true)}</span>`;
}

// Фон карточки в цвет главного настроения: мягкий градиент под фотографией и именем.
function tabTint(c) {
    const [a0, b0] = moodFaces(c);
    const a = a0 ? safeFace(a0) : '';
    const b = b0 ? safeFace(b0) : '';
    if (!a || a === 'neutral') return '';
    return `<span class="iw-tab-tint iw-face-${a}" aria-hidden="true">${b && b !== 'neutral' ? `<span class="iw-tab-tint2 iw-face-${b}"></span>` : ''}</span>`;
}

function faceBadge(c, npc = false) {
    const [raw] = moodFaces(c);
    if (!raw) return '';
    const face = safeFace(raw);
    return `<span class="iw-face iw-face-${face}" title="${esc(FACE_NAMES[face] || '')}">${faceIcon(face, '', npc)}</span>`;
}

// Кнопки разбора: над ними надпись «Проанализировать» с рисованной стрелкой к кнопкам;
// пока идёт разбор, надпись сменяется загрузкой в стиле темы (точки, сердечки, полоска).
// Меню у кнопки «Лорбук»: галочками отмечается, что разбирать в этом чате —
// его берут и «Лорбук», и «Всё сразу». Карточка, описание персоны и привязанные лорбуки
// (персонажа, чата, персоны) отмечены сами, но их тоже можно снять.
let MULTI_NOW = false;
let WISH_BUSY = ''; // кому сейчас придумываются новые желания и страхи
let HIST_OPEN = {}; // раскрыты ли «прошлые сны» и «прошлые слухи»
let TRAIT_OPEN = {}; // раскрыты ли описания черт характера
let MORE_OPEN = {}; // раскрыт ли список «Ещё N эмоций»
let CAL_NOW = null; // календарь истории — чтобы дата рождения писалась его месяцами

const LINK_TAG = { char: 'персонажа', chat: 'чата', persona: 'персоны' };
function booksMenu(books = [], picked = [], linked = [], busy = false, off = [], hasPersona = false, wide = false) {
    const on = new Set(picked);
    const offSet = new Set(off);
    const links = linked.map(x => (typeof x === 'string' ? { name: x, from: 'char' } : x));
    const own = new Set(links.map(x => x.name));
    const box = `<span class="iw-book-box" aria-hidden="true">${icon('tick')}</span>`;
    const opt = (key, label, tag, isOn) => `<button type="button" class="iw-book-opt linked${isOn ? ' on' : ''}" data-iw-skip-book="${esc(key)}" aria-pressed="${isOn}">${box}<span>${esc(label)}</span>${tag ? `<em>${esc(tag)}</em>` : ''}</button>`;
    const fixedRows = opt('__card', 'Карточка персонажа', 'описание', !offSet.has('__card'))
        + (hasPersona ? opt('__persona', 'Описание персоны', 'твоё', !offSet.has('__persona')) : '');
    const ownRows = links.map(x => opt(x.name, x.name, LINK_TAG[x.from] || 'свой', !offSet.has(x.name))).join('');
    const rows = books.filter(n => !own.has(n)).map(name => `<button type="button" class="iw-book-opt${on.has(name) ? ' on' : ''}" data-iw-pick-book="${esc(name)}" aria-pressed="${on.has(name)}">${box}<span>${esc(name)}</span></button>`).join('');
    const n = books.filter(x => !own.has(x) && on.has(x)).length;
    return `
      <details class="iw-books${wide ? ' iw-books-wide' : ''}">
        ${wide
            ? `<summary class="iw-books-btn iw-books-field" title="Выбрать лорбуки для разбора">${icon('bookopen')}<span class="iw-books-field-text">${booksSummary(links, books, on, offSet, hasPersona)}</span>${icon('chevron')}</summary>`
            : `<summary class="iw-books-btn" title="Выбрать лорбуки для разбора" aria-label="Выбрать лорбуки">${icon('chevron')}</summary>`}
        <div class="iw-books-menu">
          <div class="iw-books-cap">Что разбирать <span class="iw-books-count">${n ? `Ещё отмечено: ${n}` : ''}</span></div>
          <div class="iw-books-list">
            ${fixedRows}${ownRows}${rows || (ownRows ? '' : '<div class="iw-books-empty">Других лорбуков в таверне нет.</div>')}
          </div>
          <button type="button" class="iw-book-go" data-iw-analyze="lore"${busy ? ' disabled' : ''}>${icon('bookopen')}<span>Разобрать отмеченные</span></button>
          <div class="iw-books-hint">Привязанное к персонажу, чату и персоне отмечено само, но галочку можно снять. Галочки запоминаются для этого чата, «Всё сразу» берёт то же самое. Сведения добавляются к уже собранным, ничего не стирается.</div>
        </div>
      </details>`;
}

// Подпись на кнопке списка в настройках: сколько всего отмечено.
function booksSummary(links, books, on, offSet, hasPersona) {
    const own = new Set(links.map(x => x.name));
    const fixed = 1 + (hasPersona ? 1 : 0);
    const total = fixed + links.length + books.filter(n => !own.has(n)).length;
    const picked = ['__card', ...(hasPersona ? ['__persona'] : [])].filter(k => !offSet.has(k)).length
        + links.filter(x => !offSet.has(x.name)).length
        + books.filter(n => !own.has(n) && on.has(n)).length;
    return `Отмечено: ${picked} из ${total}`;
}

// Тот же список лорбуков с галочками — для настроек дневника, во всю ширину.
export function renderBooksField({ books = [], picked = [], linked = [], busy = false, off = [], hasPersona = false } = {}) {
    return booksMenu(books, picked, linked, busy, off, hasPersona, true);
}

// Сколько ответов осталось до следующего автоматического разбора (при «раз в N ответов»)
let NEXT_IN = 0;
function nextBadge() {
    if (!(NEXT_IN > 0)) return '';
    const t = `Следующий автоматический разбор — ${NEXT_IN === 1 ? 'после следующего ответа' : `через ${NEXT_IN} ${plural(NEXT_IN, 'ответ', 'ответа', 'ответов')}`}`;
    return `<span class="iw-act-next" title="${t}" aria-label="${t}">${icon('clock')}<b>${NEXT_IN}</b></span>`;
}

// ВКонтакте: пока дневник пишется — случайный стикер у надписи и на листке загрузки (один на весь разбор)
const VK_CAP = [79197, 79186, 76100, 76115, 76098, 76106];
const VK_SHEET = [79158, 79171, 79187, 76110, 76099, 76091, 76101];
const VK_LOAD = { on: false, cap: VK_CAP[0], sheet: VK_SHEET[0] };
function vkLoadPick(working) {
    if (working && !VK_LOAD.on) {
        VK_LOAD.cap = VK_CAP[Math.floor(Math.random() * VK_CAP.length)];
        VK_LOAD.sheet = VK_SHEET[Math.floor(Math.random() * VK_SHEET.length)];
    }
    VK_LOAD.on = !!working;
}
function analyzeButtons(busyKind, labels = {}, books = [], picked = [], linked = [], working = false, off = [], hasPersona = false) {
    const btn = (kind, ic, label, title) => {
        // Кнопка, которая сейчас работает, сама становится «Стоп» — на том же месте и того же размера.
        if (busyKind === kind) {
            return `<button type="button" class="iw-act iw-act-${kind} busy iw-act-stop" data-iw-stop title="Остановить разбор" aria-label="Остановить разбор"><span class="iw-stop-ring" aria-hidden="true">${icon('stop')}</span><span>Стоп</span></button>`;
        }
        return `<button type="button" class="iw-act iw-act-${kind}" data-iw-analyze="${kind}" title="${title}"${working ? ' disabled' : ''}>${icon(ic)}<span>${label}</span>${kind === 'chat' && !working ? nextBadge() : ''}</button>`;
    };
    vkLoadPick(working);
    const cap = working
        ? `<span class="iw-loader" aria-hidden="true"><i></i><i></i><i></i><b>${iconStyle() === 'sims' ? simsPlumbobSvg('iw-loader-pb') : ''}</b></span><span class="iw-cap-text">${esc(labels.analyzing || 'Записываю')}</span><span class="iw-vk-st iw-vk-st-${VK_LOAD.cap}" aria-hidden="true"></span>`
        : `<span class="iw-cap-text">${esc(labels.analyze || 'Проанализировать')}</span><span class="iw-cap-arrow" aria-hidden="true">${icon('pointer')}</span>`;
    return `
  <div class="iw-acts-wrap">
    <div class="iw-acts-cap${working ? ' busy' : ''}" role="status">${cap}</div>
    <div class="iw-acts" role="group" aria-label="Проанализировать" aria-busy="${working}">
      ${btn('chat', 'chat', 'Чат', 'Разобрать последние сообщения')}
      <span class="iw-act-split">${btn('lore', 'bookopen', 'Лорбук', 'Разобрать карточку и лорбуки: НПС и сведения о персонажах')}${booksMenu(books, picked, linked, working, off, hasPersona)}</span>
      ${btn('all', 'sparkle', 'Всё сразу', 'Сначала лорбук и карточка, потом чат')}
    </div>
  </div>`;
}

function photoHtml(c, avatarFor) {
    const bg = safeBgUrl(avatarFor ? avatarFor(c.name) : '');
    return bg
        ? `<span class="iw-photo" style="background-image:url('${esc(bg)}')"></span>`
        : `<span class="iw-photo iw-photo-letter">${esc((c.name || '?').slice(0, 1).toUpperCase())}</span>`;
}

// Вкладки: главные персонажи-фотографии и наклейка «НПС»; справа — кнопки разбора.
// День рождения на карточке: «20 авг · 27» (возраст — по часам сцены, если календарь обычный).
const MONTH_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
function tabBorn(c, clock, key = '') {
    if (!c) return '';
    // возраст: по часам сцены, а если часов нет — тот, что вписан (вручную или из карточки)
    let age = clock && clock.cal && clock.t ? ageNow(clock.cal, clock.t, c) : null;
    if (age === null && c.ageAt && Number.isFinite(c.ageAt.age)) age = c.ageAt.age;
    if (age === null && Number.isFinite(c.ageSaid)) age = c.ageSaid;
    const edit = key ? ` data-iw-born="${esc(key)}" role="button" tabindex="0"` : '';
    const by = c.born && Number.isFinite(Number(c.born.y)) ? Math.trunc(Number(c.born.y)) : null;
    if (!c.born || !c.born.d || !c.born.m) {
        if (age !== null) return `<span class="iw-tab-born"${edit} title="Возраст на дату сцены${by !== null ? `, год рождения ${by}` : ''}. Нажми, чтобы вписать день рождения">${icon('cake')}<span>${by !== null ? `${by} · ` : ''}${age} ${plural(age, 'год', 'года', 'лет')}</span></span>`;
        return key ? `<span class="iw-tab-born iw-born-none"${edit} title="День рождения не указан — нажми, чтобы вписать">${icon('cake')}<span>д.р.?</span></span>` : '';
    }
    const today = clock && clock.t && clock.cal && clock.cal.type !== 'days' && clock.t.m === c.born.m && clock.t.d === c.born.d;
    const cm = CAL_NOW && CAL_NOW.type === 'custom' && Array.isArray(CAL_NOW.months) ? CAL_NOW.months[c.born.m - 1] : null;
    const mShort = (cm && cm.name ? cm.name.slice(0, 4).toLowerCase() : MONTH_SHORT[c.born.m - 1]) || '';
    const bd = Math.trunc(safeNum(c.born.d, 0));
    return `<span class="iw-tab-born${today ? ' iw-born-today' : ''}"${edit} title="Нажми, чтобы поправить. День рождения: ${esc(bornText(c.born, CAL_NOW))}${age !== null ? `, ${age} ${plural(age, 'год', 'года', 'лет')}` : ''}">${icon('cake')}<span>${bd} ${esc(mShort)}${age !== null ? ` · ${age}` : ''}</span></span>`;
}

// Мультибот с двумя и больше главными героями: карусель — выбранный герой впереди, соседи по бокам на заднем плане;
// стрелки и клик по соседу листают по кругу. Последнего показанного героя помним, пока открыты НПС или персона.
let CAR_LAST = '';
function tabMoodFace(c) {
    const [raw] = moodFaces(c);
    return safeFace(raw || 'neutral');
}
function tabPlumbob(c) {
    const face = tabMoodFace(c);
    return `<span class="iw-tab-pb iw-pb-${face}" aria-hidden="true"><svg viewBox="0 0 36 68" class="iw-tab-pb-svg"><path d="M18 3 L3 34 L10.5 34 Z" fill="var(--pb-1, #c6ff5e)"/><path d="M18 3 L10.5 34 L25.5 34 Z" fill="var(--pb-2, #76ef34)"/><path d="M18 3 L25.5 34 L33 34 Z" fill="var(--pb-3, #35b617)"/><path d="M3 34 L10.5 34 L18 65 Z" fill="var(--pb-4, #6ee22c)"/><path d="M10.5 34 L25.5 34 L18 65 Z" fill="var(--pb-5, #42bf1a)"/><path d="M25.5 34 L33 34 L18 65 Z" fill="var(--pb-6, #1c7e0d)"/><path d="M18 18 L24.5 34 L18 50 L11.5 34 Z" fill="#ffffff" fill-opacity=".28"/><path d="M3 34 H33" stroke="#ffffff" stroke-opacity=".42" stroke-width=".8"/><path d="M18 3 L33 34 L18 65 L3 34 Z" fill="none" stroke="var(--pb-stroke, #16680a)" stroke-opacity=".8" stroke-width="1.1" stroke-linejoin="round"/></svg></span>`;
}

export function renderTabs({ state, mains, view, avatarFor, npc, busyKind = '', persona = null, labels = {}, books = [], picked = [], linked = [], working = false, off = [], noActs = false, clock = null, customOrder = false, carDir = '', multi = false, canSwitchMulti = false }) {
    const tab = (key, extra = '', attrs = '') => {
        const c = state.characters[key] || { name: key };
        const on = view === 'main:' + key || view === 'shop:' + key;
        return `<button type="button" class="iw-tab${on ? ' on' : ''}${extra}" data-iw-view="main:${esc(key)}" aria-pressed="${on}"${attrs}>${tabTint(c)}<span class="iw-tape"></span><span class="iw-photo-wrap iw-pb-${tabMoodFace(c)}">${tabPlumbob(c)}${photoHtml(c, avatarFor)}${faceBadge(c)}</span><span class="iw-tab-name${nameFit(shortName(c.name))}" title="${esc(c.name)}">${esc(shortName(c.name))}</span>${c.mood ? `<span class="iw-tab-mood">${ce(c.mood)}</span>` : ''}${state.characters[key] ? tabBorn(c, clock, key) : ''}</button>`;
    };
    let tabs;
    if (mains.length >= 2) {
        const shown = mains.find(k => view === 'main:' + k || view === 'shop:' + k);
        if (shown) CAR_LAST = shown;
        const n = mains.length;
        const cur = Math.max(0, mains.indexOf(CAR_LAST));
        const at = d => mains[(cur + d + n) % n];
        const cards = mains.map((key, i) => {
            const d = (i - cur + n) % n;
            const pos = d === 0 ? 'c' : d === 1 ? 'r' : d === n - 1 ? 'l' : 'h';
            const dir = pos === 'r' ? 'next' : pos === 'l' ? 'prev' : '';
            return tab(key, ` iw-car-card iw-car-${pos}`, `${dir ? ` data-iw-cardir="${dir}"` : ''}${pos === 'h' ? ' tabindex="-1" aria-hidden="true"' : ''}`);
        }).join('');
        const dots = mains.map((k, i) => `<span class="iw-car-dot${i === cur ? ' on' : ''}"></span>`).join('');
        tabs = `<div class="iw-car"${carDir ? ` data-dir="${esc(carDir)}"` : ''} role="group" aria-label="Главные герои: ${n}">
          <button type="button" class="iw-car-arrow iw-car-prev" data-iw-view="main:${esc(at(-1))}" data-iw-cardir="prev" title="${esc(shortName((state.characters[at(-1)] || { name: at(-1) }).name))}" aria-label="Предыдущий герой">${icon('back')}</button>
          <div class="iw-car-stage">${cards}</div>
          <button type="button" class="iw-car-arrow iw-car-next" data-iw-view="main:${esc(at(1))}" data-iw-cardir="next" title="${esc(shortName((state.characters[at(1)] || { name: at(1) }).name))}" aria-label="Следующий герой">${icon('back')}</button>
          <div class="iw-car-dots" aria-hidden="true">${dots}</div>
        </div>`;
    } else if (!mains.length && canSwitchMulti) {
        tabs = `<div class="iw-nomain-sticker" role="region" aria-label="Главный герой не выбран">
          <span class="iw-tape" aria-hidden="true"></span>
          <span class="iw-nomain-alert" aria-hidden="true">${icon('alert')}</span>
          <span class="iw-nomain-text">Нет главного героя</span>
          <span class="iw-nomain-sub">Нажми, чтобы выбрать</span>
          <svg class="iw-nomain-arrow" viewBox="0 0 28 24" width="22" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 2c-3 5-2 11 3 17"/><path d="M8.5 16.5L14.5 20l3-6"/></svg>
          <button type="button" class="iw-nomain-btn" data-iw-pick-main="1">Выбрать героя</button>
        </div>`;
    } else {
        tabs = mains.map(key => tab(key)).join('');
    }
    const sticker = npc
        ? `<button type="button" class="iw-npc-sticker${view.startsWith('npc') ? ' on' : ''}" data-iw-view="npc" aria-pressed="${view.startsWith('npc')}">
             <span class="iw-npc-sticker-title">${icon('users')} ${esc(labels.npc || 'НПС')}</span>
             <span class="iw-npc-sticker-count">${npc.met}${npc.known ? ` из ${npc.known}` : ''}</span>
           </button>`
        : '';
    // переключение режима (в мультибота / в обычную) — над наклейкой НПС (только когда главный герой уже есть)
    const multiBtn = (canSwitchMulti && mains.length > 0)
        ? `<button type="button" class="iw-multi-switch${multi ? ' on' : ''}" data-iw-multi-toggle="1" title="${multi ? 'Вернуть в обычную карточку (один главный герой карточки, остальные — НПС)' : 'Превратить эту карточку в мультибота (несколько главных героев)'}">${icon('users')}<span>${multi ? 'в обычную' : 'в мультибота'}</span></button>`
        : '';
    const resetBtn = customOrder ? `<button type="button" class="iw-order-reset" data-iw-order-reset title="Вернуть блоки дневника на их обычные места">${icon('undo')}<span>вернуть блоки</span></button>` : '';
    const npcCol = (multiBtn || resetBtn) ? `<div class="iw-npc-col">${multiBtn}${sticker}${resetBtn}</div>` : sticker;
    // карточка персоны игрока — такая же, как у персонажа (без подписи: и так понятно, чья она)
    let me = '';
    if (persona) {
        const pc = (persona.key && state.characters[persona.key]) || { name: persona.name };
        const on = view.startsWith('me:');
        const personaBg = persona.avatar ? safeBgUrl(persona.avatar) : '';
        const photo = personaBg
            ? `<span class="iw-photo" style="background-image:url('${esc(personaBg)}')"></span>`
            : `<span class="iw-photo iw-photo-letter">${esc((pc.name || '?').slice(0, 1).toUpperCase())}</span>`;
        me = `<button type="button" class="iw-tab iw-tab-persona${on ? ' on' : ''}" data-iw-view="me:${esc(persona.key || '')}" aria-pressed="${on}" title="Дневник твоего героя: только для тебя, на ответы бота не влияет">${persona.key ? tabTint(pc) : ''}<span class="iw-tape"></span><span class="iw-photo-wrap iw-pb-${tabMoodFace(pc)}">${tabPlumbob(pc)}${photo}${persona.key ? faceBadge(pc) : ''}</span><span class="iw-tab-name${nameFit(shortName(pc.name))}" title="${esc(pc.name)}">${esc(shortName(pc.name))}</span>${pc.mood ? `<span class="iw-tab-mood">${ce(pc.mood)}</span>` : ''}${persona.key ? tabBorn(pc, clock, persona.key) : ''}</button>`;
    }
    return `<div class="iw-tabrow"><div class="iw-tabs">${tabs}${npcCol}${me}</div>${noActs ? '' : `<span class="iw-divider" aria-hidden="true"></span>${analyzeButtons(busyKind, labels, books, picked, linked, working || !!busyKind, off, !!persona)}`}</div>`;
}

function feelMeter(m, manualTurns) {
    const max = manualTurns ? (manualTurns[m.weight] || 1) : (WEIGHT_TURNS[m.weight] || WEIGHT_TURNS.medium)[2];
    const pct = Math.max(6, Math.min(100, Math.round((m.left / max) * 100)));
    return `<span class="iw-feel-meter" aria-hidden="true"><span style="width:${pct}%"></span></span>`;
}

// Слово состояния подсвечено цветом эмоции; смешанное состояние — переходом из одного цвета в другой.
function moodWord(c) {
    const [a0, b0] = moodFaces(c);
    const a = a0 ? safeFace(a0) : '';
    const b = b0 ? safeFace(b0) : '';
    const cls = a ? ` iw-face-${a}` : '';
    const style = b ? ` style="--face-bg2: var(--fb-${b}); --face-ink2: var(--fi-${b})"` : '';
    const title = a ? ` title="${esc([a, b].filter(Boolean).map(f => FACE_NAMES[f]).join(' + '))}"` : '';
    return `<span class="iw-mood-word${cls}${b ? ' iw-mood-mix' : ''}"${style}${title}><span class="iw-hl iw-hl-main">${esc(c.mood)}</span></span>`;
}

function renderMood(c, L, opts) {
    const one = (m, i) => {
        const face = safeFace(m.face || guessFace(m.emotion, m.tone));
        const tone = safeTone(m.tone);
        const weight = safeWeight(m.weight);
        return `
      <li class="iw-feel iw-tone-${tone} iw-face-${face} iw-w-${weight}">
        <div class="iw-feel-top">
          <span class="iw-feel-face" title="${esc(FACE_NAMES[face] || '')}">${faceIcon(face, '', !!(opts && opts.npc))}</span>
          <span class="iw-feel-name${[...String(m.emotion || '')].length > 15 ? ' iw-feel-xlong' : ([...String(m.emotion || '')].length > 11 ? ' iw-feel-long' : '')}">${ce(m.emotion)}</span>
          <span class="iw-feel-power">${ce(WEIGHT_NAMES[weight] || '')}</span>
          ${delBtn('moodlets', i)}
        </div>
        ${m.feel ? `<div class="iw-feel-inner">${ce(m.feel)}</div>` : ''}
        ${m.why ? `<div class="iw-feel-why"><span class="iw-feel-cause">Из-за:</span> ${ce(m.why)}</div>` : ''}
        <div class="iw-feel-time">${feelMeter(m, opts.manualTurns)}<span>${ce(moodletLeftLabel(m))}</span></div>
      </li>`;
    };
    const list = c.moodlets || [];
    const shown = list.slice(0, SHOWN_MOODLETS).map(one).join('');
    const rest = list.slice(SHOWN_MOODLETS);
    const moreKey = String((opts && opts.key) || c.name || '');
    const more = rest.length
        ? `<details class="iw-more" data-iw-more="${esc(moreKey)}"${moreKey && MORE_OPEN[moreKey] ? ' open' : ''}><summary>Ещё ${rest.length} ${plural(rest.length, 'эмоция', 'эмоции', 'эмоций')}</summary><ul class="iw-feels">${rest.map((m, j) => one(m, j + SHOWN_MOODLETS)).join('')}</ul></details>`
        : '';
    const feels = shown;
    return `
    <section class="iw-block iw-b-mood">
      ${blockHead('mood', esc(L.moodTitle))}
      <div class="iw-mood-now"><span class="iw-mood-lead">${esc(L.moodLead)}</span> ${c.mood ? moodWord(c) : '<span class="iw-muted">— пока не понятно</span>'}</div>
      ${feels ? `<ul class="iw-feels iw-feels-flat">${feels}</ul>${more}` : '<div class="iw-muted">Ничего особенного</div>'}
    </section>`;
}

// Вкладки «Витрина | Фотоальбом» — альбом живёт рядом с витриной, чтобы не теснить шапку

// Сны и мысли перед сном — свой блок: последний сон крупно, прошлые — списком
function renderNights(c, persona = false, L = {}) {
    const d = (c.dreams || [])[(c.dreams || []).length - 1];
    const g = genderOf(c.g, c.name, c.who);
    const who = persona ? gw(g, 'твой герой', 'твоя героиня', 'твой герой') : gw(g, 'герой', 'героиня', 'герой');
    const body = d ? dreamNote(c) : `<div class="iw-muted">Пока не ${gw(g, 'спал', 'спала', 'спал')}. Когда ${who} ляжет спать или в истории наступит утро, здесь появится, о чём ${gw(g, 'он', 'она', 'он')} ${gw(g, 'думал', 'думала', 'думал')}, засыпая, и что ${gw(g, 'ему', 'ей', 'ему')} снилось.${persona ? ' Сон только для тебя — на ответы бота не влияет.' : ''}</div>`;
    return `
    <section class="iw-block iw-b-nights">
      ${blockHead('nights', esc(L.nights || 'Сны и мысли перед сном'))}
      ${body}
    </section>`;
}

// Один сон — карточкой; i — его номер в c.dreams (для кнопки «убрать»)
const DREAM_KIND = { scene: 'Сон', fragments: 'Обрывки сна', dialog: 'Разговор во сне', memory: 'Сон-воспоминание', symbol: 'Сон-знак', recurring: 'Снова этот сон' };
function dreamBody(d) {
    const f = d.form || 'scene';
    const L = Array.isArray(d.lines) ? d.lines.map(l => (typeof l === 'string' ? { text: l } : l)).filter(l => l && l.text) : [];
    if (f === 'fragments' && L.length) return `<ul class="iw-night-frags">${L.map(l => `<li>${ce(l.text)}</li>`).join('')}</ul>`;
    if (f === 'dialog' && L.length) return `<div class="iw-night-dlg">${L.map(l => `<div class="iw-nd-line">${l.who ? `<b>${esc(l.who)}:</b> ` : ''}<span>${ce(l.text)}</span></div>`).join('')}</div>${d.text && !/^[^ ]+:/.test(d.text) ? `<div class="iw-night-sub">${ce(d.text)}</div>` : ''}`;
    if (f === 'symbol' && d.symbol) return `<div class="iw-night-sym"><span>${esc(d.symbol)}</span></div><div class="iw-night-text">${ce(d.text)}</div>`;
    if (f === 'memory') return `${d.when ? `<div class="iw-night-when">${esc(d.when)}</div>` : ''}<div class="iw-night-text iw-night-mem">${ce(d.text)}</div>`;
    return `<div class="iw-night-text">${ce(d.text)}</div>`;
}
export function nightCard(d, i, big = false, buffs = null) {
    const f = d.form || 'scene';
    const isProphecy = d.tone === 'вещий';
    const pending = isProphecy && !d.fulfilled && (
        !!d.prophecyPending ||
        (Array.isArray(buffs) && buffs.some(b => b && b.kind === 'prophecy' && (
            (d.dreamAt && b.dreamAt === d.dreamAt) ||
            (d.at && b.dreamAt === d.at) ||
            (d.prophecyId && b.id === d.prophecyId)
        )))
    );
    return `<li class="iw-night${big ? ' iw-night-big' : ''} iw-night-${esc(String(d.tone || '').replace(/\s+/g, '-'))} iw-nf-${esc(f)}">
      <div class="iw-night-head">${icon(f === 'memory' ? 'clock' : (f === 'dialog' ? 'chat' : (f === 'symbol' ? 'key' : 'moon')))}<span>${DREAM_KIND[f] || 'Сон'}${d.tone ? ` · ${esc(d.tone)}` : ''}</span><button type="button" class="iw-del iw-hist-x" data-iw-del="dreams:${i}" title="Убрать этот сон" aria-label="Убрать сон">${icon('x')}</button></div>
      ${d.thought ? `<div class="iw-night-thought">Засыпая: «${ce(d.thought)}»</div>` : ''}
      ${dreamBody(d)}
      ${isProphecy && d.fulfilled ? `<div class="iw-night-fulfilled">Сбылся${d.fulfilledHow ? `: ${ce(d.fulfilledHow)}` : ''}</div>` : (pending ? '<div class="iw-night-pending">Ждёт воплощения</div>' : '')}
      ${d.date ? `<div class="iw-night-date">${esc(d.date)}</div>` : ''}
    </li>`;
}
const cap1 = t => { const x = String(t ?? ''); return x ? x[0].toLocaleUpperCase('ru') + x.slice(1) : x; };
// В блоке — последний сон; «все сны» раскрывает прошлые тем же видом, новые сверху
function dreamNote(c) {
    const list = c.dreams || [];
    if (!list.length) return '';
    const last = list.length - 1;
    const older = list.map((d, i) => ({ d, i })).slice(0, -1).reverse();
    return `<ul class="iw-hist-list">${nightCard(list[last], last, true, c.buffs)}</ul>
      ${older.length ? `<details class="iw-hist" data-iw-hist="nights"${HIST_OPEN.nights ? ' open' : ''}><summary class="iw-hist-sum"><span>Прошлые сны</span><b>${older.length}</b>${icon('chevron')}</summary><ul class="iw-hist-list">${older.map(x => nightCard(x.d, x.i, false, c.buffs)).join('')}</ul></details>` : ''}`;
}

// Слухи — общие на всю ролевую: кто болтает, о ком, что говорят и насколько это правда
const RUMOR_TRUTH = { true: 'Правда', half: 'Полуправда', false: 'Выдумка' };
const RUMOR_TOWN_RE = /^(?:город|город[аеу]?|весь город|все|всех|всем|общ(?:ий|ее|ие)|мир|округ|двор|столиц|деревн\p{L}*|town|city|everyone|world)$/iu;
function rumorAboutText(about) {
    const raw = String(about || '').replace(/\s+/g, ' ').trim();
    if (!raw || RUMOR_TOWN_RE.test(raw)) return '';
    if (/^(?:об?|обо|про)\s+/iu.test(raw)) return raw;
    return raw;
}
// Хэштеги и @ники в посте — подсвечены
const tagged = t => esc(t).replace(/(^|\s)([#@][\p{L}\p{N}_]+)/gu, '$1<span class="iw-rp-tag">$2</span>');
const shortNum = v => {
    const n = Math.max(0, Math.round(Number(v) || 0));
    return n >= 10000 ? `${Math.round(n / 1000)}k` : (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')}k` : String(n));
};

// Тело слуха — по форме, каждая свёрстана как настоящая вещь: шёпот, «подслушано», газетная вырезка,
// свиток глашатая, пост, записка
const initial = v => esc(String(v || '').replace(/^@/, '').replace(/[^\p{L}\d]/gu, '').charAt(0).toUpperCase() || '?');
const hueOf = v => [...String(v || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
// Эпоха по умолчанию для старых слухов без era — как они выглядели раньше
const RUMOR_DEF_ERA = { talk: 'modern', whisper: 'medieval', dialog: 'modern', report: 'medieval', news: 'retro', herald: 'medieval', post: 'modern', note: 'modern' };
const RUMOR_EDITION = { medieval: ['свежий лист', 'цена — медяк'], retro: ['вечерний выпуск', 'цена 5 коп.'], steam: ['экстренный выпуск', 'паровая печать'], modern: ['только что', 'новости'], cyber: ['LIVE', 'лента'] };
const strips = t => String(t || '').split(/(?<=[.!?…])\s+/).filter(Boolean).map(x => `<span class="iw-g-strip">${esc(x)}</span>`).join(' ');
export function rumorBody(r) {
    const f = r.form || 'talk';
    const era = r.era || RUMOR_DEF_ERA[f] || 'modern';
    const box = (form, inner) => `<div class="iw-prop iw-pf-${form} iw-pe-${esc(era)}">${inner}</div>`;
    const head = (kick, src) => `<div class="iw-g-head"><span class="iw-g-kick">${esc(kick)}</span>${src ? `<span class="iw-g-src">${esc(src)}</span>` : ''}</div>`;
    const lines = list => {
        const who = [];
        return `<div class="iw-g-lines">${list.map(l => {
            let k = who.indexOf(l.who); if (k < 0) { who.push(l.who); k = who.length - 1; }
            return `<div class="iw-g-line iw-g-${k % 2 ? 'b' : 'a'}">${l.who ? `<b class="iw-g-who">${esc(l.who)}</b>` : ''}<span class="iw-g-say">${ce(l.text)}</span></div>`;
        }).join('')}</div>`;
    };
    const title = r.title ? `<div class="iw-g-title">${ce(r.title)}</div>` : '';
    if (f === 'whisper' && Array.isArray(r.lines) && r.lines.length) {
        return box('whisper', `${head('Шепчутся', r.place || '')}${lines(r.lines)}`);
    }
    if (f === 'dialog' && Array.isArray(r.lines) && r.lines.length) {
        const k = era === 'cyber' ? 'Перехват' : 'Подслушано';
        return box('dialog', `${head(k, r.place || r.who || '')}${lines(r.lines)}`);
    }
    if (f === 'report') {
        const kick = { medieval: 'Донесение', retro: 'Рапорт', steam: 'Донесение', modern: 'Докладывает', cyber: 'Отчёт агента' }[era] || 'Донесение';
        return box('report', `${head(kick, r.place || '')}<div class="iw-g-route"><span><i>от</i> <b class="iw-g-who">${esc(r.who || 'неизвестного')}</b></span><span><i>кому</i> <b class="iw-g-who">${esc(r.to || '—')}</b></span></div><div class="iw-g-text">${ce(r.text)}</div><span class="iw-g-deco" aria-hidden="true"></span>`);
    }
    if (f === 'news') {
        const ed = RUMOR_EDITION[era] || RUMOR_EDITION.retro;
        return box('news', `<div class="iw-g-mast">${esc(r.source || 'Городской вестник')}</div><div class="iw-g-dateline"><span>${esc(ed[0])}</span><span>${esc(ed[1])}</span></div>${title}<div class="iw-g-text">${ce(r.text)}</div>`);
    }
    if (f === 'herald') {
        return box('herald', `${head(r.source || r.who || 'Слушайте все', '')}${title}<div class="iw-g-text">${ce(r.text)}</div><span class="iw-g-deco" aria-hidden="true"></span>`);
    }
    if (f === 'post') {
        const author = r.who && r.source && r.who !== r.source ? r.who : (r.source || r.who || 'аноним');
        const handle = r.source && r.source !== author ? r.source : '';
        return box('post', `<div class="iw-g-head"><span class="iw-g-ava" aria-hidden="true">${initial(author)}</span><span class="iw-g-names"><b class="iw-g-who">${esc(author)}</b>${handle || r.via ? `<span class="iw-g-src">${esc([handle, r.via].filter(Boolean).join(' · '))}</span>` : ''}</span></div>${title}<div class="iw-g-text">${tagged(r.text)}</div><div class="iw-g-foot"><span>♡ ${shortNum(r.likes || 37 + (hueOf(r.text) % 400))}</span><span>↻ ${shortNum(r.reposts || 3 + (hueOf(author) % 40))}</span></div>`);
    }
    if (f === 'note') {
        const kick = era === 'steam' || era === 'retro' ? 'Телеграмма' : (era === 'cyber' ? 'Зашифровано' : (era === 'modern' ? 'Сообщение' : ''));
        return box('note', `${kick ? head(kick, r.title || '') : (r.title ? `<div class="iw-g-head"><span class="iw-g-kick">${ce(r.title)}</span></div>` : '')}<div class="iw-g-text">${era === 'steam' || era === 'retro' ? strips(r.text) : esc(r.text)}</div>${r.source ? `<div class="iw-g-foot">${esc(r.source)}</div>` : ''}<span class="iw-g-deco" aria-hidden="true"></span>`);
    }
    return box('talk', `<div class="iw-g-text">${ce(r.text)}</div><div class="iw-g-foot">${r.who ? `<b class="iw-g-who">${ce(r.who)}</b>` : '<b class="iw-g-who">Кто-то</b>'}<span>${r.place ? esc(r.place) : 'шепчет'}</span></div>`);
}

export function rumorCard(r, name, persona) {
    const id = r.at || r.text;
    const aboutLabel = r.town ? '' : rumorAboutText(r.about);
    return `<li class="iw-rumor iw-rumor-${esc(r.truth)} iw-rf-${esc(r.form || 'talk')}${r.era ? ` iw-re-${esc(r.era)}` : ''}${r.town ? ' iw-rumor-wide' : ''}">
        ${r.town ? '<div class="iw-rumor-scope"><span aria-hidden="true">◎</span>Говорит весь город</div>' : ''}
        ${rumorBody(r)}
        <div class="iw-rumor-meta">${aboutLabel ? `<span class="iw-rumor-about">${esc(aboutLabel)}</span>` : ''}${r.who && !['talk', 'dialog', 'whisper', 'post', 'report'].includes(r.form || 'talk') ? `<b>${ce(r.who)}</b>` : ''}${r.date ? `<span>${esc(r.date)}</span>` : ''}<span class="iw-rumor-truth">${RUMOR_TRUTH[r.truth] || ''}</span></div>
        <button type="button" class="iw-del iw-hist-x" data-iw-rumor-del="${esc(encodeURIComponent(String(id)))}" title="Убрать этот слух" aria-label="Убрать слух">${icon('x')}</button>
      </li>`;
}
function renderRumors(list, name, persona, L = {}) {
    const mine = (list || []).filter(Boolean);
    if (!mine.length) {
        return `
    <section class="iw-block iw-b-rumors">
      ${blockHead('rumors', esc(L.rumors || 'Слухи'))}
      <div class="iw-muted">Пока никто не судачит. Слухи пойдут по ходу истории — время от времени: после скандала, подвига, странного поступка, если вас увидят вместе или если в округе что-то случится.</div>
    </section>`;
    }
    const newest = mine.slice().reverse();
    const older = newest.slice(1);
    return `
    <section class="iw-block iw-b-rumors">
      ${blockHead('rumors', esc(L.rumors || 'Слухи'))}
      <ul class="iw-rumors iw-hist-list">${rumorCard(newest[0], name, persona)}</ul>
      ${older.length ? `<details class="iw-hist" data-iw-hist="rumors"${HIST_OPEN.rumors ? ' open' : ''}><summary class="iw-hist-sum"><span>Прошлые слухи</span><b>${older.length}</b>${icon('chevron')}</summary><ul class="iw-rumors iw-hist-list">${older.map(r => rumorCard(r, name, persona)).join('')}</ul></details>` : ''}
    </section>`;
}

// ---------- Мемы ----------
const MEME_GRADS = ['#ff9a9e,#fad0c4', '#a18cd1,#fbc2eb', '#84fab0,#8fd3f4', '#fccb90,#d57eeb', '#f6d365,#fda085', '#89f7fe,#66a6ff', '#fddb92,#d1fdff', '#c2e9fb,#a1c4fd'];
const MEME_SCENE_DECOR = {
    love: '<svg viewBox="0 0 220 140" fill="none"><path d="M36 44c0-7 9-10 13-4 4-6 13-3 13 4 0 9-13 17-13 17S36 53 36 44Z" fill="#ff5c8a" opacity=".78"/><path d="M168 34c0-5 6.5-7 9.5-2.8 3-4.2 9.5-2.2 9.5 2.8 0 6.5-9.5 12-9.5 12s-9.5-5.5-9.5-12Z" fill="#ff5c8a" opacity=".62"/><path d="M180 86l3-7 3 7 7 3-7 3-3 7-3-7-7-3z" fill="#fff" opacity=".82"/><circle cx="48" cy="96" r="4" fill="#fff" opacity=".6"/></svg>',
    fire: '<svg viewBox="0 0 220 140" fill="none"><path d="M34 114c-8-14 0-30 10-38-2 10 6 12 8 6 4-10 14-12 12 4 6-2 10 8 4 28Z" fill="#ff6b35" opacity=".72"/><path d="M166 114c-6-12 2-24 10-30-1 8 5 9 7 4 3-8 11-10 9 3 5-2 8 6 3 23Z" fill="#ff9f1c" opacity=".72"/><path d="M48 34l8-10-2 12 10-4-8 10" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/><path d="M174 28l-6 12 8-2-6 12" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/></svg>',
    cozy: '<svg viewBox="0 0 220 140" fill="none"><path d="M162 84h24v18a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10V84Z" fill="#fff" stroke="#1f2430" stroke-width="2.4"/><path d="M186 89h6a5 5 0 0 1 0 10h-6" stroke="#1f2430" stroke-width="2.4" fill="none"/><path d="M169 76c-2-5 4-8 2-13M178 76c-2-5 4-8 2-13" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/><path d="M44 36a14 14 0 1 0 14 18 11 11 0 1 1-14-18Z" fill="#fff3b0" opacity=".9"/><path d="M68 28l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#fff" opacity=".85"/></svg>',
    sad: '<svg viewBox="0 0 220 140" fill="none"><path d="M30 42a12 12 0 0 1 22-5 14 14 0 0 1 24 6 10 10 0 0 1-2 19H33a10 10 0 0 1-3-20Z" fill="#fff" opacity=".78"/><path d="M42 70l-3 10M56 72l-3 10M70 70l-3 10M166 44l-3 10M180 54l-3 10" stroke="#4a90e2" stroke-width="2.5" stroke-linecap="round" opacity=".78"/></svg>',
    cringe: '<svg viewBox="0 0 220 140" fill="none"><path d="M42 48c0-9 12-10 12-2 0 5-6 6-6 12" stroke="#1f2430" stroke-width="2.8" stroke-linecap="round" opacity=".6"/><circle cx="48" cy="68" r="2.2" fill="#1f2430" opacity=".6"/><path d="M174 36v22" stroke="#1f2430" stroke-width="3" stroke-linecap="round" opacity=".6"/><circle cx="174" cy="66" r="2.4" fill="#1f2430" opacity=".6"/><path d="M158 92c6-6 14 6 20 0 6-6 14 6 20 0" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/></svg>',
    cool: '<svg viewBox="0 0 220 140" fill="none"><g stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".65"><path d="M110 8v16M40 26l12 10M180 26l-12 10M22 72h16M182 72h16"/></g><path d="M46 92l3-8 3 8 8 3-8 3-3 8-3-8-8-3z" fill="#fff" opacity=".82"/><path d="M174 38l2.5-6.5 2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5z" fill="#fff" opacity=".82"/></svg>',
    panic: '<svg viewBox="0 0 220 140" fill="none"><g stroke="#1f2430" stroke-width="2.4" stroke-linecap="round" opacity=".45"><path d="M18 42h30M12 62h38M22 82h26M172 46h28M166 68h36M176 88h24"/></g><path d="M170 22l-8 14h8l-6 14" stroke="#ff595e" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/></svg>',
    joy: '<svg viewBox="0 0 220 140" fill="none"><circle cx="38" cy="36" r="5" fill="#ffca3a" opacity=".9"/><circle cx="182" cy="42" r="4" fill="#ff595e" opacity=".85"/><rect x="164" y="84" width="10" height="5" rx="2" transform="rotate(-24 164 84)" fill="#8ac926" opacity=".85"/><rect x="44" y="86" width="10" height="5" rx="2" transform="rotate(22 44 86)" fill="#1982c4" opacity=".8"/><path d="M174 20l2-6 2 6 6 2-6 2-2 6-2-6-6-2z" fill="#fff" opacity=".9"/><path d="M52 56l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#fff" opacity=".85"/></svg>',
    think: '<svg viewBox="0 0 220 140" fill="none"><circle cx="152" cy="56" r="4" fill="#fff" opacity=".85"/><circle cx="164" cy="44" r="6" fill="#fff" opacity=".88"/><path d="M168 24a11 11 0 0 1 20-3 10 10 0 0 1 14 11 9 9 0 0 1-7 15h-26a9 9 0 0 1-1-23Z" fill="#fff" opacity=".9"/><path d="M36 36l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#fff" opacity=".75"/></svg>',
    plain: '<svg viewBox="0 0 220 140" fill="none"><circle cx="42" cy="38" r="14" fill="#fff" opacity=".24"/><circle cx="178" cy="96" r="18" fill="#fff" opacity=".22"/><path d="M172 34l2.5-6.5 2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5z" fill="#fff" opacity=".75"/></svg>',
};
function memeSceneOf(m) {
    const rawText = [m.emoji, m.top, m.text, m.bottom, m.title, ...(m.lines || []).map(l => l && l.text)].filter(Boolean).join(' ').toLowerCase();
    const em = String(m.emoji || '');
    let mood = 'plain', pose = 'stand';
    if (/[❤♥🖤💕💖💘😍🥰😘💋]/u.test(em) || /любов|влюб|клеил|флирт|целов|поцелу|романт|сердц/.test(rawText)) { mood = 'love'; pose = 'love'; }
    else if (/[🔥😡🤬💢💥⚡]/u.test(em) || /горит|огн|ярост|бесит|скандал|драк|взрыв|горяч/.test(rawText)) { mood = 'fire'; pose = 'rage'; }
    else if (/[🍵☕🫖🌙🛋]/u.test(em) || /чай|кофе|чайник|кухн|уют|плед|ноч|спат|усну/.test(rawText)) { mood = 'cozy'; pose = /спат|усну|сон/.test(rawText) ? 'sleep' : 'sit'; }
    else if (/[😭😢💔🥀😞😔]/u.test(em) || /плач|слёз|слез|груст|тоск|травм|боль|один/.test(rawText)) { mood = 'sad'; pose = 'cry'; }
    else if (/[🤦🫠💀🤡🙃😬]/u.test(em) || /кринж|стыд|неловк|фейспалм|опять|зачем|почему я/.test(rawText)) { mood = 'cringe'; pose = 'facepalm'; }
    else if (/[😎🕶🗿👑💅]/u.test(em) || /пафос|крут|корол|босс|президент|выдержк|загадочн|челкар/.test(rawText)) { mood = 'cool'; pose = 'cool'; }
    else if (/[😱😰😨🏃💨🚨]/u.test(em) || /шок|страх|паник|ужас|бежа|убега|опасн|срочн/.test(rawText)) { mood = 'panic'; pose = /бежа|убега/.test(rawText) ? 'run' : 'scared'; }
    else if (/[😂🤣🎉🥳✨🙌💃]/u.test(em) || /смех|ржу|радост|побед|праздн|танц|ура|кайф/.test(rawText)) { mood = 'joy'; pose = 'happy'; }
    else if (/[🤔🧐📖🔍💭]/u.test(em) || /дума|план|чита|тайн|загад|дело|схем|улик/.test(rawText)) { mood = 'think'; pose = /чита|книг/.test(rawText) ? 'read' : 'think'; }
    else {
        const fallbackPoses = ['shrug', 'smug', 'point', 'wave', 'stand', 'think'];
        pose = fallbackPoses[Math.abs(Number(m.at) || 0) % fallbackPoses.length];
    }
    if (m.pose && Object.hasOwn(D_POSE, m.pose)) pose = m.pose;
    return { mood, pose };
}
function memeSceneData(m) {
    const g = MEME_GRADS[Math.abs(Number(m.at) || 0) % MEME_GRADS.length].split(',');
    const { mood, pose } = memeSceneOf(m);
    const decor = MEME_SCENE_DECOR[mood] || MEME_SCENE_DECOR.plain;
    return { g, mood, pose, decor };
}
function memePic(m, drawing) {
    const { mood } = memeSceneOf(m);
    const tplId = pickReactionTemplate(m, mood);
    return `<div class="iw-meme-pic iw-mtpl-pic iw-ms-${mood}${drawing ? ' iw-meme-drawing' : ''}">${tplArt(tplId)}</div>`;
}
const ALIGN = ['Законный добрый', 'Нейтральный добрый', 'Хаотичный добрый', 'Законный нейтральный', 'Истинно нейтральный', 'Хаотичный нейтральный', 'Законный злой', 'Нейтральный злой', 'Хаотичный злой'];
const PAIR = { compare: ['', ''], expect: ['Ожидание', 'Реальность'], before: ['До', 'После'], started: ['Как начиналось', 'Как идёт'], plan: ['План', 'Реальность'], now: ['Тогда', 'Сейчас'] };
const PAIR_EMO = { expect: ['✨', '🫠'], before: ['🙂', '💀'], started: ['🌱', '🔥'], plan: ['📋', '🫠'], now: ['🌸', '🥀'] };
const pct = v => Math.max(0, Math.min(100, Number(v) || 0));
// Неразрывные дефисы и пробелы для коротких связок в мемах («90‑е», «5000 руб.», «1 труп»)
const noWidow = s => String(s ?? '')
    .replace(/(\d)-([а-яёa-z]{1,3})(?=$|[\s.,!?;:»"')\]])/gi, '$1\u2011$2')
    .replace(/(\d)\s+(руб\.?|р\.|₽|\$|€|%|шт\.?|г\.|кг|см|мл|л|мин\.?|ч\.?|дн\.?|раз|труп[а-яё]*)/gi, '$1\u00A0$2');
const stripLbl = (t, lbls) => String(t || '').replace(new RegExp(`^(${lbls.filter(Boolean).join('|')})\\s*[:—-]\\s*`, 'i'), '');
function memeList(m, L, kind, mark) {
    return `<div class="iw-meme-doc iw-mdoc-${kind}">${m.title ? `<div class="iw-mdoc-title">${ce(m.title)}</div>` : ''}<ul class="iw-mdoc-list">${L.map((l, i) => `<li><i aria-hidden="true">${typeof mark === 'function' ? mark(l, i) : mark}</i><span>${ce(l.text)}</span></li>`).join('')}</ul>${m.bottom ? `<div class="iw-mdoc-foot">${ce(m.bottom)}</div>` : ''}</div>`;
}
// ---------- Нарисованные человечки для мемов ----------
// Простые SVG-фигурки в духе комиксов из пабликов: голова, палочки, лицо по настроению
const D_EYES = { dot: '<circle cx="26" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="34" cy="12" r="1.6" fill="currentColor" stroke="none"/>', closed: '<path d="M23.5 12.5q2.5 2 5 0M31.5 12.5q2.5 2 5 0"/>', big: '<circle cx="26" cy="12" r="3.2"/><circle cx="34" cy="12" r="3.2"/><circle cx="26" cy="12.4" r="1" fill="currentColor" stroke="none"/><circle cx="34" cy="12.4" r="1" fill="currentColor" stroke="none"/>', half: '<path d="M23.5 12h5M31.5 12h5"/><path d="M24 13.5q2 1.2 4 0M32 13.5q2 1.2 4 0" stroke-width="1.6"/>', angry: '<path d="M22.5 8.5l6 2.5M37.5 8.5l-6 2.5" stroke-width="2.2"/><circle cx="26" cy="13" r="1.5" fill="currentColor" stroke="none"/><circle cx="34" cy="13" r="1.5" fill="currentColor" stroke="none"/>', heart: '<path d="M26 14.5l-2.6-2.6a1.5 1.5 0 0 1 2.6-1.6a1.5 1.5 0 0 1 2.6 1.6z" fill="#e8336a" stroke="none"/><path d="M34 14.5l-2.6-2.6a1.5 1.5 0 0 1 2.6-1.6a1.5 1.5 0 0 1 2.6 1.6z" fill="#e8336a" stroke="none"/>', shades: '<path d="M21 10.5h18" stroke-width="1.8"/><rect x="22" y="10.5" width="7" height="4" rx="1.2" fill="currentColor" stroke="none"/><rect x="31" y="10.5" width="7" height="4" rx="1.2" fill="currentColor" stroke="none"/>', sad: '<path d="M23 9.5l5-1.5M37 9.5l-5-1.5" stroke-width="1.8"/><circle cx="26" cy="13" r="1.5" fill="currentColor" stroke="none"/><circle cx="34" cy="13" r="1.5" fill="currentColor" stroke="none"/>' };
const D_MOUTH = { flat: '<path d="M26 19.5h8"/>', smile: '<path d="M25 17.5q5 5.5 10 0"/>', grin: '<path d="M24.5 17h11q-1 5.5-5.5 5.5t-5.5-5.5z" class="dd-f"/>', frown: '<path d="M25 21q5-4.5 10 0"/>', open: '<ellipse cx="30" cy="19.5" rx="3" ry="3.6" fill="currentColor" stroke="none"/>', yell: '<path d="M25 17h10l-2 6h-6z" fill="currentColor" stroke="none"/>', smirk: '<path d="M26 19.5q5 2.5 9-2.5"/>', wavy: '<path d="M25 19.5q1.7-2 3.3 0t3.4 0t3.3 0"/>' };
const D_LEGS = { stand: 'M30 58L20 88M30 58L40 88', run: 'M30 58L18 74L10 86M30 58L42 72L52 66', sit: 'M30 58L48 58L48 86M30 58L44 62L44 86', dance: 'M30 58L18 86M30 58L46 70L56 64', wide: 'M30 58L16 88M30 58L44 88', weak: 'M30 60L25 88M30 60L35 88' };
const D_POSE = {
    stand: { eyes: 'dot', mouth: 'flat', arms: 'M30 34L18 52M30 34L42 52' },
    point: { eyes: 'dot', mouth: 'flat', arms: 'M30 34L18 52M30 34L58 28', extra: '<path d="M54 25l4 3l-4 2" stroke-width="2"/>' },
    facepalm: { eyes: 'closed', mouth: 'frown', arms: 'M30 34L18 52M30 34L42 40L34 12', extra: '<ellipse cx="33.5" cy="11" rx="4.5" ry="3" class="dd-f"/>' },
    shrug: { eyes: 'half', mouth: 'wavy', arms: 'M30 34L16 32L12 22M30 34L44 32L48 22', extra: '<path d="M22 6.5l5 1M38 6.5l-5 1" stroke-width="1.8"/>' },
    cry: { eyes: 'sad', mouth: 'frown', arms: 'M30 34L20 52M30 34L40 52', extra: '<path d="M25 15v8M35 15v10" stroke="#3b9cff" stroke-width="2.4"/>' },
    rage: { eyes: 'angry', mouth: 'yell', arms: 'M30 34L14 26M30 34L46 26', extra: '<circle cx="14" cy="25" r="3" fill="currentColor" stroke="none"/><circle cx="46" cy="25" r="3" fill="currentColor" stroke="none"/><path d="M8 4l4 4M52 4l-4 4M30 -1v4" stroke="#e33" stroke-width="2"/>', head: '#ffd2d2' },
    happy: { eyes: 'closed', mouth: 'grin', arms: 'M30 34L14 18M30 34L46 18' },
    think: { eyes: 'dot', mouth: 'flat', arms: 'M30 34L18 52M30 34L42 42L33 22', extra: '<circle cx="46" cy="6" r="2.4"/><circle cx="52" cy="0" r="3.4"/>' },
    run: { eyes: 'big', mouth: 'open', arms: 'M30 34L16 44M30 34L44 26', legs: 'run', extra: '<path d="M2 50h8M0 58h8M4 66h7" stroke-width="2"/>', lean: 8 },
    sit: { eyes: 'dot', mouth: 'flat', arms: 'M30 34L44 46M30 34L40 50', legs: 'sit', extra: '<path d="M16 60h36M20 60v28M48 60v28" stroke-width="2.4"/>' },
    read: { eyes: 'dot', mouth: 'flat', arms: 'M30 34L38 46M30 34L46 46', extra: '<rect x="35" y="38" width="16" height="12" rx="1" class="dd-f"/><path d="M43 38v12"/>' },
    buff: { eyes: 'angry', mouth: 'smirk', arms: 'M30 32L12 34L10 20M30 32L48 34L50 20', extra: '<circle cx="15" cy="27" r="4.5" class="dd-f"/><circle cx="45" cy="27" r="4.5" class="dd-f"/><path d="M20 28h20l-4 30h-12z" class="dd-f" stroke-width="3"/>', legs: 'wide', width: 4.5 },
    weak: { eyes: 'sad', mouth: 'wavy', arms: 'M30 36L23 60M30 36L37 60', legs: 'weak', bodyPath: 'M30 25q-4 18 0 35', width: 2.2 },
    smug: { eyes: 'half', mouth: 'smirk', arms: 'M22 40L40 46M38 40L20 46M30 34L22 40M30 34L38 40' },
    wave: { eyes: 'dot', mouth: 'smile', arms: 'M30 34L18 52M30 34L46 16', extra: '<path d="M50 10q3 3 0 6M54 7q4 5 0 10" stroke-width="1.8"/>' },
    dance: { eyes: 'closed', mouth: 'smile', arms: 'M30 34L12 22M30 34L46 46', legs: 'dance', extra: '<path d="M50 6l2-4l2 4M8 40l2-4l2 4" stroke-width="1.6"/>' },
    sleep: { eyes: 'closed', mouth: 'flat', arms: 'M30 34L22 54M30 34L38 54', extra: '<text x="42" y="8" font-size="10" font-family="Arial" font-weight="700" fill="currentColor" stroke="none">z</text><text x="50" y="0" font-size="13" font-family="Arial" font-weight="700" fill="currentColor" stroke="none">Z</text>' },
    scared: { eyes: 'big', mouth: 'open', arms: 'M30 34L16 20M30 34L44 20', extra: '<path d="M42 5q3 4 0 6q-3-2 0-6z" fill="#7cc4ff" stroke="none"/>', legs: 'wide' },
    love: { eyes: 'heart', mouth: 'smile', arms: 'M30 34L14 40M30 34L46 40', extra: '<path d="M50 4l-2.6-2.6a1.6 1.6 0 0 1 2.6-1.8a1.6 1.6 0 0 1 2.6 1.8z" fill="#e8336a" stroke="none"/>' },
    cool: { eyes: 'shades', mouth: 'smirk', arms: 'M22 40L40 46M38 40L20 46M30 34L22 40M30 34L38 40' },
};
// ---------- Шаблоны-реакции вместо палочных человечков ----------
export function doodle(pose, cls = '', seed = 0, img = '') {
    const id = (img && Object.hasOwn(MEME_TPL_SIZE, img)) ? img : poseTemplateOf(pose, seed);
    return tplArt(id, `iw-mtpl-pose${cls ? ' ' + cls : ''}`);
}
// «Свой формат»: мем собран моделью из блоков (до 4 блоков и 1 картинки)
function memeFree(m) {
    const seed = Number(m.at) || 7;
    const b = (m.blocks || []).map(x => {
        if (x.t === 'text') {
            const sz = ['s', 'm', 'l', 'xl'].includes(x.size) ? x.size : 'm';
            return `<div class="iw-mfr-text iw-mfr-${sz}" style="text-align:${x.align === 'left' ? 'left' : 'center'}">${ce(x.text)}</div>`;
        }
        if (x.t === 'draw') return `<div class="iw-mfr-draw">${doodle(x.pose || 'stand', '', seed, x.img || '')}${x.label ? `<span>${ce(x.label)}</span>` : ''}</div>`;
        if (x.t === 'emoji') return `<div class="iw-mfr-emoji" aria-hidden="true">${esc(x.emoji)}</div>`;
        if (x.t === 'row') return `<div class="iw-mfr-row">${x.items.map(it => `<div class="iw-mfr-item">${it.emoji ? `<em aria-hidden="true">${esc(it.emoji)}</em>` : ''}${it.label ? `<span>${ce(it.label)}</span>` : ''}</div>`).join('')}</div>`;
        if (x.t === 'bubble') return `<div class="iw-mfr-bubble">${x.who ? `<b>${esc(x.who)}</b>` : ''}<span>${ce(x.text)}</span></div>`;
        if (x.t === 'list') return `<ul class="iw-mfr-list">${x.items.map(i => `<li>${ce(i)}</li>`).join('')}</ul>`;
        if (x.t === 'bar') {
            const val = pct(x.val);
            return `<div class="iw-mfr-bar"><span>${ce(x.label || '')}</span><i><u style="width:${val}%"></u></i><b>${val}%</b></div>`;
        }
        if (x.t === 'stamp') return `<div class="iw-mfr-stamp"><span>${esc(x.text)}</span></div>`;
        if (x.t === 'divider') return '<hr class="iw-mfr-hr">';
        return '';
    }).join('');
    return `<div class="iw-meme-free iw-mfr-bg-${esc(m.bg || 'white')} iw-mfr-f-${esc(m.font || 'bold')}">${b}</div>`;
}
export function memeBody(m, { drawing = false } = {}) {
    const f = m.format || 'macro';
    const L = m.lines || [];
    const pick = (i, d) => (L[i] && L[i].text) || d;
    if (f === 'demotivator') return `<div class="iw-meme-demo">${memePic(m, drawing)}<div class="iw-md-title">${ce(m.title || m.top || '')}</div>${m.text || m.bottom ? `<div class="iw-md-sub">${ce(m.text || m.bottom)}</div>` : ''}</div>`;
    if (f === 'macro' || f === 'pov') {
        const { mood } = memeSceneOf(m);
        const tplId = pickReactionTemplate(m, mood);
        const lineFmt = l => (l && l.text ? (l.who ? `${l.who}: ${l.text}` : l.text) : '');
        let topTxt = m.top || (f === 'pov' ? (m.text || m.title || '') : (m.title || (!m.bottom && !L.length ? m.text : '') || ''));
        let botTxt = m.bottom || (m.top || m.title ? (f === 'macro' ? (m.text || '') : '') : '');
        if (!topTxt && !botTxt && L.length) {
            if (L.length === 1) botTxt = lineFmt(L[0]);
            else { topTxt = lineFmt(L[0]); botTxt = L.slice(1).map(lineFmt).filter(Boolean).join(' · '); }
        }
        return `<div class="iw-meme-macro iw-mtpl-macro${drawing ? ' iw-meme-drawing' : ''}">${topTxt || f === 'pov' ? `<div class="iw-mm-top iw-mtpl-bar iw-mtpl-top">${ce(topTxt)}</div>` : ''}<div class="iw-mm-stage iw-mtpl-stage">${tplArt(tplId)}</div>${botTxt ? `<div class="iw-mm-bot iw-mtpl-bar iw-mtpl-bot">${ce(botTxt)}</div>` : ''}</div>`;
    }
    if (f === 'when' || f === 'reaction') return `<div class="iw-meme-when"><div class="iw-mw-cap">${ce(m.top || m.text || m.title || '')}</div>${memePic(m, drawing)}${m.bottom ? `<div class="iw-mw-cap iw-mw-bot">${ce(m.bottom)}</div>` : ''}</div>`;
    if (f === 'nature') return `<div class="iw-meme-nature">${memePic(m, drawing)}<div class="iw-mn-sub">${ce(m.text || m.top || m.title || '')}</div></div>`;
    if (f === 'trailer') return `<div class="iw-meme-trailer">${memePic(m, drawing)}<div class="iw-mt-voice">${ce(m.text || m.top || '')}</div>${m.title ? `<div class="iw-mt-name">${esc(m.title)}</div>` : ''}<div class="iw-mt-soon">Скоро в кино</div></div>`;
    if (f === 'quote') return `<div class="iw-meme-quote">${memePic(m, drawing)}<div class="iw-mq-box"><div class="iw-mq-text">«${esc(String(m.text || m.top || m.title || '').replace(/^[«"]|[»"]$/g, ''))}»</div>${m.who ? `<div class="iw-mq-who">— ${esc(m.who)}</div>` : ''}</div></div>`;
    if (f === 'compare') return `<div class="iw-mtpl-split iw-mtpl-drake">${L.slice(0, 2).map((l, i) => `<div class="iw-mtpl-srow">${tplArt(i ? 'drake-2' : 'drake-1', 'iw-mtpl-thumb')}<div class="iw-mtpl-stxt">${ce(l.text)}</div></div>`).join('')}</div>`;
    if (Object.hasOwn(PAIR, f)) return `<div class="iw-meme-exp iw-mx-${f}">${L.slice(0, 2).map((l, i) => `<div class="iw-me-col iw-me-${i ? 'real' : 'exp'}"><b>${esc(l.who && f !== 'expect' && l.who.length < 24 ? l.who : PAIR[f][i])}</b><span class="iw-me-emo" aria-hidden="true">${PAIR_EMO[f][i]}</span><span>${ce(stripLbl(l.text, PAIR[f]))}</span></div>`).join('')}</div>`;
    if (f === 'see') return `<div class="iw-meme-see">${m.title ? `<div class="iw-msee-title">${ce(m.title)}</div>` : ''}<div class="iw-msee-grid">${L.slice(0, 4).map((l, i) => `<div class="iw-msee-cell iw-msee-${i}"><b>${esc(l.who || '')}</b><span>${ce(l.text)}</span></div>`).join('')}</div></div>`;
    if (['nobody', 'me', 'doctor', 'mom', 'therapist', 'interview', 'translator', 'friend', 'teacher', 'boss', 'grandma', 'inner', 'faq'].includes(f)) return `<div class="iw-meme-lines iw-ml-${f}">${m.title ? `<div class="iw-ml-title">${ce(m.title)}</div>` : ''}${L.map(l => `<div class="iw-ml-row"><b>${esc(l.who || '')}:</b>${l.text ? ` <span>${ce(l.text)}</span>` : ''}</div>`).join('')}</div>`;
    if (f === 'twotypes') return `<div class="iw-meme-lines iw-ml-twotypes"><div class="iw-ml-title">${ce(m.title || 'Есть два типа людей')}</div>${L.slice(0, 3).map((l, i) => `<div class="iw-ml-row iw-tt-${i}"><span>${ce(l.text)}</span></div>`).join('')}</div>`;
    if (f === 'chat' || f === 'groupchat') {
        const who = [];
        return `<div class="iw-meme-chat${f === 'groupchat' ? ' iw-mch-group' : ''}">${f === 'groupchat' ? `<div class="iw-mch-head"><span aria-hidden="true">👥</span><b>${ce(m.title || 'Общий чат')}</b></div>` : ''}${L.map(l => { let k = who.indexOf(l.who); if (k < 0) { who.push(l.who); k = who.length - 1; } return `<div class="iw-mch iw-mch-${f === 'groupchat' ? `g${k % 4}` : (k % 2 ? 'b' : 'a')}">${l.who ? `<b>${esc(l.who)}</b>` : ''}<span>${ce(l.text)}</span></div>`; }).join('')}</div>`;
    }
    if (f === 'search') return `<div class="iw-meme-search">${m.title ? `<div class="iw-ms-title">${ce(m.title)}</div>` : ''}${L.map(l => `<div class="iw-ms-row"><i aria-hidden="true">🕘</i><span>${esc(l.text)}</span></div>`).join('')}</div>`;
    if (f === 'autocomplete') return `<div class="iw-meme-search iw-ms-auto"><div class="iw-ms-box"><i aria-hidden="true">🔍</i><span>${esc(m.top || m.title || '')}</span></div>${L.map(l => { const t = String(l.text); const q = String(m.top || m.title || ''); const k = q && t.toLowerCase().startsWith(q.toLowerCase()) ? q.length : 0; return `<div class="iw-ms-row"><i aria-hidden="true">🔍</i><span>${esc(t.slice(0, k))}<b>${esc(t.slice(k))}</b></span></div>`; }).join('')}</div>`;
    if (f === 'notifications') return `<div class="iw-meme-lock"><div class="iw-mlk-time">03:47</div>${L.map(l => `<div class="iw-mlk-n"><b>${esc(l.who || 'Сообщение')}</b><span>${ce(l.text)}</span></div>`).join('')}</div>`;
    if (f === 'average' || f === 'vs' || f === 'chad') return `<div class="iw-meme-vs iw-mvs-${f}">${m.title ? `<div class="iw-mvs-title">${ce(m.title)}</div>` : ''}<div class="iw-mvs-row">${L.slice(0, 2).map((l, i) => `<div class="iw-mvs-side iw-mvs-${i ? 'b' : 'a'}"><b>${esc(l.who || (i ? 'Он' : 'Я'))}</b><span class="iw-mvs-emo" aria-hidden="true">${f === 'chad' ? (i ? '🗿' : '🤓') : (f === 'average' ? (i ? '😎' : '😩') : (i ? '🥊' : '🛡️'))}</span><span>${ce(l.text)}</span></div>`).join('<i class="iw-mvs-x" aria-hidden="true">VS</i>')}</div></div>`;
    if (f === 'diary') return `<div class="iw-meme-diary"><div class="iw-mdy-date">${ce(m.title || 'Дорогой дневник')}</div><div class="iw-mdy-text">${ce(m.text || '')}</div>${m.who ? `<div class="iw-mdy-who">${esc(m.who)}</div>` : ''}</div>`;
    if (f === 'certificate') return `<div class="iw-meme-cert"><div class="iw-mct-title">Грамота</div><div class="iw-mct-sub">награждается</div><div class="iw-mct-who">${ce(m.who || m.title || '')}</div><div class="iw-mct-text">${ce(m.text || '')}</div>${m.source ? `<div class="iw-mct-sign">${esc(m.source)}</div>` : ''}<span class="iw-mct-seal" aria-hidden="true">★</span></div>`;
    if (f === 'wanted') return `<div class="iw-meme-wanted"><div class="iw-mwt-head">Разыскивается</div>${memePic(m, drawing)}<div class="iw-mwt-name">${ce(m.title || m.who || '')}</div>${m.text ? `<div class="iw-mwt-text">${ce(m.text)}</div>` : ''}${m.bottom ? `<div class="iw-mwt-reward">${ce(m.bottom)}</div>` : ''}</div>`;
    if (f === 'ticket') return `<div class="iw-meme-ticket"><div class="iw-mtk-main"><small>Билет</small><b>${ce(m.title || '')}</b><div class="iw-mtk-rows">${L.map(l => `<span><small>${esc(l.who || '')}</small>${ce(l.text)}</span>`).join('')}</div></div><div class="iw-mtk-stub" aria-hidden="true">№ ${String((Number(m.at) || 7) % 1000).padStart(3, '0')}</div></div>`;
    if (f === 'tiktok') return `<div class="iw-meme-tiktok"><div class="iw-mtt-top">${memePic(m, drawing)}<div class="iw-mtt-side" aria-hidden="true"><span>♥<small>${shortNum(m.likes || 12400)}</small></span><span>💬</span><span>↗</span></div></div><div class="iw-mtt-cap">${m.who ? `<b>${esc(m.who)}</b>` : ''}<span>${tagged(m.text || '')}</span>${m.source ? `<small>${esc(m.source)}</small>` : ''}</div></div>`;
    if (f === 'battery') { const v = pct(m.score ?? 12); return `<div class="iw-meme-battery"><div class="iw-mbat-title">${ce(m.title || 'Заряд')}</div><div class="iw-mbat-cell${v <= 20 ? ' iw-mbat-low' : ''}"><i style="width:${v}%"></i><b>${v}%</b></div>${m.bottom || m.text ? `<div class="iw-mbat-cap">${ce(m.bottom || m.text)}</div>` : ''}</div>`; }
    if (f === 'timeline' || f === 'forecast') return `<div class="iw-meme-timeline iw-mtl-${f}">${m.title ? `<div class="iw-mtl-title">${ce(m.title)}</div>` : ''}${L.map(l => `<div class="iw-mtl-row"><b>${esc(l.who || '')}</b><span>${ce(l.text)}</span></div>`).join('')}</div>`;
    if (f === 'manual') return memeList(m, L, 'manual', (l, i) => `${i + 1}`);
    if (f === 'menu') return `<div class="iw-meme-receipt iw-mr-menu">${m.title ? `<div class="iw-mr-title">${ce(noWidow(m.title))}</div>` : ''}${L.map(l => `<div class="iw-mr-row"><span>${ce(noWidow(l.text))}</span><i aria-hidden="true"></i><b>${esc(noWidow(l.who || ''))}</b></div>`).join('')}${receiptTotalHtml(m.bottom, f)}</div>`;
    if (f === 'top') return memeList(m, L, 'top', (l, i) => `${i + 1}.`);
    if (f === 'redflags') return memeList(m, L, 'red', '🚩');
    if (f === 'greenflags') return memeList(m, L, 'green', '💚');
    if (f === 'rules') return memeList(m, L, 'rules', (l, i) => `${i + 1}.`);
    if (f === 'signs') return memeList(m, L, 'signs', '•');
    if (f === 'checklist') return memeList(m, L, 'check', l => (l.val ? '☑' : '☐'));
    if (f === 'iceberg') return `<div class="iw-meme-ice">${m.title ? `<div class="iw-mice-title">${ce(m.title)}</div>` : ''}${L.map((l, i) => `<div class="iw-mice-l iw-mice-${Math.min(i, 4)}">${ce(l.text)}</div>`).join('')}</div>`;
    if (f === 'starter') return `<div class="iw-meme-doc iw-mdoc-starter"><div class="iw-mdoc-title">${ce(m.title || 'Стартовый набор')}</div><div class="iw-mst-grid">${L.map(l => `<div class="iw-mst-item">${l.who && l.who.length <= 6 ? `<i aria-hidden="true">${esc(l.who)}</i>` : ''}<span>${ce(l.text)}</span></div>`).join('')}</div></div>`;
    if (f === 'recipe') return `<div class="iw-meme-doc iw-mdoc-recipe"><div class="iw-mdoc-title">${ce(m.title || 'Рецепт')}</div><ul class="iw-mdoc-list">${L.map(l => `<li><i>${esc(l.who || '•')}</i><span>${ce(l.text)}</span></li>`).join('')}</ul>${m.bottom ? `<div class="iw-mdoc-foot">${ce(m.bottom)}</div>` : ''}</div>`;
    if (f === 'patch') return `<div class="iw-meme-doc iw-mdoc-patch"><div class="iw-mdoc-title">${ce(m.title || 'Список изменений')}</div><ul class="iw-mdoc-list">${L.map(l => { const w = String(l.who || '+'); const k = /^[−-]/.test(w) ? 'del' : (/^\+/.test(w) ? 'add' : 'fix'); return `<li class="iw-mp-${k}"><i>${esc(w.slice(0, 8))}</i><span>${ce(l.text)}</span></li>`; }).join('')}</ul></div>`;
    if (f === 'receipt' || f === 'priceless') return `<div class="iw-meme-receipt iw-mr-${f}">${m.title ? `<div class="iw-mr-title">${esc(noWidow(m.title))}</div>` : ''}${L.map(l => `<div class="iw-mr-row"><span>${ce(noWidow(l.text))}</span><b>${esc(noWidow(l.who || ''))}</b></div>`).join('')}${receiptTotalHtml(m.bottom, f)}</div>`;
    if (f === 'bingo') return `<div class="iw-meme-bingo">${m.title ? `<div class="iw-mbg-title">${ce(m.title)}</div>` : ''}<div class="iw-mbg-grid">${L.slice(0, 9).map((l, i) => `<div class="iw-mbg-c${l.val ? ' iw-mbg-on' : ''}">${i === 4 && !l.text ? 'СВОБОДНО' : ce(l.text)}</div>`).join('')}</div></div>`;
    if (f === 'align') return `<div class="iw-meme-align">${m.title ? `<div class="iw-mal-title">${ce(m.title)}</div>` : ''}<div class="iw-mal-grid">${L.slice(0, 9).map((l, i) => `<div class="iw-mal-c iw-mal-${i}"><b>${ALIGN[i]}</b><span>${ce(l.text)}</span></div>`).join('')}</div></div>`;
    if (f === 'tier') return `<div class="iw-meme-tier">${m.title ? `<div class="iw-mti-title">${ce(m.title)}</div>` : ''}${L.map((l, i) => `<div class="iw-mti-row"><b class="iw-mti-${esc(String(l.who || 'SABCDF'[i] || 'F').charAt(0).toUpperCase())}">${esc(String(l.who || 'SABCDF'[i] || 'F').slice(0, 3))}</b><span>${ce(l.text)}</span></div>`).join('')}</div>`;
    if (f === 'stats') return `<div class="iw-meme-stats">${m.title ? `<div class="iw-mss-title">${ce(m.title)}</div>` : ''}${L.map(l => { const v = l.val == null ? 50 : (l.val <= 10 ? l.val * 10 : l.val); return `<div class="iw-mss-row"><span>${ce(l.who || l.text)}</span><i><u style="width:${pct(v)}%"></u></i><b>${Math.round(pct(v) / 10)}/10</b></div>`; }).join('')}</div>`;
    if (f === 'meter') { const v = pct(m.score ?? 90); return `<div class="iw-meme-meter"><div class="iw-mmt-title">${ce(m.title || 'Уровень')}</div><div class="iw-mmt-gauge"><i style="--v:${v}"></i><span aria-hidden="true">${esc(m.emoji || '🔥')}</span></div><div class="iw-mmt-val">${v}%</div>${m.bottom || m.text ? `<div class="iw-mmt-cap">${ce(m.bottom || m.text)}</div>` : ''}</div>`; }
    if (f === 'loading') { const v = pct(m.score ?? 3); return `<div class="iw-meme-load"><div class="iw-mld-title">${ce(m.title || 'Загрузка…')}</div><div class="iw-mld-bar"><i style="width:${v}%"></i></div><div class="iw-mld-row"><span>${ce(m.text || '')}</span><b>${v}%</b></div></div>`; }
    if (f === 'poll') return `<div class="iw-meme-poll"><div class="iw-mpl-q">${ce(m.title || m.top || 'Вопрос')}</div>${L.slice(0, 3).map(l => `<div class="iw-mpl-opt"><i style="width:${pct(l.val ?? 50)}%"></i><span>${ce(l.text)}</span><b>${pct(l.val ?? 50)}%</b></div>`).join('')}</div>`;
    if (f === 'error') return `<div class="iw-meme-err"><div class="iw-merr-bar"><span>${esc(m.title || 'Ошибка')}</span><i aria-hidden="true">✕</i></div><div class="iw-merr-body"><span class="iw-merr-ico" aria-hidden="true">⛔</span><span>${ce(m.text || m.top || '')}</span></div><div class="iw-merr-btns">${(L.length ? L.slice(0, 2) : [{ text: 'ОК' }]).map(l => `<span>${esc(l.text)}</span>`).join('')}</div></div>`;
    if (f === 'achievement') return `<div class="iw-meme-ach"><span class="iw-mach-ico" aria-hidden="true">${esc(m.emoji || '🏆')}</span><div><small>Достижение получено</small><b>${ce(m.title || '')}</b>${m.text ? `<span>${ce(m.text)}</span>` : ''}</div></div>`;
    if (f === 'quest') return `<div class="iw-meme-quest"><small>Новое задание</small><b>${ce(m.title || '')}</b>${m.text ? `<p>${ce(m.text)}</p>` : ''}${L.length ? `<div class="iw-mqs-rew">Награда: ${L.map(l => ce(l.text)).join(', ')}</div>` : ''}</div>`;
    if (f === 'notice') return `<div class="iw-meme-notice"><div class="iw-mno-title">${esc(m.title || 'ОБЪЯВЛЕНИЕ')}</div><div class="iw-mno-text">${ce(m.text || '')}</div>${m.bottom ? `<div class="iw-mno-tabs">${Array.from({ length: 6 }, () => `<span>${esc(m.bottom)}</span>`).join('')}</div>` : ''}</div>`;
    if (f === 'sign') return `<div class="iw-meme-sign"><span class="iw-msg-tri" aria-hidden="true">${esc(m.emoji || '⚠️')}</span><b>${esc(m.title || 'ОСТОРОЖНО')}</b>${m.text ? `<span>${ce(m.text)}</span>` : ''}</div>`;
    if (f === 'horoscope') return `<div class="iw-meme-horo"><div class="iw-mho-head"><span aria-hidden="true">${esc(m.emoji || '🔮')}</span><b>${esc(m.who || m.title || 'Гороскоп')}</b><small>на сегодня</small></div><div class="iw-mho-text">${ce(m.text || '')}</div></div>`;
    if (f === 'news') return `<div class="iw-meme-news"><div class="iw-mnw-live"><b>СРОЧНО</b><span>${esc(m.source || 'Новости')}</span></div><div class="iw-mnw-title">${ce(String(m.title || m.top || '').replace(/^срочно\s*[:!.—-]*\s*/i, ''))}</div>${m.text ? `<div class="iw-mnw-text">${ce(m.text)}</div>` : ''}</div>`;
    if (f === 'review') { const n = Math.max(1, Math.min(5, Number(m.score) || 1)); return `<div class="iw-meme-review"><div class="iw-mrv-head"><span class="iw-rp-ava" aria-hidden="true">${esc(String(m.who || '?').charAt(0).toUpperCase())}</span><b>${esc(m.who || 'Покупатель')}</b><span class="iw-mrv-stars" aria-label="${n} из 5">${'★'.repeat(n)}<s>${'★'.repeat(5 - n)}</s></span></div>${m.title ? `<div class="iw-mrv-what">${ce(m.title)}</div>` : ''}<div class="iw-mrv-text">${ce(m.text || '')}</div></div>`; }
    if (f === 'status') return `<div class="iw-meme-status"><span class="iw-rp-ava" aria-hidden="true">${esc(String(m.who || '?').charAt(0).toUpperCase())}</span><div><b>${esc(m.who || '')}</b><span>${ce(m.text || m.title || '')}</span></div></div>`;
    if (f === 'card') return `<div class="iw-meme-card"><div class="iw-mcd-head"><span aria-hidden="true">🪪</span><b>${ce(m.title || 'Паспорт')}</b></div>${L.map(l => `<div class="iw-mcd-row"><small>${esc(l.who || '')}</small><span>${ce(l.text)}</span></div>`).join('')}</div>`;
    if (f === 'dictionary') return `<div class="iw-meme-dict"><b>${esc(m.title || m.top || '')}</b>${m.who ? ` <i>${esc(m.who)}</i>` : ''}<p>${ce(m.text || '')}</p>${m.bottom ? `<p class="iw-mdc-ex">${ce(m.bottom)}</p>` : ''}</div>`;
    if (f === 'formula') return `<div class="iw-meme-formula">${L.map(l => `<span>${ce(l.text)}</span>`).join('<i>+</i>')}<i>=</i><b>${ce(m.bottom || m.text || '?')}</b></div>`;
    if (f === 'brain') return `<div class="iw-mtpl-split iw-mtpl-brain">${L.slice(0, 4).map((l, i) => `<div class="iw-mtpl-srow iw-mtpl-srev"><div class="iw-mtpl-stxt">${ce(l.text)}</div>${tplArt(`gb-${Math.min(i + 1, 4)}`, 'iw-mtpl-thumb')}</div>`).join('')}</div>`;
    if (f === 'buttons') return tplStage('ds', [
        { x: 8.5, y: 10.2, w: 30, h: 11.8, rot: -13, kind: 'ink', text: pick(0, ''), maxCqi: 4.1, minCqi: 2.2 },
        { x: 43.5, y: 6.8, w: 26.5, h: 10.8, rot: -13, kind: 'ink', text: pick(1, ''), maxCqi: 4.0, minCqi: 2.1 },
        ...(m.who ? [{ x: 8, y: 85, w: 84, h: 12, kind: 'stroke', text: m.who, who: m.who, showAva: true, maxCqi: 4.4, minCqi: 2.5 }] : []),
    ], { cls: 'iw-mtpl-buttons' });
    if (f === 'tweet') return `<div class="iw-rumor-post iw-meme-tweet"><div class="iw-rp-head"><span class="iw-rp-ava" aria-hidden="true">${esc(String(m.who || m.source || '?').replace(/^@/, '').charAt(0).toUpperCase())}</span><span class="iw-rp-names"><b>${esc(m.who || m.source || 'аноним')}</b>${m.source && m.source !== m.who ? `<span>${esc(m.source)}</span>` : ''}</span></div><div class="iw-rp-text">${tagged(m.text || '')}</div>${m.likes || m.reposts ? `<div class="iw-rp-foot">${m.reposts ? `<span>${icon('rotate')}${shortNum(m.reposts)}</span>` : ''}${m.likes ? `<span>${icon('heart')}${shortNum(m.likes)}</span>` : ''}</div>` : ''}</div>`;
    // ----- нарисованные форматы -----
    if (f === 'stick') {
        const sLines = L.slice(0, 2);
        return `<div class="iw-meme-stick">${m.title ? `<div class="iw-mst-title">${ce(m.title)}</div>` : ''}<div class="iw-mst-row iw-mst-n${sLines.length}">${sLines.map((l, i) => {
            const tplId = (l.img && l.img !== 'boofriend' && l.img !== 'persian' && Object.hasOwn(MEME_TPL_SIZE, l.img)) ? l.img : poseTemplateOf(l.pose || (i ? 'facepalm' : 'stand'), (Number(m.at) || 7) + i * 5);
            return `<div class="iw-mst-cell"><div class="iw-mst-say">${l.who ? `<b>${esc(l.who)}:</b> ` : ''}<span>${ce(l.text)}</span></div>${tplArt(tplId, 'iw-mtpl-cellart')}</div>`;
        }).join('')}</div></div>`;
    }
    if (f === 'bellcurve') return tplStage('midwit', [
        { x: 2, y: 31, w: 28, h: 25, kind: 'ink', text: pick(0, ''), maxCqi: 3.6, minCqi: 1.9 },
        { x: 29, y: 1.5, w: 42, h: 17, kind: 'ink', text: pick(1, ''), maxCqi: 3.6, minCqi: 1.9 },
        { x: 70, y: 26, w: 28, h: 25, kind: 'ink', text: pick(2, ''), maxCqi: 3.6, minCqi: 1.9 },
    ], { cls: 'iw-mtpl-midwit', head: m.title ? ce(m.title) : '' });
    if (f === 'trolley') return `<div class="iw-meme-trolley">${m.title ? `<div class="iw-mtr-title">${ce(m.title)}</div>` : ''}<div class="iw-mtr-fork"><svg viewBox="0 0 170 110" aria-hidden="true"><path d="M8 55H88L164 20M88 55L164 90" stroke="#555" stroke-width="5" fill="none"/><path d="M8 61H86M92 61L164 96M92 49L164 14" stroke="#999" stroke-width="2" fill="none"/><rect x="16" y="39" width="34" height="18" rx="3" fill="#c0392b"/><circle cx="24" cy="59" r="4" fill="#333"/><circle cx="42" cy="59" r="4" fill="#333"/><path d="M82 35l12 20" stroke="#333" stroke-width="3"/><circle cx="82" cy="33" r="4" fill="#e74c3c"/></svg><div class="iw-mtr-tracks"><div class="iw-mtr-up">${ce(pick(0, ''))}</div><div class="iw-mtr-down">${ce(pick(1, ''))}</div></div></div>${m.who ? `<div class="iw-mtr-who"><span><b>У рычага:</b> ${ce(m.who)}</span></div>` : ''}</div>`;
    if (f === 'exit') return tplStage('exit', [
        { x: 23, y: 16, w: 17, h: 22, kind: 'hwy', text: `${pick(0, 'прямо')}`, maxCqi: 3.4, minCqi: 1.8 },
        { x: 51.5, y: 16, w: 23.5, h: 22, kind: 'hwy', text: `${pick(1, 'съезд')}`, maxCqi: 3.4, minCqi: 1.8 },
        ...(m.who ? [{ x: 24, y: 62, w: 52, h: 13, kind: 'stroke', text: m.who, who: m.who, showAva: true, maxCqi: 4.0, minCqi: 2.2 }] : []),
    ], { cls: 'iw-mtpl-exit' });
    if (f === 'pie') {
        const valOf = l => (Number.isFinite(l && l.val) ? l.val : Math.round(100 / L.length));
        const tot = L.slice(0, 5).reduce((a, l) => a + valOf(l), 0) || 100;
        const cols = ['#ff6b6b', '#ffd166', '#4ecdc4', '#5c7cfa', '#c084fc'];
        let acc = 0;
        const stops = L.slice(0, 5).map((l, i) => { const a0 = acc; acc += valOf(l) / tot * 100; return `${cols[i]} ${a0}% ${acc}%`; }).join(', ');
        return `<div class="iw-meme-pie">${m.title ? `<div class="iw-mpi-title">${ce(m.title)}</div>` : ''}<div class="iw-mpi-body"><span class="iw-mpi-disc" style="background:conic-gradient(${stops})" aria-hidden="true"></span><ul>${L.slice(0, 5).map((l, i) => `<li><i style="background:${cols[i]}"></i><span>${ce(l.text)}</span>${Number.isFinite(l.val) ? `<b>${l.val}%</b>` : ''}</li>`).join('')}</ul></div></div>`;
    }
    if (f === 'venn') return `<div class="iw-meme-venn">${m.title ? `<div class="iw-mvn-title">${ce(m.title)}</div>` : ''}<div class="iw-mvn-stage"><svg class="iw-mvn-svg" viewBox="0 0 320 156" aria-hidden="true"><circle cx="110" cy="74" r="66" fill="rgba(255,107,107,.22)" stroke="#f06565" stroke-width="2.2"/><circle cx="210" cy="74" r="66" fill="rgba(92,124,250,.22)" stroke="#5c7cfa" stroke-width="2.2"/><path d="M 160 30.8 A 66 66 0 0 1 160 117.2 A 66 66 0 0 1 160 30.8 Z" fill="rgba(132,94,247,.36)" stroke="#7950f2" stroke-width="2.2"/>${m.text ? '<circle cx="160" cy="74" r="3.4" fill="#5f3dc4"/><line x1="160" y1="78" x2="160" y2="148" stroke="#7950f2" stroke-width="2" stroke-linecap="round"/><path d="M155 142l5 6 5-6" fill="none" stroke="#7950f2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</svg><div class="iw-mvn-a"><span>${ce(pick(0, ''))}</span></div><div class="iw-mvn-b"><span>${ce(pick(1, ''))}</span></div></div>${m.text ? `<div class="iw-mvn-mid"><small>На пересечении</small><b>${ce(m.text)}</b></div>` : ''}</div>`;
    if (f === 'graph') {
        const pts = L.slice(0, 5); const n = pts.length;
        const xy = pts.map((l, i) => [20 + i * (260 / Math.max(1, n - 1)), 100 - (Number.isFinite(l.val) ? l.val : 50) * 0.85]);
        const up = n > 1 && xy[n - 1][1] < xy[0][1];
        const col = up ? '#1db954' : '#e63946';
        const compactAxis = n <= 3 && pts.every(l => {
            const s = String((l && l.text) || '').trim();
            return s.length <= 14 && s.split(/\s+/).every(w => w.length <= 9);
        });
        const vb = compactAxis ? '0 0 300 120' : '0 0 300 128';
        const ticks = compactAxis ? '' : xy.map((p, i) => `<text x="${p[0]}" y="122" text-anchor="middle" font-size="10.5" font-weight="800" fill="#555">${i + 1}</text>`).join('');
        const labels = compactAxis
            ? `<div class="iw-mgr-labels" style="--n:${n}">${pts.map(l => `<span>${ce(l.text)}</span>`).join('')}</div>`
            : `<ol class="iw-mgr-legend">${pts.map((l, i) => `<li><b>${i + 1}</b><span>${ce(noWidow(l.text))}</span></li>`).join('')}</ol>`;
        return `<div class="iw-meme-graph">${m.title ? `<div class="iw-mgr-title">${ce(m.title)}</div>` : ''}<svg viewBox="${vb}" aria-hidden="true"><path d="M14 4V106H296" stroke="#888" stroke-width="2" fill="none"/><polyline points="${xy.map(p => p.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${xy.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#fff" stroke="${col}" stroke-width="2.5"/>`).join('')}${ticks}</svg>${labels}${m.who ? `<div class="iw-mgr-axis">${ce(m.who)}</div>` : ''}</div>`;
    }
    if (f === 'captcha') return `<div class="iw-meme-captcha"><div class="iw-mcp-head">${ce(m.title || 'Выберите все изображения')}<small>Если их нет, нажмите «Пропустить»</small></div><div class="iw-mcp-grid">${L.slice(0, 9).map((l, i) => `<span class="iw-mcp-cell${l.val ? ' iw-on' : ''}"><em aria-hidden="true">${esc([...(m.emoji || '')][i % Math.max(1, [...(m.emoji || '')].length)] || '▦')}</em>${ce(l.text)}</span>`).join('')}</div><div class="iw-mcp-foot"><span>↻ 🎧 ⓘ</span><b>ПОДТВЕРДИТЬ</b></div></div>`;
    if (f === 'rpg') return `<div class="iw-meme-rpg"><div class="iw-mrp-box"><span class="iw-mrp-ava" aria-hidden="true">${esc(m.emoji || '🙂')}</span><div><b>${esc(m.who || '???')}</b><p>${ce(m.text || '')}</p></div></div>${L.length ? `<ul class="iw-mrp-opts">${L.slice(0, 3).map((l, i) => `<li>${i === 0 ? '▶ ' : '  '}${ce(l.text)}</li>`).join('')}</ul>` : ''}</div>`;
    if (f === 'sms') return `<div class="iw-meme-sms"><div class="iw-msm-phone"><div class="iw-msm-screen"><div class="iw-msm-top"><span>▮▮▮▯</span><span>${esc(m.bottom || '23:47')}</span><span>▭</span></div><div class="iw-msm-from">✉ ${esc(m.who || 'Номер скрыт')}</div><div class="iw-msm-text">${esc(m.text || m.top || '')}</div><div class="iw-msm-keys"><span>Ответ</span><span>Назад</span></div></div></div></div>`;
    if (f === 'tombstone') return `<div class="iw-meme-grave"><div class="iw-mgv-stone"><span class="iw-mgv-rip">R.I.P.</span><b>${ce(m.title || m.top || '')}</b>${m.text ? `<small>${ce(m.text)}</small>` : ''}</div><div class="iw-mgv-grass" aria-hidden="true"></div></div>`;
    if (f === 'tearoff') return `<div class="iw-meme-tear"><div class="iw-mte-sheet"><b>${ce(m.title || 'ОБЪЯВЛЕНИЕ')}</b><p>${ce(m.text || '')}</p></div><div class="iw-mte-tabs">${L.slice(0, 6).map((l, i) => `<span class="${i === 1 ? 'iw-gone' : ''}">${esc(l.text)}</span>`).join('')}</div></div>`;
    if (f === 'homework') return `<div class="iw-meme-hw"><div class="iw-mhw-task"><b>${ce(m.title || 'Задача №1')}</b> ${ce(m.text || '')}</div>${m.bottom ? `<div class="iw-mhw-ans"><span>Решение:</span> ${ce(m.bottom)}</div>` : ''}${m.who ? `<span class="iw-mhw-mark">${esc(m.who)}</span>` : ''}</div>`;
    if (f === 'mock') { const mk = String(m.text || m.top || '').split('').map((c, i) => (i % 2 ? c.toLocaleUpperCase('ru') : c.toLocaleLowerCase('ru'))).join(''); return `<div class="iw-mtpl-card iw-mtpl-mock">${m.top ? `<div class="iw-mtpl-head"><b>${esc(m.who || 'Он')}:</b> ${ce(m.top)}</div>` : ''}${tplArt('spongebob')}<div class="iw-mtpl-bar iw-mtpl-bot">${esc(mk)}</div></div>`; }
    if (f === 'isthis') return tplStage('pigeon', [
        ...(m.who ? [{ x: 10, y: 12, w: 36, h: 12, kind: 'stroke', text: m.who, who: m.who, showAva: true, maxCqi: 3.9, minCqi: 2.1 }] : []),
        ...(m.top ? [{ x: 64, y: 3, w: 33, h: 12, kind: 'stroke', text: m.top, maxCqi: 3.8, minCqi: 2.0 }] : []),
        { x: 5, y: 78, w: 90, h: 18, kind: 'yellow', text: m.text || 'Это что, мем?', maxCqi: 4.6, minCqi: 2.5 },
    ], { cls: 'iw-mtpl-pigeon' });
    if (f === 'shrug') return `<div class="iw-mtpl-card iw-mtpl-shrug">${m.top ? `<div class="iw-mtpl-head">${ce(m.top)}</div>` : ''}${tplArt((Math.abs(Number(m.at) || 0) % 2) ? 'chillguy' : 'khaby-lame')}${m.text ? `<div class="iw-mtpl-bar iw-mtpl-bot">${ce(m.text)}</div>` : ''}</div>`;
    if (f === 'facepalm') return `<div class="iw-mtpl-card iw-mtpl-facepalm">${m.top || m.text ? `<div class="iw-mtpl-head">${ce(m.top || m.text)}</div>` : ''}${tplArt('facepalm')}${m.who ? `<div class="iw-mtpl-foot">— ${esc(m.who)}</div>` : ''}</div>`;
    if (f === 'buff') return tplStage('buff-doge', [
        { x: 2, y: 73, w: 46, h: 24, kind: 'ink', text: `${(L[0] && L[0].who) ? `${L[0].who}: ` : ''}${pick(0, '')}`, maxCqi: 4.0, minCqi: 2.1 },
        { x: 52, y: 73, w: 46, h: 24, kind: 'ink', text: `${(L[1] && L[1].who) ? `${L[1].who}: ` : ''}${pick(1, '')}`, maxCqi: 4.0, minCqi: 2.1 },
    ], { cls: 'iw-mtpl-buff' });
    if (f === 'map') return `<div class="iw-meme-map">${m.title ? `<div class="iw-mmp-title">${ce(m.title)}</div>` : ''}<div class="iw-mmp-land iw-mmp-n${Math.min(L.length, 6)}">${L.slice(0, 6).map((l, i) => `<span class="iw-mmp-r iw-mmp-r${i}">${ce(l.text)}</span>`).join('')}</div></div>`;
    if (f === 'week') return `<div class="iw-meme-week">${m.title ? `<div class="iw-mwk-title">${ce(m.title)}</div>` : ''}<ul>${L.slice(0, 7).map((l, i, a) => `<li class="${i === a.length - 1 ? 'iw-last' : ''}"><b>${esc(l.who || ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i])}</b><span>${ce(l.text)}</span></li>`).join('')}</ul></div>`;
    if (f === 'wikihow') {
        const howImg = (m.img && Object.hasOwn(MEME_TPL_SIZE, m.img) && m.img)
            || L.map(l => l && l.img).find(id => id && Object.hasOwn(MEME_TPL_SIZE, id))
            || (L[2] && L[2].pose ? poseTemplateOf(L[2].pose, Number(m.at) || 7) : pickReactionTemplate(m, memeSceneOf(m).mood));
        return `<div class="iw-meme-how"><div class="iw-mhow-title">${ce(m.title || 'Как сделать всё за 3 шага')}</div><div class="iw-mhow-hero"><div class="iw-mhow-pic">${tplArt(howImg, 'iw-mtpl-cellart')}</div></div><div class="iw-mhow-steps">${L.slice(0, 3).map((l, i) => `<div class="iw-mhow-step"><b>${i + 1}</b><span>${ce(l.text)}</span></div>`).join('')}</div></div>`;
    }
    if (f === 'scroll') return tplStage('scroll', [
        { x: 18.2, y: 56.8, w: 18.6, h: 25, kind: 'ink', text: m.text || '', maxCqi: 3.9, minCqi: 2.1 },
        ...(m.who ? [{ x: 51, y: 84, w: 46, h: 12, kind: 'tag', text: m.who, who: m.who, showAva: true, maxCqi: 3.6 }] : []),
    ], { cls: 'iw-mtpl-scroll' });
    if (f === 'dating') return `<div class="iw-meme-dating"><div class="iw-mdt-photo" aria-hidden="true">${esc(m.emoji || '🙂')}</div><div class="iw-mdt-info"><b>${esc(m.who || 'Кто-то, 27')}</b><span>${ce(m.text || '')}</span>${L.length ? `<div class="iw-mdt-tags">${L.slice(0, 4).map(l => `<i>${esc(l.text)}</i>`).join('')}</div>` : ''}</div><div class="iw-mdt-btns" aria-hidden="true"><span>✕</span><span>★</span><span>♥</span></div></div>`;
    if (f === 'sale') { const sc = Math.max(1, Math.min(5, Math.round(Number(m.score) || 4))); return `<div class="iw-meme-sale"><div class="iw-msl-pic" aria-hidden="true">${esc(m.emoji || '📦')}</div><div class="iw-msl-info"><b class="iw-msl-price">${esc(m.who || '999 ₽')}</b><span class="iw-msl-name">${ce(m.title || '')}</span><span class="iw-msl-stars">${'★'.repeat(sc)}${'☆'.repeat(5 - sc)} <small>${L.length || 12} ${plural(L.length || 12, 'отзыв', 'отзыва', 'отзывов')}</small></span>${m.text ? `<p>${ce(m.text)}</p>` : ''}${L.length ? L.slice(0, 2).map(l => `<q>${ce(l.text)}</q>`).join('') : ''}<span class="iw-msl-buy">В корзину</span></div></div>`; }
    if (f === 'playlist') return `<div class="iw-meme-playlist"><div class="iw-mpl-head"><span class="iw-mpl-cover" aria-hidden="true">${esc(m.emoji || '♫')}</span><div><small>ПЛЕЙЛИСТ</small><b>${ce(m.title || 'Без названия')}</b></div></div><ol>${L.slice(0, 6).map((l, i) => `<li><span>${ce(l.text)}</span><small>${esc(l.who || '')}</small><i>${2 + (i * 7) % 3}:${String(10 + (i * 23) % 49).padStart(2, '0')}</i></li>`).join('')}</ol></div>`;
    if (f === 'wrapped') return `<div class="iw-meme-wrapped"><div class="iw-mwr-title">${ce(m.title || 'Итоги года')}</div>${L.slice(0, 4).map((l, i) => `<div class="iw-mwr-card iw-mwr-${i}"><b>${esc(l.who || '')}</b><span>${ce(l.text)}</span></div>`).join('')}</div>`;
    if (f === 'free') return memeFree(m);
    if (f === 'comic') return `<div class="iw-meme-comic">${m.title ? `<div class="iw-mcm-title">${ce(m.title)}</div>` : ''}<div class="iw-mcm-grid iw-mcm-n${Math.min(L.length, 4)}">${L.slice(0, 4).map(l => `<div class="iw-mcm-cell"><span class="iw-mcm-say">${ce(l.text)}</span><span class="iw-mcm-face" aria-hidden="true">${esc(l.who && [...l.who].length <= 4 ? l.who : '😐')}</span></div>`).join('')}</div></div>`;
    if (f === 'bebill') return `<div class="iw-meme-bebill"><span class="iw-mbb-fig" aria-hidden="true"><svg viewBox="0 0 40 80" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"><circle cx="20" cy="12" r="8"/><path d="M20 20v30M20 28L8 40M20 28l12 12M20 50L10 74M20 50l10 24"/><path d="M14 4h12l-2-4h-8z" fill="#111"/></svg></span><div class="iw-mbb-text"><b>${ce(m.title || 'Это он.')}</b>${L.map(l => `<span>${ce(l.text)}</span>`).join('')}${m.bottom ? `<b>${ce(m.bottom)}</b>` : ''}</div></div>`;
    if (f === 'nothing' || f === 'likeif') return `<div class="iw-meme-vkpic iw-mvp-${f}"><div class="iw-mvp-cap">${ce(m.top || m.text || m.title || '')}</div>${memePic(m, drawing)}${m.bottom ? `<div class="iw-mvp-cap iw-mvp-bot">${ce(m.bottom)}</div>` : ''}${f === 'likeif' ? `<div class="iw-mvp-like" aria-hidden="true">♥ Мне нравится</div>` : ''}</div>`;
    if (f === 'meanwhile') {
        const { mood } = memeSceneOf(m);
        return `<div class="iw-meme-meanwhile iw-mtpl-card${drawing ? ' iw-meme-drawing' : ''}">${m.top || m.title ? `<div class="iw-mmw-top iw-mtpl-head">${ce(m.top || m.title)}</div>` : ''}<div class="iw-mm-stage iw-mtpl-stage">${tplArt(pickReactionTemplate(m, mood))}</div>${m.bottom || m.text ? `<div class="iw-mmw-sub iw-mtpl-bar iw-mtpl-bot">${ce(m.bottom || m.text)}</div>` : ''}</div>`;
    }
    if (f === 'rarephoto') return `<div class="iw-meme-rare">${memePic(m, drawing)}<div class="iw-mra-cap">${ce(m.top || m.title || m.text || '')}</div>${m.bottom ? `<div class="iw-mra-sub">${ce(m.bottom)}</div>` : ''}</div>`;
    if (f === 'loveis') return `<div class="iw-meme-loveis"><div class="iw-mli-pic" aria-hidden="true">${esc(m.emoji || '👫')}</div><div class="iw-mli-text"><b>Love is…</b><span>${esc((t => t.charAt(0).toLowerCase() + t.slice(1))(String(m.text || m.top || m.title || '').replace(/^love is/i, '').replace(/^[\s….]+/, '')))}</span></div><span class="iw-mli-no" aria-hidden="true">№ ${String((Math.abs(Number(m.at) || 7) % 900) + 100)}</span></div>`;
    if (f === 'story') { const sc = m.score != null ? m.score : 300 + (Math.abs(Number(m.at) || 7) % 1500); return `<div class="iw-meme-story"><div class="iw-msy-rate" aria-hidden="true"><i>▲</i><b>${shortNum(sc)}</b><i>▼</i></div><div class="iw-msy-main">${m.title ? `<div class="iw-msy-title">${ce(m.title)}</div>` : ''}<div class="iw-msy-text">${ce(m.text || '')}</div>${L.length ? `<div class="iw-msy-tags">${L.slice(0, 4).map(l => `<span>${esc(l.text)}</span>`).join('')}</div>` : ''}</div></div>`; }
    if (f === 'saywithout') return `<div class="iw-meme-say"><div class="iw-msw-q"><span class="iw-rp-ava" aria-hidden="true">?</span><span>${ce(m.title || m.top || '')}</span></div><div class="iw-msw-a"><span class="iw-rp-ava" aria-hidden="true">${esc(String(m.who || '!').charAt(0).toUpperCase())}</span><div>${m.who ? `<b>${esc(m.who)}</b>` : ''}<span>${ce(m.text || m.bottom || '')}</span></div></div></div>`;
    if (f === 'fact') return `<div class="iw-meme-fact"><div class="iw-mft-head"><span aria-hidden="true">${esc(m.emoji || '🧐')}</span><b>${ce(m.title || 'Интересный факт')}</b></div><div class="iw-mft-text">${ce(m.text || m.top || '')}</div></div>`;
    if (f === 'voice') {
        const seed = Math.abs(Number(m.at) || 7);
        const bars = Array.from({ length: 18 }, (_, i) => {
            const h = 24 + ((seed * 13 + i * 29) % 72);
            return `<i class="${i < 7 ? 'on' : ''}" style="height:${h}%"></i>`;
        }).join('');
        return `<div class="iw-meme-voice"><div class="iw-mvc-head"><b>${esc(m.who || 'Голосовое сообщение')}</b><i class="iw-mvc-spd" aria-hidden="true">2×</i></div><div class="iw-mvc-play"><span class="iw-mvc-btn" aria-hidden="true">▶</span><div class="iw-mvc-wave" aria-hidden="true">${bars}</div><span class="iw-mvc-dur">${esc(m.top || '04:38')}</span><span class="iw-mvc-aa" aria-hidden="true">Аа</span></div><div class="iw-mvc-tr"><small>Расшифровка</small><p>${ce(m.text || m.title || (L[0] && L[0].text) || '')}</p></div><div class="iw-mvc-foot">${esc(m.bottom || '03:54 ✓✓')}</div></div>`;
    }
    if (f === 'call') {
        const callAva = memeAvaHtml(m.who, 'iw-mava-fill');
        return `<div class="iw-meme-call"><small class="iw-mcl-sub">${esc(m.top || 'Входящий вызов…')}</small><div class="iw-mcl-ava-ring"><div class="iw-mcl-ava" aria-hidden="true">${callAva || esc(m.emoji || '📞')}</div></div><b class="iw-mcl-who">${ce(m.who || m.title || 'Неизвестный')}</b>${m.text ? `<span class="iw-mcl-note">${ce(m.text)}</span>` : ''}<div class="iw-mcl-btns"><span class="iw-mcl-btn iw-mcl-no"><i aria-hidden="true">✕</i><span>${ce((L[0] && L[0].text) || 'Сбросить')}</span></span><span class="iw-mcl-btn iw-mcl-yes"><i aria-hidden="true">✆</i><span>${ce((L[1] && L[1].text) || m.bottom || 'Ответить')}</span></span></div></div>`;
    }
    if (f === 'mailru') return `<div class="iw-meme-mailru"><div class="iw-mmr-bar"><b>Ответы</b><span>@mail</span><small>Голосование</small></div><div class="iw-mmr-q"><div class="iw-mmr-meta"><span class="iw-mmr-ava" aria-hidden="true">?</span><b>${esc(m.who || 'Ученик (98)')}</b></div><div class="iw-mmr-title">${ce(m.title || m.top || '')}</div></div><div class="iw-mmr-best"><div class="iw-mmr-badge">★ Лучший ответ</div><div class="iw-mmr-src"><b>${esc(m.source || 'Мудрец (14 820)')}</b></div><div class="iw-mmr-ans">${ce(m.text || m.bottom || (L[0] && L[0].text) || '')}</div></div></div>`;
    if (f === 'wiki') return `<div class="iw-meme-wiki"><div class="iw-mwk2-title">${ce(m.title || m.who || 'Википедия')}</div><div class="iw-mwk2-sub">Материал из свободной энциклопедии</div>${m.top ? `<div class="iw-mwk2-hat"><i aria-hidden="true">ⓘ</i><span>${ce(m.top)}</span></div>` : ''}<div class="iw-mwk2-body">${L.length ? `<div class="iw-mwk2-box"><div class="iw-mwk2-bhead">${ce(m.title || m.who || 'Справка')}</div>${L.slice(0, 4).map(l => `<div class="iw-mwk2-row"><small>${esc(l.who || 'Поле')}</small><span>${ce(l.text)}</span></div>`).join('')}</div>` : ''}<p class="iw-mwk2-txt">${ce(m.text || m.bottom || '')} <sup class="iw-mwk2-cite">[источник не указан]</sup></p></div></div>`;
    if (f === 'notes') return `<div class="iw-meme-notes"><div class="iw-mnt-bar"><span>‹ Заметки</span><i aria-hidden="true">⋯</i></div><div class="iw-mnt-time">${esc(m.top || 'Сегодня, 04:12')}</div>${m.title ? `<div class="iw-mnt-title">${ce(m.title)}</div>` : ''}${m.text ? `<div class="iw-mnt-text">${ce(m.text)}</div>` : ''}${L.length ? `<ul class="iw-mnt-list">${L.slice(0, 5).map(l => `<li><i aria-hidden="true">${l.val ? '☑' : '○'}</i><span>${ce(l.text)}</span></li>`).join('')}</ul>` : ''}</div>`;
    if (f === 'rx') {
        const items = L.length ? L.slice(0, 4) : (m.text ? [{ text: m.text }] : []);
        return `<div class="iw-meme-rx"><div class="iw-mrx-head"><span class="iw-mrx-sym" aria-hidden="true">℞</span><div><b>РЕЦЕПТУРНЫЙ БЛАНК</b><small>Пациент: ${esc(m.who || '—')}</small></div></div><div class="iw-mrx-diag"><b>Диагноз:</b> <span>${ce(m.title || m.top || 'Острая нехватка здравого смысла')}</span></div><div class="iw-mrx-body"><b>Rp.:</b><ul>${items.map(l => `<li>${ce(l.text)}</li>`).join('')}</ul></div><div class="iw-mrx-foot">${m.bottom ? `<small>${ce(m.bottom)}</small>` : '<span></span>'}<span class="iw-mrx-stamp">${esc(m.source || 'ЛЕКАРЬ · ПЕЧАТЬ')}</span></div></div>`;
    }
    if (f === 'bestiary') return `<div class="iw-meme-bestiary"><div class="iw-mbs-head"><span class="iw-mbs-ico" aria-hidden="true">${esc(m.emoji || '🐺')}</span><div><small>БЕСТИАРИЙ</small><b>${ce(m.title || m.who || 'Неизвестная тварь')}</b>${m.top ? `<i>${ce(m.top)}</i>` : ''}</div></div>${L.length ? `<div class="iw-mbs-rows">${L.slice(0, 4).map(l => `<div class="iw-mbs-row"><b>${esc(l.who || 'Особенность')}:</b> <span>${ce(l.text)}</span></div>`).join('')}</div>` : ''}${m.text || m.bottom ? `<div class="iw-mbs-tac"><b>Тактика выживания:</b> <span>${ce(m.text || m.bottom)}</span></div>` : ''}</div>`;
    if (f === 'bank') return `<div class="iw-meme-bank"><div class="iw-mbnk-head"><span aria-hidden="true">🏦</span><b>${esc(m.source || 'Банк')}</b><small>только что</small></div><div class="iw-mbnk-sum">${ce(m.title || m.text || '−100% достоинства')}</div>${m.top ? `<div class="iw-mbnk-cat">${ce(m.top)}</div>` : ''}${m.bottom ? `<div class="iw-mbnk-bal">${ce(m.bottom)}</div>` : ''}</div>`;
    if (f === 'polygraph') {
        const rows = L.length ? L.slice(0, 3) : [{ text: m.text || m.title || 'Всё нормально.' }];
        return `<div class="iw-meme-polygraph"><div class="iw-mply-head"><b>ДЕТЕКТОР ЛЖИ</b>${m.who ? `<small>${esc(m.who)}</small>` : ''}</div>${rows.map((l, i) => {
            const isLie = l.val === 1 || (i === rows.length - 1 && rows.length > 1 && l.val !== 0);
            const path = isLie
                ? 'M0 16 L14 15 L24 3 L34 26 L44 2 L56 27 L68 4 L80 25 L92 6 L104 22 L120 14'
                : 'M0 14 Q15 11 30 14 T60 14 T90 14 T120 14';
            return `<div class="iw-mply-row${isLie ? ' iw-mply-lie' : ''}"><span class="iw-mply-say">«${ce(l.text)}»</span><div class="iw-mply-line"><svg viewBox="0 0 120 28" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="${isLie ? '2.4' : '1.8'}" stroke-linejoin="round"/></svg><b>${isLie ? 'ЛОЖЬ' : 'ПРАВДА'}</b></div></div>`;
        }).join('')}</div>`;
    }
    if (f === 'taxi') {
        const stars = Math.max(1, Math.min(5, Math.round(Number(m.score) || 5)));
        return `<div class="iw-meme-taxi"><div class="iw-mtxi-top"><b>${esc(m.top || 'Подача через 3 мин')}</b><i aria-hidden="true"></i></div><div class="iw-mtxi-drv"><span class="iw-mtxi-ava" aria-hidden="true">${esc(m.emoji || '🚕')}</span><div><b>${esc(m.who || 'Водитель')}</b><small>★ ${stars}.0</small></div></div>${m.title || m.text ? `<div class="iw-mtxi-route">${ce(m.title || m.text)}</div>` : ''}${m.bottom ? `<div class="iw-mtxi-note">Пожелание: <span>${ce(m.bottom)}</span></div>` : ''}</div>`;
    }
    if (f === 'wasted') return `<div class="iw-meme-wasted">${m.top ? `<div class="iw-mwst-pre">${ce(m.top)}</div>` : ''}<div class="iw-mwst-band"><b>${esc(m.title || m.text || 'ПОТРАЧЕНО')}</b></div>${m.bottom || (m.title && m.text) ? `<div class="iw-mwst-sub">${ce(m.bottom || m.text)}</div>` : ''}</div>`;
    if (f === 'simsqueue') {
        const items = L.length ? L.slice(0, 4) : [{ text: m.title || 'Сохранять спокойствие' }, { text: m.text || 'Устроить драму' }];
        return `<div class="iw-meme-simsqueue"><div class="iw-msmq-head"><svg viewBox="0 0 18 28" aria-hidden="true"><polygon points="9,1 17,14 9,27 1,14" fill="#4cd964" stroke="#1b5e20" stroke-width="1.6"/></svg><b>${esc(m.who || 'Очередь действий')}</b></div><div class="iw-msmq-list">${items.map((l, i) => `<div class="iw-msmq-row${i === 0 && items.length > 1 ? ' iw-msmq-cancel' : (i === 1 || items.length === 1 ? ' iw-msmq-now' : '')}"><i aria-hidden="true">${i === 0 && items.length > 1 ? '✕' : (i === 1 || items.length === 1 ? '▶' : '•')}</i><span>${ce(l.text)}</span></div>`).join('')}</div>${m.bottom || m.text ? `<div class="iw-msmq-fx">${ce(m.bottom || m.text)}</div>` : ''}</div>`;
    }
    if (f === 'blackbox') {
        const rows = L.length ? L.slice(0, 4) : [{ who: '21:04:01', text: m.text || 'Всё под контролем.' }];
        return `<div class="iw-meme-blackbox"><div class="iw-mbbx-head"><span class="iw-mbbx-rec" aria-hidden="true">● REC</span><b>${esc(m.title || 'БОРТОВОЙ САМОПИСЕЦ')}</b></div><div class="iw-mbbx-list">${rows.map((l, i) => `<div class="iw-mbbx-row"><i>[${esc(l.who || `00:0${i + 1}`)}]</i><span>${ce(l.text)}</span></div>`).join('')}</div><div class="iw-mbbx-end">${esc(m.bottom || '[СИГНАЛ ПОТЕРЯН]')}</div></div>`;
    }
    if (f === 'owl') return `<div class="iw-meme-owl"><span class="iw-mowl-ava" aria-hidden="true">${esc(m.emoji || '🦉')}</span><div class="iw-mowl-body"><div class="iw-mowl-head"><b>${esc(m.who || 'Уроки здравого смысла')}</b><i>🔥 ${esc(m.top || '5 дн.')}</i></div><div class="iw-mowl-txt">${ce(m.text || m.title || 'Мы уже под дверью.')}</div></div></div>`;
    if (f === 'haggle') return `<div class="iw-meme-haggle"><div class="iw-mhgl-lot"><span aria-hidden="true">🏷️</span><b>${ce(m.title || 'Объявление')}</b><i>${esc(m.top || '500 ₽')}</i></div><div class="iw-mhgl-msgs">${L.slice(0, 4).map((l, i) => `<div class="iw-mhgl-msg ${i % 2 ? 'iw-mhgl-b' : 'iw-mhgl-a'}">${l.who ? `<small>${esc(l.who)}</small>` : ''}<span>${ce(l.text)}</span></div>`).join('')}</div></div>`;
    if (f === 'fine') return `<div class="iw-meme-fine"><div class="iw-mfin-bar"><b>ПОСТАНОВЛЕНИЕ</b><span>${esc(m.top || '№ 404')}</span></div><div class="iw-mfin-who">Нарушитель: <b>${esc(m.who || '—')}</b></div><div class="iw-mfin-txt">${ce(m.title || m.text || 'Превышение допустимого уровня драмы')}</div><div class="iw-mfin-pay">К оплате: <b>${ce(m.bottom || 'извинения')}</b></div></div>`;
    if (f === 'credits') return `<div class="iw-meme-credits">${m.top ? `<div class="iw-mcrd-pre">${ce(m.top)}</div>` : ''}<div class="iw-mcrd-screen"><small>DIRECTED BY</small><b>${esc(m.who || m.title || 'КАРМА')}</b>${m.bottom || m.text ? `<span>${ce(m.bottom || m.text)}</span>` : ''}</div></div>`;
    if (f === 'tarot') {
        const cards = L.length ? L.slice(0, 3) : [{ who: m.who || 'Аркан', text: m.text || '' }];
        const names = ['I · Прошлое', 'II · Настоящее', 'III · Итог'];
        const glyphs = ['☽', '★', '☀'];
        return `<div class="iw-meme-tarot">${m.title ? `<div class="iw-mtrt-title">${ce(m.title)}</div>` : ''}<div class="iw-mtrt-grid">${cards.map((l, i) => `<div class="iw-mtrt-card"><small>${names[i] || 'Карта'}</small><i aria-hidden="true">${esc(m.emoji || glyphs[i] || '✦')}</i><b>${ce(l.who || 'Аркан')}</b><span>${ce(l.text)}</span></div>`).join('')}</div></div>`;
    }
    if (f === 'complaint') return `<div class="iw-meme-complaint"><div class="iw-mcmp2-head">КНИГА ЖАЛОБ И ПРЕДЛОЖЕНИЙ</div><div class="iw-mcmp2-body"><p>${ce(m.text || m.title || (L[0] && L[0].text) || '')}</p>${m.who ? `<small>— ${esc(m.who)}</small>` : ''}</div><div class="iw-mcmp2-ans"><b>${esc(m.source || 'Администрация')}:</b> <span>${ce(m.bottom || (L[1] && L[1].text) || 'Принято к сведению.')}</span></div></div>`;
    if (f === 'delivery') {
        const steps = L.length ? L.slice(0, 4) : [{ who: 'В пути', text: m.text || 'Отправление потерялось.' }];
        return `<div class="iw-meme-delivery"><div class="iw-mdlv-head"><span aria-hidden="true">📦</span><b>${ce(m.title || 'Отправление')}</b><i>${esc(m.top || 'В пути')}</i></div><div class="iw-mdlv-steps">${steps.map((l, i, arr) => `<div class="iw-mdlv-step${i === arr.length - 1 ? ' iw-mdlv-stuck' : ''}"><i aria-hidden="true"></i><div><b>${esc(l.who || `Шаг ${i + 1}`)}</b><span>${ce(l.text)}</span></div></div>`).join('')}</div></div>`;
    }
    if (f === 'rating') return `<div class="iw-meme-rating"><div class="iw-mrat-row"><b class="iw-mrat-age">${esc(m.top || '18+')}</b><div>${m.title ? `<div class="iw-mrat-title">${ce(m.title)}</div>` : ''}<div class="iw-mrat-list">${ce(L.length ? L.map(l => l.text).join(', ') : (m.text || 'сцены сомнительных решений'))}</div></div></div></div>`;
    if (f === 'gmaps') {
        const stars = Math.max(1, Math.min(5, Math.round(Number(m.score) || 1)));
        return `<div class="iw-meme-gmaps"><div class="iw-mgmp-map" aria-hidden="true"><svg viewBox="0 0 260 88" preserveAspectRatio="xMidYMid slice"><rect width="260" height="88" fill="#e8efe5"/><path d="M-10 68 L270 18" stroke="#fff" stroke-width="11"/><path d="M50 -6 L112 96" stroke="#fff" stroke-width="7"/><path d="M180 -6 L145 96" stroke="#fff" stroke-width="5"/><rect x="18" y="10" width="44" height="32" rx="4" fill="#d3e6cb"/><rect x="195" y="42" width="52" height="34" rx="4" fill="#cfe2f3"/><path d="M130 56c-9-11-14-19-14-27a14 14 0 1 1 28 0c0 8-5 16-14 27Z" fill="#ea4335" stroke="#fff" stroke-width="2.5"/><circle cx="130" cy="29" r="5" fill="#fff"/></svg></div><div class="iw-mgmp-info"><b>${ce(m.title || 'Место, где всё пошло не по плану')}</b><div class="iw-mgmp-meta"><span class="iw-mgmp-stars">${'★'.repeat(stars)}<s>${'★'.repeat(5 - stars)}</s> ${stars}.0</span><span class="iw-mgmp-st">${esc(m.top || 'Закрыто навсегда')}</span></div>${m.text ? `<p>${ce(m.text)}</p>` : ''}<span class="iw-mgmp-btn">${esc(m.bottom || 'Проложить маршрут подальше')}</span></div></div>`;
    }
    if (f === 'queue') return `<div class="iw-meme-queue"><div class="iw-mque-kicker">ЭЛЕКТРОННАЯ ОЧЕРЕДЬ</div><div class="iw-mque-num">${esc(m.top || 'Д-404')}</div><div class="iw-mque-srv">${ce(m.title || m.text || 'Поговорить без драмы')}</div><div class="iw-mque-meta"><span>Перед вами: <b>${esc(m.who || '87 человек')}</b></span><span>Ожидание: <b>${esc(m.bottom || 'вечность')}</b></span></div></div>`;
    if (f === 'screentime') {
        const cols = ['#5c7cfa', '#ff6b6b', '#f59f00', '#20c997'];
        const rows = L.length ? L.slice(0, 4) : [{ who: 'Накручивание себя', text: '6 ч', val: 65 }, { who: 'Отрицание', text: '3 ч', val: 35 }];
        const tot = rows.reduce((a, l) => a + (Number.isFinite(l.val) && l.val > 0 ? l.val : 25), 0) || 100;
        return `<div class="iw-meme-screentime"><div class="iw-mscr-kicker">ЭКРАННОЕ ВРЕМЯ · ЗА НЕДЕЛЮ</div><div class="iw-mscr-head"><b>${esc(m.title || '9 ч 48 мин')}</b><span>${esc(m.top || '+340% за неделю')}</span></div><div class="iw-mscr-bars" aria-hidden="true">${rows.map((l, i) => `<i style="flex:${Math.max(5, Math.round(((Number.isFinite(l.val) && l.val > 0 ? l.val : 25) / tot) * 100))};background:${cols[i % cols.length]}"></i>`).join('')}</div><div class="iw-mscr-rows">${rows.map((l, i) => `<div class="iw-mscr-row"><i style="background:${cols[i % cols.length]}" aria-hidden="true"></i><span>${ce(l.who || 'Дела')}</span><b>${esc(l.text || '')}</b></div>`).join('')}</div></div>`;
    }
    if (f === 'wizard') {
        const btns = L.length ? L.slice(0, 3) : [{ text: '< Назад' }, { text: 'Далее >' }, { text: 'Отмена' }];
        return `<div class="iw-meme-wizard"><div class="iw-mwiz-bar"><span>${esc(m.title || 'Мастер установки')}</span><i aria-hidden="true">✕</i></div><div class="iw-mwiz-main"><span class="iw-mwiz-side" aria-hidden="true">💿</span><div class="iw-mwiz-body"><p>${ce(m.text || 'Недостаточно свободного места для спокойного разговора.')}</p>${m.bottom ? `<small>${ce(m.bottom)}</small>` : ''}</div></div><div class="iw-mwiz-btns">${btns.map(b => `<span>${esc(b.text)}</span>`).join('')}</div></div>`;
    }
    if (f === 'ingredients') {
        const rows = L.length ? L.slice(0, 5) : [{ who: 'Сарказм', text: '78%' }, { who: 'Сон', text: '0 г' }];
        return `<div class="iw-meme-ingredients"><div class="iw-ming-title">СОСТАВ · ${ce(m.title || 'На 100 г')}</div><div class="iw-ming-rows">${rows.map(l => `<div class="iw-ming-row"><span>${ce(l.who || 'Компонент')}</span><b>${esc(l.text || '')}</b></div>`).join('')}</div>${m.bottom || m.text ? `<div class="iw-ming-warn">${ce(m.bottom || m.text)}</div>` : ''}<div class="iw-ming-code" aria-hidden="true"></div></div>`;
    }
    if (f === 'departures') {
        const rows = L.length ? L.slice(0, 4) : [{ who: 'Кукуха героя', text: 'УЛЕТЕЛА' }, { who: 'План А', text: 'ОТМЕНЁН' }];
        return `<div class="iw-meme-departures"><div class="iw-mdep-head"><span aria-hidden="true">✈</span><b>${esc(m.title || 'ТАБЛО ОТПРАВЛЕНИЯ')}</b></div><div class="iw-mdep-list">${rows.map(l => {
            const bad = /отмен|улет|потеря|нет|пропал|закрыт|опозд|задерж/i.test(String(l.text || ''));
            return `<div class="iw-mdep-row"><span>${esc(l.who || 'Рейс')}</span><b class="${bad ? 'iw-mdep-bad' : 'iw-mdep-ok'}">${esc(l.text || 'ПОСАДКА')}</b></div>`;
        }).join('')}</div></div>`;
    }
    if (f === 'subtitles') {
        const ccTxt = String(m.text || m.bottom || m.title || 'неловкое молчание').replace(/^\[|\]$/g, '');
        return `<div class="iw-meme-subtitles"><div class="iw-msub-frame"><span class="iw-msub-badge" aria-hidden="true">CC</span>${m.top ? `<div class="iw-msub-top">${ce(m.top)}</div>` : ''}<div class="iw-msub-stage iw-mtpl-substage">${tplArt(pickReactionTemplate(m, memeSceneOf(m).mood))}</div><div class="iw-msub-cc">[${esc(ccTxt)}]</div></div></div>`;
    }
    if (f === 'unlock') {
        const stars = Math.max(1, Math.min(5, Math.round(Number(m.score) || 1)));
        return `<div class="iw-meme-unlock"><div class="iw-munl-tag">${esc(m.top || 'НОВЫЙ ПЕРСОНАЖ')}</div><div class="iw-munl-ava" aria-hidden="true">${esc(m.emoji || '✨')}</div><div class="iw-munl-stars" aria-label="${stars} из 5">${'★'.repeat(stars)}<s>${'★'.repeat(5 - stars)}</s></div><b class="iw-munl-name">${ce(m.title || m.who || 'Герой')}</b>${m.text || m.bottom || (L[0] && L[0].text) ? `<div class="iw-munl-pas">Пассивка: <span>${ce(m.text || m.bottom || L[0].text)}</span></div>` : ''}</div>`;
    }
    if (f === 'shazam') return `<div class="iw-meme-shazam"><div class="iw-mshz-rings" aria-hidden="true"><span>S</span></div><small class="iw-mshz-st">${esc(m.top || 'Совпадений не найдено · Похоже на:')}</small><b class="iw-mshz-title">${ce(m.title || m.text || 'Тяжёлое молчание')}</b>${m.who || m.bottom ? `<span class="iw-mshz-who">${esc(m.who || m.bottom)}</span>` : ''}</div>`;
    if (f === 'dsmsg') {
        const likes = m.score != null && Number.isFinite(Number(m.score)) ? Math.max(0, Math.round(Number(m.score))) : 412 + (Math.abs(Number(m.at) || 7) % 900);
        return `<div class="iw-meme-dsmsg"><div class="iw-mdsm-rune" aria-hidden="true"><svg viewBox="0 0 180 18"><path d="M10 9 H170 M40 3 L48 9 L40 15 M90 2 L96 9 L90 16 L84 9 Z M140 3 L132 9 L140 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></div><div class="iw-mdsm-txt">«${ce(m.text || m.title || m.top || 'Впереди неловкость, поэтому попробуй бегство')}»</div><div class="iw-mdsm-foot">Оценили хорошо: <b>${likes}</b></div></div>`;
    }
    if (f === 'bunnydream') {
        return `<div class="iw-meme-bunnydream"><div class="iw-mbun-kicker"><svg class="iw-mbun-ears" viewBox="0 0 28 24" aria-hidden="true"><path d="M9 21c-2.5-6-3.5-15-.5-17 2.4-1.6 4.4 5.5 4.8 14M19 21c2.5-6 3.5-15 .5-17-2.4-1.6-4.4 5.5-4.8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${esc(m.source || 'ТОМ 1 · РАНОБЭ')}</span><i lang="ja" aria-hidden="true">青春ブタ野郎</i></div><div class="iw-mbun-cover"><div class="iw-mbun-top">${ce(m.top || 'Этот глупый свин')}</div><div class="iw-mbun-title">${ce(m.title || 'не понимает мечту девочки-зайки')}</div><div class="iw-mbun-deco" aria-hidden="true"><svg viewBox="0 0 160 22" fill="none"><path d="M12 11h48M100 11h48" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".55"/><path d="M74 19c-2-5-2.5-12-.3-13.5 1.8-1.2 3.3 4 3.6 10.5M86 19c2-5 2.5-12 .3-13.5-1.8-1.2-3.3 4-3.6 10.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="66" cy="11" r="2" fill="currentColor" opacity=".75"/><circle cx="94" cy="11" r="2" fill="currentColor" opacity=".75"/></svg></div></div>${m.text || m.bottom ? `<div class="iw-mbun-obi">${ce(m.text || m.bottom)}</div>` : ''}</div>`;
    }
    if (f === 'sledstvie') {
        return `<div class="iw-meme-sledstvie"><div class="iw-msld-top"><span class="iw-msld-badge">АРХИВ</span><span>${esc(m.top || 'Хроника происшествия')}</span></div><div class="iw-msld-row"><svg class="iw-msld-sil" viewBox="0 0 56 64" fill="none" aria-hidden="true"><ellipse cx="28" cy="17" rx="15" ry="3.2" fill="currentColor"/><path d="M19 16c1.5-8 4-11 9-11s7.5 3 9 11Z" fill="currentColor"/><circle cx="28" cy="24" r="6.5" fill="currentColor"/><path d="M12 61c1.5-16 6.5-26 16-26s14.5 10 16 26Z" fill="currentColor"/><path d="M22 36l6 10 6-10" stroke="#2c241b" stroke-width="2" stroke-linejoin="round"/></svg><div class="iw-msld-voice">«${ce(m.text || 'Никто ещё не догадывался, какая драма разыграется здесь через пять минут…')}»</div></div><div class="iw-msld-sub">${ce(m.title || m.bottom || 'Впрочем, это уже совсем другая история…')}</div></div>`;
    }
    if (f === 'mchs') {
        return `<div class="iw-meme-mchs"><div class="iw-mmchs-stripe" aria-hidden="true"></div><div class="iw-mmchs-head"><svg viewBox="0 0 22 20" fill="none" aria-hidden="true"><path d="M11 2 20.5 18.5H1.5L11 2Z" fill="#1b1408" stroke="#1b1408" stroke-width="1.2" stroke-linejoin="round"/><path d="M11 7v5.5" stroke="#ffcf33" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="15.3" r="1.2" fill="#ffcf33"/></svg><b>${esc(m.source || 'RSCHS · 112')}</b><i>${esc(m.top || 'ЭКСТРЕННО')}</i></div><div class="iw-mmchs-body"><div class="iw-mmchs-title">${ce(m.title || 'Ожидается шквалистый пафос')}</div>${m.text || m.bottom ? `<div class="iw-mmchs-txt">${ce(m.text || m.bottom)}</div>` : ''}</div></div>`;
    }
    if (f === 'gosuslugi') {
        return `<div class="iw-meme-gosuslugi"><div class="iw-mgos-head"><b>ГОС<span>УСЛУГИ</span></b><small>${esc(m.source || 'Канцелярия здравого смысла')}</small></div><div class="iw-mgos-st"><span aria-hidden="true">✕</span><span>${esc(m.top || 'Отказ в предоставлении услуги')}</span></div><div class="iw-mgos-srv">${ce(m.title || 'Заявление на спокойную жизнь')}</div><div class="iw-mgos-why"><b>Причина отказа:</b> <span>${ce(m.text || m.bottom || 'Отсутствует справка о наличии здравого смысла.')}</span></div></div>`;
    }
    if (f === 'pvz') {
        return `<div class="iw-meme-pvz"><div class="iw-mpvz-head"><b>ПУНКТ ВЫДАЧИ</b><i>${esc(m.top || 'Готов к выдаче')}</i></div><div class="iw-mpvz-item"><span aria-hidden="true">📦</span><span>${ce(m.title || m.text || 'Мешок терпения')}</span></div><div class="iw-mpvz-code"><span>${esc(m.who || 'Код: 404-00')}</span><i aria-hidden="true"></i></div><div class="iw-mpvz-foot">${ce(m.bottom || 'Хранение до первой ссоры')}</div></div>`;
    }
    if (f === 'feelslike') {
        return `<div class="iw-meme-feelslike"><div class="iw-mfl-loc"><span aria-hidden="true">📍</span><span>${esc(m.who || 'В этой сцене')}</span></div><div class="iw-mfl-main"><span aria-hidden="true">${esc(m.emoji || '🌩️')}</span><b>${esc(m.title || '+18°')}</b></div><div class="iw-mfl-feel">${ce(m.top || 'Ощущается как надвигающаяся буря')}</div>${m.text || m.bottom ? `<div class="iw-mfl-txt">${ce(m.text || m.bottom)}</div>` : ''}</div>`;
    }
    if (f === 'loadtip') {
        const v = pct(m.score ?? 99);
        return `<div class="iw-meme-loadtip"><div class="iw-mltp-top"><span>${ce(m.top || m.title || 'Загрузка главы…')}</span><b>${v}%</b></div><div class="iw-mltp-bar" aria-hidden="true"><i style="width:${v}%"></i></div><div class="iw-mltp-box"><b>СОВЕТ</b><p>${ce(String(m.text || m.bottom || 'Если герой говорит «мне всё равно» — ему не всё равно.').replace(/^совет\s*[:—-]\s*/i, ''))}</p></div></div>`;
    }
    if (f === 'lyrics') {
        return `<div class="iw-meme-lyrics">${m.top ? `<div class="iw-mlyr-prev">${ce(m.top)}</div>` : ''}<div class="iw-mlyr-main">${ce(m.text || m.title || '')}</div><div class="iw-mlyr-foot"><svg class="iw-mlyr-eq" viewBox="0 0 22 18" fill="currentColor" aria-hidden="true"><rect x="1" y="8" width="3.5" height="9" rx="1.5"/><rect x="7" y="2" width="3.5" height="15" rx="1.5"/><rect x="13" y="5" width="3.5" height="12" rx="1.5"/><rect x="18.5" y="10" width="3" height="7" rx="1.5"/></svg><div><b>${ce(m.title || 'Саундтрек сцены')}</b><small>${esc(m.who || 'Внутренний голос')}</small></div></div></div>`;
    }
    if (f === 'dashboard') {
        const rows = L.length ? L.slice(0, 4) : [{ who: 'CHECK КУКУХА', text: 'МИГАЕТ' }, { who: 'ТЕРПЕНИЕ', text: '0%' }];
        const warnSvg = '<svg class="iw-mdsh-ico" viewBox="0 0 24 20" fill="none" aria-hidden="true"><path d="M12 2.5 22 18.5H2L12 2.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 8v5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="15.8" r="1.2" fill="currentColor"/></svg>';
        return `<div class="iw-meme-dashboard"><div class="iw-mdsh-head"><span>ПРИБОРНАЯ ПАНЕЛЬ</span>${m.who ? `<small>${esc(m.who)}</small>` : ''}</div><div class="iw-mdsh-grid">${rows.map((l, i) => `<div class="iw-mdsh-pod${i % 2 === 0 ? ' iw-mdsh-hot' : ''}">${warnSvg}<b>${esc(l.who || 'CHECK')}</b><span>${ce(l.text)}</span></div>`).join('')}</div><div class="iw-mdsh-foot">${ce(m.bottom || m.text || 'Движение на честном слове')}</div></div>`;
    }
    if (f === 'notrobot') {
        return `<div class="iw-meme-notrobot"><div class="iw-mnrb-box"><span class="iw-mnrb-chk" aria-hidden="true">✕</span><span class="iw-mnrb-lbl">${ce(m.title || m.text || 'Я взрослый спокойный человек')}</span><span class="iw-mnrb-logo" aria-hidden="true"><i>↻</i><small>reDRAMA</small></span></div><div class="iw-mnrb-err"><span aria-hidden="true">⚠</span><span>${ce(m.top || 'Проверка не пройдена: обнаружено додумывание')}</span></div>${m.bottom ? `<div class="iw-mnrb-sub">${esc(m.bottom)}</div>` : ''}</div>`;
    }
    if (f === 'match') {
        const v = pct(m.score ?? 99);
        const a = L[0] || { who: 'Герой', text: 'держится из последних сил' };
        const b = L[1] || { who: 'Проблемы', text: 'уже у двери' };
        const avA = memeAvaHtml(a.who, 'iw-mava-card');
        const avB = memeAvaHtml(b.who, 'iw-mava-card');
        return `<div class="iw-meme-match"><div class="iw-mmtc-head"><b>IT&rsquo;S A MATCH!</b><span>${v}% совпадение</span></div><div class="iw-mmtc-pair"><div class="iw-mmtc-card">${avA}<b>${esc(a.who || 'Герой')}</b><span>${ce(a.text)}</span></div><span class="iw-mmtc-heart" aria-hidden="true">♥</span><div class="iw-mmtc-card">${avB}<b>${esc(b.who || 'Проблемы')}</b><span>${ce(b.text)}</span></div></div><div class="iw-mmtc-btn">${ce(m.bottom || m.text || 'Написать первым и пожалеть')}</div></div>`;
    }
    if (f === 'verdict') {
        return `<div class="iw-meme-verdict"><div class="iw-mvrd-head"><svg viewBox="0 0 28 24" fill="none" aria-hidden="true"><path d="M14 3v18M8 21h12M4 8h20M6 8l-3 7h6L6 8ZM22 8l-3 7h6l-3-7Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><div><b>ПРИГОВОР</b><small>${esc(m.source || 'Верховный суд Здравого Смысла')}</small></div></div><div class="iw-mvrd-meta"><div><small>Подсудимый:</small> <b>${esc(m.who || '—')}</b></div>${m.top ? `<div><small>По делу:</small> <span>${ce(m.top)}</span></div>` : ''}</div><div class="iw-mvrd-title">${esc(m.title || 'ПРИЗНАТЬ ВИНОВНЫМ')}</div><div class="iw-mvrd-txt">${ce(m.text || m.bottom || '')}</div><div class="iw-mvrd-seal"><span>ОБЖАЛОВАНИЮ НЕ ПОДЛЕЖИТ</span></div></div>`;
    }
    if (f === 'bsod') {
        const p = pct(m.score ?? 0);
        return `<div class="iw-meme-bsod"><div class="iw-mbsd-face" aria-hidden="true">:(</div><div class="iw-mbsd-title">${ce(m.title || 'На вашем герое возникла проблема, и его нужно перезагрузить.')}</div>${m.text || m.bottom ? `<div class="iw-mbsd-txt">${ce(m.text || m.bottom)}</div>` : ''}<div class="iw-mbsd-pct">${p}% завершено</div><div class="iw-mbsd-foot"><svg class="iw-mbsd-qr" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" fill="#fff"/><rect x="3" y="3" width="10" height="10" fill="#0078d7"/><rect x="5" y="5" width="6" height="6" fill="#fff"/><rect x="6.5" y="6.5" width="3" height="3" fill="#0078d7"/><rect x="23" y="3" width="10" height="10" fill="#0078d7"/><rect x="25" y="5" width="6" height="6" fill="#fff"/><rect x="26.5" y="6.5" width="3" height="3" fill="#0078d7"/><rect x="3" y="23" width="10" height="10" fill="#0078d7"/><rect x="5" y="25" width="6" height="6" fill="#fff"/><rect x="6.5" y="26.5" width="3" height="3" fill="#0078d7"/><path d="M16 4h4v4h-4zM16 12h4v8h-4zM24 16h4v4h-4zM16 24h8v4h-8zM28 24h5v9h-5zM24 30h3v3h-3z" fill="#0078d7"/></svg><div><small>Если вы позвоните здравому смыслу, назовите код остановки:</small><b>${esc(m.top || 'CRITICAL_DRAMA_OVERFLOW')}</b></div></div></div>`;
    }
    if (f === 'millionaire') {
        const opts = L.slice(0, 4);
        const pickedIdx = opts.findIndex(l => l.val === 1);
        const activeIdx = pickedIdx >= 0 ? pickedIdx : (opts.length ? opts.length - 1 : -1);
        const letters = ['A', 'B', 'C', 'D'];
        return `<div class="iw-meme-millionaire"><div class="iw-mmil-top"><div class="iw-mmil-life" aria-hidden="true"><i>50:50</i><i>📞</i><i>👥</i></div><span>${esc(m.top || 'Вопрос на миллион нервных клеток')}</span></div><div class="iw-mmil-q">${ce(m.title || m.text || '')}</div><div class="iw-mmil-opts">${opts.map((l, i) => `<div class="iw-mmil-opt${i === activeIdx ? ' iw-on' : ''}"><b>${letters[i]}:</b><span>${ce(l.text)}</span></div>`).join('')}</div></div>`;
    }
    if (f === 'polechudes') {
        const rawW = String(m.title || 'ДРАМА').trim().toUpperCase().replace(/[^\p{L}\d -]/gu, '').slice(0, 14) || 'ДРАМА';
        const chars = [...rawW];
        const seed = Math.abs(Number(m.at) || 7);
        const gold1 = seed % chars.length;
        const gold2 = chars.length > 4 ? (seed + 3) % chars.length : -1;
        return `<div class="iw-meme-polechudes"><div class="iw-mpol-sec"><span aria-hidden="true">🎡</span><b>${esc(m.who || 'Сектор ДРАМА на барабане!')}</b></div>${m.top ? `<div class="iw-mpol-q">${ce(m.top)}</div>` : ''}<div class="iw-mpol-board">${chars.map((ch, i) => (ch === ' ' || ch === '-' ? '<i class="iw-mpol-gap" aria-hidden="true"></i>' : `<span class="iw-mpol-cell${i === gold1 || i === gold2 ? ' iw-mpol-gold' : ''}">${esc(ch)}</span>`)).join('')}</div><div class="iw-mpol-host"><svg class="iw-mpol-stache" viewBox="0 0 48 20" fill="none" aria-hidden="true"><path d="M24 9c-4-6-13-6-20 4 6 0 11 2 15-1 2-1.4 3.5-2 5-2s3 .6 5 2c4 3 9 1 15 1-7-10-16-10-20-4Z" fill="currentColor"/></svg><span>«${ce(m.text || m.bottom || 'Вращайте барабан!')}»</span></div></div>`;
    }
    if (f === 'kinopoisk') {
        const numR = parseFloat(String(m.who || '8.7').replace(',', '.'));
        const rateStr = Number.isFinite(numR) ? Math.max(0, Math.min(10, numR)).toFixed(1) : '8.7';
        const tone = !Number.isFinite(numR) || numR >= 7 ? 'good' : (numR >= 5 ? 'mid' : 'bad');
        return `<div class="iw-meme-kinopoisk"><div class="iw-mkin-head"><div class="iw-mkin-poster" aria-hidden="true"><svg viewBox="0 0 36 32" fill="none"><rect x="3" y="10" width="30" height="19" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M3 10L30 3l2 6L5 16 3 10Z" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 8l3 4M18 6l3 4M26 4l3 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><polygon points="15,15 24,19.5 15,24" fill="currentColor"/></svg></div><div class="iw-mkin-meta"><b>${ce(m.title || 'Без названия')}</b>${m.top ? `<small>${esc(m.top)}</small>` : ''}</div><span class="iw-mkin-rate iw-mkin-${tone}">★ ${esc(rateStr)}</span></div>${m.bottom ? `<div class="iw-mkin-tag">«${ce(m.bottom)}»</div>` : ''}${m.text ? `<div class="iw-mkin-rev">${ce(m.text)}</div>` : ''}</div>`;
    }
    if (f === 'antivirus') {
        const btns = L.length ? L.slice(0, 2) : [{ text: 'В карантин' }, { text: 'Игнорировать' }];
        return `<div class="iw-meme-antivirus"><div class="iw-mant-head"><svg viewBox="0 0 22 24" fill="none" aria-hidden="true"><path d="M11 2 20 5.5v6.2c0 5.2-3.7 9-9 10.6C5.7 20.7 2 16.9 2 11.7V5.5L11 2Z" fill="rgba(255,255,255,.18)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11 7.5v5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="16" r="1.3" fill="currentColor"/></svg><b>АНТИВИРУС · УГРОЗА</b><i>${esc(m.top || 'ОПАСНО')}</i></div><div class="iw-mant-body"><div class="iw-mant-file"><small>Объект:</small> <b>${ce(m.title || 'Чувства.exe')}</b></div>${m.text ? `<div class="iw-mant-txt">${ce(m.text)}</div>` : ''}<div class="iw-mant-btns">${btns.map((b, i) => `<span class="${i === 0 ? 'iw-mant-pri' : ''}">${esc(b.text)}</span>`).join('')}</div></div></div>`;
    }
    if (f === 'navigator') {
        return `<div class="iw-meme-navigator"><div class="iw-mnav-turn"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M10 26V14a4 4 0 0 1 4-4h10" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><path d="M19 4.5 25 10l-6 5.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${ce(m.top || 'Через 10 м поверните не туда')}</b></div><div class="iw-mnav-body"><div class="iw-mnav-head"><b>${ce(m.title || 'Маршрут перестроен')}</b><i>${esc(m.who || '+4 ч к драме')}</i></div>${m.text || m.bottom ? `<div class="iw-mnav-voice"><span aria-hidden="true">🔊</span><span>«${ce(m.text || m.bottom)}»</span></div>` : ''}</div></div>`;
    }
    if (f === 'checkin') {
        return `<div class="iw-meme-checkin"><div class="iw-mchk-head"><svg viewBox="0 0 22 26" fill="none" aria-hidden="true"><path d="M11 24S3 16.5 3 10.2A8 8 0 1 1 19 10.2C19 16.5 11 24 11 24Z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="11" cy="10" r="3" fill="currentColor"/></svg><b>ЧЕК-ИН · МЭР МЕСТА</b></div><div class="iw-mchk-where"><b>${esc(m.who || 'Герой')}</b> в локации <span>«${ce(m.title || 'Одни и те же грабли')}»</span></div><div class="iw-mchk-badge"><span aria-hidden="true">👑</span><span>${esc(m.top || '48-й визит за месяц')}</span></div>${m.text || m.bottom ? `<div class="iw-mchk-txt">${ce(m.text || m.bottom)}</div>` : ''}</div>`;
    }
    // ----- классические и новые мем-шаблоны с текстом прямо на картинке -----
    if (f === 'thisisfine') return tplStage('fine', [
        ...(m.top ? [{ x: 4, y: 3, w: 92, h: 18, kind: 'stroke', text: m.top, maxCqi: 4.6, minCqi: 2.5 }] : []),
        { x: 5, y: 79, w: 90, h: 18, kind: 'stroke', text: m.bottom || m.text || 'Всё нормально', maxCqi: 4.9, minCqi: 2.7 },
    ], { cls: 'iw-mtpl-fine' });
    if (f === 'boyfriend') return tplStage('db', [
        { x: 3, y: 65, w: 36, h: 26, kind: 'stroke', text: pick(0, ''), who: (L[0] && L[0].who) || '', showAva: true, maxCqi: 4.1, minCqi: 2.2 },
        { x: 39, y: 53, w: 30, h: 21, kind: 'stroke', text: pick(1, ''), who: (L[1] && L[1].who) || '', showAva: true, maxCqi: 4.0, minCqi: 2.1 },
        { x: 69, y: 59, w: 29, h: 25, kind: 'stroke', text: pick(2, ''), who: (L[2] && L[2].who) || '', showAva: true, maxCqi: 4.0, minCqi: 2.1 },
    ], { cls: 'iw-mtpl-bf' });
    if (f === 'womancat') return tplStage('woman-cat', [
        { x: 2, y: 68.5, w: 46, h: 29, kind: 'stroke', text: pick(0, ''), who: (L[0] && L[0].who) || '', showAva: true, maxCqi: 3.25, minCqi: 1.85 },
        { x: 52, y: 68.5, w: 46, h: 29, kind: 'stroke', text: pick(1, ''), who: (L[1] && L[1].who) || '', showAva: true, maxCqi: 3.25, minCqi: 1.85 },
    ], { cls: 'iw-mtpl-wc' });
    if (f === 'clown') return `<div class="iw-mtpl-split iw-mtpl-clown">${L.slice(0, 4).map((l, i) => `<div class="iw-mtpl-srow iw-mtpl-srev"><div class="iw-mtpl-stxt">${ce(l.text)}</div>${tplArt(`clown-${Math.min(i + 1, 4)}`, 'iw-mtpl-thumb')}</div>`).join('')}</div>`;
    if (f === 'anakin') return tplStage('right', [
        { x: 2, y: 33.5, w: 46, h: 15, kind: 'sub', text: m.top || pick(0, ''), maxCqi: 3.5, minCqi: 1.9 },
        { x: 52, y: 33.5, w: 46, h: 15, kind: 'sub', text: m.text || pick(1, ''), maxCqi: 3.5, minCqi: 1.9 },
        { x: 52, y: 83.5, w: 46, h: 15, kind: 'sub', text: m.bottom || pick(2, m.text || ''), maxCqi: 3.5, minCqi: 1.9 },
    ], { cls: 'iw-mtpl-anakin' });
    if (f === 'gru') return tplStage('gru', [
        { x: 28.2, y: 10, w: 18.8, h: 36, rot: -3, kind: 'ink', text: pick(0, ''), maxCqi: 3.4, minCqi: 1.85 },
        { x: 78.2, y: 11, w: 18.8, h: 35, rot: -3, kind: 'ink', text: pick(1, ''), maxCqi: 3.4, minCqi: 1.85 },
        { x: 28.2, y: 61, w: 18.8, h: 35, rot: -3, kind: 'ink', text: pick(2, ''), maxCqi: 3.4, minCqi: 1.85 },
        { x: 78.2, y: 61, w: 18.8, h: 35, rot: -3, kind: 'ink', text: pick(2, pick(3, '')), maxCqi: 3.4, minCqi: 1.85 },
    ], { cls: 'iw-mtpl-gru' });
    if (f === 'astronaut') return tplStage('astronaut', [
        ...(m.top ? [{ x: 4, y: 4, w: 62, h: 20, kind: 'stroke', text: m.top, maxCqi: 4.3, minCqi: 2.3 }] : []),
        { x: 54, y: 73, w: 43, h: 20, kind: 'stroke', text: m.bottom || 'Всегда так было', maxCqi: 4.3, minCqi: 2.3 },
    ], {
        cls: 'iw-mtpl-astro',
        heads: [
            { who: (L[0] && L[0].who) || '', x: 47.5, y: 50, size: 12.5 },
            { who: (L[1] && L[1].who) || m.who || '', x: 81, y: 27, size: 16.5 },
        ],
    });
    if (f === 'changemymind') return tplStage('cmm', [
        ...(m.who ? [{ x: 3, y: 3, w: 50, h: 12, kind: 'tag', text: m.who, who: m.who, showAva: true, align: 'left', maxCqi: 3.6 }] : []),
        { x: 36.5, y: 42.5, w: 40, h: 23, rot: -19, kind: 'ink', text: m.text || m.top || '', maxCqi: 4.3, minCqi: 2.2 },
    ], { cls: 'iw-mtpl-cmm' });
    if (f === 'pooh') return `<div class="iw-mtpl-split iw-mtpl-pooh">${L.slice(0, 2).map((l, i) => `<div class="iw-mtpl-srow">${tplArt(i ? 'pooh-2' : 'pooh-1', 'iw-mtpl-thumb')}<div class="iw-mtpl-stxt">${ce(l.text)}</div></div>`).join('')}</div>`;
    if (f === 'panik') return `<div class="iw-mtpl-split iw-mtpl-panik">${L.slice(0, 3).map((l, i) => `<div class="iw-mtpl-srow iw-mtpl-srev"><div class="iw-mtpl-stxt">${ce(l.text)}</div>${tplArt(`panik-${Math.min(i + 1, 3)}`, 'iw-mtpl-thumb')}</div>`).join('')}</div>`;
    if (f === 'bus') return tplStage('bus', [
        { x: 2, y: 72, w: 45, h: 24, kind: 'stroke', text: pick(0, ''), who: (L[0] && L[0].who) || '', showAva: true, maxCqi: 4.2, minCqi: 2.3 },
        { x: 53, y: 72, w: 45, h: 24, kind: 'stroke', text: pick(1, ''), who: (L[1] && L[1].who) || '', showAva: true, maxCqi: 4.2, minCqi: 2.3 },
    ], { cls: 'iw-mtpl-bus' });
    if (f === 'twopaths') return tplStage('two-paths', [
        { x: 2, y: 39, w: 41, h: 23, kind: 'stroke', text: pick(0, ''), maxCqi: 4.0, minCqi: 2.2 },
        { x: 57, y: 39, w: 41, h: 23, kind: 'stroke', text: pick(1, ''), maxCqi: 4.0, minCqi: 2.2 },
        ...(m.who ? [{ x: 26, y: 87, w: 48, h: 11, kind: 'tag', text: m.who, maxCqi: 3.6 }] : []),
    ], { cls: 'iw-mtpl-paths', heads: [{ who: m.who || '', x: 49.5, y: 78.5, size: 11.5 }] });
    if (f === 'uno') {
        const unoTxt = String(m.text || m.top || '').replace(/\s*(?:или|or)\s*(?:возьми|бери|draw)\s*25.*$/i, '').trim() || (m.text || m.top || '');
        return tplStage('uno', [
            { x: 13.5, y: 31.5, w: 28, h: 20.5, rot: -19, kind: 'ink', text: unoTxt, maxCqi: 4.2, minCqi: 2.2 },
            ...(m.who ? [{ x: 52, y: 3, w: 45, h: 13, kind: 'tag', text: m.who, who: m.who, showAva: true, maxCqi: 3.6 }] : []),
        ], { cls: 'iw-mtpl-uno' });
    }
    if (f === 'spiderman') return tplStage('spiderman', [
        { x: 4, y: 1.5, w: 42, h: 11.5, kind: 'stroke', text: pick(0, ''), maxCqi: 3.9, minCqi: 2.1 },
        { x: 54, y: 1.5, w: 42, h: 11.5, kind: 'stroke', text: pick(1, ''), maxCqi: 3.9, minCqi: 2.1 },
    ], {
        cls: 'iw-mtpl-spidey',
        heads: [
            { who: (L[0] && L[0].who) || pick(0, ''), x: 27.5, y: 22, size: 13 },
            { who: (L[1] && L[1].who) || pick(1, ''), x: 73.5, y: 23.5, size: 13 },
        ],
    });
    if (f === 'handshake') return tplStage('handshake', [
        { x: 2, y: 71, w: 36, h: 24, kind: 'stroke', text: pick(0, ''), who: (L[0] && L[0].who) || '', showAva: true, maxCqi: 4.2, minCqi: 2.3 },
        { x: 62, y: 71, w: 36, h: 24, kind: 'stroke', text: pick(1, ''), who: (L[1] && L[1].who) || '', showAva: true, maxCqi: 4.2, minCqi: 2.3 },
        ...(m.text ? [{ x: 24, y: 3, w: 52, h: 19, kind: 'stroke', text: m.text, maxCqi: 4.4, minCqi: 2.4 }] : []),
    ], { cls: 'iw-mtpl-shake' });
    if (f === 'samepic') return tplStage('same', [
        { x: 7, y: 8.5, w: 35.5, h: 21.5, rot: 10, kind: 'ink', text: pick(0, ''), maxCqi: 4.6, minCqi: 2.4 },
        { x: 56, y: 14, w: 36.5, h: 21.5, rot: 10, kind: 'ink', text: pick(1, ''), maxCqi: 4.6, minCqi: 2.4 },
        ...(m.who ? [{ x: 4, y: 52.5, w: 48, h: 11, kind: 'tag', text: m.who, who: m.who, showAva: true, align: 'left', maxCqi: 3.6 }] : []),
    ], { cls: 'iw-mtpl-same' });
    if (f === 'gus') return tplStage('gus', [
        ...(m.top ? [{ x: 5, y: 3, w: 90, h: 18, kind: 'stroke', text: m.top, maxCqi: 4.4, minCqi: 2.4 }] : []),
        { x: 5, y: 71, w: 90, h: 25, kind: 'stroke', text: [m.text, m.bottom || 'Мы на разных уровнях'].filter(Boolean).join('\n'), maxCqi: 4.2, minCqi: 2.3 },
    ], { cls: 'iw-mtpl-gus' });
    if (f === 'boardroom') return tplStage('boardroom', [
        { x: 31.5, y: 1.5, w: 57.5, h: 9.2, kind: 'bubble', text: m.title || '', maxCqi: 3.3, minCqi: 1.8 },
        { x: 5.5, y: 36.8, w: 19, h: 6.8, kind: 'bubble', text: pick(0, ''), maxCqi: 2.4, minCqi: 1.45 },
        { x: 32.3, y: 38.0, w: 16.2, h: 6.8, kind: 'bubble', text: pick(1, ''), maxCqi: 2.4, minCqi: 1.45 },
        { x: 61.5, y: 38.8, w: 26, h: 9.8, kind: 'bubble', text: pick(2, ''), maxCqi: 2.65, minCqi: 1.55 },
    ], { cls: 'iw-mtpl-board' });
    if (f === 'batman') return tplStage('batman', [
        { x: 4.5, y: 2.5, w: 42.5, h: 18.5, kind: 'bubble', text: pick(0, ''), maxCqi: 3.8, minCqi: 2.0 },
        { x: 53.5, y: 2.5, w: 42, h: 17.5, kind: 'bubble', text: pick(1, ''), maxCqi: 3.8, minCqi: 2.0 },
    ], { cls: 'iw-mtpl-bat' });
    if (f === 'dragon3') return tplStage('3hd', [
        { x: 2, y: 65, w: 31, h: 26, kind: 'stroke', text: pick(0, ''), maxCqi: 4.1, minCqi: 2.2 },
        { x: 34.5, y: 65, w: 31, h: 26, kind: 'stroke', text: pick(1, ''), maxCqi: 4.1, minCqi: 2.2 },
        { x: 67, y: 65, w: 31, h: 26, kind: 'stroke', text: pick(2, ''), maxCqi: 4.1, minCqi: 2.2 },
    ], { cls: 'iw-mtpl-dragon' });
    if (f === 'pool') return tplStage('pool', [
        { x: 35, y: 3.5, w: 44, h: 15, kind: 'stroke', text: pick(0, ''), maxCqi: 4.1, minCqi: 2.2 },
        { x: 3, y: 37.5, w: 42, h: 14, kind: 'stroke', text: pick(1, ''), maxCqi: 4.1, minCqi: 2.2 },
        { x: 40, y: 82.5, w: 49, h: 14.5, kind: 'stroke', text: pick(2, ''), maxCqi: 4.2, minCqi: 2.3 },
    ], { cls: 'iw-mtpl-pool' });
    if (f === 'tapsign') return tplStage('tap-sign', [
        ...(m.who ? [{ x: 4, y: 3, w: 56, h: 11, kind: 'tag', text: m.who, who: m.who, showAva: true, align: 'left', maxCqi: 3.6 }] : []),
        { x: 26, y: 60.5, w: 60, h: 23, kind: 'ink', text: m.text || m.top || '', maxCqi: 4.8, minCqi: 2.5 },
    ], { cls: 'iw-mtpl-tap' });
    if (f === 'theydontknow') return tplStage('tdk', [
        { x: 39, y: 6, w: 57, h: 22, kind: 'ink', text: `Они даже не знают, что ${m.text || m.top || ''}`, maxCqi: 4.2, minCqi: 2.2 },
    ], { cls: 'iw-mtpl-tdk', heads: [{ who: m.who || '', x: 23.2, y: 15.2, size: 12 }] });
    if (f === 'cinema') return tplStage('cinema', [
        ...(m.top ? [{ x: 5, y: 4, w: 90, h: 18, kind: 'stroke', text: m.top, maxCqi: 4.5, minCqi: 2.4 }] : []),
    ], { cls: 'iw-mtpl-cinema', foot: `<div class="iw-mtpl-cinbot">${ce(m.bottom || 'АБСОЛЮТНОЕ КИНО')}</div>` });
    if (f === 'bike') return tplStage('bike', [
        { x: 47, y: 5, w: 48, h: 19, kind: 'bubble', text: pick(0, ''), maxCqi: 3.5, minCqi: 1.9 },
        { x: 3, y: 36, w: 38, h: 18, kind: 'bubble', text: pick(1, ''), maxCqi: 3.4, minCqi: 1.85 },
        { x: 47, y: 69, w: 49, h: 17, kind: 'bubble', text: pick(2, ''), maxCqi: 3.5, minCqi: 1.85 },
    ], { cls: 'iw-mtpl-bike' });
    if (f === 'trophy') return tplStage('trophy', [
        ...(m.top ? [{ x: 29, y: 2, w: 69, h: 17, kind: 'stroke', text: `Вот сюда бы я поставил кубок «${m.top}»…`, maxCqi: 4.1, minCqi: 2.2 }] : []),
        ...(m.who ? [{ x: 4, y: 53.5, w: 54, h: 10.5, kind: 'tag', text: m.who, who: m.who, showAva: true, align: 'left', maxCqi: 3.6 }] : []),
        { x: 5, y: 81.5, w: 90, h: 16, kind: 'stroke', text: m.bottom || 'ЕСЛИ БЫ ОН У МЕНЯ БЫЛ!', maxCqi: 4.4, minCqi: 2.4 },
    ], { cls: 'iw-mtpl-trophy' });
    if (f === 'reaper') return tplStage('reaper', [
        { x: 1.5, y: 22, w: 20, h: 22, kind: 'stroke', text: pick(0, ''), maxCqi: 3.9, minCqi: 2.1 },
        { x: 26.5, y: 19, w: 22, h: 24, kind: 'stroke', text: pick(1, ''), maxCqi: 3.9, minCqi: 2.1 },
        { x: 68.5, y: 16, w: 24, h: 26, kind: 'stroke', text: pick(2, ''), maxCqi: 4.0, minCqi: 2.2 },
    ], { cls: 'iw-mtpl-reaper' });
    if (f === 'disaster') return tplStage('disastergirl', [
        ...(m.top ? [{ x: 4, y: 3, w: 92, h: 19, kind: 'stroke', text: m.top, maxCqi: 4.7, minCqi: 2.6 }] : []),
        ...(m.bottom || m.text ? [{ x: 4, y: 76.5, w: 92, h: 20, kind: 'stroke', text: m.bottom || m.text, maxCqi: 4.7, minCqi: 2.6 }] : []),
    ], { cls: 'iw-mtpl-dis' });
    if (f === 'pablo') return tplStage('pablo', [
        ...(m.top ? [{ x: 4, y: 3, w: 92, h: 18, kind: 'stroke', text: m.top, maxCqi: 4.6, minCqi: 2.5 }] : []),
        ...(m.bottom || m.text ? [{ x: 4, y: 78, w: 92, h: 18, kind: 'stroke', text: m.bottom || m.text, maxCqi: 4.6, minCqi: 2.5 }] : []),
    ], { cls: 'iw-mtpl-pablo' });
    // ----- новые актуальные мемы 2024–2026 и классика с подписями прямо на картинке -----
    if (f === 'sobachka') {
        const sobBot = String(m.bottom || m.text || 'Вот такая вот хуйня, собачка').replace(/вот\s+такая\s+вот\s+фигня,\s*собачка/i, 'Вот такая вот хуйня, собачка');
        return tplStage('sobachka', [
            ...(m.top ? [{ x: 4, y: 3, w: 92, h: 20, kind: 'stroke', text: m.top, maxCqi: 4.7, minCqi: 2.7 }] : []),
            { x: 4, y: 76.5, w: 92, h: 20, kind: 'stroke', text: sobBot, maxCqi: 4.9, minCqi: 2.8 },
        ], { cls: 'iw-mtpl-sobachka' });
    }
    if (f === 'okak') return tplStage('okak', [
        ...(m.top ? [{ x: 4, y: 3, w: 92, h: 19, kind: 'stroke', text: m.top, maxCqi: 4.6, minCqi: 2.6 }] : []),
        { x: 6, y: 76.5, w: 88, h: 20, kind: 'stroke', text: m.bottom || m.text || 'ОКАК', maxCqi: 7.4, minCqi: 3.8 },
    ], { cls: 'iw-mtpl-okak' });
    if (f === 'chillguy') {
        let chillBot = String(m.bottom || m.text || 'А я просто чилловый парень').trim();
        if (/^просто\s+чиллов/i.test(chillBot)) chillBot = 'А я ' + chillBot.charAt(0).toLowerCase() + chillBot.slice(1);
        return tplStage('chillguy', [
            ...(m.top ? [{ x: 4, y: 1.5, w: 92, h: 12.5, kind: 'ink', text: m.top, maxCqi: 4.4, minCqi: 2.5 }] : []),
            { x: 4, y: 86.5, w: 92, h: 12.5, kind: 'ink', text: chillBot, maxCqi: 4.2, minCqi: 2.4 },
        ], { cls: 'iw-mtpl-chill', heads: [{ who: m.who || '', x: 49.6, y: 26.2, size: 17.5 }] });
    }
    if (f === 'sadlion') return tplStage('sadlion', [
        ...(m.top ? [{ x: 4, y: 3, w: 92, h: 19, kind: 'stroke', text: m.top, maxCqi: 4.6, minCqi: 2.6 }] : []),
        { x: 4, y: 76.5, w: 92, h: 20, kind: 'stroke', text: m.bottom || m.text || '…но без суеты и без удовольствия', maxCqi: 4.6, minCqi: 2.6 },
    ], { cls: 'iw-mtpl-lion' });
    if (f === 'sadhamster') return tplStage('sadhamster', [
        ...(m.top ? [{ x: 4, y: 3, w: 92, h: 19, kind: 'stroke', text: m.top, maxCqi: 4.6, minCqi: 2.6 }] : []),
        ...(m.bottom || m.text ? [{ x: 4, y: 76.5, w: 92, h: 20, kind: 'stroke', text: m.bottom || m.text, maxCqi: 4.7, minCqi: 2.6 }] : []),
    ], { cls: 'iw-mtpl-hamster' });
    if (f === 'otkrytka') {
        const seedStr = `${m.top || ''}|${m.title || ''}|${m.text || ''}|${m.bottom || ''}`;
        const hasAt = m.at !== undefined && m.at !== '' && m.at !== null && Number.isFinite(Number(m.at));
        let seed = hasAt ? Math.abs(Number(m.at)) : 0;
        if (!hasAt) for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
        const pal = seed % 4;
        const em = esc(m.emoji || ['🌹', '🌷', '🕊️', '☕'][pal]);
        const tm = `${String(8 + (seed % 13)).padStart(2, '0')}:${String(10 + ((seed * 7) % 49)).padStart(2, '0')}`;
        const sparkles = '<svg class="iw-motk-glitter" viewBox="0 0 360 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
            + `<defs><radialGradient id="iw-g-bokeh-${pal}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff9cf" stop-opacity=".95"/><stop offset="55%" stop-color="#ffd56b" stop-opacity=".42"/><stop offset="100%" stop-color="#ffd56b" stop-opacity="0"/></radialGradient></defs>`
            + `<circle cx="42" cy="48" r="24" fill="url(#iw-g-bokeh-${pal})"/><circle cx="316" cy="44" r="28" fill="url(#iw-g-bokeh-${pal})"/><circle cx="34" cy="232" r="26" fill="url(#iw-g-bokeh-${pal})"/><circle cx="322" cy="226" r="22" fill="url(#iw-g-bokeh-${pal})"/><circle cx="180" cy="22" r="18" fill="url(#iw-g-bokeh-${pal})"/>`
            + '<g fill="#fff8d6"><path class="iw-motk-tw" d="M36 30l3.2 8.8L48 42l-8.8 3.2L36 54l-3.2-8.8L24 42l8.8-3.2z"/>'
            + '<path class="iw-motk-tw2" d="M324 38l2.6 7.4L334 48l-7.4 2.6L324 58l-2.6-7.4L314 48l7.4-2.6z"/>'
            + '<path class="iw-motk-tw3" d="M62 214l2.4 6.6L71 223l-6.6 2.4L62 232l-2.4-6.6L53 223l6.6-2.4z"/>'
            + '<path class="iw-motk-tw" d="M300 206l3.4 9.6L313 219l-9.6 3.4L300 232l-3.4-9.6L287 219l9.6-3.4z"/>'
            + '<path class="iw-motk-tw2" d="M180 12l2.1 5.9L188 20l-5.9 2.1L180 28l-2.1-5.9L172 20l5.9-2.1z"/>'
            + '<path class="iw-motk-tw3" d="M118 28l1.6 4.4L124 34l-4.4 1.6L118 40l-1.6-4.4L112 34l4.4-1.6z"/>'
            + '<path class="iw-motk-tw" d="M248 250l1.8 4.8L255 256l-4.8 1.8L248 263l-1.8-4.8L241 256l4.8-1.8z"/>'
            + '<path class="iw-motk-tw2" d="M24 134l1.9 5.1L31 141l-5.1 1.9L24 148l-1.9-5.1L17 141l5.1-1.9z"/>'
            + '<path class="iw-motk-tw3" d="M336 130l2 5.4L343 137l-5.4 2L336 144l-2-5.4L329 137l5.4-2z"/>'
            + '<circle cx="88" cy="64" r="2.2" opacity=".88"/><circle cx="276" cy="58" r="2.4" opacity=".9"/><circle cx="144" cy="248" r="2" opacity=".8"/><circle cx="218" cy="36" r="1.9" opacity=".85"/><circle cx="304" cy="96" r="1.8" opacity=".8"/><circle cx="56" cy="108" r="2" opacity=".85"/><circle cx="96" cy="196" r="1.7" opacity=".75"/><circle cx="268" cy="186" r="2" opacity=".82"/><circle cx="192" cy="260" r="1.9" opacity=".8"/></g></svg>';
        const roseCorner = '<svg class="iw-motk-rose" viewBox="0 0 64 64" fill="none" aria-hidden="true">'
            + '<path d="M22 13c9-3 19-2 27 1M13 22c-3 9-2 19 1 27" stroke="#fff3b0" stroke-width="1.3" stroke-linecap="round" opacity=".88"/>'
            + '<path d="M16 15C11 14 7 10 6 6c4 1 8 5 9 10Z" fill="#3da359" stroke="#164d26" stroke-width="1.1" stroke-linejoin="round"/>'
            + '<path d="M22 16c7-8 17-8 24-3-7 7-17 9-24 5Z" fill="#2d8a47" stroke="#164d26" stroke-width="1.2" stroke-linejoin="round"/>'
            + '<path d="M24 16.8Q34 14 43 13.4" stroke="#9be7ac" stroke-width=".9" stroke-linecap="round"/>'
            + '<path d="M16 22c-8 7-8 17-3 24 7-7 9-17 5-24Z" fill="#2d8a47" stroke="#164d26" stroke-width="1.2" stroke-linejoin="round"/>'
            + '<path d="M16.8 24Q14 34 13.4 43" stroke="#9be7ac" stroke-width=".9" stroke-linecap="round"/>'
            + '<path d="M33 14.5c2-4.2 7.5-4.2 8.6 0-1.1 4-6.6 4-8.6 0Z" fill="#ff8fab" stroke="#ad1457" stroke-width="1"/>'
            + '<circle cx="37.3" cy="14.5" r="1.7" fill="#ffe5ec"/>'
            + '<path d="M14.5 33c-4.2 2-4.2 7.5 0 8.6 4-1.1 4-6.6 0-8.6Z" fill="#ff8fab" stroke="#ad1457" stroke-width="1"/>'
            + '<circle cx="14.5" cy="37.3" r="1.7" fill="#ffe5ec"/>'
            + '<path d="M19 5.5c4-.5 7.5 2 8.5 5.5 3.5 1 5.5 4.5 4.5 8.5 1 4-1.5 7.5-5 8.5-1.5 3.5-5.5 5-9 3.8-4 1.2-8-.8-9-4.6-3.2-1.7-4-5.7-2.5-9.2-1.3-4 1-8 4.7-8.8C12.8 6.2 16 5.2 19 5.5Z" fill="#d81b60" stroke="#880e4f" stroke-width="1.2" stroke-linejoin="round"/>'
            + '<path d="M19 9c3.5-.2 6.5 2 7 5.2 2.8 1.8 2.8 5.8.2 8.3-.4 3.3-3.7 5.5-7.2 5-3.5.7-6.8-1.5-7.2-4.9-2.6-2.4-2.3-6.6.4-8.6.8-3.2 3.6-5.2 6.8-5Z" fill="#ff5c8d"/>'
            + '<path d="M19 12.8c3.5 0 6 2.7 5.8 6.2-.2 3.5-2.8 5.8-6 5.6-3.4-.2-5.8-2.8-5.4-6.1.4-3.3 2.8-5.7 5.6-5.7Z" fill="#ff85a9"/>'
            + '<path d="M16 17.5c1.2-2 4.8-2 5.8.3.8 2-1 4.2-3.2 4-1.8-.2-2.8-2-1.4-3.3 1-.9 2.6-.7 3 .5" stroke="#ffeef4" stroke-width="1.35" stroke-linecap="round"/>'
            + '<circle cx="19" cy="18.8" r="1.3" fill="#fff5cc"/></svg>';
        return `<div class="iw-meme-otkrytka iw-motk-p${pal}"><div class="iw-motk-fwd">↷ Переслано много раз</div><div class="iw-motk-card">${sparkles}<div class="iw-motk-frame"><span class="iw-motk-c1">${roseCorner}</span><span class="iw-motk-c2">${roseCorner}</span><div class="iw-motk-top">${esc(m.top || 'С Добрым Утром!')}</div><div class="iw-motk-ico" aria-hidden="true">${em}</div>${m.title ? `<div class="iw-motk-title">${ce(m.title)}</div>` : ''}<div class="iw-motk-text">${ce(m.text || 'Пусть этот день принесёт только радость, улыбки и крепкие нервы!')}</div><div class="iw-motk-ribbon">${ce(m.bottom || 'От всей души! Мира и добра!')}</div></div><div class="iw-motk-meta"><span>${tm}</span><i aria-hidden="true">✓✓</i></div></div></div>`;
    }
    if (f === 'trade') return tplStage('trade', [
        ...(m.who ? [{ x: 4, y: 85, w: 92, h: 12, kind: 'tag', text: m.who, who: m.who, showAva: true, maxCqi: 3.8 }] : []),
        { x: 2, y: 18.5, w: 46, h: 20, kind: 'stroke', text: pick(0, ''), maxCqi: 4.2, minCqi: 2.3 },
        { x: 52, y: 18.5, w: 46, h: 20, kind: 'stroke', text: pick(1, ''), maxCqi: 4.2, minCqi: 2.3 },
    ], { cls: 'iw-mtpl-trade' });
    if (f === 'burnpaper') return tplStage('burning-paper', [
        { x: 9.5, y: 11, w: 27.5, h: 29, kind: 'ink', text: m.text || m.top || '', maxCqi: 4.1, minCqi: 2.1 },
        ...(m.who ? [{ x: 51, y: 39.5, w: 46, h: 11, kind: 'tag', text: m.who, who: m.who, showAva: true, maxCqi: 3.4 }] : []),
    ], { cls: 'iw-mtpl-burn' });
    if (f === 'dayswithout') return tplStage('days-without', [
        { x: 9.5, y: 18.5, w: 13.5, h: 22, rot: -8, kind: 'ink', text: String(m.score ?? 0), maxCqi: 8.2, minCqi: 4.5 },
        { x: 54.5, y: 28, w: 40, h: 23.5, rot: -2, kind: 'ink', text: m.text || m.top || '', maxCqi: 4.2, minCqi: 2.2 },
    ], { cls: 'iw-mtpl-days' });
    if (f === 'peacegrave') return tplStage('grave', [
        { x: 13.5, y: 23.5, w: 21.5, h: 23.5, rot: -1.5, kind: 'ink', text: m.text || m.title || m.top || '', maxCqi: 3.7, minCqi: 2.0 },
        ...(m.who ? [{ x: 44, y: 74, w: 53, h: 19, kind: 'stroke', text: m.who, who: m.who, showAva: true, maxCqi: 4.2, minCqi: 2.3 }] : []),
    ], { cls: 'iw-mtpl-grave' });
    if (f === 'headaches') return tplStage('headaches', [
        { x: 53, y: 58.5, w: 44, h: 10.5, kind: 'headache', text: m.text || m.title || m.top || '', maxCqi: 4.8, minCqi: 2.4 },
    ], { cls: 'iw-mtpl-head' });
    if (f === 'maskreveal') return tplStage('reveal', [
        { x: 4, y: 4, w: 44, h: 15, kind: 'stroke', text: pick(0, ''), maxCqi: 4.2, minCqi: 2.3 },
        { x: 4, y: 54, w: 44, h: 15, kind: 'stroke', text: pick(1, ''), maxCqi: 4.2, minCqi: 2.3 },
        ...(m.who ? [{ x: 56, y: 3, w: 41, h: 12, kind: 'tag', text: m.who, who: m.who, showAva: true, maxCqi: 3.6 }] : []),
    ], { cls: 'iw-mtpl-reveal' });
    if (f === 'gosrasstrel') {
        return `<div class="iw-meme-gosrasstrel"><div class="iw-mgrs-head"><b>ГОС<span>УВЕДОМЛЕНИЕ</span></b><small>${esc(m.source || 'Канцелярия последствий')}</small></div><div class="iw-mgrs-date"><span>С 1 ЯНВАРЯ</span><b>${esc(m.top || 'Талон № 001 · без льгот')}</b></div><div class="iw-mgrs-title">${ce(m.title || 'Обязательный разбор всех решений декабря')}</div><div class="iw-mgrs-body">${ce(m.text || m.bottom || 'При себе иметь: СНИЛС, сменку, свои оправдания и справку от здравого смысла.')}</div></div>`;
    }
    if (f === 'sixseven') {
        return `<div class="iw-meme-sixseven">${m.top ? `<div class="iw-m67-top">${ce(m.top)}</div>` : ''}<div class="iw-m67-boom"><b>6 — 7</b><small>SIX SEVEN</small></div>${m.text || m.bottom ? `<div class="iw-m67-txt">${ce(m.text || m.bottom)}</div>` : ''}</div>`;
    }
    if (f === 'aura') {
        const isNeg = /^[-−]/.test(String(m.title || m.text || ''));
        const aAva = memeAvaHtml(m.who, 'iw-mava-aura');
        return `<div class="iw-meme-aura${isNeg ? ' iw-maura-neg' : ' iw-maura-pos'}"><div class="iw-maura-head">${aAva}<div><small>${esc(m.who || 'Герой')}</small><b>${esc(m.title || (isNeg ? '−10 000 АУРЫ' : '+10 000 АУРЫ'))}</b></div></div>${m.text ? `<div class="iw-maura-main">${ce(m.text)}</div>` : ''}${L.length ? `<ul class="iw-maura-list">${L.slice(0, 3).map(l => `<li class="${/^[-−]/.test(String(l.who || '')) ? 'neg' : 'pos'}"><b>${esc(l.who || (isNeg ? '−' : '+'))}</b><span>${ce(l.text)}</span></li>`).join('')}</ul>` : ''}</div>`;
    }
    if (L.length) return memeList(m, L, 'top', '•');
    return `<div class="iw-meme-lines">${ce([m.title, m.top, m.text, m.bottom].filter(Boolean).join(' — '))}</div>`;
}
// Мем как пост в паблике: шапка с названием паблика, сам мем, лайки и репосты
const NO_POST = ['tweet', 'tiktok', 'status', 'call', 'notes', 'bank', 'taxi', 'owl', 'haggle', 'gmaps', 'screentime', 'unlock', 'shazam', 'mchs', 'gosuslugi', 'pvz', 'feelslike', 'lyrics', 'notrobot', 'match', 'bsod', 'kinopoisk', 'antivirus', 'navigator', 'checkin', 'gosrasstrel', 'sixseven', 'aura', 'trade', 'otkrytka'];
const POSTLIKE = ['story', 'saywithout', 'likeif', 'mailru'];
// Пост — только когда модель назвала паблик: так выглядит лишь часть мемов, как репост из группы
export function memePost(m, body) {
    if (!m.public || NO_POST.includes(m.format) || POSTLIKE.includes(m.format)) return body;
    const seed = Math.abs(Number(m.at) || 7);
    const name = noWidow(m.public);
    const likes = m.likes || 120 + (seed % 9000);
    const reposts = Math.round(likes / (6 + (seed % 7)));
    const hue = (seed * 37) % 360;
    return `<div class="iw-mpost"><div class="iw-mpost-head"><span class="iw-mpost-ava" style="--h:${hue}" aria-hidden="true">${esc(String(name).replace(/[^\p{L}\d]/gu, '').charAt(0).toUpperCase() || 'М')}</span><span class="iw-mpost-names"><b>${esc(name)}</b><small>${esc(m.date ? 'запись к сцене' : 'только что')}</small></span><span class="iw-mpost-more" aria-hidden="true">⋯</span></div><div class="iw-mpost-body">${body}</div><div class="iw-mpost-foot" aria-hidden="true"><span>♥ ${shortNum(likes)}</span><span>💬 ${shortNum(Math.round(likes / 11))}</span><span>↪ ${shortNum(reposts)}</span></div></div>`;
}
function receiptTotalHtml(bottom, f) {
    if (!bottom) return '';
    if (f === 'priceless') return `<div class="iw-mr-total">${ce(noWidow(bottom))}</div>`;
    const raw = String(bottom).trim();
    const mTot = raw.match(/^(итого|всего|к\s+оплате|сумма|total)\s*:\s*(.+)$/i);
    if (mTot) {
        const head = mTot[1].toUpperCase();
        const val = mTot[2].trim();
        if (val.length <= 22 && val.split(/\s+/).length <= 3) {
            return `<div class="iw-mr-total iw-mr-total-pair"><span>${esc(head)}:</span><b>${ce(noWidow(val))}</b></div>`;
        }
        return `<div class="iw-mr-total iw-mr-total-note"><b>${esc(head)}:</b> <span>${ce(noWidow(val))}</span></div>`;
    }
    if (raw.length > 26) return `<div class="iw-mr-total iw-mr-total-note">${ce(noWidow(raw))}</div>`;
    return `<div class="iw-mr-total">${ce(noWidow(raw))}</div>`;
}
function memeCard(m, info) {
    const rerolling = (info.rerolling || []).includes(m.at);
    const again = `<button type="button" class="iw-meme-draw iw-meme-again${rerolling ? ' iw-spin' : ''}" data-iw-meme-again="${esc(String(m.at))}"${rerolling ? ' disabled' : ''} title="Придумать другой мем — по другому моменту истории">${icon('rotate')}<span>${rerolling ? 'Придумываю…' : 'Другой мем'}</span></button>`;
    const save = `<button type="button" class="iw-meme-draw iw-meme-save" data-iw-meme-save="${esc(String(m.at))}" title="Скачать мем картинкой JPG" aria-label="Скачать мем">${icon('download')}<span>Скачать</span></button>`;
    return `<li class="iw-meme iw-mf-${esc(m.format || 'macro')}">
        ${memePost(m, memeBody(m))}
        <div class="iw-meme-meta">${again}${save}</div>
      </li>`;
}
function renderMemes(info, L = {}) {
    const list = (info && info.list) || [];
    if (!list.length) {
        return `
    <section class="iw-block iw-b-memes">
      ${blockHead('memes', esc(L.memes || 'Мемы'))}
      <div class="iw-muted">Пока без мемов. Раз в ${info.every} ${plural(info.every, 'сообщение', 'сообщения', 'сообщений')} дневник подберёт смешной мем к тому, что творится в истории — или придумай его прямо сейчас по последней сцене.</div>
      <div class="iw-meme-meta iw-meme-first"><button type="button" class="iw-meme-draw${(info.rerolling || []).includes('new') ? ' iw-spin' : ''}" data-iw-meme-again="new"${(info.rerolling || []).includes('new') ? ' disabled' : ''} title="Придумать мем по последней сцене">${icon('sparkle')}<span>${(info.rerolling || []).includes('new') ? 'Придумываю…' : 'Сгенерировать мем'}</span></button></div>
    </section>`;
    }
    // мем всегда один — его можно только заменить другим
    const cur = list[list.length - 1];
    return `
    <section class="iw-block iw-b-memes">
      ${blockHead('memes', esc(L.memes || 'Мемы'))}
      <ul class="iw-memes iw-hist-list">${memeCard(cur, info)}</ul>
    </section>`;
}

function scoreBadge(score) {
    const tone = score > 0 ? 'good' : (score < 0 ? 'bad' : 'mid');
    return `<span class="iw-score iw-score-${tone}">${esc(signed(score))}</span>`;
}

// Маленький график: как менялось отношение от −3 до +3.
// Как менялось отношение: линия по шкале от −3 до +3, точки — отдельными значками (не сплющиваются),
// на конце — стрелка: теплеет, остывает или ровно. Вид линии и значков у каждой темы свой.
function attitudeChart(points, mark = '♥') {
    if (!points || points.length < 2) return '';
    const w = 240;
    const h = 56;
    const pad = 6;
    const step = (w - pad * 2) / (points.length - 1);
    const val = p => Math.max(-3, Math.min(3, safeNum(p && p.s, 0)));
    const y = s => pad + ((3 - s) / 6) * (h - pad * 2);
    const xs = points.map((p, i) => pad + i * step);
    const coords = points.map((p, i) => `${xs[i].toFixed(1)},${y(val(p)).toFixed(1)}`);
    const pct = (v, total) => ((v / total) * 100).toFixed(2);
    const last = val(points[points.length - 1]);
    const prev = val(points[points.length - 2]);
    const trend = last > prev ? 'up' : (last < prev ? 'down' : 'flat');
    const trendName = { up: 'теплеет', down: 'остывает', flat: 'без перемен' }[trend];
    const dots = points.slice(0, -1).map((p, i) => `<span class="iw-chart-dot" style="left:${pct(xs[i], w)}%;top:${pct(y(val(p)), h)}%"></span>`).join('');
    const end = `<span class="iw-chart-end iw-trend-${trend}" style="left:${pct(xs[xs.length - 1], w)}%;top:${pct(y(last), h)}%" title="${trendName}">${esc(mark)}</span>`;
    return `
      <div class="iw-chart-wrap" role="img" aria-label="${esc(`Как менялось отношение: ${points.map(p => signed(val(p))).join(', ')} — ${trendName}`)}">
        <svg class="iw-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
          <line class="iw-chart-zero" x1="0" x2="${w}" y1="${y(0)}" y2="${y(0)}"/>
          <polyline points="${coords.join(' ')}"/>
        </svg>
        ${dots}${end}
      </div>`;
}

// Совместимость: первая (при знакомстве, не меняется) и как складывается сейчас — по чату, со шкалой.
function chemPlate(c) {
    if (!c.chem || !Object.hasOwn(CHEM_NAMES, c.chem.level)) return '';
    const known = c.impression && cleanKnown(c.impression.known);
    const nowScore = Math.max(-3, Math.min(3, Math.round(safeNum(c.chemNow ? c.chemNow.score : (CHEM_SCORE[c.chem.level] ?? 0), 0))));
    const nowLevel = chemLevelOf(nowScore);
    const cells = [-3, -2, -1, 0, 1, 2, 3].map(v => `<span class="iw-chem-cell${(nowScore > 0 && v > 0 && v <= nowScore) || (nowScore < 0 && v < 0 && v >= nowScore) || (v === 0) ? ' on' : ''}${v < 0 ? ' neg' : (v > 0 ? ' pos' : ' mid')}"></span>`).join('');
    return `<div class="iw-chem-wrap">
      <div class="iw-chem iw-chem-${esc(c.chem.level)}" title="Совместимость по чертам и типу личности">
        <span class="iw-chem-ico">${icon('chem_' + c.chem.level)}</span>
        <span class="iw-chem-body"><span class="iw-att-cap">${known ? `Давно знакомы: ${esc(known)}` : (c.impression && c.impression.via ? `${esc(c.impression.via)}` + ' · первая совместимость' : 'Первая совместимость')}</span><b class="iw-chem-name">${esc(CHEM_NAMES[c.chem.level])}</b>${c.chem.why ? `<span class="iw-chem-why">${ce(c.chem.why)}</span>` : ''}</span>
      </div>
      <div class="iw-chem iw-chem-now iw-chem-${nowLevel}" title="Как совместимость складывается сейчас, по событиям чата">
        <span class="iw-chem-ico">${icon('chem_' + nowLevel)}</span>
        <span class="iw-chem-body"><span class="iw-att-cap">Сейчас</span><b class="iw-chem-name">${esc(CHEM_NOW_NAMES[nowScore] || '')}</b>
          <span class="iw-chem-meter" aria-label="от отторжения до притяжения: ${nowScore > 0 ? '+' : ''}${nowScore}">${cells}</span>
          ${c.chemNow && c.chemNow.why ? `<span class="iw-chem-why">${ce(c.chemNow.why)}</span>` : ''}</span>
      </div>
    </div>`;
}

// Очки коротко, чтобы влезали в плашку: 1 200 → «1,2К», 15 300 → «15К», 2 500 000 → «2,5М».
export function shortPoints(n) {
    const v = Math.max(0, Math.round(Number(n) || 0));
    const one = x => (Math.floor(x * 10) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    if (v < 1000) return String(v);
    if (v < 10000) return one(v / 1000) + 'К';
    if (v < 1000000) return Math.floor(v / 1000) + 'К';
    return one(v / 1000000) + 'М';
}

// Брак и дети (как в модах «Симс»): устойчивые взгляды. Модель заполняет один раз и меняет только по событию;
// игрок может поправить сам — тогда взгляды закреплены и модель их не трогает.
function renderLife(c, L = {}, opts = {}) {
    const life = Object.assign({}, c.life || {});
    if (life.own === 'has') life.own = ''; // старый пункт «уже есть» убран
    const sel = (f, opts, cap) => {
        const cur = f === 'count' ? String(life.count || '') : (life[f] || '');
        const list = Object.entries(opts).map(([v, t]) => `<option value="${esc(v)}"${String(v) === cur ? ' selected' : ''}>${esc(t)}</option>`).join('');
        const locked = !!(c.lifeLock && c.lifeLock[f]) && !c.lifeSet;
        return `<label class="iw-life-row${locked ? ' iw-life-locked' : ''}"><span class="iw-life-cap">${esc(cap)}</span><span class="iw-life-ctl"><select class="iw-life-sel${cur ? '' : ' iw-unk'}" data-iw-life="${f}"><option value=""${cur ? '' : ' selected'}>не ясно</option>${list}</select>${locked ? `<button type="button" class="iw-life-lock" data-iw-life-unlock="${f}" title="Ты поменяла это сама — модель этот пункт не трогает. Нажми, чтобы снова отдать его истории" aria-label="Снять замок">${icon('lock')}</button>` : ''}</span></label>`;
    };
    const counts = Object.fromEntries(COUNT_WORDS.slice(1).map((w, i) => [String(i + 1), w]));
    const infertile = life.can === 'no';
    const g = genderOf(c.g, c.name, c.who);
    // не хочет своих детей или не может их иметь — «когда» и «сколько» не к месту
    const ownOff = life.own === 'no' || infertile;
    const ownCap = infertile ? gw(g, 'Хотел бы своих', 'Хотела бы своих', 'Хотел(а) бы своих') : 'Свои дети';
    const canOpts = { yes: 'в норме', no: 'бесплодие' };
    const log = (c.lifeLog || []).slice().reverse();
    const pinned = !!c.lifeSet;
    const pin = `<button type="button" class="iw-life-pin${pinned ? ' on' : ''}" data-iw-life-pin="1" aria-pressed="${pinned}" title="${pinned ? 'Весь блок закреплён: модель не меняет ни один пункт. Нажми, чтобы открепить' : 'Закрепить весь блок: модель не будет менять ни один пункт. Отдельный пункт закрепляется сам, когда меняешь его руками'}" aria-label="${pinned ? 'Открепить' : 'Закрепить'}">${icon('pin')}</button>`;
    const whyId = spoilerId('life_why', opts.key || c.name);
    const whyHtml = life.why ? spoilerWrap(whyId, `<div class="iw-life-why"${isSpoilerHidden(whyId) ? '' : ` title="${esc(life.why)}"`}>${ce(life.why)}</div>`, { cls: 'iw-sp-life' }) : '';
    return `
    <section class="iw-block iw-b-life">
      ${blockHead('life', esc(L.life || 'Брак и дети'), pin)}
      <div class="iw-life">
        <div class="iw-life-sec">${icon('ring')}<span>Брак</span></div>
        ${sel('marry', LIFE_FIELDS.marry.opts, 'Хочет ли в брак')}
        <div class="iw-life-sec">${icon('users')}<span>Дети</span></div>
        ${sel('kids', LIFE_FIELDS.kids.opts, 'Как относится')}
        ${sel('can', canOpts, 'Фертильность')}
        ${sel('own', LIFE_FIELDS.own.opts, ownCap)}
        ${ownOff ? '' : sel('when', LIFE_FIELDS.when.opts, 'Когда')}
        ${ownOff ? '' : sel('count', counts, 'Сколько')}
      </div>
      ${whyHtml}
      ${log.length ? `<details class="iw-more"><summary>Как менялись · ${log.length}</summary><ul class="iw-life-log">${log.map(e => `<li><b>${esc(e.from || 'не ясно')} → ${esc(e.to || 'не ясно')}</b>${e.why ? ` — ${ce(e.why)}` : ''}</li>`).join('')}</ul></details>` : ''}
    </section>`;
}

const ATTR_SHOWN = 6; // столько тегов видно сразу, остальные — по стрелке

// Что привлекает и что отталкивает (как в «Симс»): теги от модели, их можно убрать и добавить свои из списка.
function renderAttraction(c, L, opts = {}) {
    const likes = c.likes || [];
    const dislikes = c.dislikes || [];
    const mode = opts.attrMode === 'dislikes' ? 'dislikes' : 'likes';
    const chip = (list, t, i) => `<span class="iw-attr-chip iw-attr-${list}"><span>${ce(t)}</span><button type="button" class="iw-attr-x" data-iw-attr="del:${list}:${i}" title="Убрать" aria-label="Убрать">${icon('x')}</button></span>`;
    const row = (list, cap, items) => `
        <div class="iw-attr-row iw-attr-row-${list}">
          <span class="iw-attr-cap">${icon(list === 'likes' ? 'heart' : 'x')}<span>${cap}</span><span class="iw-attr-count">${items.length || ''}</span></span>
          <div class="iw-attr-chips">${items.length ? items.map((t, i) => (i < ATTR_SHOWN || (opts.attrMore && opts.attrMore[list]) ? chip(list, t, i) : '')).join('') : '<span class="iw-muted">Пока ничего</span>'}${items.length > ATTR_SHOWN ? `<button type="button" class="iw-attr-more${opts.attrMore && opts.attrMore[list] ? ' on' : ''}" data-iw-attr="more:${list}" aria-expanded="${!!(opts.attrMore && opts.attrMore[list])}">${opts.attrMore && opts.attrMore[list] ? 'свернуть' : `ещё ${items.length - ATTR_SHOWN}`}${icon('chevron')}</button>` : ''}</div>
        </div>`;
    const have = new Set((mode === 'likes' ? likes : dislikes).map(x => x.toLowerCase()));
    const other = new Set((mode === 'likes' ? dislikes : likes).map(x => x.toLowerCase()));
    const cats = Object.entries(ATTRACT_CATALOG).map(([cat, tags]) => `
          <div class="iw-attr-cat"><div class="iw-attr-cat-name">${esc(cat)}</div><div class="iw-attr-opts">${tags.map(t => `<button type="button" class="iw-attr-opt${have.has(t) ? ' on' : ''}${other.has(t) ? ' other' : ''}" data-iw-attr="toggle:${mode}:${esc(t)}" aria-pressed="${have.has(t)}">${ce(t)}</button>`).join('')}</div></div>`).join('');
    const empty = !likes.length && !dislikes.length;
    return `
    <section class="iw-block iw-b-attraction">
      ${blockHead('attraction', esc(L.attraction || 'Что привлекает'))}
      ${chemPlate(c)}
      ${empty ? '<div class="iw-muted">Определится при следующем разборе, или выбери сама.</div>' : ''}
      <div class="iw-attr-cols">
      ${row('likes', 'Привлекает', likes)}
      ${row('dislikes', 'Отталкивает', dislikes)}
      </div>
      <details class="iw-attr-pick"${opts.attrOpen ? ' open' : ''}>
        <summary class="iw-btn iw-attr-add"><span class="iw-pm-plus">${icon('plus')}</span><span class="iw-pm-minus">${icon('minus')}</span><span>Выбрать из списка</span></summary>
        <div class="iw-attr-panel">
          <div class="iw-attr-modes">
            <button type="button" class="iw-qopt${mode === 'likes' ? ' on' : ''}" data-iw-attr="mode:likes" aria-pressed="${mode === 'likes'}">Привлекает</button>
            <button type="button" class="iw-qopt${mode === 'dislikes' ? ' on' : ''}" data-iw-attr="mode:dislikes" aria-pressed="${mode === 'dislikes'}">Отталкивает</button>
          </div>
          ${cats}
          <div class="iw-attr-own"><input type="text" class="iw-input iw-attr-input" maxlength="40" placeholder="Своё, например «шрам на брови»"><button type="button" class="iw-btn" data-iw-attr="own:${mode}">${icon('plus')}<span>Добавить</span></button></div>
        </div>
      </details>
    </section>`;
}

let LOVE = null; // данные Love Score для этого чата, если расширение стоит
function renderAttitude(c, L, opts = {}) {
    if (!c.impression && !opts.persona && (c.unmet || opts.npc)) {
        return `
    <section class="iw-block iw-b-impression iw-unmet">
      <span class="iw-tape iw-tape-blue"></span>
      ${blockHead('impression', esc(L.attitude))}
      <div class="iw-muted iw-unmet-note">${c.unmet ? 'Вы ещё не встречались лично — мыслей о тебе пока нет. Появятся после первой встречи в сцене.' : 'Мыслей о тебе пока нет — появятся, когда вы встретитесь в сцене.'}</div>
      ${relPlate(c)}
    </section>`;
    }
    // у твоего героя — те же шкалы и статус, что у персонажа: отношения одни на двоих
    const relOf = opts.persona ? opts.relOf : c;
    const plate = relOf ? relPlate(relOf) : '';
    if (!c.impression) {
        if (!opts.persona || !plate) return '';
        return `
    <section class="iw-block iw-b-impression">
      <span class="iw-tape iw-tape-blue"></span>
      ${blockHead('impression', esc(L.attitude))}
      ${plate}
    </section>`;
    }
    const im = c.impression;
    const love = !opts.persona && loveFor(LOVE, c.name);
    // если стоит соседнее расширение со счётом отношений — «сейчас» тихо сверяется с ним
    const nowScore = love ? loveToAttitude(love.score, love.max) : (im.nowScore ?? im.score);
    return `
    <section class="iw-block iw-b-impression">
      <span class="iw-tape iw-tape-blue"></span>
      ${blockHead('impression', esc(L.attitude))}
      ${opts.attrBlock ? '' : chemPlate(c)}
      <div class="iw-att-row">
        <div class="iw-att-cell">
          <div class="iw-att-cap">${cleanKnown(im.known) ? `Давно знакомы: ${esc(cleanKnown(im.known))}` : (im.via ? `Связаны через общего знакомого: ${esc(im.via)}` : ce(L.first))}</div>
          <div class="iw-imp-row">${scoreBadge(im.score)}<span class="iw-imp-label">${ce(im.label)}</span></div>
          ${im.why ? `<div class="iw-imp-why">${ce(im.why)}</div>` : ''}
        </div>
        ${im.now ? `
        <div class="iw-att-cell">
          <div class="iw-att-cap">${ce(L.now)}</div>
          <div class="iw-imp-row">${scoreBadge(nowScore)}<span class="iw-imp-now">${ce(im.now || '')}</span></div>
        </div>` : ''}
      </div>
      ${opts.persona ? (plate || attitudeChart(c.attitude, L.chartMark)) : plate}
    </section>`;
}

const REL_ICON = {
    married: 'ring', engaged: 'ring', dating: 'heart', soul: 'heart', love: 'heart', smitten: 'heart', crush: 'heart', fond: 'heart', spark: 'sparkle',
    best: 'handshake', close: 'handshake', good: 'handshake', friend: 'handshake', pal: 'smile', know: 'smile', strangers: 'user',
    cool: 'wx_cloud', dislike: 'wx_cloud', enemy: 'swords', nemesis: 'swords', rivals: 'swords', ex: 'heartbreak', exspouse: 'heartbreak', kin: 'users',
    awkward: 'wx_cloud', repel: 'wx_cloud', despise: 'swords',
};
const REL_GROUP = {
    married: 'ring', engaged: 'ring', dating: 'love', soul: 'love', love: 'love', smitten: 'love', crush: 'love', fond: 'love', spark: 'love',
    best: 'friends', close: 'friends', good: 'friends', friend: 'friends', pal: 'hello', know: 'hello', strangers: 'hello', kin: 'home',
    cool: 'storm', dislike: 'storm', enemy: 'storm', nemesis: 'storm', rivals: 'storm', ex: 'broken', exspouse: 'broken',
    awkward: 'storm', repel: 'storm', despise: 'storm',
};


// Центральный мотив под шкалами (viewBox 200×92): аккуратная виньетка — мотив по центру,
// симметричные завитки по бокам и пунктир снизу; всё внутри рамки, ничего не обрезается
const REL_FLANK = '<path class="t" d="M66 50C56 50 50 43 41 43C33 43 28 49 31 54C34 58 40 56 39 51"/><path class="t" d="M134 50C144 50 150 43 159 43C167 43 172 49 169 54C166 58 160 56 161 51"/><path class="t" d="M48 64C42 64 38 61 36 57M152 64C158 64 162 61 164 57"/><path class="t" stroke-dasharray=".1 6" stroke-width="2.4" d="M72 82H128"/>';
const SPARK = (x, y, r = 5) => `<path class="t" d="M${x} ${y - r}Q${x + r * .25} ${y - r * .25} ${x + r} ${y}Q${x + r * .25} ${y + r * .25} ${x} ${y + r}Q${x - r * .25} ${y + r * .25} ${x - r} ${y}Q${x - r * .25} ${y - r * .25} ${x} ${y - r}z"/>`;
const HEART = (x, y, k = 1) => `<path d="M${x} ${y + 15 * k}C${x - 9 * k} ${y + 8 * k} ${x - 15 * k} ${y + 2 * k} ${x - 15 * k} ${y - 5 * k}C${x - 15 * k} ${y - 13 * k} ${x - 3 * k} ${y - 15 * k} ${x} ${y - 6 * k}C${x + 3 * k} ${y - 15 * k} ${x + 15 * k} ${y - 13 * k} ${x + 15 * k} ${y - 5 * k}C${x + 15 * k} ${y + 2 * k} ${x + 9 * k} ${y + 8 * k} ${x} ${y + 15 * k}z"/>`;
const REL_ART = {
    love: REL_FLANK + HEART(100, 44, 1.45) + `<g class="t">${HEART(128, 22, .45)}</g>` + SPARK(74, 24, 4) + SPARK(132, 70, 3),
    ring: REL_FLANK + '<circle cx="90" cy="48" r="17"/><circle cx="112" cy="48" r="17"/><path class="t" d="M101 22l4-6 4 6-4 4z"/>' + SPARK(72, 24, 4) + SPARK(132, 22, 3),
    friends: REL_FLANK + '<circle cx="86" cy="46" r="15"/><path d="M80 43v.1M92 43v.1" stroke-width="3"/><path d="M79 51Q86 57 93 51"/><circle cx="116" cy="46" r="15"/><path d="M110 43v.1M122 43v.1" stroke-width="3"/><path d="M109 51Q116 57 123 51"/>' + SPARK(101, 20, 4),
    hello: REL_FLANK + '<path d="M80 52L124 30 110 66 102 56z"/><path d="M102 56L124 30"/><path class="t" stroke-dasharray="3 5" d="M78 54C72 56 70 62 74 66"/>' + SPARK(130, 66, 3.5) + SPARK(76, 26, 3),
    storm: REL_FLANK + '<path d="M80 54h40a9 9 0 0 0 1-18 13 13 0 0 0-24-6 10 10 0 0 0-18 7 9 9 0 0 0 1 17z"/><path class="t" d="M96 58l-5 9h7l-5 10M110 58l-4 7h6l-4 8"/>',
    broken: REL_FLANK + '<g transform="rotate(-4 100 46)">' + HEART(100, 44, 1.45) + '</g><path class="t" d="M101 30l-5 8 7 6-6 8 5 7"/>',
    home: REL_FLANK + '<path d="M78 48l22-19 22 19"/><path d="M83 44v28h34V44"/><path d="M95 72V60h10v12"/><path d="M111 34v-7h5v11"/>' + SPARK(130, 24, 3.5),
};

const REL_LEAD = '<path class="t" stroke-dasharray=".1 6" stroke-width="2.4" d="M60 28H104"/>';
const REL_DOODLE = {
    love: REL_LEAD + HEART(128, 24, .95) + SPARK(146, 8, 3),
    ring: REL_LEAD + '<circle cx="121" cy="26" r="10"/><circle cx="135" cy="26" r="10"/>' + SPARK(112, 8, 3),
    friends: REL_LEAD + '<circle cx="118" cy="25" r="9"/><path d="M114.5 23v.1M121.5 23v.1" stroke-width="2.6"/><path d="M114 28Q118 31.5 122 28"/><circle cx="139" cy="25" r="9"/><path d="M135.5 23v.1M142.5 23v.1" stroke-width="2.6"/><path d="M135 28Q139 31.5 143 28"/>',
    hello: REL_LEAD + '<path d="M112 28L146 12 136 40 128 32z"/><path d="M128 32L146 12"/>',
    storm: REL_LEAD + '<path d="M110 32h28a6.5 6.5 0 0 0 1-13 9 9 0 0 0-17-4 7 7 0 0 0-12 5 6.5 6.5 0 0 0 0 12z"/><path class="t" d="M124 34l-3 5h4l-3 6"/>',
    broken: REL_LEAD + '<g transform="rotate(-6 128 25)">' + HEART(128, 24, .95) + '</g><path class="t" d="M128 15l-3 5 4 4-3 5 2 4"/>',
    home: REL_LEAD + '<path d="M112 26l16-13 16 13"/><path d="M116 23v18h24V23"/><path d="M125 41v-8h6v8"/>',
};

// Кто они друг другу + две шкалы, как в «Симс 4»: дружба (зелёная) и романтика (розовая); в минусе — красные, около нуля — серые
let REL_THEME = '';
function relPlate(c) {
    const met = !!c.impression && !c.unmet;
    const rel = c.rel || seedRel(c);
    const st = relStatus(rel, met);
    const f = rel ? (rel.friend || 0) : 0;
    const r = rel ? (rel.romance || 0) : 0;
    const fl = friendLevel(f);
    const rl = romanceLevel(r);
    const tone = (v, lo) => (v <= -lo ? 'neg' : (v < lo ? 'mid' : 'pos'));
    const log = (c.relLog || []).slice(-1)[0];
    const bar = (cls, ic, cap, lvl, v, t, tip) => `
          <div class="iw-rel-bar ${cls} iw-rel-${t}" title="${esc(tip)}">
            <span class="iw-rel-cap">${icon(ic)}<span>${cap}</span><em>${esc(lvl)}</em></span>
            <span class="iw-rel-track"><span class="iw-rel-fill" style="left:${v < 0 ? 50 + v / 2 : 50}%;width:${Math.abs(v) / 2}%"></span><span class="iw-rel-ends"><i>−100</i><b>${v > 0 ? '+' + v : (v < 0 ? '−' + -v : '0')}</b><i>100</i></span></span>
          </div>`;
    const grp = REL_GROUP[st.key] || 'hello';
    // в «классических» темах — рисунки от руки; в остальных — свой набор под стиль темы
    const th = REL_THEMED[REL_THEME];
    const doodle = th ? `${th.link}<g transform="translate(104 2) scale(.9)">${th.m[grp]}</g>` : REL_DOODLE[grp];
    const art = th ? `${th.acc}<g transform="translate(64 10) scale(1.5)">${th.m[grp]}</g>` : REL_ART[grp];
    const hideRomance = st.key === 'kin' && isKinPlatonically({ rel });
    return `
      <div class="iw-rel iw-rel-${esc(st.key)}">
        <div class="iw-rel-head">
          <div class="iw-rel-badge" title="${esc(log && log.why ? `${log.from ? log.from + ' → ' : ''}${log.to}: ${log.why}` : 'Кто вы друг другу')}">
            <span class="iw-rel-ico">${icon(REL_ICON[st.key] || 'heart')}</span><b>${esc(st.label)}</b>
          </div>
          <svg class="iw-rel-doodle${th ? ' iw-rel-th' : ''}" viewBox="0 0 150 48" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${doodle}</svg>
        </div>
        <div class="iw-rel-bars">
          ${bar('iw-rel-fr', 'handshake', 'Дружба', fl[1], f, tone(f, 20), `Дружба: ${signed(f)} — ${fl[1]}. Как в «Симс»: ноль посередине, вправо — теплее, влево — хуже`)}
          ${hideRomance ? '' : bar('iw-rel-ro', 'heart', 'Романтика', rl[1], r, tone(r, 10), `Романтика: ${signed(r)} — ${rl[1]}. Ноль — романтики нет; вправо — симпатия и любовь, влево — неловкость и отвращение`)}
        </div>
        <div class="iw-rel-art${th ? ' iw-rel-th' : ''}" aria-hidden="true"><svg class="iw-rel-main" viewBox="0 0 200 92" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${art}</svg></div>
      </div>`;
}

// ===== «Симулятор жизни»: значки из пака иконок — у желаний, страхов, мечты и черт (по смыслу текста) =====
const SIMS_W = [
    [/поцел|губ|страстн[оа] цел/, 'kiss'], [/букет|цвет[ыо]|роз[уаы]\b/, 'bouquet'], [/роз[ауы]\b/, 'rose'],
    [/страст|влечен|переспат|близост|интим|соблазн|жела[тью] его|жела[тью] её|постел/, 'passion'],
    [/обня|прижа|согре|утеш|ласк|уютн|плед|нежност/, 'snuggle'],
    [/извин|помир|прост[иь]|примир|заглад/, 'apologize'], [/договор|соглас|пожат|рукопож|перемир|партн/, 'handshake'],
    [/вылеч|исцел|перевяз|лекар|здоров|залеч|рану|бинт/, 'heal'], [/ванн|помыт|искуп|душ\b|смыть/, 'bath'],
    [/гитар|бар[ды]/, 'guitar'], [/пианин|рояль|клавиш|сыгра/, 'piano'], [/скрипк/, 'violin'],
    [/звёзд|звезд|телескоп|небо\b|космос/, 'stars'], [/лун[ауы]|полнолуч|ноч[ьи]/, 'moon'],
    [/зель|маги|колд|чар[ы]|заклинан|артефакт|эликсир/, 'magic'], [/позвон|телеф|созвон|смс|связаться/, 'phone'],
    [/машин|поехать|отвез|за рул|авто\b|тачк/, 'car'], [/фото|снимок|запечатл|камер/, 'camera'],
    [/дневник|запис|тетрад|заметк|письм|напис/, 'journal'], [/бриллиант|драгоц|кристалл|алмаз|клад/, 'diamond'],
    [/костёр|костер|поход|палатк|лагер/, 'camp'], [/покур|сигарет|табак|затяжк|дым\b/, 'smoke'],
    [/свобод|вырват|улет|крыл|освобод|независим/, 'freedom'], [/помол|молит|бог[уа]|храм|церк|благослов/, 'prayer'],
    [/брак|свадьб|жени|замуж|помолв|кольц|невест|жених/, 'ring'],
    [/защит|оград|спас|охран|уберечь|прикры/, 'shield'], [/денег|деньг|богат|заработ|золот|монет|долг|казн/, 'money'],
    [/власт|трон|корон|импер|корол|правит|двор[ауео ]|престол/, 'crown'], [/тайн|секрет|выясн|узна|расслед|разгад|понять/, 'search'],
    [/книг|учи|изуч|прочит|знани|науч/, 'book'], [/работ|карьер|служб|контракт|сделк|дел[оа]\b|поручен/, 'work'],
    [/ед[аыу]\b|поесть|ужин|обед|завтрак|приготов|накорм/, 'food'], [/выпи|вин[оа]|бокал|напит/, 'wine'], [/ча[йя]\b|кофе/, 'tea'],
    [/спать|выспа|отдох|отдых|покой|сон\b/, 'bed'], [/побед|выигр|лучш|соревн|турнир|превзойти/, 'trophy'],
    [/друз|дружб|друг/, 'friends'], [/подар/, 'gift'], [/драк|удар|бой|сраж|отомст|месть|наказ|проучи/, 'fight'],
    [/музык|песн|спе[тл]/, 'music'], [/рисов|картин|творч/, 'paint'], [/путеш|уехать|сбеж|дорог|увидеть мир/, 'trip'],
    [/дом\b|дома\b|домой|уют/, 'home'], [/ребён|ребен|дет[еи]|сын|доч/, 'baby'], [/смех|рассмеш|шут|весел|позабав/, 'joke'],
    [/довери|уваж|приня|признан/, 'trust'], [/танц/, 'dance'], [/ключ|отпер|открыть/, 'key'],
    [/любв|любим|сердц|роман|свидан|влюб|нрав/, 'heart'], [/поговор|разговор|сказать|призна|объясн|расспрос|говор/, 'talk'],
    [/тепл|приют/, 'hug'], [/крыль|парит/, 'wings'],
];
const SIMS_W_ANY = ['star', 'cloud', 'shoot', 'bulb', 'rainbow', 'hearts', 'chest', 'diamond', 'stars', 'freedom', 'moon', 'snuggle'];
const SIMS_F = [
    [/преда[тл]|измен|удар в спин|нож в спин/, 'betray'], [/развод|брос[иа]т|расстав|разлуч|оставит одну|оставит одног/, 'divorce'],
    [/увяд|потер[яе]|завял|несчастн[аой] люб|не взаим/, 'deadrose'],
    [/разобл|узнают|раскро[ею]|тайн[ауы]|секрет|шантаж|компромат/, 'secret'],
    [/потер[яе] контрол|марионет|власт над|подчин|управл|свобод[уы]|зависим/, 'control'],
    [/плен|заключ|тюрьм|клетк|арест|заперт|оков|цеп[иь]/, 'cage'],
    [/кров[ьи]|ран[ауы]|увеч|боль\b|насили|изби|пыток|пытк/, 'blood'],
    [/нищет|бедност|долг|банкрот|разор|без грош|без дом|голод/, 'poverty'],
    [/болезн|забол|эпидем|инфекц|лихорад|смертельн|неизлеч|слаб[ыа] здоров/, 'sick'],
    [/ссор|скандал|крик|конфликт|переруг|ругн/, 'argue'],
    [/позор|стыд|унижен|насмеш|опозор|осме[яю]|смешн/, 'humiliate'],
    [/толп|люд[ие]|наблюд|след[яи]|чужи[ех] глаз|осуд|осужд|сплетн/, 'crowd'],
    [/прошл|не успе|опозд|время|постарет|старост|забуд/, 'past'],
    [/лож[ьи]|обман|врат|притвор|лицемер|фальш|претвор/, 'lie'],
    [/войн|битва|резн|побоищ|кровав|вторжен|клинк|меч/, 'war'],
    [/прокл|сглаз|порч|колд|ведьм|ритуал|демон|нечист/, 'curse'],
    [/утон|затонул|волн[ыа]|шторм|вод[аыу]|глубин/, 'drown'],
    [/гроз|молн|буря|ураган|непогод/, 'storm'],
    [/отрав|яд\b|ядом|токсич|смерть от/, 'poison'],
    [/ловуш|западн|капкан|попаст|подстав|безвыход/, 'trap'],
    [/смерт|умер|умр|погиб|убьют|убит|гибел|казн/, 'death'], [/одиноч|один\b|одна\b|брош|покину|оставят|никому не нуж/, 'alone'],
    [/отверж|разлюб|разбит|сердц|любов/, 'heart'], [/стыд/, 'shame'],
    [/суд\b|суда|закон|приговор/, 'law'], [/работ|карьер|должност|служб/, 'work'],
    [/отец|отц|мать|матер|семь|род[ауе ]/, 'family'], [/призрак|дух[аи ]|кошмар/, 'ghost'], [/огон|пожар|плам|сгор/, 'fire'],
    [/холод|снег|зим/, 'cold'], [/учеб|экзам|школ/, 'school'],
    [/взгляд/, 'judge'], [/чудовищ|монстр|зверь|звер[яи]/, 'beast'], [/тьм|темнот|мрак|безум|сойти с ума|себя/, 'dark'],
    [/честь|слава|репутац|имя\b/, 'pedestal'], [/донос|напиш|документ|контракт|бумаг/, 'pen'], [/вещ|краж|вор|потерят/, 'bag'],
    [/провал|не справ|неуда|утрат|разруш|распад|рухн|сил[уы]/, 'fail'],
];
const SIMS_F_ANY = ['fail', 'judge', 'ghost', 'alone', 'dark', 'past', 'secret', 'trap', 'betray', 'deadrose'];
const SIMS_T = [
    [/цинич|циник|скепт|насмеш|ядовит|язвит/, 'cynic'],
    [/стоич|стоик|крем[ен]|непреклон|выдержан|невозмут/, 'stoic'],
    [/защитн|опек|оберег|заботн|заступн/, 'protective'],
    [/сломл|травмир|надлом|изранен|хрупк|уязвим/, 'broken'],
    [/бунтар|мятеж|дерзк|непокор|своеволь|неукрот/, 'rebel'],
    [/кокет|флирт|игрив|обольст|соблазн|ловелас|шарм/, 'flirty'],
    [/одержим|собствен|помеш|фанат|навязч/, 'obsessive'],
    [/эмпат|чутк|сочувств|понимающ|душевн/, 'empath'],
    [/трудогол|делов|работоспос|усидч|усерд|карьерист/, 'workaholic'],
    [/скрытн|таинств|молчал|недогово|загадоч/, 'secretive'],
    [/саркаст|иронич|ехидн|едк|подкол/, 'sarcastic'],
    [/мстит|злопам|беспощ|непрощ/, 'vengeful'],
    [/бесстраш|храбр|отваж|неустраш|геро[йя]|мужеств/, 'fearless'],
    [/мист|колд|оккульт|экстрас|ведьм|духовн|предсказ|провид/, 'mystic'],
    [/прагмат|практич|делови|расчётл|расчетл|трезв|рационал/, 'pragmatic'],
    [/меланхол|грустн|печал|тоскл|задумч|элегич/, 'melancholic'],
    [/лидер|команд|вожак|авторит|влиятел|ведущ/, 'leader'],
    [/уличн|житейс|бывал|ушл|ловк|проворн|авантюр/, 'streetwise'],
    [/мягк|кротк|нежност|деликат|берег|ласков/, 'gentle'],
    [/дисципл|собран|строг|вышкол|методич|точн/, 'disciplined'],
    [/харизм|артист|притяг|обаят|краснореч|выразит/, 'charisma'],
    [/упрям|несгиб|твердолоб|настойч/, 'stubborn'],
    [/независим|самостоят|вольнолюб|свободолюб/, 'independent'],
    [/парано|подозрит|мнител|насторож|недовер|бдител/, 'paranoid'],
    [/драмат|театрал|экспресс|впечатл|бунту|страдал/, 'dramatic'],
    [/щедр|великодуш|радушн|хлебосол|бескорыст/, 'generous'],
    [/жесток|бессердеч|безжалост|суров|тира[н]|деспот/, 'cruel'],
    [/благород|рыцар|галант|честн|великодуш|достой/, 'chivalrous'],
    [/сов[аы]|ночн|полуноч|бессон/, 'nightowl'],
    [/мудр|рассудит|дальновид|проницат|осведом/, 'wise'],
    [/див[аы]|каприз|гламур|звёздн|звездн|пафос|роскош/, 'diva'],
    [/липуч|навязч|привязч|боится бро|ревнив/, 'clingy'],
    [/добр|заботл|милосерд|отзывч/, 'kind'], [/романт|нежн|чувствен/, 'romantic'], [/страст|пылк/, 'passion'],
    [/умн|гени|интелл|аналит/, 'smart'], [/амбиц|честолюб|целеустрем|властн/, 'ambition'],
    [/зл[оаы]/, 'evil'], [/вспыльч|импульс|горяч|гнев|взрывн/, 'hot'], [/агресс|груб|вражд|резк/, 'mean'],
    [/весел|жизнерад|оптим|бодр|позитив|солнеч/, 'cheer'], [/шутн|озорн|дурач/, 'goof'], [/творч|креатив|мечтат|фантаз/, 'creative'],
    [/активн|спорт|энерг|подвиж/, 'active'], [/лен[иья]|безделн/, 'lazy'], [/общит|дружел|открыт|приветл|компан/, 'social'],
    [/одино|замкн|нелюдим|интроверт|отстран|сдержан/, 'loner'], [/завист/, 'jealous'],
    [/верн|предан|надёжн|надежн|ответств|долг/, 'loyal'], [/аккурат|педант|перфекц|порядоч|пунктуал/, 'perfect'],
    [/горд|высокомер|сноб|надмен|аристокр|изыскан|тщесл/, 'snob'], [/уверен|смел|решител|прямолин/, 'bold'],
    [/серьёзн|серьезн|мрачн|угрюм|холодн/, 'gloomy'], [/осторож/, 'suspect'],
    [/хитр|коварн|манипул|лжив|интриг/, 'sly'], [/любопыт|любозн/, 'curious'], [/жадн|меркант|скуп/, 'greedy'],
    [/чистопл|опрят/, 'neat'], [/неряш/, 'slob'], [/книж|начитан|учён|учен/, 'bookworm'], [/музык/, 'music'], [/природ|лесн/, 'nature'],
    [/семейн|материн|отцовск/, 'family'], [/гурман|прожор/, 'foodie'], [/нервн|тревож|пуглив|робк|застенч|стеснит/, 'shy'],
    [/стойк|выносл|непоколеб|твёрд|тверд|сильн/, 'tough'], [/справедл|прав[ды]/, 'honest'], [/самоотвер|жертвен/, 'noble'],
    [/спокойн|терпел|уравнов/, 'calm'], [/инфантил|ребяч/, 'childish'], [/тусов|гуляк|кутил/, 'party'],
    [/мил[аы]?[йя]?\b|очаров|послушн|покорн/, 'sweet'], [/громк|болтлив|шумн/, 'loud'], [/сонлив/, 'sleepy'],
    [/кошач|кошк|грац/, 'cat'], [/пёс|собак|ище/, 'dog'], [/эко|зелён|зелен|берег природ/, 'eco'], [/дик|звер|волч/, 'wolf'],
];
const SIMS_T_ANY = ['ambition', 'creative', 'kind', 'cheer', 'bold', 'smart', 'social', 'loyal', 'honest', 'sweet', 'stoic', 'charisma', 'mystic', 'wise', 'pragmatic', 'gentle'];
const SIMS_D = [
    [/родственн|вторая половин|вечн[аой] люб|судьб[ауы] с/, 'soulmate'],
    [/мест[ьи]|отомст|поквит|расплат|наказ/, 'revenge'],
    [/искуп|прощен|измениться к луч|начать сначала|новый лист|очист/, 'redemption'],
    [/выжит|уцелет|пережит|продержат|спастись/, 'survive'],
    [/справедл|правосуд|суд\b|виновн|чест[ьи]|правд[уы]/, 'justice'],
    [/династ|наслед|род[ау]|поколен|фамил/, 'lineage'],
    [/тайн|разгад|раскр|истин|расслед|загадк/, 'mystery'],
    [/трон|корон|править|импер|королевств|власт/, 'throne'],
    [/книг|роман|написат|автор|писат|истори/, 'author'],
    [/одиночк|волк|не зависеть|сам по себе|сама по себе/, 'lonewolf'],
    [/исцел|вылеч|врач|лекар|спасат жизн/, 'heal'],
    [/мир\b|гармон|спокой|тишин|согласи/, 'peace'],
    [/любов|семь|брак|свадьб|сердц/, 'heart'], [/мир[ауе ]?\b|стран|народ|госуд|город/, 'world'],
    [/богат|деньг|состояни|золот/, 'gold'], [/знани|наук|мудр/, 'mind'], [/сил[уаы]|мощ|воин|бой|сильн|побед/, 'power'],
    [/творч|искусств|музык|песн|картин/, 'art'], [/слав|извест|призна|сцен/, 'fame'], [/свобод|путеш|вырваться|сбежать/, 'free'],
    [/дом\b|дома|уют|покой/, 'home'], [/друз|люд[ие]|общин|команд/, 'people'], [/дет[еия]|ребён|ребен|сын|доч/, 'family'],
    [/спас|защит|помо|добр/, 'angel'], [/кухн|готов|повар/, 'chef'], [/природ|лес|сад/, 'nature'], [/маск|себя|человеком|собой/, 'mask'],
];
const SIMS_D_ANY = ['bulb', 'coin', 'book', 'gold', 'soulmate', 'mystery', 'peace', 'throne'];
function simsHash(t) { let h = 0; for (const ch of String(t || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function simsPick(text, map, any) {
    const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
    for (const [re, k] of map) if (re.test(t)) return k;
    return any[simsHash(t) % any.length];
}
const SIMS_IMG_BASE = (() => {
    try { return new URL('../icons/sims/', import.meta.url).href; }
    catch { return 'icons/sims/'; }
})();
function simsIco(prefix, text, cls = '') {
    if (REL_THEME !== 'sims') return '';
    const map = { w: [SIMS_W, SIMS_W_ANY], f: [SIMS_F, SIMS_F_ANY], t: [SIMS_T, SIMS_T_ANY], d: [SIMS_D, SIMS_D_ANY] }[prefix];
    const k = simsPick(text, map[0], map[1]);
    return `<span class="iw-si${cls ? ' ' + cls : ''}" style="--si:url('${SIMS_IMG_BASE}${prefix}-${k}.webp')" aria-hidden="true"></span>`;
}

function renderWants(c, L) {
    // закреплённые (и ещё не исполненные) желания — наверху списка
    const ordered = (c.wants || []).map((w, i) => ({ w, i }));
    const top = x => (x.w.pinned && x.w.status !== 'done' && x.w.status !== 'dropped' ? 0 : 1);
    ordered.sort((a, b) => top(a) - top(b) || a.i - b.i);
    const items = ordered.map(({ w, i }) => {
        const done = w.status === 'done';
        const dropped = w.status === 'dropped';
        const pin = !done && !dropped
            ? `<button type="button" class="iw-mini iw-want-pin${w.pinned ? ' on' : ''}" data-iw-want-pin="${i}" title="${w.pinned ? 'Закреплено: не изменится, пока не исполнится. Нажми, чтобы открепить' : 'Закрепить желание: оно останется, пока не исполнится'}" aria-pressed="${!!w.pinned}">${icon(w.pinned ? 'pin' : 'unpin')}</button>`
            : '';
        return `
      <li class="iw-want${done ? ' done' : ''}${dropped ? ' dropped' : ''}${w.pinned && !done ? ' pinned' : ''}">
        <span class="iw-box">${done ? ICON_CHECK : ''}</span>${simsIco('w', w.text, 'iw-si-want')}
        <span class="iw-item-main"><span class="iw-row-tools">${pin}${done && w.unclaimed ? '' : delBtn('wants', i)}</span><span class="iw-want-text">${ce(w.text)}${done && !w.unclaimed ? ' <b class="iw-tag">Сбылось</b>' : ''}${dropped ? ' <b class="iw-tag">Уже неважно</b>' : ''}</span>${done && w.unclaimed ? `<button type="button" class="iw-claim" data-iw-want-claim="${i}" title="Желание сбылось! Забрать награду — монеты придут в кошелёк, желание уйдёт из списка">${icon('gift')}<span>Забрать награду</span><b>+${Number(w.unclaimed)}${icon('coin')}</b></button>` : ''}</span>
      </li>`;
    }).join('');
    return `
    <section class="iw-block iw-b-wants">
      ${blockHead('wants', esc(L.wants), wishTools('wants'))}
      ${items ? `<ul class="iw-list">${items}</ul>` : '<div class="iw-muted">Ничего особенного</div>'}
      ${(() => {
        // несколько несобранных наград — одна кнопка на все сразу
        const open = (c.wants || []).filter(w => w.status === 'done' && w.unclaimed);
        if (open.length < 2) return '';
        const sum = open.reduce((n, w) => n + (Number(w.unclaimed) || 0), 0);
        return `<button type="button" class="iw-claim iw-claim-all" data-iw-want-claim-all title="Забрать награды за все сбывшиеся желания: монеты придут в кошелёк, желания уйдут из списка">${icon('gift')}<span>Забрать все награды · ${open.length}</span><b>+${sum.toLocaleString('ru-RU')}${icon('coin')}</b></button>`;
      })()}
    </section>`;
}

const wishTools = (kind) => (WISH_BUSY
    ? `<span class="iw-dream-tools"><button type="button" class="iw-mini iw-mini-stop" data-iw-stop="wishes" title="Остановить: желания и страхи останутся прежними" aria-label="Остановить">${icon('stop')}</button></span>`
    : `<span class="iw-dream-tools"><button type="button" class="iw-mini" data-iw-wishes="regen" title="Придумать желания и страхи заново (закреплённые желания останутся)">${icon('dice')}</button></span>`);
const FEAR_POWER = { 1: 'слабый', 2: 'сильный', 3: 'очень сильный' };

function renderFears(c, L) {
    const items = (c.fears || []).map((f, i) => {
        const fs = Math.max(1, Math.min(3, Math.round(safeNum(f.strength, 1))));
        const st = f.status === 'realized' || f.status === 'gone' ? f.status : 'active';
        return `
      <li class="iw-fear iw-fs-${fs}${st !== 'active' ? ' ' + st : ''}">
        <span class="iw-fear-mark" aria-hidden="true">${icon('ghost')}</span>${simsIco('f', f.text, 'iw-si-fear')}
        <span class="iw-item-main"><span class="iw-row-tools">${delBtn('fears', i)}</span><span class="iw-fear-text">${ce(f.text)}</span> <span class="iw-fear-power">${ce(f.level || FEAR_POWER[fs])}</span>${st === 'realized' ? ' <b class="iw-tag">Сбылся</b>' : ''}${st === 'gone' ? ' <b class="iw-tag">Прошёл</b>' : ''}${st !== 'active' ? `<button type="button" class="iw-claim iw-fear-cross" data-iw-fear-cross="${i}" title="${st === 'realized' ? 'Страх сбылся — вычеркнуть его из списка' : 'Страх прошёл — вычеркнуть его из списка'}">${icon('check')}<span>Вычеркнуть</span></button>` : ''}</span>
      </li>`;
    }).join('');
    return `
    <section class="iw-block iw-b-fears">
      ${blockHead('fears', esc(L.fears), wishTools('fears'))}
      ${items ? `<ul class="iw-list">${items}</ul>` : '<div class="iw-muted">Ничего не пугает</div>'}
    </section>`;
}

function dreamTools(c, busy) {
    const pinned = !!(c.dream && c.dream.pinned);
    return `<span class="iw-dream-tools">
      <button type="button" class="iw-mini${pinned ? ' on' : ''}" data-iw-dream="pin" title="${pinned ? 'Мечта закреплена — не изменится. Нажми, чтобы отпустить' : 'Закрепить мечту: она не будет меняться'}" aria-pressed="${pinned}">${icon(pinned ? 'pin' : 'unpin')}</button>
      ${busy
        ? `<button type="button" class="iw-mini iw-mini-stop" data-iw-stop="dream" title="Остановить: мечта останется прежней" aria-label="Остановить">${icon('stop')}</button>`
        : `<button type="button" class="iw-mini" data-iw-dream="regen" title="${pinned ? 'Сначала открепи мечту' : 'Придумать мечту заново'}"${pinned ? ' disabled' : ''}>${icon('dice')}</button>`}
    </span>`;
}

// Мечта исполнена: большая кнопка «Выбрать новую мечту», потом — варианты на выбор
function dreamDoneBox(c, opts) {
    const busy = opts.dreamBusy === true || (!!opts.dreamBusy && opts.dreamBusy === opts.key);
    const list = c.dreamOptions || [];
    if (list.length) {
        return `<div class="iw-dream-done"><div class="iw-dream-done-cap">${icon('sparkle')}<span>Мечта исполнена. Какой будет новая?</span></div>
        <div class="iw-dream-opts">${list.map((o, i) => `<button type="button" class="iw-dream-opt" data-iw-dream-pick="${i}"${busy ? ' disabled' : ''}><b>${esc(o.title)}${o.plus ? `, <span class="iw-dream-plus">${esc(o.plus)}</span>` : ''}</b>${o.why ? `<small>${ce(o.why)}</small>` : ''}<span class="iw-dream-opt-steps">${o.steps.length} ${plural(o.steps.length, 'этап', 'этапа', 'этапов')}</span></button>`).join('')}</div>
        <button type="button" class="iw-mini-btn iw-btn iw-dream-more" data-iw-dream="choose"${busy ? ' disabled' : ''}>${icon('dice')}<span>${busy ? 'Придумываю…' : 'Другие варианты'}</span></button></div>`;
    }
    return `<div class="iw-dream-done"><div class="iw-dream-done-cap">${icon('sparkle')}<span>Мечта исполнена!</span></div>
      <button type="button" class="iw-btn iw-dream-new${busy ? ' iw-spin' : ''}" data-iw-dream="choose"${busy ? ' disabled' : ''}>${icon('star')}<span>${busy ? 'Придумываю варианты…' : 'Выбрать новую мечту'}</span></button></div>`;
}
function renderDream(c, L, opts = {}) {
    if (!c.dream) {
        return `<section class="iw-block iw-b-dream">${blockHead('dream', esc(L.dream), dreamTools(c, opts.dreamBusy === true || (!!opts.dreamBusy && opts.dreamBusy === opts.key)))}<div class="iw-muted">Ещё не ясна</div></section>`;
    }
    const steps = dedupeSteps(c.dream.steps); // старые дневники могли записать один этап дважды
    const done = steps.filter(s => s.done).length;
    const fulfilled = steps.length > 0 && done === steps.length;
    const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;
    const dreamInner = `
      <div class="iw-dream-title">${simsIco('d', c.dream.title + ' ' + (c.dream.plus || ''), 'iw-si-dream')}${REL_THEME === 'sims' ? '<span class="iw-dream-tt">' : ''}${esc(c.dream.title)}${c.dream.plus ? `${/^[…,;:—–-]/.test(c.dream.plus.trim()) ? ' ' : ', '}<span class="iw-dream-plus">${esc(c.dream.plus.trim())}</span>` : ''}${REL_THEME === 'sims' ? '</span>' : ''}</div>
      <div class="iw-dream-bar" style="--dream-pct:${pct}%" aria-hidden="true"><span></span></div>
      ${fulfilled ? `<div class="iw-dream-stamp">${icon('check')}<span>Исполнена</span></div>` : ''}
      <ol class="iw-steps">${steps.map(s => `<li class="iw-step${s.done ? ' done' : ''}"><span class="iw-star">${s.done ? '★' : '☆'}</span><span>${ce(s.text)}</span></li>`).join('')}</ol>
      ${steps.length && done === steps.length ? dreamDoneBox(c, opts) : ''}`;
    return `
    <section class="iw-block iw-b-dream${c.dream.pinned ? ' pinned' : ''}${fulfilled ? ' iw-dream-fulfilled' : ''}">
      ${blockHead('dream', esc(L.dream), `<span class="iw-count">${done} из ${steps.length}</span>${dreamTools(c, opts.dreamBusy === true || (!!opts.dreamBusy && opts.dreamBusy === opts.key))}`)}
      ${spoilerWrap(spoilerId('dream', opts.key || c.name), dreamInner, { cls: 'iw-sp-dream' })}
    </section>`;
}

function traitChip(t, i, charKey = '') {
    const kind = ['base', 'new', 'up', 'down', 'gone'].includes(t.kind) ? t.kind : 'base';
    const gone = kind === 'gone';
    const acquired = kind === 'new' || !!t.kept || (gone && t.was === 'new');
    const mark = kind === 'up' ? '<span class="iw-trait-mark">Усилилась</span>' : (kind === 'down' ? '<span class="iw-trait-mark">Слабеет</span>' : (gone ? '<span class="iw-trait-mark">Ушла</span>' : ''));
    const tools = gone
        ? `<button type="button" class="iw-trait-tool" data-iw-trait="back:${i}" title="Вернуть черту: событие её не сломало" aria-label="Вернуть черту">${icon('rotate')}</button>`
        : `${kind === 'new' ? `<button type="button" class="iw-trait-tool" data-iw-trait="keep:${i}" title="Сделать постоянной: перенести в основные черты" aria-label="Сделать постоянной">${icon('tobase')}</button>` : ''}${delBtn('traits', i)}`;
    const leftN = Math.max(0, Math.round(safeNum(t.left, 0)));
    const left = gone && leftN ? `<span class="iw-trait-left">${leftN > 1 ? 'исчезнет через ' + leftN + ' ' + plural(leftN, 'ответ', 'ответа', 'ответов') : 'исчезнет после следующего ответа'}</span>` : '';
    // «Подробнее»: откуда черта у персонажа, а у приобретённой — какое событие её породило.
    const more = [];
    if (t.about) more.push(`<p>${esc(t.about)}</p>`);
    if (t.why) more.push(`<p class="iw-trait-origin"><b>${kind === 'up' ? 'Усилилась' : (kind === 'down' ? 'Слабеет' : (gone ? 'Ушла' : 'Появилась'))}:</b> ${ce(t.why)}</p>`);
    if (!more.length) more.push(`<p class="iw-muted">${acquired ? 'Подробности появятся после следующего разбора.' : 'Откуда эта черта, станет ясно после разбора «Всё сразу» или «Лорбук».'}</p>`);
    const keptMark = t.kept ? '<span class="iw-trait-mark iw-trait-kept">Приобретена</span>' : '';
    const detKey = charKey ? `${charKey}:${t.name}` : '';
    return `
      <span class="iw-trait iw-k-${kind}${acquired ? ' iw-acquired' : ''}">
        <span class="iw-trait-head">
        <details class="iw-trait-det"${detKey ? ` data-iw-trait-det="${esc(detKey)}"` : ''}${detKey && TRAIT_OPEN[detKey] ? ' open' : ''}>
          <summary class="iw-trait-name" title="Подробнее о черте">${simsIco('t', t.name, 'iw-si-trait')}<span class="iw-trait-label">${ce(t.name)}</span>${keptMark}${mark}<span class="iw-trait-chev" aria-hidden="true">${icon('chevron')}</span></summary>
          <span class="iw-trait-more">${more.join('')}</span>
        </details>
        <span class="iw-trait-tools">${tools}</span>
        </span>
        ${left}
      </span>`;
}

// Тип личности (16 типов) и темперамент — отдельный блок «про персонажа»:
// общее описание типа и то, как он проявляется именно в этом персонаже.
// Общие описания — в роде персонажа: [он, она].
export const PTYPE_TEXT = {
    INTJ: ['Стратег с планом на всё: независим, рационален, видит систему там, где другие видят хаос.', 'Стратег с планом на всё: независима, рациональна, видит систему там, где другие видят хаос.'],
    INTP: ['Изобретательный мыслитель: любопытен, ищет логику во всём, легко уходит в свои мысли.', 'Изобретательный ум: любопытна, ищет логику во всём, легко уходит в свои мысли.'],
    ENTJ: ['Прирождённый лидер: решителен, требователен, умеет вести людей к цели.', 'Прирождённый лидер: решительна, требовательна, умеет вести людей к цели.'],
    ENTP: ['Остроумный спорщик: любит идеи и вызовы, ломает шаблоны, быстро соображает.', 'Остроумная спорщица: любит идеи и вызовы, ломает шаблоны, быстро соображает.'],
    INFJ: ['Тихий идеалист: глубоко чувствует людей, живёт по внутренним принципам, стремится помогать.', 'Тихая идеалистка: глубоко чувствует людей, живёт по внутренним принципам, стремится помогать.'],
    INFP: ['Мечтатель с большим сердцем: живёт ценностями, раним, ищет смысл и гармонию.', 'Мечтательница с большим сердцем: живёт ценностями, ранима, ищет смысл и гармонию.'],
    ENFJ: ['Вдохновляющий лидер: харизматичен, заботится о других и умеет их сплотить.', 'Вдохновляющий лидер: харизматична, заботится о других и умеет их сплотить.'],
    ENFP: ['Энтузиаст: открыт, общителен, загорается идеями и людьми.', 'Энтузиастка: открыта, общительна, загорается идеями и людьми.'],
    ISTJ: ['Надёжный и последовательный: ценит факты, порядок и данное слово.', 'Надёжная и последовательная: ценит факты, порядок и данное слово.'],
    ISFJ: ['Тёплый хранитель: внимателен к близким, предан, тихо заботится.', 'Тёплая хранительница: внимательна к близким, предана, тихо заботится.'],
    ESTJ: ['Организатор: любит порядок и правила, берёт ответственность на себя.', 'Организатор: любит порядок и правила, берёт ответственность на себя.'],
    ESFJ: ['Душа компании: заботлив, общителен, ему важно, чтобы всем было хорошо.', 'Душа компании: заботлива, общительна, ей важно, чтобы всем было хорошо.'],
    ISTP: ['Практик: хладнокровен, изобретателен, лучше всего понимает мир руками.', 'Практик: хладнокровна, изобретательна, лучше всего понимает мир руками.'],
    ISFP: ['Свободный художник: живёт моментом, чуток к красоте, не любит рамок.', 'Свободная творческая душа: живёт моментом, чутка к красоте, не любит рамок.'],
    ESTP: ['Человек действия: смел, азартен, хорошо чувствует обстановку здесь и сейчас.', 'Человек действия: смела, азартна, хорошо чувствует обстановку здесь и сейчас.'],
    ESFP: ['Звезда момента: спонтанен, энергичен, любит людей и внимание.', 'Звезда момента: спонтанна, энергична, любит людей и внимание.'],
};
export const PTYPE_TAIL = {
    A: [['уверенный', 'спокойно держит удар'], ['уверенная', 'спокойно держит удар']],
    T: [['беспокойный', 'требователен к себе, остро переживает'], ['беспокойная', 'требовательна к себе, остро переживает']],
};
export const TEMPER_TEXT = {
    choleric: ['Быстрый и горячий: решителен, вспыльчив, легко заводится и так же быстро остывает.', 'Быстрая и горячая: решительна, вспыльчива, легко заводится и так же быстро остывает.'],
    sanguine: ['Живой и лёгкий: общителен, оптимистичен, быстро переключается и не держит зла.', 'Живая и лёгкая: общительна, оптимистична, быстро переключается и не держит зла.'],
    phlegmatic: ['Спокойный и ровный: раскачивается не сразу, зато надёжен и почти никогда не теряет самообладания.', 'Спокойная и ровная: раскачивается не сразу, зато надёжна и почти никогда не теряет самообладания.'],
    melancholic: ['Чуткий и глубокий: остро переживает, раним, внимателен к мелочам и настроениям.', 'Чуткая и глубокая: остро переживает, ранима, внимательна к мелочам и настроениям.'],
};
const byGender = (pair, g) => (Array.isArray(pair) ? pair[g === 'f' ? 1 : 0] : pair || '');

function renderPersona(c, L, opts = {}) {
    const rawPtype = String(c.ptype || '');
    const code = rawPtype.slice(0, 4);
    const name = PTYPES[code];
    const grp = ptypeGroup(code);
    const tail = rawPtype.length > 5 ? rawPtype.slice(5) : '';
    const g = genderOf(c.g, c.name, c.who);
    const tailPair = tail && PTYPE_TAIL[tail] ? byGender(PTYPE_TAIL[tail], g) : null;
    const cards = [];
    {
        // тип личности (MBTI): выбирается в окне в стиле темы — как знак зодиака
        const ptypeBtn = opts.key ? `<button type="button" class="iw-born-edit iw-pc-edit" data-iw-ptype="${esc(opts.key)}" title="${name ? 'Поменять тип личности или вернуть автовыбор' : 'Выбрать тип личности вручную'}" aria-label="${name ? 'Изменить тип личности' : 'Выбрать тип личности'}">${icon('feather')}</button>` : '';
        const ptypeBusy = !!(opts.key && opts.noteBusy === `ptype:${opts.key}`);
        const ptypeSub = name ? `${esc(PTYPE_GROUPS[grp] || '')}${c.ptypeManual ? ' · вручную' : ''}` : 'MBTI · выбери или разбери';
        cards.push(`
        <div class="iw-persona-card iw-pc-editable iw-pt-${grp || 'none'}">
          <div class="iw-persona-top">
            <span class="iw-persona-code">${name ? `${esc(code)}${tail ? `<i>-${esc(tail)}</i>` : ''}` : '?'}</span>
            <span class="iw-persona-name">${esc(name || 'Тип не выбран')}<small>${ptypeSub}</small></span>
            ${ptypeBtn}
          </div>
          ${name ? `<p class="iw-persona-general">${esc(byGender(PTYPE_TEXT[code], g))}${tailPair ? ` ${esc(tailPair[0].charAt(0).toUpperCase() + tailPair[0].slice(1))}: ${esc(tailPair[1])}.` : ''}</p>` : ''}
          ${ptypeBusy ? '<p class="iw-persona-own iw-muted">Подбираю описание под персонажа…</p>' : (name && c.ptypeNote ? spoilerWrap(spoilerId('ptype_note', opts.key || c.name), `<p class="iw-persona-own">${ce(c.ptypeNote)}</p>`, { cls: 'iw-sp-note' }) : '')}
        </div>`);
    }
    {
        // темперамент: тоже выбирается в окне в стиле темы
        const tm = TEMPERS[c.temper] ? c.temper : '';
        const tmBtn = opts.key ? `<button type="button" class="iw-born-edit iw-pc-edit" data-iw-temper="${esc(opts.key)}" title="${tm ? 'Поменять темперамент или вернуть автовыбор' : 'Выбрать темперамент вручную'}" aria-label="${tm ? 'Изменить темперамент' : 'Выбрать темперамент'}">${icon('feather')}</button>` : '';
        const tmBusy = !!(opts.key && opts.noteBusy === `temper:${opts.key}`);
        cards.push(`
        <div class="iw-persona-card iw-pc-editable iw-tm-${tm || 'none'}">
          <div class="iw-persona-top">
            <span class="iw-persona-code">${icon('flame')}</span>
            <span class="iw-persona-name">${esc(tm ? cap1(TEMPERS[tm]) : 'Не выбран')}<small>Темперамент${tm && c.temperManual ? ' · вручную' : (!tm ? ' · выбери или разбери' : '')}</small></span>
            ${tmBtn}
          </div>
          ${tm ? `<p class="iw-persona-general">${esc(byGender(TEMPER_TEXT[tm], g))}</p>` : ''}
          ${tmBusy ? '<p class="iw-persona-own iw-muted">Подбираю описание под персонажа…</p>' : (tm && c.temperNote ? spoilerWrap(spoilerId('temper_note', opts.key || c.name), `<p class="iw-persona-own">${ce(c.temperNote)}</p>`, { cls: 'iw-sp-note' }) : '')}
        </div>`);
    }
    const zKey = c.zodiac || (c.born && c.born.d && c.born.m ? zodiacOn(CAL_NOW, c.born.d, c.born.m) : '');
    const z = ZODIAC[zKey];
    // дату рождения можно вписать или поправить руками — она же попадает в календарь и на карточку
    const bornBtn = opts.key ? `<button type="button" class="iw-born-edit iw-pc-edit" data-iw-born="${esc(opts.key)}" title="${c.born ? 'Поправить дату рождения или знак зодиака' : 'Вписать дату рождения или выбрать знак зодиака'}" aria-label="${c.born ? 'Изменить' : 'Вписать'}">${icon('feather')}</button>` : '';
    {
        const born = c.born ? `${gw(g, 'Родился', 'Родилась', 'День рождения:')} ${esc(bornText(c.born, CAL_NOW))}` : 'Дата рождения не указана';
        cards.push(`
        <div class="iw-persona-card iw-pc-editable iw-zd-${z ? z.el : 'none'}">
          <div class="iw-persona-top">
            <span class="iw-persona-code iw-zodiac-glyph">${z ? `${z.glyph}\uFE0E` : icon('zodiac')}</span>
            <span class="iw-persona-name${pnLong(z ? z.name : 'Знак не ясен')}">${esc(z ? z.name : 'Знак не ясен')}<small>${born}</small></span>
            ${bornBtn}
          </div>
          ${z ? `<p class="iw-persona-general">${esc(z.text)}</p>` : ''}
        </div>`);
    }
    {
        // ориентация — из карточки, лорбука или описания персоны; если не названа, можно выбрать самой
        const ok = ORIENTS[c.orient] ? c.orient : '';
        const opts2 = ['<option value="">не указана</option>'].concat(Object.keys(ORIENTS).map(k => `<option value="${k}"${k === ok ? ' selected' : ''}>${esc(orientName(k, g))}</option>`)).join('');
        const pick = opts.key ? `<label class="iw-orient-pick iw-pc-edit" title="Выбрать ориентацию вручную — модель её больше не поменяет">${icon('feather')}<select data-iw-orient="${esc(opts.key)}" aria-label="Ориентация">${opts2}</select></label>` : '';
        const src = ok ? (c.orientManual ? 'выбрано вручную' : 'из карточки и лорбука') : 'в карточке не указана';
        cards.push(`
        <div class="iw-persona-card iw-pc-editable iw-or-${ok || 'none'}">
          <div class="iw-persona-top">
            <span class="iw-persona-code iw-orient-glyph">${icon('heart')}</span>
            <span class="iw-persona-name${pnLong(ok ? orientName(ok, g) : 'Ориентация не ясна')}">${esc(ok ? cap1(orientName(ok, g)) : 'Ориентация не ясна')}<small>Ориентация · ${src}</small></span>
            ${pick}
          </div>
          ${ok ? `<p class="iw-persona-general">${esc(ORIENTS[ok].text)}</p>` : ''}
        </div>`);
    }
    return `
    <section class="iw-block iw-b-persona">
      ${blockHead('persona', esc(L.persona || 'Тип личности'))}
      ${cards.length ? `<div class="iw-persona-grid">${cards.join('')}</div>` : '<div class="iw-muted">Определится при следующем разборе: «Всё сразу» или «Лорбук»</div>'}
    </section>`;
}

function renderTraits(c, L, charKey = '') {
    const list = (c.traits || []).map((t, i) => ({ t, i }));
    const isNew = t => t.kind === 'new' || (t.kind === 'gone' && t.was === 'new');
    const base = list.filter(x => !isNew(x.t));
    const gained = list.filter(x => isNew(x.t));
    if (!list.length) {
        return `<section class="iw-block iw-b-traits">${blockHead('traits', esc(L.traits))}<span class="iw-muted">Пока не разобрались</span></section>`;
    }
    return `
    <section class="iw-block iw-b-traits">
      ${blockHead('traits', esc(L.traits))}
      <div class="iw-trait-groups">
        <div class="iw-group iw-trait-row iw-trait-row-base">
          <div class="iw-trait-cap"><span class="iw-trait-cap-title">${esc(L.traitsBase)}</span>${base.length ? `<span class="iw-trait-count">${base.length}</span>` : ''}</div>
          <div class="iw-traits">${base.map(x => traitChip(x.t, x.i, charKey)).join('') || '<span class="iw-muted">—</span>'}</div>
        </div>
        <div class="iw-group iw-trait-row iw-trait-row-gained${gained.length ? '' : ' is-empty'}">
          <div class="iw-trait-cap"><span class="iw-trait-cap-title">${esc(L.traitsGained)}</span>${gained.length ? `<span class="iw-trait-count">${gained.length}</span>` : ''}<span class="iw-trait-cap-hint">после важных событий</span></div>
          ${gained.length ? `<div class="iw-traits">${gained.map(x => traitChip(x.t, x.i, charKey)).join('')}</div>` : '<span class="iw-muted iw-group-empty">Пока ничего</span>'}
        </div>
      </div>
    </section>`;
}

function renderChronicle(c, L) {
    const items = (c.log || []).map(e => `
      <li class="iw-log iw-ev-${safeCls(e.type, 'note')}">
        <span class="iw-log-icon">${icon(EVENT_ICONS[e.type] || 'star')}</span>
        <span class="iw-log-body"><b>${esc(eventTitle(e))}</b> ${ce(e.text)}</span>
        ${e.m !== null && e.m !== undefined ? `<span class="iw-log-at">#${esc(e.m)}</span>` : ''}
      </li>`).join('');
    return `
    <section class="iw-block iw-b-chronicle">
      ${blockHead('chronicle', esc(L.chronicle))}
      ${items ? `<ul class="iw-list iw-logs">${items}</ul>` : `<div class="iw-muted">${esc(L.chronicleEmpty)}</div>`}
    </section>`;
}

// Купленное и ещё действующее — приклеенными листочками с кнопкой «отменить» (монеты вернутся).
export function buffNotes(c, key) {
    const list = (c && c.buffs) || [];
    if (!list.length) return '';
    return `<div class="iw-notes" role="list">${list.map((b, i) => {
        const leftN = Math.max(0, Math.round(safeNum(b.left, 0)));
        const costN = Math.max(0, Math.round(safeNum(b.cost, 0)));
        const isProphecy = b.kind === 'prophecy';
        const kindCls = ['event', 'gift', 'prophecy'].includes(b.kind) ? b.kind : 'buff';
        const eff = isProphecy && b.effect ? String(b.effect).trim() : '';
        const shortEff = eff.length > 60 ? `${eff.slice(0, 57).trimEnd()}…` : eff;
        const subHtml = isProphecy
            ? `<small${eff ? ` title="${esc(eff)}"` : ''}>сбудется в ближайших сценах${shortEff ? `: ${ce(shortEff)}` : ''}</small>`
            : `<small>${b.kind === 'event' ? 'случится в следующем ответе' : b.kind === 'gift' ? 'подарит в ближайшей сцене' : `действует ещё ${leftN} ${plural(leftN, 'ответ', 'ответа', 'ответов')}`}</small>`;
        const rmTitle = isProphecy ? 'Убрать вещий сон' : `Отменить — монеты вернутся${costN ? ` (${costN})` : ''}`;
        return `
      <div class="iw-note iw-note-${kindCls}" role="listitem" style="--iw-tilt:${(i % 2 ? 1 : -1) * (1 + (i % 3) * 0.6)}deg">
        <span class="iw-note-pin" aria-hidden="true"></span>
        <span class="iw-note-ico">${icon(b.icon || (isProphecy ? 'moon' : (b.kind === 'event' ? 'sparkle' : 'potion')))}</span>
        <span class="iw-note-body"><b>${ce(b.title)}</b>${subHtml}</span>
        <button type="button" class="iw-note-x" data-iw-unbuy="${esc(key)}:${esc(b.id)}" title="${esc(rmTitle)}" aria-label="${isProphecy ? 'Убрать вещий сон' : 'Отменить'}">${icon('x')}</button>
      </div>`;
    }).join('')}</div>`;
}


// Категории наград: у каждой свой цвет и понятная подпись.
const REWARD_GROUPS = [
    { kind: 'buff', icon: 'potion', name: 'На время', hint: 'эффект на несколько ответов: настроение, сила, удача' },
    { kind: 'event', icon: 'sparkle', name: 'Событие', hint: 'случится в сюжете в следующем ответе' },
    { kind: 'gift', icon: 'gift', name: 'Подарок', hint: '' },
    { kind: 'collect', icon: 'gem', name: 'В коллекцию', hint: 'памятная вещь, остаётся навсегда' },
];

export function renderShop(c, theme, key, { shopBusy = false, purse = null, personaName = '', personaG = 'n', personaOwned = [], allOwned = [], buyOne = true } = {}) {
    const persona = null, forPersona = false;
    const own = !!c.persona; // лавка персоны игрока — только памятные вещи для неё
    const cg = genderOf(c.g, c.name, c.who);
    const cGen = declineName(c.name, 'gen', cg);
    const pGen = personaName ? declineName(personaName, 'gen', personaG) : '';
    const L = themeLabels(theme, cg);
    const pts = purse ?? (c.points || 0);
    const row = r => {
        const rCost = Math.max(0, Math.round(safeNum(r.cost, 0)));
        const rTurns = Math.max(0, Math.round(safeNum(r.turns, 0)));
        const rKind = safeCls(r.kind, 'buff');
        const rDesc = r.kind === 'collect' ? cleanKeepsakeDesc(r.desc || '') : (r.desc || r.effect || '');
        return `
      <li class="iw-reward iw-rk-${rKind}${pts < rCost || buyBlock(c, r.kind, buyOne) ? ' locked' : ''}${r.pinned ? ' pinned' : ''}">
        <span class="iw-rw-ico iw-rw-big">${icon(r.icon || 'gift')}</span>
        <span class="iw-rw-body"><b class="iw-rw-title">${ce(r.title)}</b>${r.forUser ? `<span class="iw-rw-for">для ${esc(pGen || 'тебя')}</span>` : ''}${rDesc ? `<span class="iw-rw-desc">${ce(rDesc)}</span>` : ''}${r.kind === 'buff' ? `<span class="iw-rw-kind">действует ${rTurns} ${plural(rTurns, 'ответ', 'ответа', 'ответов')}</span>` : ''}</span>
        <button type="button" class="iw-mini iw-shop-pin${r.pinned ? ' on' : ''}" data-iw-shop-pin="${esc(r.id)}" title="${r.pinned ? 'Закреплено: останется в лавке при «Подобрать заново» и после разборов — можно купить позже. Нажми, чтобы открепить' : 'Закрепить: награда не пропадёт при «Подобрать заново», можно купить позже'}" aria-pressed="${!!r.pinned}">${icon(r.pinned ? 'pin' : 'unpin')}</button>
        <button type="button" class="iw-buy" data-iw-buy="${esc(r.id)}"${pts < rCost || buyBlock(c, r.kind, buyOne) ? ' disabled' : ''} title="${esc(buyBlock(c, r.kind, buyOne) || (pts < rCost ? 'Не хватает очков' : 'Купить'))}">${icon(currencyIcon(theme))}<span>${rCost}</span></button>
      </li>`;
    };
    // купленное уходит с полки: действующее висит листочком, памятная вещь — уже на витрине
    const active = new Set((c.buffs || []).map(b => b.id));
    // памятная вещь или подарок уходят с полок всех лавок, если вещь уже получена (в том числе в другой формулировке)
    const ownedList = [...allOwned, ...personaOwned, ...(c.collection || []).map(x => x && x.title)].filter(Boolean);
    const shop = (c.shop || []).filter(r => !active.has(r.id) && !((r.kind === 'collect' || r.kind === 'gift') && ownedList.some(t => sameKeepsake(t, r.title))));
    const groups = REWARD_GROUPS.map(g => {
        if (own && g.kind !== 'collect') return '';
        const list = shop.filter(r => r.kind === g.kind);
        if (!list.length) return '';
        const gift = g.kind === 'collect' && persona
            ? `<div class="iw-gift-to" role="group" aria-label="Кому купить"><span class="iw-muted">Кому:</span><button type="button" class="iw-gift-opt${forPersona ? '' : ' on'}" data-iw-giftto="owner" aria-pressed="${!forPersona}">${esc(c.name)}</button><button type="button" class="iw-gift-opt${forPersona ? ' on' : ''}" data-iw-giftto="persona" aria-pressed="${forPersona}">${esc(persona.name)}</button></div>`
            : '';
        return `
    <div class="iw-rw-group iw-rg-${g.kind}${buyBlock(c, g.kind, buyOne) ? ' iw-rg-wait' : ''}">
      <div class="iw-rw-cat"><span class="iw-rw-cat-name">${icon(g.icon)}${g.kind === 'gift' ? `Подарок ${esc(pGen ? `для ${pGen}` : 'тебе')}` : g.name}</span><span class="iw-rw-cat-hint">${g.kind === 'gift' ? `${esc(c.name)} ${gw(cg, "сам", "сама", "сам")} подарит это в ближайшей сцене — как умеет и как сейчас относится` : (own && g.kind === 'collect' ? `вещи для ${esc(cGen)}, лягут в ${gw(cg, 'его', 'её', 'его')} коллекцию` : g.hint)}</span></div>${gift}
      <ul class="iw-list iw-rewards">${list.map(row).join('')}</ul>
    </div>`;
    }).join('');
    // лавку ещё ни разу не подбирали — кнопка «наполнить» на языке темы; уже подбирали — «Подобрать заново»
    const shopMade = (c.shop || []).length > 0;
    const firstLabel = SHOP_FIRST[theme] || 'Подобрать награды';
    return `
<button type="button" class="iw-back" data-iw-view="${own ? 'me' : 'main'}:${esc(key)}">${icon('back')}<span>к дневнику</span></button>
<section class="iw-block iw-b-shop">
  ${blockHead('rewards', esc(L.shop), `<span class="iw-points" title="${esc(`${Number(pts || 0).toLocaleString('ru-RU')} ${currencyWord(theme, pts)}`)}"><span class="iw-cheat-coin" data-iw-cheat="1">${icon(currencyIcon(theme))}</span><b>${shortPoints(pts)}</b></span>`)}
  <div class="iw-muted">${own ? `Памятные вещи для ${esc(cGen)}: покупаются за общие монеты чата и встают на витрину.` : `Начисляются (${esc(L.currency || 'монетки')}): желание +10, страх +5, этап мечты +25, мечта целиком +100, достижение +25 / +50 / +100. Награды подобраны под персонажа: ${esc(c.name)}.`}</div>
  <div class="iw-shop-top"><button type="button" class="iw-btn${shopBusy ? ' busy' : ''}" data-iw-shop="regen"${shopBusy ? ' disabled' : ''}>${icon(shopBusy ? 'rotate' : 'dice')}<span>${shopMade ? 'Подобрать заново' : esc(firstLabel)}</span></button></div>
  ${buffNotes(c, key)}
  ${groups || (shopMade ? '<div class="iw-empty">Всё уже куплено. Нажми «Подобрать заново» — появятся новые награды.</div>' : `<div class="iw-empty">Наград пока нет — нажми «${esc(firstLabel)}».</div>`)}
</section>`;
}

const SHOP_FIRST = {
    icq: 'Загрузить смайлы и подарки', vk: 'Найти подарки', sims: 'Заполнить магазин', bimbo: 'Хочу шопинг ♡',
    medieval: 'Наполнить лавку', china: 'Наполнить лавку', herbal: 'Собрать травы', arcana: 'Разложить талисманы',
    nav: 'Наполнить лавку', seance: 'Собрать подношения', cyber: 'Загрузить бонусы', dossier: 'Запросить снабжение',
    logbook: 'Пополнить склад', noir: 'Открыть салон', grid: 'Подобрать награды', diary: 'Подобрать награды', dark: 'Подобрать награды',
};

// Витрина — как лавка: список памятных вещей и достижений, значки в скетчевых кружках, звёздочки за достоинство.
const TIER_STARS = { bronze: 1, silver: 2, gold: 3 };
// значок достижения: обычный рисунок или лицо-эмоция (для смешных и милых)
export function achIcon(name) {
    const sims = simsPict(name || 'trophy');
    if (sims) return sims;
    return ACH_FACES.includes(name) ? faceIcon(name, 'iw-ach-face') : pictIcon(name || 'trophy');
}
// «Симулятор жизни»: оригинальные значки достижений и вещей из The Sims 4
const SIMS_PICT = new Set(Object.keys(ACH_ICON_MEANING));
function simsPict(name) {
    if (themeFamily(REL_THEME) !== 'sims') return '';
    const file = SIMS_PICT.has(name) ? `a-${name}` : (ACH_FACES.includes(name) ? `e-${name}` : '');
    return file ? `<span class="iw-si-pict" style="--si:url('${SIMS_IMG_BASE}${file}.webp')" aria-hidden="true"></span>` : '';
}
// Витрина: два сворачиваемых раздела — достижения (внутри по золоту, серебру, бронзе) и памятные вещи.
// Что открыто, а что свёрнуто — запоминается. Памятные вещи могут быть нарисованы моделью (настройка «Рисовать…»).
const CASE_FOLD_DEFAULT = { ach: true, items: true, gifts: true, gold: true, silver: false, bronze: false };
// «Нарисовать» — перо и подпись словом, чтобы было понятно без подсказки
function drawBtn(x, art, artBusy) {
    if (!art) return '';
    const id = `${x.key}:${x.pending ? 'b' + x.bi : x.i}`;
    const busyHere = artBusy === id;
    const hasArt = !!(x._cleanSvg || x.art);
    const label = busyHere ? 'рисую…' : (hasArt ? 'перерисовать' : 'нарисовать');
    return `<button type="button" class="iw-case-draw${busyHere ? ' iw-spin' : ''}" data-iw-art="${esc(id)}"${artBusy ? ' disabled' : ''} title="${hasArt ? 'Перерисовать картинку' : 'Нарисовать картинку по смыслу вещи и истории'}">${icon('feather')}<span>${label}</span></button>`;
}
function renderShowcase({ state, theme, got = [], sel = '', fold = {}, art = true, artBusy = '', view = 'list', pointsOn = true }) {
    const all = collectionOf(state);
    // подарки персонажа (и те, что ещё ждут вручения) — отдельной розовой полкой
    const pending = [];
    for (const [k, c] of Object.entries((state && state.characters) || {})) ((c && c.buffs) || []).forEach((b, bi) => { if (b && b.kind === 'gift') pending.push({ title: b.title, icon: b.icon, desc: b.desc || '', owner: c.name, key: k, pending: true, bi, art: b.art || '' }); });
    const gifts = all.filter(x => x.gift).concat(pending).map((x, idx) => Object.assign({}, x, { _artUid: 'cg' + idx }));
    const items = all.filter(x => !x.gift).map((x, idx) => Object.assign({}, x, { _artUid: 'ci' + idx }));
    const grid = view === 'grid' || view === 'cards'; // «Карточками» больше нет — показываем сеткой
    const cards = false;
    const isOpen = k => (fold && fold[k] !== undefined ? !!fold[k] : CASE_FOLD_DEFAULT[k]);
    const list = (Array.isArray(got) ? got : []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    const isSims = themeFamily(theme) === 'sims';
    const curName = themeLabels(theme, 'm').currency || 'монетки';
    const curIco = isSims ? simsPlumbobSvg('iw-ach-pb') : icon(currencyIcon(theme));
    const tierBadge = t => {
        const tier = t === 'gold' || t === 'silver' || t === 'bronze' ? t : 'bronze';
        return `<span class="iw-case-stars iw-tier-${tier}" title="${esc(TIER_TITLES_RU[tier])}">${Array.from({ length: TIER_STARS[tier] || 1 }, () => icon('star')).join('')}<em>${esc(TIER_TITLES_RU[tier])}</em></span>`;
    };
    const tierPts = t => {
        if (!pointsOn) return '';
        const tier = t === 'gold' || t === 'silver' || t === 'bronze' ? t : 'bronze';
        const pts = TIER_ACH_PTS[tier] || 25;
        const word = currencyWord(theme, pts);
        return `<span class="iw-case-tier-pts iw-tier-${tier}" title="${esc(`За каждое достижение ранга «${TIER_NAMES_RU[tier]}»: +${pts} ${word}`)}"><b>+${pts}</b>${curIco}<span>${esc(word)}</span></span>`;
    };
    const totalPts = list.reduce((sum, a) => sum + (Number(a && a.points) || TIER_ACH_PTS[a && a.tier] || 25), 0);
    const totalWord = currencyWord(theme, totalPts);
    const kindTag = a => (a.kind && Object.hasOwn(ACH_KINDS, a.kind) ? `<span class="iw-ach-kind iw-ach-${esc(a.kind)}">${esc(ACH_KINDS[a.kind])}</span>` : '');
    const safeArt = x => {
        if (!art || !x || !x.art) return '';
        if (x._cleanSvg === undefined) x._cleanSvg = cleanArt(x.art, x._artUid || 'art');
        return x._cleanSvg;
    };
    const darkCase = themeParts(theme).dark || ['dark', 'cyber', 'china', 'herbal', 'arcana', 'nav', 'seance', 'logbook', 'noir'].includes(theme);
    const artCssUrl = svg => {
        const resolved = svg.replace(/\bcurrentColor\b/gi, darkCase ? '#ebe7f5' : '#2b2638');
        const enc = encodeURIComponent(resolved).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
        return `data:image/svg+xml;charset=utf-8,${enc}`;
    };
    const pic = x => {
        const svg = safeArt(x);
        return svg
            ? `<span class="iw-case-art" style="--art:url('${artCssUrl(svg)}')" aria-hidden="true"></span>`
            : `<span class="iw-case-ico">${simsPict(x.icon || 'gift') || pictIcon(x.icon || 'gift')}</span>`;
    };
    const achDel = a => `<button type="button" class="iw-mini iw-case-x" data-iw-achdel="${esc(a.id)}" title="Убрать с витрины" aria-label="Убрать с витрины">${icon('x')}</button>`;
    const itemDel = x => (!x.pending && x.i !== undefined ? `<button type="button" class="iw-mini iw-case-x" data-iw-itemdel="${esc(x.key)}:${x.i}" title="Убрать с витрины" aria-label="Убрать с витрины">${icon('x')}</button>` : '');
    const achMeta = a => `${a.scene ? `<span>${esc(a.scene)}</span>` : ''}${a.mes !== undefined ? `<span>сообщение #${esc(a.mes)}</span>` : ''}`;
    const achMetaInline = a => {
        const parts = [a.scene, a.mes !== undefined ? `#${a.mes}` : ''].filter(Boolean).map(esc);
        return parts.length ? `<span class="iw-case-when">${parts.join(' · ')}</span>` : '';
    };
    const charGender = (name, keyHint = '') => {
        const chars = (state && state.characters) || {};
        const ch = (keyHint && chars[keyHint]) || Object.values(chars).find(v => v && v.name === name);
        return genderOf(ch && ch.g, name, ch && ch.who);
    };
    const giftSenderText = x => {
        if (x.from) return declineName(x.from, 'gen', charGender(x.from));
        const m = x.desc && x.desc.match(/^Подарок от ([^:.]+)/);
        if (m) {
            const rawSender = m[1].trim();
            const chars = Object.values((state && state.characters) || {});
            const matched = chars.find(v => v && v.name === rawSender);
            return matched ? declineName(rawSender, 'gen', genderOf(matched.g, rawSender, matched.who)) : rawSender;
        }
        return declineName(x.owner, 'gen', charGender(x.owner, x.key));
    };
    const provLine = x => {
        if (x.pending) return `<span class="iw-case-provline"><span class="iw-case-prov iw-prov-pending">${esc(x.owner)} подарит в ближайшей сцене</span></span>`;
        const howTxt = x.origin || (x.how && KEEPSAKE_HOW[x.how] ? `${KEEPSAKE_HOW[x.how]}${x.from ? ` · от ${declineName(x.from, 'gen', charGender(x.from))}` : ''}` : '');
        const ownerTxt = x.gift && !x.origin ? `подарок · от ${giftSenderText(x)}` : `у ${declineName(x.owner, 'gen', charGender(x.owner, x.key))}`;
        return `<span class="iw-case-provline">${howTxt ? `<span class="iw-case-prov">${esc(howTxt)}</span>` : ''}<span class="iw-case-owner">${esc(ownerTxt)}</span></span>`;
    };
    const itemDesc = x => cleanKeepsakeDesc(x.gift && x.desc ? x.desc.replace(/^Подарок от [^:]+:\s*/, '') : x.desc);
    const tileSub = x => {
        if (x.pending) return '<span class="iw-case-tile-sub iw-prov-pending">ждёт сцены</span>';
        const txt = x.gift && !x.origin ? `от ${giftSenderText(x)}` : `у ${declineName(x.owner, 'gen', charGender(x.owner, x.key))}`;
        return `<span class="iw-case-tile-sub">${esc(txt)}</span>`;
    };
    // столбиком: компактные 2 строки — без повтора очков внутри карточки
    const achRow = a => {
        const tier = a.tier === 'gold' || a.tier === 'silver' || a.tier === 'bronze' ? a.tier : 'bronze';
        return `
      <li class="iw-reward iw-case-row iw-case-ach iw-tier-${tier}${sel === `a:${a.id}` ? ' on' : ''}">
        <span class="iw-case-ico">${achIcon(a.icon)}</span>
        <span class="iw-rw-body"><span class="iw-case-titleline"><b class="iw-rw-title">${ce(a.title)}</b>${kindTag(a)}${achMetaInline(a)}</span>${a.desc ? `<span class="iw-rw-desc">${ce(a.desc)}</span>` : ''}</span>
        ${achDel(a)}
      </li>`;
    };
    const itemRow = (x, cls) => `
      <li class="iw-reward ${cls} iw-case-row iw-case-item${safeArt(x) ? ' iw-has-art' : ''}${x.pending ? ' iw-case-pending' : ''}">
        <span class="iw-case-item-media">${pic(x)}</span>
        <span class="iw-rw-body"><span class="iw-case-titleline"><b class="iw-rw-title">${ce(x.title)}</b></span>${itemDesc(x) ? `<span class="iw-rw-desc">${ce(itemDesc(x))}</span>` : ''}<span class="iw-case-item-foot">${provLine(x)}${drawBtn(x, art, artBusy)}</span></span>
        ${itemDel(x)}
      </li>`;
    // сеткой: значок и название по единой линии; раскрытая плитка — компактно и без пустоты
    const achTile = a => {
        const tier = a.tier === 'gold' || a.tier === 'silver' || a.tier === 'bronze' ? a.tier : 'bronze';
        const meta = achMeta(a);
        return `
      <li class="iw-case-cell iw-case-ach iw-tier-${tier}"><details class="iw-case-tile" data-iw-tile="a:${esc(a.id)}"${sel === `a:${a.id}` ? ' open' : ''}>
        <summary class="iw-case-tile-sum"><span class="iw-case-ico">${achIcon(a.icon)}</span><span class="iw-case-tile-head"><span class="iw-case-tile-name">${ce(a.title)}</span>${kindTag(a)}</span></summary>
        <div class="iw-case-tile-more">${a.desc ? `<p class="iw-case-tile-desc">${ce(a.desc)}</p>` : ''}${meta ? `<div class="iw-case-tile-meta">${meta}</div>` : ''}${achDel(a)}</div>
      </details></li>`;
    };
    const itemTile = (x, cls) => `
      <li class="iw-case-cell iw-case-item ${cls}${safeArt(x) ? ' iw-has-art' : ''}${x.pending ? ' iw-case-pending' : ''}"><details class="iw-case-tile" data-iw-tile="i:${esc(x.key)}:${x.i ?? 'p'}:${esc(x.title)}"${sel === `i:${x.key}:${x.i ?? 'p'}:${x.title}` ? ' open' : ''}>
        <summary class="iw-case-tile-sum"><span class="iw-case-item-media">${pic(x)}</span><span class="iw-case-tile-head"><span class="iw-case-tile-name">${ce(x.title)}</span>${tileSub(x)}</span></summary>
        <div class="iw-case-tile-more">${itemDesc(x) ? `<p class="iw-case-tile-desc">${ce(itemDesc(x))}</p>` : ''}<div class="iw-case-item-foot">${provLine(x)}${drawBtn(x, art, artBusy)}</div>${itemDel(x)}</div>
      </details></li>`;
    const ul = (rows, f, cls = '', listCls = '') => `<ul class="iw-list iw-rewards${grid ? ' iw-case-grid' : ''}${listCls ? ' ' + listCls : ''}" lang="ru">${rows.map(x => f(x, cls)).join('')}</ul>`;
    const tiers = ['gold', 'silver', 'bronze'].map(tier => {
        const rows = list.filter(a => (a.tier || 'bronze') === tier);
        if (!rows.length) return '';
        return `
    <details class="iw-case-tier iw-tier-${tier}" data-iw-case="${tier}"${isOpen(tier) ? ' open' : ''}>
      <summary class="iw-case-tier-head">${tierBadge(tier)}<span class="iw-case-n">${rows.length} шт.</span>${tierPts(tier)}<span class="iw-case-pm" aria-hidden="true">${icon('plus')}${icon('minus')}</span></summary>
      ${ul(rows, grid ? achTile : achRow)}
    </details>`;
    }).join('');
    const sec = (k, cls, ico, name, hint, body) => `
  <details class="iw-rw-group iw-case-sec ${cls}" data-iw-case="${k}"${isOpen(k) ? ' open' : ''}>
    <summary class="iw-rw-cat"><span class="iw-rw-cat-name">${icon(ico)}${name}</span><span class="iw-rw-cat-hint">${hint}</span><span class="iw-case-pm" aria-hidden="true">${icon('plus')}${icon('minus')}</span></summary>
    ${body}
  </details>`;
    // «Нарисовать все сразу» — у своей полки: памятные вещи и подарки рисуются отдельно
    const drawAll = (which, rows) => (art && rows.length ? `<div class="iw-case-sectools"><button type="button" class="iw-case-vbtn iw-case-drawall" data-iw-art-all="${which}"${artBusy || !rows.some(x => !x.art) ? ' disabled' : ''} title="${rows.some(x => !x.art) ? `Нарисовать ${which === 'gifts' ? 'подарки' : 'памятные вещи'} без картинки: ${rows.filter(x => !x.art).length}. Уже нарисованные не трогаются — перерисовать можно кнопкой у самой вещи` : 'Всё уже нарисовано. Перерисовать можно кнопкой у самой вещи'}">${icon('feather')}<span>${artBusy ? 'рисую…' : 'Нарисовать все сразу'}</span></button></div>` : '');
    const doodles = '<div class="iw-cal-doodles iw-case-doodles" aria-hidden="true"><i class="iw-dd iw-dd-a"></i><i class="iw-dd iw-dd-b"></i><i class="iw-dd iw-dd-c"></i></div>';
    const toolbar = `<div class="iw-case-bar">
    <div class="iw-case-views" role="group" aria-label="Как показывать витрину">
      <button type="button" class="iw-case-vbtn${grid ? '' : ' on'}" data-iw-caseview="list" aria-pressed="${!grid}" title="Столбиком: всё сразу подробно">${icon('list')}<span>Столбиком</span></button>
      <button type="button" class="iw-case-vbtn${grid ? ' on' : ''}" data-iw-caseview="grid" aria-pressed="${grid}" title="Сеткой: значки с названиями; нажми, чтобы раскрыть">${icon('grid')}<span>Сеткой</span></button>
    </div>
  </div>`;
    const headSummary = `<span class="iw-case-summary"><span class="iw-points iw-case-count" title="Достижений: ${list.length}">${icon('trophy')}<b>${list.length}</b></span>${pointsOn ? `<span class="iw-points iw-case-totalpts${isSims ? ' iw-sims-totalpts' : ''}" title="${esc(`Суммарно получено за достижения: ${totalPts} ${totalWord}`)}">${curIco}<b>${totalPts}</b><span class="iw-case-cur">${esc(totalWord)}</span></span>` : ''}</span>`;
    return `
<button type="button" class="iw-back" data-iw-view="back">${icon('back')}<span>к дневнику</span></button>
<section class="iw-block iw-b-shop iw-b-showcase${grid ? ' iw-case-gridview' : ''}${cards ? ' iw-case-cardview' : ''}">
  ${blockHead('rewards', 'Витрина', headSummary)}
  <div class="iw-muted">Памятные вещи, подарки и достижения истории. Достижения появляются сами и приносят ${esc(curName)}, а значимые предметы из сцен ложатся на полку памяти.</div>
  ${toolbar}
  ${sec('ach', 'iw-rg-ach', 'trophy', 'Достижения', list.length ? `получено: ${list.length}` : 'появятся по ходу истории', list.length ? tiers : '<p class="iw-case-empty-text">Пока пусто. Признание, спасение, предательство, большая победа — и здесь появится первая запись.</p>')}
  ${sec('items', 'iw-rg-collect', 'gem', 'Памятные вещи', items.length ? `${items.length} ${plural(items.length, 'вещь', 'вещи', 'вещей')}` : 'из сцен ролеплея и из лавки', items.length ? drawAll('items', items) + ul(items, grid ? itemTile : itemRow, 'iw-rk-collect', 'iw-case-items') : '<p class="iw-case-empty-text">Пока пусто. Сюда сами ложатся значимые вещи, которые герои передали, оставили или нашли в истории, и вещицы из лавки.</p>')}
  ${sec('gifts', 'iw-rg-gift', 'gift', 'Подарки', gifts.length ? `${gifts.length} ${plural(gifts.length, 'подарок', 'подарка', 'подарков')}` : 'покупаются в лавке персонажа «в подарок»', gifts.length ? drawAll('gifts', gifts) + ul(gifts, grid ? itemTile : itemRow, 'iw-rk-gift', 'iw-case-items') : '<p class="iw-case-empty-text">Пока пусто. В лавке персонажа можно купить подарок — он вручит его сам, и подарок ляжет сюда.</p>')}
  ${doodles}
</section>`;
}

// Раскладка блоков без дыр. Блоки остаются в своей части дневника:
// узкие (настроение, отношение, желания, страхи) — открытые парами, под ними свёрнутые плашками по две;
// если узкому не хватило пары, он растягивается на всю ширину. Широкий блок сворачивается полоской на своём месте.
const NARROW_BLOCKS = new Set(['mood', 'impression', 'wants', 'fears', 'life', 'nights', 'rumors']);
export const BLOCK_ORDER = ['mood', 'impression', 'wants', 'fears', 'dream', 'traits', 'persona', 'attraction', 'life', 'nights', 'rumors', 'memes', 'chronicle'];
export function orderOfBlocks(custom) {
    const own = Array.isArray(custom) ? custom.filter(k => BLOCK_ORDER.includes(k)) : [];
    const rest = BLOCK_ORDER.filter(k => !own.includes(k));
    // новые блоки, которых не было в сохранённом порядке, встают на свои обычные места
    const out = own.slice();
    for (const k of rest) {
        const i = BLOCK_ORDER.indexOf(k);
        const after = BLOCK_ORDER.slice(0, i).reverse().find(x => out.includes(x));
        out.splice(after ? out.indexOf(after) + 1 : 0, 0, k);
    }
    return out;
}
export function layoutBlocks(blocks, collapsed = {}) {
    const items = blocks.filter(Boolean).map(h => ({ h, k: (h.match(/class="iw-block iw-b-([a-z]+)/) || [])[1] || '' }));
    const mark = (x, cls) => (cls ? x.h.replace(/class="iw-block iw-b-([a-z]+)(?=[" ])/, m => `${m}${cls}`) : x.h);
    const out = [];
    let run = [];
    // блоки держат своё место: пару составляют соседи в одном состоянии (оба открыты или оба свёрнуты),
    // иначе блок растягивается на всю ширину. Раньше открытые уезжали наверх, обгоняя свёрнутые.
    const flush = () => {
        for (let i = 0; i < run.length;) {
            const a = run[i], b = run[i + 1];
            const fa = collapsed[a.k] ? ' iw-collapsed' : '';
            if (b && !!collapsed[a.k] === !!collapsed[b.k]) {
                out.push(mark(a, fa), mark(b, fa));
                i += 2;
            } else {
                out.push(mark(a, `${fa} iw-solo`));
                i += 1;
            }
        }
        run = [];
    };
    for (const x of items) {
        if (NARROW_BLOCKS.has(x.k)) { run.push(x); continue; }
        flush();
        out.push(mark(x, collapsed[x.k] ? ' iw-collapsed iw-solo' : ''));
    }
    flush();
    return out.join('');
}

// ===== ВКонтакте: «сейчас играет» в статусе, как в старом ВК. Песни 2006–2010, что крутили школьники и студенты;
// после каждого разбора дневника выпадает другая (меняется вместе с записями персонажа) =====
const VK_SONGS = [
    ['Stigmata', 'Сентябрь'], ['Tokio Hotel', 'Durch den Monsun'], ['Tokio Hotel', 'Schrei'], ['Tokio Hotel', 'Rette mich'], ['Tokio Hotel', 'Spring nicht'],
    ['Звери', 'Районы-кварталы'], ['Звери', 'Всё, что тебя касается'], ['Звери', 'Напитки покрепче'], ['Uma2rmaH', 'Проститься'], ['Uma2rmaH', 'Ночной дозор'],
    ['Серебро', 'Song #1'], ['Серебро', 'Дыши'], ['Ранетки', 'Ангелы'], ['Ранетки', 'О тебе'], ['Город 312', 'Останусь'], ['Город 312', 'Вне зоны доступа'],
    ['Банд\'Эрос', 'Коламбия Пикчерз не представляет'], ['Банд\'Эрос', 'Манхэттен'], ['Дима Билан', 'Невозможное возможно'], ['Дима Билан', 'Believe'],
    ['МакSим', 'Знаешь ли ты'], ['МакSим', 'Трудный возраст'], ['МакSим', 'Нежность'], ['МакSим', 'Отпускаю'], ['Винтаж', 'Плохая девочка'], ['Винтаж', 'Ева'],
    ['Нюша', 'Выбирать чудо'], ['Animal ДжаZ', 'Три полоски'], ['Lumen', 'Сид и Нэнси'], ['Lumen', 'Гореть'], ['Мельница', 'Ночная кобыла'], ['Мельница', 'Дракон'],
    ['Земфира', 'Хочешь?'], ['Земфира', 'Небомореоблака'], ['Би-2', 'Полковнику никто не пишет'], ['Сплин', 'Выхода нет'], ['Ёлка', 'Девушка из высшего общества'],
    ['Каста', 'Вокруг шум'], ['Тимати', 'Не сходи с ума'], ['Ангина', 'Болела'], ['Кукрыниксы', 'По раскрашенной душе'], ['Король и Шут', 'Лесник'],
    ['Пропаганда', 'Мелом'], ['Корни', 'Ты узнаешь её'], ['Фабрика', 'Про любовь'], ['ВИА Гра', 'Поцелуи'], ['Т.А.Т.у.', 'Нас не догонят'], ['Ленинград', 'WWW'],
    ['Smash!!', 'Freeway'], ['Мумий Тролль', 'Невеста?'], ['Ночные Снайперы', '31-я весна'], ['Найк Борзов', 'Лошадка'], ['Агата Кристи', 'Как на войне'],
    ['Evanescence', 'Bring Me to Life'], ['Evanescence', 'My Immortal'], ['Linkin Park', 'What I\'ve Done'], ['Linkin Park', 'Numb'], ['Linkin Park', 'Leave Out All the Rest'],
    ['My Chemical Romance', 'Welcome to the Black Parade'], ['My Chemical Romance', 'Helena'], ['Fall Out Boy', 'Sugar, We\'re Goin Down'], ['Panic! at the Disco', 'I Write Sins Not Tragedies'],
    ['30 Seconds to Mars', 'The Kill'], ['30 Seconds to Mars', 'From Yesterday'], ['The Rasmus', 'In the Shadows'], ['Green Day', 'Boulevard of Broken Dreams'],
    ['Green Day', 'Wake Me Up When September Ends'], ['Avril Lavigne', 'Girlfriend'], ['Avril Lavigne', 'When You\'re Gone'], ['Rihanna', 'Umbrella'], ['Timbaland', 'Apologize'],
    ['Nelly Furtado', 'Say It Right'], ['Lady Gaga', 'Poker Face'], ['Katy Perry', 'Hot n Cold'], ['Akon', 'Lonely'], ['Gwen Stefani', 'The Sweet Escape'],
    ['Placebo', 'Running Up That Hill'], ['HIM', 'Wings of a Butterfly'], ['Muse', 'Supermassive Black Hole'], ['The Pretty Reckless', 'Make Me Wanna Die'],
    ['Billy Talent', 'Fallen Leaves'], ['Simple Plan', 'Welcome to My Life'], ['Kerli', 'Walking on Air'], ['Within Temptation', 'What Have You Done'],
    ['Lordi', 'Hard Rock Hallelujah'], ['Scooter', 'Jumping All Over the World'], ['Basshunter', 'Now You\'re Gone'], ['Alexander Rybak', 'Fairytale'], ['Gotan Project', 'Diferente'],
];
function vkSong(c) {
    const seed = `${c.name || ''}|${(c.log || []).length}|${c.moodSaid || c.mood || ''}|${(c.feels || c.moodlets || []).length}`;
    let h = 2166136261;
    for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return VK_SONGS[h % VK_SONGS.length];
}
function vkStatus(c) {
    if (REL_THEME !== 'vk' || !c) return '';
    const [who, title] = vkSong(c);
    return `<div class="iw-vk-status" title="Статус: сейчас играет. Меняется после каждого разбора дневника"><span class="iw-vk-status-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M9 17.5a3 3 0 1 1-2-2.83V5.6c0-.7.46-1.3 1.13-1.48l9-2.4A1.5 1.5 0 0 1 19 3.17v11.83a3 3 0 1 1-2-2.83V6.9l-8 2.13z"/></svg></span><span class="iw-vk-status-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="iw-vk-status-txt"><b>${esc(who)}</b> — ${esc(title)}</span><button type="button" class="iw-vk-status-x" data-iw-vkmusic="hide" title="Скрыть песню. Вернуть — в настройках оформления" aria-label="Скрыть песню">${icon('x')}</button></div>`;
}

export function renderCharacter(c, modules, theme, opts = {}) {
    REL_THEME = theme;
    const prevSpoilers = SPOILERS;
    SPOILERS = opts.spoilers !== undefined
        ? { on: !!opts.spoilers && !opts.persona, open: opts.spoilersOpen || {} }
        : (opts.persona ? { on: false, open: {} } : SPOILERS);
    try {
        const L = themeLabels(theme, genderOf(c.g, c.name, c.who), bimboNicks(c.name, !!opts.first));
        if (opts.persona) {
            const pg = genderOf(c.g, c.name, c.who);
            L.attitude = `Как ${gw(pg, 'он', 'она', 'твой герой')} относится к ${gw(opts.botG, 'нему', 'ней', 'персонажу')}`;
        }
        FOLD = { collapsed: opts.collapsed || {}, drag: true };
        const blocks = [];
        if (modules.mood) blocks.push(renderMood(c, L, opts));
        if (modules.impression) blocks.push(renderAttitude(c, L, { attrBlock: !!modules.attraction, persona: !!opts.persona, relOf: opts.relOf }));
        if (modules.wants) blocks.push(renderWants(c, L));
        if (modules.fears) blocks.push(renderFears(c, L));
        if (modules.dream) blocks.push(renderDream(c, L, opts));
        if (modules.traits) blocks.push(renderTraits(c, L, opts.key || c.name));
        if (modules.ptype !== false) blocks.push(renderPersona(c, L, opts));
        if (modules.attraction) blocks.push(renderAttraction(c, L, opts));
        if (modules.life !== false && !shouldSkipLife(c, opts)) blocks.push(renderLife(c, L, opts));
        if (modules.chronicle) blocks.push(renderChronicle(c, L));
        if (opts.nights && !opts.npc) blocks.push(renderNights(c, !!opts.persona, L));
        if (Array.isArray(opts.rumors) && !opts.npc) blocks.push(renderRumors(opts.rumors, c.name, !!opts.persona, L));
        if (opts.memes && !opts.npc) blocks.push(renderMemes(opts.memes, L));
        // порядок блоков: свой (перетащила игрок) или обычный; хроника — в самом низу
        const order = orderOfBlocks(opts.blockOrder);
        const kindOf = h => (String(h || '').match(/class="iw-block iw-b-([a-z]+)/) || [])[1] || '';
        blocks.sort((a, b) => order.indexOf(kindOf(a)) - order.indexOf(kindOf(b)));
        const collapsed = FOLD.collapsed;
        FOLD = { collapsed: {} };
        return `${opts.key ? buffNotes(c, opts.key) : ''}<div class="iw-grid">${layoutBlocks(blocks, collapsed)}</div>`;
    } finally {
        SPOILERS = prevSpoilers;
    }
}

// Список НПС: встреченные — карточками, ещё не появлявшиеся — знаками вопроса.
// Плитка НПС: имя, настроение маркером, ниже приклеенный листочек «кто это»; всё на одних уровнях
function npcTile({ tag = 'button', cls = '', attrs = '', title = '', x = '', face = '', name = '', mood = '', moodMark = false, who = '', whoHtml = '', hideWhoTitle = false, born = '', action = '' }) {
    const fullWho = String(who || '').replace(/\s+/g, ' ').trim();
    const noteTitle = hideWhoTitle ? 'Спойлер — нажми на стикер, чтобы отодрать' : fullWho;
    const noteBody = whoHtml || (fullWho ? ce(fullWho) : '&nbsp;');
    return `
      <${tag}${tag === 'button' ? ' type="button"' : ''} class="iw-npc ${cls}" ${attrs} title="${esc(title)}">
        ${x}<span class="iw-npc-face-wrap">${face}</span>
        <span class="iw-npc-body">
          <span class="iw-npc-top"><span class="iw-npc-name" title="${esc(name)}">${esc(name)}</span>${born || ''}</span>
          <span class="iw-npc-mood${moodMark ? ' iw-npc-mark' : ''}">${mood ? (moodMark ? ce(mood) : `<span class="iw-hl iw-hl-main">${ce(mood)}</span>`) : '&nbsp;'}</span>
          <span class="iw-npc-note${fullWho ? '' : ' empty'}" title="${esc(noteTitle)}">${noteBody}</span>
          ${action}
        </span>
      </${tag}>`;
}

export function renderNpcList({ state, npcKeys, roster, rosterBusy, avatarFor, seenOnly = [], personaName = '', personaG = 'n', clock = null, ignored = [], spoilers, spoilersOpen }) {
    const prevSpoilers = SPOILERS;
    if (spoilers !== undefined) SPOILERS = { on: !!spoilers, open: spoilersOpen || {} };
    try {
    const used = new Set();
    const cards = [];
    const heardCards = [];
    // сначала важные для сюжета, в конце — эпизодические
    const entryOf = k => (roster && roster.find ? roster.find(k) : null);
    const sorted = npcKeys.filter(k => state.characters[k]).map((k, i) => ({ k, i, w: npcWeight(state.characters[k], entryOf(k)) }))
        .sort((a, b) => b.w - a.w || a.i - b.i).map(x => x.k);
    for (const key of sorted) {
        const c = state.characters[key];
        const entry = roster && roster.find ? roster.find(key) : null;
        if (entry) used.add(entry.name);
        const who = (entry && entry.who) || c.who || '';
        const dead = isDead(c, entry);
        if (isHearsay(c)) {
            const deadMark = dead ? '<span class="iw-dead-mark" aria-hidden="true"></span>' : '';
            const g = genderOf(c.g && c.g !== 'n' ? c.g : (entry && entry.g), c.name, c.who || '');
            const whoH = c.who || ''; // только то, что знает персона, а не лорбук
            heardCards.push(npcTile({
                cls: `met iw-npc-heard${dead ? ' iw-dead' : ''}`, attrs: `data-iw-view="npc:${esc(key)}"`,
                title: dead ? `${c.name}: нет в живых` : `${personaName || 'Твой герой'} знает ${gw(g, 'его', 'её', 'его')} только понаслышке`,
                x: `${deadMark}<span class="iw-npc-x" data-iw-npcx="${esc(key)}" role="button" tabindex="0" title="Убрать из НПС" aria-label="Убрать ${esc(declineName(c.name, 'acc', g))} из НПС">${icon('x')}</span>`,
                face: npcBadge(badgeInfo(c, entry)), name: c.name, mood: dead ? 'нет в живых' : 'понаслышке', moodMark: true, who: whoH,
            }));
            continue;
        }
        const sid = spoilerId('npc_who', c.name);
        const hidden = isSpoilerHidden(sid);
        const hideDead = dead && hidden;
        const deadMark = dead && !hideDead ? '<span class="iw-dead-mark" aria-hidden="true"></span>' : '';
        const whoHtml = who && SPOILERS.on ? spoilerWrap(sid, ce(who), { compact: true, inline: true }) : '';
        const cg = genderOf(c.g && c.g !== 'n' ? c.g : (entry && entry.g), c.name, who);
        cards.push(npcTile({
            cls: `met${dead && !hideDead ? ' iw-dead' : ''}`, attrs: `data-iw-view="npc:${esc(key)}"`,
            title: hideDead ? `Открыть: ${c.name}` : (dead ? `${c.name}: нет в живых` : `Открыть: ${c.name}`),
            x: `${deadMark}<span class="iw-npc-x" data-iw-npcx="${esc(key)}" role="button" tabindex="0" title="Убрать из НПС" aria-label="Убрать ${esc(declineName(c.name, 'acc', cg))} из НПС">${icon('x')}</span>`,
            face: `${npcBadge(badgeInfo(c, entry))}${dead && !hideDead ? '' : faceBadge(c, true)}`, name: c.name,
            mood: hideDead ? 'статус скрыт' : (dead ? 'нет в живых' : (c.mood || '')), moodMark: dead, who, whoHtml, hideWhoTitle: hidden,
            born: (!dead || hideDead) && (c.born || c.ageAt || c.ageSaid) ? tabBorn(c, clock, key) : '',
        }));
    }
    for (const e of seenOnly) {
        used.add(e.name);
        const g = genderOf(e.g, e.name, e.who);
        const tip = (e.checked
            ? gw(g, 'О нём говорили, но лично он в сцене не появлялся.', 'О ней говорили, но лично она в сцене не появлялась.', 'Об этом персонаже говорили, но лично в сцене его не было.')
            : gw(g, 'Упоминался', 'Упоминалась', 'Был упомянут') + ' в этом чате, дневник его ещё не разбирал.')
            + ' Кнопка «разобрать» заведёт карточку: характер, желания, страхи, мечта. Отношение к тебе появится после встречи в сцене.';
        const sid = spoilerId('npc_who', e.name);
        const hidden = isSpoilerHidden(sid);
        const whoHtml = e.who && SPOILERS.on ? spoilerWrap(sid, ce(e.who), { compact: true, inline: true }) : '';
        cards.push(npcTile({
            tag: 'div', cls: `seen${e.checked ? ' checked' : ''}`, title: tip,
            x: `<span class="iw-npc-x" data-iw-npcx="${esc(e.name)}" role="button" tabindex="0" title="Убрать из НПС" aria-label="Убрать ${esc(declineName(e.name, 'acc', g))} из НПС">${icon('x')}</span>`,
            face: npcBadge(badgeInfo(e, e)), name: e.name,
            mood: e.checked ? gw(g, 'не появлялся в сцене', 'не появлялась в сцене', 'не появлялся в сцене') : 'Ещё не разобран', moodMark: true, who: e.who, whoHtml, hideWhoTitle: hidden,
            action: `<button type="button" class="iw-npc-study" data-iw-npc-study="${esc(e.name)}" title="Завести карточку: характер, желания, страхи, мечта">${icon('rotate')}<span>разобрать</span></button>`,
        }));
    }
    const ign = new Set(ignored.map(n => String(n).toLowerCase()));
    const unknown = ((roster && roster.npc) || []).filter(e => !used.has(e.name) && !npcKeys.some(k => roster.find(k) === e) && !ign.has(String(e.name).toLowerCase()));
    // знакомые по карточке и лорбуку (родня, бывшие, друзья): при включённых спойлерах — только связи персоны игрока, а не неупомянутые НПС бота
    const CLOSE_TIE = /сестр|брат|мать|мама|матер|отец|отч|пап|сын|доч|жена|муж|супруг|бывш|племян|дяд|тёт|тет|бабуш|дедуш|внук|внуч|кузен|кузин|друг|подруг|невест|жених|любим|родн|семь/i;
    const knownBefore = unknown.filter(e => e.relUser || (!SPOILERS.on && e.rel && CLOSE_TIE.test(`${e.rel} ${e.who || ''}`)));
    for (const e of knownBefore) {
        const g = genderOf(e.g, e.name, e.who);
        const tie = e.relUser ? `тебе — ${e.relUser}` : `знакомы с героем: ${e.rel}`;
        const sid = spoilerId('npc_who', e.name);
        const hidden = isSpoilerHidden(sid);
        const whoHtml = e.who && SPOILERS.on ? spoilerWrap(sid, ce(e.who), { compact: true, inline: true }) : '';
        cards.push(npcTile({
            tag: 'div', cls: 'seen known', title: `${e.name}: ${tie}. В сцене ${gw(g, 'ещё не появлялся', 'ещё не появлялась', 'ещё не появлялся')}.`,
            x: `<span class="iw-npc-x" data-iw-npcx="${esc(e.name)}" role="button" tabindex="0" title="Убрать из НПС" aria-label="Убрать ${esc(declineName(e.name, 'acc', g))} из НПС">${icon('x')}</span>`,
            face: npcBadge(badgeInfo(e, e)), name: e.name, mood: gw(g, 'ещё не появлялся', 'ещё не появлялась', 'ещё не появлялся'), moodMark: true, who: e.who, whoHtml, hideWhoTitle: hidden,
            action: `<button type="button" class="iw-npc-study" data-iw-npc-study="${esc(e.name)}" title="Завести карточку заранее: характер, желания, страхи, мечта">${icon('rotate')}<span>разобрать</span></button>`,
        }));
    }
    const unknownTiles = unknown.filter(e => !knownBefore.includes(e)).map(() => `
      <span class="iw-npc-unknown" title="Ещё не было в сцене"><span class="iw-unknown-mark"></span></span>`).join('');
    const known = (roster && roster.npc && roster.npc.length) || 0;
    const studyLabel = known ? 'Изучить заново' : 'Изучить лорбук и карточку';
    return `
<div class="iw-npc-view">
  <div class="iw-npc-bar">
    <div class="iw-npc-bar-text">
      <span class="iw-label">Другие персонажи</span>
      <span class="iw-muted">${known ? `в лорбуке и карточке: ${known} · в дневнике: ${npcKeys.length}${seenOnly.filter(e => !e.checked).length ? ` · не разобраны: ${seenOnly.filter(e => !e.checked).length}` : ''}${seenOnly.filter(e => e.checked).length ? ` · не появлялись в сцене: ${seenOnly.filter(e => e.checked).length}` : ''}` : 'появляются здесь, когда приходят в сцену'}</span>
    </div>
    <button type="button" class="iw-study${rosterBusy ? ' busy' : ''}" data-iw-study="1"${rosterBusy ? ' disabled' : ''}>${icon(rosterBusy ? 'rotate' : 'scroll')}<span>${rosterBusy ? 'Изучаю…' : studyLabel}</span></button>
  </div>
  ${cards.length && heardCards.length ? `<div class="iw-group">${groupHead(`Знакомы лично${personaName ? (() => { const pIns = declineName(personaName, 'ins', personaG); return ` ${prepS(pIns)} ${esc(pIns)}`; })() : ''} · ${cards.length}`, 'встречались в сцене или знакомы до истории')}</div>` : ''}
  ${cards.length ? `<div class="iw-npc-grid">${cards.join('')}</div>` : (heardCards.length ? '' : unknown.length ? '<div class="iw-muted">Пока никто из них не появлялся в сцене.</div>' : '<div class="iw-empty">Пока никого. Нажми «Изучить лорбук и карточку» — и я узнаю, кто живёт в этом мире. В дневнике они появятся, когда придут в сцену.</div>')}
  ${heardCards.length ? `<div class="iw-group iw-group-heard">${groupHead(`${REL_THEME === 'vk' ? 'Возможно, вы знакомы' : 'Знает понаслышке'} · ${heardCards.length}`, `${personaName ? esc(personaName) : 'твой герой'} с ними лично не ${gw(personaG, 'встречался', 'встречалась', 'встречался')} — только ${gw(personaG, 'слышал', 'слышала', 'слышал')}: из рассказов, слухов, газет`)}<div class="iw-npc-grid">${heardCards.join('')}</div></div>` : ''}
  ${unknown.length ? `<div class="iw-group">${groupHead(`Ещё не встречались · ${unknown.length}`, 'появятся, когда придут в сцену')}<div class="iw-npc-unknowns">${unknownTiles}</div></div>` : ''}
  ${ignored.length ? `<div class="iw-group iw-group-ignored">${groupHead(`Забыты навсегда · ${ignored.length}`, 'дневник их не ведёт; стрелочка — вернуть')}<div class="iw-forget-ignored">${ignored.map(n => `<button type="button" class="iw-btn iw-forget-chip iw-unignore" data-iw-unignore="${esc(n)}" title="Вернуть: дневник снова будет замечать ${esc(declineName(n, 'acc'))}">${esc(n)} ${icon('undo')}</button>`).join('')}</div></div>` : ''}
</div>`;
    } finally {
        SPOILERS = prevSpoilers;
    }
}

// Подпись внизу дневника: версия, дата обновления и автор со ссылкой на телеграм-канал.
let SIGN_INFO = { version: '', updated: '' };
export function setSignInfo(version = '', updated = '') {
    SIGN_INFO = { version, updated };
}
// Внизу дневника — только маленькая подпись с версией в правом углу, чтобы подвал не закрывал записи.
function footHtml() {
    const { version, updated } = SIGN_INFO;
    return `<div class="iw-foot iw-foot-mini"><a class="iw-foot-ver" href="https://t.me/sillysloppy" target="_blank" rel="noopener" title="«Внутренний мир»${updated ? ` · обновлено ${esc(updated)}` : ''} · от Слоппи ♥">Внутренний мир${version ? ` v${esc(version)}` : ''}</a></div>`;
}

function signHtml() {
    const { version, updated } = SIGN_INFO;
    return `<span class="iw-foot-sign">«Внутренний мир»${version ? ` · v${esc(version)}` : ''}${updated ? ` · ${esc(updated)}` : ''} · от <a class="iw-sign-nick" href="https://t.me/sillysloppy" target="_blank" rel="noopener" title="Телеграм-канал: t.me/sillysloppy">Слоппи ♥</a></span>`;
}

// ---------- Часы и календарь сцены ----------
// clock — готовая модель от дневника: { cal, t, draft, view, time, part, date, today, upcoming, grid, locked, busy, … }
function clockEventText(e) {
    if (e.kind === 'birthday') return `${e.name} — день рождения${e.age ? ` (${e.inDays === undefined ? '' : 'исполнится '}${e.age})` : ''}`;
    if (e.kind === 'canon' && e.who) return `${e.who}: ${e.name}`;
    if (e.kind === 'anniv') return annivText(e);
    return e.name;
}

function clockWhen(e) {
    if (e.ongoing) return `идёт, ${e.ongoing}-й день`;
    return e.inDays === 0 ? 'сегодня' : (e.inDays === 1 ? 'завтра' : `через ${e.inDaysText}`);
}

// Листок отрывного календаря: число крупно, месяц коротко
function evDateBox(e) {
    const txt = String(e.dateText || '');
    const m = txt.match(/^([\d–-]+)\s+(.+)$/);
    // значок вида даты (торт, подарок, сердце) — уголком на самом листке, чтобы справа было больше места под название
    const ico = `<span class="iw-ev-ico iw-ev-corner" aria-hidden="true">${calIcon(e.kind)}</span>`;
    if (!m) return `<span class="iw-ev-date iw-ev-date-text">${esc(txt)}${ico}</span>`;
    const mon = m[2].split(/[\s–-]+/)[0];
    return `<span class="iw-ev-date"><b>${esc(m[1])}</b><i>${esc(mon.length > 4 ? mon.slice(0, 3) + '.' : mon)}</i>${ico}</span>`;
}

const EVENT_ICON = { birthday: 'cake', canon: 'feather', holiday: 'gift', anniv: 'heart' };
// в «Аське» у каждого вида даты свой смайлик, в остальных темах — свой рисунок
const calIcon = kind => (iconStyle() === 'icq' ? pictIcon(kind) : icon(EVENT_ICON[kind] || 'gift'));

// Свой выпадающий список в стиле темы (вместо системного): key — что меняем, options — [[значение, подпись, выбрано]].
function clockPick(key, label, options, cls = '') {
    return `<details class="iw-pick ${cls}"><summary class="iw-pick-sum"><span>${esc(label)}</span>${icon('chevron')}</summary><div class="iw-pick-list">${options.map(([v, t, on]) => `<button type="button" class="iw-pick-opt${on ? ' on' : ''}" data-iw-clock="${key}:${v}">${esc(t)}</button>`).join('')}</div></details>`;
}

const pad2 = n => String(n).padStart(2, '0');

export function renderClock(clock) {
    if (!clock) return '';
    const unset = !clock.t;
    const cal = clock.cal || { type: 'greg', name: '' };
    const nowDef = new Date();
    const d = clock.draft || (cal.type === 'days' ? { d: 1, h: 12, mi: 0 } : { y: nowDef.getFullYear(), m: nowDef.getMonth() + 1, d: nowDef.getDate(), h: 12, mi: 0 });
    const today = unset ? '' : (clock.today || []).map(e => `<span class="iw-clock-tag iw-clock-${safeCls(e.kind, 'holiday')}">${calIcon(e.kind)}<span>${esc(clockEventText(e))}</span></span>`).join('');
    if (clock.lazyPop && !clock.open) {
        const barContent = unset
            ? `
    <span class="iw-clock-ico">${icon('clock')}</span>
    <span class="iw-muted iw-clock-unset-txt">${clock.busy ? 'Определяю календарь и время по истории…' : 'Время не задано — нажми, чтобы выставить'}</span>
    <span class="iw-clock-chev">${icon('chevron')}</span>`
            : `
    <span class="iw-clock-ico">${icon('clock')}</span>
    <b class="iw-clock-time">${esc(clock.time)}</b>
    <span class="iw-clock-part">${esc(clock.part)}</span>
    ${clock.date ? `<span class="iw-clock-date">${esc(clock.date)}</span>` : ''}
    ${clock.wx ? `<span class="iw-clock-wx" title="${esc(clock.wx.title || '')}">${icon(clock.wx.icon)}<span>${esc(clock.wx.text)}</span></span>` : ''}
    ${today}

    <span class="iw-clock-chev">${icon('chevron')}</span>`;
        return `<details class="iw-clock${unset ? ' iw-clock-unset' : ''}"><summary class="iw-clock-bar" title="${unset ? 'Задать дату и время сцены вручную или определить по истории' : 'Часы и календарь сцены'}">${barContent}</summary><div class="iw-clock-pop"></div></details>`;
    }
    let grid = '';
    if (clock.grid) {
        const g = clock.grid;
        const monthOpts = (clock.monthNames || []).map((n, i) => [i + 1, n, i + 1 === g.m]);
        grid = `
    <div class="iw-cal">
      <div class="iw-cal-nav">
        <button type="button" class="iw-mini" data-iw-clock="month:-1" aria-label="Прошлый месяц">${icon('chevron', 'iw-rot90')}</button>
        <div class="iw-cal-head">
          ${clockPick('vmonth', clock.monthNames[g.m - 1] || '', monthOpts, 'iw-pick-month')}
          <span class="iw-cal-year">
            <button type="button" class="iw-cal-ystep" data-iw-clock="year:-1" aria-label="Год назад">${icon('chevron', 'iw-rot90')}</button>
            <input type="number" class="iw-cal-yin" data-iw-clock-in="vy" value="${g.y}" aria-label="Год">
            <button type="button" class="iw-cal-ystep" data-iw-clock="year:1" aria-label="Год вперёд">${icon('chevron', 'iw-rot-90')}</button>
          </span>
        </div>
        <button type="button" class="iw-mini" data-iw-clock="month:1" aria-label="Следующий месяц">${icon('chevron', 'iw-rot-90')}</button>
      </div>
      ${cal.era ? `<div class="iw-cal-era-row">${esc(cal.era)}</div>` : ''}
      <table class="iw-cal-grid">
        ${g.heads.length ? `<thead><tr>${g.heads.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>` : ''}
        <tbody>${g.weeks.map(w => `<tr>${w.map(c => {
            if (!c) return '<td></td>';
            const isToday = !unset && g.y === clock.t.y && g.m === clock.t.m && c.d === clock.t.d;
            const isSel = g.y === d.y && g.m === d.m && c.d === d.d;
            const kinds = new Set(c.marks.map(x => x.kind));
            const title = c.marks.map(clockEventText).join(', ');
            const cls = ['iw-cal-day', isToday ? 'iw-cal-today' : '', isSel ? 'iw-cal-sel' : '', kinds.has('holiday') ? 'iw-cal-hol' : '', kinds.has('birthday') ? 'iw-cal-bday' : '', kinds.has('canon') || kinds.has('anniv') ? 'iw-cal-canon' : ''].filter(Boolean).join(' ');
            return `<td><button type="button" class="${cls}" data-iw-clock="day:${c.d}"${title ? ` title="${esc(title)}"` : ''}><span>${c.d}</span></button></td>`;
        }).join('')}</tr>`).join('')}</tbody>
      </table>
      ${unset ? '' : '<div class="iw-cal-legend"><span class="iw-lg iw-lg-hol">праздник</span><span class="iw-lg iw-lg-canon">личная дата</span><span class="iw-lg iw-lg-bday">день рождения</span><span class="iw-lg iw-lg-today">сейчас в истории</span></div>'}
      <div class="iw-cal-doodles" aria-hidden="true"><i class="iw-dd iw-dd-a"></i><i class="iw-dd iw-dd-b"></i><i class="iw-dd iw-dd-c"></i></div>
    </div>`;
    } else if (cal.type === 'days') {
        grid = `<div class="iw-cal iw-cal-days">
      <div class="iw-clock-sub">День истории</div>
      <span class="iw-cal-year iw-cal-dayno">
        <button type="button" class="iw-cal-ystep" data-iw-clock="dday:-1" aria-label="День назад">${icon('chevron', 'iw-rot90')}</button>
        <input type="number" class="iw-cal-yin" data-iw-clock-in="dd" value="${safeNum(d.d, 1)}" min="1" aria-label="День истории">
        <button type="button" class="iw-cal-ystep" data-iw-clock="dday:1" aria-label="День вперёд">${icon('chevron', 'iw-rot-90')}</button>
      </span>
    </div>`;
    } else {
        grid = `<div class="iw-cal">
      <div class="iw-cal-nav">
        <div class="iw-cal-head">
          <span class="iw-cal-year">
            <button type="button" class="iw-cal-ystep" data-iw-clock="year:-1" aria-label="Год назад">${icon('chevron', 'iw-rot90')}</button>
            <input type="number" class="iw-cal-yin" data-iw-clock-in="vy" value="${safeNum(d.y, nowDef.getFullYear())}" aria-label="Год">
            <button type="button" class="iw-cal-ystep" data-iw-clock="year:1" aria-label="Год вперёд">${icon('chevron', 'iw-rot-90')}</button>
          </span>
        </div>
      </div>
    </div>`;
    }
    const dh = safeNum(d.h, 12);
    const dmi = safeNum(d.mi, 0);
    const hours = Array.from({ length: 24 }, (_, h) => [h, pad2(h), h === dh]);
    const mins = Array.from({ length: 12 }, (_, i) => [i * 5, pad2(i * 5), i * 5 === dmi - (dmi % 5)]);
    const changed = unset || clock.draftChanged;
    const typeToggle = `<div class="iw-clock-row iw-clock-types"><button type="button" class="iw-qopt${clock.calOpen || cal.type === 'custom' ? ' on' : ''}" data-iw-clock="cal-open" aria-expanded="${!!clock.calOpen}">Настроить календарь</button>${cal.type === 'custom' && (clock.calName || clock.typeName) ? `<span class="iw-muted">${esc(clock.calName || clock.typeName)}</span>` : ''}</div>`;
    let calEdit = '';
    if (clock.calOpen && clock.calDraft) {
        const cd = clock.calDraft;
        const months = Array.isArray(cd.months) ? cd.months : [];
        const weekdays = Array.isArray(cd.weekdays) ? cd.weekdays : [];
        calEdit = `
    <div class="iw-clock-add iw-clock-caledit">
      <div class="iw-clock-row iw-clock-calhead">
        <input type="text" class="iw-input iw-clock-calname" data-iw-clock-in="cname" maxlength="80" value="${esc(cd.name || '')}" placeholder="Название календаря" aria-label="Название календаря">
        <input type="text" class="iw-input iw-clock-calera" data-iw-clock-in="cera" maxlength="40" value="${esc(cd.era || '')}" placeholder="Эра (напр. от н.э.)" aria-label="Эра">
      </div>
      <div class="iw-clock-row iw-clock-calsec">
        <span class="iw-clock-sub">Месяцы (${safeNum(months.length, 0)})</span>
        <button type="button" class="iw-btn iw-mini-btn" data-iw-clock="cal-madd"${months.length >= 24 ? ' disabled' : ''}>${icon('plus')}<span>Месяц</span></button>
      </div>
      <div class="iw-clock-calmonths">
        ${months.map((m, i) => `
        <div class="iw-clock-row iw-clock-calrow">
          <span class="iw-muted iw-clock-calidx">${i + 1}.</span>
          <input type="text" class="iw-input" data-iw-clock-in="cm-name-${i}" maxlength="40" value="${esc(m && m.name ? m.name : '')}" placeholder="Месяц ${i + 1}" aria-label="Название месяца ${i + 1}">
          <input type="number" class="iw-input iw-clock-add-d" data-iw-clock-in="cm-days-${i}" min="1" max="99" value="${safeNum(m && m.days, 30)}" aria-label="Дней в месяце ${i + 1}" title="Дней в месяце">
          <button type="button" class="iw-mini iw-clock-x" data-iw-clock="cal-mdel:${i}"${months.length <= 1 ? ' disabled' : ''} title="Убрать месяц" aria-label="Убрать месяц">${icon('x')}</button>
        </div>`).join('')}
      </div>
      <div class="iw-clock-row iw-clock-calsec">
        <span class="iw-clock-sub">Дни недели (${safeNum(weekdays.length, 0)})</span>
        <button type="button" class="iw-btn iw-mini-btn" data-iw-clock="cal-wdadd"${weekdays.length >= 14 ? ' disabled' : ''}>${icon('plus')}<span>День</span></button>
      </div>
      <div class="iw-clock-calwds">
        ${weekdays.length ? weekdays.map((w, i) => `
        <div class="iw-clock-row iw-clock-calwd">
          <input type="text" class="iw-input" data-iw-clock-in="cwd-${i}" maxlength="30" value="${esc(w || '')}" placeholder="День ${i + 1}" aria-label="День недели ${i + 1}">
          <button type="button" class="iw-mini iw-clock-x" data-iw-clock="cal-wddel:${i}" title="Убрать день недели" aria-label="Убрать день недели">${icon('x')}</button>
        </div>`).join('') : '<span class="iw-muted">Без дней недели</span>'}
      </div>
      <div class="iw-clock-row iw-clock-calacts">
        <button type="button" class="iw-btn iw-mini-btn" data-iw-clock="cal-save">${icon('tick')}<span>Сохранить</span></button>
        <button type="button" class="iw-btn iw-mini-btn" data-iw-clock="cal-cancel">${icon('x')}<span>Отмена</span></button>
        <button type="button" class="iw-btn iw-mini-btn iw-clock-calreset" data-iw-clock="cal-reset" title="Отменить ручные правки календаря (время сцены сохранится)">${icon('back')}<span>Сбросить календарь</span></button>
      </div>
    </div>`;
    }
    // ближайшие праздники и личные даты: первые четыре видны сразу, остальные — «ещё»
    const evRow = e => `<li class="iw-clock-ev iw-ev2 iw-clock-${safeCls(e.kind, 'holiday')}${e.inDays === 0 ? ' iw-ev-now' : ''}" title="${esc([e.dateText, e.about].filter(Boolean).join(' — '))}">${evDateBox(e)}<span class="iw-ev-body"><span class="iw-ev-name"><span class="iw-ev-title">${esc(clockEventText(e))}</span></span>${e.about ? `<small>${esc(e.about)}</small>` : ''}</span><em class="iw-ev-in">${esc(clockWhen(e))}</em>${e.key ? `<button type="button" class="iw-mini iw-clock-x iw-ev-del" data-iw-clock="ev-del:${esc(encodeURIComponent(e.key))}" title="Убрать эту дату" aria-label="Убрать">${icon('x')}</button>` : ''}</li>`;
    const evAll = clock.upcoming || [];
    // справа — ближайшие; «ещё» раскрывается под календарём и часами двумя столбиками: правый продолжает список, слева добавляется
    const SHOWN = 3;
    const events = evAll.length ? `<ul class="iw-clock-events">${evAll.slice(0, SHOWN).map(evRow).join('')}</ul>${evAll.length > SHOWN ? `<button type="button" class="iw-clock-evtoggle${clock.evOpen ? ' on' : ''}" data-iw-clock="evmore" aria-expanded="${!!clock.evOpen}">${icon('chevron')}<span>${clock.evOpen ? 'Свернуть' : `Ещё ${evAll.length - SHOWN}`}</span></button>` : ''}` : '<p class="iw-muted iw-clock-noev">В ближайший год ничего не отмечено</p>';
    const evMore = evAll.length > SHOWN && clock.evOpen ? `<ul class="iw-clock-events iw-clock-evrest">${evAll.slice(SHOWN).map(evRow).join('')}</ul>` : '';
    const barContent = unset
        ? `
    <span class="iw-clock-ico">${icon('clock')}</span>
    <span class="iw-muted iw-clock-unset-txt">${clock.busy ? 'Определяю календарь и время по истории…' : 'Время не задано — нажми, чтобы выставить'}</span>
    <span class="iw-clock-chev">${icon('chevron')}</span>`
        : `
    <span class="iw-clock-ico">${icon('clock')}</span>
    <b class="iw-clock-time">${esc(clock.time)}</b>
    <span class="iw-clock-part">${esc(clock.part)}</span>
    ${clock.date ? `<span class="iw-clock-date">${esc(clock.date)}</span>` : ''}
    ${clock.wx ? `<span class="iw-clock-wx" title="${esc(clock.wx.title || '')}">${icon(clock.wx.icon)}<span>${esc(clock.wx.text)}</span></span>` : ''}
    ${today}

    <span class="iw-clock-chev">${icon('chevron')}</span>`;
    return `
<details class="iw-clock${unset ? ' iw-clock-unset' : ''}"${clock.open ? ' open' : ''}>
  <summary class="iw-clock-bar" title="${unset ? 'Задать дату и время сцены вручную или определить по истории' : 'Часы и календарь сцены'}">${barContent}
  </summary>
  <div class="iw-clock-pop">
    ${typeToggle}
    ${calEdit}
    <div class="iw-clock-cols">
      ${grid}
      <div class="iw-clock-side">
        <div class="iw-clock-sub">${unset ? 'Выставить время в истории' : 'Время в истории'}</div>
        ${clock.draftDate ? `<div class="iw-clock-chosen${changed ? ' iw-changed' : ''}">${esc(clock.draftDate)}</div>` : ''}
        <div class="iw-clock-row iw-clock-hm">
          ${clockPick('h', pad2(dh), hours, 'iw-pick-grid iw-pick-h')}
          <b class="iw-clock-colon">:</b>
          ${clockPick('mi', pad2(dmi), mins, 'iw-pick-grid iw-pick-mi')}
          <span class="iw-muted iw-clock-partof">${esc(clock.draftPart || '')}</span>
          <span class="iw-clock-applyrow">
            <button type="button" class="iw-btn iw-mini-btn iw-clock-apply" data-iw-clock="set"${changed ? '' : ' disabled'} title="Поставить это время и дату в истории" aria-label="Поставить">${icon('tick')}<span>Поставить</span></button>
            ${!unset && changed ? `<button type="button" class="iw-btn iw-mini-btn iw-clock-reset" data-iw-clock="reset" title="Вернуть как сейчас в истории" aria-label="Как было">${icon('back')}<span>Как было</span></button>` : ''}
          </span>
        </div>
        ${unset ? '' : `
        <div class="iw-clock-sub iw-clock-evhead"><span class="iw-doodle-mark" aria-hidden="true"></span>Праздники и личные даты<button type="button" class="iw-mini iw-clock-addbtn${clock.addOpen ? ' on' : ''}" data-iw-clock="add-open" title="${clock.addOpen ? 'Свернуть' : 'Добавить свою дату'}" aria-expanded="${!!clock.addOpen}">${icon(clock.addOpen ? 'minus' : 'plus')}</button></div>
        ${clock.addOpen ? `<div class="iw-clock-add">
          <input type="text" class="iw-input" data-iw-clock-in="hname" maxlength="60" placeholder="Название — или «Кассиан: годовщина»">
          <div class="iw-clock-add-row"><input type="number" class="iw-input iw-clock-add-d" data-iw-clock-in="hd" min="1" max="31" placeholder="число">${(clock.monthNames && clock.monthNames.length) ? `<select class="iw-input" data-iw-clock-in="hm">${clock.monthNames.map((n, i) => `<option value="${i + 1}"${i + 1 === Number(clock.holMonth) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}<button type="button" class="iw-btn iw-mini-btn" data-iw-clock="hol-add">${icon('plus')}<span>Добавить</span></button></div>
          <div class="iw-muted iw-clock-add-hint">Праздник для всех — просто название. Личная дата героя — «Имя: что за дата».</div>
        </div>` : ''}
        ${events}`}
        <button type="button" class="iw-btn iw-mini-btn iw-clock-redo${clock.busy ? ' busy' : ''}" data-iw-clock="detect"${clock.busy ? ' disabled' : ''} title="Заново составить календарь по карточке и лорбуку: месяцы, дни недели и праздники под сеттинг. Дата и время в истории останутся, свои праздники — тоже">${icon(clock.busy ? 'rotate' : 'dice')}<span>${clock.busy ? (unset ? 'Определяю…' : 'Составляю…') : (unset ? 'Определить по истории' : 'Пересобрать календарь')}</span></button>
      </div>
      ${evMore}
    </div>
  </div>
</details>`;
}

export function renderPanel({ state, settings, theme, view, busy, busyKind = '', dreamBusy = false, shopBusy = false, status, avatarFor, mains, npcKeys, persona = null, roster, rosterBusy, seenOnly = [], noChat = false, settingsHtml = '', books = [], picked = [], linked = [], working = false, off = [], live = null, attrMode = 'likes', attrOpen = false, attrMore = {}, mobile = false, clock = null, nextIn = 0, showcase = null, ignored = [], giftTo = 'owner', love = null, rumors = null, memes = null, nights = true, wishBusy = '', noteBusy = '', histOpen = {}, traitOpen = {}, moreOpen = {}, carDir = '', spoilersOpen = {}, isGroup = false, writing = false, writeText = '' }) {
    const prevSpoilers = SPOILERS;
    const prevMemeCtx = MEME_CTX;
    SPOILERS = { on: !!(settings && settings.spoilers), open: spoilersOpen || {} };
    MEME_CTX = { state, mains, persona, avatarFor, roster };
    try {
    REL_THEME = theme;
    HIST_OPEN = histOpen || {};
    TRAIT_OPEN = traitOpen || {};
    MORE_OPEN = moreOpen || {};
    CAL_NOW = clock && clock.cal ? clock.cal : null;
    MULTI_NOW = !!(roster && roster.multi);
    WISH_BUSY = wishBusy || '';
    LOVE = love;
    NEXT_IN = nextIn;
    // showcase: { got, sel, fresh } — витрина этого чата
    CASE_BTN = showcase && !noChat ? { on: view === 'showcase', fresh: showcase.fresh || 0 } : null;

    setIconTheme(theme);
    const L = themeLabels(theme, 'm');
    // дневники, записанные до «настроения как в Симс», пересчитываем при первом показе
    for (const c of Object.values((state && state.characters) || {})) if (c && !c.moodCalc && Array.isArray(c.moodlets)) settleMood(c);
    if (view === 'settings') {
        return `
<div class="iw-book">
  <div class="iw-float-close"><button type="button" class="iw-close iw-close-float" title="Закрыть дневник" aria-label="Закрыть дневник">${icon('x')}</button></div>
  <div class="iw-margin" aria-hidden="true"></div>
  ${renderHeader(settings, theme, busy, true, null, null, '')}
  <div class="iw-settings-head"><span class="iw-label">${esc(L.settings)}</span><button type="button" class="iw-back iw-gear">${icon('back')}<span>к дневнику</span></button></div>
  <div class="iw-body">${settingsHtml}</div>
</div>`;
    }
    if (noChat) {
        return `
<div class="iw-book">
  <div class="iw-float-close"><button type="button" class="iw-close iw-close-float" title="Закрыть дневник" aria-label="Закрыть дневник">${icon('x')}</button></div>
  <div class="iw-margin" aria-hidden="true"></div>
  ${renderHeader(settings, theme, false, false, null, null, '')}
  <div class="iw-body"><div class="iw-empty">${esc(L.noChat)}</div></div>
  ${footHtml()}
</div>`;
    }
    const opts = { manualTurns: settings.moodMode === 'manual' ? settings.moodTurns : null, dreamBusy, points: settings.points !== false, attrMode, attrOpen, attrMore, collapsed: settings.collapsed || {}, blockOrder: settings.blockOrder || null, noteBusy, clock, now: clock && clock.t ? clock.t : null };
    const showNpc = settings.showNpc !== false;
    let body;
    let current = null;
    let topStatus = '';
    let personaNote = false;
    // пока дневник ни разу не заполнялся — на всех вкладках (персонаж, НПС, твой герой) одна и та же подсказка
    const diaryEmpty = !(state.order || []).some(k => state.characters[k]);
    if (view === 'showcase' && showcase) {
        body = renderShowcase({ state, theme, got: showcase.got || [], sel: showcase.sel || '', fold: showcase.fold || {}, art: showcase.art !== false, artBusy: showcase.artBusy || '', view: showcase.view || 'list', pointsOn: showcase.pointsOn !== false && settings.points !== false });
    } else if (diaryEmpty && /^(main:|npc|me:)/.test(view)) {
        body = renderWaiting(mains[0] || '', settings, theme, roster);
    } else if (view === 'npc' && showNpc) {
        const pc0 = persona && state.characters[persona.key];
        const pg = genderOf(pc0 && pc0.g && pc0.g !== 'n' ? pc0.g : (persona && persona.g), (persona && persona.name) || '', '');
        body = renderNpcList({ state, npcKeys, roster, rosterBusy, avatarFor, seenOnly, personaName: (persona && persona.name) || '', personaG: pg, clock, ignored });
    } else if (view.startsWith('npc:') && showNpc && state.characters[view.slice(4)] && (isHearsay(state.characters[view.slice(4)]) || isDead(state.characters[view.slice(4)], roster && roster.find ? roster.find(view.slice(4)) : null))) {
        const key = view.slice(4);
        const c = state.characters[key];
        const entry = roster && roster.find ? roster.find(key) : null;
        current = key;
        const LL = themeLabels(theme, genderOf(c.g && c.g !== 'n' ? c.g : (entry && entry.g), c.name, (entry && entry.who) || c.who || ''));
        const hearsay0 = isHearsay(c);
        // знакомый понаслышке: «кто это» — только то, что знает персона, без лорбука
        const who = hearsay0 ? (c.who || '') : ((entry && entry.who) || c.who || '');
        const g = genderOf(c.g && c.g !== 'n' ? c.g : (entry && entry.g), c.name, who);
        const pName = (persona && persona.name) || 'твой герой';
        const pc0 = persona && state.characters[persona.key];
        const pg = genderOf(pc0 && pc0.g && pc0.g !== 'n' ? pc0.g : (persona && persona.g), (persona && persona.name) || '', '');
        const mainName = (mains[0] && state.characters[mains[0]] && state.characters[mains[0]].name) || mains[0] || '';
        const aliases = shownAliases(entry);
        const heard = c.heard || [];
        const dead = isDead(c, entry);
        const hearsay = isHearsay(c);
        const npcSid = spoilerId('npc_who', c.name);
        const hideDead = dead && !hearsay && isSpoilerHidden(npcSid);
        const why = hideDead
            ? `Подробности скрыты стикером «Спойлер» — отдерни его выше, если хочешь узнать.`
            : (dead
                ? `${esc(declineName(c.name, 'gen', g))} нет в живых, поэтому настроения, желаний и отношения здесь нет — только память о ${gw(g, 'нём', 'ней', 'нём')}.`
                : `${esc(pName)} с ${gw(g, 'ним', 'ней', 'ним')} лично не ${gw(pg, 'встречался', 'встречалась', 'встречался')}, поэтому отношения к тебе здесь нет. Когда они познакомятся в сцене, дневник заведёт полную запись — или заведи её сейчас: характер, желания, страхи, мечта.`);
        const whoisInner = `
      <div class="iw-whois-text">${who ? ce(who) : `<span class="iw-muted">${hearsay ? `${esc(pName)} знает только имя` : 'Пока неизвестно'}</span>`}</div>
      ${!hearsay && entry && entry.rel && mainName ? `<div class="iw-whois-traits"><span class="iw-muted">Связь:</span> ${esc(entry.rel)} · ${esc(mainName)}</div>` : ''}`;
        body = `${roster && roster.multi && !c.dead ? `<div class="iw-multi-bar iw-multi-npc">${icon('users')}<span>Персонаж мультибота · сейчас в НПС</span><button type="button" class="iw-mini-btn iw-btn" data-iw-promote="${esc(key)}" title="Сделать ${esc(declineName(c.name, 'acc', g))} главным героем: встанет в карусель наверху, с полным дневником">${icon('star')}<span>сделать главным</span></button></div>` : ''}
<button type="button" class="iw-back iw-back-npc" data-iw-view="npc">${icon('back')}<span>все НПС</span></button>
<section class="iw-dossier iw-dossier-tight iw-dossier-heard${dead && !hideDead ? ' iw-dead' : ''}">
  <span class="iw-tape" aria-hidden="true"></span>
  ${dead && !hideDead ? '<span class="iw-dead-mark iw-dead-mark-lg" aria-hidden="true"></span>' : ''}
  <div class="iw-dossier-face">${npcBadge(badgeInfo(c, entry), 'iw-badge-lg')}</div>
  <div class="iw-dossier-main">
    <div class="iw-npc-title${nameFit(c.name)}">${esc(c.name)}</div>
    ${aliases.length ? `<div class="iw-npc-aka">Ещё зовут: ${esc(aliases.join(', '))}</div>` : ''}
    <div class="iw-dossier-meta">${dead && !hideDead ? `<span class="iw-heard-chip iw-dead-chip">${icon('feather')}<span>нет в живых</span></span>` : ''}${hearsay ? `<span class="iw-heard-chip" title="${esc(pName)} и ${esc(c.name)} лично не встречались: ${esc(pName)} знает о ${gw(g, 'нём', 'ней', 'нём')} только по рассказам">${icon('feather')}<span>лично не знакомы — ${esc(pName)} знает понаслышке</span></span>` : ''}</div>
    <div class="iw-whois">
      <span class="iw-whois-tag">${esc(LL.whois)}</span>
      ${!hearsay && who ? spoilerWrap(npcSid, whoisInner, { cls: 'iw-sp-whois' }) : whoisInner}
    </div>
  </div>
</section>
<div class="iw-grid"><section class="iw-block iw-b-heard">
  <div class="iw-block-head"><span class="iw-label">Что ${esc(pName)} о ${gw(g, 'нём', 'ней', 'нём')} знает</span></div>
  ${heard.length ? `<ul class="iw-heard-list">${heard.map((h, i) => `<li><span>${ce(h.fact)}</span>${h.from ? `<small class="iw-muted">${esc(h.from)}</small>` : ''}<button type="button" class="iw-mini iw-heard-x" data-iw-del="heard:${i}" title="Убрать: ${esc(pName)} этого не знает" aria-label="Убрать">${icon('x')}</button></li>`).join('')}</ul>` : `<p class="iw-muted">Пока только имя: подробностей ${esc(pName)} не ${gw(pg, 'слышал', 'слышала', 'слышал')}.</p>`}
  <p class="iw-muted iw-heard-note">${why}</p>
  <div class="iw-heard-acts">
    ${hearsay ? `<button type="button" class="iw-btn iw-mini-btn" data-iw-npc-study="${esc(c.name)}" title="Дневник прочитает карточку, лорбук и чат и заполнит полную запись: характер, желания, страхи, мечта. Отношение к тебе появится после встречи">${icon('feather')}<span>Заполнить ${gw(g, 'его', 'её', 'его')} дневник</span></button><button type="button" class="iw-btn iw-mini-btn" data-iw-met="${esc(key)}:1" title="${esc(pName)} и ${esc(c.name)} уже встречались — дневник станет обычным, с отношением к тебе">${icon('tick')}<span>Они знакомы лично</span></button>` : ''}
    ${dead && !hideDead ? `<button type="button" class="iw-btn iw-mini-btn" data-iw-dead="${esc(key)}:0">${icon('back')}<span>${gw(g, 'Он жив', 'Она жива', 'Жив')}</span></button>` : ''}
  </div>
</section></div>`;
    } else if (view.startsWith('npc:') && showNpc && state.characters[view.slice(4)]) {
        const key = view.slice(4);
        const c = state.characters[key];
        const entry = roster && roster.find ? roster.find(key) : null;
        current = key;
        const LL = themeLabels(theme, genderOf(c.g && c.g !== 'n' ? c.g : (entry && entry.g), c.name, (entry && entry.who) || c.who || ''));
        const who = (entry && entry.who) || c.who || '';
        const g = genderOf(c.g && c.g !== 'n' ? c.g : (entry && entry.g), c.name, who);
        const loreTraits = (entry && entry.traits) || [];
        const aliases = shownAliases(entry);
        const whoisInner = `
      <div class="iw-whois-text">${who ? ce(who) : '<span class="iw-muted">Пока неизвестно</span>'}</div>
      ${loreTraits.length ? `<div class="iw-whois-traits"><span class="iw-muted">${esc(LL.whoisTraits)}:</span> ${esc(loreTraits.join(', '))}</div>` : ''}`;
        body = `
<button type="button" class="iw-back iw-back-npc" data-iw-view="npc">${icon('back')}<span>все НПС</span></button>
${roster && roster.multi && !c.dead ? `<div class="iw-multi-bar iw-multi-npc">${icon('users')}<span>Персонаж мультибота · сейчас в НПС</span><button type="button" class="iw-mini-btn iw-btn" data-iw-promote="${esc(key)}" title="Сделать ${esc(declineName(c.name, 'acc', g))} главным героем: встанет в карусель наверху, с полным дневником">${icon('star')}<span>сделать главным</span></button></div>` : ''}
<section class="iw-dossier iw-dossier-tight">
  <span class="iw-tape" aria-hidden="true"></span>
  <div class="iw-dossier-face">${npcBadge(badgeInfo(c, entry), 'iw-badge-lg')}</div>
  <div class="iw-dossier-main">
    <div class="iw-npc-title${nameFit(c.name)}">${esc(c.name)}${titleFace(c)}</div>
    ${aliases.length ? `<div class="iw-npc-aka">Ещё зовут: ${esc(aliases.join(', '))}</div>` : ''}
    <div class="iw-dossier-meta">${c.mood ? `<span class="iw-dossier-mood">${esc(LL.moodLead)} <span class="iw-hl iw-hl-main">${esc(c.mood)}</span></span>` : ''}${tabBorn(c, clock, key)}</div>
    <div class="iw-whois">
      <span class="iw-whois-tag">${esc(LL.whois)}</span>
      ${who || loreTraits.length ? spoilerWrap(spoilerId('npc_who', c.name), whoisInner, { cls: 'iw-sp-whois' }) : whoisInner}
    </div>
    <div class="iw-dossier-acts"><button type="button" class="iw-heard-toggle" data-iw-dead="${esc(key)}:1" title="Отметить, что ${esc(declineName(c.name, 'gen', g))} нет в живых: карточка станет серой, настроение и желания уберутся">нет в живых?</button>${persona ? `<button type="button" class="iw-heard-toggle" data-iw-met="${esc(key)}:0" title="${(() => { const pre = declineName(c.name, 'pre', g); return `Если ${esc(persona.name)} и ${esc(c.name)} лично не встречались — дневник оставит только то, что ${prepO(pre)} ${esc(pre)} слышно`; })()}">не знакомы лично?</button>` : ''}</div>
  </div>
</section>
${renderCharacter(c, settings.modules, theme, Object.assign({ key, npc: true }, opts))}`;
    } else if (view.startsWith('me:')) {
        const key = view.slice(3);
        const pc = key && state.characters[key];
        const bot = mains[0] && state.characters[mains[0]];
        const botName = (bot && bot.name) || mains[0] || '';
        const botG = genderOf(bot && bot.g, botName, bot && bot.who);
        if (pc) {
            current = key;
            personaNote = true;
            body = `${renderCharacter(pc, settings.modules, theme, Object.assign({ key, persona: true, botName, botG, rumors, memes, nights, relOf: bot || null }, opts))}`;
            if (settings.vkMusic !== false) topStatus = vkStatus(pc);
        } else {
            body = `<div class="iw-waiting"><div class="iw-waiting-text"><p>${(() => { const pg = genderOf((persona && persona.g) || 'n', (persona && persona.name) || '', ''); const his = gw(pg, 'его', 'её', 'его'); return `Дневник твоего героя заполнится после следующего разбора: ${his} настроение, желания, страхи, мечта, черты и то, как ${gw(pg, 'он', 'она', 'герой')} относится к ${gw(botG, 'нему', 'ней', 'персонажу')}${botName ? ` (${esc(botName)})` : ''}.`; })()} Описание персоны и её лорбук дневник прочитает при «Лорбук» и «Всё сразу».</p>${(() => {
                // персону сменили посреди истории: прежний герой игрока остаётся в дневнике обычным персонажем
                const prev = state.order.map(k => state.characters[k]).find(x => x && (x.persona || x.wasPersona) && x.name && !(persona && persona.name && String(x.name).toLowerCase() === String(persona.name).toLowerCase()));
                return prev ? `<p class="iw-muted">Похоже, ты сменила персону. ${esc(prev.name)} остаётся в дневнике обычным персонажем — среди НПС, а у новой персоны${persona && persona.name ? ` — ${esc(persona.name)} —` : ''} будет свой дневник. Вернёшься к прежней персоне — её дневник продолжится с того же места.</p>` : '';
            })()}<p class="iw-muted">Он только для тебя: на ответы бота не влияет. Выключить можно в настройках, раздел «Главное».</p></div></div>`;
        }
    } else if (view.startsWith('shop:') && state.characters[view.slice(5)]) {
        const key = view.slice(5);
        const pKey = (persona && persona.key) || null;
        const pCh = pKey && state.characters[pKey];
        const personaG = genderOf(pCh && pCh.g && pCh.g !== 'n' ? pCh.g : (persona && persona.g), (persona && persona.name) || '', '');
        body = renderShop(state.characters[key], theme, key, { shopBusy, purse: settings.points !== false ? purseOf(state) : null, personaName: (persona && persona.name) || '', personaG, personaOwned: pCh ? (pCh.collection || []).map(x => x.title) : [], allOwned: obtainedKeepsakeTitles(state), buyOne: settings.buyOne !== false });
    } else if (view.startsWith('main:') && state.characters[view.slice(5)]) {
        current = view.slice(5);
        const mc = state.characters[current];
        body = renderCharacter(mc, settings.modules, theme, Object.assign({ key: current, first: current === mains[0], rumors, memes, nights }, opts));
        if (settings.vkMusic !== false) topStatus = vkStatus(mc);
        if (roster && roster.multi) body = `<div class="iw-multi-bar">${icon('users')}<span>Главный герой мультибота</span><button type="button" class="iw-mini-btn iw-btn" data-iw-demote="${esc(current)}" title="Перенести ${esc(declineName(mc.name, 'acc', genderOf(mc.g, mc.name, mc.who)))} в НПС: вкладка уйдёт, дневник сохранится">в НПС</button></div>${body}`;
    } else if (view.startsWith('main:')) {
        body = renderWaiting(view.slice(5), settings, theme, roster);
    } else {
        body = `<div class="iw-empty">${esc(L.empty)}</div>`;
    }
    if (roster && roster.multi && roster.at && !roster.picked && /^(main:|npc)/.test(view)) body = renderMainsPick(state, roster, mains) + body;
    const shopKey = settings.points !== false
        ? (view.startsWith('shop:') ? view.slice(5) : (current && state.characters[current] && !state.characters[current].persona && mains.includes(current) ? current : (mains.find(k => state.characters[k]) || null)))
        : null;
    const wallet = settings.points !== false
        ? { current: shopKey, purse: purseOf(state), list: state.order.filter(k => state.characters[k] && !state.characters[k].persona && (mains.includes(k) || (state.characters[k].points || 0) > 0)).map(k => ({ key: k, name: state.characters[k].name, points: state.characters[k].points || 0 })) }
        : null;
    const npcInfo = showNpc ? { met: npcKeys.length, known: (roster && roster.npc && roster.npc.length) || 0 } : null;
    return `
<div class="iw-book">
  <div class="iw-float-close"><button type="button" class="iw-close iw-close-float" title="Закрыть дневник" aria-label="Закрыть дневник">${icon('x')}</button></div>
  <div class="iw-margin" aria-hidden="true"></div>
  ${renderHeader(settings, theme, busy, false, wallet, shopKey ? { key: shopKey, on: view.startsWith('shop:') } : null, mobile ? analyzeButtons(busyKind, L, books, picked, linked, working || !!busyKind, off, !!persona) : '')}
  ${ROUGH_FILTER}
  ${renderTabs({ state, mains, view, avatarFor, npc: npcInfo, busyKind, persona, labels: L, books, picked, linked, working, off, noActs: mobile, clock: clock && clock.t ? clock : null, customOrder: Array.isArray(settings.blockOrder) && settings.blockOrder.length > 0, carDir, multi: !!(roster && roster.multi), canSwitchMulti: !isGroup && !diaryEmpty })}
  <div class="iw-body${live && !live.hidden ? ' iw-live-on' : ''}">${live && !live.hidden ? renderLive(live, theme, L) : (live && live.hidden ? livePeek(live, writeText, theme) : (writing && writeText ? livePeek(null, writeText, theme) : ''))}${topStatus}${renderClock(clock)}${body}</div>
  ${footHtml()}
</div>`;
    } finally {
        SPOILERS = prevSpoilers;
        MEME_CTX = prevMemeCtx;
    }
}

// Свёрнутый листок: компактная плашка в углу с текущим этапом и вращающимся индикатором.
function livePeekLabel(live, writeText = '') {
    if (!live) return String(writeText || 'Пишу дневник').replace(/[\s.…]+$/u, '') || 'Пишу дневник';
    if (live.calendar && live.calendar !== 'done' && live.stage === 'done') return 'Сверяю часы';
    if (live.stage === 'prep') {
        return { lore: 'Читаю лорбук', all: 'Лорбук и чат', roster: 'Ищу героев', catchup: 'Читаю историю', rewards: 'Готовлю лавку', chat: 'Читаю чат' }[live.kind] || 'Читаю чат';
    }
    if (live.stage === 'think') return live.thinking ? 'Размышляет' : 'Думает';
    if (live.stage === 'write') {
        if (live.kind === 'roster') return 'Список НПС';
        if (live.kind === 'rewards') return 'Подбираю лавку';
        const last = Array.isArray(live.chars) && live.chars.length ? live.chars[live.chars.length - 1] : null;
        const first = last && last.name ? String(last.name).trim().split(/\s+/)[0].slice(0, 14) : '';
        return first ? `Пишу: ${first}` : 'Пишу дневник';
    }
    return 'Сохраняю';
}
function livePeek(live, writeText = '', theme = '') {
    const lbl = livePeekLabel(live, writeText);
    const mark = theme === 'sims'
        ? simsPlumbobSvg('iw-peek-sims')
        : (theme === 'icq'
            ? smileHtml('cs', 'iw-play iw-peek-smile')
            : '<svg class="iw-peek-ring" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle class="iw-peek-track" cx="10" cy="10" r="7.2" stroke="currentColor" stroke-width="1.75"/><circle class="iw-peek-arc" cx="10" cy="10" r="7.2" pathLength="100" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>');
    if (!live) {
        return `<div class="iw-live iw-live-mini" role="status" aria-live="polite"><span class="iw-live-peek iw-live-task" title="${esc(writeText || lbl)}">${mark}<span class="iw-peek-what">${esc(lbl)}</span></span></div>`;
    }
    const secs = Math.max(0, Math.round((Date.now() - live.t0) / 1000));
    return `<div class="iw-live iw-live-mini"><button type="button" class="iw-live-peek" data-iw-live-show title="Вернуть листок">${mark}<span class="iw-peek-what">${esc(lbl)}</span><span class="iw-peek-time" aria-hidden="true">· <span class="iw-live-secs">${secs}</span> с</span></button></div>`;
}

// Живой листок, пока модель пишет дневник: этап, секунды, что уже готово. За ним — размытый черновик.
// Симс: смешные подсказки на листке разбора, сменяются каждые несколько секунд (свои, в духе загрузочных экранов)
export const SIMS_TIPS = [
    'Пересчитываем бабочек в животе…',
    'Взбиваем подушки для ночных снов…',
    'Ищем, куда герой спрятал свои страхи…',
    'Подметаем крошки от недосказанностей…',
    'Совет: не оставляйте НПС одних надолго — они начинают сплетничать.',
    'Полируем кристалл настроения…',
    'Сверяем желания с семейным бюджетом…',
    'Совет: если персонаж грустит, поговорите с ним. Или подарите кота.',
    'Раскладываем эмоции по полочкам…',
    'Учим черты характера вести себя прилично…',
    'Поливаем мечту жизни…',
    'Совет: чем дольше история, тем гуще слухи.',
    'Договариваемся с совестью персонажа…',
    'Заводим часы сюжета…',
    'Распутываем любовный треугольник…',
    'Выдаём НПС их маленькие мечты…',
    'Проверяем, не пригорел ли ужин в сцене…',
    'Подбираем подарок, который точно не передарят…',
    'Совет: страхи сами не уходят — их нужно прожить.',
    'Перекладываем воспоминания из коробки в коробку…',
    'Считаем, сколько раз он на тебя посмотрел…',
    'Совет: слишком много драмы утомляет даже героев.',
    'Подкручиваем шкалу симпатии…',
    'Сушим слёзы после прошлой сцены…',
    'Генерируем неловкую паузу…',
    'Прячем дневник от любопытных НПС…',
    'Совет: лучшее время для признания — когда никто не ждёт.',
    'Будим вдохновение. Оно просило ещё пять минут…',
    'Расставляем мебель в чертогах разума…',
    'Совет: желания сбываются чаще, если их записать.',
];
export const simsTipAt = (t0, now = Date.now()) => SIMS_TIPS[(Math.floor(((Number(t0) || 0) / 1000) % SIMS_TIPS.length) + Math.floor((now - (Number(t0) || now)) / 4500)) % SIMS_TIPS.length];

const LIVE_STEPS = ['prep', 'think', 'write', 'done'];
const LIVE_MULTI_STEPS = ['prep', 'roster', 'think', 'write', 'rewards'];
const fmtTok = n => (Number(n) || 0).toLocaleString('ru-RU');
function renderLive(live, theme, L) {
    const prepText = { chat: 'Листаю последние сообщения', catchup: 'Листаю историю чата', lore: 'Читаю карточку и лорбуки', all: 'Читаю карточку, лорбуки и чат', roster: 'Ищу, кто живёт в этом мире', rewards: 'Дневник записан' }[live.kind] || 'Собираю, что было';
    let steps;
    let at;
    if (live.multiPhase) {
        steps = [
            ['prep', live.kind === 'all' ? 'Читаю карточку, лорбуки и чат' : 'Читаю карточку и лорбуки'],
            ['roster', live.rosterSkipped ? 'Персонажи мира уже известны' : 'Ищу персонажей мира'],
            ['think', live.thinking ? 'Продумываю дневник (размышляю)' : 'Продумываю дневник героев и персоны'],
            ['write', 'Записываю дневник'],
            ['rewards', live.kind === 'rewards' ? 'Подбираю награды в лавку' : 'Раскладываю по страницам'],
        ];
        at = Math.max(0, LIVE_MULTI_STEPS.indexOf(live.phase || (live.kind === 'roster' ? 'roster' : (live.kind === 'rewards' ? 'rewards' : (live.stage === 'done' ? 'rewards' : live.stage)))));
    } else {
        steps = [
            ['prep', prepText],
            ['think', live.thinking ? 'Модель размышляет' : 'Модель думает'],
            ['write', live.kind === 'roster' ? 'Модель составляет список' : (live.kind === 'rewards' ? 'Подбираю награды в лавку' : 'Модель пишет дневник')],
            ['done', 'Раскладываю по страницам'],
        ];
        at = Math.max(0, LIVE_STEPS.indexOf(live.stage));
    }
    const secs = Math.round((Date.now() - live.t0) / 1000);
    const delay = `style="animation-delay:-${((Date.now() - live.t0) / 1000).toFixed(2)}s"`;
    const list = steps.map(([k, text], i) => `<li class="iw-live-step${i < at ? ' done' : (i === at ? ' now' : '')}"><span class="iw-live-dot" aria-hidden="true">${i < at ? icon('tick') : ''}</span><span>${esc(text)}${i === at ? '<span class="iw-live-dots" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}</span></li>`).join('');
    // календарь и время истории узнаются параллельно с разбором — отдельной строкой
    const calStep = live.calendar ? `<li class="iw-live-step${live.calendar === 'done' ? ' done' : ' now'}"><span class="iw-live-dot" aria-hidden="true">${live.calendar === 'done' ? icon('tick') : ''}</span><span>Узнаю календарь и время истории${live.calendar === 'done' ? '' : '<span class="iw-live-dots" aria-hidden="true"><i></i><i></i><i></i></span>'}</span></li>` : '';
    const chars = (live.chars || []).map(c => `<li class="iw-live-char"><b>${esc(c.name)}</b>${c.mood ? ` <span class="iw-muted">— ${esc(c.mood)}</span>` : ''}${c.parts.length ? `<span class="iw-live-parts">${c.parts.map(p => `<span class="iw-live-part">${esc(p)}</span>`).join('')}</span>` : ''}</li>`).join('');
    return `
    <div class="iw-live" role="status" aria-live="polite">
      <div class="iw-live-card" ${delay}>
        <span class="iw-tape" aria-hidden="true"></span>
        <div class="iw-live-head">
          ${theme === 'vk' ? `<span class="iw-vk-st iw-vk-sheet iw-vk-st-${VK_LOAD.sheet}" aria-hidden="true"></span>` : ''}${theme === 'sims' ? `<span class="iw-sims-spin" ${delay} aria-hidden="true">${simsPlumbobSvg('iw-sims-spin-svg')}</span>` : ''}<span class="iw-live-title">${esc(L.analyzing || 'Записываю')}</span>
          ${theme === 'icq' ? `<div class="iw-runner" aria-hidden="true"><span class="iw-runner-go" ${delay}>${smileHtml('cw', 'iw-play')}</span></div>` : ''}
          <span class="iw-live-time"><span class="iw-live-secs">${secs}</span> с</span>
          <button type="button" class="iw-mini iw-mini-stop iw-live-stop" data-iw-stop title="Остановить: модель перестанет думать и писать, дневник останется как был" aria-label="Остановить">${icon('stop')}</button>
          <button type="button" class="iw-mini iw-live-hide" data-iw-live-hide title="Свернуть листок: разбор продолжится" aria-label="Свернуть">${icon('x')}</button>
        </div>
        ${theme === 'sims' ? `<div class="iw-sims-tip" aria-hidden="true">${esc(simsTipAt(live.t0))}</div>` : ''}
        <svg class="iw-live-scribble" viewBox="0 0 220 14" preserveAspectRatio="none" aria-hidden="true"><path ${delay} d="M2 8c14-6 22 5 36 0s22-6 36 0 22 5 36 0 22-6 36 0 22 5 36 0 20-5 34 0"/></svg>
        <div class="iw-live-scroll">
          <ol class="iw-live-steps">${list}${calStep}</ol>
          ${chars ? `<ul class="iw-live-chars">${chars}</ul>` : ''}
        </div>
        ${live.est || live.len ? `<div class="iw-live-len iw-muted">${live.est ? `<span title="Примерно: русский текст — около 3 знаков на токен">Запрос ≈ ${fmtTok(live.est.prompt)} ток. · ответ до ${fmtTok(live.est.limit)}${live.est.auto ? ' (подобрано само)' : ''}</span>` : ''}${live.len ? `<span>Написано ~${Math.round(live.len / 5)} слов ≈ ${fmtTok(Math.round(live.len / 3.2))} ток.</span>` : ''}</div>` : ''}
      </div>
    </div>`;
}

// Всплывашка в стиле темы.
export function renderToast(ev, theme) {
    setIconTheme(theme);
    if (ev.type === 'achievement') {
        // в стиле темы, а цвет — по достоинству: бронза, серебро, золото; валюта — своя у каждой темы
        const tier = ['bronze', 'silver', 'gold'].includes(ev.tier) ? ev.tier : 'bronze';
        const isSims = themeFamily(theme) === 'sims';
        const curName = themeLabels(theme, 'm').currency || 'монетки';
        const curIco = isSims ? simsPlumbobSvg('iw-ach-pb') : icon(currencyIcon(theme));
        const pts = ev.points !== undefined ? Number(ev.points) : (TIER_ACH_PTS[tier] || 25);
        const curW = currencyWord(theme, pts);
        const kindLabel = ev.kind && Object.hasOwn(ACH_KINDS, ev.kind) ? ACH_KINDS[ev.kind] : '';
        const prevRelTheme = REL_THEME;
        REL_THEME = theme;
        const medalHtml = achIcon(ev.icon);
        REL_THEME = prevRelTheme;
        const tierLine = isSims
            ? `<div class="iw-ach-tierline iw-sims-achline">${pts > 0 ? `<span class="iw-sims-achpts">${curIco}<b>+${pts}</b><span>${esc(curW)}</span></span>` : ''}<span class="iw-sims-tier">${esc(TIER_TITLES_RU[tier])}</span>${kindLabel ? `<span class="iw-ach-kind iw-ach-${esc(ev.kind)}">${esc(kindLabel)}</span>` : ''}</div>`
            : `<div class="iw-ach-tierline">${Array.from({ length: TIER_STARS[tier] }, () => icon('star')).join('')}<span>${esc(TIER_NAMES_RU[tier])}${kindLabel ? ` · ${esc(kindLabel)}` : ''}</span></div>${pts > 0 ? `<div class="iw-toast-points">+${esc(String(pts))} ${curIco}<span>${esc(curW)}</span></div>` : ''}`;
        return `
<div class="iw-toast-card iw-ev-achievement iw-ach-toast iw-tier-${tier}" role="status">
  <span class="iw-tape" aria-hidden="true"></span>
  <span class="iw-toast-icon iw-ach-medal">${medalHtml}</span>
  <div class="iw-toast-body">
    <div class="iw-toast-kicker">${esc(toastKicker(theme, 'achievement', 'Достижение!'))}</div>
    <div class="iw-toast-who">${esc(ev.text)}</div>
    ${ev.desc ? `<div class="iw-toast-text">${esc(ev.desc)}</div>` : ''}
    ${tierLine}
  </div>
  <button type="button" class="iw-toast-close" aria-label="Закрыть">${icon('x')}</button>
</div>`;
    }
    const RK = { whisper: 'Шепчутся', report: 'Донесение', dialog: 'Подслушано', news: 'В газете', herald: 'Объявление', post: 'В сети', note: 'Записка' };
    const rForm = ev.type === 'rumor' && ev.rumor ? (ev.rumor.form || 'talk') : '';
    const kicker = rForm && RK[rForm] ? RK[rForm] : toastKicker(theme, ev.type, eventTitle(ev));
    const isRumorProp = ev.type === 'rumor' && !!ev.rumor;
    const hideRumorWho = isRumorProp && (
        ['post', 'news', 'herald', 'report', 'talk', 'whisper'].includes(rForm) ||
        (rForm === 'dialog' && (ev.rumor.place || ev.rumor.who)) ||
        (rForm === 'note' && (!ev.rumor.who || ev.who === ev.rumor.source || ev.who === 'Слухи'))
    );
    return `
<div class="iw-toast-card iw-ev-${safeCls(ev.type, 'note')}" role="status">
  <span class="iw-tape" aria-hidden="true"></span>
  <span class="iw-toast-icon">${pictIcon(ev.icon || EVENT_ICONS[ev.type] || 'star')}</span>
  <div class="iw-toast-body">
    <div class="iw-toast-kicker">${esc(kicker)}</div>
    ${hideRumorWho ? '' : `<div class="iw-toast-who">${esc(ev.who)}</div>`}
    ${isRumorProp ? `<div class="iw-toast-text iw-toast-rumor">${rumorBody(ev.rumor)}</div>` : (ev.type === 'meme' && ev.meme ? `<div class="iw-toast-text iw-toast-meme">${memeBody(ev.meme)}</div>` : `<div class="iw-toast-text">${ce(eventText(ev))}</div>`)}
    ${ev.points ? `<div class="iw-toast-points">+${esc(String(ev.points))} ${icon(currencyIcon(theme))}<span>${esc(currencyWord(theme, ev.points))}</span></div>` : ''}
    ${ev.claim ? `<div class="iw-toast-points iw-toast-claim">${icon('gift')}<span>Награда ждёт в дневнике: +${esc(String(ev.claim))}</span> ${icon(currencyIcon(theme))}</div>` : ''}
  </div>
  <button type="button" class="iw-toast-close" aria-label="Закрыть">${icon('x')}</button>
</div>`;
}

// Инфоблок над чатом: одна тонкая строка в стиле темы, по нажатию — подробности.
// model: { clock, cast: [{ name, mood, face, face2, feels: [{ e, w }] , persona }], show: { time, date, weather, events, moods } }
export function renderInfobarHtml(model, theme, open = false, tab = '') {
    setIconTheme(theme);
    const { clock, cast = [], show = {}, changes = [], rumor = null, meme = null } = model || {};
    // листочек: сверху крупно время (и значки справа), ниже мелко дата, погода и праздник, ещё ниже — герои по строке
    let top = '';
    const parts = [];
    if (!(clock && clock.t) && show.clockOn !== false && (show.time !== false || show.date !== false)) {
        top = `<span class="iw-ib-time iw-ib-notime" title="Дневник пока не понял, когда идёт сцена. Время появится, когда в истории прозвучит дата или время — или задай его в дневнике, над блоками.">${icon('clock')}<em>время сцены не определено</em></span>`;
    }
    if (clock && clock.t) {
        if (show.time !== false) top = `<span class="iw-ib-time">${icon('clock')}<b>${esc(clock.time)}</b><em>${esc(clock.part)}</em></span>`;
        if (show.date !== false && clock.date) parts.push(`<span class="iw-ib-date">${esc(clock.date)}</span>`);
        if (show.weather !== false && clock.wx) parts.push(`<span class="iw-ib-wx"${clock.wx.title ? ` title="${esc(clock.wx.title)}"` : ''}>${icon(clock.wx.icon)}<span>${esc(clock.wx.text)}</span></span>`);
        if (show.events !== false && clock.today && clock.today.length) parts.push(`<span class="iw-ib-today">${calIcon(clock.today[0].kind)}<span>${esc(clockEventText(clock.today[0]))}${clock.today.length > 1 ? ` +${clock.today.length - 1}` : ''}</span></span>`);
    }
    const faces = show.moods !== false ? cast.filter(p => p.mood || p.rel).map(p => {
        const face = safeFace(p.face);
        const face2 = p.face2 ? safeFace(p.face2, '') : '';
        const style = face2 ? ` style="--face-bg2: var(--fb-${face2}); --face-ink2: var(--fi-${face2})"` : '';
        const chip = `<span class="iw-ib-who iw-face-${face}${p.persona ? ' iw-ib-me' : ''}" title="${esc(`${p.name} — ${p.mood}`)}"${style}>${faceIcon(face, '', true)}<span class="iw-ib-name">${esc(ibShortName(p.name))}</span><span class="iw-ib-mood">${esc(p.mood)}</span></span>`;
        // справа от героя — его шкалы дружбы и романтики к тебе (ноль посередине, как в дневнике)
        const mini = (cls, ic, label, v) => {
            const n = Math.max(-100, Math.min(100, Math.round(Number(v) || 0)));
            const tone = n <= -10 ? 'neg' : (n < 10 ? 'mid' : 'pos');
            return `<span class="iw-ib-rel ${cls} iw-rel-${tone}" title="${esc(`${label}: ${n > 0 ? '+' + n : n}`)}">${icon(ic)}<span class="iw-ib-rlabel">${label}</span><span class="iw-ib-rtrack"><span class="iw-ib-rfill" style="left:${n < 0 ? 50 + n / 2 : 50}%;width:${Math.abs(n) / 2}%"></span></span><b>${n > 0 ? '+' + n : (n < 0 ? '−' + -n : '0')}</b></span>`;
        };
        const rel = show.rel !== false && p.rel ? `<span class="iw-ib-rels" data-who="${esc(ibShortName(p.name))}">${p.status ? `<span class="iw-ib-rstatus">${icon('heart')}<span>${esc(p.status)}</span></span>` : ''}${mini('iw-ib-rfr', 'handshake', 'Дружба', p.rel.friend)}${mini('iw-ib-rro', 'heart', 'Романтика', p.rel.romance)}</span>` : '';
        return { chip, rel };
    }) : [];
    // слева столбиком — кто как себя чувствует, справа столбиком — шкалы; оба столбика по центру друг друга
    const relCol = faces.map(x => x.rel).filter(Boolean);
    const castHtml = faces.length ? `<span class="iw-ib-cast${relCol.length ? ' iw-ib-cast2' : ''}"><span class="iw-ib-chips">${faces.map(x => x.chip).join('')}</span>${relCol.length ? `<span class="iw-ib-relcol${relCol.length > 1 ? ' iw-ib-relmany' : ''}">${relCol.join('')}</span>` : ''}</span>` : '';
    if (!top && !parts.length && !faces.length && !rumor && !meme) return '';
    // подробности: то, что есть в дневнике, коротко — настроение уже видно в строке, здесь не повторяем
    // развёрнуто: герои вкладками, у выбранного — по строке на раздел
    const chg = show.changes !== false ? changes : [];
    const CHG = { want: 'хочет', fear: 'боится', att: 'к тебе', trait: 'черта', life: 'брак и дети' };
    const chgLi = x => `<li class="iw-ib-chg-${esc(x.kind)}${x.sign === '−' || x.sign === '✓' ? ' iw-ib-chg-off' : ''}"><b class="iw-ib-sign">${esc(x.sign)}</b><span class="iw-ib-chg-kind">${esc(x.sign === '✓' ? 'сбылось' : (x.sign === '−' && x.kind === 'fear' ? 'страх ушёл' : CHG[x.kind] || ''))}</span><span class="iw-ib-txt" title="${esc(x.text)}">${esc(x.text)}</span></li>`;
    // «новое после ответа» — у каждого героя своё, во вкладке героя
    const people = cast.map(p => ({ p, rows: ibRows(p, show), chg: chg.filter(x => x.who === ibShortName(p.name)) })).filter(x => x.rows.length || x.chg.length);
    const cur = people.find(x => x.p.key === tab) || people[0];
    const soon = show.soon !== false && show.events !== false && clock && clock.upcoming ? clock.upcoming.filter(e => e.inDays > 0).slice(0, 3) : [];
    const evs = soon.map(e => `<span class="iw-ib-ev">${calIcon(e.kind)}<b>${esc(e.dateText)}</b> ${esc(clockEventText(e))} <em>${esc(clockWhen(e))}</em></span>`).join('');
    // слух и мем к этому ответу — отдельным рядом под героями
    const world = [];
    if (rumor) world.push(`<div class="iw-ib-sec iw-ib-rumor"><span class="iw-ib-sec-cap">${icon('chat')}Слух</span><span class="iw-ib-wtxt">${rumor.source || rumor.who ? `<b>${esc(rumor.source || rumor.who)}:</b> ` : ''}${esc(rumorPlainIb(rumor))}</span></div>`);
    if (meme) world.push(`<div class="iw-ib-sec iw-ib-memesec"><span class="iw-ib-sec-cap">${icon('joy')}Мем</span><div class="iw-ib-meme iw-meme iw-mf-${esc(meme.format || 'macro')}">${memePost(meme, memeBody(meme))}</div></div>`);
    const more = people.length || evs || world.length;
    let body = '';
    if (more && open) {
        const tabs = people.map(({ p, chg: pc }) => {
            const on = cur && p.key === cur.p.key;
            return `<button type="button" class="iw-ib-tab${on ? ' on' : ''}${people.length > 1 ? '' : ' solo'}${p.persona ? ' iw-ib-tab-me' : ''}" data-iw-ib-tab="${esc(p.key)}" aria-pressed="${on}"><span>${esc(ibShortName(p.name))}</span>${pc.length ? `<i class="iw-ib-tabnew" title="Новое после ответа: ${pc.length}">${pc.length}</i>` : ''}</button>`;
        }).join('<span class="iw-ib-tabsep" aria-hidden="true"></span>');
        body = `
<div class="iw-ib-more">
  ${cur ? `<div class="iw-ib-tabs${people.length === 2 ? ' iw-ib-tabs2' : ''}">${tabs}</div>
  ${cur.rows.length ? `<dl class="iw-ib-rows">${cur.rows.join('')}</dl>` : ''}
  ${cur.chg.length ? `<div class="iw-ib-sec iw-ib-chg"><span class="iw-ib-sec-cap" title="Что изменилось у ${esc(declineName(ibShortName(cur.p.name), 'gen', cur.p.g))} в дневнике после этого ответа">${icon('sparkle')}Новое после ответа</span><ul>${cur.chg.map(chgLi).join('')}</ul></div>` : ''}` : ''}
  ${evs ? `<div class="iw-ib-sec iw-ib-soon"><span class="iw-ib-sec-cap">${icon('calendar')}Скоро</span><span class="iw-ib-evs">${evs}</span></div>` : ''}
  ${world.length ? `<div class="iw-ib-world${world.length > 1 ? ' iw-ib-world2' : ''}">${world.join('')}</div>` : ''}
  ${cur ? `<div class="iw-ib-foot"><button type="button" class="iw-ib-open" data-iw-ib-open="${esc(cur.p.key)}">подробнее в дневнике ${icon('arrowright')}</button></div>` : ''}
</div>`;
    }
    const flags = `${rumor ? `<span class="iw-ib-flag" title="После этого ответа пошёл слух — разверни">${icon('chat')}</span>` : ''}${meme ? `<span class="iw-ib-flag" title="К этому ответу есть мем — разверни">${icon('joy')}</span>` : ''}`;
    const end = chg.length || more ? `<span class="iw-ib-end">${flags}${chg.length ? `<span class="iw-ib-chgcount" title="Изменилось в дневнике после этого ответа: ${chg.length}">${icon('sparkle')}${chg.length}</span>` : ''}${more ? `<span class="iw-ib-chev">${icon('chevron')}</span>` : ''}</span>` : '';
    return `<div class="iw-ib-note${open && body ? ' iw-open' : ''}">
<div class="iw-ib-bar${open ? ' iw-open' : ''}" role="button" tabindex="0" aria-expanded="${open ? 'true' : 'false'}" title="Внутренний мир: нажми — подробности">
  <span class="iw-ib-top">${top || '<span></span>'}${end}</span>
  ${parts.length ? `<span class="iw-ib-line">${parts.join('<span class="iw-ib-sep" aria-hidden="true"></span>')}</span>` : ''}
  ${castHtml}
</div>${body}</div>`;
}

// «пятница, 15 августа 1997» → «15 августа»
function ibDay(d) {
    return String(d || '').replace(/^[^,\d]+,\s*/, '').replace(/\s+\d{3,4}(\s*г\.?)?\s*$/, '').trim();
}

// Только то, что меняется по ходу истории (мечта, черты и вкусы — в дневнике).
// Строки раздела: подпись слева, одна запись справа в одну строку (целиком — в подсказке и в дневнике), остальные — «+N»
function ibRows(p, show) {
    const rows = [];
    const row = (cls, cap, items, lead = '', capTag = '') => {
        const list = (Array.isArray(items) ? items : [items]).map(t => String(t || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (!list.length && !lead && !capTag) return;
        const extra = list.length > 1 ? `<span class="iw-ib-plus" title="${esc(list.slice(1).join('\n'))}">+${list.length - 1}</span>` : '';
        rows.push(`<div class="iw-ib-row ${cls}"><dt class="iw-ib-cap"><span>${esc(cap)}</span>${capTag}</dt>${list[0] ? `<dd class="iw-ib-val" title="${esc(list[0])}">${lead}<span class="iw-ib-txt">${esc(list[0])}</span>${extra}</dd>` : ''}</div>`);
    };
    if (show.attitude && (!p.persona || p.attCap)) row('iw-ib-r-att', p.persona ? p.attCap : 'К тебе', p.attitude, '', p.chem ? `<b class="iw-ib-chem iw-ib-chem-${esc(p.chemTone || 'mid')}">${esc(p.chem)}</b>` : '');
    if (show.wants) row('iw-ib-r-wants', 'Хочет', p.wants);
    if (show.fears) row('iw-ib-r-fears', 'Боится', p.fears);
    if (show.night && p.night) row('iw-ib-r-night', 'Сон', p.night.text, p.night.date ? `<em class="iw-ib-when">${esc(ibDay(p.night.date))}</em>` : '');
    if (show.feels && p.feels && p.feels.length) row('iw-ib-r-feels', 'Чувства', p.feels.map(f => `${f.e}${f.why ? ` — ${f.why}` : ''}`));
    if (show.dream && p.dream) row('iw-ib-r-dream', 'Мечта', p.dream);
    if (show.traits && p.traits && p.traits.length) row('iw-ib-r-traits', 'Черты', p.traits.join(', '));
    if (show.life && p.life) row('iw-ib-r-life', 'Брак и дети', p.life);
    return rows;
}

export function ibShortName(n) {
    const w = String(n || '').trim().split(/\s+/);
    return w[0] || '';
}

// Сводка событий после разбора: верхние три строки видны сразу, остальные — по «подробнее».
export function renderGroupToast(items, theme) {
    setIconTheme(theme);
    const rows = items.map((ev, i) => `<li class="iw-group-row${i >= 3 ? ' iw-group-extra' : ''}" data-iw-ev="${i}"><span class="iw-group-ic">${pictIcon(ev.icon || EVENT_ICONS[ev.type] || 'star')}</span><span class="iw-group-line"><b>${esc(ev.who || '')}</b> <em>${esc(eventTitle(ev))}</em> ${ce(eventText(ev))}</span></li>`).join('');
    const more = items.length > 3 ? items.length - 3 : 0;
    const label = `подробнее · ещё ${more}`;
    const pts = items.reduce((n, ev) => n + (Number(ev.points) || 0), 0);
    return `
<div class="iw-toast-card iw-ev-${safeCls(items[0].type, 'mood')} iw-toast-group" role="status">
  <span class="iw-tape" aria-hidden="true"></span>
  <span class="iw-toast-icon">${pictIcon(items[0].icon || EVENT_ICONS[items[0].type] || 'star')}</span>
  <div class="iw-toast-body">
    <div class="iw-toast-kicker">${esc(toastKicker(theme, 'note', 'В дневнике'))}</div>
    <div class="iw-toast-who">${items.length} ${esc(plural(items.length, 'перемена', 'перемены', 'перемен'))}</div>
    <ul class="iw-group-list">${rows}</ul>
    ${more ? `<button type="button" class="iw-group-more" data-label="${esc(label)}">${esc(label)}</button>` : ''}
    ${pts ? `<div class="iw-toast-points">+${esc(String(pts))} ${icon(currencyIcon(theme))}<span>${esc(currencyWord(theme, pts))}</span></div>` : ''}
  </div>
  <button type="button" class="iw-toast-close" aria-label="Закрыть">${icon('x')}</button>
</div>`;
}

// Скетчевая стрелка «сюда»: в рисованных темах — от руки, в технических — ломаная линия.
const TECH_THEMES = ['cyber', 'logbook', 'dossier', 'noir'];
function sketchArrow(theme, cls = '') {
    const tech = TECH_THEMES.includes(theme);
    // в поле слева от шагов: от подсказки загибается вверх и показывает на кнопки над ней
    if (cls.includes('iw-arrow-long')) {
        const path = tech
            ? '<path d="M31 43H9V9h24"/><path d="M28 4l6 5-6 5"/>'
            : '<path d="M31 42c-9 3-19 1-22-7-3-9 0-19 7-24 5-3 11-4 17-3"/><path d="M27 3.5c3 1.4 5.3 3 6.8 4.8-2.2 1.3-4.6 3-6.4 5"/>';
        return `<svg class="iw-sketch-arrow ${cls}" viewBox="0 0 40 48" width="40" height="48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    }
    const path = tech
        ? '<path d="M4 30h22V8"/><path d="M19 15l7-7 7 7"/>'
        : '<path d="M4 31c9 1 17-3 20-10s3-11 1-15"/><path d="M18 10c3-2 5-4 7-6 1 3 3 5 5 7"/>';
    return `<svg class="iw-sketch-arrow ${cls}" viewBox="0 0 38 36" width="38" height="36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// Мультибот: кто из героев карточки главный. Отмеченные — вкладками наверху, остальные — в НПС.
function renderMainsPick(state, roster, mains) {
    const picked = Array.isArray(roster.pickedMain) ? roster.pickedMain : mains;
    const isOn = n => picked.some(x => String(x).toLowerCase() === String(n).toLowerCase());
    const seen = new Set();
    const list = [];
    const add = (name, who = '') => { const k = String(name || '').toLowerCase(); if (!name || seen.has(k)) return; seen.add(k); list.push({ name, who }); };
    for (const n of roster.main || []) add(n, 'главный по карточке');
    const rank = { key: 0, major: 1, minor: 2 };
    for (const e of (roster.npc || []).slice().sort((a, b) => (rank[a.role] ?? 1) - (rank[b.role] ?? 1)).slice(0, 18)) if (!e.dead) add(e.name, e.who || '');
    for (const k of state.order || []) { const c = state.characters[k]; if (c && !c.persona) add(k, c.who || ''); }
    return `
<section class="iw-block iw-mains-pick">
  <span class="iw-tape" aria-hidden="true"></span>
  <div class="iw-mains-head">${icon('users')}<b>Кто здесь главные герои?</b></div>
  <div class="iw-muted">Это мультибот. Отметь героев, которых ведёт карточка: они будут на главной странице, остальные уйдут в НПС. Любого можно сделать главным героем и наоборот.</div>
  <div class="iw-mains-list">${list.map(x => `<button type="button" class="iw-qopt${isOn(x.name) ? ' on' : ''}" data-iw-mainpick="${esc(x.name)}" aria-pressed="${isOn(x.name)}" title="${esc(x.who)}">${isOn(x.name) ? icon('star') : ''}<span>${esc(x.name)}</span></button>`).join('')}</div>
  <div class="iw-mains-foot"><span class="iw-muted">Главных: ${picked.length}</span><button type="button" class="iw-btn iw-btn-main" data-iw-mainsave>${icon('check')}<span>Готово</span></button></div>
</section>`;
}

function quickOpt(key, value, label, on) {
    const l = String(label);
    return `<button type="button" class="iw-qopt${on ? ' on' : ''}" data-iw-quick="${esc(key)}:${esc(value)}" aria-pressed="${on}">${esc(l ? l[0].toUpperCase() + l.slice(1) : l)}</button>`;
}

// Пустой дневник: что нажать и быстрые настройки запаса прямо здесь, до первого разбора.
function renderWaiting(name, s, theme, roster) {
    const entry = roster && roster.find ? roster.find(name) : null;
    const g = genderOf(entry && entry.g, name, entry && entry.who);
    const him = gw(g, 'у него', 'у неё', 'у персонажа');
    const auto = s.budgetMode !== 'fixed';
    const caps = BUDGET_CAP_OPTIONS;
    const fixed = RESPONSE_LENGTH_OPTIONS;
    const budgetRow = auto ? tokenPick('budgetCap', s.budgetCap, caps) : tokenPick('responseLength', s.responseLength, fixed);
    return `
<div class="iw-waiting">
  <div class="iw-waiting-text">
    <p>Дневник ещё не заполнен. Отправь сообщение, и я запишу, что ${him} на душе. Или нажми кнопку разбора справа сверху:</p>
    <ul class="iw-waiting-list">
      <li><b>«Чат»</b> — прочитаю историю и восстановлю настроение, желания, страхи и отношение к тебе;</li>
      <li><b>«Лорбук»</b> — разберу карточку и лорбуки: основу характера, мечту, тип личности и НПС;</li>
      <li><b>«Всё сразу»</b> — сведу и то, и другое в одну картину.</li>
    </ul>
  </div>
  <section class="iw-quick">
    <div class="iw-quick-head"><span class="iw-label">Перед первым разбором</span><span class="iw-muted">Можно настроить прямо здесь</span></div>
    <div class="iw-quick-step iw-quick-multi">
      <span class="iw-quick-num">${icon('users')}</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Какая это карточка</div>
        <div class="iw-qrow"><button type="button" class="iw-qopt${roster && roster.multi ? '' : ' on'}" data-iw-multi="0" aria-pressed="${!(roster && roster.multi)}">Обычный бот</button><button type="button" class="iw-qopt${roster && roster.multi ? ' on' : ''}" data-iw-multi="1" aria-pressed="${!!(roster && roster.multi)}">Мультибот</button></div>
        <div class="iw-quick-hint"><span>${roster && roster.multi ? 'Мультибот: в карточке несколько главных героев (команда, экипаж, семья). После «Лорбука» выберешь, кто из них главный, а кто НПС, — и сможешь переносить их туда и обратно.' : 'Обычный бот: главный — персонаж карточки, остальные люди мира — НПС. Если в карточке целая команда героев, выбери «Мультибот».'}</span></div>
      </div>
    </div>
    <div class="iw-quick-step iw-quick-spoilers">
      <span class="iw-quick-num">${icon(s.spoilers ? 'eye_off' : 'eye')}</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Скрывать спойлеры стикерами</div>
        <div class="iw-qrow">${quickOpt('spoilers', 'on', 'скрывать спойлеры', !!s.spoilers)}${quickOpt('spoilers', 'off', 'показывать всё', !s.spoilers)}</div>
        <div class="iw-quick-hint"><span>${s.spoilers ? 'Спойлерные места из карточки и лорбука (приписка в «Брак и дети», мечта жизни, заметки типа личности и описания НПС) будут закрыты стикером «Спойлер» — отдираешь сам, если интересно. Неупомянутые НПС не вылезают заранее. Позже меняется в настройках.' : 'Все сведения из карточки и лорбука показываются сразу. Если не хочешь случайно словить спойлер по персонажу или НПС — включи стикеры. Позже меняется в настройках.'}</span></div>
      </div>
    </div>
    <div class="iw-quick-step">
      <span class="iw-quick-num">1</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Сколько токенов давать модели на ответ</div>
        <div class="iw-qrow">${quickOpt('budgetMode', 'auto', 'сам, по размеру сцены', auto)}${quickOpt('budgetMode', 'fixed', 'как я задам', !auto)}</div>
        <div class="iw-qrow iw-qrow-sub"><span class="iw-qlabel">${auto ? 'Потолок:' : 'На каждый ответ:'}</span>${budgetRow}</div>
        <div class="iw-quick-hint iw-hint-arrow">${sketchArrow(theme, 'iw-arrow-long')}<span>${auto ? 'Дневник сам считает, сколько нужно, и никогда не выходит за потолок. Платишь только за то, что модель написала.' : 'Каждый запрос получит ровно столько.'} Думающим моделям (Gemini 3, Claude 3.7 и новее) лучше от 16 000: часть запаса уходит на размышления. В меню — готовые значения или своё число.</span></div>
      </div>
    </div>
    <div class="iw-quick-step">
      <span class="iw-quick-num">2</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Сколько последних сообщений читать</div>
        <div class="iw-qrow">${CONTEXT_OPTIONS.map(v => quickOpt('contextMessages', v, String(v), Number(s.contextMessages) === v)).join('')}</div>
        <div class="iw-quick-hint"><span>Больше — точнее, но дороже. Обычно хватает 6.</span></div>
      </div>
    </div>
    <div class="iw-quick-step">
      <span class="iw-quick-num">3</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Если чат уже идёт: сколько сообщений прочитать в первый раз</div>
        <div class="iw-qrow">${CATCHUP_OPTIONS.map(v => quickOpt('catchUpMessages', v, String(v), Number(s.catchUpMessages) === v)).join('')}</div>
        <div class="iw-quick-hint"><span>Разовый запрос при первом заполнении: ≈ ${catchUpTokens(s.catchUpMessages).toLocaleString('ru-RU')} токенов. Дальше дневник читает только последние сообщения.</span></div>
      </div>
    </div>
    <div class="iw-quick-step">
      <span class="iw-quick-num">4</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Сколько НПС вести в дневнике</div>
        <div class="iw-qrow">${[4, 8, 12, 20].map(v => quickOpt('npcLimit', v, String(v), Number(s.npcLimit ?? 12) === v)).join('')}${quickOpt('npcLimit', 99, 'все', Number(s.npcLimit) >= 99)}</div>
        <div class="iw-quick-hint"><span>${Number(s.npcLimit) >= 99 ? 'Разберу всех НПС из лорбука и чата.' : `Разберу до ${Number(s.npcLimit ?? 12)} НПС из лорбука и чата — самых важных: ключевых для сюжета и близких твоему герою, второстепенных — в последнюю очередь.`} Чем больше НПС, тем дольше думает модель и тем длиннее ответ. Если позже в чате появится кто-то из лорбука, он подтянется сам при разборе сообщения.</span></div>
      </div>
    </div>
    <div class="iw-quick-step">
      <span class="iw-quick-num">5</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Что разбирать</div>
        <div class="iw-qrow iw-qmods">${MODULES.map(m => `<button type="button" class="iw-qopt${s.modules[m] !== false ? ' on' : ''}" data-iw-mod="${m}" aria-pressed="${s.modules[m] !== false}">${esc(MODULE_NAMES[m])}</button>`).join('')}${EXTRA_MODULES.map(([k, label]) => `<button type="button" class="iw-qopt${s[k] !== false ? ' on' : ''}" data-iw-mod-set="${k}" aria-pressed="${s[k] !== false}">${esc(label)}</button>`).join('')}</div>
        <div class="iw-quick-hint"><span>Выключенные блоки не разбираются и не тратят токены. Так и останутся выключенными, пока не включишь их в настройках.</span></div>
      </div>
    </div>
    <div class="iw-quick-step">
      <span class="iw-quick-num">6</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Какая модель пишет дневник</div>
        <div class="iw-qrow">${quickOpt('source', 'main', 'та же, что в чате', s.source !== 'custom')}${quickOpt('source', 'custom', 'отдельная — настроить', s.source === 'custom')}</div>
        <div class="iw-qrow iw-qrow-sub"><span class="iw-qlabel">Размышления:</span>${quickOpt('thinking', 'low', 'авто', s.thinking === 'low' || !s.thinking)}${quickOpt('thinking', 'medium', 'глубже', s.thinking === 'medium' || s.thinking === 'high')}${quickOpt('thinking', 'off', 'выкл', s.thinking === 'off')}${quickOpt('thinking', 'chat', 'как в чате', s.thinking === 'chat')}</div>
        <div class="iw-quick-hint"><span>«Авто» подходит для любой модели: дневник сам подстраивает запрос, чтобы модель не зависала в долгих раздумьях и не обрывала запись.</span></div>
      </div>
    </div>
    <div class="iw-quick-step">
      <span class="iw-quick-num">7</span>
      <div class="iw-quick-body">
        <div class="iw-quick-title">Инфоблок в чате</div>
        <div class="iw-qrow">${quickOpt('infobar', 'on', 'добавлять', s.infobar !== false)}${quickOpt('infobar', 'off', 'не нужен', s.infobar === false)}</div>
        ${s.infobar !== false ? `<div class="iw-qrow iw-qrow-sub"><span class="iw-qlabel">Где:</span>${quickOpt('infobarWhere', 'all', 'в каждом ответе', s.infobarWhere !== 'last')}${quickOpt('infobarWhere', 'last', 'только в последнем', s.infobarWhere === 'last')}</div>` : ''}
        <div class="iw-quick-hint"><span>В начале ответа бота — тонкая плашка в стиле темы: время и дата сцены, погода, праздник, настроение героев. Только для тебя: в текст и в запрос к модели не попадает. Потом можно поменять в настройках, раздел «Инфоблок».</span></div>
      </div>
    </div>
    <div class="iw-quick-foot">
      <button type="button" class="iw-btn" data-iw-quick-open="connect">${icon('gear')}<span>Все настройки подключения</span></button>
      <span class="iw-quick-go">${sketchArrow(theme, 'iw-arrow-up')}<span>Готово? Жми «Всё сразу» справа сверху</span></span>
    </div>
  </section>
</div>`;
}

// Ошибка дневника: что случилось и что сделать — листиком в стиле темы.
export function renderErrorToast(info, theme) {
    setIconTheme(theme);
    return `
<div class="iw-toast-card iw-ev-fear_real iw-toast-error iw-err-${esc(info.kind)}" role="alert">
  <span class="iw-tape" aria-hidden="true"></span>
  <span class="iw-toast-icon">${icon('alert')}</span>
  <div class="iw-toast-body">
    <div class="iw-toast-kicker">${esc(errorKicker(theme))}${info.what ? ` · ${esc(info.what)}` : ''}</div>
    <div class="iw-toast-who">${esc(info.title)}</div>
    <div class="iw-toast-text">${esc(info.text)}</div>
    ${info.hint ? `<div class="iw-toast-hint">${icon('pointer')}<span>${esc(info.hint)}</span></div>` : ''}
    ${info.settings ? '<div class="iw-toast-link">нажми, чтобы открыть настройки</div>' : ''}
  </div>
  <button type="button" class="iw-toast-close" aria-label="Закрыть">${icon('x')}</button>
</div>`;
}

// Папка расширения — для картинок (значок ВК на плавающей кнопке)
const FAB_IMG_BASE = (() => { try { return new URL('../', import.meta.url).href; } catch { return '/scripts/extensions/third-party/inner-world/'; } })();
// Кнопка-дневничок.
export function renderFab() {
    return `
<span class="iw-fab-book" aria-hidden="true">
  <span class="iw-fab-spine"></span>
  <span class="iw-fab-cover">${icon('heart', 'iw-fab-heart')}</span>
  <img class="iw-fab-app" src="${FAB_IMG_BASE}img/vk-fab.png" alt="" draggable="false">
  ${simsPlumbobSvg('iw-fab-sims', true)}
  <svg class="iw-fab-flower" viewBox="0 0 64 64"><g fill="#6cc24a" stroke="#2f7a1f" stroke-width="2.2"><ellipse cx="32" cy="15" rx="9" ry="13" transform="rotate(0 32 32)"/><ellipse cx="32" cy="15" rx="9" ry="13" transform="rotate(72 32 32)"/><ellipse cx="32" cy="15" rx="9" ry="13" transform="rotate(144 32 32)"/><ellipse cx="32" cy="15" rx="9" ry="13" transform="rotate(216 32 32)"/><ellipse cx="32" cy="15" rx="9" ry="13" transform="rotate(288 32 32)"/></g><circle cx="32" cy="32" r="8" fill="#ffe36b" stroke="#2f7a1f" stroke-width="2.2"/></svg>
  <span class="iw-fab-ribbon"></span>
</span>
<span class="iw-fab-dot" hidden></span>
<span class="iw-fab-work" hidden aria-hidden="true"><svg class="iw-fab-spin" viewBox="0 0 20 20" fill="none"><circle class="iw-fab-track" cx="10" cy="10" r="7.2" stroke="currentColor" stroke-width="1.8"/><circle class="iw-fab-arc" cx="10" cy="10" r="7.2" pathLength="100" stroke="currentColor" stroke-width="2.15" stroke-linecap="round"/></svg>${icqThinkSvg('iw-fab-icq-think')}</span>`;
}
