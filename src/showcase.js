// Витрина: памятные вещи из лавки и достижения, которые появляются сами по ходу истории.
const TIER_NAMES = { bronze: 'бронза', silver: 'серебро', gold: 'золото' };
export const TIER_TITLES_RU = { bronze: 'Бронза', silver: 'Серебро', gold: 'Золото' };
export const TIER_ACH_PTS = { bronze: 25, silver: 50, gold: 100 };
export const TIER_SIMS_PTS = TIER_ACH_PTS;
export const KEEPSAKE_HOW = { given: 'передано', gifted: 'подарено', found: 'находка', left: 'оставлено', kept: 'на память' };

// Все памятные вещи со всех страниц дневника
export function collectionOf(state) {
    const out = [];
    for (const [key, c] of Object.entries((state && state.characters) || {})) {
        (c && c.collection || []).forEach((x, i) => out.push(Object.assign({ owner: c.name, key, i }, x)));
    }
    return out.sort((a, b) => (a.got || 0) - (b.got || 0));
}

export const TIER_NAMES_RU = TIER_NAMES;

// Значки для достижений — со смыслом (оригинальные иконки достижений The Sims 4): модель выбирает самый точный
export const ACH_ICON_MEANING = {
    // 33 базовых ключа
    trophy: 'победа, триумф', star: 'успех, первый раз', crown: 'власть, лидерство, высшая цель', heart: 'любовь, нежность',
    lips: 'поцелуй, флирт', flower: 'ухаживание, цветы', gift: 'подарок, сюрприз', ribbon: 'награда, каприз, приятная мелочь', cake: 'праздник, выпечка, торт',
    cup: 'чай, кофе, бессонная ночь', potion: 'алкоголь, зелье, коктейль', shield: 'защита, спасение, забота', flame: 'страсть, жар, обжёгся',
    key: 'тайна, разгадка, улика', lock: 'секрет, двойная жизнь, заперто', ghost: 'мистика, страх, призраки', eye: 'подглядывание, слежка, шпионаж',
    letter: 'письмо, записка, послание', scroll: 'документ, договор, род', book: 'знание, учёба, книга', feather: 'стихи, письмо, литература', note: 'музыка, песня, пианино',
    dice: 'азарт, удача, страйк', coin: 'деньги, сделка, богатство', gem: 'сокровище, коллекция, ценность', sun: 'утро, начало, надежда', moon: 'ночь, сон, бессонница',
    clock: 'опоздание, долгое время', chat: 'разговор, обаяние, болтовня', users: 'компания, семья, много людей', sparkle: 'магия, озарение, чудо', alert: 'опасность, тревога, месть',
    trash: 'провал, бардак, всё сломалось',
    // 69 ситуативных ключей из The Sims 4
    rocket_love: 'бурная страсть, безумный порыв влюблённых', woohoo: 'близость, горячая ночь', ring: 'кольцо, помолвка, свадьба',
    til_death: 'скандал или трагедия на свадьбе, роковой обет', widow: 'разбитые сердца, роковая бывшая или бывший', ghost_love: 'запретная или мистическая связь',
    double_life: 'тайный роман, двойная жизнь',
    bff: 'лучшие друзья, братство', party: 'вечеринка, шумное застолье', event_silver: 'светский выход, приём', main_event: 'триумф на приёме, звезда вечера',
    hermit: 'вытащить затворника в люди', loner: 'уединение, день без людей', service: 'услуга, прислуга, помощь по вызову',
    guest: 'особый или незваный гость', knock: 'внезапный визит на порог',
    masks: 'эмоциональные качели, драма, театральные маски', mischief: 'пакость, провокация, розыгрыш', rebel: 'бунт, дерзкая выходка',
    awkward: 'позор или конфуз на свидании', oops: 'нелепый бытовой конфуз', broken: 'всё сломалось, бытовой хаос',
    spicy: 'обжёгся, острое, отрава', comedy: 'удачная шутка, стендап, микрофон', fine: '«всё нормально» с каменным лицом',
    shower_idea: 'внезапное озарение',
    reaper: 'на волосок от смерти, коса Жнеца', ghost_family: 'призраки прошлого, семейные скелеты', criminal: 'криминал, кража, афера',
    spy: 'тайная слежка, разведка', detective: 'расследование, найденная улика', vengeance: 'месть, расправа',
    abduction: 'похищение, внезапное исчезновение', disguise: 'чужая личина, самозванец', surgery: 'больница, ранение, операция',
    doctor: 'лечение, спасение жизни', ice_swim: 'ледяной риск, стужа',
    coffee: 'ночь без сна на кофе', cocktail: 'бар, коктейли, пьяный разговор', chef: 'готовка, домашний ужин', gourmet: 'ресторан, изысканное блюдо',
    birthday: 'день рождения, новая глава возраста', simoleon: 'большой куш, богатство', broke: 'на мели, без гроша',
    tv: 'вечер у экрана, сериалы', wrench: 'починка своими руками', travel: 'дорога, поездка, побег',
    legacy: 'род, династия, семейное древо', triplets: 'дети, пополнение в семье', circle_life: 'поворот судьбы, смена эпохи',
    business: 'портфель, сделка, бизнес', stage: 'сцена, выступление перед публикой', painting: 'живопись, портрет, рисунок',
    violin: 'скрипка, классическая музыка', piano: 'пианино, рояль, мелодия', guitar: 'гитара, песня под струны',
    code: 'код, взлом, компьютер', gaming: 'видеоигры, азартная партия', chess: 'логика, шахматная партия, стратегия',
    rocket: 'прорыв, полёт, космос', science: 'наука, эксперимент', camera: 'фотоснимок, кадр, компромат',
    fame: 'слава, соцсети, популярность', fitness: 'спорт, тренировка, драка', garden: 'сад, растения, природа',
    fish: 'рыбалка, тишина у воды', collection: 'редкая коллекция, трофеи', bowling: 'точное попадание, страйк',
    multi_talent: 'мастер на все руки, талант во всём',
};
// лица-эмоции — для смешных, милых и неловких достижений
export const ACH_FACES = ['joy', 'playful', 'shy', 'dazed', 'confused', 'surprise', 'tired', 'angry', 'sad', 'fear', 'love', 'flirty', 'guilt', 'pride', 'suspicious', 'disgust', 'bored', 'hurt'];
export const ACH_ICONS = [...Object.keys(ACH_ICON_MEANING), ...ACH_FACES];
export const ACH_KINDS = { story: 'сюжет', feat: 'подвиг', funny: 'забавное', cute: 'милое', romance: 'романтика', dark: 'мрачное', secret: 'тайное' };
const KIND_ICON = { story: 'star', feat: 'trophy', funny: 'masks', cute: 'heart', romance: 'lips', dark: 'reaper', secret: 'detective' };
// если модель назвала значок не из списка — подбираем по словам
const WORD_ICON = [
    [/свадьб|помолв|обруч|кольц|жених|невест/, 'ring'], [/поцел/, 'lips'], [/вдов|бывш/, 'widow'],
    [/любов|влюб|сердц/, 'heart'], [/близост|страст|ночь вместе|вуху/, 'woohoo'],
    [/кофе|бессон|не спал|всю ночь/, 'coffee'], [/чай|чаепит/, 'cup'],
    [/коктейл|бар|вино|выпил|алкогол|пьян/, 'cocktail'], [/зель|отрав|яд/, 'spicy'],
    [/ужин|готов|борщ|плит/, 'chef'], [/ресторан|блюд/, 'gourmet'], [/торт|выпеч/, 'cake'],
    [/день рожд|юбиле/, 'birthday'], [/праздн|вечеринк|тост|застол/, 'party'],
    [/смерт|погиб|умер|жнец/, 'reaper'], [/призрак/, 'ghost'], [/больниц|операц|ран(а|ени)/, 'surgery'], [/врач|вылеч/, 'doctor'], [/спас|защит/, 'shield'],
    [/шпион|слеж/, 'spy'], [/улик|расслед|детектив/, 'detective'], [/краж|вор|афер|криминал|банд/, 'criminal'],
    [/мест(ь|и)|расправ/, 'vengeance'], [/похит|пропал/, 'abduction'], [/маск|качел|истерик|драм/, 'masks'],
    [/пакост|розыгр|пранк/, 'mischief'], [/бунт|дерзк/, 'rebel'], [/неловк|позор|конфуз/, 'awkward'],
    [/шутк|рассмеш|анекдот/, 'comedy'], [/озарен|эврик|идея/, 'shower_idea'],
    [/письм|записк/, 'letter'], [/подар/, 'gift'], [/цвет/, 'flower'],
    [/деньг|монет|взятк|богат|миллион/, 'simoleon'], [/бедн|без гроша|на мели/, 'broke'],
    [/сделк|бизнес|контракт|портфел/, 'business'], [/дорог|поезд|побег|путешеств/, 'travel'],
    [/рояль|пианин|клавиш/, 'piano'], [/скрипк/, 'violin'], [/гитар/, 'guitar'], [/песн|музык/, 'note'],
    [/картин|рисун|портрет/, 'painting'], [/фото|снимок|компромат/, 'camera'], [/шахмат|логик/, 'chess'],
    [/взлом|хак|код|компьют/, 'code'], [/спорт|трен|бокс/, 'fitness'], [/рыб/, 'fish'], [/сад|растен/, 'garden'],
    [/смущ|красне/, 'shy'], [/тайн|секрет|разгад/, 'key'], [/провал|облом|сломал/, 'broken'],
    [/ночь/, 'moon'], [/опозд/, 'clock'], [/сем(ей|ь)|реб[её]н|тройн|малыш/, 'triplets'], [/слава|лайк|блог|подпис/, 'fame'],
    [/друз|друг|братств/, 'bff'], [/сцена|публик/, 'stage'], [/холод|мороз|ледян/, 'ice_swim'],
];
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// Достижение из ответа модели: { title, desc, icon, tier, kind } или null
export function cleanAchievement(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const title = clean(raw.title || raw.name, 48);
    if (!title) return null;
    const desc = clean(raw.desc || raw.about || raw.why, 180);
    const kind = Object.keys(ACH_KINDS).includes(raw.kind) ? raw.kind : 'story';
    let ic = String(raw.icon || '').trim();
    if (!ACH_ICONS.includes(ic)) {
        const text = `${title} ${desc}`.toLowerCase();
        ic = (WORD_ICON.find(([re]) => re.test(text)) || [])[1] || KIND_ICON[kind] || 'trophy';
    }
    return { title, desc, icon: ic, tier: ['bronze', 'silver', 'gold'].includes(raw.tier) ? raw.tier : 'bronze', kind };
}

// Добавить на полку: одно достижение на сообщение (при свайпе заменяется), одинаковые названия не повторяются
// persona — за какую персону игрока получено: у каждой персоны свои достижения
export function addAchievement(list, a, { mes, scene = '', who = '', persona = '' } = {}) {
    const norm = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const same = x => !persona || !x.persona || norm(x.persona) === norm(persona);
    const out = (list || []).filter(x => !(mes !== undefined && x.mes === mes));
    if (out.some(x => norm(x.title) === norm(a.title) && same(x))) return { list: out, added: null };
    const item = Object.assign({ id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, at: Date.now(), scene, who }, a, mes !== undefined ? { mes } : {}, persona ? { persona } : {});
    out.push(item);
    return { list: out.slice(-60), added: item };
}

// Убираем из описаний памятных вещей мета-подписи («на сюжет не влияет», «памятная вещица в коллекцию…»)
export function cleanKeepsakeDesc(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    const hadDot = /[.!?…]\s*$/.test(s);
    // 1) Убираем мета-хвосты и вставки «на сюжет/поведение/игру/историю/ответы (бота) не влияет», «просто на память»
    s = s.replace(/[,;—–:\s]*(?:(?:это\s+)?на\s+(?:сюжет|игру|историю|поведение|ход\s+истории|ответы(?:\s+бота)?|ролеплей)\s+не\s+влияет|не\s+влияет\s+на\s+(?:сюжет|игру|историю|поведение|ход\s+истории|ответы(?:\s+бота)?|ролеплей)|просто\s+на\s+память)(?=[,;—–.!?]|$)/gi, '');
    // 2) Убираем чисто шаблонное пустое предложение «(Милая/Простая/Небольшая) памятная вещица (в коллекцию X / для X / на память)» в начале или целиком
    s = s.replace(/^(?:просто\s+)?(?:милая\s+|простая\s+|небольшая\s+|красивая\s+|личная\s+)?(?:памятная\s+вещ(?:ица|ь)|вещ(?:ица|ь)\s+(?:на\s+память|в\s+коллекцию))(?:\s+(?:в\s+коллекцию|для|у)\s+[^.!?;,]+)?\s*(?:[.!?;—–]+\s*|$)/i, '');
    s = s.replace(/^[,;—–:\s]+|[,;—–:\s]+$/g, '').trim();
    if (!s) return '';
    s = s[0].toUpperCase() + s.slice(1);
    if (hadDot && !/[.!?…»")]\s*$/.test(s)) s += '.';
    return s;
}

const KEEPSAKE_STOP = new Set(['и', 'в', 'во', 'на', 'с', 'со', 'из', 'от', 'к', 'ко', 'у', 'о', 'об', 'обо', 'по', 'за', 'для', 'под', 'над', 'при', 'про', 'без', 'до', 'через', 'его', 'ее', 'их', 'мой', 'моя', 'мое', 'мои', 'твой', 'твоя', 'твое', 'твои', 'свой', 'своя', 'свое', 'свои', 'этот', 'эта', 'это', 'эти', 'тот', 'та', 'то', 'те']);
const KEEPSAKE_FLUFF = new Set(['стар', 'потерт', 'поношен', 'потрепан', 'помят', 'сложен', 'скомкан', 'выцветш', 'пожелтевш', 'нов', 'маленьк', 'небольш', 'крошечн', 'больш', 'тяжел', 'легк', 'тонк', 'толст', 'тепл', 'холодн', 'мягк', 'жестян', 'деревянн', 'деревян', 'металлическ', 'стеклянн', 'стеклян', 'бумажн', 'кожан', 'бархатн', 'шелков', 'шерстян', 'кружевн', 'вязан', 'театральн', 'оперн', 'опер', 'балетн', 'балет', 'спектакл', 'любим', 'памятн', 'заветн', 'личн', 'забыт', 'найденн', 'найден', 'подаренн', 'подарен', 'сух', 'засушенн', 'засушен', 'треснут', 'надтреснут', 'ржав', 'пыльн', 'мокр']);
const KEEPSAKE_GENERIC = new Set(['письм', 'записк', 'ключ', 'книг', 'том', 'томик', 'тетрад', 'блокнот', 'дневник', 'билет', 'фото', 'фотографи', 'снимк', 'карточк', 'открытк', 'цветк', 'цвет', 'букет', 'кольц', 'монет', 'карт', 'лист', 'листк', 'страниц', 'пер', 'лент', 'свеч', 'чашк', 'бокал', 'флакон', 'зель', 'плащ', 'куртк', 'перчатк']);

function normKeepsakeExact(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');
}
function stemKeepsakeWord(raw) {
    let w = String(raw || '').toLowerCase().replace(/ё/g, 'е');
    if (/^мами?н\p{L}*|^мам[ыеуой]?$|^матер\p{L}*/u.test(w)) return 'мам';
    if (/^папи?н\p{L}*|^пап[ыеуой]?$/u.test(w)) return 'пап';
    if (/^отцов\p{L}*|^отц[ауеом]?$/u.test(w)) return 'отц';
    if (/^бабушки?н\p{L}*|^бабушк\p{L}*/u.test(w)) return 'бабушк';
    if (/^дедушки?н\p{L}*|^дедушк\p{L}*/u.test(w)) return 'дедушк';
    if (/^(\p{L}{2,}[бвгджзклмнпрстфхцчшщ])ок$/u.test(w)) return w.replace(/ок$/u, 'к');
    const adj = w.replace(/(?:ого|его|ому|ему|ыми|ими|ая|яя|ое|ее|ые|ие|ой|ей|ый|ий|ую|юю)$/u, '');
    if (adj !== w && adj.length >= 3) return adj;
    const noun = w.replace(/(?:ами|ями|ах|ях|ов|ев|ей|ам|ям|ом|ем|ою|ею|ии|ия|ие|ы|и|а|я|о|е|у|ю|ь)$/u, '');
    if (noun !== w && noun.length >= 3) return noun;
    return w;
}
function keepsakeTokensEq(t1, t2) {
    if (t1 === t2) return true;
    return Math.min(t1.length, t2.length) >= 6 && Math.abs(t1.length - t2.length) <= 1 && (t1.startsWith(t2) || t2.startsWith(t1));
}
function keepsakeTokenSets(raw) {
    const words = (String(raw || '').toLowerCase().replace(/ё/g, 'е').match(/[\p{L}\p{N}]+/gu) || [])
        .filter(w => !KEEPSAKE_STOP.has(w))
        .map(stemKeepsakeWord)
        .filter(Boolean);
    const uniq = list => {
        const out = [];
        for (const t of list) if (!out.some(x => keepsakeTokensEq(x, t))) out.push(t);
        return out;
    };
    const all = uniq(words);
    const filtered = uniq(words.filter(t => !KEEPSAKE_FLUFF.has(t)));
    return { all, core: filtered.length ? filtered : all };
}
function setSubset(small, big) {
    return small.every(t => big.some(b => keepsakeTokensEq(t, b)));
}

export function sameKeepsake(a, b) {
    const na = normKeepsakeExact(a);
    const nb = normKeepsakeExact(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    const sa = keepsakeTokenSets(a);
    const sb = keepsakeTokenSets(b);
    if (!sa.all.length || !sb.all.length) return false;
    if (sa.core.length && sb.core.length && sa.core.length === sb.core.length && setSubset(sa.core, sb.core) && setSubset(sb.core, sa.core)) return true;
    const [allSmall, allBig] = sa.all.length <= sb.all.length ? [sa.all, sb.all] : [sb.all, sa.all];
    if (allSmall.length >= 2 && setSubset(allSmall, allBig)) return true;
    const [coreSmall, coreBig] = sa.core.length <= sb.core.length ? [sa.core, sb.core] : [sb.core, sa.core];
    if (coreSmall.length >= 2 && setSubset(coreSmall, coreBig)) return true;
    if (coreSmall.length === 1 && coreSmall[0].length >= 4 && !KEEPSAKE_GENERIC.has(coreSmall[0]) && setSubset(coreSmall, coreBig)) return true;
    return false;
}

export function obtainedKeepsakeTitles(state, { includePendingGifts = true } = {}) {
    if (!state || typeof state !== 'object') return [];
    const out = [];
    const push = raw => {
        const t = clean(typeof raw === 'string' ? raw : (raw && raw.title), 80);
        if (!t || out.some(x => sameKeepsake(x, t))) return;
        out.push(t);
    };
    if (Array.isArray(state.obtainedItems)) for (const x of state.obtainedItems) push(x);
    for (const ch of Object.values(state.characters || {})) {
        if (!ch || typeof ch !== 'object') continue;
        if (Array.isArray(ch.collection)) for (const x of ch.collection) push(x);
        if (includePendingGifts && Array.isArray(ch.buffs)) {
            for (const b of ch.buffs) if (b && b.kind === 'gift') push(b);
        }
    }
    return out;
}

export function hasObtainedKeepsake(state, title, opts = {}) {
    if (!title || !state) return false;
    return obtainedKeepsakeTitles(state, opts).some(t => sameKeepsake(t, title));
}

export function purgeObtainedFromShops(state, title = null) {
    if (!state || !state.characters || typeof state.characters !== 'object') return;
    const refs = title ? [title] : obtainedKeepsakeTitles(state);
    if (!refs.length) return;
    for (const ch of Object.values(state.characters)) {
        if (!ch || !Array.isArray(ch.shop) || !ch.shop.length) continue;
        ch.shop = ch.shop.filter(r => {
            if (!r || (r.kind !== 'collect' && r.kind !== 'gift')) return true;
            return !refs.some(t => sameKeepsake(t, r.title));
        });
    }
}

export function recordObtainedKeepsake(state, title, { mes = null, story = false } = {}) {
    const t = clean(title, 80);
    if (!state || typeof state !== 'object' || !t) return;
    if (!Array.isArray(state.obtainedItems)) state.obtainedItems = [];
    const exists = state.obtainedItems.some(x => sameKeepsake(typeof x === 'string' ? x : (x && x.title), t));
    if (!exists) {
        const rec = { title: t };
        if (mes !== null && mes !== undefined) rec.mes = mes;
        if (story) rec.story = true;
        state.obtainedItems.push(rec);
        if (state.obtainedItems.length > 200) state.obtainedItems = state.obtainedItems.slice(-200);
    }
    purgeObtainedFromShops(state, t);
}

// Сюжетные памятные вещи из ответа модели (0–2 шт.): переданные, подаренные, найденные, оставленные или сохранённые на память
export function cleanKeepsakes(raw, existingTitles = []) {
    const arr = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? [raw] : []);
    const blocked = Array.isArray(existingTitles) ? existingTitles.filter(Boolean) : [];
    const out = [];
    for (const x of arr) {
        if (!x || typeof x !== 'object' || Array.isArray(x)) continue;
        const title = clean(x.title || x.name, 56);
        const owner = clean(x.owner || x.who || x.to, 60);
        const desc = cleanKeepsakeDesc(clean(x.desc || x.meaning || x.about, 260));
        if (!title || !owner || !desc) continue;
        if (blocked.some(t => sameKeepsake(t, title)) || out.some(it => sameKeepsake(it.title, title))) continue;
        const from = clean(x.from, 60);
        const how = Object.hasOwn(KEEPSAKE_HOW, x.how) ? x.how : (from ? 'given' : 'found');
        const origin = clean(x.origin, 96);
        let ic = String(x.icon || '').trim();
        if (!Object.hasOwn(ACH_ICON_MEANING, ic)) {
            const text = `${title} ${desc}`.toLowerCase();
            ic = (WORD_ICON.find(([re]) => re.test(text)) || [])[1] || 'gem';
        }
        out.push({ title, owner, from, how, origin, desc, icon: ic });
        if (out.length >= 2) break;
    }
    return out;
}
