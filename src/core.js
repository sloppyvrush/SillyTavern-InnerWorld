// Чистая логика «Внутреннего мира»: состояние, разбор ответа модели, сравнение, тексты.
// Здесь нет обращений к таверне, поэтому файл можно проверять тестами в node.

import { ACH_ICON_MEANING, cleanKeepsakeDesc, sameKeepsake, obtainedKeepsakeTitles, hasObtainedKeepsake, recordObtainedKeepsake, purgeObtainedFromShops } from './showcase.js';
export { cleanKeepsakeDesc, sameKeepsake, obtainedKeepsakeTitles, hasObtainedKeepsake, recordObtainedKeepsake, purgeObtainedFromShops };
import { MEME_TPL_SIZE } from './meme-templates.js';

export const MODULES = ['mood', 'wants', 'fears', 'dream', 'traits', 'ptype', 'impression', 'attraction', 'life', 'chronicle'];
// Блоки, которые спрашивают у модели (хроника собирается сама и токенов не тратит).
export const MODEL_MODULES = ['mood', 'wants', 'fears', 'dream', 'traits', 'ptype', 'impression', 'attraction', 'life'];

export const MODULE_NAMES = {
    mood: 'Настроение',
    wants: 'Желания',
    fears: 'Страхи',
    dream: 'Мечта жизни',
    traits: 'Черты',
    ptype: 'Тип личности',
    impression: 'Отношение к тебе',
    attraction: 'Что привлекает',
    life: 'Брак и дети',
    chronicle: 'Хроника',
};
// Блоки, которые включаются своими настройками, а в списке «Что вести» стоят рядом с остальными
export const EXTRA_MODULES = [['dreams', 'Сны'], ['rumors', 'Слухи'], ['memes', 'Мемы'], ['weather', 'Погода']];

// Какие всплывашки показывать: группа → типы событий. Выключенная группа молчит, но событие всё равно записано.
export const TOAST_KINDS = {
    achievement: { label: 'Достижения', types: ['achievement'] },
    wants: { label: 'Желания', types: ['want_done'] },
    dream: { label: 'Мечта жизни', types: ['dream_done', 'dream_change', 'dream_step', 'dream_grow'] },
    fears: { label: 'Страхи', types: ['fear_real', 'fear_gone'] },
    traits: { label: 'Черты', types: ['trait_new', 'trait_gone', 'trait_up', 'trait_down'] },
    relation: { label: 'Отношение', types: ['impression', 'attitude'] },
    rumor: { label: 'Слухи', types: ['rumor'] },
    night: { label: 'Сны', types: ['night'] },
    reward: { label: 'Покупки и подарки', types: ['reward'] },
    note: { label: 'Подсказки дневника', types: ['note'] },
};
export function toastKindOf(type) {
    for (const [k, v] of Object.entries(TOAST_KINDS)) if (v.types.includes(type)) return k;
    return '';
}
// показывать ли всплывашку этого типа (общий выключатель проверяется отдельно)
export function toastAllowed(s, type) {
    const k = toastKindOf(type);
    return !k || !s || !s.toastKinds || s.toastKinds[k] !== false;
}

export const DEFAULT_SETTINGS = {
    enabled: true,
    npcLimit: 12,            // сколько НПС вести в дневнике (99 — все)
    dreams: true,
    rumors: true,
    memes: true,             // мемы по ситуации
    memeEvery: 6,            // раз в столько сообщений
    weather: true,
    clockPace: 'normal',
    modules: { mood: true, wants: true, fears: true, dream: true, traits: true, ptype: true, impression: true, attraction: true, life: true, chronicle: true },
    toastKinds: {},          // группа → false, если такие всплывашки не показывать
    theme: 'diary',
    track: 'scene',          // scene | bot | list
    trackList: '',
    every: 1,                // 0 = только по кнопке, 1 = после каждого ответа, 3 = раз в 3 ответа
    source: 'main',          // main — та же модель, что в чате; custom — отдельное подключение
    apiKind: 'profile',      // profile — профиль таверны; openrouter; openai — свой адрес (OpenAI-совместимый); gemini
    profileId: '',
    apiEndpoint: '',
    apiKey: '',
    apiModel: '',
    apiModels: [],
    apiPresets: [],
    apiPresetId: '',
    contextMessages: 6,
    budgetMode: 'auto',      // auto — запас считается по сцене, но не выше потолка; fixed — ровно responseLength
    budgetCap: 16000,        // думающим моделям (Gemini 3, Claude 3.7 и новее) 8000 часто не хватает
    responseLength: 4000,
    thinking: 'low',
    attrKeys: 'keys',        // притяжение модели: keys — только к месту по последним сообщениям; always — всё всегда
    diag: false,             // теги влияния под сообщениями (выключено, в настройках больше нет)
    infobar: true,           // инфоблок над чатом
    infobarWhere: 'all',     // инфоблок в каждом ответе бота или только в последнем
    ibTime: true,
    ibDate: true,
    ibWeather: true,
    ibEvents: true,
    ibMoods: true,
    // что видно в развёрнутом инфоблоке (по героям)
    ibChanges: true,
    ibWants: true,
    ibFears: true,
    ibAttitude: true,
    ibNight: true,
    ibSoon: true,
    ibRel: true,
    ibFeels: false,
    ibDream: false,          // мечта жизни
    ibTraits: false,         // черты характера
    ibLife: false,           // брак и дети
    ibRumor: true,           // слух, который пошёл после этого ответа
    ibMeme: true,            // мем к этому ответу
    persona: true,           // вести дневник персоны игрока (только для информации, на ответы бота не влияет)
    maxChars: 12,
    language: 'русском',
    inject: true,
    injectDepth: 4,
    toasts: true,
    spoilers: false,         // скрывать потенциально спойлерные места стикером «Спойлер» (отдирается кликом)
    fab: true,
    fabPos: null,
    moodMode: 'auto',        // auto — длительность решает модель в рамках; manual — как задано ниже
    moodTurns: { light: 2, medium: 4, deep: 12 },
    moodInfluence: 'medium', // none | strong | medium | all — какие эмоции передавать основной модели
    onlyPresent: true,       // анализировать только тех, кто есть в последних сообщениях
    catchUpMessages: 12,     // сколько последних сообщений читать при первом заполнении старого чата
    showNpc: true,           // вести и показывать НПС, а не только главного персонажа
    rosters: {},             // список НПС из лорбука и карточки — по персонажу (аватарке)
    sound: true,             // звуки при событиях
    vkMusic: true,           // ВКонтакте: песня в статусе над календарём
    toastPos: 'top',         // где всплывают уведомления: top | bottom
    collapsed: {},           // свёрнутые блоки дневника: { mood: true, … }
    blockOrder: null,        // свой порядок блоков дневника (перетаскиванием); null — обычный
    attrPower: 'medium',      // как симпатии и антипатии влияют на чат: max | strong | medium | soft | faint | none
    attrInfluence: 'medium',  // выводится из attrPower: тон подсказки strong | medium | light | none
    attrDepth: 4,            // выводится из attrPower: глубина подсказки
    animations: true,        // анимации в дневнике; выключить — всё статично
    liveView: true,          // живой листок: как модель пишет дневник (потоком, если подключение умеет)
    volume: 50,              // громкость звуков, 0–100 (кривая мягкая: 50 — спокойно)
    analyzeWhen: 'after',    // after — после ответа бота; parallel — пока бот пишет (быстрее, отстаёт на ответ)
    clock: true,             // часы и календарь сцены
    clockInject: true,       // подсказывать модели время сцены
    rumorInject: true,       // свежий слух мягко передаётся модели один раз на ближайший ответ (выкл — только для дневника)
    dreamInject: true,       // свежий сон мягко передаётся модели один раз утром (выкл — только для дневника)
    achievements: true,      // достижения появляются сами по ходу истории
    achPct: 40,              // как часто выпадают ачивки, в процентах (раньше — achRate уровнями 1–5)
    caseArt: true,           // рисовать памятные вещи на витрине (модель рисует маленькую картинку при покупке)
    shopAuto: false,         // лавка обновляется сама вместе с разбором
    shopEvery: 10,           // …раз в столько сообщений
    buyOne: true,            // по одному подарку, событию и эффекту на персонажа, пока прошлое не случится
    artAuto: true,           // памятные вещи и подарки рисуются сами сразу после покупки (иначе — по кнопке)
    points: true,            // очки за желания и мечту + награды
    claimAuto: false,        // награду за сбывшееся желание забирать сразу (иначе — кнопкой «Забрать награду»)
};

// Как выглядит лицо персонажа на вкладке: смайлик и цвет по настроению.
export const FACES = [
    'joy', 'excited', 'playful', 'energized', 'inspired', 'pride', 'confident', 'hope', 'grateful', 'calm', 'love', 'flirty', 'desire', 'shy',
    'sad', 'melancholy', 'hurt', 'guilt', 'angry', 'irritated', 'envy', 'disgust', 'contempt',
    'fear', 'anxious', 'suspicious', 'uncomfortable', 'tired', 'bored', 'focus', 'surprise', 'dazed', 'confused', 'curious', 'neutral',
];
export const FACE_NAMES = {
    joy: 'радость', excited: 'азарт, восторг', playful: 'озорство', energized: 'бодрость', inspired: 'вдохновение',
    pride: 'гордость', confident: 'уверенность', hope: 'надежда', grateful: 'благодарность',
    calm: 'спокойствие', love: 'нежность', flirty: 'кокетство, флирт', desire: 'страсть, влечение', shy: 'смущение',
    sad: 'грусть', melancholy: 'тоска', hurt: 'обида', guilt: 'вина, стыд',
    angry: 'злость', irritated: 'раздражение', envy: 'зависть, ревность', disgust: 'отвращение', contempt: 'презрение',
    fear: 'страх', anxious: 'тревога', suspicious: 'подозрение', uncomfortable: 'дискомфорт', tired: 'усталость', bored: 'скука, апатия',
    focus: 'сосредоточенность', surprise: 'удивление', dazed: 'оглушённость', confused: 'растерянность', curious: 'любопытство', neutral: 'ровно',
};
export function safeFace(f, fallback = 'neutral') {
    return typeof f === 'string' && Object.hasOwn(FACE_NAMES, f) ? f : fallback;
}

// Если модель не сказала, какое у эмоции лицо, угадываем по слову. Порядок важен: первое совпадение побеждает,
// поэтому точные чувства стоят раньше общих («беспокойство» — не «спокойствие», «недовольство» — не «довольство»).
const FACE_WORDS = [
    ['disgust', ['отвращ', 'брезг', 'омерз', 'гадлив', 'тошн', 'мерзост']],
    ['contempt', ['презр', 'пренебреж', 'высокомер', 'снисходител', 'надменн', 'свысока']],
    ['envy', ['завист', 'завид', 'ревн', 'соперн', 'обделен']],
    ['irritated', ['раздраж', 'досад', 'недовол', 'нетерп', 'раздосад', 'бесит', 'взвинч']],
    ['angry', ['зл', 'гнев', 'ярост', 'бешен', 'ненавист', 'зол', 'злит', 'злоб', 'сердит', 'рассерж', 'взбеш', 'возмущ', 'негодов', 'свирепо']],
    ['anxious', ['тревог', 'тревож', 'беспокой', 'волнен', 'волну', 'нервн', 'нервоз', 'напряж', 'неуверен', 'озабоч', 'мандраж', 'дерган', 'на взводе', 'опас']],
    ['fear', ['страх', 'боязн', 'испуг', 'паник', 'ужас', 'напуган', 'испуган', 'боит', 'жутк', 'трепет']],
    ['uncomfortable', ['дискомф', 'неудоб', 'неуют', 'голод', 'замерз', 'продрог', 'озноб', 'мерзн', 'зуд', 'духот', 'тесн', 'жарко', 'холодно', 'липк']],
    ['suspicious', ['подозр', 'недовер', 'насторож', 'сомнен', 'бдител']],
    ['guilt', ['вин', 'стыд', 'раская', 'сожал', 'угрызен', 'совест']],
    ['hurt', ['обид', 'обиж', 'разочар', 'уязвл', 'гореч', 'задет', 'оскорбл']],
    ['melancholy', ['тоск', 'одино', 'ностальг', 'меланх', 'скучает', 'скучани', 'скучаю', 'светлая грусть']],
    ['sad', ['груст', 'печал', 'горе', 'горест', 'горьк', 'боль', 'отчаян', 'скорб', 'уныни', 'расстро', 'подавлен', 'грущ', 'безнадеж', 'несчаст', 'слез']],
    ['shy', ['смущ', 'неловк', 'стесн', 'робост', 'застенч', 'конфуз']],
    ['dazed', ['оглуш', 'контуж', 'ступор', 'оцепен', 'прострац', 'дурман', 'одурман', 'опьян', 'пьян', 'головокруж', 'в тумане', 'туман в голове', 'ошалел', 'ошарашен', 'ошелом']],
    ['bored', ['скук', 'скучн', 'апат', 'безразлич', 'равнодуш', 'опустош', 'пустот']],
    ['tired', ['устал', 'измот', 'выгор', 'сонлив', 'вял', 'изнур', 'утомл']],
    ['flirty', ['кокет', 'флирт', 'заигрыв', 'игривое кокет']],
    ['desire', ['страст', ' влечен', 'вожделен', 'желани', 'жажд', 'возбужд', 'томлен']],
    ['grateful', ['благодар', 'признател', 'тронут']],
    ['love', ['нежн', 'любов', 'любв', 'влюбл', 'привяз', 'забот', 'умил', 'тепл', 'симпат', 'нежен', 'очарован', 'сердечн', 'обожан']],
    ['focus', ['сосредоточ', 'решим', 'решител', 'собран', 'целеустрем', 'упрям', 'деловит', 'настойчив', 'сосредот', 'концентр']],
    ['confused', ['растерян', 'замешат', 'недоум', 'озадач', 'смятен', 'сбит с толку']],
    ['curious', ['любопыт', 'интерес', 'увлеч', 'заинтриг']],
    ['surprise', ['удивл', 'изумл', 'шок', 'поражен', 'оторопь']],
    ['hope', ['надежд', 'надея', 'мечтат', 'оптимиз', 'вера в']],
    ['inspired', ['вдохнов', 'озарен', 'творческ', 'креатив']],
    ['playful', ['озорн', 'озорств', 'игрив', 'шалов', 'дураш', 'хулиган', 'смешлив', 'проказ', 'баловств', 'веселый кураж']],
    ['energized', ['бодр', 'энерги', 'задор', 'прилив сил', 'заряжен', 'полон сил', 'неугомон']],
    ['excited', ['азарт', 'воодушев', 'предвкуш', 'восторг', 'энтузиаз', 'ликов', 'эйфор', 'кураж']],
    ['pride', ['горд', 'торжеств', 'триумф', 'самодовол', 'превосход', 'тщеслав', 'польщен']],
    ['confident', ['уверен', 'самоувер', 'смел', 'храбр', 'отваг', 'бесстраш', 'дерз', 'хладнокров', 'невозмут']],
    ['calm', ['спокой', 'спокоен', 'умиротвор', 'облегч', 'безмятеж', 'расслаб', 'покой', 'смирен', 'умирот']],
    ['joy', ['рад', 'счаст', 'весел', 'довол', 'восхищ', 'удовлетвор', 'наслажд', 'блаженств', 'ликов']],
];

export function guessFace(word, tone) {
    const w = ' ' + String(word || '').toLowerCase().replace(/ё/g, 'е');
    for (const [face, stems] of FACE_WORDS) {
        // короткие корни — только с начала слова («рад» не должен ловить «отрада»), длинные — где угодно
        if (stems.some(st => (st.length >= 5 ? w.includes(st) : new RegExp('[^а-я]' + st).test(w)))) return face;
    }
    return tone === 'good' ? 'joy' : (tone === 'bad' ? 'sad' : 'neutral');
}

// Очки за события (как в симуляторе жизни).
// Совместимость, как в «Симс»: насколько персонажи подходят друг другу по чертам и типу личности.
export const CHEM_LEVELS = ['amazing', 'good', 'neutral', 'bad', 'awful'];
export const CHEM_SCORE = { amazing: 3, good: 2, neutral: 0, bad: -2, awful: -3 };
export function chemLevelOf(score) {
    const v = Number(score) || 0;
    return v >= 3 ? 'amazing' : v >= 1 ? 'good' : v <= -3 ? 'awful' : v <= -1 ? 'bad' : 'neutral';
}
export const CHEM_NOW_NAMES = { 3: 'Сильное притяжение', 2: 'Тянет друг к другу', 1: 'Есть симпатия', 0: 'Ровно', '-1': 'Холодок', '-2': 'Отталкивает', '-3': 'Сильное отторжение' };
export const CHEM_NAMES = { amazing: 'Родственные души', good: 'Есть контакт', neutral: 'Ровно', bad: 'Не по душе', awful: 'Как кошка с собакой' };

// Что привлекает и что отталкивает (как «turn-ons / turn-offs» в «Симс»): готовые теги по разделам.
export const ATTRACT_CATALOG = {
    'Телосложение': ['худощавые', 'стройные', 'спортивные', 'накачанные', 'крепкие', 'с формами', 'пухленькие', 'высокие', 'невысокие', 'широкоплечие', 'изящные'],
    'Внешность': ['темноволосые', 'светловолосые', 'рыжие', 'седые', 'кудрявые', 'с длинными волосами', 'коротко стриженные', 'лысые', 'голубоглазые', 'кареглазые', 'зеленоглазые', 'выразительные глаза', 'смуглые', 'бледные', 'красивая улыбка', 'красивые руки'],
    'Приметы': ['с бородой', 'с щетиной', 'с веснушками', 'с родинками', 'с татуировками', 'с пирсингом', 'со шрамами', 'в очках', 'с ямочками на щеках'],
    'Стиль': ['ухоженные', 'стильно одетые', 'в строгом костюме', 'в коже', 'спортивный стиль', 'небрежный вид', 'яркий макияж', 'без макияжа', 'с украшениями'],
    'Голос и запах': ['низкий голос', 'бархатный голос', 'хрипотца в голосе', 'звонкий смех', 'приятный запах', 'запах табака', 'запах парфюма'],
    'Характер': ['харизматичные', 'надёжные', 'уверенные в себе', 'добрые', 'заботливые', 'нежные', 'весёлые', 'остроумные', 'умные', 'честные', 'смелые', 'загадочные', 'застенчивые', 'спокойные', 'амбициозные', 'романтичные', 'независимые', 'преданные', 'жизнерадостные', 'наивные', 'послушные', 'вежливые', 'правильные', 'мягкие', 'открытые', 'щедрые', 'терпеливые', 'дерзкие', 'вспыльчивые', 'властные', 'ревнивые', 'грубые', 'лживые', 'трусливые', 'самовлюблённые', 'опасные', 'холодные', 'циничные', 'надменные', 'мрачные', 'колючие', 'собственники', 'хулиганистые', 'жестокие', 'расчётливые', 'избалованные', 'упрямые', 'язвительные', 'безрассудные', 'капризные', 'плохие парни и девушки'],
    'Образ жизни': ['активные', 'домоседы', 'авантюристы', 'трудоголики', 'тусовщики', 'хозяйственные', 'опрятные', 'неряшливые', 'при деньгах', 'с опасной работой', 'с тёмным прошлым', 'курящие', 'пьющие', 'верующие'],
    'Увлечения': ['музыка', 'книги', 'кулинария', 'спорт', 'искусство', 'техника', 'игры', 'путешествия', 'природа', 'животные', 'танцы', 'наука', 'оружие', 'машины'],
};
// ---------- Притяжение по ключам ----------
// Тег «нравится / не нравится» уходит модели, только когда его тема всплыла в последних сообщениях:
// о волосах заговорили — вспоминаются «темноволосые», «рыжие», «с длинными волосами».
// Основы слов — без окончаний, чтобы ловить падежи; ё и е не различаем.
const T_HAIR = 'волос|прядь|пряд[иь]|локон|кос[уыа]|кудр|кудряш|причес|стриж|рыж|брюнет|блондин|шевелюр|челк|седин|сед[аоы]|лыс|макушк|затыл';
const T_EYES = 'глаз|взгляд|ресниц|зрачк|радужк';
const T_SKIN = 'кож[аеиу]|загар|бледн|смугл|веснушк|родинк|румян';
const T_BODY = 'тело|телом|фигур|плеч|тали[ия]|мышц|бицепс|рост[аеом ]|высок|худ[аоы]|худощав|строй|подтянут|изгиб|бедр|грудь|грудью|спортивн|накачан|крепк|изящн|невысок|миниатюрн|пухл|формы|живот|спин[аеуы]|осанк';
const T_BEARD = 'бород|щетин|усы|усов|усам|выбрит|побрит|бритв|бриться|подбород';
const T_STYLE = 'костюм|галстук|пиджак|кожан|куртк|платье|наряд|одет|одежд|джинс|рубашк|свитер|юбк|пальто|каблук|макияж|помад|тушь|накрашен|украшен|кольц|серьг|цепочк|браслет|ухожен|небрежн|мят[аоы]|стиль|стильн|форм[аеу] |гардероб';
const T_VOICE = 'голос|шепот|шепнул|прошептал|хрипл|хрипот|бас[ао ]|басом|тембр|смех|смеял|засмеял|рассмеял|хохот|интонац';
const T_SMELL = 'пах[лн]|запах|аромат|табак|сигарет|папирос|парфюм|духи|духами|одеколон';
const T_SMOKE = 'курил|курит|курен|закур|сигарет|папирос|дым[ао ]|затяг|зажигалк|пепельниц';
const T_DRINK = 'пил[аи ]|выпил|выпьем|водк|вин[оау] |пиво|пива|коньяк|рюмк|бокал|стопк|виски|самогон|бутылк|пьян';
export const ATTR_TOPICS = {
    'худощавые': T_BODY, 'стройные': T_BODY, 'спортивные': T_BODY + '|спорт|трениров|турник|зал[аеу ]', 'накачанные': T_BODY, 'крепкие': T_BODY, 'с формами': T_BODY, 'пухленькие': T_BODY,
    'высокие': T_BODY + '|ростом|выше|ниже|снизу вверх|сверху вниз', 'невысокие': T_BODY + '|ростом|выше|ниже|снизу вверх|сверху вниз', 'широкоплечие': T_BODY, 'изящные': T_BODY + '|грациозн',
    'темноволосые': T_HAIR, 'светловолосые': T_HAIR, 'рыжие': T_HAIR, 'седые': T_HAIR, 'кудрявые': T_HAIR, 'с длинными волосами': T_HAIR, 'коротко стриженные': T_HAIR, 'лысые': T_HAIR,
    'голубоглазые': T_EYES, 'кареглазые': T_EYES, 'зеленоглазые': T_EYES, 'выразительные глаза': T_EYES,
    'смуглые': T_SKIN, 'бледные': T_SKIN, 'красивая улыбка': 'улыб|усмеш|ухмыл|ямочк', 'красивые руки': 'рук[аиеу]|руками|ладон|пальц|запясть|кист[ьи]',
    'с бородой': T_BEARD, 'с щетиной': T_BEARD, 'с веснушками': T_SKIN, 'с родинками': T_SKIN, 'с татуировками': 'татуир|тату|наколк|рисунок на', 'с пирсингом': 'пирсинг|прокол|серьг|колечк', 'со шрамами': 'шрам|рубец|рубц',
    'в очках': 'очк[аио]|оправ|линз', 'с ямочками на щеках': 'улыб|ямочк|щек',
    'ухоженные': T_STYLE, 'стильно одетые': T_STYLE, 'в строгом костюме': T_STYLE, 'в коже': T_STYLE, 'спортивный стиль': T_STYLE, 'небрежный вид': T_STYLE, 'яркий макияж': T_STYLE, 'без макияжа': T_STYLE, 'с украшениями': T_STYLE,
    'низкий голос': T_VOICE, 'бархатный голос': T_VOICE, 'хрипотца в голосе': T_VOICE, 'звонкий смех': T_VOICE, 'приятный запах': T_SMELL, 'запах табака': T_SMELL + '|' + T_SMOKE, 'запах парфюма': T_SMELL,
    'харизматичные': 'харизм|обаян|очаров|притягив', 'надёжные': 'обещ|сдержал|не подвед|положиться|надежн|рядом|подставил плечо', 'уверенные в себе': 'уверен|не колеблясь|твердо|спокойно ответ',
    'добрые': 'добр[аоыу]|пожалел|помог|жалост|сочувств', 'заботливые': 'забот|укрыл|накрыл|принес|приготовил|помог|беспоко|укутал|подал', 'нежные': 'нежн|ласк|поглад|обнял|обнима|поцел',
    'весёлые': 'шутк|шутил|пошутил|смеш|смеял|рассмеш|весел', 'остроумные': 'шутк|пошутил|съязвил|острот|остроум|подколол|подкол|сарказм', 'умные': 'умн[аоыуе]|сообразит|догадал|прочитал|книг|знает|объяснил',
    'честные': 'правд|честн|солгал|соврал|лож[ьи]|обман|врать|врет|признал', 'смелые': 'смел|храбр|не испугал|рискн|бросил[ас]? в|заслонил', 'дерзкие': 'дерз|нагл|огрыз|съязвил|вызов',
    'загадочные': 'тайн|загад|скрыва|недоговар|молчал', 'застенчивые': 'смущ|покраснел|застенч|робк|робел|отвел[аи]? взгляд', 'спокойные': 'спокойн|невозмутим|ровным голосом|хладнокров',
    'вспыльчивые': 'вспыл|сорвал|крикнул|кричал|ярост|злил|разозл|взорвал', 'амбициозные': 'карьер|повышен|амбиц|цель|начальств|звани', 'романтичные': 'цвет[ыо]|букет|свидан|романт|свеч|стихи|луна|звезд',
    'независимые': 'независим|свобод|сама решу|сам решу|сама справл|сам справл', 'властные': 'приказ|властн|подчин|командов|велел|потребовал', 'преданные': 'предан|верн[аоы]|не брошу|не оставлю|клятв',
    'ревнивые': 'ревн|ревнов', 'грубые': 'груб|хамств|хам[ао ]|оскорб|рявкнул', 'лживые': 'солгал|соврал|лож[ьи]|обман|врать|врет|лжец|лгун', 'трусливые': 'трус|испугал|сбежал|струсил|попятил',
    'самовлюблённые': 'самовлюб|зеркал|хвастал|хвастов|любова[лт]ся собой',
    'активные': 'спорт|бег[ае ]|пробеж|трениров|зал[аеу ]|турник|плаван|поход', 'домоседы': 'домосед|сидеть дома|дома вечер|диван|плед|уют', 'авантюристы': 'авантюр|приключ|риск|безумн идея|сбежим',
    'трудоголики': 'работ|смен[аеуы]|отдел|дежур|начальств|отчет|задержал', 'тусовщики': 'вечеринк|клуб|тусов|дискотек|бар[аеу ]|гулянк', 'хозяйственные': 'готов[ия]|плит|кухн|чинил|ремонт|убира|хозяй',
    'опрятные': 'порядок|чист[оы]|убра|опрятн|аккуратн', 'неряшливые': 'грязн|бардак|неряш|разброс|немыт', 'при деньгах': 'деньг|зарплат|дорог|купил|богат|кошел|рубл|доллар',
    'с опасной работой': 'пистолет|кобур|оперативн|милиц|полиц|бандит|опасн|рейд|задержан|перестрел|ранен', 'с тёмным прошлым': 'прошл[оа]|судим|зона|сидел|тюрьм|срок|воева|война',
    'курящие': T_SMOKE, 'пьющие': T_DRINK, 'верующие': 'церк|молит|молил|бог[ау ]|икон|крест|храм|свеч',
    'музыка': 'музык|песн|гитар|пианин|пел[аи ]|спел|напев|мелоди|магнитофон|кассет|пластинк', 'книги': 'книг|читал|роман[аеу ]|стихи|библиотек', 'кулинария': 'готов[ия]|блюд|кухн|пирог|печь|испек|ужин|завтрак|обед',
    'спорт': 'спорт|бег[ае ]|трениров|турник|футбол|хоккей|бокс|зал[аеу ]', 'искусство': 'рисова|картин|музей|театр|художн|кино|фильм', 'техника': 'мотор|чинил|паял|компьютер|радио|приемник|механизм|техник',
    'игры': 'игр[аеуы]|карт[аыу]|шахмат|приставк', 'путешествия': 'поездк|путешеств|уехать|море|поезд|самолет|отпуск', 'природа': 'лес[аеу ]|парк|природ|река|озер|поле|залив', 'животные': 'собак|кошк|кот[аеуы ]|пес[ ,.]|пса|щен|котен|животн',
    'танцы': 'танц|вальс|потанцуем', 'наука': 'наук|опыт|лаборатор|учен[ыо]|исследован', 'оружие': 'оружи|пистолет|ружь|нож[аеиу ]|клинок|автомат|патрон', 'машины': 'машин|авто|руль|мотоцикл|гараж|волг[аеу]|жигул',
};

// Ключ для своего тега (не из каталога): основы его слов — «любит собак» → «люби|собак».
function autoTopic(tag) {
    const words = String(tag || '').toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я]+/).filter(w => w.length >= 4 && !['которые', 'которая', 'очень', 'всегда', 'людей'].includes(w));
    return words.map(w => w.slice(0, Math.max(4, w.length - 2))).join('|');
}

// Чем тег зацепился за текст: { tag, word } или null.
export function attrHit(tag, text) {
    const t = String(tag || '').toLowerCase().trim().replace(/ё/g, 'е');
    const src = ATTR_TOPICS[String(tag || '').toLowerCase().trim()] || ATTR_TOPICS[t] || autoTopic(t);
    if (!src || !text) return null;
    const m = new RegExp(`(^|[^а-яa-z])(${src})`, 'i').exec(' ' + String(text).toLowerCase().replace(/ё/g, 'е'));
    return m ? { tag, word: m[2] } : null;
}

// Взгляды на брак и детей (как в модах «Симс»): устойчивые, меняются только по событию истории.
export const LIFE_FIELDS = {
    marry: { label: 'Брак', opts: { yes: 'хочет', maybe: 'не против', no: 'не хочет' } },
    kids: { label: 'Дети', opts: { love: 'любит', neutral: 'нейтрально', dislike: 'не любит' } },
    can: { label: 'Фертильность', opts: { yes: 'в норме', no: 'бесплодие' } },
    own: { label: 'Свои дети', opts: { want: 'хочет', maybe: 'может быть', no: 'не хочет' } },
    when: { label: 'Когда', opts: { now: 'сейчас', later: 'позже', never: 'никогда' } },
};
const LIFE_RU = {
    marry: { 'хочет': 'yes', 'да': 'yes', 'не против': 'maybe', 'возможно': 'maybe', 'не хочет': 'no', 'нет': 'no' },
    kids: { 'любит': 'love', 'ровно': 'neutral', 'нейтрально': 'neutral', 'не любит': 'dislike' },
    can: { 'может': 'yes', 'в норме': 'yes', 'да': 'yes', 'не может': 'no', 'бесплоден': 'no', 'бесплодна': 'no', 'бесплодие': 'no', 'стерилен': 'no', 'стерильна': 'no', 'нет': 'no' },
    own: { 'хочет': 'want', 'может быть': 'maybe', 'возможно': 'maybe', 'не хочет': 'no' },
    when: { 'сейчас': 'now', 'скоро': 'now', 'позже': 'later', 'потом': 'later', 'никогда': 'never' },
};
// Слова, при которых взгляды на брак и детей становятся к месту
export const LIFE_TOPIC = 'свадьб|свадеб|брак|бракосочет|жени[тлшм]|женат|женюсь|замуж|помолв|обручальн|обручи|кольц|предложени[ея] руки|муж[еь]м|супруг|невест|жених|дет(?:и|ей|ям|ьми|ях|ск|оч|к[аиу])|ребен|ребён|малыш|младен|беремен|рожат|роди[тлш]|сын|доч[ьеик]|наследник|семь[яюие]|семейн|отцом|матерью|бесплод\\S*|стерильн\\S*|не\\s+может\\s+иметь\\s+дет|wedding|marr|kids?\\b|child|baby|pregnan|infertil\\S*|steril\\S*|barren';
// ---------- Отношения с игроком, как в «Симс»: дружба (-100..100), романтика (0..100) и формальный статус ----------
export const REL_FORMAL = {
    dating: 'встречаются', engaged: 'помолвлены', married: 'супруги', ex: 'бывшие', exspouse: 'бывшие супруги',
    kin: 'родня', rivals: 'соперники',
};
const REL_FORMAL_RU = {
    'встречаются': 'dating', 'пара': 'dating', 'помолвлены': 'engaged', 'жених': 'engaged', 'невеста': 'engaged', 'супруги': 'married', 'женаты': 'married', 'муж': 'married', 'жена': 'married',
    'бывшие': 'ex', 'бывшие супруги': 'exspouse', 'разведены': 'exspouse', 'родня': 'kin', 'родственники': 'kin', 'соперники': 'rivals',
};
// Шкалы и подписи — как в «Симс 4», но ступенек больше: дружба и романтика от −100 до 100.
// Верх шкалы даётся трудно: «лучшие друзья» и «родственные души» — только после долгой общей истории.
export const REL_FRIEND_STEPS = [
    [90, 'лучшие друзья', 'best'], [75, 'близкие друзья', 'close'], [55, 'хорошие друзья', 'good'], [35, 'друзья', 'friend'], [18, 'приятели', 'pal'],
    [-10, 'знакомые', 'know'], [-35, 'холодок', 'cool'], [-60, 'неприязнь', 'dislike'], [-85, 'враги', 'enemy'], [-Infinity, 'заклятые враги', 'nemesis'],
];
export const REL_ROMANCE_STEPS = [
    [90, 'родственные души', 'soul'], [72, 'любовь', 'love'], [52, 'влюблённость', 'smitten'], [35, 'романтический интерес', 'crush'], [20, 'симпатия', 'fond'], [8, 'искра', 'spark'],
    [-10, 'нет романтики', 'none'], [-35, 'неловкость', 'awkward'], [-65, 'неприятие', 'repel'], [-Infinity, 'отвращение', 'despise'],
];
export const friendLevel = f => REL_FRIEND_STEPS.find(([min]) => (f || 0) >= min);
export const romanceLevel = r => REL_ROMANCE_STEPS.find(([min]) => (r || 0) >= min);

function relNum(v, lo, hi) {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null;
}

export function cleanRel(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    const f = relNum(raw.friend ?? raw.friendship, -100, 100);
    const r = relNum(raw.romance, -100, 100);
    if (f !== null) out.friend = f;
    if (r !== null) out.romance = r;
    let formal = String(raw.formal || raw.status || '').trim().toLowerCase();
    if (REL_FORMAL_RU[formal]) formal = REL_FORMAL_RU[formal];
    if (REL_FORMAL[formal]) out.formal = formal;
    else if (/^(none|нет|—|-)?$/.test(formal)) out.formal = '';
    const why = str(raw.why, 160);
    if (why) out.why = why;
    if (raw.changed === true || raw.changed === 'true') out.changed = true;
    if (raw.met === false || raw.met === 'false') out.met = false;
    return Object.keys(out).length ? out : null;
}

// Короткое имя статуса: формальный — главный, иначе по шкалам
export function relStatus(rel, met = true) {
    if (!rel) return { key: met ? 'know' : 'strangers', label: met ? 'знакомые' : 'незнакомцы' };
    if (rel.formal && REL_FORMAL[rel.formal]) return { key: rel.formal, label: REL_FORMAL[rel.formal] };
    if (!met || rel.met === false) return { key: 'strangers', label: 'незнакомцы' };
    const rom = romanceLevel(rel.romance);
    const fr = friendLevel(rel.friend);
    const R = rel.romance || 0, F = rel.friend || 0;
    // романтика берёт верх, когда она заметнее дружбы: влюблённость важнее «приятелей», а лёгкая симпатия у близких друзей — нет
    if (F >= -35 && (R >= 35 || (R >= 20 && F < 55))) return { key: rom[2], label: rom[1] };
    // сильная неприязнь в романтике у тех, кто не дружит, — тоже главное
    if (R <= -35 && F < 18) return { key: rom[2], label: rom[1] };
    return { key: fr[2], label: fr[1] };
}

// Стартовые шкалы, пока модель их не прислала: по отношению к игроку (impression), притяжению (chem_now) и тому, кто это
export function seedRel(c) {
    if (!c || c.persona) return null;
    const imp = c.impression || null;
    const who = `${c.who || ''} ${(imp && imp.known) || ''}`.toLowerCase();
    const score = imp ? (imp.nowScore ?? imp.score ?? 0) : 0;
    // по впечатлению — осторожно: даже очень тёплое впечатление — это «друзья», а не «лучшие друзья»
    let friend = Math.max(-100, Math.min(100, Math.round(score * 12)));
    const chem = c.chemNow ? c.chemNow.score : 0;
    // романтику по совместимости не угадываем: подруга с высокой совместимостью — не роман
    let romance = /влюбл|любим|возлюбл|ухажер|ухажёр|поклонни|пассия|роман с/.test(who) ? Math.max(25, chem * 15) : 0;
    let formal = '';
    if (/бывш(ая|ий)\s+(жена|муж)|развед/.test(who)) formal = 'exspouse';
    else if (/бывш|экс-/.test(who)) formal = 'ex';
    else if (/(^|[^а-я])(жена|муж|супруг)/.test(who)) formal = 'married';
    else if (/невест|жених/.test(who)) formal = 'engaged';
    else if (/сестр|брат|мать|мама|отец|папа|сын|доч|тёт|тет|дяд|бабуш|дедуш|племян|кузен|кузин/.test(who)) formal = 'kin';
    if (/лучш(ий|ая|ие)\s+(друг|подруг)/.test(who)) friend = Math.max(friend, 80);
    else if (/подруг|(^|[^а-я])друг/.test(who) && friend < 45) friend = Math.max(friend, 45);
    if (/враг|ненавид|преследу/.test(who) && friend > -40) friend = Math.min(friend, -40);
    if (formal === 'married' || formal === 'engaged') romance = Math.max(romance, 50);
    if (!imp && !formal && friend === 0 && romance === 0) return null;
    return { friend, romance, formal, seeded: true };
}

// Слияние: шкалы двигаются постепенно (не больше ±15 за разбор, сильное событие — до ±30),
// формальный статус меняется только по событию (changed + why). Правку игрока (relSet) не трогаем.
export function mergeRel(old, fresh, cycle = 0) {
    if (!fresh) return { rel: old, log: null };
    if (!old) {
        const rel = { friend: fresh.friend ?? 0, romance: fresh.romance ?? 0, formal: fresh.formal || '' };
        if (fresh.met === false) rel.met = false;
        return { rel, log: null };
    }
    const rel = Object.assign({}, old);
    // за один разбор шкала двигается немного; чем она дальше от нуля, тем труднее идти дальше (как навык в «Симс»),
    // а падать вниз после предательства можно быстро
    const big = !!(fresh.changed && fresh.why);
    const step = (from, to) => {
        if (to === undefined) return from;
        const raw = to - from;
        const posCap = big ? 12 : 8;
        const negCap = big ? 22 : 8;
        let d = raw >= 0 ? Math.min(posCap, raw) : Math.max(-negCap, raw);
        const away = (d > 0 && from >= 0) || (d < 0 && from <= 0); // уходит от нуля — к крайностям
        if (away) d = Math.round(d * Math.max(0.2, 1 - Math.abs(from) / 110));
        if (d === 0 && to !== from) d = Math.sign(to - from);
        return from + d;
    };
    rel.friend = Math.max(-100, Math.min(100, step(old.friend || 0, fresh.friend)));
    rel.romance = Math.max(-100, Math.min(100, step(old.romance || 0, fresh.romance)));
    if (fresh.met !== false && old.met === false) delete rel.met;
    let log = null;
    if (fresh.formal !== undefined && fresh.formal !== (old.formal || '') && fresh.changed && fresh.why) {
        log = { from: REL_FORMAL[old.formal] || '', to: REL_FORMAL[fresh.formal] || 'без статуса', why: fresh.why, c: cycle };
        rel.formal = fresh.formal;
    }
    const was = relStatus(old).label;
    const now = relStatus(rel).label;
    if (!log && was !== now) log = { from: was, to: now, why: fresh.why || '', c: cycle };
    return { rel, log };
}

// Модель иногда пишет взгляды словами — разбираем по смыслу
function lifeGuess(f, v) {
    if (!v || v === 'unknown' || /^не ясно|неизвестн|непонятн/.test(v)) return '';
    const no = /не хочет|не собира|против|никогда|ни за что|не нужн|не любит|не терпит|терпеть не/;
    if (f === 'marry') return no.test(v) ? 'no' : (/может|не против|возможн|если|подумал|не уверен/.test(v) ? 'maybe' : (/уже жена|женат|замужем|в браке/.test(v) ? 'yes' : (/хочет|мечта|готов|жени|замуж|да\b|yes/.test(v) ? 'yes' : '')));
    if (f === 'kids') return /не любит|раздража|терпеть не|не выносит|dislike/.test(v) ? 'dislike' : (/любит|обожа|нравят|рад|нежн|love/.test(v) ? 'love' : (/равнодуш|спокойн|ровно|нейтрал|neutral/.test(v) ? 'neutral' : ''));
    if (f === 'can') return /не может|бесплод|стерильн|неспособн|невозможн|infertil|steril|barren|^no\b/.test(v) ? 'no' : (/может|фертильн|способн|^yes\b|да\b|fertile/.test(v) ? 'yes' : '');
    if (f === 'own') return /уже есть|есть сын|есть доч|есть дет|has/.test(v) ? '' : (no.test(v) || v === 'no' ? 'no' : (/может|возможн|не уверен|maybe/.test(v) ? 'maybe' : (/хочет|готов|мечта|yes|want|да\b/.test(v) ? 'want' : '')));
    if (f === 'when') return /никогда|never/.test(v) ? 'never' : (/сейчас|скорее|поскорее|now/.test(v) ? 'now' : (/потом|позже|будущ|когда|later|не сейчас/.test(v) ? 'later' : ''));
    return '';
}
function lifeCount(raw) {
    const n = Number(raw);
    if (Number.isFinite(n)) return n > 0 ? Math.min(6, Math.round(n)) : 0;
    const t = String(raw || '').toLowerCase();
    const map = [[/шест/, 6], [/пят/, 5], [/четыр|четвер/, 4], [/тро|три\b|трёх|трех|3/, 3], [/дво|два|двух|2/, 2], [/одн|один|1/, 1]];
    for (const [re, k] of map) if (re.test(t)) return k;
    return 0;
}

export const lifeEmpty = l => !l || !(l.marry || l.kids || l.own || l.can || l.when || l.count);

const MINOR_WHO_RE = /(^|[^а-яёa-z])(реб[её]нок|дитя|малыш(?:ка)?|младенец|дошкольн\S*|первоклассн\S*|школьни(?:к|ца)|подросток|малолетн\S*|child|kid|toddler|infant|teen(?:ager)?)(?=$|[^а-яёa-z])/i;

// Возраст персонажа по дате рождения, ageAt или ageSaid с учётом часов/года сцены (null, если неизвестен).
export function charAge(c, ctx = {}) {
    if (!c) return null;
    if (ctx && typeof ctx.age === 'number' && Number.isFinite(ctx.age)) return ctx.age;
    const validYear = v => v !== null && v !== undefined && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v));
    let ref = null;
    if (ctx && ctx.clock && ctx.clock.cal && ctx.clock.cal.type !== 'days' && ctx.clock.t) ref = ctx.clock.t;
    else if (ctx && ctx.now && validYear(ctx.now.y)) ref = ctx.now;
    else if (ctx && validYear(ctx.year)) ref = { y: Number(ctx.year) };
    else if (ctx && typeof ctx.clockNow === 'string') {
        const ym = ctx.clockNow.match(/(?:^|[^\d:])(\d{4})(?=$|[^\d:])/);
        if (ym) ref = { y: Number(ym[1]) };
    }
    if (c.born && validYear(c.born.y) && ref && validYear(ref.y)) {
        let a = Number(ref.y) - Number(c.born.y);
        if (c.born.m && c.born.d && ref.m && ref.d && (ref.m < c.born.m || (ref.m === c.born.m && ref.d < c.born.d))) a -= 1;
        if (a >= 0 && a < 200) return a;
    }
    if (c.ageAt && typeof c.ageAt.age === 'number' && Number.isFinite(c.ageAt.age)) {
        if (ref && validYear(ref.y) && validYear(c.ageAt.y) && Number(ref.y) >= Number(c.ageAt.y)) {
            return c.ageAt.age + (Number(ref.y) - Number(c.ageAt.y));
        }
        return c.ageAt.age;
    }
    if (typeof c.ageSaid === 'number' && Number.isFinite(c.ageSaid)) return c.ageSaid;
    return null;
}

export function isMinor(c, ctx = {}) {
    const age = charAge(c, ctx);
    if (age !== null) return age < 18;
    return !!(c && c.who && MINOR_WHO_RE.test(String(c.who)));
}

// Родня без романтического контекста: шкалу «Романтика» и романтическое притяжение таким не навязываем.
export function isKinPlatonically(c) {
    return !!(c && c.rel && c.rel.formal === 'kin' && !((c.rel.romance || 0) > 0));
}

// Пропускать ли блок «Брак и дети» (несовершеннолетние без ручных правок, НПС; взрослая персона разрешена).
export function shouldSkipLife(c, ctx = {}) {
    if (!c || (ctx && ctx.npc)) return true;
    if (c.lifeSet || !lifeEmpty(c.life)) return false;
    return isMinor(c, ctx);
}

// Пропускать ли обязательный запрос turn_ons/turn_offs (несовершеннолетние и платоническая родня без уже заданных вкусов).
export function shouldSkipAttraction(c, ctx = {}) {
    if (!c) return true;
    if (c.attrSet || (c.likes && c.likes.length) || (c.dislikes && c.dislikes.length)) return false;
    return isMinor(c, ctx) || isKinPlatonically(c);
}

export function cleanLife(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    for (const [f, def] of Object.entries(LIFE_FIELDS)) {
        const rv = raw[f];
        const v = rv === true ? 'yes' : (rv === false ? 'no' : String(rv ?? '').toLowerCase().replace(/ё/g, 'е').trim());
        out[f] = def.opts[v] ? v : (LIFE_RU[f][v] || lifeGuess(f, v));
    }
    out.count = lifeCount(raw.count);
    if (out.can === 'no') { out.when = ''; out.count = 0; }
    out.why = cutWord(raw.why, 420);
    if (raw.changed === true || raw.changed === 'true') out.changed = true;
    return Object.values(LIFE_FIELDS).length && (out.marry || out.kids || out.own || out.can || out.when || out.count) ? out : null;
}

// Бесплодие / невозможность иметь детей прямо из текста карточки, персоны или лорбука (с отсечением отрицаний и небио-упоминаний).
export function infertileFromText(text) {
    const t = String(text || '').replace(/ё/g, 'е');
    if (!t.trim()) return false;
    const NEG_BEFORE = /(?:^|[^а-яa-z])(?:не|нет|без|вовсе\s+не|уже\s+не|больше\s+не|несмотря\s+на|излеч\S*\s+от|вылеч\S*\s+от|not|never|no\s+longer|cured\s+of|reversed|isn't|isnt|wasn't|wasnt|aren't|arent)\s+(?:был[аио]?\s+|является\s+|is\s+|was\s+|are\s+|born\s+|totally\s+|completely\s+)?$/i;
    const NON_BIO_AFTER = /^\s*(?:земл|почв|пустын|равнин|пол[ея]|степ|гор[аы]|скал|кра[йя]|пустош|остров|местност|планет|лун|мир[ае]|повязк|игл|бинт|салфетк|комнат|посуд|перчатк|инструмент|операцион|шприц|сред|попытк|усили|поиск|надежд|спор|трат|труд|старани|зате|мечт|ожидани|борьб|gauze|needle|bandage|room|environment|equipment|instrument|field|land|soil|desert|wasteland|plains|hills?|mountain|rock|ground|planet|world|surface|gloves|water|solution|effort|attempt|search|hope|argument)\S*/i;
    const pats = [
        /(?:^|[^а-яa-z])(бесплод(?:ен|на|но|ны|ие|ия|ию|ием|ный|ная|ное|ные|ной|ным|ных))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(стерильн(?:ый|ая|ое|ые|а|ы|о|ость|ой|ым))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(не\s+(?:может|способен|способна|сможет|в\s+состоянии)\s+(?:иметь|рожать|родить|зачать|выносить)(?:\s+(?:дет\S*|ребенк\S*|потомств\S*))?)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(неспособн(?:а|ость|ый)?\s+(?:к\s+зачатию|рожать|иметь\s+дет\S*|к\s+деторождени\S*))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(лишен(?:а|ы)?\s+(?:способности|возможности)\s+(?:иметь\s+дет\S*|рожать|к\s+зачатию))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(испытани\S+\s+травами|ведьмач\S*\s+(?:бесплод\S*|стерильн\S*)|мутации\s+ведьмак\S*\s+(?:делают|сделали)\s+\S+\s+бесплод\S*)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(infertil(?:e|ity)|steril(?:e|ity|ized)|barren)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])((?:can'?t|cannot|unable\s+to)\s+(?:have\s+(?:children|kids|babies|offspring)|conceive|bear\s+children|father\s+children|reproduce))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(trial\s+of\s+the\s+grasses)(?=$|[^а-яa-z])/gi,
    ];
    for (const re of pats) {
        for (const m of t.matchAll(re)) {
            const word = m[1] || m[0];
            const start = m.index + m[0].indexOf(word);
            const end = start + word.length;
            const before = t.slice(Math.max(0, start - 32), start);
            const after = t.slice(end, Math.min(t.length, end + 28));
            if (NEG_BEFORE.test(before)) continue;
            if (/^(?:бесплод|стерильн|steril|barren)/i.test(word) && NON_BIO_AFTER.test(after)) continue;
            return true;
        }
    }
    return false;
}

// Коротко для модели и инфоблока: «брак: хочет; дети: любит; свои: хочет, позже, двое»
export const COUNT_WORDS = ['', 'один', 'двое', 'трое', 'четверо', 'пятеро', 'шестеро'];
export function lifeText(life) {
    if (!life) return '';
    const L = LIFE_FIELDS;
    const bits = [];
    if (life.marry) bits.push(`брак: ${L.marry.opts[life.marry]}`);
    if (life.kids) bits.push(`дети: ${L.kids.opts[life.kids]}`);
    if (life.can === 'no') {
        const tail = life.own === 'want'
            ? 'хочет, но не может иметь детей (бесплодие)'
            : (life.own === 'maybe' ? 'может быть, но не может иметь детей (бесплодие)' : 'не может иметь детей (бесплодие)');
        bits.push(`свои: ${tail}`);
    } else {
        const own = [life.own ? L.own.opts[life.own] : '', life.when && life.own !== 'no' ? L.when.opts[life.when] : '', life.count && life.own !== 'no' ? COUNT_WORDS[life.count] : ''].filter(Boolean);
        if (own.length) bits.push(`свои: ${own.join(', ')}`);
    }
    return bits.join('; ');
}
export function lifeHit(text) {
    if (!text) return null;
    const m = new RegExp(`(^|[^а-яa-z])(${LIFE_TOPIC})`, 'i').exec(' ' + String(text).toLowerCase().replace(/ё/g, 'е'));
    return m ? m[2] : null;
}

// Какие теги персонажа сейчас к месту: { likes: [{ tag, word }], dislikes: [...] }.
export function activeAttr(c, text) {
    const pick = list => (list || []).map(tag => attrHit(tag, text)).filter(Boolean);
    return { likes: pick(c && c.likes), dislikes: pick(c && c.dislikes) };
}

// В какой раздел попадает тег (свои теги — в «Другое»).
export function attractCategory(tag) {
    const t = String(tag || '').toLowerCase().trim();
    for (const [cat, tags] of Object.entries(ATTRACT_CATALOG)) if (tags.includes(t)) return cat;
    return 'Другое';
}

export const POINTS = { want_done: 10, fear_gone: 5, dream_step: 25, dream_done: 100 };
export const REWARD_KINDS = ['buff', 'event', 'gift', 'collect'];
export const GIFT_TONES = ['romantic', 'cute', 'funny', 'practical', 'awkward', 'dark'];
export const REWARD_ICONS = ['gift', 'star', 'cake', 'ribbon', 'key', 'flower', 'potion', 'crown', 'note', 'book', 'sun', 'moon', 'heart', 'cup', 'letter', 'feather', 'shield', 'gem'];

const WANT_STATUS = ['active', 'done', 'dropped'];
const FEAR_STATUS = ['active', 'realized', 'gone'];
const TRAIT_KINDS = ['base', 'up', 'new', 'down', 'gone'];
export const TRAIT_GONE_TURNS = 2; // столько ответов ушедшая черта видна зачёркнутой, чтобы её можно было вернуть

// Запас токенов на ответ. Модель останавливают, когда он кончился, — поэтому обрыв = мало запаса.
// Платится только то, что модель реально написала (и продумала), запас лишь задаёт предел.
// «Сам»: считаем по сцене (сколько персонажей, какие блоки, какой разбор) и никогда не выходим за потолок.
// Повторных запросов дневник сам не делает — токены не утекают незаметно.
// Сколько модели думать на разборах дневника. Разбор — извлечение по готовому тексту, долгие размышления ему почти не нужны,
// а у Gemini 3/4 и похожих они съедают весь запас: ответ обрывается, сколько потолок ни поднимай.
export const THINKING_OPTIONS = [
    ['low', 'авто — быстро и качественно (рекомендуется)'],
    ['medium', 'глубже — дать подумать подольше'],
    ['off', 'выкл — сразу писать ответ без размышлений'],
    ['chat', 'как в основном чате'],
];

// Поля запроса для OpenAI-совместимых API: reasoning_effort понимают OpenAI и часть прокси,
// объект reasoning — OpenRouter и прокси по его образцу (rout.my и др.). Неизвестные поля прокси обычно пропускают.
// Черта — свойство характера, а не процесс или поступок: «учится принимать заботу», «начал доверять» — не черты
const NOT_TRAIT = /^(учится|учиться|начал|начала|начинает|стал|стала|становится|пытается|перестал|перестала|перестаёт|перестает|привыкает|позволяет|позволил|позволила|любит|ненавидит|опекает|защищает|боится|хочет|ищет|принимает|доверяет|верит)(\s|$)/i;
export function isTraitName(name) {
    const t = String(name || '').trim();
    return !!t && !NOT_TRAIT.test(t) && t.split(/\s+/).length <= 4;
}

export function thinkingBody(level) {
    if (!level || level === 'chat' || level === 'off' || level === 'none') return {};
    return { reasoning: { effort: level } };
}

// Модели GLM 4.5+ / 5 на OpenAI-совместимых прокси игнорируют reasoning_effort: "low" и уходят в долгие размышления без thinking: { type: "disabled" }.
export const GLM_THINKING_MODEL = /(?:^|[\/_-])glm-(?:4\.[5-9]|[5-9])/i;

// Поле размышлений в зависимости от вида API и модели: OpenRouter ждёт reasoning.effort, стандартный OpenAI-совместимый прокси — reasoning_effort; GLM — thinking.type.
export function thinkingBodyFor(level, apiKind = 'openrouter', model = '') {
    if (!level || level === 'chat') return {};
    const off = level === 'off' || level === 'none';
    if (GLM_THINKING_MODEL.test(model || '')) {
        if (apiKind === 'openai') {
            return (off || level === 'low') ? { thinking: { type: 'disabled' } } : { thinking: { type: 'enabled' }, reasoning_effort: level };
        }
        if (apiKind === 'openrouter') {
            return off ? { reasoning: { enabled: false } } : { reasoning: { effort: level } };
        }
    }
    if (off) {
        if (apiKind === 'openrouter' && model && THINKING_MODEL.test(model)) return { reasoning: { enabled: false } };
        return {};
    }
    if (level === 'low' && model && !THINKING_MODEL.test(model)) return {};
    if (apiKind === 'openai') return { reasoning_effort: level };
    return { reasoning: { effort: level } };
}

// Добавить «reasoning: effort» (или «thinking: { type: disabled }» для GLM) к телу запроса таверны (custom_include_body: YAML или JSON), не трогая то, что там уже есть.
export function includeBodyWithThinking(body, level, model = '') {
    const src = String(body || '');
    if (!level || level === 'chat') return src;
    const off = level === 'off' || level === 'none';
    const t = src.trim();
    if (GLM_THINKING_MODEL.test(model || '') && (off || level === 'low')) {
        if (/(^|\n)\s*["']?thinking["']?\s*:/.test(src)) return src;
        if (t.startsWith('{')) {
            try {
                const j = JSON.parse(t);
                if (j && typeof j === 'object' && !Array.isArray(j)) { j.thinking = { type: 'disabled' }; return JSON.stringify(j); }
            } catch { /* не JSON — дописываем как YAML */ }
        }
        return (t ? t + '\n' : '') + 'thinking:\n  type: disabled';
    }
    if (off) return src;
    if (level === 'low' && model && !THINKING_MODEL.test(model)) return src;
    if (/(^|\n)\s*["']?reasoning["']?\s*:/.test(src)) return src;
    if (t.startsWith('{')) {
        try {
            const j = JSON.parse(t);
            if (j && typeof j === 'object' && !Array.isArray(j)) { j.reasoning = { effort: level }; return JSON.stringify(j); }
        } catch { /* не JSON — дописываем как YAML */ }
    }
    return (t ? t + '\n' : '') + `reasoning:\n  effort: ${level}`;
}

// Новые версии тоже думают: Gemini 3/4 (Argon), GLM 4.5+ и 5, DeepSeek V3.1+/V4, Kimi K2/K3, Grok 3+, Qwen 3, Claude 3.7/4+/Fable/Opus 4+ и т. д.
export const THINKING_MODEL = /gemini-(2\.5|[3-9])|think|reason|deepseek-(r|v3\.[1-9]|v[4-9])|-r1\b|\bo[134](-|$)|gpt-[5-9]|qwq|qwen-?[3-9]|kimi-k[2-9]|glm-(4\.[5-9]|[5-9])|grok-[3-9]|magistral|claude-(opus|sonnet)-[4-9]|claude-3[.-]7|claude-[a-z-]*thinking|claude-fable|(?:^|[/-])(?:opus|sonnet)-[4-9]/i;
export function responseBudget(s, { kind = 'chat', mains = 1, npcs = 0, model = '', boost = 0 } = {}) {
    if (s.budgetMode === 'fixed') return Math.min(TOKENS_MAX, Math.max(TOKENS_MIN, Number(s.responseLength) || 4000));
    const cap = Math.min(TOKENS_MAX, Math.max(2000, Number(s.budgetCap) || 16000));
    const on = MODEL_MODULES.filter(m => s.modules && s.modules[m]).length / MODEL_MODULES.length;
    let need;
    if (kind === 'roster') need = 3000;
    else if (kind === 'dream') need = 1000;
    else if (kind === 'art') need = 2500;
    else if (kind === 'wishes') need = 1400;
    else if (kind === 'rewards') need = 1600;
    else if (kind === 'meme') need = 1400;
    else if (kind === 'test') need = 300;
    else {
        const per = Math.max(1, mains) * 1200 + Math.max(0, npcs) * 550;
        need = 600 + per * Math.max(0.3, on) * (kind === 'chat' ? 1 : 1.6);
    }
    const isThinking = THINKING_MODEL.test(model || '');
    const isProfile = s.source === 'custom' && s.apiKind === 'profile';
    const thinkOff = s.thinking === 'off' || s.thinking === 'none' || (s.thinking === 'low' && GLM_THINKING_MODEL.test(model || '') && !isProfile);
    // Думающие модели и подключения через «Профиль» (где таверна сама задаёт reasoning) тратят много токенов на размышления
    if (isThinking && !thinkOff) {
        const heavy = isProfile || s.thinking === 'chat';
        need += kind === 'test' ? 1500 : (kind === 'meme' ? (isProfile ? 4500 : 3500) : (kind === 'art' ? (heavy ? 9500 : 7500) : (kind === 'chat' ? (heavy ? 10000 : 6000) : (heavy ? 12000 : 8000))));
    } else if (isProfile && kind !== 'test') {
        need += kind === 'meme' ? 4500 : (kind === 'art' ? 7500 : 4000);
    }
    // Если пользователь сам поднял потолок выше 16 000 — отдаём полный потолок только для профилей и реально долго думающих режимов
    // (для thinking: low/off и коротких запросов мема/картинки не раздуваем max_tokens до 32–48k на каждый ход).
    if (cap > 16000 && kind !== 'test' && kind !== 'meme' && kind !== 'art' && (isProfile || (isThinking && !thinkOff && s.thinking !== 'low'))) {
        need = Math.max(need, cap);
    }
    if (boost > 0 && kind !== 'test') need += boost;
    return Math.min(cap, Math.max(1500, Math.ceil(need / 100) * 100));
}

// Оборвался ли ответ: JSON начат, но скобки так и не закрылись (кончился запас).
// Хвост после закрытого JSON («Надеюсь, помогла», </answer>, точка) — это не обрыв.
export function looksCut(raw) {
    let t = String(raw || '');
    t = t.replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '').replace(/^[\s\S]*?<\/think(?:ing)?>/i, '');
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/i);
    if (fence && fence[1].includes('{')) t = fence[1];
    t = t.trim();
    const start = t.indexOf('{');
    if (start < 0) return false;
    if (/[}\]]$/.test(t)) return false;
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < t.length; i++) {
        const ch = t[i];
        if (inStr) {
            if (esc) esc = false;
            else if (ch === '\\') esc = true;
            else if (ch === '"') inStr = false;
            continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === '{' || ch === '[') depth++;
        else if (ch === '}' || ch === ']') { depth--; if (depth <= 0) return false; }
    }
    return true;
}

// Ошибки дневника по видам: что случилось и что с этим сделать.
export function classifyError(err, { raw = '', cut = false, budget = 0, thinking = '' } = {}) {
    const msg = String((err && (err.message || err.error || err)) || '');
    const low = msg.toLowerCase();
    const tok = budget ? ` Сейчас запас: ${budget} токенов.` : '';
    const more = thinking === 'low'
        ? 'Подними потолок запаса в настройках дневника («Подключение»). Если модель всё равно обрывается — значит, её прокси не слушает «сколько думать»: выбери для дневника модель без размышлений.'
        : 'В настройках дневника («Подключение») поставь «Режим размышлений» → «авто»: думающие модели тратят запас на размышления, и на запись не остаётся. Или подними потолок запаса.';
    if (cut) return { kind: 'cut', title: 'Не хватило запаса', text: 'Модель не успела дописать запись: ответ оборвался на середине. Сохранила то, что успело прийти.' + tok, hint: more, settings: true };
    if (/не заполнено|не выбран|выбери профиль/.test(low)) return { kind: 'settings', title: 'Подключение не настроено', text: msg, hint: 'Открой настройки дневника, раздел «Подключение».', settings: true };
    if (/\b(401|403)\b|unauthor|forbidden|invalid.*key|api key|ключ/.test(low)) return { kind: 'auth', title: 'Нет доступа к модели', text: 'Модель отказала в доступе: ключ не подошёл или закончился.', hint: 'Проверь ключ или профиль подключения.', settings: true };
    if (/\b429\b|rate.?limit|quota|too many requests|resource.?exhausted|лимит/.test(low)) return { kind: 'rate', title: 'Модель просит подождать', text: 'Слишком много запросов или закончилась квота.', hint: 'Подожди минуту и попробуй снова.' };
    if (/context|too long|maximum.*(length|tokens)|token limit|prompt is too long|\b413\b|слишком длин/.test(low)) return { kind: 'context', title: 'Слишком длинный запрос', text: 'Чат, карточка и лорбуки не поместились в модель.', hint: 'Уменьши «Сколько последних сообщений читать» или число персонажей, либо сними лишние лорбуки.', settings: true };
    if (/safety|blocked|content.?filter|prohibited|recitation|policy|отказ/.test(low)) return { kind: 'safety', title: 'Модель отказалась отвечать', text: 'Сработал фильтр модели.', hint: 'Попробуй ещё раз или выбери для дневника другую модель.' };
    if (/\b5\d\d\b|overload|unavailable|internal server|bad gateway|timeout|timed out/.test(low)) return { kind: 'server', title: 'Модель сейчас недоступна', text: 'Сервер модели перегружен или не ответил вовремя.', hint: 'Попробуй чуть позже или выбери другую модель.' };
    if (/failed to fetch|network|networkerror|load failed|econn/.test(low)) return { kind: 'network', title: 'Нет связи с моделью', text: 'Запрос не дошёл до модели.', hint: 'Проверь интернет, прокси или адрес API.', settings: true };
    if ((/\b400\b/.test(low) || /deprecated|unsupported|unknown.*(param|field|arg)|not\s+supported|invalid.*(param|field)/.test(low)) && /(temperature|top_p|top_k|reasoning_effort|reasoning|thinkingconfig|thinking_level|thinking_budget|thinking|extra_body)/.test(low)) {
        return { kind: 'param', title: 'Модель не приняла параметр запроса', text: 'Модель или прокси отклонили один из параметров (temperature, reasoning или thinking).', hint: 'Попробуй ещё раз — дневник умеет отключать отвергнутые параметры автоматически, либо выбери другую модель/режим размышлений в «Подключении».', settings: true };
    }
    const empty = !String(raw || '').trim();
    if (/пустой ответ|нет json/.test(low) && (empty || /<\/?think/i.test(raw))) return { kind: 'thinking', title: 'Не хватило запаса на ответ', text: 'Модель потратила весь запас на размышления, и до записи дело не дошло.' + tok, hint: more, settings: true };
    if (/json|испорчен|списка персонажей/.test(low)) return { kind: 'format', title: 'Модель ответила не по форме', text: 'Ответ пришёл, но дневник не смог его прочитать.', hint: 'Попробуй ещё раз. Если повторяется — выбери другую модель для дневника.' + (thinking === 'low' ? '' : ' Думающей модели может не хватать запаса: в «Подключении» поставь «Режим размышлений» → «авто».'), settings: thinking !== 'low' };
    if (/ни одного персонажа/.test(low)) return { kind: 'nochars', title: 'В сцене никого не нашлось', text: 'Модель не вернула ни одного персонажа.', hint: 'Проверь в настройках, кого вести, или нажми «Всё сразу».' };
    return { kind: 'other', title: 'Что-то пошло не так', text: msg || 'Неизвестная ошибка.', hint: 'Попробуй ещё раз.' };
}

// Знак зодиака: считается по дню и месяцу рождения (надёжнее, чем просить модель).
export const ZODIAC = {
    capricorn: { name: 'Козерог', glyph: '♑', el: 'earth', text: 'Земля: честолюбие, выдержка, долгие планы.' },
    aquarius: { name: 'Водолей', glyph: '♒', el: 'air', text: 'Воздух: независимость, необычный взгляд, дружба на расстоянии.' },
    pisces: { name: 'Рыбы', glyph: '♓', el: 'water', text: 'Вода: мечтательность, сострадание, уход в себя.' },
    aries: { name: 'Овен', glyph: '♈', el: 'fire', text: 'Огонь: напор, азарт, первым бросается в бой.' },
    taurus: { name: 'Телец', glyph: '♉', el: 'earth', text: 'Земля: упорство, любовь к комфорту, надёжность.' },
    gemini: { name: 'Близнецы', glyph: '♊', el: 'air', text: 'Воздух: любопытство, живой ум, переменчивость.' },
    cancer: { name: 'Рак', glyph: '♋', el: 'water', text: 'Вода: чувствительность, забота о своих, долгая память на обиды.' },
    leo: { name: 'Лев', glyph: '♌', el: 'fire', text: 'Огонь: гордость, щедрость, любит быть в центре.' },
    virgo: { name: 'Дева', glyph: '♍', el: 'earth', text: 'Земля: внимание к мелочам, порядок, строгость к себе.' },
    libra: { name: 'Весы', glyph: '♎', el: 'air', text: 'Воздух: дипломатичность, чувство меры, нерешительность.' },
    scorpio: { name: 'Скорпион', glyph: '♏', el: 'water', text: 'Вода: страсть, скрытность, не прощает предательства.' },
    sagittarius: { name: 'Стрелец', glyph: '♐', el: 'fire', text: 'Огонь: свобода, прямота, тяга к дальним дорогам.' },
};
const ZODIAC_EDGES = [[20, 'capricorn', 'aquarius'], [19, 'aquarius', 'pisces'], [21, 'pisces', 'aries'], [20, 'aries', 'taurus'], [21, 'taurus', 'gemini'], [21, 'gemini', 'cancer'], [23, 'cancer', 'leo'], [23, 'leo', 'virgo'], [23, 'virgo', 'libra'], [23, 'libra', 'scorpio'], [22, 'scorpio', 'sagittarius'], [22, 'sagittarius', 'capricorn']];
// Примерная дата рождения по знаку — середина знака (если дату не знают, а знак выбрали)
export const ZODIAC_MID = { capricorn: [5, 1], aquarius: [4, 2], pisces: [5, 3], aries: [5, 4], taurus: [5, 5], gemini: [6, 6], cancer: [7, 7], leo: [8, 8], virgo: [8, 9], libra: [8, 10], scorpio: [7, 11], sagittarius: [7, 12] };
export function zodiacOf(d, m) {
    const e = ZODIAC_EDGES[m - 1];
    if (!e || !(d >= 1 && d <= 31)) return '';
    return d < e[0] ? e[1] : e[2];
}
// Свой (выдуманный) календарь: знак считается по месту дня в году — первый месяц календаря ≈ январь,
// длина года своя. Так у «7 Медовика» будет тот же знак, что у дня на том же месте обычного года.
const GREG_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const customMonths = cal => (cal && cal.type === 'custom' && Array.isArray(cal.months) && cal.months.length ? cal.months : null);
export function zodiacOn(cal, d, m) {
    const ms = customMonths(cal);
    if (!ms) return zodiacOf(d, m);
    if (!(m >= 1 && m <= ms.length) || !(d >= 1)) return '';
    const len = x => Math.max(1, Number(x && x.days) || 30);
    const total = ms.reduce((s, x) => s + len(x), 0);
    let idx = 0;
    for (let i = 0; i < m - 1; i++) idx += len(ms[i]);
    idx += Math.min(d, len(ms[m - 1])) - 1;
    let g = Math.min(364, Math.floor((idx + 0.5) / total * 365));
    let mm = 0;
    while (g >= GREG_DAYS[mm]) { g -= GREG_DAYS[mm]; mm++; }
    return zodiacOf(g + 1, mm + 1);
}
// Середина знака в этом календаре — для «выбрала знак, дату не знаю»
export function zodiacMidOn(cal, z) {
    const mid = ZODIAC_MID[z];
    if (!mid) return null;
    const ms = customMonths(cal);
    if (!ms) return { d: mid[0], m: mid[1] };
    let g = mid[0] - 1;
    for (let i = 0; i < mid[1] - 1; i++) g += GREG_DAYS[i];
    const len = x => Math.max(1, Number(x && x.days) || 30);
    const total = ms.reduce((s, x) => s + len(x), 0);
    let idx = Math.min(total - 1, Math.floor((g + 0.5) / 365 * total));
    for (let i = 0; i < ms.length; i++) {
        if (idx < len(ms[i])) return { d: idx + 1, m: i + 1 };
        idx -= len(ms[i]);
    }
    return { d: 1, m: ms.length };
}
// Ориентация: только если прямо названа в карточке, лорбуке, описании персоны или самим героем в чате
export const ORIENTS = {
    hetero: { name: 'гетеросексуальность', short: 'гетеро', text: 'Влечёт к людям противоположного пола.' },
    homo: { name: ['гомосексуальность', 'гей', 'лесбиянка'], short: 'гомо', text: 'Влечёт к людям своего пола.' },
    bi: { name: 'бисексуальность', short: 'би', text: 'Влечёт к людям больше чем одного пола — не обязательно одинаково.' },
    pan: { name: 'пансексуальность', short: 'пан', text: 'Пол не важен: влечёт к человеку, а не к полу.' },
    poly: { name: 'полисексуальность', short: 'поли', text: 'Влечёт к людям нескольких полов, но не всех.' },
    omni: { name: 'омнисексуальность', short: 'омни', text: 'Влечёт к людям любого пола, но пол замечается и влияет на чувства.' },
    ace: { name: 'асексуальность', short: 'асексуальность', text: 'Сексуального влечения нет или почти нет; романтические чувства при этом могут быть.' },
    demi: { name: 'демисексуальность', short: 'деми', text: 'Влечение появляется только после глубокой эмоциональной связи.' },
    gray: { name: 'грейсексуальность', short: 'грей', text: 'Влечение бывает редко, слабо или только при особых условиях.' },
    aro: { name: 'аромантичность', short: 'аромантичность', text: 'Романтической влюблённости нет или почти нет; дружба и привязанность — есть.' },
    andro: { name: 'андросексуальность', short: 'андро', text: 'Влечёт к мужчинам и мужественности.' },
    gyne: { name: 'гинесексуальность', short: 'гине', text: 'Влечёт к женщинам и женственности.' },
    queer: { name: 'квир', short: 'квир', text: 'Ориентация вне привычных рамок — без уточнения.' },
    fluid: { name: 'флюидность', short: 'флюид', text: 'Влечение меняется со временем.' },
    questioning: { name: 'ищет себя', short: 'ищет себя', text: 'Ещё разбирается в своих чувствах и влечении.' },
};
const ORIENT_WORDS = [
    ['questioning', /сомнева|ищет себ|не определил|questioning|unsure/],
    ['demi', /деми|demi/], ['gray', /гре[йи]|gray|grey/], ['aro', /аромант|aromantic|\baro\b/],
    ['ace', /асекс|asexual|\bace\b/], ['andro', /андросекс|androsexual/], ['gyne', /гине|гинесекс|gyne|gyno/],
    ['omni', /омни|omni/], ['poly', /полисекс|polysexual/], ['pan', /^пан$|пансек|pansexual|\bpan\b/],
    ['bi', /^би$|бисекс|\bbi\b|bisexual/], ['fluid', /флюид|fluid/], ['queer', /квир|queer/],
    ['homo', /гомо|(^|[^а-яё])гей|лесби|gay|lesbian|homosexual|\bhomo\b/], ['hetero', /гетеро|натурал|straight|hetero/],
];
export function cleanOrient(v) {
    const x = String(v || '').toLowerCase().trim();
    if (!x) return '';
    if (ORIENTS[x]) return x;
    const hit = ORIENT_WORDS.find(([, re]) => re.test(x));
    return hit ? hit[0] : '';
}
// Ориентация прямо из текста карточки / описания персоны: «Orientation: bi», «Sexuality — straight»,
// «она бисексуалка», «гетеросексуален», «openly gay». Сначала ищем подписанное поле, потом — однозначные слова.
const ORIENT_FIELD = /(?:sexual\s+orientation|orientation|sexuality|sexual\s+preference|preference|ориентаци[яиюей]|сексуальн\S*\s+ориентаци\S*|ориентир\S*)\s*[:=\-—–]+\s*([^\n;|]{1,60})/i;
const ORIENT_STRICT = [
    ['demi', /демисексуал|demisexual|demiromantic|демиромант/i],
    ['gray', /грейсексуал|graysexual|greysexual|gray-?ace|grey-?ace/i],
    ['aro', /аромантик|аромантичн|aromantic/i],
    ['ace', /асексуал|asexual/i],
    ['andro', /андросексуал|androsexual/i],
    ['gyne', /гинесексуал|гинекосексуал|gynesexual|gynosexual/i],
    ['omni', /омнисексуал|omnisexual/i],
    ['poly', /полисексуал|polysexual/i],
    ['pan', /пансексуал|pansexual|панромант|panromantic/i],
    ['bi', /бисексуал|bisexual|biromantic|бироманти|(?:^|[^a-zа-яё])bi-?curious|би-?любопытн/i],
    ['fluid', /сексуально флюид|sexually fluid|fluid sexuality/i],
    ['homo', /гомосексуал|homosexual|лесби[яян]|lesbian|(?:^|[^a-zа-яё])гей(?:$|[^a-zа-яё])|(?:^|[^a-z])gay(?:$|[^a-z])/i],
    ['hetero', /гетеросексуал|heterosexual|(?:^|[^a-z])hetero(?:$|[^a-z])|гетеро(?:$|[^а-яё])|натурал(?:$|[^а-яё])/i],
    ['queer', /(?:^|[^a-z])queer(?:$|[^a-z])|(?:^|[^а-яё])квир(?:$|[^а-яё])/i],
];
export function orientFromText(text) {
    const s = String(text || '');
    if (!s.trim()) return '';
    const f = s.match(ORIENT_FIELD);
    if (f) {
        const v = cleanOrient(f[1].replace(/[*_`"«»]/g, ' ').split(/[,(]/)[0]);
        if (v) return v;
    }
    let best = null;
    for (const [k, re] of ORIENT_STRICT) {
        const m = s.match(re);
        if (m && (best === null || m.index < best.i)) best = { k, i: m.index };
    }
    return best ? best.k : '';
}
// Кусок текста о конкретном герое: от упоминания его имени до имени следующего (для карточек на нескольких героев)
export function textAbout(text, name, others = []) {
    const s = String(text || '');
    const first = String(name || '').split(/\s+/)[0];
    if (!first || first.length < 2) return '';
    const i = s.toLowerCase().indexOf(first.toLowerCase());
    if (i < 0) return '';
    let end = Math.min(s.length, i + 2500);
    for (const o of others) {
        const of = String(o || '').split(/\s+/)[0];
        if (!of || of.length < 2 || of.toLowerCase() === first.toLowerCase()) continue;
        const j = s.toLowerCase().indexOf(of.toLowerCase(), i + first.length + 20);
        if (j > i && j < end) end = j;
    }
    return s.slice(i, end);
}

// Все секции лорбука или карточки о конкретном персонаже (по массиву записей или склеенному тексту с буллитами «• »).
// Не обрывается на первом вхождении и не режется на упоминании чужого имени внутри биографии.
export function loreSectionsFor(lore, name, others = [], opts = {}) {
    const strictTarget = !!(opts && opts.strictTarget);
    const expandNames = v => {
        if (!v) return [];
        if (Array.isArray(v)) return v.flatMap(expandNames);
        if (typeof v === 'object') return [v.name, ...(Array.isArray(v.aliases) ? v.aliases : [])].map(x => String(x || '').trim()).filter(Boolean);
        return [String(v).trim()].filter(Boolean);
    };
    const targets = expandNames(name).filter(n => n.length >= 2);
    if (!targets.length || !lore) return '';
    const othersList = expandNames(others).filter(o => o.length >= 2 && !targets.some(t => sameName(o, t) || namesMatch(o, t)));

    const stemOf = w => (w.length > 4 ? w.slice(0, w.length - 2) : (w.length === 4 ? w.slice(0, 3) : w));
    const compileList = list => list.map(raw => {
        const norm = normText(raw);
        const words = norm.split(' ').filter(Boolean);
        return {
            raw,
            norm,
            words,
            stems: words.map(stemOf),
            first: words[0] || '',
            firstStem: words[0] ? stemOf(words[0]) : '',
            script: nameScript(raw),
            skels: words.map(w => nameSkeleton(w, { cross: true })).filter(Boolean),
        };
    }).filter(d => d.words.length > 0);

    const tDescs = compileList(targets);
    const oDescs = compileList(othersList);
    if (!tDescs.length) return '';

    const wordHitPrep = (w, stem, prep) => {
        if (!w) return false;
        if (w.length === 2) return prep.includes(' ' + w + ' ');
        return prep.includes(' ' + stem);
    };
    const markShared = (descs, counter) => {
        for (const d of descs) {
            d.sharedFirst = d.words.length >= 2 && counter.some(c => c.first === d.first || wordHitPrep(d.first, d.firstStem, ' ' + c.norm + ' '));
        }
    };
    markShared(tDescs, oDescs);
    markShared(oDescs, tDescs);

    const stripRegexKeys = rawKeys => rawKeys.flatMap(k => {
        const s = String(k || '').trim();
        if (!s) return [];
        const m = s.match(/^\/(.+)\/([a-z]*)$/i);
        if (!m) return [s];
        return m[1]
            .replace(/\\[bBsSdDwW]|[$^]/g, ' ')
            .replace(/\(\?[:!=<][^)]*\)/g, ' ')
            .split(/[|()]+/)
            .map(x => x.replace(/\\([.*+?^${}()|[\]\\])/g, '$1').replace(/[*+?{}[\]]/g, '').trim())
            .filter(x => x.length >= 2);
    });

    const parseParts = head => {
        const parts = String(head || '').split(/[,;/—–|]+/).map(x => x.replace(/\([^)]*\)/g, '').trim()).filter(Boolean);
        const normSet = new Set();
        const shortPairs = [];
        for (const p of parts) {
            const np = normText(p);
            if (!np) continue;
            normSet.add(np);
            const pw = np.split(' ');
            if (pw.length <= 3) shortPairs.push({ raw: p, np, script: nameScript(p), skels: pw.map(w => nameSkeleton(w, { cross: true })).filter(Boolean) });
        }
        return { normSet, shortPairs };
    };
    const exactMatchParsed = (descs, parsed, headPrep) => {
        const { normSet, shortPairs } = parsed;
        return descs.some(d => {
            if (normSet.has(d.norm)) return true;
            if (d.words.length >= 2 && d.words.every((w, i) => wordHitPrep(w, d.stems[i], headPrep))) return true;
            const hasStem = d.words.some((w, i) => wordHitPrep(w, d.stems[i], headPrep));
            for (const sp of shortPairs) {
                if (!sp.script || !d.script || sp.script === d.script) {
                    if (hasStem && namesMatch(sp.raw, d.raw)) return true;
                } else if (d.skels.some(s => sp.skels.includes(s))) {
                    if (namesMatch(sp.raw, d.raw)) return true;
                }
            }
            return false;
        });
    };
    const bodyMatch = (descs, prep) => descs.some(d => {
        if (d.words.length === 1) return wordHitPrep(d.words[0], d.stems[0], prep);
        if (d.sharedFirst) return d.words.every((w, i) => wordHitPrep(w, d.stems[i], prep));
        return wordHitPrep(d.first, d.firstStem, prep);
    });
    const firstMentionPos = (descs, prep) => {
        let best = Infinity;
        for (const d of descs) {
            if (d.words.length >= 2 && d.sharedFirst && !d.words.every((w, i) => wordHitPrep(w, d.stems[i], prep))) continue;
            const needle = ' ' + (d.words[0].length === 2 ? d.words[0] + ' ' : d.firstStem);
            const idx = prep.indexOf(needle);
            if (idx >= 0 && idx < best) best = idx;
        }
        return best;
    };
    const classifyHead = (head, headPrep, isProse = false) => {
        const parsed = parseParts(head);
        const tExact = exactMatchParsed(tDescs, parsed, headPrep);
        const oExact = exactMatchParsed(oDescs, parsed, headPrep);
        if (tExact && !oExact) return 'target';
        if (oExact && !tExact) return 'other';
        if (isProse) {
            const tp = firstMentionPos(tDescs, headPrep);
            const op = firstMentionPos(oDescs, headPrep);
            if (op <= 30 && op < tp) return 'other';
            if (tp <= 30 && tp < op) return 'target';
            return '';
        }
        const tLoose = bodyMatch(tDescs, headPrep);
        const oLoose = bodyMatch(oDescs, headPrep);
        if (tLoose && !oLoose) return 'target';
        if (oLoose && !tLoose) return 'other';
        return '';
    };

    const isEntryObj = x => x && typeof x === 'object' && !Array.isArray(x) && (x.content !== undefined || x.keys !== undefined || x.key !== undefined);
    const entryList = Array.isArray(lore) && lore.some(isEntryObj)
        ? lore
        : (!Array.isArray(lore) && typeof lore === 'object' && Object.values(lore).some(isEntryObj) ? Object.values(lore) : null);

    const out = [];
    const seen = new Set();
    const push = s => {
        const t = String(s || '').trim();
        if (!t || seen.has(t)) return;
        seen.add(t);
        out.push(t);
    };

    const splitSubHeaders = text => {
        const src = String(text || '').trim();
        if (!src || !/(?:^|\n)\s*#{1,4}\s+\S/.test(src)) return null;
        const parts = src.split(/(?:^|\n)(?=\s*#{1,4}\s+\S)/).map(x => x.trim()).filter(Boolean);
        if (parts.length < 2) return null;
        return parts.map(part => {
            const firstLine = (part.split('\n')[0] || '').replace(/^\s*#{1,4}\s+/, '').trim();
            const head = stripRegexKeys(firstLine.split(/[,;—–:]+/)).join(', ') || firstLine;
            const cls = classifyHead(head, prepText(head));
            return { part, cls };
        });
    };
    const pushFromSubHeaders = (text, allowBodyFallback) => {
        const subs = splitSubHeaders(text);
        if (!subs) return false;
        // делим на подзаголовки только если хотя бы один из них прямо указывает на персонажа (своего или чужого)
        if (!subs.some(s => s.cls === 'target' || s.cls === 'other')) return false;
        for (const s of subs) {
            if (s.cls === 'target') push(s.part);
            else if (!strictTarget && allowBodyFallback && s.cls !== 'other' && bodyMatch(tDescs, prepText(s.part))) push(s.part);
        }
        return true;
    };
    const isOtherLeading = prep => {
        if (!oDescs.length) return false;
        const tp = firstMentionPos(tDescs, prep);
        const op = firstMentionPos(oDescs, prep);
        return op <= 35 && op < tp;
    };

    if (entryList) {
        for (const e of entryList) {
            if (!e || e.disable) continue;
            const body = String(e.content || '').trim();
            if (!body) continue;
            if (pushFromSubHeaders(body, true)) continue;
            const rawKeys = [].concat(e.name || [], e.comment || [], e.key || [], e.keys || []);
            const keys = stripRegexKeys(rawKeys);
            const headStr = keys.join(', ');
            const cls = keys.length ? classifyHead(headStr, prepText(headStr)) : '';
            if (cls === 'target') {
                const plainKeys = [].concat(e.key || [], e.keys || []).map(x => String(x || '').trim()).filter(k => k && !/^\/.*\/[a-z]*$/i.test(k));
                const title = [e.comment || e.name, plainKeys.slice(0, 4).join(', ')].filter(Boolean).join(' — ');
                push(title ? `${title}: ${body}` : body);
            } else if (!strictTarget && cls !== 'other') {
                const bodyPrep = prepText(body);
                if (bodyMatch(tDescs, bodyPrep) && !isOtherLeading(bodyPrep)) push(body);
            }
        }
        return out.join('\n\n');
    }

    const raw = Array.isArray(lore) ? lore.map(x => String(x || '')).filter(Boolean).join('\n\n') : String(lore || '');
    if (!raw.trim()) return '';
    const cleaned = raw.replace(/(?:^|\n)\[(?:Лорбук|Карточка)[^\n\]]*\]\s*/g, '\n\n');
    const bullets = cleaned.split(/(?:^|\n)(?=•\s)/).map(x => x.trim()).filter(Boolean);
    if (bullets.some(b => b.startsWith('•'))) {
        for (const b of bullets) {
            const plain = b.replace(/^•\s*/, '');
            if (pushFromSubHeaders(plain, true)) continue;
            const colonIdx = plain.search(/[:\n]/);
            const rawHead = colonIdx > 0 ? plain.slice(0, colonIdx) : plain.slice(0, 120);
            const head = stripRegexKeys(rawHead.split(/[,;—–]+/)).join(', ') || rawHead;
            const cls = classifyHead(head, prepText(head));
            if (cls === 'target') push(b);
            else if (!strictTarget && cls !== 'other') {
                const plainPrep = prepText(colonIdx > 0 ? plain.slice(colonIdx + 1) : plain);
                if (bodyMatch(tDescs, plainPrep) && !isOtherLeading(plainPrep)) push(b);
            }
        }
        return out.join('\n\n');
    }

    // Обычная карточка/текст без буллитов: сначала пробуем явные подзаголовки (## Имя), затем делим по абзацам
    if (pushFromSubHeaders(cleaned, true)) return out.join('\n\n');
    let blocks = cleaned.split(/(?:\r?\n){2,}|(?=(?:^|\n)\s*(?:#{1,4}\s|(?:name|имя)\s*:))/i).map(x => x.trim()).filter(Boolean);
    if (blocks.length <= 1 && othersList.length) {
        const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const starters = [...targets, ...othersList].map(n => n.split(/\s+/)[0]).filter(w => w.length >= 2).map(escRe);
        if (starters.length) {
            const splitRe = new RegExp(`(?:^|\\n)(?=\\s*(?:[-*•]\\s*)?(?:\\*{1,2})?(?:(?:name|имя)\\s*:\\s*)?(?:${starters.join('|')})(?:$|[^а-яёa-z]))`, 'i');
            const lineBlocks = cleaned.split(splitRe).map(x => x.trim()).filter(Boolean);
            if (lineBlocks.length > 1) blocks = lineBlocks;
        }
    }
    for (const blk of blocks) {
        const firstLine = blk.split('\n')[0] || '';
        const hasDelim = firstLine.includes(':') || /\s[—–]\s/.test(firstLine);
        const opening = hasDelim
            ? firstLine.split(/[:—–]/)[0].trim()
            : (firstLine.split(/[.!?]\s+/)[0] || '').slice(0, 80);
        const isProse = !hasDelim && normText(opening).split(' ').length > 3;
        const cls = classifyHead(opening, prepText(opening), isProse);
        if (cls === 'target') push(blk);
        else if (!strictTarget && cls !== 'other') {
            const blkPrep = prepText(blk);
            if (bodyMatch(tDescs, blkPrep) && !isOtherLeading(blkPrep)) push(blk);
        }
    }
    return out.join('\n\n');
}

export function resetBornOrientChecks(state) {
    if (!state || !state.characters) return;
    for (const c of Object.values(state.characters)) {
        if (!c) continue;
        delete c.bornChecked;
        delete c.orientChecked;
    }
}
export function orientName(key, g) {
    const o = ORIENTS[key];
    if (!o) return '';
    if (!Array.isArray(o.name)) return o.name;
    return g === 'm' ? o.name[1] : (g === 'f' ? o.name[2] : o.name[0]);
}

export function cleanZodiac(v) {
    const x = String(v || '').toLowerCase().trim();
    if (!x) return '';
    if (ZODIAC[x]) return x;
    const hit = Object.entries(ZODIAC).find(([, z]) => z.name.toLowerCase() === x);
    return hit ? hit[0] : '';
}
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'ма', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONTHS_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export const MONTH_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
// Дата рождения из того, как её написала модель: 14.03.1968, 14.03, 1968-03-14, «14 марта 1968», «March 14, 1968».
export function parseBorn(v, cal = null) {
    const t = String(v || '').toLowerCase().trim();
    if (!t) return null;
    let d, m, y;
    const maxM = (cal && cal.type === 'custom' && Array.isArray(cal.months) && cal.months.length) ? cal.months.length : 12;
    // только год рождения: «1969», «1969 г.», «62 год Пакта» не берём — это эра выдуманного мира, её поймёт модель
    const yearOnly = t.match(/^(\d{3,4})\s*(г\.?|год|года)?$/);
    if (yearOnly) return +yearOnly[1] >= 100 ? { y: +yearOnly[1] } : null;
    let r = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (r) { y = +r[1]; m = +r[2]; d = +r[3]; }
    if (!r && (r = t.match(/(\d{1,2})\s*[./]\s*(\d{1,2})(?:\s*[./]\s*(\d{2,4}))?/))) { d = +r[1]; m = +r[2]; y = r[3] ? +r[3] : undefined; }
    if (!r && (r = t.match(/(\d{1,2})\s+([а-яё]+)(?:\s+(\d{3,4}))?/))) {
        d = +r[1];
        const w = r[2];
        m = w.startsWith('ма') ? (w.startsWith('мар') ? 3 : 5) : MONTHS.findIndex(x => w.startsWith(x)) + 1;
        if (!(m >= 1) && cal && cal.type === 'custom' && Array.isArray(cal.months)) {
            const ci = cal.months.findIndex(mo => mo && [mo.name, mo.gen].some(nm => nm && String(nm).toLowerCase().replace(/ё/g, 'е').startsWith(w.replace(/ё/g, 'е').slice(0, 3))));
            if (ci >= 0) m = ci + 1;
        }
        y = r[3] ? +r[3] : undefined;
    }
    if (!r && (r = t.match(/(\d{1,2})(?:st|nd|rd|th)?(?:\s+of)?\s+([a-z]{3,})\.?(?:,?\s+(\d{3,4}))?/)) && MONTHS_EN.some(x => r[2].startsWith(x))) {
        d = +r[1];
        m = MONTHS_EN.findIndex(x => r[2].startsWith(x)) + 1;
        y = r[3] ? +r[3] : undefined;
    } else if (r && !MONTHS_EN.some(x => (r[2] || '').startsWith(x)) && !/^\d/.test(r[2] || '')) r = null;
    if (!r && (r = t.match(/([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{3,4}))?/))) {
        m = MONTHS_EN.findIndex(x => r[1].startsWith(x)) + 1;
        d = +r[2];
        y = r[3] ? +r[3] : undefined;
    }
    const maxD = (cal && cal.type === 'custom' && Array.isArray(cal.months) && cal.months[m - 1] && cal.months[m - 1].days)
        ? Math.max(31, Number(cal.months[m - 1].days) || 31)
        : 31;
    if (!(m >= 1 && m <= maxM && d >= 1 && d <= maxD)) return null;
    if (y !== undefined && y < 100) y = undefined;
    return y ? { d, m, y } : { d, m };
}
// Дата рождения прямо из текста карточки или персоны — на случай, если модель её пропустила:
// «born March 14, 1961», «Date of birth: 14.03.1961», «родился 14 марта 1961», «День рождения: 14.03»
export function bornFromText(text) {
    const t = String(text || '');
    const pats = [
        /\b(?:born|date of birth|birth ?date|birthday|b-day|d\.?o\.?b\.?)\s*(?:on|in|:|-|—|–)?\s*([^\n;()\[\]|]{3,40})/gi,
        /(?:родил(?:ся|ась|ось)|дата рождения|день рождения|д\.\s?р\.)\s*(?:в|:|-|—|–)?\s*([^\n;()\[\]|]{3,40})/gi,
        /\d{1,3}\s*(?:years?\s+old|y\.?\s*o\.?|лет|года|год)[^(\n]{0,12}\(([^)\n]{3,50})\)/gi,
    ];
    // Ищем по всем совпадениям: «born and raised in Leningrad» выше «Birthday: January 9th» не должно глушить дату.
    let yearOnly = null, withDay = null;
    for (const re of pats) {
        re.lastIndex = 0;
        for (let m; (m = re.exec(t));) {
            // следующий поиск — сразу после ключевого слова: «Born in 1990. Birthday: Jan 9» даёт оба куска
            re.lastIndex = m.index + Math.max(1, m[0].length - m[1].length);
            const raw = m[1].split(/[;|]/)[0].split(/[.!?]\s+(?=\p{Lu})/u)[0].replace(/^[*_\s]+/, '').replace(/^(on|in|the|в)\s+/i, '').replace(/\s+(года|г\.|год)\b.*$/i, '').trim();
            const b = parseBorn(raw) || parseBorn(raw.split(/[,.](?=\s*[^\d\s])/)[0]);
            if (b && b.d) { if (b.y) return b; if (!withDay) withDay = b; continue; }
            if (b && b.y && !yearOnly) { yearOnly = b; continue; }
            const ym = raw.match(/^(\d{4})(?!\d)/);
            if (ym && +ym[1] >= 100 && !yearOnly) yearOnly = { y: +ym[1] };
        }
    }
    if (withDay) return yearOnly ? { ...withDay, y: yearOnly.y } : withDay;
    return yearOnly;
}

// Возраст прямо из текста карточки или персоны («Age: 21», «Возраст: 34», «21 years old», «21 год») — если модель его пропустила.
export function ageFromText(text) {
    const t = String(text || '');
    const explicit = [
        /(?:^|[\n;|,(\[])\s*(?:\*{1,2}|_{1,2})?(?:age|возраст)(?:\*{1,2}|_{1,2})?\s*[:=—–-]\s*(?:\*{1,2}|_{1,2})?\s*(?:about\s+|approx\.?\s+|около\s+|~)?(\d{1,3})(?=$|[\s.,;!?)}\]_*])/gi,
        /(?:^|[\s.,(\["«])(?:age|возраст)\s+(?:is\s+)?(?:\*{1,2}|_{1,2})?(\d{1,3})(?=$|[\s.,;!?)}\]_*])/gi,
    ];
    const EXP_PRE_BAD = /(?:^|[^а-яёa-z])(?:at|by|since|until|from|before|after|в\s+возрасте|с\s+возраста|до\s+возраста|к\s+возрасту)\s*$/i;
    for (const re of explicit) {
        for (const m of t.matchAll(re)) {
            const kwOff = m[0].search(/[\p{L}*_]/u);
            const kwIdx = m.index + (kwOff >= 0 ? kwOff : 0);
            const before = t.slice(Math.max(0, kwIdx - 24), kwIdx);
            if (EXP_PRE_BAD.test(before)) continue;
            const a = parseInt(m[1], 10);
            if (a > 0 && a < 1000) return a;
        }
    }
    const PREP_BEFORE = /(?:^|[^а-яёa-z])(?:в\s+возрасте|с\s+возраста|до\s+возраста|к\s+возрасту|at\s+(?:the\s+)?age(?:\s+of)?|в|во|с|со|до|после|к|ко|на|за|через|спустя|уже|целых|долгих|всего|прошло|прош[её]л|старше\s+на|младше\s+на|разниц[аеы]\s+(?:в\s+)?|at|by|since|until|till|from|before|after|for|over|within|older\s+by|younger\s+by)\s*$/i;
    const VERB_BEFORE = /(?:^|[^а-яёa-z])(?:жив[её]т|жил|жила|жили|работает|работал|работала|работали|знаком\S*|друж\S*|друз\S*|вместе|провел\S*|пров[её]л|прожил\S*|проучил\S*|встреча\S*|занима\S*|учи\S*|spent|lived|worked|known\s+for|married\s+for|train\S*|stud\S*|dating|together)(?=$|[^а-яёa-z])/i;
    const AFTER_BAD = /^\s*(?:назад|спустя|позже|раньше|впер[её]д|тому\s+назад|старше|младше|стажа?|опыта?|брака?|службы?|в\s+тюрьме|в\s+армии|в\s+этом\s+городе|в\s+школе|в\s+институте|на\s+работе|в\s+браке|подряд|кряду|ago|later|earlier|older|younger|of\s+(?:work|service|experience|marriage|prison|training)|in\s+(?:prison|jail|exile|this\s+city|a\s+row)|at\s+school|straight)(?=$|[^а-яёa-z])/i;
    const m2Re = /(?:^|[\s.,(\["«])(\d{1,3})\s*(?:years?\s+old|y\.?\s*o\.?|лет|года|год)(?=$|[\s.,;!?)}\]])/gi;
    for (const m of t.matchAll(m2Re)) {
        const numStart = m.index + m[0].indexOf(m[1]);
        const numEnd = m.index + m[0].length;
        const before = t.slice(Math.max(0, numStart - 35), numStart);
        const beforeClause = before.split(/[.!?;:\n,]/).pop() || '';
        const after = t.slice(numEnd, Math.min(t.length, numEnd + 30));
        const afterClause = after.split(/[.!?;:\n,]/)[0] || '';
        if (PREP_BEFORE.test(before) || VERB_BEFORE.test(beforeClause) || AFTER_BAD.test(afterClause)) continue;
        const a = parseInt(m[1], 10);
        if (a > 0 && a < 1000) return a;
    }
    // Компактные био-строки из карточек и лорбуков: «Alira, 22, female», «Female, 3, born...», «54, 182 cm»
    const bioRes = [
        /(?:^|[.,;\n|(]\s*)(\d{1,3})\s*[,/]\s*(?:female|male|woman|man|girl|boy|non-?binary|женщина|мужчина|девушка|парень|жен(?:ский)?|муж(?:ской)?)(?=$|[\s.,;!?)}\]])/gi,
        /(?:^|[.,;\n|(]\s*)(?:female|male|woman|man|girl|boy|non-?binary|женщина|мужчина|девушка|парень|жен|муж)\s*[,/]\s*(\d{1,3})(?=$|[\s.,;!?)}\]])/gi,
        /(?:^|[.,;\n|(]\s*)(\d{1,3})\s*[,/]\s*(?:\d{2,3}\s*(?:cm|см)|\d\s*['′]\s*\d{1,2})/gi,
    ];
    for (const re of bioRes) {
        for (const m of t.matchAll(re)) {
            const numStart = m.index + m[0].indexOf(m[1]);
            const before = t.slice(Math.max(0, numStart - 20), numStart);
            if (PREP_BEFORE.test(before)) continue;
            const a = parseInt(m[1], 10);
            if (a >= 1 && a <= 900) return a;
        }
    }
    return null;
}

export function bornText(b, cal = null) {
    if (!b) return '';
    if (!b.d || !b.m) return b.y ? `${b.y} г. (день неизвестен)` : '';
    const ms = customMonths(cal);
    const mon = ms ? ((ms[b.m - 1] && (ms[b.m - 1].gen || ms[b.m - 1].name)) || MONTH_GEN[b.m - 1]) : MONTH_GEN[b.m - 1];
    return `${b.approx ? 'около ' : ''}${b.d} ${mon}${b.y ? ' ' + b.y : ''}`;
}

// Тип личности (16 типов, как в тесте 16personalities) и темперамент — из характера по карточке и лорбуку.
export const PTYPES = {
    INTJ: 'Архитектор', INTP: 'Логик', ENTJ: 'Командир', ENTP: 'Полемист',
    INFJ: 'Заступник', INFP: 'Посредник', ENFJ: 'Протагонист', ENFP: 'Активист',
    ISTJ: 'Логист', ISFJ: 'Защитник', ESTJ: 'Менеджер', ESFJ: 'Консул',
    ISTP: 'Виртуоз', ISFP: 'Авантюрист', ESTP: 'Предприниматель', ESFP: 'Артист',
};
// Группа типа: аналитики (NT), дипломаты (NF), стражи (SJ), искатели (SP).
export function ptypeGroup(code) {
    const c = String(code || '');
    if (c[1] === 'N') return c[2] === 'T' ? 'analyst' : 'diplomat';
    if (c[1] === 'S') return c[3] === 'J' ? 'sentinel' : 'explorer';
    return '';
}
export const PTYPE_GROUPS = { analyst: 'Аналитики', diplomat: 'Дипломаты', sentinel: 'Стражи', explorer: 'Искатели' };
export const TEMPERS = { choleric: 'холерик', sanguine: 'сангвиник', phlegmatic: 'флегматик', melancholic: 'меланхолик' };
const TEMPER_RU = { холерик: 'choleric', сангвиник: 'sanguine', флегматик: 'phlegmatic', меланхолик: 'melancholic' };
export function cleanPtype(v) {
    const m = String(v || '').toUpperCase().replace(/[^A-Z-]/g, '').match(/^([EI][SN][TF][JP])(?:-?([AT]))?$/);
    return m ? m[1] + (m[2] ? '-' + m[2] : '') : '';
}
export function cleanTemper(v) {
    const x = String(v || '').toLowerCase().trim();
    if (TEMPERS[x]) return x;
    return TEMPER_RU[x] || '';
}
const TONES = ['good', 'bad', 'mid'];
const WEIGHTS = ['light', 'medium', 'deep'];

// Сколько ответов живёт эмоция в зависимости от силы: [минимум, по умолчанию, максимум].
export const WEIGHT_TURNS = {
    light: [1, 2, 2],
    medium: [2, 4, 6],
    deep: [6, 12, 25],
};

const MAX_MOODLETS = 8;
export const GOAL_LINGER = 3; // столько ответов исполненное желание и сбывшийся страх ещё видны (и влияют на поведение)
export const MAX_GOALS = 4;
const MAX_TRAITS = 8;
const TRAIT_COOLDOWN = 3; // столько обновлений после изменения характера новые изменения не принимаются
const DREAM_COOLDOWN = 6; // мечта меняется редко: не чаще, чем раз в столько обновлений
export const SHOWN_MOODLETS = 3; // столько эмоций видно сразу, остальные — под «ещё»

// Варианты числовых настроек — одни и те же в настройках и в быстрых кнопках пустого дневника.
export const CONTEXT_OPTIONS = [2, 4, 6, 8, 10, 15, 20];
export const CATCHUP_OPTIONS = [6, 8, 10, 12, 15, 20, 30];
export const BUDGET_CAP_OPTIONS = [4000, 8000, 12000, 16000, 24000, 32000, 48000, 64000];
export const TOKENS_MIN = 1000, TOKENS_MAX = 200000;
export const RESPONSE_LENGTH_OPTIONS = [2000, 4000, 6000, 8000, 12000, 16000, 24000, 32000];

// Одна настройка силы влияния притяжения → тон подсказки и её глубина в чате.
export const ATTR_POWER = {
    max: ['strong', 1], strong: ['strong', 2], medium: ['medium', 4], soft: ['light', 6], faint: ['light', 10], none: ['none', 4],
};

export function applyAttrPower(s) {
    const [inf, depth] = ATTR_POWER[s.attrPower] || ATTR_POWER.medium;
    s.attrInfluence = inf;
    s.attrDepth = depth;
    return s;
}

export function mergeSettings(saved) {
    const s = Object.assign({}, DEFAULT_SETTINGS, saved || {});
    s.modules = Object.assign({}, DEFAULT_SETTINGS.modules, (saved && saved.modules) || {});
    s.moodTurns = Object.assign({}, DEFAULT_SETTINGS.moodTurns, (saved && saved.moodTurns) || {});
    s.toastKinds = Object.assign({}, (saved && saved.toastKinds && typeof saved.toastKinds === 'object') ? saved.toastKinds : {});
    s.rosters = Object.assign({}, (saved && saved.rosters) || {});
    s.collapsed = Object.assign({}, (saved && saved.collapsed) || {});
    if (s.theme === 'auto') s.theme = 'diary';
    // раньше было две настройки притяжения — сводим к одной
    if (!(saved && saved.attrPower) && saved && (saved.attrInfluence || saved.attrDepth)) {
        const inf = saved.attrInfluence || 'medium';
        const d = Number(saved.attrDepth) || 4;
        s.attrPower = inf === 'none' ? 'none' : inf === 'light' ? (d >= 10 ? 'faint' : 'soft') : inf === 'strong' ? (d <= 1 ? 'max' : 'strong') : 'medium';
    }
    if (!ATTR_POWER[s.attrPower]) s.attrPower = 'medium';
    applyAttrPower(s);
    if (s.theme === 'grimoire') s.theme = 'herbal'; // гримуар заменён травницей
    if (!s.maxCharsV2) { if (Number(s.maxChars) === 4) s.maxChars = 12; s.maxCharsV2 = true; } // старое значение по умолчанию: с НПС мало (одноразовая миграция)
    if (s.source === 'profile') { s.source = 'custom'; s.apiKind = 'profile'; }
    if (!['русском', 'английском'].includes(s.language)) s.language = 'русском';
    if (!Array.isArray(s.apiModels)) s.apiModels = [];
    {
        const VALID_KINDS = new Set(['profile', 'openrouter', 'openai', 'gemini']);
        s.apiPresets = Array.isArray(s.apiPresets)
            ? s.apiPresets
                .filter(p => p && typeof p === 'object' && typeof p.id === 'string' && p.id.trim())
                .map(p => ({
                    id: String(p.id).trim().slice(0, 64),
                    name: String(p.name || 'Пресет').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Пресет',
                    apiKind: VALID_KINDS.has(p.apiKind) ? p.apiKind : 'openai',
                    profileId: String(p.profileId || ''),
                    apiEndpoint: String(p.apiEndpoint || '').trim().slice(0, 240),
                    apiKey: String(p.apiKey || ''),
                    apiModel: String(p.apiModel || '').trim().slice(0, 160),
                    apiModels: Array.isArray(p.apiModels) ? p.apiModels.map(x => String(x || '').trim()).filter(Boolean).slice(0, 300) : [],
                }))
                .slice(0, 30)
            : [];
        s.apiPresetId = typeof s.apiPresetId === 'string' && s.apiPresets.some(p => p.id === s.apiPresetId) ? s.apiPresetId : '';
    }
    s.volume = Math.max(0, Math.min(100, Number.isFinite(Number(s.volume)) ? Number(s.volume) : 50));
    if (!['auto', 'fixed'].includes(s.budgetMode)) s.budgetMode = 'auto';
    s.budgetCap = Math.max(2000, Math.min(TOKENS_MAX, Number(s.budgetCap) || 16000));
    // старый потолок 8000 думающим моделям мал — один раз поднимаем до 16000 (это только потолок: платишь за написанное)
    if (!s.capV2) { if (Number(s.budgetCap) === 8000) s.budgetCap = 16000; s.capV2 = true; }
    if (s.thinking === 'high') s.thinking = 'medium';
    if (!THINKING_OPTIONS.some(([k]) => k === s.thinking)) s.thinking = 'low';
    if (!['all', 'last'].includes(s.infobarWhere)) s.infobarWhere = 'all';
    s.responseLength = Math.max(TOKENS_MIN, Math.min(TOKENS_MAX, Number(s.responseLength) || 4000));
    delete s.badges;
    delete s.track;
    delete s.trackList;
    // картинок к мемам больше нет: мемы — вёрстка дневника
    delete s.memeImg;
    delete s.memeImgExt;
    delete s.memeImgUrl;
    delete s.memeImgKey;
    delete s.memeImgModel;
    delete s.clockStep; // шаг часов теперь по смыслу сцены
    if (!['slow', 'normal', 'fast', 'manual'].includes(s.clockPace)) s.clockPace = 'normal';
    s.diag = false; // теги влияния и меню проверки убраны
    if (!(saved && saved.achPct) && saved && saved.achRate) s.achPct = achPctOf({ achRate: saved.achRate });
    s.achPct = achPctOf(s);
    // раньше было два переключателя (вещи и подарки) — теперь один
    if (saved && (saved.artAutoItems !== undefined || saved.artAutoGifts !== undefined) && saved.artAuto === undefined) s.artAuto = saved.artAutoItems !== false || saved.artAutoGifts !== false;
    delete s.artAutoItems;
    delete s.artAutoGifts;
    if (![1, 2, 3, 5, 10, 15, 20, 30].includes(Number(s.shopEvery))) s.shopEvery = [1, 2, 3, 5, 10, 15, 20, 30].reduce((a, b) => (Math.abs(b - s.shopEvery) < Math.abs(a - s.shopEvery) ? b : a), 10);
    return s;
}

export function emptyState() {
    return { characters: {}, order: [] };
}

function str(v, max = 200) {
    if (v === undefined || v === null) return '';
    return String(v).replace(/\s+/g, ' ').trim().slice(0, max);
}

function num(v, min, max, def) {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, Math.round(n)));
}

function oneOf(v, list, def) {
    const s = String(v || '').toLowerCase().trim();
    return list.includes(s) ? s : def;
}

export function normText(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function sameName(a, b) {
    return normText(a) === normText(b);
}

// Смена персоны: отношения персонажей к игроку (впечатление, дружба и романтика, совместимость, знакомство) у каждой
// персоны свои. Уходя с персоны, кладём их в c.byPersona[имя], к новой — достаём её прежние (или начинаем с чистого листа).
// Прежний герой игрока становится обычным персонажем, вернувшийся — снова «ты». Повторный вызов ничего не меняет.
const PERSONA_REL = ['impression', 'rel', 'relLog', 'attitude', 'chem', 'chemNow', 'met', 'heard', 'unmet', 'heardV'];
export function swapPersona(state, userName) {
    if (!state || !state.characters || !userName) return false;
    const chars = state.characters;
    let prev = state.personaName;
    if (!prev) {
        const k = Object.keys(chars).find(x => chars[x] && chars[x].persona);
        prev = k ? (chars[k].name || k) : '';
    }
    if (!prev || samePerson(prev, userName)) {
        if (!state.personaName) state.personaName = userName;
        return false;
    }
    // дневник прежней персоны целиком откладываем в архив: пока она обычный персонаж, его не тронут ни разборы, ни угасание
    const archive = state.personaArchive && typeof state.personaArchive === 'object' ? state.personaArchive : (state.personaArchive = {});
    const backKey = Object.keys(archive).find(n => samePerson(n, userName));
    if (!Array.isArray(state.order)) state.order = Object.keys(chars);
    if (backKey && !Object.keys(chars).some(k => samePerson(k, userName) || samePerson(chars[k] && chars[k].name, userName))) {
        const rec = archive[backKey];
        const key = rec.name || userName;
        chars[key] = rec;
        if (!state.order.includes(key)) state.order.push(key);
    }
    for (const [k, c] of Object.entries(chars)) {
        if (!c) continue;
        if (samePerson(k, prev) || samePerson(c.name, prev)) {
            if (c.persona) archive[normText(prev)] = JSON.parse(JSON.stringify(Object.assign({}, c, { persona: true })));
            delete c.persona;
            c.wasPersona = true;
            continue;
        }
        if (samePerson(k, userName) || samePerson(c.name, userName)) {
            if (backKey) { chars[k] = Object.assign(JSON.parse(JSON.stringify(archive[backKey])), { persona: true }); delete chars[k].wasPersona; }
            else { c.persona = true; delete c.wasPersona; }
            continue;
        }
        const bag = c.byPersona && typeof c.byPersona === 'object' ? c.byPersona : (c.byPersona = {});
        const snap = {};
        for (const f of PERSONA_REL) if (c[f] !== undefined) snap[f] = c[f];
        bag[normText(prev)] = snap;
        for (const f of PERSONA_REL) delete c[f];
        const back = Object.keys(bag).find(n => samePerson(n, userName));
        if (back) Object.assign(c, bag[back]);
    }
    state.personaName = userName;
    return prev;
}

function translitPersonWord(word) {
    let w = normText(word);
    if (!w) return '';
    // Контекстная транслитерация йотированных гласных до посимвольной замены
    w = w
        .replace(/[ьъ]я/g, 'ia')
        .replace(/[ьъ]ю/g, 'iu')
        .replace(/[ьъ]е/g, 'ie')
        .replace(/[ьъ]ё/g, 'io')
        .replace(/[ьъ]и/g, 'i')
        .replace(/(^|[аеёиоуыэюя])я/g, '$1ia')
        .replace(/(^|[аеёиоуыэюя])ю/g, '$1iu')
        .replace(/(^|[аеёиоуыэюя])ё/g, '$1io')
        .replace(/ия\b/g, 'ia')
        .replace(/ий\b/g, 'i')
        .replace(/ый\b/g, 'i')
        .replace(/ей\b/g, 'ei');
    w = w.split('').map(ch => TRANSLIT[ch] ?? ch).join('');
    if (!w) return '';
    return w
        .replace(/dzh|dj/g, 'j')
        .replace(/^ju(?=[lmnr])/g, 'iu')
        .replace(/^y(?=[aeou])/g, '')
        .replace(/^i(?=[aeou])/g, '')
        .replace(/([aeiou])y(?=[aeou])/g, '$1i')
        .replace(/([bcdfghjklmnpqrstvwxz])y(?=[aeou])/g, '$1i')
        .replace(/iya\b/g, 'ia')
        .replace(/ya\b/g, 'ia')
        .replace(/iyu\b/g, 'iu')
        .replace(/yu\b/g, 'iu')
        .replace(/ii\b|iy\b|y\b/g, 'i')
        .replace(/ey\b/g, 'ei')
        .replace(/ph/g, 'f')
        .replace(/th/g, 't')
        .replace(/c(?=[eiy])/g, 's')
        .replace(/[cq]/g, 'k')
        .replace(/w/g, 'v')
        .replace(/x/g, 'ks')
        .replace(/y/g, 'i')
        .replace(/kh/g, 'h')
        .replace(/(.)\1+/g, '$1')
        .replace(/i(?=[auo])/g, 'i');
}

// Извлекает явные варианты имени самой персоны из её описания и лорбука (например: «Full Name: Ulyana Volkova (Ульяна Волкова)»).
const SELF_NAME_LABEL_RE = /(?:^|\n|[-•*·]\s*)\s*(?:\*{0,2}(?:full\s*name|name|имя|фио|полное\s+имя)\*{0,2}\s*[:—–-]\s*)([^\n]{2,120})/gi;
const PERSONA_REL_WHO_RE = /(?:^|[\s,;(])(мать|мама|отец|папа|сестр[аы]|брат[а]?|бабушк[аи]|дедушк[аи]|т[её]т[яи]|дяд[яи]|доч[ьи]|сын[а]?|жен[аы]|муж[а]?|невест[аы]|жених[а]?|подруг[аи]|друг|бывш(?:ий|ая)|кузин[аы]|кузен[а]?|мачех[аи]|отчим[а]?|внук|внучк[аи]|племянни[кц]|mother|father|mom|dad|sister|brother|grandmother|grandfather|aunt|uncle|daughter|son|wife|husband|fiance|friend|ex)(?=$|[\s,;.)!?])/i;

function splitNameParts(raw) {
    return String(raw || '')
        .split(/\s*[/|;]\s*|\s*\(\s*|\s*\)\s*/)
        .map(s => s.replace(/^[\s"'«»*•—–-]+|[\s"'«»*•—–.,;:!?]+$/g, '').trim())
        .filter(s => s.length >= 2 && s.length <= 60 && !/\d/.test(s) && s.split(/\s+/).length <= 4);
}

export function extractPersonaAliases(userName, personaText = '') {
    const out = [];
    const seen = new Set();
    const add = v => {
        const clean = str(v, 60).replace(/^[\s"'«»*•—–-]+|[\s"'«»*•—–.,;:!?]+$/g, '').trim();
        const key = normText(clean);
        if (!key || seen.has(key) || (userName && sameName(clean, userName))) return;
        seen.add(key);
        out.push(clean);
    };
    if (!userName || !personaText) return out;
    const text = String(personaText || '');
    for (const m of text.matchAll(SELF_NAME_LABEL_RE)) {
        for (const cand of splitNameParts(m[1])) {
            if (samePerson(cand, userName)) add(cand);
        }
    }
    return out.slice(0, 8);
}

// Совпадает ли имя с персоной игрока с учётом транслита и псевдонимов из карточки персоны.
// Защита: если имя игрока однословное («Ulyana»), а кандидат имеет другую фамилию при известном полном имени персоны — это другой человек.
export function isPersonaMatch(candidate, userName, personaAliases = []) {
    if (!candidate || !userName) return false;
    if (sameName(candidate, userName)) return true;
    const aliases = Array.isArray(personaAliases) ? personaAliases.filter(Boolean) : [];
    if (aliases.some(a => sameName(candidate, a))) return true;
    const tok = x => normText(x).split(/[\s.,«»"'()-]+/).filter(w => w.length >= 2 && !NAME_PARTICLES.has(w));
    const uTok = tok(userName);
    const cTok = tok(candidate);
    if (uTok.length === 1 && cTok.length >= 2) {
        const fullAliases = aliases.filter(a => tok(a).length >= 2);
        if (fullAliases.length) {
            return fullAliases.some(a => {
                const aTok = tok(a);
                const sa = nameScript(a), sc = nameScript(candidate);
                const cross = !!(sa && sc && sa !== sc);
                const eq = (x, y) => x === y || (cross && translitPersonWord(x) === translitPersonWord(y));
                return cTok.every(w => aTok.some(u => eq(w, u))) || (aTok.length >= 2 && eq(cTok[0], aTok[0]) && eq(cTok[cTok.length - 1], aTok[aTok.length - 1]));
            });
        }
    }
    if (samePerson(candidate, userName)) return true;
    return aliases.some(a => samePerson(candidate, a));
}

// Сливает уже раздвоенную запись персоны (например «Ulyana» + ошибочный НПС «Ульяна») в одну запись persona: true.
export function healSplitPersona(state, userName, personaAliases = []) {
    if (!state || !state.characters || !userName) return false;
    const chars = state.characters;
    if (!Array.isArray(state.order)) state.order = Object.keys(chars);
    const keys = Object.keys(chars).filter(k => chars[k] && typeof chars[k] === 'object');
    const matches = keys.filter(k => {
        const c = chars[k];
        if (c.wasPersona) return false;
        if (c.persona && isPersonaMatch(c.name || k, userName, personaAliases)) return true;
        if (!c.persona && (c.who && PERSONA_REL_WHO_RE.test(String(c.who)))) return false;
        return isPersonaMatch(c.name || k, userName, personaAliases) || isPersonaMatch(k, userName, personaAliases);
    });
    if (!matches.length) return false;
    let pk = matches.find(k => chars[k].persona && sameName(k, userName))
        || matches.find(k => chars[k].persona)
        || matches.find(k => sameName(k, userName))
        || matches[0];
    const target = chars[pk];
    let healed = false;
    if (!target.persona) { target.persona = true; healed = true; }
    for (const dk of matches) {
        if (dk === pk) continue;
        const dup = chars[dk];
        if (!dup) continue;
        for (const f of ['ptype', 'temper', 'ptypeNote', 'temperNote', 'zodiac', 'orient', 'who']) {
            if (!target[f] && dup[f]) target[f] = dup[f];
        }
        for (const f of ['ptypeAuto', 'temperAuto', 'born', 'ageAt', 'ageSaid', 'dream']) {
            if ((!target[f] || (f === 'dream' && (target.dream.steps || []).length < ((dup.dream && dup.dream.steps) || []).length)) && dup[f]) {
                target[f] = JSON.parse(JSON.stringify(dup[f]));
            }
        }
        for (const f of ['ptypeManual', 'temperManual', 'bornManual', 'orientManual', 'attrSet', 'lifeSet']) {
            if (!target[f] && dup[f]) target[f] = dup[f];
        }
        if (lifeEmpty(target.life) && dup.life && !lifeEmpty(dup.life)) target.life = JSON.parse(JSON.stringify(dup.life));
        else if (dup.life && target.life) {
            for (const f of Object.keys(LIFE_FIELDS)) if (!target.life[f] && dup.life[f]) target.life[f] = dup.life[f];
            if (!target.life.count && dup.life.count) target.life.count = dup.life.count;
            if (!target.life.why && dup.life.why) target.life.why = dup.life.why;
        }
        if (Array.isArray(dup.lifeLog) && dup.lifeLog.length && !(target.lifeLog && target.lifeLog.length)) target.lifeLog = JSON.parse(JSON.stringify(dup.lifeLog));
        if (Array.isArray(dup.traits) && dup.traits.length) {
            const have = Array.isArray(target.traits) ? target.traits : (target.traits = []);
            for (const t of dup.traits) if (t && t.name && !findTrait(have, t.name)) have.push(JSON.parse(JSON.stringify(t)));
        }
        if (Array.isArray(dup.wants) && dup.wants.length) {
            const have = Array.isArray(target.wants) ? target.wants : (target.wants = []);
            for (const w of dup.wants) if (w && w.text && !have.some(x => sameGoal(x.text, w.text))) have.push(JSON.parse(JSON.stringify(w)));
        }
        if (Array.isArray(dup.fears) && dup.fears.length) {
            const have = Array.isArray(target.fears) ? target.fears : (target.fears = []);
            for (const f of dup.fears) if (f && f.text && !have.some(x => sameGoal(x.text, f.text))) have.push(JSON.parse(JSON.stringify(f)));
        }
        for (const f of ['likes', 'dislikes']) {
            if (Array.isArray(dup[f]) && dup[f].length && !(target[f] && target[f].length)) target[f] = JSON.parse(JSON.stringify(dup[f]));
        }
        if (!target.mood && dup.mood) { target.mood = dup.mood; target.moodSaid = dup.moodSaid || dup.mood; target.face = dup.face || target.face; }
        if ((!target.moodlets || !target.moodlets.length) && Array.isArray(dup.moodlets) && dup.moodlets.length) target.moodlets = JSON.parse(JSON.stringify(dup.moodlets));
        if (target.met !== undefined) delete target.met;
        if (target.dead !== undefined) delete target.dead;
        if (target.heard !== undefined) delete target.heard;
        delete chars[dk];
        state.order = state.order.filter(k => k !== dk);
        healed = true;
    }
    if (!state.order.includes(pk)) state.order.push(pk);
    return healed;
}

// Тот же ли это человек: «Ева Лянь» = «Лянь Ева» = «Ева» (модель иногда пишет имя игрока короче или в другом порядке).
// Только для персоны игрока: одно общее слово из имени длиной от трёх букв, а у однословного — совпадение целиком.
export function samePerson(a, b) {
    if (!a || !b) return false;
    if (sameName(a, b)) return true;
    const tok = x => normText(x).split(/[\s.,«»"'()-]+/).filter(w => w.length >= 3 || (w.length === 2 && !NAME_PARTICLES.has(w)));
    const A = tok(a), B = tok(b);
    if (!A.length || !B.length) return false;
    const sa = nameScript(a), sb = nameScript(b);
    const cross = !!(sa && sb && sa !== sb);
    const eq = (x, y) => x === y || (cross && translitPersonWord(x) === translitPersonWord(y));
    if (A.length === B.length && A.every(w => B.some(u => eq(w, u)))) return true;
    const [short, long] = A.length <= B.length ? [A, B] : [B, A];
    return short.length === 1 && long.some(u => eq(short[0], u));
}

// «Усталость.» → «усталость»: эмоции и настроение пишутся со строчной и без точки в конце.
export function lowerWord(s, max = 40) {
    let t = str(s, max).replace(/[.!…,;:]+$/u, '').trim();
    if (t && t[0] !== t[0].toLowerCase() && !(t[1] && t[1] !== t[1].toLowerCase())) {
        t = t[0].toLowerCase() + t.slice(1);
    }
    return t;
}

// Эмоция — это чувство, а не поступок: «нежность», «облегчение». Если модель вписала
// действие («укрыл её плащом…»), берём только первое слово-существительное не длиннее трёх слов.
// служебные слова, на которых название обрываться не должно: «тревога за» → «тревога»
const EMO_TAIL = new Set(['за', 'о', 'об', 'обо', 'к', 'ко', 'с', 'со', 'и', 'в', 'во', 'на', 'по', 'для', 'от', 'до', 'из', 'у', 'перед', 'пред', 'над', 'под', 'при', 'без', 'через', 'про', 'а', 'но', 'или', 'что', 'чтобы', 'из-за', 'of', 'for', 'about', 'to', 'and', 'with', 'at', 'in', 'on', 'the', 'a', 'an', 'toward', 'towards']);
export function emotionWord(s) {
    // длинное — режем по целым словам, а не посреди слова
    const full = str(s, 200).replace(/[.!…,;:]+$/u, '');
    let words = full.split(' ').filter(Boolean);
    const long = words.length > 3;
    // «тревога за неё» — уточнение после предлога выбрасываем, остаётся само чувство
    const cut = words.findIndex((w, i) => i > 0 && EMO_TAIL.has(w.toLowerCase()) && !/^(не|ни|not)$/i.test(words[i - 1]));
    if (cut > 0) words = words.slice(0, cut);
    if (long && words.length > 2) words = words.slice(0, 2);
    while (words.length > 1 && EMO_TAIL.has(words[words.length - 1].toLowerCase())) words.pop();
    while (words.length > 1 && words.join(' ').length > 40) words.pop();
    return lowerWord(words.join(' '), 40);
}
// настроение одной фразой: только не обрываем на предлоге («встревожен за» → «встревожен»)
export function moodPhrase(s) {
    const words = str(s, 200).replace(/[.!…,;:]+$/u, '').split(' ').filter(Boolean);
    while (words.length > 1 && words.join(' ').length > 40) words.pop();
    while (words.length > 1 && EMO_TAIL.has(words[words.length - 1].toLowerCase())) words.pop();
    return lowerWord(words.join(' '), 40);
}

// manual — объект {light, medium, deep} из настроек: тогда срок задан жёстко.
export function moodletTurns(weight, turns, manual) {
    if (manual && manual[weight] !== undefined) return num(manual[weight], 1, 99, WEIGHT_TURNS[weight][1]);
    const [min, def, max] = WEIGHT_TURNS[weight] || WEIGHT_TURNS.medium;
    return num(turns, min, max, def);
}

// Приводит одного персонажа из ответа модели к ровному виду.
// Что игрок знает о незнакомом лично персонаже и откуда: [{ fact, from }]
export function cleanHeard(list) {
    const out = [];
    for (const h of Array.isArray(list) ? list : []) {
        const fact = str(h && typeof h === 'object' ? (h.fact || h.text) : h, 180);
        if (!fact) continue;
        out.push({ fact, from: str(h && typeof h === 'object' ? (h.from || h.source) : '', 60) });
        if (out.length >= 6) break;
    }
    return out;
}

export function mergeHeard(old, fresh, off = []) {
    const out = (old || []).slice();
    const norm = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const offSet = new Set(off.map(norm));
    for (const h of fresh || []) {
        const k = norm(h.fact);
        if (offSet.has(k)) continue;
        if (out.some(o => norm(o.fact) === k)) continue;
        out.push(h);
    }
    return out.slice(-8);
}

// Значимость НПС для сюжета: ключевой, заметный, эпизодический
export const NPC_ROLES = ['key', 'major', 'minor'];
const ROLE_SCORE = { key: 30, major: 20, minor: 8 };

// Порядок НПС в дневнике: сначала важные для сюжета, потом эпизодические.
// Значимость — по оценке модели (лорбук и чат), а при равной — кто чаще появлялся и связан с героями.
export function npcWeight(c, entry) {
    const role = (c && c.role) || (entry && entry.role) || '';
    let w = ROLE_SCORE[role] ?? 14;
    w += Math.min(10, (c && c.cycle) || 0);
    if (entry && (entry.rel || entry.relUser)) w += 3;
    if (c && c.impression) w += 2;
    return w;
}

// true / false / undefined из ответа модели («да», "false", 0…)
export function flagOf(v) {
    if (v === undefined || v === null || v === '') return undefined;
    return !(v === false || /^(false|нет|no|0)$/i.test(String(v).trim()));
}

// Персонажа нет в живых: своя отметка или из лорбука (пока игрок не поправил вручную)
export function isDead(c, entry) {
    if (!c || c.persona) return false;
    if (c.dead !== undefined) return !!c.dead;
    // знакомым понаслышке смерть из лорбука не показываем: персона о ней ещё не знает
    return !!(entry && entry.dead && c.met !== false);
}

// Знаком ли НПС с игроком: false — только понаслышке (рассказы, слухи, газеты), у таких нет настроения и прочего
export function isHearsay(c) {
    return !!(c && !c.persona && c.met === false);
}

// Запись «только кто это»: знакомый понаслышке или умерший — без настроения, желаний и прочего
export function isShortRecord(c) {
    return isHearsay(c) || !!(c && !c.persona && c.dead === true);
}

// «Давно знакомы»: только кто они друг другу САМИ (НПС и игрок). Знакомство через кого-то третьего
// («знакомая Кирилла», «подруга его сестры») — это не давнее знакомство, такое не показываем.
export function cleanKnown(v) {
    const t = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!t) return '';
    const words = t.split(' ');
    if (words.slice(1).some(w => /^[А-ЯЁA-Z][а-яёa-z]/.test(w))) return '';
    if (/(^|\s)(через|по слухам|понаслышке)(\s|$)/i.test(t)) return '';
    if (/(знаком|друг|подруг|приятел|коллег|невест|жених|сестр|брат)\S*\s+(его|её|ее|их|брата|сестры|мужа|жены|отца|матери|друга|подруги|жениха|невесты|бывшего|бывшей)(\s|$)/i.test(t)) return '';
    return t;
}

// Обрезка по предложению / смысловой паузе / слову (без обрубания слов посредине)
export function trimProse(v, max = 180) {
    const s = String(v ?? '').replace(/\s+/g, ' ').trim();
    if (!s || s.length <= max) return s;
    const head = s.slice(0, max);
    let endSent = -1;
    for (let i = head.length - 1; i >= Math.floor(max * 0.42); i--) {
        if ('.!?…'.includes(head[i])) { endSent = i; break; }
    }
    if (endSent >= 0) return head.slice(0, endSent + 1).trim();
    const sub = s.slice(0, max - 1);
    let endClause = -1;
    for (let i = sub.length - 1; i >= Math.floor(max * 0.28); i--) {
        if (sub[i] === ';') { endClause = i; break; }
    }
    if (endClause < 0) {
        for (let i = sub.length - 1; i >= Math.floor(max * 0.52); i--) {
            if (':—–'.includes(sub[i])) { endClause = i; break; }
        }
    }
    if (endClause >= 0) return sub.slice(0, endClause).replace(/[,:;\-–—\s]+$/, '').trim() + '.';
    const sp = sub.lastIndexOf(' ');
    return (sp > max * 0.4 ? sub.slice(0, sp) : sub).replace(/[,:;\-–—\s]+$/, '').trim() + '…';
}

export function cleanCharacter(raw, opts = {}) {
    if (!raw || typeof raw !== 'object') return null;
    const name = str(raw.name, 60);
    if (!name) return null;
    const c = { name, g: normGender(raw.g) };
    if (raw.who) c.who = str(raw.who, 160);
    const pt = cleanPtype(raw.ptype);
    if (pt) c.ptype = pt;
    const tm = cleanTemper(raw.temper);
    if (tm) c.temper = tm;
    if (raw.ptype_note) c.ptypeNote = str(raw.ptype_note, 260);
    if (raw.temper_note) c.temperNote = str(raw.temper_note, 260);
    if (raw.born !== undefined && raw.born !== null && raw.born !== '') {
        const b = parseBorn(raw.born);
        if (b) c.born = b;
        else if (/^(нет|none|no|unknown|не указан\S*|-)$/i.test(String(raw.born).trim())) c.bornNone = true;
    }
    if (raw.age !== undefined && raw.age !== null && raw.age !== '') {
        const a = parseInt(String(raw.age), 10);
        if (a > 0 && a < 1000) c.ageSaid = a;
    }
    const z = (c.born && c.born.d && c.born.m ? zodiacOf(c.born.d, c.born.m) : '') || cleanZodiac(raw.zodiac);
    if (z) c.zodiac = z;
    if (raw.orient !== undefined && raw.orient !== null && raw.orient !== '') {
        const o = cleanOrient(raw.orient);
        if (o) c.orient = o;
        else if (/^(нет|none|no|unknown|не указан\S*|-)$/i.test(String(raw.orient).trim())) c.orientNone = true;
    }
    // знаком ли НПС с игроком лично или игрок знает о нём только понаслышке
    if (flagOf(raw.met) !== undefined) c.met = flagOf(raw.met);
    if (flagOf(raw.dead) !== undefined) c.dead = flagOf(raw.dead);
    if (NPC_ROLES.includes(raw.role)) c.role = raw.role;
    if (Array.isArray(raw.heard)) c.heard = cleanHeard(raw.heard);

    if (raw.mood !== undefined && raw.mood !== null) c.mood = moodPhrase(typeof raw.mood === 'object' ? raw.mood.label : raw.mood);
    if (raw.face !== undefined) c.face = oneOf(raw.face, FACES, 'neutral');
    if (raw.mood_why !== undefined || (raw.mood && typeof raw.mood === 'object' && raw.mood.why)) c.moodWhy = str(raw.mood_why || raw.mood.why, 160);
    if (Array.isArray(raw.moodlets)) {
        c.moodlets = raw.moodlets.map(m => {
            const weight = oneOf(m && (m.weight || m.power), WEIGHTS, 'medium');
            const emotion = emotionWord(m && (m.emotion || m.name));
            const tone = oneOf(m && m.tone, TONES, 'mid');
            return {
                emotion,
                feel: str(m && (m.feel || m.inner), 140),
                why: str(m && m.why, 160),
                weight,
                tone,
                face: FACES.includes(m && m.face) ? m.face : guessFace(emotion, tone),
                left: moodletTurns(weight, m && (m.turns ?? m.duration), opts.manualTurns),
            };
        }).filter(m => m.emotion).slice(0, MAX_MOODLETS);
    }
    if (Array.isArray(raw.ended)) {
        c.ended = raw.ended.map(e => normText(typeof e === 'object' && e ? e.emotion || e.name : e)).filter(Boolean);
    }
    if (Array.isArray(raw.wants)) {
        c.wants = raw.wants.map(w => ({
            text: str(w && w.text, 160),
            status: oneOf(w && w.status, WANT_STATUS, 'active'),
        })).filter(w => w.text).slice(0, 6);
    }
    if (Array.isArray(raw.fears)) {
        c.fears = raw.fears.map(f => ({
            text: str(f && f.text, 160),
            level: lowerWord(f && f.level, 30),
            strength: num(f && f.strength, 1, 3, undefined),
            status: oneOf(f && f.status, FEAR_STATUS, 'active'),
        })).filter(f => f.text).slice(0, 6);
    }
    if (raw.dream && typeof raw.dream === 'object') {
        const steps = Array.isArray(raw.dream.steps) ? raw.dream.steps : [];
        c.dream = {
            title: str(raw.dream.title, 120),
            steps: steps.map(s => typeof s === 'string'
                ? { text: str(s, 120), done: false }
                : { text: str(s && s.text, 120), done: !!(s && s.done) }).filter(s => s.text).slice(0, 7),
            change: oneOf(raw.dream.change, ['same', 'change', 'add'], 'same'),
            plus: str(raw.dream.plus, 120),
            why: str(raw.dream.why, 160),
        };
        if (!c.dream.title) delete c.dream;
    }
    if (Array.isArray(raw.traits)) {
        c.traits = raw.traits.map(t => ({
            name: str(t && (t.name || t.text), 40),
            why: str(t && t.why, 140),
            kind: oneOf(t && t.kind, TRAIT_KINDS, 'base'),
            about: str(t && t.about, 320),
        })).filter(t => t.name && isTraitName(t.name)).slice(0, MAX_TRAITS);
    }
    if (raw.chem_now && typeof raw.chem_now === 'object' && raw.chem_now.score !== undefined && raw.chem_now.score !== null && typeof raw.chem_now.score !== 'boolean' && String(raw.chem_now.score).trim() !== '') {
        const sv = Number(raw.chem_now.score);
        if (Number.isFinite(sv)) {
            c.chemNow = {
                score: Math.max(-3, Math.min(3, Math.round(sv))),
                why: trimProse(raw.chem_now.why, 180),
                ...(raw.chem_now.changed === true || raw.chem_now.changed === 'true' ? { changed: true } : {}),
            };
        }
    }
    const tags = v => (Array.isArray(v) ? v : []).map(x => lowerWord(typeof x === 'object' && x ? x.tag || x.name : x, 40)).filter(Boolean).slice(0, 8);
    if (raw.turn_ons !== undefined) c.likes = tags(raw.turn_ons);
    if (raw.turn_offs !== undefined) c.dislikes = tags(raw.turn_offs);
    // взгляды на брак и детей: ключ family (старое имя life — только если пришёл объект, а не биография строкой)
    {
        let fam = raw.family !== undefined ? raw.family : (raw.life && typeof raw.life === 'object' ? raw.life : undefined);
        let can = raw.can_kids;
        if (can === undefined) {
            if (raw.infertile === true || raw.infertile === 'true') can = 'no';
            else if (raw.infertile === false || raw.infertile === 'false') can = 'yes';
            else if (raw.fertile === true || raw.fertile === 'true') can = 'yes';
            else if (raw.fertile === false || raw.fertile === 'false') can = 'no';
        }
        // плоские поля надёжнее для модели: want_marry, kids_attitude, can_kids, want_kids, kids_when, kids_count, family_why
        if (raw.want_marry !== undefined || raw.want_kids !== undefined || raw.kids_attitude !== undefined || can !== undefined) {
            fam = Object.assign({}, fam && typeof fam === 'object' ? fam : {}, { marry: raw.want_marry, kids: raw.kids_attitude, can, own: raw.want_kids, when: raw.kids_when, count: raw.kids_count, why: raw.family_why, changed: raw.family_changed });
        }
        if (fam && typeof fam === 'object') { const life = cleanLife(fam); if (life) c.life = life; }
    }
    if (raw.rel !== undefined) { const rel = cleanRel(raw.rel); if (rel) c.rel = rel; }
    if (raw.unmet === true || raw.unmet === 'true') c.unmet = true;
    if (raw.chem && typeof raw.chem === 'object' && CHEM_LEVELS.includes(String(raw.chem.level || '').toLowerCase().trim())) {
        c.chem = { level: String(raw.chem.level).toLowerCase().trim(), why: trimProse(raw.chem.why, 200) };
    }
    // модель часто не повторяет label у уже существующего впечатления — принимаем и одни now / now_score
    if (raw.impression && typeof raw.impression === 'object' && (str(raw.impression.label) || str(raw.impression.now) || raw.impression.now_score !== undefined || raw.impression.nowScore !== undefined)) {
        c.impression = {
            label: lowerWord(raw.impression.label, 40),
            score: num(raw.impression.score, -3, 3, 0),
            why: trimProse(raw.impression.why, 210),
            now: trimProse(raw.impression.now, 165),
            nowScore: num(raw.impression.now_score ?? raw.impression.nowScore, -3, 3, undefined),
            known: cleanKnown(raw.impression.known),
            via: str(raw.impression.via, 60),
        };
    }
    // давние знакомые (бывший жених, родня, друзья) — знакомы лично, даже если в сцене их нет
    const knownRaw = raw.impression && typeof raw.impression === 'object' ? cleanKnown(raw.impression.known) : '';
    if (knownRaw && c.met === false) c.met = true;
    return c;
}

// Достаёт JSON из ответа модели: убирает размышления, ```json, текст до и после.
// Если ответ сломан — чинит кавычки внутри текста и аккуратно закрывает оборванный конец.
export function extractJson(text) {
    if (text && typeof text === 'object') return text;
    let t = String(text || '');
    t = t.replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '');
    t = t.replace(/^[\s\S]*?<\/think(?:ing)?>/i, '');
    const fence = t.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/i);
    if (fence && fence[1].includes('{')) t = fence[1];
    const start = t.indexOf('{');
    if (start < 0) throw new Error('В ответе модели нет JSON');
    const end = t.lastIndexOf('}');
    if (end > start) {
        try {
            return JSON.parse(t.slice(start, end + 1));
        } catch { /* чиним ниже */ }
    }
    const repaired = repairJson(t.slice(start));
    if (repaired === null) throw new Error('модель вернула испорченный ответ — попробуй обновить ещё раз');
    return repaired;
}

// Чинит то, что обычно ломают модели:
// — кавычки внутри текста («он сказал "да"») — экранирует;
// — висящие запятые;
// — оборванный конец (кончились токены) — отрезает недописанный кусок и закрывает скобки.
export function repairJson(src) {
    let out = '';
    const stack = [];
    const keyStack = []; // true внутри '{' пока ждём имя ключа, false после ':' и внутри '['
    let inStr = false;
    let esc = false;
    const cuts = []; // места, где можно безопасно обрезать: после завершённого значения
    const nextSigPos = i => {
        for (let j = i; j < src.length; j++) {
            const ch = src[j];
            if (!/\s/.test(ch)) return { ch, pos: j };
        }
        return { ch: '', pos: src.length };
    };
    for (let i = 0; i < src.length; i++) {
        const ch = src[i];
        if (inStr) {
            if (esc) { out += ch; esc = false; continue; }
            if (ch === '\\') { out += ch; esc = true; continue; }
            if (ch === '\n') { out += '\\n'; continue; }
            if (ch === '"') {
                const { ch: nx, pos: nxPos } = nextSigPos(i + 1);
                const top = stack[stack.length - 1];
                const wantKey = keyStack[keyStack.length - 1];
                let closes = false;
                if (nx === '' || nx === '}' || nx === ']') {
                    closes = true;
                } else if (nx === ':') {
                    closes = top === '{' && wantKey === true;
                } else if (nx === ',') {
                    const { ch: af, pos: afPos } = nextSigPos(nxPos + 1);
                    if (top === '{') {
                        closes = !wantKey && (af === '' || af === '"' || af === '}');
                    } else if (top === '[') {
                        closes = af === '' || af === '"' || af === '{' || af === '[' || af === ']' || af === '-' || (af >= '0' && af <= '9') || /^(?:true|false|null)(?=$|[\s,\]\}])/.test(src.slice(afPos, afPos + 6));
                    } else {
                        closes = true;
                    }
                }
                if (closes) {
                    inStr = false;
                    out += ch;
                } else {
                    out += '\\"';
                }
                continue;
            }
            out += ch;
            continue;
        }
        if (ch === '"') { inStr = true; out += ch; continue; }
        if (ch === '{' || ch === '[') {
            stack.push(ch);
            keyStack.push(ch === '{');
            out += ch;
            continue;
        }
        if (ch === ':' && stack[stack.length - 1] === '{') {
            keyStack[keyStack.length - 1] = false;
            out += ch;
            continue;
        }
        if (ch === '}' || ch === ']') {
            out = out.replace(/,\s*$/, '');
            stack.pop();
            keyStack.pop();
            out += ch;
            cuts.push({ len: out.length, stack: stack.slice() });
            if (!stack.length) break;
            continue;
        }
        if (ch === ',') {
            if (stack[stack.length - 1] === '{') keyStack[keyStack.length - 1] = true;
            cuts.push({ len: out.length, stack: stack.slice() });
        }
        out += ch;
    }
    const close = (body, st) => body.replace(/,\s*$/, '') + st.slice().reverse().map(c => (c === '{' ? '}' : ']')).join('');
    const tryParse = str => {
        try {
            return JSON.parse(str);
        } catch {
            return undefined;
        }
    };
    if (!inStr && !stack.length) {
        const whole = tryParse(out);
        if (whole !== undefined) return whole;
    }
    // Оборванный ответ: откатываемся к последнему завершённому значению и закрываем скобки.
    for (let k = cuts.length - 1; k >= 0 && k >= cuts.length - 500; k--) {
        const c = cuts[k];
        const res = tryParse(close(out.slice(0, c.len), c.stack));
        if (res !== undefined) return res;
    }
    return null;
}

export function parseAnalysis(text, opts = {}) {
    const data = extractJson(text);
    const list = Array.isArray(data) ? data : (data.characters || data.chars || []);
    if (!Array.isArray(list)) throw new Error('В ответе нет списка персонажей');
    return list.map(c => cleanCharacter(c, opts)).filter(Boolean);
}

// Упоминается ли персонаж в тексте: по любому слову имени длиннее двух букв, с учётом падежей.
export function mentioned(name, text) {
    return mentionedIn(name, prepText(text));
}

// Текст, подготовленный для многих проверок подряд (вся история чата).
export function prepText(text) {
    return ' ' + normText(text) + ' ';
}

export function mentionedIn(name, prepared) {
    const words = normText(name).split(' ').filter(w => w.length >= 3);
    return words.some(w => {
        const stem = w.length > 4 ? w.slice(0, w.length - 2) : (w.length === 4 ? w.slice(0, 3) : w);
        return prepared.includes(' ' + stem);
    });
}

const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'u', я: 'a' };
const NAME_PARTICLES = new Set(['de', 'da', 'di', 'du', 'la', 'le', 'el', 'al', 'von', 'van', 'der', 'den', 'де', 'да', 'ди', 'ла', 'ля', 'эль', 'аль', 'фон', 'ван', 'ибн', 'бен']);
const nameTokens = s => normText(s).split(' ').filter(w => w.length >= 3 || (w.length === 2 && !NAME_PARTICLES.has(w)));

// Грубый «скелет» слова, одинаковый для кириллицы и латиницы: «Дамиан» и «Damian» → «dmn», «Hawk» и «Хоук» → «hk».
export function nameSkeleton(word, { cross = false } = {}) {
    let w = normText(word).split('').map(ch => TRANSLIT[ch] ?? ch).join('');
    if (!w) return '';
    w = w.replace(/([aeiou])j(?=[aeiou])/g, '$1')
        .replace(/dzh|dj/g, 'j')
        .replace(/^y(?=[aeou])/g, '')
        .replace(/^w(?=[yi])/g, 'u')
        .replace(/([aeou])w/g, '$1u')
        .replace(/chr/g, 'kr')
        .replace(/ch/g, '#')
        .replace(/th/g, 't')
        .replace(/ph/g, 'f')
        .replace(/c(?=[eiy])/g, 's')
        .replace(/[cq]/g, 'k')
        .replace(/w/g, 'v')
        .replace(/x/g, 'ks')
        .replace(/y/g, 'i')
        .replace(/kh/g, 'h');
    if (cross) {
        w = w.replace(/#(?=[ts])/g, 'h')
            .replace(/^e(?=[bcdfghjklmnpqrstvwxz#])/, 'a')
            .replace(/([aeiou])h(?=[mnlrt]|$)/g, '$1')
            .replace(/^h(?=[aeiou])/, 'g')
            .replace(/#$/g, 'k')
            .replace(/tz/g, 'ts')
            .replace(/(?<!^)ts/g, 's')
            .replace(/z/g, 's');
    }
    w = w.replace(/(.)\1+/g, '$1');
    return w[0] + w.slice(1).replace(/[aeiou]/g, '');
}

// Одно ли это имя, если одно написано кириллицей, а другое латиницей. Нужны совпадения всех слов короткого имени.
export function namesLookAlike(a, b) {
    const wa = nameTokens(a);
    const wb = nameTokens(b);
    if (!wa.length || !wb.length) return false;
    const sa = nameScript(a), sb = nameScript(b);
    const cross = !!(sa && sb && sa !== sb);
    const [short, long] = wa.length <= wb.length ? [wa, wb] : [wb, wa];
    return short.every(x => long.some(y => {
        const sx = nameSkeleton(x, { cross });
        const sy = nameSkeleton(y, { cross });
        return sx.length >= 2 && sx === sy;
    }));
}

function findByText(list, text) {
    const key = normText(text);
    return (list || []).find(x => normText(x.text) === key);
}

function findTrait(list, name) {
    const key = normText(name);
    return (list || []).find(t => normText(t.name) === key);
}

// Эмоции угасают сами: за каждый ответ бота с прошлого обновления — минус один ход.
export function decayState(state, elapsed) {
    const next = JSON.parse(JSON.stringify(state || emptyState()));
    const n = Math.max(0, Number(elapsed) || 0);
    if (!n) return next;
    for (const c of Object.values(next.characters || {})) {
        if (Array.isArray(c.moodlets)) {
            c.moodlets = c.moodlets
                .map(m => Object.assign({}, m, { left: (m.left ?? m.turns ?? 1) - n }))
                .filter(m => m.left > 0);
            settleMood(c);
        }
        if (Array.isArray(c.buffs)) {
            c.buffs = c.buffs
                .map(b => {
                    if (b.kind === 'gift') return b; // подарок ждёт, пока его вручат
                    if (b.kind === 'prophecy') return Object.assign({}, b, { age: (b.age || 0) + n });
                    return Object.assign({}, b, { left: (b.left ?? 1) - n });
                })
                .filter(b => (b.kind === 'prophecy' ? (b.age || 0) < (b.maxAge || 12) : b.left > 0));
        }
        if (Array.isArray(c.traits) && c.traits.some(t => t.kind === 'gone')) {
            c.traits = c.traits
                .map(t => t.kind === 'gone' ? Object.assign({}, t, { left: (t.left ?? 1) - n }) : t)
                .filter(t => t.kind !== 'gone' || t.left > 0);
        }
    }
    return next;
}

const WEIGHT_RANK = { light: 1, medium: 2, deep: 3 };

// ---------- Главное настроение, как в «Симс» ----------
// Каждая эмоция в списке — как мудлет: даёт очки своему настроению (слабая +1, средняя +2, сильная +5).
// Похожие эмоции складываются в одно настроение (грусть, тоска и обида — всё «грусть»).
// Главное настроение — то, у которого больше всего очков. Радость, как в «Симс», вторична:
// она подпитывает другие хорошие настроения (уверенность, флирт, бодрость…), если у тех есть своя опора.
// Сильная эмоция весит ещё +2 сверху (одна сильная перевешивает две средние), а сильная тяжёлая
// (стыд, горе, страх, злость) гасит вдвое хорошие настроения без своей сильной эмоции.
// Сила: 1–4 очка — просто настроение, 5–10 — «очень», 11 и больше — предел. Без эмоций — «в порядке».
export const MOOD_POINTS = { light: 1, medium: 2, deep: 5 };
export const MOOD_VERY = 5;
export const MOOD_EXTREME = 11;

// Настроения: какие лица в них входят, хорошее ли оно, и как звучит на каждой силе (он / она).
export const MOODS = {
    happy: { faces: ['joy', 'excited', 'hope', 'grateful'], good: true, name: 'радость', words: [['в хорошем настроении', 'в хорошем настроении'], ['счастлив', 'счастлива'], ['на седьмом небе', 'на седьмом небе']] },
    confident: { faces: ['confident', 'pride'], good: true, name: 'уверенность', words: [['уверен в себе', 'уверена в себе'], ['полон уверенности', 'полна уверенности'], ['чувствует себя королём', 'чувствует себя королевой']] },
    energized: { faces: ['energized'], good: true, name: 'бодрость', words: [['бодр', 'бодра'], ['полон сил', 'полна сил'], ['горы готов свернуть', 'горы готова свернуть']] },
    playful: { faces: ['playful'], good: true, name: 'озорство', words: [['игрив', 'игрива'], ['в озорном настроении', 'в озорном настроении'], ['дурачится вовсю', 'дурачится вовсю']] },
    inspired: { faces: ['inspired', 'curious'], good: true, name: 'вдохновение', words: [['вдохновлён', 'вдохновлена'], ['полон идей', 'полна идей'], ['охвачен вдохновением', 'охвачена вдохновением']] },
    focused: { faces: ['focus'], good: true, name: 'сосредоточенность', words: [['сосредоточен', 'сосредоточена'], ['полностью сосредоточен', 'полностью сосредоточена'], ['весь в деле', 'вся в деле']] },
    calm: { faces: ['calm'], good: true, name: 'спокойствие', words: [['спокоен', 'спокойна'], ['умиротворён', 'умиротворена'], ['безмятежен', 'безмятежна']] },
    tender: { faces: ['love'], good: true, name: 'нежность', words: [['нежен', 'нежна'], ['полон нежности', 'полна нежности'], ['тает от нежности', 'тает от нежности']] },
    flirty: { faces: ['flirty', 'desire'], good: true, name: 'влечение', words: [['настроен на флирт', 'настроена на флирт'], ['охвачен влечением', 'охвачена влечением'], ['сгорает от страсти', 'сгорает от страсти']] },
    embarrassed: { faces: ['shy', 'guilt'], good: false, name: 'смущение', words: [['смущён', 'смущена'], ['пристыжен', 'пристыжена'], ['готов провалиться сквозь землю', 'готова провалиться сквозь землю']] },
    sad: { faces: ['sad', 'melancholy', 'hurt'], good: false, name: 'грусть', words: [['грустит', 'грустит'], ['подавлен', 'подавлена'], ['убит горем', 'убита горем']] },
    angry: { faces: ['angry', 'irritated', 'contempt', 'disgust', 'envy'], good: false, name: 'злость', words: [['раздражён', 'раздражена'], ['зол', 'зла'], ['в ярости', 'в ярости']] },
    tense: { faces: ['anxious', 'suspicious'], good: false, name: 'напряжение', words: [['напряжён', 'напряжена'], ['на взводе', 'на взводе'], ['на грани срыва', 'на грани срыва']] },
    scared: { faces: ['fear'], good: false, name: 'страх', words: [['встревожен', 'встревожена'], ['напуган', 'напугана'], ['в ужасе', 'в ужасе']] },
    uncomfortable: { faces: ['uncomfortable', 'tired'], good: false, name: 'дискомфорт', words: [['не в своей тарелке', 'не в своей тарелке'], ['сам не свой', 'сама не своя'], ['на пределе', 'на пределе']] },
    bored: { faces: ['bored'], good: false, name: 'скука', words: [['скучает', 'скучает'], ['изнывает от скуки', 'изнывает от скуки'], ['ко всему безразличен', 'ко всему безразлична']] },
    dazed: { faces: ['dazed', 'confused', 'surprise'], good: false, name: 'растерянность', words: [['растерян', 'растеряна'], ['ошеломлён', 'ошеломлена'], ['в полном ступоре', 'в полном ступоре']] },
};
const FACE_MOOD = {};
for (const [k, m] of Object.entries(MOODS)) for (const f of m.faces) FACE_MOOD[f] = k;
// На первой силе у некоторых лиц своё, более точное слово (обида — не просто грусть).
const FACE_WORD_1 = {
    excited: ['в азарте', 'в азарте'], hope: ['полон надежды', 'полна надежды'], grateful: ['благодарен', 'благодарна'],
    pride: ['гордится собой', 'гордится собой'], curious: ['заинтригован', 'заинтригована'], desire: ['охвачен влечением', 'охвачена влечением'],
    guilt: ['чувствует вину', 'чувствует вину'], melancholy: ['тоскует', 'тоскует'], hurt: ['обижен', 'обижена'],
    contempt: ['полон презрения', 'полна презрения'], disgust: ['испытывает отвращение', 'испытывает отвращение'], envy: ['ревнует', 'ревнует'],
    suspicious: ['насторожен', 'насторожена'], tired: ['устал', 'устала'], surprise: ['удивлён', 'удивлена'], dazed: ['оглушён', 'оглушена'],
};

export function moodOfFace(face) {
    return typeof face === 'string' && Object.hasOwn(FACE_MOOD, face) ? FACE_MOOD[face] : '';
}

// Считает главное настроение по эмоциям. prev — прошлое главное настроение: при равенстве оно держится (как в «Симс»).
export function dominantMood(moodlets, prev = '') {
    const sums = {};
    for (const m of moodlets || []) {
        const face = m.face || guessFace(m.emotion, m.tone);
        const key = typeof face === 'string' && Object.hasOwn(FACE_MOOD, face) ? FACE_MOOD[face] : null;
        if (!key) continue;
        let pts = MOOD_POINTS[m.weight] || MOOD_POINTS.medium;
        // как мудлеты в «Симс»: то, что вот-вот пройдёт, уже почти не держит настроение
        if ((m.left ?? 2) <= 1 && m.weight !== 'deep') pts *= 0.5;
        const e = sums[key] || (sums[key] = { key, own: 0, deep: 0, top: null, topPts: 0, left: 0 });
        e.own += pts;
        if (m.weight === 'deep') e.deep++;
        if (pts > e.topPts || (pts === e.topPts && (m.left || 0) > e.left)) { e.top = face; e.topPts = pts; e.left = m.left || 0; }
    }
    const list = Object.values(sums);
    if (!list.length) return null;
    // сильная тяжёлая эмоция (стыд, горе, страх, злость) перекрывает лёгкие хорошие: под сильным стыдом не бывают «счастливы»
    const heavyBad = list.some(e => !MOODS[e.key].good && e.deep > 0);
    const happy = sums.happy ? sums.happy.own : 0;
    for (const e of list) {
        let s = e.own + e.deep * 2; // сильная эмоция весит больше, чем две средние
        // радость подпитывает другое хорошее настроение, если у него самого есть хотя бы средняя эмоция — но не под тяжёлым
        if (!heavyBad && e.key !== 'happy' && MOODS[e.key].good && e.own >= MOOD_POINTS.medium) s += happy;
        // хорошее без собственной сильной эмоции гаснет наполовину рядом с сильной тяжёлой
        if (heavyBad && MOODS[e.key].good && !e.deep) s *= 0.5;
        e.score = Math.round(s * 10) / 10;
    }
    list.sort((a, b) => b.score - a.score
        || (b.key === prev) - (a.key === prev)
        || (a.key === 'happy') - (b.key === 'happy')
        || b.topPts - a.topPts
        || b.left - a.left);
    const win = list[0];
    const level = win.score >= MOOD_EXTREME ? 3 : (win.score >= MOOD_VERY ? 2 : 1);
    return { key: win.key, face: win.top, level, score: win.score, scores: list.map(e => ({ key: e.key, score: e.score, face: e.top })) };
}

// Слово настроения: на первой силе — слово модели, если оно про то же настроение, иначе точное слово лица;
// «очень» и предел — общие слова настроения, чтобы сила была видна.
export function moodWordFor(dom, g, modelWord = '', modelFace = '') {
    if (!dom) return modelWord || '';
    const i = g === 'f' ? 1 : 0;
    if (dom.level === 1) {
        // о чём слово — сначала по самому слову («насторожен» — это напряжение), а если слово незнакомое — по лицу от модели
        const wf = guessFace(modelWord);
        const mf = wf !== 'neutral' ? wf : modelFace;
        if (modelWord && FACE_MOOD[mf] === dom.key) return modelWord;
        if (FACE_WORD_1[dom.face]) return FACE_WORD_1[dom.face][i];
    }
    return MOODS[dom.key].words[dom.level - 1][i];
}

// Пересчитать главное настроение персонажа по его эмоциям. Слово и лицо модели сохраняются отдельно (moodSaid, faceSaid).
export function settleMood(c) {
    if (!c) return c;
    // старый дневник, где настроение ещё не считалось: что было записано — это и есть слово модели
    if (!c.moodCalc) {
        if (c.moodSaid === undefined && c.mood) c.moodSaid = c.mood;
        if (c.faceSaid === undefined && c.face) c.faceSaid = c.face;
        c.moodCalc = true;
    }
    const dom = dominantMood(c.moodlets, c.moodKey || '');
    if (!dom) {
        // эмоций нет — как в «Симс»: «в порядке», если модель не сказала иного
        c.mood = c.moodSaid || (Array.isArray(c.moodlets) ? (c.g === 'f' ? 'в порядке' : 'в порядке') : c.mood);
        c.face = c.faceSaid || 'neutral';
        delete c.moodKey;
        delete c.moodLevel;
        return c;
    }
    c.moodKey = dom.key;
    c.moodLevel = dom.level;
    c.face = dom.face;
    c.mood = moodWordFor(dom, genderOf(c.g, c.name, c.who), c.moodSaid, c.faceSaid);
    return c;
}

// Цвет и смайлик общего состояния — лицо главного настроения.
// Если второе настроение набрало столько же очков и оно другого цвета — состояние смешанное, отдаём оба лица.
export function moodFaces(c) {
    if (!c) return [];
    const dom = dominantMood(c.moodlets, c.moodKey || '');
    if (!dom) {
        if (!c.mood && !c.face) return [];
        const raw = typeof c.face === 'string' && Object.hasOwn(FACE_NAMES, c.face) ? c.face : '';
        const f = raw && raw !== 'neutral' ? raw : guessFace(c.mood);
        return [f];
    }
    const second = dom.scores[1];
    return second && second.score === dom.score && second.face && second.face !== dom.face ? [dom.face, second.face] : [dom.face];
}

// Новые эмоции добавляются к тем, что ещё не прошли; одинаковые — освежаются, а не дублируются.
export function mergeMoodlets(oldList, freshList, ended) {
    const endedKeys = new Set(ended || []);
    const list = (oldList || [])
        .filter(m => !endedKeys.has(normText(m.emotion)))
        .filter(m => m.why || m.feel || m.manual) // старые пустые эмоции без причины уходят
        .map(m => Object.assign({}, m));
    for (const m of freshList || []) {
        // эмоция без причины и без ощущения — пустое слово, такую не записываем
        if (!m.why && !m.feel && !m.manual) continue;
        const prev = list.find(x => normText(x.emotion) === normText(m.emotion));
        if (prev) {
            // та же эмоция снова: срок продлевается, а причина остаётся прежней —
            // новая причина только если чувство стало сильнее
            const stronger = WEIGHT_RANK[m.weight] > WEIGHT_RANK[prev.weight || 'medium'];
            if (stronger || !prev.why) prev.why = m.why || prev.why;
            if (stronger || !prev.feel) prev.feel = m.feel || prev.feel;
            if (!prev.face && m.face) prev.face = m.face;
            if (stronger) prev.weight = m.weight;
            prev.left = Math.max(prev.left || 0, m.left);
        } else {
            list.push(Object.assign({}, m));
        }
    }
    list.sort((a, b) => (WEIGHT_RANK[b.weight] - WEIGHT_RANK[a.weight]) || (b.left - a.left));
    return list.slice(0, MAX_MOODLETS);
}

// Черты: при знакомстве все исходные; потом не больше одного изменения за раз,
// только с причиной и не чаще, чем раз в несколько обновлений. Черты не пропадают сами.
export function mergeTraits(old, fresh, cycle, { minBase = 0 } = {}) {
    const freshTraits = (fresh.traits || []).filter(t => t.kind !== 'gone' || (old && old.traits && old.traits.length));
    if (!old || !Array.isArray(old.traits) || !old.traits.length) {
        return { traits: freshTraits.map(t => (t.about ? { name: t.name, kind: 'base', about: t.about } : { name: t.name, kind: 'base' })), changedAt: old ? old.traitChangedAt : undefined };
    }
    const traits = old.traits.map(t => Object.assign({}, t));
    // «Подробнее» о черте: почему она у персонажа. Дописываем, если её ещё не было, — даже когда характер не меняется.
    for (const t of freshTraits) {
        const prev = t.about ? findTrait(traits, t.name) : null;
        if (prev && !prev.about) prev.about = t.about;
    }
    // Если базовых черт меньше минимума (например, < 4 у главного героя) — добираем недостающие kind: 'base' без паузы и без события.
    if (minBase > 0) {
        let activeCount = traits.filter(x => x.kind !== 'gone').length;
        for (const t of freshTraits) {
            if (activeCount >= minBase || activeCount >= MAX_TRAITS) break;
            if (t.kind === 'gone' || (t.kind === 'new' && t.why)) continue;
            if (findTrait(traits, t.name)) continue;
            traits.push(Object.assign({ name: t.name, kind: 'base' }, t.about ? { about: t.about } : {}));
            activeCount++;
        }
    }
    const cooling = old.traitChangedAt !== undefined && cycle - old.traitChangedAt < TRAIT_COOLDOWN;
    let changedAt = old.traitChangedAt;
    if (cooling) return { traits, changedAt };
    // За раз — одно изменение характера. Исключение: черта ушла и на её место пришла новая
    // (был доверчивым → после измены стал недоверчивым).
    let gone = false, other = false;
    for (const t of freshTraits) {
        if (!t.why) continue;
        const prev = findTrait(traits, t.name);
        if (t.kind === 'gone') {
            if (gone || !prev || prev.kind === 'gone') continue;
            prev.was = prev.kind;
            prev.kind = 'gone';
            prev.why = t.why;
            prev.left = TRAIT_GONE_TURNS;
            gone = true;
            changedAt = cycle;
            continue;
        }
        if (other) continue;
        if (prev) {
            if (prev.kind === 'gone') continue; // ушедшую черту модель сама не возвращает
            if (t.kind === prev.kind || t.kind === 'base') continue;
            if (t.kind === 'new' && prev.kind !== 'new') continue; // старую черту нельзя сделать «новой»
            prev.kind = t.kind;
            prev.why = t.why;
            other = true;
            changedAt = cycle;
            continue;
        }
        if (traits.filter(x => x.kind !== 'gone').length >= MAX_TRAITS) continue;
        traits.push(Object.assign({ name: t.name, why: t.why, kind: 'new' }, t.about ? { about: t.about } : {}));
        other = true;
        changedAt = cycle;
    }
    return { traits, changedAt };
}

// Вернуть ушедшую черту туда, где она была.
export function restoreTrait(t) {
    if (!t || t.kind !== 'gone') return t;
    t.kind = t.was && t.was !== 'gone' ? t.was : 'base';
    delete t.was;
    delete t.left;
    if (t.kind === 'base' && !t.kept) delete t.why;
    return t;
}

// Мечта — глобальная и личная, меняется редко.
// pinned — закреплена: название не меняется никогда, только отмечаются этапы.
// change — модель предлагает новую мечту после потрясения; add — мечта дополняется («…вместе с ней»).
export function mergeDream(old, fresh, cycle) {
    const prev = old && old.dream && old.dream.title ? old.dream : null;
    const clean = d => ({ title: d.title, steps: dedupeSteps(d.steps), plus: d.plus || '' });
    if (!prev) return Object.assign(clean(fresh), { changedAt: cycle });
    const cooling = old.dreamChangedAt !== undefined && cycle - old.dreamChangedAt < DREAM_COOLDOWN;
    const steps = dedupeSteps(prev.steps).map(s => {
        const n = findByText(fresh.steps, s.text) || (fresh.steps || []).find(f => sameGoal(f.text, s.text));
        return { text: s.text, done: s.done || !!(n && n.done) };
    });
    const out = { title: prev.title, steps, plus: prev.plus || '', pinned: !!prev.pinned };
    if (prev.history) out.history = prev.history.slice();
    if (!prev.pinned && !cooling && fresh.why) {
        if (fresh.change === 'change' && normText(fresh.title) !== normText(prev.title)) {
            out.history = (out.history || []).concat([{ title: prev.title, plus: prev.plus || '' }]).slice(-4);
            out.title = fresh.title;
            out.steps = (fresh.steps || []).map(s => ({ text: s.text, done: !!s.done }));
            out.plus = fresh.plus || '';
            out.why = fresh.why;
            out.changedAt = cycle;
            out.event = 'dream_change';
            return out;
        }
        if (fresh.change === 'add' && fresh.plus && normText(fresh.plus) !== normText(prev.plus)) {
            out.plus = fresh.plus;
            out.why = fresh.why;
            out.changedAt = cycle;
            out.event = 'dream_grow';
        }
    }
    for (const s of fresh.steps || []) {
        if (!out.steps.some(x => sameGoal(x.text, s.text)) && out.steps.length < 7 && (!cooling || out.steps.length < 3)) out.steps.push({ text: s.text, done: !!s.done });
    }
    out.steps = dedupeSteps(out.steps);
    return out;
}

// Этапы мечты без повторов: одинаковые и перефразированные склеиваются (выполнен, если выполнен хоть один)
export function dedupeSteps(steps) {
    const out = [];
    for (const s of steps || []) {
        if (!s || !s.text) continue;
        const same = out.find(x => sameGoal(x.text, s.text));
        if (same) { same.done = same.done || !!s.done; continue; }
        out.push({ text: s.text, done: !!s.done });
    }
    return out;
}

// Сливает старое состояние персонажа с новым ответом модели.
// Похожие ли это формулировки одного и того же желания/страха (модель любит перефразировать).
function stems(text) {
    return new Set(normText(text).split(/[^a-zа-я0-9]+/).filter(w => w.length > 2).map(w => w.slice(0, 5)));
}
function sameGoal(a, b) {
    if (normText(a) === normText(b)) return true;
    const x = stems(a);
    const y = stems(b);
    if (!x.size || !y.size) return false;
    let common = 0;
    for (const w of x) if (y.has(w)) common++;
    return common / Math.min(x.size, y.size) >= 0.6;
}

// Желания и страхи живут дольше одного ответа:
// — то, что модель не упомянула, остаётся (пропущенное ≠ отменённое);
// — перефразированное остаётся со старым текстом;
// — исполненное / сбывшееся видно ещё GOAL_LINGER ответов, отменённое — исчезает со следующим ответом;
// — в обычном разборе чата за раз добавляется не больше одного нового пункта (или столько, сколько закрылось).
export function mergeGoals(oldList, freshList, { done, dropped, cycle = 0, maxNew = MAX_GOALS, extra = [], rotateUnconfirmed = false, rotateAfter = 0, freshReplaceMin = 2 } = {}) {
    const out = [];
    const fresh = (freshList || []).map(f => Object.assign({}, f));
    const used = new Set();
    const confirmed = new Set();
    let closedNow = 0;
    for (const o of oldList || []) {
        if (o.status !== 'active') {
            const at = o.closedAt ?? -99;
            const linger = o.status === done ? GOAL_LINGER : 1;
            // за сбывшееся желание ещё не забрали награду — держим его, пока игрок не заберёт
            if (o.unclaimed || cycle - at < linger) out.push(Object.assign({}, o));
            continue;
        }
        const i = fresh.findIndex((f, j) => !used.has(j) && sameGoal(f.text, o.text));
        if (i < 0) {
            out.push(Object.assign({}, o, { addedAt: o.addedAt ?? 0 }));
            continue;
        }
        used.add(i);
        const f = fresh[i];
        const item = Object.assign({}, o, { addedAt: o.addedAt ?? 0 });
        for (const k of extra) if (f[k] !== undefined && f[k] !== '') item[k] = f[k];
        if (f.status !== 'active') {
            if (o.pinned && f.status === dropped) { confirmed.add(item); out.push(item); continue; } // закреплённое игрок не отпускал
            item.status = f.status;
            item.closedAt = cycle;
            if (o.pinned) item.pinned = false;
            closedNow++;
        } else {
            confirmed.add(item);
        }
        out.push(item);
    }
    const cap = MAX_GOALS + Math.min(2, out.filter(x => x.status === 'active' && x.pinned).length);
    const freshActiveCount = fresh.filter(f => f.status === 'active').length;
    let room = Math.max(maxNew, closedNow);
    fresh.forEach((f, j) => {
        if (used.has(j)) return;
        if (f.status === dropped) return;
        if (out.some(x => sameGoal(x.text, f.text))) return; // уже есть (в том числе недавно закрытое)
        let active = out.filter(x => x.status === 'active').length;
        if (f.status === 'active') {
            if (room <= 0) return;
            if (active >= cap) {
                if (!rotateUnconfirmed) return;
                // если все слоты заняты старыми целями, а модель прислала новые и не повторила старые — мягко ротируем самую старую неподтверждённую
                const minAge = freshActiveCount >= freshReplaceMin ? rotateAfter : Math.max(rotateAfter, 1);
                let victimIdx = -1;
                let oldestAt = Infinity;
                for (let k = 0; k < out.length; k++) {
                    const cand = out[k];
                    if (cand.status !== 'active' || cand.pinned || confirmed.has(cand)) continue;
                    const age = cycle - (cand.addedAt ?? 0);
                    if (age < minAge) continue;
                    if ((cand.addedAt ?? 0) < oldestAt) {
                        oldestAt = cand.addedAt ?? 0;
                        victimIdx = k;
                    }
                }
                if (victimIdx < 0) return;
                out.splice(victimIdx, 1);
                active--;
            }
            room--;
            out.push(Object.assign({}, f, { addedAt: cycle }, extra.includes('strength') && f.strength === undefined ? { strength: 1 } : {}));
        } else {
            // новое и сразу исполнившееся / сбывшееся
            out.push(Object.assign({}, f, { closedAt: cycle }, extra.includes('strength') && f.strength === undefined ? { strength: 1 } : {}));
        }
    });
    return out;
}

export function mergeCharacter(old, fresh, modules, mopts = {}) {
    const fillOnly = !!(mopts.fillOnly && old);
    const out = old ? JSON.parse(JSON.stringify(old)) : { name: fresh.name };
    out.name = old ? old.name : fresh.name;
    // род: надёжнее всего — слово настроения, которое модель пишет в роде персонажа («устал» / «устала»); потом — поле g
    if (!fillOnly || !out.g || out.g === 'n') {
        const wordG = genderOfWord(fresh.mood);
        if (wordG) out.g = wordG;
        else if (fresh.g && fresh.g !== 'n') out.g = fresh.g;
    }
    if (!out.who && fresh.who) out.who = fresh.who;
    // тип личности и темперамент — устойчивые: раз определённые (или выбранные вручную), не переписываются при повторных разборах
    if (fresh.ptype && !out.ptype && !out.ptypeManual) out.ptype = fresh.ptype;
    if (fresh.temper && !out.temper && !out.temperManual) out.temper = fresh.temper;
    if (fresh.ptypeNote && !out.ptypeNote) out.ptypeNote = fresh.ptypeNote;
    if (fresh.temperNote && !out.temperNote) out.temperNote = fresh.temperNote;
    if (!out.ptypeManual && out.ptype) out.ptypeAuto = { value: out.ptype, note: out.ptypeNote || (out.ptypeAuto && out.ptypeAuto.note) || '' };
    if (!out.temperManual && out.temper) out.temperAuto = { value: out.temper, note: out.temperNote || (out.temperAuto && out.temperAuto.note) || '' };
    if (fresh.born && !out.bornManual) {
        if (fillOnly && out.born) {
            if (!out.born.d && fresh.born.d) out.born = out.born.y && !fresh.born.y ? Object.assign({}, fresh.born, { y: out.born.y }) : fresh.born;
            else if (!out.born.y && fresh.born.y) out.born = Object.assign({}, out.born, { y: fresh.born.y });
        } else {
            // пришёл только год, а день и месяц уже знали — склеиваем, а не теряем
            out.born = !fresh.born.d && out.born && out.born.d ? Object.assign({}, out.born, { y: fresh.born.y }) : fresh.born;
        }
    }
    // возраст из карточки запоминаем один раз — дальше он растёт по часам сцены, а не берётся из карточки заново
    if (fresh.ageSaid && !out.ageAt) out.ageSaid = fresh.ageSaid;
    const autoZ = !out.bornManual && out.born && out.born.d && out.born.m && !out.born.approx ? zodiacOf(out.born.d, out.born.m) : '';
    if (autoZ) out.zodiac = autoZ;
    else if (fresh.zodiac && (!fillOnly || !out.zodiac)) out.zodiac = fresh.zodiac;
    const loreChecked = !!(mopts.fromLore || mopts.hasLore || mopts.kind === 'all' || mopts.kind === 'lore');
    if (fresh.bornNone && !out.born && !out.zodiac) out.bornChecked = loreChecked || out.bornChecked === 'lore' ? 'lore' : true;
    if (fresh.orient && !out.orientManual && (!fillOnly || !out.orient)) out.orient = fresh.orient;
    if (fresh.orientNone && !out.orient) out.orientChecked = loreChecked || out.orientChecked === 'lore' ? 'lore' : true;
    if (!out.g) out.g = 'n';
    out.cycle = fillOnly ? (old.cycle || 1) : ((old && old.cycle ? old.cycle : 0) + 1);
    // раз познакомились лично — это навсегда; поправку игрока (metManual) модель не перебивает
    if (fresh.met !== undefined && !out.metManual && out.met !== true && !(out.unmet && fresh.met === false)) out.met = fresh.met;
    if (fresh.heard && fresh.heard.length) out.heard = mergeHeard(out.heard, fresh.heard, out.heardOff || []);
    // у знакомого понаслышке «кто это» — то, что знает персона, и оно уточняется по мере рассказов
    if (fresh.unmet && out.met === false) delete out.met; // разобран по кнопке — уже не запись «понаслышке»
    if (out.met === false && fresh.who && !out.whoManual) out.who = fresh.who;
    if (fresh.heardV) out.heardV = fresh.heardV;
    if (fresh.role && !out.roleManual) out.role = fresh.role;
    // смерть модель отмечает один раз; «ожить» персонаж может только по правке игрока
    if (fresh.dead === true && !out.deadManual) out.dead = true;
    if (out.met === false || out.dead === true) {
        // заочно знакомому и умершему ничего «изнутри» не заводим: только кто он и что о нём известно
        const wasShort = old && (old.met === false || old.dead === true);
        if (!wasShort) for (const k of ['mood', 'moodSaid', 'faceSaid', 'face', 'moodlets', 'moodCalc', 'moodKey']) delete out[k];
        if (out.met === false && !wasShort) for (const k of ['impression', 'chem', 'chemNow']) delete out[k];
        return out;
    }

    if (modules.mood && (!fillOnly || !old.mood)) {
        if (fresh.mood) { out.mood = fresh.mood; out.moodSaid = fresh.mood; out.faceSaid = fresh.face || ''; }
        else if (fresh.face) out.faceSaid = fresh.face;
        if (fresh.moodlets || fresh.ended) out.moodlets = mergeMoodlets(old && old.moodlets, fresh.moodlets, fresh.ended);
        // Слово модели без эмоции за ним — заводим эту эмоцию. Если в списке уже есть другие эмоции, новая — слабая (+1):
        // главное настроение считается по всем эмоциям, как в «Симс», и одно слово модели их не перевешивает.
        if (fresh.mood && Array.isArray(out.moodlets)) {
            const face = (fresh.face && fresh.face !== 'neutral') ? fresh.face : guessFace(fresh.mood);
            const backed = face === 'neutral' || out.moodlets.some(m => (m.face || guessFace(m.emotion, m.tone)) === face);
            if (!backed) {
                const word = String(FACE_NAMES[face] || '').split(',')[0].trim();
                const tone = ['joy', 'excited', 'playful', 'energized', 'inspired', 'pride', 'confident', 'hope', 'grateful', 'calm', 'love', 'flirty', 'desire', 'curious'].includes(face) ? 'good' : (['focus', 'surprise', 'confused'].includes(face) ? 'mid' : 'bad');
                const w = out.moodlets.length ? 'light' : 'medium';
                // заводим её, только если модель объяснила, откуда это состояние, — пустых эмоций без причины не бывает
                if (word && fresh.moodWhy) out.moodlets = mergeMoodlets(out.moodlets, [{ emotion: word, feel: '', why: fresh.moodWhy, weight: w, tone, face, left: WEIGHT_TURNS[w][1] }]);
            }
        }
    }
    const rebuild = !old || !!mopts.rebuild;
    if (modules.wants && fresh.wants && (!fillOnly || !(old.wants || []).some(w => w.status === 'active'))) {
        const oldActive = ((old && old.wants) || []).filter(w => w.status === 'active').length;
        out.wants = mergeGoals(old && old.wants, fresh.wants, { done: 'done', dropped: 'dropped', cycle: out.cycle, maxNew: rebuild || oldActive < 3 ? MAX_GOALS : 2, rotateUnconfirmed: !rebuild, rotateAfter: 2, freshReplaceMin: 2 });
    }
    if (modules.fears && fresh.fears && (!fillOnly || !(old.fears || []).some(f => f.status === 'active'))) {
        const oldActive = ((old && old.fears) || []).filter(f => f.status === 'active').length;
        // вычеркнутые рукой страхи модель не возвращает
        const crossed = ((old && old.fearsCrossed) || []).map(normText);
        const freshF = crossed.length ? fresh.fears.filter(f => !crossed.includes(normText(f.text))) : fresh.fears;
        out.fears = mergeGoals(old && old.fears, freshF, { done: 'realized', dropped: 'gone', cycle: out.cycle, maxNew: rebuild || oldActive < 3 ? MAX_GOALS : 1, extra: ['strength', 'level'], rotateUnconfirmed: !rebuild, rotateAfter: 2, freshReplaceMin: 2 });
    }
    // Сбылся страх или исполнилось желание — это обязательно отражается на настроении,
    // даже если модель забыла добавить эмоцию.
    if (modules.mood && (!fillOnly || !old.mood)) {
        const added = fresh.moodlets || [];
        const nowClosed = (list, st) => (list || []).filter(x => x.status === st && x.closedAt === out.cycle);
        for (const f of nowClosed(out.fears, 'realized')) {
            if (added.some(m => m.tone === 'bad' && m.weight !== 'light')) break;
            const weight = (f.strength || 1) >= 3 ? 'deep' : 'medium';
            out.moodlets = mergeMoodlets(out.moodlets, [{ emotion: 'потрясение', feel: '', why: `сбылось то, чего боялся: ${f.text}`, weight, tone: 'bad', face: 'fear', left: WEIGHT_TURNS[weight][1] }]);
        }
        for (const w of nowClosed(out.wants, 'done')) {
            if (added.some(m => m.tone === 'good')) break;
            out.moodlets = mergeMoodlets(out.moodlets, [{ emotion: 'удовлетворение', feel: '', why: `исполнилось: ${w.text}`, weight: 'medium', tone: 'good', face: 'joy', left: WEIGHT_TURNS.medium[1] }]);
        }
        settleMood(out);
    }
    if (modules.dream && fresh.dream && (!fillOnly || !old.dream)) {
        const d = mergeDream(old, fresh.dream, out.cycle);
        if (d.changedAt === out.cycle) out.dreamChangedAt = out.cycle;
        delete d.changedAt;
        out.dream = d;
    }
    if (modules.traits && fresh.traits) {
        if (fillOnly && old.traits && old.traits.length) {
            for (const ot of out.traits || []) {
                if (ot.about) continue;
                const ft = findTrait(fresh.traits, ot.name);
                if (ft && ft.about) ot.about = ft.about;
            }
        } else {
            const r = mergeTraits(old, fresh, out.cycle, { minBase: (mopts.isMain || mopts.isPersona) ? 4 : 0 });
            out.traits = r.traits;
            if (r.changedAt !== undefined) out.traitChangedAt = r.changedAt;
        }
    }
    if (modules.impression && fresh.chem && !out.chem) out.chem = fresh.chem;
    // совместимость сейчас: стартует с первой и дальше живёт по чату
    if (modules.impression && out.chem && !out.chemNow) out.chemNow = { score: CHEM_SCORE[out.chem.level] ?? 0, why: '' };
    if (modules.impression && fresh.chemNow && out.chemNow && (!fillOnly || !old.chemNow)) {
        const prev = out.chemNow.score;
        let nextScore = fresh.chemNow.score;
        if (old && old.chemNow && !mopts.rebuild) {
            const cap = (fresh.chemNow.changed && fresh.chemNow.why) ? 2 : 1;
            const delta = nextScore - prev;
            if (Math.abs(delta) > cap) nextScore = prev + Math.sign(delta) * cap;
        }
        nextScore = Math.max(-3, Math.min(3, nextScore));
        out.chemNow = { score: nextScore, why: fresh.chemNow.why || out.chemNow.why || '' };
        if (out.chemNow.score !== prev) out.chemAt = out.cycle;
    }
    // что привлекает — заполняется один раз (или пока пусто); правки игрока модель не трогает
    // «лично ещё не встречались»: заведён по кнопке до первой встречи; первое впечатление снимает пометку
    if (fresh.impression) delete out.unmet;
    else if (fresh.unmet && !out.impression) out.unmet = true;
    if (modules.impression && !fresh.rel && !out.rel && !out.persona && out.impression) {
        const seeded = seedRel(out);
        if (seeded) out.rel = seeded;
    }
    if (modules.impression && fresh.rel && !out.persona && !out.relSet && (!fillOnly || !old.rel || old.rel.seeded)) {
        const { rel, log } = mergeRel(out.rel && out.rel.seeded ? null : out.rel, fresh.rel, out.cycle || 0);
        out.rel = rel;
        if (log) out.relLog = (out.relLog || []).concat([log]).slice(-12);
    }
    if (modules.attraction) {
        if (!out.attrSet && fresh.likes && fresh.likes.length && !(out.likes && out.likes.length)) out.likes = fresh.likes;
        if (!out.attrSet && fresh.dislikes && fresh.dislikes.length && !(out.dislikes && out.dislikes.length)) out.dislikes = fresh.dislikes;
    }
    if (modules.life !== false) {
        // брак и дети: заполняются один раз; потом — только если модель отметила событие (changed + why); правку игрока не трогаем
        if (fresh.life && (!out.lifeSet || lifeEmpty(out.life)) && !mopts.npc) {
            const { changed, ...life } = fresh.life;
            // пункты, которые игрок поменял сам, модель не трогает; остальные живут по истории
            const lock = out.lifeLock || {};
            for (const f of Object.keys(lock)) if (lock[f]) { if (out.life && out.life[f] !== undefined) life[f] = out.life[f]; else delete life[f]; }
            if (lifeEmpty(out.life)) {
                if (life.can === 'no' || life.own === 'no') { life.when = ''; life.count = 0; }
                out.life = life;
                delete out.lifeSet;
            }
            else if (!changed || fillOnly) {
                // пробелы («не ясно») заполняем без события — это не смена взглядов
                const next = Object.assign({}, out.life);
                let filled = false;
                for (const f of Object.keys(LIFE_FIELDS)) if (!next[f] && life[f]) { next[f] = life[f]; filled = true; }
                if (!next.count && life.count) { next.count = life.count; filled = true; }
                if (!next.why && life.why) { next.why = life.why; filled = true; }
                if (next.can === 'no' || next.own === 'no') { next.when = ''; next.count = 0; }
                if (filled && !out.lifeSet) out.life = next;
            }
            else if (changed && life.why) {
                const was = lifeText(out.life);
                const next = Object.assign({}, out.life);
                for (const f of Object.keys(LIFE_FIELDS)) if (life[f]) next[f] = life[f];
                if (life.count) next.count = life.count;
                next.why = life.why;
                if (next.can === 'no' || next.own === 'no') { next.when = ''; next.count = 0; }
                if (lifeText(next) !== was) {
                    out.lifeLog = [...(out.lifeLog || []), { at: out.cycle, from: was, to: lifeText(next), why: life.why }].slice(-6);
                    out.life = next;
                    out.lifeAt = out.cycle;
                }
            }
        }
    }
    if (modules.impression) {
        if (old && old.impression) {
            if (fresh.impression) {
                if (!fillOnly && fresh.impression.now) out.impression.now = fresh.impression.now;
                if (fresh.impression.known && !out.impression.known) out.impression.known = fresh.impression.known;
                if (out.impression.known && !cleanKnown(out.impression.known)) delete out.impression.known;
                if (fresh.impression.via && (!fillOnly || !out.impression.via)) out.impression.via = fresh.impression.via;
                if (!fillOnly) {
                    const last = out.attitude && out.attitude.length ? out.attitude[out.attitude.length - 1].s : out.impression.score;
                    const next = fresh.impression.nowScore ?? last;
                    out.impression.nowScore = next;
                    if (next !== last) {
                        out.attitude = (out.attitude || [{ s: out.impression.score, c: 1 }]).concat([{ s: next, c: out.cycle }]).slice(-16);
                    }
                }
            }
        } else if (fresh.impression) {
            out.impression = Object.assign({}, fresh.impression, { nowScore: fresh.impression.score });
            out.attitude = [{ s: fresh.impression.score, c: out.cycle }];
        }
    }
    return out;
}

// Применяет ответ модели к состоянию (которое уже «состарено» decayState).
// Возвращает новое состояние и список событий для всплывашек.
export function applyAnalysis(state, freshList, modules, opts = {}) {
    const next = JSON.parse(JSON.stringify(state || emptyState()));
    if (!next.characters) next.characters = {};
    if (!Array.isArray(next.order)) next.order = Object.keys(next.characters);
    const events = [];
    const maxChars = opts.maxChars || 4;
    const userName = opts.userName || '';

    if (opts.points) purseOf(next);
    // 0.4.3: у знакомых понаслышке «кто это», факты и смерть раньше могли попасть из лорбука — собираем заново из чата
    for (const k of next.order) {
        const c = next.characters[k];
        if (c && c.met === false && c.heardV !== 2) {
            delete c.heard;
            if (!c.whoManual) delete c.who;
            if (!c.deadManual) delete c.dead;
            c.heardV = 2;
        }
    }
    let purseGot = 0;
    // Смена персоны посреди истории: прежний герой игрока остаётся в дневнике обычным персонажем (с пометкой),
    // а новый получает свою запись. Вернётся игрок к старой персоне — запись снова станет его дневником.
    if (userName && opts.persona) {
        for (const k of next.order) {
            const c = next.characters[k];
            if (!c || !c.persona) continue;
            if (samePerson(k, userName) || samePerson(c.name, userName)) continue;
            delete c.persona;
            c.wasPersona = true;
        }
    }
    for (const fresh of freshList) {
        // персона игрока ведётся только если это включено; в лимит персонажей она не входит
        const isPersona = !!(userName && isPersonaMatch(fresh.name, userName, opts.personaAliases));
        if (isPersona && !opts.persona) continue;
        const key = isPersona
            ? (Object.keys(next.characters).find(k => next.characters[k].persona && isPersonaMatch(k, userName, opts.personaAliases))
                || Object.keys(next.characters).find(k => isPersonaMatch(k, userName, opts.personaAliases))
                || userName)
            : (Object.keys(next.characters).find(k => !next.characters[k].persona && (sameName(k, fresh.name) || namesMatch(k, fresh.name) || cardMatchesChar(fresh.name, k) || cardMatchesChar(k, fresh.name))) || fresh.name);
        if (isPersona) fresh.name = next.characters[key] ? next.characters[key].name : userName;
        const old = next.characters[key];
        const isMainHero = !!(opts.mains && isMain(fresh.name, opts.mains));
        // если НПС «понаслышке» (met: false) подняли в главные герои мультибота — раскрываем карточку целиком
        const oldForMerge = (isMainHero && old && old.met === false)
            ? (({ met, heard, heardV, ...rest }) => rest)(old)
            : old;
        // «знаком ли лично» — только про НПС: у персоны и главного персонажа этого поля нет
        if (isPersona || isMainHero) delete fresh.met;
        if (isPersona || isMainHero) delete fresh.dead;
        // без сообщений чата (разбор только лорбука) персона ничего нового о незнакомых не узнаёт
        const strangerNow = fresh.met === false || (oldForMerge && oldForMerge.met === false && fresh.met !== true);
        if (strangerNow && opts.noChat) {
            delete fresh.heard;
            delete fresh.dead;
            if (!oldForMerge || oldForMerge.met === false) delete fresh.who;
        }
        if (strangerNow) fresh.heardV = 2;
        // знакомые понаслышке в лимит персонажей не входят (их запись короткая), но и их не больше дюжины
        const heardOnly = (fresh.met === false && (!oldForMerge || oldForMerge.met !== true)) || fresh.dead === true;
        const counted = next.order.filter(k => next.characters[k] && !next.characters[k].persona && !isShortRecord(next.characters[k])).length;
        const heardCount = next.order.filter(k => isShortRecord(next.characters[k])).length;
        const forced = !!(opts.force && opts.force.some(n => String(n).toLowerCase() === String(fresh.name).toLowerCase()));
        if (!oldForMerge && !isPersona && !isMainHero && !forced && (heardOnly ? heardCount >= 12 : counted >= maxChars)) continue;
        const merged = mergeCharacter(oldForMerge, fresh, modules, { rebuild: !!opts.rebuild, isMain: isMainHero, isPersona, npc: !!(opts.mains && !isPersona && !isMainHero), fillOnly: !!opts.fillOnly, fromLore: !!opts.fromLore, hasLore: !!opts.hasLore, kind: opts.kind });
        if (isPersona) merged.persona = true;
        const evs = diffCharacter(old, merged, modules);
        if (merged.dream) delete merged.dream.event;
        if (opts.points) {
            let got = 0;
            for (const e of evs) {
                const p = POINTS[e.type] || 0;
                if (!p) continue;
                // «Забрать награду» вручную: за сбывшееся желание монеты не капают сами — желание ждёт с кнопкой
                if (opts.claimWants && e.type === 'want_done') {
                    const w = findByText(merged.wants, e.text);
                    if (!w) continue;
                    if ((merged.claimed || []).some(t => sameGoal(t, e.text))) merged.wants = merged.wants.filter(x => x !== w); // уже забирали (повторный разбор)
                    else { w.unclaimed = p; e.claim = p; }
                    continue;
                }
                got += p;
                e.points = p;
            }
            if (got) {
                purseGot += got;
                merged.points = (merged.points || 0) + got;
                // запоминаем, сколько дал этот ответ: при повторном разборе того же ответа очки не удвоятся
                merged.earned = got;
                merged.earnedAt = opts.mesId ?? null;
            }
        }
        if (evs.length) {
            const entries = evs.map(e => ({ type: e.type, text: eventText(e), m: opts.mesId ?? null }));
            merged.log = entries.reverse().concat(merged.log || []).slice(0, 40);
        }
        events.push(...evs);
        next.characters[key] = merged;
        if (!next.order.includes(key)) next.order.push(key);
    }
    next.order = next.order.filter(k => next.characters[k]);
    if (opts.points && purseGot) {
        next.purse = purseOf(next) + purseGot;
        // сколько дал этот ответ: при повторном разборе того же ответа монеты не удвоятся
        next.purseEarned = purseGot;
        next.purseAt = opts.mesId ?? null;
    }
    return { state: next, events };
}

// Повторный разбор того же ответа начинается с состояния ДО него — но то, что сделал сам игрок
// (награды, покупки, очки, закреплённая или придуманная заново мечта, закреплённые желания), сохраняем.
export function carryOwnEdits(base, own, mesId) {
    if (!own || !own.characters) return base;
    const out = JSON.parse(JSON.stringify(base || emptyState()));
    if (own.purse !== undefined) out.purse = Math.max(0, (own.purse || 0) - (own.purseAt === mesId ? (own.purseEarned || 0) : 0));
    if (Array.isArray(own.obtainedItems)) {
        out.obtainedItems = own.obtainedItems
            .filter(x => !(mesId !== undefined && mesId !== null && x && typeof x === 'object' && x.story && x.mes === mesId))
            .map(x => typeof x === 'string' ? { title: x } : Object.assign({}, x))
            .slice(-200);
    }
    if (!out.characters) out.characters = {};
    if (!Array.isArray(out.order)) out.order = Object.keys(out.characters);
    for (const [key, mine] of Object.entries(own.characters)) {
        let c = out.characters[key];
        if (!c) {
            if (!(mine.shop || mine.points || mine.collection || mine.buffs)) continue;
            c = out.characters[key] = { name: mine.name, g: mine.g || 'n' };
            if (!out.order.includes(key)) out.order.push(key);
        }
        for (const f of ['shop', 'buffs', 'collection']) if (mine[f]) c[f] = JSON.parse(JSON.stringify(mine[f]));
        if (c.collection && mesId !== undefined && mesId !== null) c.collection = c.collection.filter(x => !(x && x.story && x.mes === mesId));
        if (mine.claimed) c.claimed = mine.claimed.slice(-30);
        if (mine.points !== undefined) c.points = Math.max(0, (mine.points || 0) - (mine.earnedAt === mesId ? (mine.earned || 0) : 0));
        if (mine.dream && (mine.dream.pinned || mine.dream.manual)) {
            c.dream = JSON.parse(JSON.stringify(mine.dream));
            if (mine.dreamChangedAt !== undefined) c.dreamChangedAt = mine.dreamChangedAt;
        }
        // варианты новой мечты ждут выбора, пока мечта та же
        if (Array.isArray(mine.dreamOptions) && mine.dreamOptions.length && c.dream && mine.dream && c.dream.title === mine.dream.title) c.dreamOptions = JSON.parse(JSON.stringify(mine.dreamOptions));
        // сны, уже записанные к этому сообщению, не теряются при повторном разборе — к ним добавляются новые (и переносится отметка сбывания вещего сна)
        if (Array.isArray(mine.dreams) && mine.dreams.length && !(mine.edited && mine.edited.dreams === mesId)) {
            const have = Array.isArray(c.dreams) ? c.dreams.slice() : [];
            for (const d of mine.dreams) {
                if (!d || !d.text) continue;
                const existing = have.find(x => x && x.text === d.text);
                if (!existing) have.push(JSON.parse(JSON.stringify(d)));
                else if (d.fulfilled && !existing.fulfilled) {
                    existing.fulfilled = true;
                    if (d.fulfilledHow !== undefined) existing.fulfilledHow = d.fulfilledHow;
                    if (d.fulfilledAt !== undefined) existing.fulfilledAt = d.fulfilledAt;
                    if (d.fulfilledMes !== undefined) existing.fulfilledMes = d.fulfilledMes;
                }
            }
            c.dreams = have.sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-8);
        }
        if (mine.attrSet) c.attrSet = true;
        if (mine.lifeSet) { c.lifeSet = true; if (mine.life) c.life = JSON.parse(JSON.stringify(mine.life)); else delete c.life; }
        else if (mine.lifeLock && Object.keys(mine.lifeLock).length) {
            c.lifeLock = Object.assign({}, mine.lifeLock);
            c.life = Object.assign({}, c.life || {});
            for (const f of Object.keys(mine.lifeLock)) if (mine.life && mine.life[f] !== undefined) c.life[f] = mine.life[f];
            if (c.life.can === 'no' || c.life.own === 'no') { c.life.when = ''; c.life.count = 0; }
        }
        // дату рождения вписали руками — она главнее того, что нашла модель
        if (mine.bornManual) {
            c.bornManual = true;
            if (mine.born) c.born = JSON.parse(JSON.stringify(mine.born)); else delete c.born;
            if (mine.zodiac) c.zodiac = mine.zodiac;
        }
        // ориентацию указали руками — модель её не переписывает
        if (mine.orientManual) {
            c.orientManual = true;
            if (mine.orient) c.orient = mine.orient; else delete c.orient;
        }
        // тип личности и темперамент выбраны руками — модель их не переписывает; запоминаем исходный авто-вариант на случай возврата к «Авто»
        if (mine.ptypeAuto && mine.ptypeAuto.value) c.ptypeAuto = JSON.parse(JSON.stringify(mine.ptypeAuto));
        if (mine.temperAuto && mine.temperAuto.value) c.temperAuto = JSON.parse(JSON.stringify(mine.temperAuto));
        if (mine.ptypeManual) {
            c.ptypeManual = true;
            if (mine.ptype) {
                if (c.ptype !== mine.ptype) delete c.ptypeNote;
                c.ptype = mine.ptype;
                if (mine.ptypeNote) c.ptypeNote = mine.ptypeNote;
            } else { delete c.ptype; delete c.ptypeNote; }
        }
        if (mine.temperManual) {
            c.temperManual = true;
            if (mine.temper) {
                if (c.temper !== mine.temper) delete c.temperNote;
                c.temper = mine.temper;
                if (mine.temperNote) c.temperNote = mine.temperNote;
            } else { delete c.temper; delete c.temperNote; }
        }
        // правки игрока руками (удалил, закрепил, перенёс) — переносим блок целиком
        for (const f of ['wants', 'fears', 'traits', 'moodlets', 'likes', 'dislikes', 'dreams']) {
            if (mine.edited && mine.edited[f] === mesId && mine[f]) c[f] = JSON.parse(JSON.stringify(mine[f]));
        }
        for (const w of mine.wants || []) {
            if (!w.pinned || w.status !== 'active') continue;
            c.wants = c.wants || [];
            const have = findByText(c.wants, w.text);
            if (have) have.pinned = true;
            else c.wants.unshift({ text: w.text, status: 'active', pinned: true });
        }
    }
    return out;
}

// Забрать награду за сбывшееся желание: монеты в общий кошелёк, желание уходит из списка.
// Текст запоминаем, чтобы повторный разбор того же ответа не выдал награду второй раз.
export function claimWant(state, key, i) {
    const c = state && state.characters && state.characters[key];
    const w = c && c.wants && c.wants[i];
    if (!w || w.status !== 'done' || !w.unclaimed) return 0;
    const got = Number(w.unclaimed) || 0;
    state.purse = purseOf(state) + got;
    c.points = (c.points || 0) + got;
    c.claimed = [...(c.claimed || []), w.text].slice(-30);
    c.wants.splice(i, 1);
    return got;
}

export function diffCharacter(old, now, modules) {
    const ev = [];
    const who = now.name;
    if (modules.wants) {
        for (const w of now.wants || []) {
            const prev = findByText(old && old.wants, w.text);
            if (w.status === 'done' && (!prev || prev.status === 'active')) ev.push({ type: 'want_done', who, text: w.text });
        }
    }
    if (modules.fears) {
        for (const f of now.fears || []) {
            const prev = findByText(old && old.fears, f.text);
            if (f.status === 'realized' && (!prev || prev.status === 'active')) ev.push({ type: 'fear_real', who, text: f.text });
            if (f.status === 'gone' && prev && prev.status === 'active') ev.push({ type: 'fear_gone', who, text: f.text });
        }
    }
    if (modules.traits && old && old.traits && old.traits.length) {
        for (const t of now.traits || []) {
            const prev = findTrait(old.traits, t.name);
            if (!prev && t.kind === 'new') ev.push({ type: 'trait_new', who, text: t.name, why: t.why });
            else if (prev && prev.kind !== t.kind && t.kind === 'up') ev.push({ type: 'trait_up', who, text: t.name, why: t.why });
            else if (prev && prev.kind !== t.kind && t.kind === 'down') ev.push({ type: 'trait_down', who, text: t.name, why: t.why });
            else if (prev && prev.kind !== t.kind && t.kind === 'gone') ev.push({ type: 'trait_gone', who, text: t.name, why: t.why });
        }
    }
    if (modules.dream && now.dream && now.dream.event && old && old.dream) {
        if (now.dream.event === 'dream_change') ev.push({ type: 'dream_change', who, text: now.dream.title, why: now.dream.why });
        if (now.dream.event === 'dream_grow') ev.push({ type: 'dream_grow', who, text: `${now.dream.title} — ${now.dream.plus}`, why: now.dream.why });
    }
    if (modules.dream && now.dream && !(now.dream.event === 'dream_change')) {
        const before = old && old.dream ? old.dream.steps : [];
        for (const s of now.dream.steps) {
            const prev = findByText(before, s.text);
            if (s.done && prev && !prev.done) ev.push({ type: 'dream_step', who, text: s.text, dream: now.dream.title });
        }
        const all = now.dream.steps.length > 0 && now.dream.steps.every(s => s.done);
        const wasAll = old && old.dream && old.dream.steps.length > 0 && old.dream.steps.every(s => s.done);
        if (all && !wasAll && old && old.dream) ev.push({ type: 'dream_done', who, text: now.dream.title });
    }
    if (modules.impression && now.impression && !(old && old.impression)) {
        ev.push({ type: 'impression', who, text: now.impression.label, why: now.impression.why, score: now.impression.score });
    }
    if (modules.impression && now.impression && old && old.impression) {
        const was = old.impression.nowScore ?? old.impression.score;
        const is = now.impression.nowScore ?? was;
        const flipped = (was > 0 && is < 0) || (was < 0 && is > 0);
        if (Math.abs(is - was) >= 2 || flipped) ev.push({ type: 'attitude', who, text: now.impression.now, from: was, to: is });
    }
    // отношения по шкалам (знакомые → друзья, помолвлены…): одинаково для главного героя и НПС; только запись этого же разбора
    if (modules.impression && old && !now.persona) {
        const log = (now.relLog || [])[(now.relLog || []).length - 1];
        const oldLast = (old.relLog || [])[(old.relLog || []).length - 1];
        if (log && log.c === now.cycle && log.to && log.from !== log.to && !(oldLast && oldLast.c === log.c && oldLast.to === log.to)) {
            ev.push({ type: 'attitude', rel: true, who, text: log.from ? `${log.from} → ${log.to}` : log.to, why: log.why || '' });
        }
    }
    return ev;
}

export function signed(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '0';
    return v > 0 ? `+${v}` : String(v);
}

export function eventTitle(ev) {
    return {
        want_done: 'Желание исполнено',
        fear_real: 'Страх сбылся',
        fear_gone: 'Страх отступил',
        trait_new: 'Новая черта',
        trait_up: 'Черта усилилась',
        trait_down: 'Черта слабеет',
        trait_gone: 'Черта ушла',
        dream_step: 'Шаг к мечте',
        dream_done: 'Мечта сбылась',
        dream_change: 'Мечта изменилась',
        dream_grow: 'Мечта дополнилась',
        reward: 'Награда',
        impression: 'Первое впечатление',
        attitude: 'Отношение изменилось',
        achievement: 'Достижение',
        note: 'Дневник',
        night: 'Сон',
        rumor: 'Слух',
        meme: 'Мем',
    }[ev.type] || 'Внутренний мир';
}

// Погода, сны и слухи — что модель может вернуть рядом с characters
export const WEATHER_SKIES = ['ясно', 'облачно', 'пасмурно', 'дождь', 'ливень', 'гроза', 'снег', 'метель', 'туман', 'ветер', 'жара', 'мороз'];
export const DREAM_TONES = ['сладкий', 'тревожный', 'кошмар', 'странный', 'романтичный', 'вещий'];
const cut = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export function cleanWeather(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const sky = WEATHER_SKIES.includes(String(raw.sky || '').toLowerCase()) ? String(raw.sky).toLowerCase() : '';
    const n = parseFloat(String(raw.temp ?? '').replace('−', '-').replace(',', '.'));
    const temp = Number.isFinite(n) && Math.abs(n) < 70 ? Math.round(n) : null;
    const note = cut(raw.note, 60);
    return sky || temp !== null || note ? { sky, temp, note } : null;
}
// Сны за ночь: модель может вернуть один сон или список (по сну на каждого, кто спал).
export function cleanNightDreams(raw) {
    const list = Array.isArray(raw) ? raw : (raw ? [raw] : []);
    return list.map(cleanNightDream).filter(Boolean).slice(0, 6);
}
// Формы сна: сцена, обрывки-образы, разговор во сне, воспоминание, символ, повторяющийся сон
export const DREAM_FORMS = ['scene', 'fragments', 'dialog', 'memory', 'symbol', 'recurring'];
export const DREAM_FORM_NAMES = { scene: 'сон', fragments: 'обрывки', dialog: 'разговор во сне', memory: 'сон-воспоминание', symbol: 'знак', recurring: 'снова этот сон' };
export function cleanNightDream(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const who = cut(raw.who, 60);
    const f0 = String(raw.form || '').toLowerCase().trim();
    let form = DREAM_FORMS.includes(f0) ? f0 : 'scene';
    const lines = (Array.isArray(raw.lines) ? raw.lines : [])
        .map(l => (l && typeof l === 'object') ? { who: capFirst(cut(l.who || l.name, 40)), text: capFirst(cut(l.text || l.say, 160)) } : { who: '', text: capFirst(cut(l, 160)) })
        .filter(l => l.text).slice(0, 5);
    if (form === 'dialog' && lines.length < 2) form = 'scene';
    if (form === 'fragments' && lines.length < 2) form = 'scene';
    let text = cut(raw.text, 320);
    if (!text && lines.length) text = cut(lines.map(l => (l.who ? `${l.who}: ` : '') + l.text).join(' … '), 320);
    if (!who || !text) return null;
    const out = { who, text: capFirst(text), thought: capFirst(cut(raw.thought, 200)), tone: DREAM_TONES.includes(raw.tone) ? raw.tone : 'странный' };
    if (form !== 'scene') out.form = form;
    if (form === 'dialog' || form === 'fragments') out.lines = lines;
    const sym = capFirst(cut(raw.symbol, 40));
    if (form === 'symbol' && sym) out.symbol = sym;
    const when = capFirst(cut(raw.when, 60));
    if (form === 'memory' && when) out.when = when;
    const omen = capFirst(cut(raw.omen, 180));
    if (out.tone === 'вещий' && omen) out.omen = omen;
    return out;
}

// Вещий сон: дар предвидения в карточке/лоре, шанс прока и привязка баффа-предзнаменования
export function hasPropheticGift(text) {
    const t = String(text || '').replace(/ё/g, 'е');
    if (!t.trim()) return false;
    const NEG_BEFORE = /(?:^|[^а-яa-z])(?:не|нет|без|никак\S*|никогда\s+не|уже\s+не|больше\s+не|не\s+обладает|не\s+имеет|лишен[аоы]?|not|no|never|without|lacks?|doesn'?t\s+have|does\s+not\s+have|isn'?t|isnt)\s+(?:(?:a|an|the|дар(?:а|ом)?|способност(?:и|ью))\s+)*$/i;
    const pats = [
        /(?:^|[^а-яa-z])(вещ(?:ий|ие|их|им|ую|его)\s+с(?:он|н[а-я]*))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(предвид(?:ение|ения|ению|ением|ит|еть|ящ[а-я]*))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(провид(?:ец|ица|ицы|ице|ицей|ение|ения|ению|ением))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(оракул[а-я]*)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(пророч(?:еств[а-я]*|иц[а-я]*|ит))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(пророк[а-я]*)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(ясновид[а-я]*)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(дар\s+(?:пророчества|предвидения|видений))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(видит\s+будущее)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(видения\s+будущего)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(prophetic\s+dreams?)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(precognition)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(precognitive)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(clairvoyan(?:t|ce))(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(oracle)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(seer)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(prophet(?:ess)?)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(foresight)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(divination)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(sees?\s+the\s+future)(?=$|[^а-яa-z])/gi,
        /(?:^|[^а-яa-z])(visions?\s+of\s+the\s+future)(?=$|[^а-яa-z])/gi,
    ];
    for (const re of pats) {
        for (const m of t.matchAll(re)) {
            const word = m[1] || m[0];
            const start = m.index + m[0].indexOf(word);
            const before = t.slice(Math.max(0, start - 36), start);
            if (NEG_BEFORE.test(before)) continue;
            return true;
        }
    }
    return false;
}

export function propheticChance(hasGift) {
    return hasGift ? 0.45 : 0.08;
}

export function rollPropheticDream({ hasGift = false, alreadyActive = false, rng = Math.random } = {}) {
    if (alreadyActive) return false;
    return rng() < propheticChance(hasGift);
}

export function attachProphecyBuff(c, dream, { maxTurns = 12 } = {}) {
    if (!c || !dream) return null;
    if (!Array.isArray(c.buffs)) c.buffs = [];
    const existing = c.buffs.find(b => b && b.kind === 'prophecy');
    if (existing) return existing;
    const buff = {
        id: 'pr_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
        title: 'Вещий сон',
        icon: 'moon',
        kind: 'prophecy',
        effect: dream.omen || dream.text,
        desc: dream.text,
        left: 1,
        age: 0,
        maxAge: maxTurns,
        turns: maxTurns,
        cost: 0,
        free: true,
        dreamAt: dream.at || Date.now(),
    };
    c.buffs.push(buff);
    dream.prophecyId = buff.id;
    return buff;
}

// ---------- Мемы: смешные картинки и тексты по ситуации, как в русском интернете ----------
// Большой пул форматов. Каждый раз модели предлагается случайная горсть из них (без недавних),
// так мемы не повторяются, а запрос не раздувается. spec — что заполнить, need — сколько строк нужно минимум.
const L2 = '"lines":[{"who":"…","text":"…"}]';
export const MEME_DEFS = {
    macro: { name: 'картинка с подписью', pic: true, spec: 'картинка, "top" и "bottom" — подпись сверху и снизу' },
    when: { name: '«Когда…»', pic: true, spec: '"top":"Когда …", под ним картинка-реакция' },
    pov: { name: 'POV', pic: true, spec: '"top":"POV: …" — зритель на месте кого-то в сцене' },
    reaction: { name: 'моё лицо, когда', pic: true, spec: '"top":"Моё лицо, когда …" или "Лицо [имя], когда …", картинка — эта самая гримаса' },
    demotivator: { name: 'демотиватор', pic: true, spec: 'картинка в чёрной рамке, "title" крупно и "text" мелко под ним — пафосно-грустно' },
    nature: { name: 'документалка о природе', pic: true, spec: 'голос за кадром как в фильме о дикой природе: "text" — «Перед нами самец… в естественной среде…» про героя, картинка — герой «в дикой природе»' },
    trailer: { name: 'трейлер', pic: true, spec: 'голос из трейлера блокбастера: "text" — «В мире, где… один человек…», "title" — название фильма про эту сцену' },
    quote: { name: 'пацанская цитата', pic: true, spec: 'цитата «на века» в стиле пафосных пабликов: "text" — мудрость (глупо-пафосная), "who" — автор (герой или «Волк»), картинка — пафосный портрет' },
    compare: { name: 'это / а вот это', need: 2, spec: '"lines":[{"text":"то, что не нравится"},{"text":"то, что нравится"}]' },
    expect: { name: 'ожидание / реальность', need: 2, spec: '"lines":[{"text":"ожидание"},{"text":"реальность"}]' },
    before: { name: 'до / после', need: 2, spec: '"lines":[{"text":"до"},{"text":"после"}] — что было до события сцены и что стало' },
    started: { name: 'как начиналось / как идёт', need: 2, spec: '"lines":[{"text":"как всё начиналось"},{"text":"как всё идёт сейчас"}]' },
    see: { name: 'как меня видят', need: 3, spec: '"title":"[герой] глазами…", "lines":[{"who":"Мама","text":"…"},{"who":"Друзья","text":"…"},{"who":"Я","text":"…"},{"who":"На самом деле","text":"…"}] 3–4 штуки, у каждой "emoji"' },
    nobody: { name: 'никто: …', need: 2, spec: '"lines":[{"who":"Никто","text":""},{"who":"Абсолютно никто","text":""},{"who":"имя героя","text":"что он выкинул"}]' },
    me: { name: 'я / тоже я', need: 2, spec: '"lines":[{"who":"Я","text":"…"},{"who":"Тоже я","text":"…"}] от лица героя' },
    doctor: { name: 'врач / я', need: 2, spec: '"lines":[{"who":"Врач","text":"запрет или совет"},{"who":"Я / имя героя","text":"что он тут же делает"}]' },
    mom: { name: 'мам, можно…', need: 2, spec: '"lines":[{"who":"Я","text":"Мам, можно …?"},{"who":"Мама","text":"У нас есть … дома"},{"who":"… дома","text":"жалкая версия"}]' },
    therapist: { name: 'психолог: его не существует', need: 2, spec: '"lines":[{"who":"Психолог","text":"[страшное] не существует, оно не может тебе навредить"},{"who":"[страшное]","text":"…"}]' },
    interview: { name: 'собеседование', need: 2, spec: '"lines":[{"who":"HR","text":"вопрос"},{"who":"[герой]","text":"ответ"}] 2–4 реплики, как на собеседовании' },
    translator: { name: 'перевод с языка героя', need: 2, spec: '"title":"Переводчик с языка [героя]", "lines":[{"who":"Сказал","text":"…"},{"who":"Имел в виду","text":"…"}] 1–2 пары' },
    twotypes: { name: 'два типа людей', need: 2, spec: '"title":"Есть два типа людей", "lines":[{"text":"первые…"},{"text":"вторые…"}], можно третью — «и [герой]»' },
    chat: { name: 'переписка', need: 2, spec: 'переписка, "lines":[{"who":"кто","text":"сообщение"}] 2–4 сообщения' },
    groupchat: { name: 'общий чат', need: 3, spec: 'групповой чат, "title":"название чата (смешное)", "lines":[{"who":"кто","text":"сообщение"}] 3–5 сообщений от разных людей' },
    search: { name: 'история поиска', need: 3, spec: '"title":"История поиска [героя]", "lines":[{"text":"запрос"}] 3–5 запросов, по нарастающей паники или абсурда' },
    autocomplete: { name: 'подсказки поисковика', need: 3, spec: '"top":"начало запроса", "lines":[{"text":"вариант подсказки целиком"}] 3–4 подсказки' },
    notifications: { name: 'уведомления', need: 2, spec: 'экран блокировки, "lines":[{"who":"приложение или отправитель","text":"уведомление"}] 2–4 штуки' },
    top: { name: 'топ', need: 3, spec: '"title":"Топ-N …", "lines":[{"text":"пункт"}] 3–5 пунктов, последний — неожиданный' },
    starter: { name: 'стартовый набор', need: 3, spec: '"title":"Стартовый набор [кого]", "lines":[{"text":"предмет","who":"эмодзи"}] 4–6 вещей' },
    recipe: { name: 'рецепт', need: 2, spec: '"title":"Рецепт: [чего]", "lines":[{"who":"сколько","text":"ингредиент"}] 3–5 штук, "bottom" — способ приготовления одной фразой' },
    redflags: { name: 'красные флаги', need: 2, spec: '"title":"Красные флаги …", "lines":[{"text":"флаг"}] 3–4 штуки' },
    greenflags: { name: 'зелёные флаги', need: 2, spec: '"title":"Зелёные флаги …", "lines":[{"text":"флаг"}] 3–4 штуки' },
    rules: { name: 'правила', need: 2, spec: '"title":"Правила [места или героя]", "lines":[{"text":"правило"}] 3–5, последнее нарушает все предыдущие' },
    checklist: { name: 'чек-лист', need: 2, spec: '"title":"План на день / список дел", "lines":[{"text":"дело","val":1}] — val 1 сделано, 0 нет, 3–5 пунктов' },
    signs: { name: 'ты точно…, если', need: 2, spec: '"title":"Ты точно [кто], если…", "lines":[{"text":"признак"}] 3–4' },
    patch: { name: 'обновление героя', need: 2, spec: '"title":"[Герой] 2.0 — список изменений", "lines":[{"who":"+","text":"добавлено"},{"who":"−","text":"удалено"},{"who":"фикс","text":"исправлено"}] 3–5' },
    bingo: { name: 'бинго', need: 6, spec: '"title":"Бинго: [кто или что]", "lines":[{"text":"клетка","val":1}] ровно 9 клеток, val 1 — уже случилось' },
    receipt: { name: 'чек', need: 2, spec: '"title":"название лавки или магазина", "lines":[{"text":"позиция","who":"цена"}] 3–5, "bottom":"ИТОГО: …"' },
    priceless: { name: 'бесценно', need: 2, spec: 'как в рекламе: "lines":[{"text":"вещь","who":"цена"}] 2–3, "bottom":"[момент] — бесценно"' },
    tier: { name: 'тир-лист', need: 3, spec: '"title":"Тир-лист …", "lines":[{"who":"S","text":"что-то"},{"who":"A","text":"…"},{"who":"C","text":"…"},{"who":"F","text":"…"}] 3–5 рядов' },
    align: { name: 'мировоззрение 3×3', need: 9, spec: 'таблица мировоззрений, "title":"тема", "lines" ровно 9 штук по порядку: законный добрый, нейтральный добрый, хаотичный добрый, законный нейтральный, истинно нейтральный, хаотичный нейтральный, законный злой, нейтральный злой, хаотичный злой — у каждого "text"' },
    iceberg: { name: 'айсберг', need: 3, spec: '"title":"Айсберг …", "lines":[{"text":"уровень"}] 4–5 уровней — сверху все знают, внизу жуткие тайные факты' },
    stats: { name: 'характеристики', need: 3, spec: 'как в игре: "title":"[герой], ур. N", "lines":[{"who":"характеристика","val":0..10}] 4–5, смешные навыки' },
    meter: { name: 'уровень чего-то', spec: 'шкала: "title":"Уровень [чего]", "score":0..100, "bottom":"подпись к уровню", "emoji"' },
    loading: { name: 'загрузка', spec: 'полоса загрузки: "title":"Загрузка [чего]…", "score":0..100, "text":"подпись под полосой"' },
    poll: { name: 'опрос', need: 2, spec: 'опрос в сторис: "title":"вопрос", "lines":[{"text":"вариант","val":проценты}] 2–3 варианта' },
    error: { name: 'системная ошибка', spec: 'окно ошибки компьютера: "title":"заголовок окна", "text":"сообщение об ошибке", "lines":[{"text":"кнопка"}] 1–2 кнопки' },
    achievement: { name: 'достижение', spec: '"title":"название ачивки", "text":"за что", "emoji"' },
    quest: { name: 'новый квест', spec: '"title":"название задания", "text":"описание", "lines":[{"text":"награда"}] 1–2' },
    notice: { name: 'объявление на подъезде', spec: '"title":"ВНИМАНИЕ / ОБЪЯВЛЕНИЕ", "text":"текст объявления", "bottom":"что на отрывных листочках"' },
    sign: { name: 'табличка', spec: 'предупреждающая табличка: "title":"ОСТОРОЖНО: …", "text":"мелкий текст", "emoji"' },
    horoscope: { name: 'гороскоп', spec: '"who":"знак или имя героя", "text":"прогноз на сегодня", "emoji"' },
    news: { name: 'срочная новость', spec: '"source":"канал или газета", "title":"СРОЧНО: заголовок", "text":"подробность"' },
    review: { name: 'отзыв', spec: 'отзыв на героя или событие как на товар: "title":"что оценивают", "who":"автор отзыва", "score":1..5, "text":"отзыв"' },
    status: { name: 'статус', spec: 'статус в соцсети: "who":"чей", "text":"пафосный или страдальческий статус"' },
    card: { name: 'паспорт персонажа', need: 3, spec: '"title":"имя", "lines":[{"who":"поле","text":"значение"}] 4–5 смешных полей' },
    dictionary: { name: 'словарь', spec: '"title":"слово (имя героя как глагол или новое слово)", "who":"часть речи", "text":"значение", "bottom":"пример употребления"' },
    formula: { name: 'формула', need: 2, spec: '"lines":[{"text":"слагаемое"}] 2–3, "bottom":"результат"' },
    brain: { name: 'уровни мозга', need: 3, spec: '"lines" 3–4 ступени, от простого к «просветлённому» абсурду' },
    buttons: { name: 'две кнопки', need: 2, spec: 'две НАКЛОННЫЕ (−13°) белые таблички прямо НАД красными кнопками: "lines":[{"text":"левая табличка — коротко, 2–5 слов до 24 знаков"},{"text":"правая табличка — коротко, 2–5 слов до 24 знаков"}], "who" — кто потеет (имя героя → подставится аватарка/чип)' },
    tweet: { name: 'пост', spec: 'пост в соцсети, "who":"автор","source":"@ник","text":"…", можно "likes" и "reposts"' },
    plan: { name: 'план / реальность', need: 2, spec: '"lines":[{"text":"как было задумано"},{"text":"как вышло на деле"}]' },
    now: { name: 'тогда / сейчас', need: 2, spec: '"lines":[{"text":"тогда (в начале истории)"},{"text":"сейчас"}]' },
    average: { name: 'средний фанат / средний enjoyer', need: 2, spec: '"lines":[{"who":"Средний фанат [чего-то]","text":"жалкое описание"},{"who":"Средний enjoyer [другого]","text":"гордое описание"}], у каждой строки "val" не нужен' },
    vs: { name: 'битва X против Y', need: 2, spec: '"title":"раунд или повод", "lines":[{"who":"боец 1","text":"его приём или сила"},{"who":"боец 2","text":"его приём"}]' },
    chad: { name: 'виржин против чада', need: 2, spec: '"lines":[{"who":"Виржин [кто]","text":"как он делает это неловко"},{"who":"Чад [кто]","text":"как он делает это уверенно"}]' },
    friend: { name: 'друг / я', need: 2, spec: '"lines":[{"who":"Друг","text":"совет или вопрос"},{"who":"Я / имя героя","text":"ответ или поступок"}]' },
    teacher: { name: 'учитель / класс', need: 2, spec: '"lines":[{"who":"Учитель","text":"…"},{"who":"Класс / кто-то","text":"…"}] 2–4 реплики' },
    boss: { name: 'начальник / я', need: 2, spec: '"lines":[{"who":"Начальник","text":"…"},{"who":"Я / герой","text":"…"}]' },
    grandma: { name: 'бабушка', need: 2, spec: '"lines":[{"who":"Бабушка","text":"«ты похудел», «поешь», «а жениться когда»…"},{"who":"[герой]","text":"…"}] 2–4 реплики' },
    inner: { name: 'внутренний голос', need: 2, spec: '"lines":[{"who":"[герой] снаружи","text":"что говорит вслух"},{"who":"Внутренний голос","text":"что думает на самом деле"}] 1–2 пары' },
    faq: { name: 'частые вопросы', need: 2, spec: '"title":"Частые вопросы о [ком/чём]", "lines":[{"who":"Вопрос","text":"…"},{"who":"Ответ","text":"…"}] 2–3 пары' },
    diary: { name: 'личный дневник', spec: 'запись в тайном дневнике героя: "title":"дата или «Дорогой дневник»", "text":"запись с драмой", "who":"чей дневник"' },
    certificate: { name: 'грамота', spec: 'почётная грамота: "who":"кого награждают", "text":"за что (смешно и торжественно)", "source":"кто наградил"' },
    wanted: { name: 'разыскивается', pic: true, spec: 'плакат «Разыскивается»: "title":"имя", "text":"за что разыскивается", "bottom":"награда"' },
    ticket: { name: 'билет', need: 2, spec: 'билет на событие сцены: "title":"название события", "lines":[{"who":"поле (место, время, ряд)","text":"значение"}] 3–4' },
    tiktok: { name: 'тикток', pic: true, spec: 'видео в тиктоке: "text":"подпись с хэштегами", "source":"♫ название звука", "who":"@ник автора", "likes":число' },
    battery: { name: 'заряд батарейки', spec: '"title":"Социальная батарейка [кого] / заряд [чего]", "score":0..100, "bottom":"подпись"' },
    timeline: { name: 'хронология', need: 3, spec: '"title":"Хронология [чего]", "lines":[{"who":"время","text":"что случилось"}] 3–5 шагов, по нарастающей' },
    manual: { name: 'инструкция по применению', need: 3, spec: '"title":"Инструкция: [герой]", "lines":[{"text":"шаг или правило ухода"}] 3–5, "bottom":"предупреждение мелким шрифтом"' },
    menu: { name: 'меню', need: 3, spec: '"title":"название заведения или «Меню дня»", "lines":[{"text":"блюдо со смешным названием","who":"цена"}] 3–5' },
    forecast: { name: 'прогноз настроения', need: 3, spec: '"title":"Прогноз [чего] на сегодня", "lines":[{"who":"время","text":"прогноз с эмодзи погоды"}] 3–4' },
    comic: { name: 'комикс', need: 2, spec: 'комикс из старых пабликов в 3–4 кадра: "title" — название (можно без), "lines":[{"who":"эмодзи-лицо кадра","text":"реплика или мысль"}] 3–4 кадра, последний — панчлайн' },
    bebill: { name: 'будь как…', spec: '"title":"Это [герой].", "lines":[{"text":"Он …"},{"text":"Он не …"}] 2–3 пункта, "bottom":"[Герой] умный. Будь как [герой]." — как старый мем «Будь как Билл»' },
    nothing: { name: 'ничего необычного', pic: true, spec: '"top":"Ничего необычного, просто [абсурдная ситуация из истории как будто это норма]", картинка' },
    meanwhile: { name: 'тем временем…', pic: true, spec: '"top":"Тем временем в [месте или у героя]…", "bottom":"что там творится" (можно без), картинка' },
    likeif: { name: 'лайк, если…', pic: true, spec: 'пост из старого ВК: "top":"Поставь лайк, если тоже …" или «Лайк, если …», картинка' },
    loveis: { name: 'Love is…', pic: true, spec: 'вкладыш из жвачки: "text" — окончание фразы «Love is…» по-русски, про героев (смешно или трогательно), "emoji" — пара фигурок или предмет' },
    story: { name: 'история с пикабу', spec: 'пост-история: "title":"заголовок поста", "text":"3–5 коротких предложений от первого лица героя, с неожиданным концом", "lines":[{"text":"тег"}] 2–3 тега, "score":рейтинг поста' },
    saywithout: { name: 'скажи, не говоря', spec: '"title":"Скажи, что ты [кто], не говоря, что ты [кто]", "who":"кто отвечает (герой)", "text":"его ответ — смешное доказательство"' },
    fact: { name: 'интересный факт', spec: 'паблик «интересных фактов»: "title":"Интересный факт" или «Факт №N», "text":"«факт» о герое или мире, звучит научно, но абсурден", "emoji"' },
    rarephoto: { name: 'редкое фото', pic: true, spec: 'старое фото в сепии: "top":"Редкое фото: [кто и что делает]" или «Найдено в архиве: …», "bottom":"подпись мелко" (можно без), картинка' },
    // нарисованные: человечки и схемы на вёрстке
    stick: { name: 'диалог в 2 кадра', need: 2, draw: true, spec: 'понятный комикс из 2 контрастных кадров (снаружи / внутри, ожидание / реакция, что сказал / что подумал): "title":"понятная завязка сцены (обязательно!)", "lines":[{"img":"шаблон или пусто","pose":"поза","who":"кто или подпись кадра (например «Снаружи» / «Внутри»)","text":"ПОЛНАЯ смешная фраза или реплика (не 2 сухих слова!)"}] ровно 2' },
    bellcurve: { name: 'колокол IQ', need: 3, draw: true, spec: '3 белые области прямо над головами (IQ 55 слева, IQ 100 сверху, IQ 145 справа): "lines":[{"who":"55","text":"простая мысль, 2–5 слов до 26 знаков"},{"who":"100","text":"сложное нытьё, 3–7 слов до 38 знаков"},{"who":"145","text":"та же простая мысль, 2–5 слов до 26 знаков"}] — ровно 3' },
    trolley: { name: 'дилемма вагонетки', need: 2, draw: true, spec: '"title":"выбор", "who":"кто у рычага", "lines":[{"text":"что на одном пути"},{"text":"что на другом"}]' },
    exit: { name: 'резкий съезд', need: 2, draw: true, spec: 'зелёный дорожный щит НАД трассой: "who":"кто за рулём машины (имя героя)", "lines":[{"text":"левая колонка щита ↑ — разумное, 2–4 слова до 22 знаков"},{"text":"правая колонка щита ↗ — дичь, 2–5 слов до 26 знаков"}] ровно 2' },
    pie: { name: 'круговая диаграмма', need: 2, draw: true, spec: '"title":"Из чего состоит [герой/день]", "lines":[{"text":"доля","val":число}] 2–5 долей, сумма 100' },
    venn: { name: 'диаграмма Венна', need: 2, draw: true, spec: '"lines":[{"text":"левый круг"},{"text":"правый круг"}], "text":"что на пересечении (панчлайн)"' },
    graph: { name: 'график', need: 2, draw: true, spec: '"title":"заголовок", "who":"подпись оси", "lines":[{"text":"точка","val":0–100}] 3–5 точек по порядку — линия идёт по val' },
    captcha: { name: 'капча', need: 4, draw: true, spec: '"title":"Выберите все изображения, где [что-то про героя]", "lines":[{"text":"подпись клетки","val":1 если подходит, 0 если нет}] 6–9 клеток, "emoji" можно' },
    rpg: { name: 'диалог из ретро-игры', draw: true, spec: '"who":"кто говорит", "text":"реплика", "lines":[{"text":"вариант ответа"}] 2–3 варианта (смешные), "emoji":"портрет"' },
    sms: { name: 'смс на кнопочном', draw: true, spec: '"who":"от кого", "text":"смс капсом или с опечатками, как в 2007-м", "bottom":"время" (можно без)' },
    tombstone: { name: 'надгробие', draw: true, spec: '"title":"Здесь покоится [что-то: гордость, план, нервы героя]", "text":"годы или эпитафия"' },
    tearoff: { name: 'объявление с отрывными', need: 2, draw: true, spec: '"title":"ОБЪЯВЛЕНИЕ / СРОЧНО / ОТДАМ", "text":"текст объявления", "lines":[{"text":"на отрывном листочке"}] 3–6' },
    homework: { name: 'задача из учебника', draw: true, spec: '"title":"Задача №…", "text":"условие про героев", "bottom":"«решение» школьника — абсурдный ответ", "who":"оценка учителя (2, кол, 5+)"' },
    mock: { name: 'передразнивание', draw: true, spec: '"who":"кто сказал", "top":"что сказал", "text":"то же самое — его передразнивают (регистр поменяется сам)"' },
    isthis: { name: 'это что, …?', draw: true, spec: '"who":"кто смотрит", "top":"на что смотрит", "text":"Это что, [неверная догадка]?"' },
    shrug: { name: 'пожать плечами', draw: true, spec: '"top":"ситуация", "text":"реакция героя одной фразой"' },
    facepalm: { name: 'фейспалм', draw: true, spec: '"top":"что произошло", "who":"кто держится за лицо"' },
    buff: { name: 'качок / хлюпик', need: 2, draw: true, spec: '"lines":[{"who":"тогда / они / в мечтах","text":"сильная версия"},{"who":"сейчас / мы / в реальности","text":"жалкая версия"}]' },
    map: { name: 'карта по мнению…', need: 3, draw: true, spec: '"title":"Карта [места] по мнению [героя]", "lines":[{"text":"область"}] 3–6 областей' },
    week: { name: 'планы на неделю', need: 4, draw: true, spec: '"title":"Планы [героя]", "lines":[{"who":"Пн","text":"план"}] 4–7 дней, последний ломает шаблон' },
    wikihow: { name: 'инструкция в 3 шага', need: 3, draw: true, spec: '"title":"Как [сделать что-то] за 3 шага", "img":"одна точная мем-картинка под итог инструкции", "lines":[{"text":"короткий шаг"}] ровно 3' },
    scroll: { name: 'свиток истины', draw: true, spec: 'УЗКИЙ белый свиток в левом нижнем кадре: "who":"кто ищет истину (имя героя)", "text":"неприятная правда — строго коротко, 2–6 слов до 34 знаков, иначе не влезет в свиток"' },
    dating: { name: 'анкета знакомств', draw: true, spec: '"who":"Имя, возраст", "text":"о себе (смешно)", "lines":[{"text":"интерес-тег"}] 2–4, "emoji":"фото"' },
    sale: { name: 'карточка товара', draw: true, spec: 'маркетплейс или барахолка: "title":"товар (герой или его вещь)", "text":"описание продавца", "who":"цена", "score":оценка 1–5, "lines":[{"text":"отзыв"}] 0–2' },
    playlist: { name: 'плейлист героя', need: 3, draw: true, spec: '"title":"название плейлиста", "lines":[{"who":"исполнитель (выдуманный)","text":"название трека"}] 3–6' },
    wrapped: { name: 'итоги года', need: 3, draw: true, spec: '"title":"[Герой]: итоги года", "lines":[{"who":"цифра или топ-1","text":"за что"}] 3–4' },
    voice: { name: 'голосовое с расшифровкой', spec: 'пузырь длинного голосового сообщения с расшифровкой: "who":"от кого", "top":"длительность (например 04:38)", "text":"сбивчивая расшифровка потока сознания со словами-паразитами («короче», «слушай», «вообще не то»)", "bottom":"время или реакция (например 03:54)"' },
    call: { name: 'входящий звонок', spec: 'экран входящего звонка: "who":"кто звонит («Твоя Совесть», «Здравый смысл», «Проблемы», имя героя)", "top":"подпись («мобильный», «звонит 8-й раз»)", "emoji":"аватарка-эмодзи", "lines":[{"text":"красная кнопка — как слиться"},{"text":"зелёная кнопка — что будет, если ответить"}]' },
    mailru: { name: 'ответы Mail.ru', spec: 'вопрос и «лучший ответ» как на Ответах Mail.ru: "title":"отчаянный или абсурдный вопрос от героя", "who":"ник автора вопроса", "text":"текст «Лучшего ответа» — уверенный ироничный совет", "source":"ник ответчика со статусом («Мудрец (14820)», «Оракул»)"' },
    wiki: { name: 'статья в Википедии', spec: 'энциклопедическая статья о герое или событии как в Википедии: "title":"заголовок статьи", "top":"плашка сверху («Эта статья — о катастрофе. О человеке см. …»)", "text":"сухое научное описание абсурда сцены", "lines":[{"who":"поле карточки","text":"значение"}] 2–4 строки' },
    notes: { name: 'заметки в 4 утра', spec: 'приложение «Заметки» в телефоне глубокой ночью: "top":"время («Сегодня, 04:12»)", "title":"заголовок полусонной заметки или черновика извинений", "text":"текст заметки", "lines":[{"text":"пункт списка"}] 0–4 пункта' },
    rx: { name: 'врачебный рецепт', draw: true, spec: 'медицинский бланк со штампом врача (или лекаря по сеттингу): "who":"пациент (имя героя)", "title":"Диагноз (смешной, по сцене)", "lines":[{"text":"назначение / рецепт («трогать траву 3 раза в день», «не лезть в склеп натощак»)"}] 2–4 пункта, "source":"врач / лекарь для печати"' },
    bestiary: { name: 'бестиарий', draw: true, spec: 'страница бестиария про героя как про редкое опасное существо: "title":"название «чудовища» (подвид героя в нынешнем состоянии)", "top":"класс опасности или среда обитания", "emoji":"значок существа", "lines":[{"who":"Слабости / Приманка / Атака","text":"смешная деталь"}] 2–4 строки, "text":"тактика выживания рядом с ним"' },
    bank: { name: 'списание из банка', spec: 'пуш-уведомление банка (или казны по сеттингу) о списании: "source":"банк", "title":"что списано («−100% достоинства», «−50 нервных клеток»)", "top":"категория («Сомнительные решения»)", "bottom":"остаток («Остаток терпения: 0,42 шт.»)"' },
    polygraph: { name: 'детектор лжи', draw: true, spec: 'лента детектора лжи: "who":"кого проверяют", "lines":[{"text":"спокойная правда"},{"text":"ещё правда"},{"text":"явное враньё героя — на нём игла срывается в ЛОЖЬ"}] 2–3 реплики (последняя — ложь)' },
    taxi: { name: 'заказ такси', spec: 'карточка поездки в такси (или повозке/лошади по сеттингу): "who":"водитель и транспорт («Плотва · гнедая»)", "score":1..5, "title":"статус или маршрут («Повышенный спрос: идёт драма»)", "top":"подача («через 3 мин» или «когда-нибудь»)", "bottom":"пожелание («ехать молча»)"' },
    wasted: { name: 'потрачено', draw: true, spec: 'экран провала как в GTA или Dark Souls: "top":"что произошло за секунду до", "title":"крупная красная надпись капсом («ПОТРАЧЕНО», «ПЛАН ПРОВАЛЕН»)", "bottom":"причина фиаско мелко"' },
    simsqueue: { name: 'очередь действий Sims', draw: true, spec: 'очередь действий героя как в The Sims: "who":"герой", "lines":[{"text":"разумное действие (перечёркнуто как отменённое)"},{"text":"что герой творит сейчас"},{"text":"следующая дичь в очереди"}] 2–4 пункта, "bottom":"эффект над головой («− − отношения», «+ конфуз»)"' },
    blackbox: { name: 'чёрный ящик', spec: 'расшифровка бортового самописца за секунды до катастрофы: "title":"заголовок записи", "lines":[{"who":"таймкод (21:04:01)","text":"фраза или звук (*звук выбитой двери*)"}] 3–4 строки, "bottom":"конец записи («[СИГНАЛ ПОТЕРЯН]»)"' },
    owl: { name: 'напоминание-угроза', spec: 'пуш-уведомление с пассивно-агрессивным маскотом (как сова Duolingo): "who":"курс или маскот («Уроки здравого смысла»)", "top":"серия («Пропущено 5 дней подряд»)", "text":"вежливо-угрожающее напоминание («Мы уже под дверью»)", "emoji":"маскот"' },
    haggle: { name: 'торг на барахолке', spec: 'переписка с наглым покупателем на барахолке: "title":"лот («Остатки гордости героя»)", "top":"цена («500 ₽» или «3 золотых»)", "lines":[{"who":"Покупатель / Продавец","text":"реплика («За шоколадку отдадите? Я уже выехал»)"}] 2–4 сообщения' },
    fine: { name: 'штраф / постановление', spec: 'квитанция о штрафе: "who":"нарушитель (имя героя)", "title":"нарушение («Превышение допустимого уровня пафоса на 64 км/ч»)", "top":"статья или номер", "bottom":"к оплате («извинения и чай»)"' },
    credits: { name: 'финальные титры', draw: true, spec: 'внезапные финальные титры Directed by… после самоуверенной фразы: "top":"фраза героя перед провалом («Что вообще может пойти не так?»)", "who":"режиссёр в титрах («Карма», «Судьба»)", "bottom":"в ролях"' },
    tarot: { name: 'расклад Таро', draw: true, spec: 'расклад из 3 карт Таро на сцену: "title":"вопрос к картам", "lines":[{"who":"аркан («Туз Грабель», «Перевёрнутый План»)","text":"толкование (Прошлое / Настоящее / Чем кончится)"}] 3 карты' },
    complaint: { name: 'книга жалоб', spec: 'запись в Книге жалоб и предложений: "who":"кто жалуется", "text":"возмущённая жалоба на героя или место", "bottom":"казённый или ехидный ответ", "source":"кто ответил («Администрация»)"' },
    delivery: { name: 'трекер доставки', spec: 'отслеживание посылки («Здравый смысл героя», «Терпение»): "title":"что доставляется", "top":"статус («Задерживается»)", "lines":[{"who":"этап («В пути», «Уехал не туда»)","text":"подробность"}] 3–4 шага' },
    rating: { name: 'возрастной рейтинг серии', spec: 'чёрная плашка предупреждения стриминга в начале серии: "top":"рейтинг («18+», «16+»)", "title":"название эпизода", "lines":[{"text":"предупреждение («неловкое молчание», «сомнительный флирт», «плохие решения»)"}] 2–4 пункта' },
    gmaps: { name: 'отметка на картах', draw: true, spec: 'карточка места на карте с красной булавкой: "title":"название точки («Место, где всё пошло не по плану»)", "score":1..5, "top":"статус («Закрыто навсегда»)", "text":"отзыв очевидца", "bottom":"кнопка («Проложить маршрут отсюда подальше»)"' },
    queue: { name: 'талон электронной очереди', spec: 'талон терминала очереди: "top":"номер талона («Д-404»)", "title":"вопрос («Поговорить без драмы»)", "who":"перед вами («87 человек»)", "bottom":"ожидание («вечность»)"' },
    screentime: { name: 'экранное время', spec: 'еженедельный отчёт «Экранное время» про поведение героя: "title":"среднее в день («9 ч 48 мин»)", "top":"динамика («+340% за неделю»)", "lines":[{"who":"категория («Накручивание себя», «Отрицание»)","text":"время («6 ч»)","val":0..100}] 2–4 строки' },
    wizard: { name: 'мастер установки', spec: 'ретро-окно мастера установки Windows 98: "title":"заголовок окна", "text":"ошибка или сообщение («В терпении героя недостаточно свободного места»)", "bottom":"требуется / доступно («Требуется: 2 МБ здравого смысла · Доступно: 0 КБ»)", "lines":[{"text":"кнопка"}] 2–3 кнопки' },
    ingredients: { name: 'состав продукта', spec: 'этикетка «Состав и пищевая ценность на 100 г» про героя: "title":"название («Герой обыкновенный, 100 г»)", "lines":[{"who":"компонент («Сарказм», «Скрытая нежность», «Сон»)","text":"доля («78%», «0 г»)"}] 3–5 строк, "bottom":"предупреждение («Может содержать следы старых травм»)"' },
    departures: { name: 'табло вылетов', spec: 'табло рейсов аэропорта или вокзала: "title":"заголовок табло", "lines":[{"who":"рейс («Кукуха героя», «План А»)","text":"статус капсом («УЛЕТЕЛА», «ОТМЕНЁН», «ПОСАДКА»)"}] 3–4 строки' },
    subtitles: { name: 'субтитры [звуки…]', draw: true, spec: 'тёмный кинокадр с закрытыми субтитрами для глухих в квадратных скобках: "top":"кто в кадре", "text":"описание звука или действия («[тяжёлый вздох]», «[интенсивно делает вид, что ему всё равно]»)", "pose":"поза человечка"' },
    unlock: { name: 'выпал персонаж (гача)', draw: true, spec: 'экран гача-игры «Вы выбили персонажа»: "title":"имя и версия («Герой (невыспавшаяся версия)»)", "score":1..5, "top":"редкость («ОБЫЧНЫЙ ДРОП», «ЛЕГЕНДАРНАЯ ДРАМА»)", "emoji":"значок", "text":"пассивка («ворчать на всё живое»)"' },
    shazam: { name: 'Shazam не распознал', spec: 'экран распознавания звука Shazam для сцены: "top":"статус («Совпадений не найдено · Похоже на:»)", "title":"что услышал («Тяжёлое молчание и хруст чужих надежд»)", "who":"исполнитель («Хор тараканов в голове»)"' },
    dsmsg: { name: 'надпись на земле (Dark Souls)', spec: 'оранжевая руническая подсказка на камне как в Dark Souls: "text":"фраза («Впереди неловкость, поэтому попробуй бегство»)", "score":число оценок' },
    bunnydream: { name: 'обложка ранобэ («Этот глупый…»)', draw: true, spec: 'обложка аниме-ранобэ по мему «Этот глупый свин не понимает мечту девочки-зайки»: "top":"первая строка («Этот глупый [кто: свин / скуф / ведьмак / босс / имя героя]»)", "title":"вторая строка («не понимает мечту [кого или о чём: девочки-зайки / выспаться / уйти без драмы]»)", "text":"короткая невозмутимая аннотация тома по сцене", "source":"номер тома («ТОМ 1 · РАНОБЭ»)"' },
    sledstvie: { name: '«Следствие вели…»', draw: true, spec: 'ретро-кадр телепередачи «Следствие вели…»: "top":"год и место («1996 год. Обычная кухня…»)", "text":"закадровый голос ведущего в плаще («Никто ещё не догадывался, какая драма разыграется здесь через пять минут…»)", "title":"жёлтый титр-вердикт внизу («Впрочем, это уже совсем другая история»)"' },
    mchs: { name: 'оповещение МЧС', spec: 'экстренное СМС-оповещение об эмоциональной стихии: "top":"уровень угрозы («ЭКСТРЕННОЕ ПРЕДУПРЕЖДЕНИЕ»)", "title":"что надвигается («Ожидается шквалистый пафос и осадки из обид до 25 м/с»)", "text":"рекомендация («Воздержитесь от споров и укройтесь под пледом»)", "source":"отправитель («RSCHS · Служба спасения нервов»)"' },
    gosuslugi: { name: 'Госуслуги: отказ в услуге', spec: 'уведомление портала госуслуг (или канцелярии по сеттингу): "title":"название услуги («Выдача адекватного решения», «Запись на спокойную жизнь»)", "top":"статус («Отказ в предоставлении услуги · № 404-ДР»)", "text":"официальная причина отказа («Отсутствует справка о наличии здравого смысла»)", "source":"ведомство («Ведомство душевного равновесия»)"' },
    pvz: { name: 'заказ в ПВЗ (готов к выдаче)', spec: 'карточка заказа маркетплейса в пункте выдачи: "title":"товар («Мешок терпения, 1 шт.», «Новые грабли премиум»)", "top":"статус («Готов к выдаче» или «Отменён продавцом»)", "who":"код получения («Код: 404-00»)", "bottom":"подпись («Пакет нужен? · Хранение до первой ссоры»)"' },
    feelslike: { name: 'погода: ощущается как…', spec: 'виджет погоды про атмосферу в сцене: "who":"место («На кухне», «В зале переговоров»)", "title":"температура («+21°» или «−15°»)", "top":"ощущается как («Ощущается как −45° и ледяное молчание»)", "text":"подробности («Вероятность неловкого взгляда 98%, без прояснений»)", "emoji":"значок погоды"' },
    loadtip: { name: 'совет на экране загрузки', spec: 'тёмный загрузочный экран игры с полоской и ехидным советом: "top":"глава или локация («Загрузка: Глава, где всё пошло не так…»)", "score":0..100, "text":"бесполезно-жизненный совет («Если персонаж говорит „делай как хочешь“ — не делайте как хотите»)"' },
    lyrics: { name: 'строчка из текста песни', spec: 'карточка шеринга строчки из Яндекс.Музыки или Spotify: "top":"предыдущая приглушённая строчка", "text":"главная выделенная строчка-панчлайн про сцену", "title":"название трека", "who":"исполнитель"' },
    dashboard: { name: 'приборная панель (Check Кукуха)', need: 2, draw: true, spec: 'приборная панель авто с горящими индикаторами состояния героя: "who":"чья панель", "lines":[{"who":"индикатор («CHECK КУКУХА», «ДАВЛЕНИЕ ПАФОСА», «ТОПЛИВО: ЧАЙ»)","text":"значение («МИГАЕТ», «КРИТИЧЕСКОЕ», «0%»)"}] 2–4 индикатора, "bottom":"бортовое сообщение («Дальнейшее движение на честном слове»)"' },
    notrobot: { name: 'проверка «Я не робот»', spec: 'плашка с галочкой верификации: "title":"условие («Подтвердите, что вы взрослый спокойный человек, а не комок тревоги»)", "top":"статус проверки («Проверка не пройдена: обнаружено додумывание»)", "bottom":"подпись («reDRAMA · Защита от импульсивных решений»)"' },
    match: { name: 'It\'s a Match! (совпадение)', need: 2, spec: 'экран дейтинга «It\'s a Match!»: "score":0..100, "lines":[{"who":"первая сторона (герой)","text":"короткая подпись"},{"who":"вторая сторона («Плохие решения», «Чужие проблемы», другой герой)","text":"подпись"}] ровно 2, "bottom":"кнопка действия («Написать первым и пожалеть»)"' },
    verdict: { name: 'судебный приговор', spec: 'официальный лист приговора именем Здравого Смысла: "who":"подсудимый (герой)", "top":"статья («ст. 404 УК Драмы — умышленное накручивание себя»)", "title":"вердикт («ПРИЗНАТЬ ВИНОВНЫМ»)", "text":"мера наказания («Приговорить к горячему ужину, восьми часам сна и разговору ртом»)", "source":"судья («Верховный суд Здравого Смысла»)"' },
    bsod: { name: 'синий экран смерти (BSOD)', spec: 'синий экран Windows при поломке мозга героя: "title":"что сломалось («На вашем герое возникла проблема, и его нужно перезагрузить»)", "top":"код остановки капсом («CRITICAL_DRAMA_OVERFLOW», «BRAIN_NOT_FOUND»)", "score":0..100, "text":"подробность («Мы лишь собираем оправдания, а затем сделаем вид, что так и надо»)"' },
    millionaire: { name: '«Кто хочет стать миллионером?»', need: 4, spec: 'телеигра с вопросом и 4 ответами: "title":"вопрос ведущего про поступок героя", "top":"подсказка («50:50 · Звонок здравому смыслу (не берёт трубку)»)", "lines":[{"text":"вариант A"},{"text":"вариант B"},{"text":"вариант C"},{"text":"вариант D","val":1}] ровно 4 варианта (val 1 — безумный вариант, который выбирает герой)' },
    polechudes: { name: '«Поле чудес» (табло с буквами)', spec: 'телеигра с синим табло букв и барабаном: "top":"вопрос задания («Что мешает герою просто лечь спать вовремя?»)", "title":"слово-ответ капсом (до 12 букв, например «ГОРДОСТЬ» или «ПАФОС»)", "who":"сектор на барабане («Сектор ДРАМА на барабане!»)", "text":"реплика ведущего с усами («И вы открываете шкатулку с новыми проблемами!»)"' },
    kinopoisk: { name: 'карточка фильма (Кинопоиск)', spec: 'страница сцены как фильма на Кинопоиске: "title":"название «фильма» про сцену", "top":"год, жанры и хронометраж («2026 · триллер, бытовая драма, кринж · 3 ч 40 мин»)", "who":"оценка («9.2» или «2.4»)", "bottom":"слоган («Основано на реальных додумываниях»)", "text":"короткая ехидная рецензия зрителя"' },
    antivirus: { name: 'антивирус: обнаружена угроза', spec: 'тревожное окно антивируса: "title":"обнаруженный файл-угроза («Троян: Чувства.exe», «Вирус: Ночное_додумывание.dll»)", "top":"уровень опасности («КРИТИЧЕСКАЯ УГРОЗА · Карантин пробит»)", "text":"описание («Пытается отключить гордость и написать сообщение в два ночи»)", "lines":[{"text":"кнопка 1 («В карантин»)"},{"text":"кнопка 2 («Игнорировать и страдать»)"}] 0–2 кнопки' },
    navigator: { name: 'навигатор: маршрут перестроен', spec: 'карточка навигатора про решения героя: "top":"манёвр и расстояние («Через 10 м резко поверните не туда»)", "title":"статус маршрута («Маршрут до спокойной жизни перестроен»)", "who":"прибавка времени («+4 ч 20 мин · впереди грабли»)", "text":"голос навигатора («Впереди камера контроля пафоса. Снизьте драму»)"' },
    checkin: { name: 'мэр места (чек-ин)', spec: 'карточка чек-ина в локации: "who":"кто зачекинился (герой)", "title":"название локации («Одни и те же грабли», «Угол тихого страдания»)", "top":"титул и счётчик («Стал Мэром этого места · 48-й визит за месяц»)", "text":"подпись к чек-ину («Зашёл буквально на пять минут, остался на три часа»)"' },
    thisisfine: { name: 'This is Fine (пёс в огне с чашкой)', tpl: true, spec: 'пёс пьёт кофе в горящей комнате: "top":"что горит вокруг (до 45 знаков)", "bottom":"невозмутимая фраза героя («Всё нормально»)"' },
    boyfriend: { name: 'парень оглядывается', tpl: true, need: 3, spec: 'подписи прямо НА троих людях на фото: "lines":[{"who":"если герой — имя","text":"новый соблазн слева, 1–4 слова до 24 знаков"},{"who":"если герой — имя","text":"сам герой в центре, 1–3 слова до 18 знаков"},{"who":"если герой — имя","text":"возмущённый здравый смысл / второй герой справа, 1–4 слова до 24 знаков"}] ровно 3' },
    womancat: { name: 'женщина кричит на кота', tpl: true, need: 2, spec: 'два кадра за столом: "lines":[{"who":"кто кричит (имя героя или пусто)","text":"претензия слева, 3–7 слов до 40 знаков"},{"who":"кто невозмутим (имя героя или пусто)","text":"спокойный ответ кота справа, 2–6 слов до 36 знаков"}] ровно 2' },
    clown: { name: 'клоун красится по шагам', tpl: true, need: 3, spec: '4 шага самообмана героя по нарастающей: "lines":[{"text":"шаг 1"},{"text":"шаг 2"},{"text":"шаг 3"},{"text":"финальный самообман"}] 3–4 шага' },
    anakin: { name: 'Энакин и Падме: к лучшему, да?..', tpl: true, spec: '4 кадра комикса, субтитры прямо внутри кадров: "top":"сомнительная фраза первого (до 38 знаков)", "text":"надежда второго («Ведь так, да?..», до 34 знаков)", "bottom":"тревожный повтор («Ведь так?..», до 28 знаков)"' },
    gru: { name: 'план Грю в 4 кадра', tpl: true, need: 3, spec: '4 УЗКИХ вертикальных листа доски справа: "lines":[{"text":"шаг 1, 2–5 слов до 28 знаков"},{"text":"шаг 2, 2–5 слов до 28 знаков"},{"text":"подвох, 2–5 слов до 28 знаков"}] ровно 3 (третий лист сам повторится в 4-м кадре)' },
    astronaut: { name: 'космонавты: так было всегда', tpl: true, spec: 'космонавты у Земли (если укажешь имена героев в lines.who или who, на шлемы подставятся аватарки): "top":"Подожди, это всё [осознание]? (до 38 знаков)", "bottom":"Всегда так было", "lines":[{"who":"левый герой"},{"who":"правый герой"}] (необязательно)' },
    changemymind: { name: 'докажи, что я не прав', tpl: true, spec: 'белый НАКЛОННЫЙ (−19°) плакат на столе над CHANGE MY MIND: "who":"кто сидит за столиком (имя героя)", "text":"его упрямый тезис прямо НА плакате — 4–9 слов, до 54 знаков, без фразы «докажи, что я не прав»"' },
    pooh: { name: 'Винни-Пух и Пух в смокинге', tpl: true, need: 2, spec: 'сравнение формулировок: "lines":[{"text":"обычная версия"},{"text":"аристократично-пафосная версия"}] ровно 2' },
    panik: { name: 'Паника — Спокойно — Паника', tpl: true, need: 3, spec: 'три кадра реакции: "lines":[{"text":"повод для паники"},{"text":"ложное успокоение"},{"text":"двойная паника"}] ровно 3' },
    bus: { name: 'два взгляда из автобуса', tpl: true, need: 2, spec: 'подписи прямо НА двух пассажирах: "lines":[{"who":"имя героя или пусто","text":"кто мрачно смотрит в скалу, 2–5 слов до 28 знаков"},{"who":"имя героя или пусто","text":"кто радуется на солнце, 2–5 слов до 28 знаков"}] ровно 2' },
    twopaths: { name: 'развилка: светлый и грозовой замок', tpl: true, need: 2, spec: 'две дороги на картинке: "who":"кто выбирает (имя героя → аватарка на затылке)", "lines":[{"text":"левый светлый замок, 2–4 слова до 24 знаков"},{"text":"правый грозовой замок, 2–4 слова до 24 знаков"}] ровно 2' },
    uno: { name: 'УНО: или возьми 25 карт', tpl: true, spec: 'белый НАКЛОННЫЙ (−18°) овал на карте УНО над «OR draw 25»: "who":"кто держит 25 карт (имя героя)", "text":"простое разумное действие — строго 2–5 слов до 28 знаков, НЕ пиши «или возьми 25 карт» (это уже на карте)"' },
    spiderman: { name: 'Человек-паук тычет в Человека-паука', tpl: true, need: 2, spec: 'два Паука (если указать имя героя в who, его круглая аватарка встанет прямо на маску!): "lines":[{"who":"имя героя или пусто","text":"кто/что слева, 1–4 слова до 22 знаков"},{"who":"имя героя или пусто","text":"кто/что справа, 1–4 слова до 22 знаков"}] ровно 2' },
    handshake: { name: 'эпичное рукопожатие', tpl: true, need: 2, spec: 'подписи прямо НА двух руках и в центре: "lines":[{"who":"имя героя или пусто","text":"левая рука, 1–3 слова до 20 знаков"},{"who":"имя героя или пусто","text":"правая рука, 1–3 слова до 20 знаков"}], "text":"в чём сошлись (по центру кулаков, до 28 знаков)"' },
    samepic: { name: 'это одна и та же картинка', tpl: true, need: 2, spec: 'два НАКЛОННЫХ (+10°) белых листа в руках Пэм: "who":"кто не видит разницы (имя героя)", "lines":[{"text":"левый лист, 2–5 слов до 28 знаков"},{"text":"правый лист, 2–5 слов до 28 знаков"}] ровно 2' },
    gus: { name: 'мы на разных уровнях', tpl: true, spec: 'We Are Not the Same: "top":"Ты делаешь X, потому что… (до 42 знаков)", "text":"Я делаю X, потому что… (до 42 знаков)", "bottom":"Мы на разных уровнях"' },
    boardroom: { name: 'совещание и вылет в окно', tpl: true, need: 3, spec: '4 РЕЧЕВЫХ ОБЛАЧКА прямо в комиксе — СТРОГО КОРОТКО: "title":"облачко босса (широкое, 4–8 слов до 44 знаков)", "lines":[{"text":"маленькое облачко 1 — подхалимный ответ, 1–3 слова до 18 знаков"},{"text":"маленькое облачко 2 — безумный ответ, 1–3 слова до 18 знаков"},{"text":"облачко 3 у окна — адекватный ответ, 2–4 слова до 26 знаков"}] ровно 3' },
    batman: { name: 'пощёчина Бэтмена', tpl: true, need: 2, spec: 'два речевых облачка комикса: "lines":[{"text":"облачко Робина слева — наивная фраза, 2–6 слов до 34 знаков"},{"text":"облачко Бэтмена справа — резкий обрыв, 2–5 слов до 28 знаков"}] ровно 2' },
    dragon3: { name: 'трёхголовый дракон', tpl: true, need: 3, spec: 'подписи прямо НА трёх головах дракона: "lines":[{"text":"серьёзный 1, 1–3 слова до 18 знаков"},{"text":"серьёзный 2, 1–3 слова до 18 знаков"},{"text":"нелепый справа, 1–3 слова до 18 знаков"}] ровно 3' },
    pool: { name: 'бассейн: любимчик, тонущий и скелет', tpl: true, need: 3, spec: 'двухкадровый бассейн (сверху любимчик и тонущий, снизу скелет на стуле): "lines":[{"text":"с кем носятся, 1–4 слова до 22 знаков"},{"text":"кто еле держится, 1–4 слова до 22 знаков"},{"text":"забыто на дне, 1–4 слова до 24 знаков"}] ровно 3' },
    tapsign: { name: 'не заставляйте стучать по табличке', tpl: true, spec: 'белая табличка под пальцем: "who":"кто стучит (имя героя)", "text":"короткое напоминание прямо НА табличке — 3–7 слов до 44 знаков"' },
    theydontknow: { name: 'они даже не знают, что…', tpl: true, spec: 'белый угол справа над танцующими (если указать героя в who, его аватарка встанет под колпак!): "who":"кто стоит в углу (имя героя)", "text":"Они даже не знают, что… (4–8 слов до 46 знаков)"' },
    cinema: { name: 'Absolute Cinema', tpl: true, spec: 'Скорсезе с поднятыми руками: "top":"что происходит в сцене (до 42 знаков)", "bottom":"АБСОЛЮТНОЕ КИНО"' },
    bike: { name: 'палка в колесо своего велосипеда', tpl: true, need: 3, spec: '3 кадра вертикального комикса (подписи прямо в кадрах): "lines":[{"text":"кадр 1 — еду спокойно, 2–5 слов до 30 знаков"},{"text":"кадр 2 — сам сую палку, 2–5 слов до 30 знаков"},{"text":"кадр 3 — лежу и виню другого, 2–6 слов до 34 знаков"}] ровно 3' },
    trophy: { name: 'вот сюда бы я поставил кубок…', tpl: true, spec: 'два кадра Тимми у пустого пьедестала: "who":"имя героя, у которого нет этого кубка (встанет аватарка с подписью)", "top":"за что был бы кубок (до 36 знаков)", "bottom":"ЕСЛИ БЫ ОН У МЕНЯ БЫЛ!"' },
    reaper: { name: 'смерть стучится в двери', tpl: true, need: 3, spec: '3 двери слева направо: "lines":[{"text":"дверь 1, 1–2 слова до 14 знаков"},{"text":"дверь 2, 1–2 слова до 14 знаков"},{"text":"дверь 3 — стучится сюда, 1–3 слова до 18 знаков"}] ровно 3' },
    disaster: { name: 'девочка-катастрофа у пожара', tpl: true, spec: 'довольная улыбка на фоне полыхающего дома: "top":"что полыхает позади (до 40 знаков)", "bottom":"невозмутимая реплика виновника (до 36 знаков)"' },
    pablo: { name: 'грустный Пабло Эскобар ждёт', tpl: true, spec: 'тоскливое ожидание в пустых комнатах: "top":"кого или чего ждёт герой (до 40 знаков)", "bottom":"сколько уже прошло (до 34 знаков)"' },
    sobachka: { name: 'вот такая вот хуйня, собачка', tpl: true, spec: 'актуальный мем: тигр в детском бассейне жалуется овчарке: "top":"абсурдная или тяжёлая история сцены одной живой фразой (до 64 знаков)", "bottom":"Вот такая вот хуйня, собачка"' },
    okak: { name: 'ОКАК (чёрный кот в капюшоне)', tpl: true, spec: 'актуальный мем-реакция: чёрный кот в худи в ступоре: "top":"неожиданный или странный поворот сцены (до 56 знаков)", "bottom":"ОКАК"' },
    chillguy: { name: 'просто чилловый парень', tpl: true, spec: 'актуальный мем Chill Guy: пёс в свитере с руками в карманах: "who":"имя героя, который стоит на чилле (его круглая аватарка встанет прямо на голову!)", "top":"какой кипиш, интриги или драма вокруг, например «Все вокруг строят интриги» (до 52 знаков)", "bottom":"обязательно с противопоставлением «а я / а он / а она»: «А я просто чилловый парень» или «А я просто чилловый парень, который…» (до 52 знаков)"' },
    sadlion: { name: 'лев без удовольствия', tpl: true, spec: 'ч/б постирония про уставшего льва: "top":"что герой делает на автомате (до 54 знаков)", "bottom":"…но без суеты и без удовольствия (до 46 знаков)"' },
    sadhamster: { name: 'грустный хомяк с огромными глазами', tpl: true, spec: 'микро-трагедия крупным планом: "top":"какую мелочь сказали или попросили героя (до 56 знаков)", "bottom":"короткая беспомощная реакция (до 38 знаков)"' },
    otkrytka: { name: 'блестящая открытка из WhatsApp', spec: 'пересланная блестящая открытка с розами, золотом и блёстками: "top":"праздничная шапка («С Добрым Утром!», «Счастливого Дня!», «Храни Вас Господь!»)", "title":"пышный золотой заголовок с иронией по сцене", "text":"приторно-душевное пожелание в 2–4 строчки (в рифму или бабушкиным слогом) прямо про безумие текущей сцены", "bottom":"подпись на ленточке («От всей души! Мира, добра и крепких нервов!»)", "emoji":"цветок, чашка или голубка (🌹, ☕, 🕊️, 🌷)"' },
    trade: { name: 'трейд-оффер (предложение сделки)', tpl: true, need: 2, spec: 'две колонки прямо под «i receive:» и «you receive:»: "who":"кто предлагает (имя героя → чип с аватаркой)", "lines":[{"text":"что получаю я, 2–5 слов до 28 знаков"},{"text":"что получаешь ты, 2–5 слов до 28 знаков"}] ровно 2' },
    burnpaper: { name: 'Губка Боб сжигает лист', tpl: true, spec: 'белый лист в 1-м кадре перед огнём: "who":"кто сжигает (имя героя)", "text":"что написано на листе — 2–6 слов до 34 знаков"' },
    dayswithout: { name: 'дней без происшествий', tpl: true, spec: 'табло «DAYS WITHOUT» и листок с цифрой в руке: "score":0, "text":"чего именно (например «нового скандала», 2–5 слов до 28 знаков)"' },
    peacegrave: { name: 'веселое фото у надгробия', tpl: true, spec: 'текст прямо НА серой могильной плите: "who":"кто радостно позирует с знаком V (имя героя)", "text":"что похоронено на плите (1–4 слова до 26 знаков)"' },
    headaches: { name: 'виды головной боли', tpl: true, spec: 'подпись над 4-й сплошь красной головой (первые 3 уже подписаны): "text":"главная причина боли из сцены — 1–4 слова до 26 знаков"' },
    maskreveal: { name: 'Скуби-Ду: снятие маски', tpl: true, need: 2, spec: 'разоблачение злодея под маской: "who":"кто срывает маску (имя героя)", "lines":[{"text":"кем казалось (верхняя маска), 1–4 слова до 22 знаков"},{"text":"кто оказался на самом деле (внизу), 1–4 слова до 24 знаков"}] ровно 2' },
    gosrasstrel: { name: 'уведомление на 1 января (бюрократия)', spec: 'сатирический рунет-мем про «1 января» в стиле абсурдной госканцелярии (БЕЗ жести и насилия — чистый юмор про талончики, СНИЛС и ипотеку!): "title":"процедура/повод расплаты за решения года («Обязательный разбор драмы с 1 января»)", "top":"талон и очередь («Талон № 001 · окно 4 · без льгот»)", "text":"что при себе иметь (СНИЛС, сменку, свои оправдания, справку от здравого смысла)", "source":"ведомство («Госканцелярия последствий»)"' },
    sixseven: { name: '6 — 7 (Six Seven эдит)', spec: 'вирусный абсурдный зумерский брейнрот-эдит 2026: "top":"предельно серьёзный драматичный момент сцены (до 56 знаков)", "title":"6 — 7!", "text":"ироничный комментарий о том, как мозг в самый нелепый момент замечает цифры 6 и 7 (до 64 знаков)"' },
    aura: { name: '±10 000 ауры', need: 2, spec: 'счётчик ауры из тиктока: "who":"имя героя (подставится его круглая аватарка!)", "title":"+10 000 АУРЫ" или "−10 000 АУРЫ", "text":"за какой главный поступок в сцене (до 56 знаков)", "lines":[{"who":"+500","text":"деталь 1"},{"who":"−15 000","text":"деталь 2"}] 2 пункта' },
    free: { name: 'свой лаконичный формат', draw: true, spec: 'ТОЛЬКО для минималистичной шутки из 2–4 коротких блоков и МАКСИМУМ ОДНОЙ картинки (никаких сборных солянок!): "name":"название", "style":{"bg":"white|black|paper|pink|blue|yellow|green|purple|dark","font":"impact|comic|serif|hand|pixel|mono|lobster|round|bold"}, "blocks":[...] 2–4 блока: {"t":"text","text":"","size":"s|m|l|xl","align":"left|center"}, {"t":"draw","img":"шаблон из списка img","pose":"или поза","label":"короткая подпись"} (НЕ БОЛЬШЕ ОДНОГО блока draw!), {"t":"bubble","who":"","text":""}, {"t":"list","items":["",""]}, {"t":"bar","label":"","val":0–100}, {"t":"stamp","text":"ПЕЧАТЬ"}' },
};
export const MEME_FORMATS = Object.keys(MEME_DEFS);
export const MEME_FORMAT_NAMES = Object.fromEntries(MEME_FORMATS.map(k => [k, MEME_DEFS[k].name]));
export const MEME_PIC = MEME_FORMATS.filter(k => MEME_DEFS[k].pic);
// Горсть форматов для одного запроса: без недавних, вперемешку, с честным балансом UI/текстовых и шаблонных мемов
export function pickMemeFormats(recent = [], n = 10, rnd = Math.random) {
    const shuffle = arr => {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
    };
    const pool = shuffle(MEME_FORMATS.filter(f => !recent.includes(f)));
    if (n >= 12) {
        const out = pool.slice(0, n).filter(f => f !== 'free');
        for (const f of pool.slice(n)) {
            if (out.filter(x => MEME_DEFS[x].pic || MEME_DEFS[x].tpl).length >= 4) break;
            if ((MEME_DEFS[f].pic || MEME_DEFS[f].tpl) && !out.includes(f)) out.push(f);
        }
        for (const f of pool.slice(n)) {
            if (out.filter(x => MEME_DEFS[x].pic).length >= 4) break;
            if (MEME_DEFS[f].pic && !out.includes(f)) out.push(f);
        }
        for (const f of pool.slice(n)) {
            if (out.filter(x => MEME_DEFS[x].draw).length >= 4) break;
            if (MEME_DEFS[f].draw && f !== 'free' && !out.includes(f)) out.push(f);
        }
        if (!recent.slice(-4).includes('free')) out.push('free');
        return out;
    }
    const richUi = pool.filter(f => !MEME_DEFS[f].pic && !MEME_DEFS[f].tpl && !MEME_DEFS[f].draw);
    const tplPool = pool.filter(f => MEME_DEFS[f].tpl);
    const picPool = pool.filter(f => MEME_DEFS[f].pic);
    const drawPool = pool.filter(f => MEME_DEFS[f].draw && f !== 'free');
    const out = [];
    const push = f => { if (f && !out.includes(f)) out.push(f); };
    // 2 шаблона/картинки (не больше, чтобы UI-мемы не голодали и шутки не сжимались в 2 слова)
    push(tplPool[0]);
    push(picPool[0] || tplPool[1]);
    // 2 рисованных/схемы
    for (const f of drawPool) {
        if (out.filter(x => MEME_DEFS[x].draw).length >= 2) break;
        push(f);
    }
    // остальные n - 4 слота (обычно 6 из 10) — богатые русские UI/текстовые форматы
    for (const f of richUi) {
        if (out.length >= n) break;
        push(f);
    }
    for (const f of pool) {
        if (out.length >= n) break;
        if (f !== 'free') push(f);
    }
    if (!recent.slice(-8).includes('otkrytka') && !out.includes('otkrytka') && MEME_DEFS.otkrytka && rnd() < 0.2) {
        const repIdx = out.findLastIndex(f => !MEME_DEFS[f].pic && !MEME_DEFS[f].tpl && !MEME_DEFS[f].draw && f !== 'free');
        if (repIdx >= 0) out[repIdx] = 'otkrytka';
        else if (out.length < n) out.push('otkrytka');
    }
    if (!recent.slice(-6).includes('free') && rnd() < 0.15) out.push('free');
    return out;
}
export const MEME_ALIAS = { 'custom': 'free', 'own': 'free', 'iq': 'bellcurve', 'bell': 'bellcurve', 'trolleyproblem': 'trolley', 'highway': 'exit', 'chart': 'graph', 'piechart': 'pie', 'tinder': 'dating', 'product': 'sale', 'avito': 'sale', 'tombstone': 'tombstone', 'grave': 'tombstone', 'pikabu': 'story', 'loveisnt': 'loveis', 'bebill': 'bebill', 'belike': 'bebill', 'comics': 'comic', 'meme': 'macro', 'image': 'macro', 'picture': 'macro', 'face': 'reaction', 'myface': 'reaction', 'beforeafter': 'before', 'howitstarted': 'started', 'starterpack': 'starter', 'tierlist': 'tier', 'alignment': 'align', 'redflag': 'redflags', 'greenflag': 'greenflags', 'todo': 'checklist', 'patchnotes': 'patch', 'mastercard': 'priceless', 'progress': 'loading', 'story': 'poll', 'post': 'tweet', 'dialog': 'chat', 'group': 'groupchat', 'google': 'autocomplete', 'voicemsg': 'voice', 'voicemessage': 'voice', 'audiomsg': 'voice', 'incoming': 'call', 'phonecall': 'call', 'incomingcall': 'call', 'otvety': 'mailru', 'answers': 'mailru', 'wikipedia': 'wiki', 'applenotes': 'notes', 'phonenotes': 'notes', 'prescription': 'rx', 'diagnosis': 'rx', 'monster': 'bestiary', 'codex': 'bestiary', 'bankpush': 'bank', 'liedetector': 'polygraph', 'uber': 'taxi', 'yandexgo': 'taxi', 'youdied': 'wasted', 'gta': 'wasted', 'sims': 'simsqueue', 'flightrecorder': 'blackbox', 'duolingo': 'owl', 'avitochat': 'haggle', 'penalty': 'fine', 'ticketfine': 'fine', 'directedby': 'credits', 'weide': 'credits', 'tarotcards': 'tarot', 'complaintbook': 'complaint', 'tracking': 'delivery', 'parcel': 'delivery', 'netflix': 'rating', 'agewarning': 'rating', 'googlemaps': 'gmaps', 'maps': 'gmaps', 'ticketqueue': 'queue', 'win98': 'wizard', 'installer': 'wizard', 'nutrition': 'ingredients', 'composition': 'ingredients', 'airport': 'departures', 'board': 'departures', 'cc': 'subtitles', 'closedcaptions': 'subtitles', 'gacha': 'unlock', 'summon': 'unlock', 'darksouls': 'dsmsg', 'eldenring': 'dsmsg', 'aobuta': 'bunnydream', 'ranobe': 'bunnydream', 'lightnovel': 'bunnydream', 'bunnygirl': 'bunnydream', 'kanevsky': 'sledstvie', 'sledstvievele': 'sledstvie', 'rschs': 'mchs', 'emergencyalert': 'mchs', 'mfc': 'gosuslugi', 'wildberries': 'pvz', 'ozon': 'pvz', 'pickup': 'pvz', 'weather': 'feelslike', 'loadingscreen': 'loadtip', 'gametip': 'loadtip', 'spotify': 'lyrics', 'yandexmusic': 'lyrics', 'checkengine': 'dashboard', 'carlights': 'dashboard', 'recaptcha': 'notrobot', 'iamnotarobot': 'notrobot', 'itsamatch': 'match', 'tindermatch': 'match', 'court': 'verdict', 'sentence': 'verdict', 'bluescreen': 'bsod', 'winbsod': 'bsod', 'wwtbam': 'millionaire', 'quizshow': 'millionaire', 'yakubovich': 'polechudes', 'wheeloffortune': 'polechudes', 'moviecard': 'kinopoisk', 'letterboxd': 'kinopoisk', 'imdb': 'kinopoisk', 'kaspersky': 'antivirus', 'virusalert': 'antivirus', 'trojan': 'antivirus', 'yandexnav': 'navigator', 'gps': 'navigator', 'reroute': 'navigator', 'foursquare': 'checkin', 'swarm': 'checkin', 'mayor': 'checkin', 'dogfire': 'thisisfine', 'thisisfine': 'thisisfine', 'distractedboyfriend': 'boyfriend', 'db': 'boyfriend', 'womanyelling': 'womancat', 'woman_cat': 'womancat', 'clownmakeup': 'clown', 'anakinpadme': 'anakin', 'right': 'anakin', 'gruplan': 'gru', 'alwayshasbeen': 'astronaut', 'cmm': 'changemymind', 'winnie': 'pooh', 'panikkalm': 'panik', 'twoguys': 'bus', 'paths': 'twopaths', 'draw25': 'uno', 'spidey': 'spiderman', 'epichandshake': 'handshake', 'theyrethesame': 'samepic', 'same': 'samepic', 'wearenotthesame': 'gus', 'window': 'boardroom', 'slap': 'batman', 'threeheaded': 'dragon3', '3hd': 'dragon3', 'skeleton': 'pool', 'tap': 'tapsign', 'tdk': 'theydontknow', 'absolutecinema': 'cinema', 'bikefall': 'bike', 'timmy': 'trophy', 'grimreaper': 'reaper', 'disastergirl': 'disaster', 'escobar': 'pablo', 'tigerpool': 'sobachka', 'dogtiger': 'sobachka', 'okakcat': 'okak', 'chill': 'chillguy', 'lion': 'sadlion', 'hamster': 'sadhamster', 'boo': 'okak', 'boofriend': 'okak', 'whatsapp': 'otkrytka', 'whatsappcard': 'otkrytka', 'postcard': 'otkrytka', 'greeting': 'otkrytka', 'viber': 'otkrytka', 'vibercard': 'otkrytka', 'grandmacard': 'otkrytka', 'tradeoffer': 'trade', 'spongebobfire': 'burnpaper', 'burningpaper': 'burnpaper', 'days': 'dayswithout', 'grantgustin': 'peacegrave', 'headache': 'headaches', 'scooby': 'maskreveal', 'reveal': 'maskreveal', 'jan1': 'gosrasstrel', '1jan': 'gosrasstrel', '67': 'sixseven', 'six_seven': 'sixseven', 'aurapoints': 'aura' };
// Позы нарисованных человечков в мемах
export const MEME_POSES = ['stand', 'point', 'facepalm', 'shrug', 'cry', 'rage', 'happy', 'think', 'run', 'sit', 'read', 'buff', 'weak', 'smug', 'wave', 'dance', 'sleep', 'scared', 'love', 'cool'];
const POSE_ALIAS = { idle: 'stand', standing: 'stand', pointing: 'point', crying: 'cry', sad: 'cry', angry: 'rage', mad: 'rage', joy: 'happy', thinking: 'think', running: 'run', sitting: 'sit', reading: 'read', strong: 'buff', muscle: 'buff', tired: 'weak', proud: 'smug', hello: 'wave', sleeping: 'sleep', fear: 'scared', shocked: 'scared', heart: 'love' };
export function memePose(v) {
    const k = String(v || '').toLowerCase().trim();
    return MEME_POSES.includes(k) ? k : (POSE_ALIAS[k] || '');
}
const FREE_BG = ['white', 'black', 'paper', 'pink', 'blue', 'yellow', 'green', 'purple', 'dark'];
const FREE_FONT = ['impact', 'comic', 'serif', 'hand', 'pixel', 'mono', 'lobster', 'round', 'bold'];
// Аккуратная обрезка по границе слова (не режет слово пополам)
function cutWord(v, max) {
    const s = String(v ?? '').replace(/\s+/g, ' ').trim();
    if (!s || s.length <= max) return s;
    const part = s.slice(0, max - 1);
    const sp = part.lastIndexOf(' ');
    return (sp > max * 0.6 ? part.slice(0, sp) : part).replace(/[,:;\-–—]+$/, '').trim() + '…';
}

// «Свой формат»: минималистичная шутка (не больше 4 блоков и 1 картинки — без сборных солянок)
function cleanFreeMeme(raw) {
    const st = raw.style && typeof raw.style === 'object' ? raw.style : {};
    const bg = String(st.bg || raw.bg || '').toLowerCase(), font = String(st.font || raw.font || '').toLowerCase();
    const blocks = [];
    let hasDraw = false;
    let contentCount = 0;
    for (const b of (Array.isArray(raw.blocks) ? raw.blocks : []).slice(0, 10)) {
        if (!b || typeof b !== 'object') continue;
        const t = String(b.t || b.type || '').toLowerCase();
        if (t === 'divider') {
            if (blocks.length && blocks[blocks.length - 1].t !== 'divider') blocks.push({ t });
            continue;
        }
        if (contentCount >= 4) break;
        if (t === 'text' && cutWord(b.text, 220)) {
            blocks.push({ t, text: cutWord(b.text, 220), size: ['s', 'm', 'l', 'xl'].includes(b.size) ? b.size : 'm', align: b.align === 'left' ? 'left' : 'center' });
            contentCount++;
        } else if (t === 'draw') {
            const label = cutWord(b.label || b.text, 120);
            if (!hasDraw) {
                const di = String(b.img || b.tpl || '').toLowerCase().trim();
                const img = di && Object.hasOwn(MEME_TPL_SIZE, di) ? di : '';
                blocks.push({ t, pose: memePose(b.pose) || 'stand', ...(img ? { img } : {}), label });
                hasDraw = true;
                contentCount++;
            } else if (label) {
                blocks.push({ t: 'text', text: label, size: 'm', align: 'center' });
                contentCount++;
            }
        } else if (t === 'emoji' && cut(b.emoji, 12)) {
            blocks.push({ t, emoji: cut(b.emoji, 12) });
            contentCount++;
        } else if (t === 'row') {
            const items = (Array.isArray(b.items) ? b.items : []).slice(0, 3)
                .map(x => (x && typeof x === 'object' ? { emoji: cut(x.emoji, 8), label: cutWord(x.label || x.text, 100) } : { label: cutWord(x, 100) }))
                .filter(x => x.emoji || x.label);
            if (items.length) {
                blocks.push({ t, items });
                contentCount++;
            }
        } else if (t === 'bubble' && cutWord(b.text, 220)) {
            blocks.push({ t, who: capFirst(cutWord(b.who, 60)), text: cutWord(b.text, 220) });
            contentCount++;
        } else if (t === 'list') {
            const items = (Array.isArray(b.items) ? b.items : []).map(x => cutWord(typeof x === 'object' && x ? x.text : x, 180)).filter(Boolean).slice(0, 4);
            if (items.length) {
                blocks.push({ t, items });
                contentCount++;
            }
        } else if (t === 'bar') {
            const v = Math.round(Number(b.val ?? b.value));
            blocks.push({ t, label: cutWord(b.label || b.text, 120), val: Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 50 });
            contentCount++;
        } else if (t === 'stamp' && cutWord(b.text, 60)) {
            blocks.push({ t, text: cutWord(b.text, 60) });
            contentCount++;
        }
    }
    while (blocks.length && blocks[blocks.length - 1].t === 'divider') blocks.pop();
    if (contentCount < 2) return null;
    return { name: cutWord(raw.name || raw.title, 80), bg: FREE_BG.includes(bg) ? bg : 'white', font: FREE_FONT.includes(font) ? font : 'bold', blocks };
}
// Подпись паблика — только у части мемов: если у одного из двух последних уже была, у нового убираем
export function memePublicGate(mm, list) {
    if (mm && mm.public && (list || []).slice(-2).some(x => x && x.public)) mm.public = '';
    return mm;
}
export function cleanMeme(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const f0 = String(raw.format || raw.form || '').toLowerCase().replace(/[\s_\-]+/g, '').trim();
    let format = MEME_FORMATS.includes(f0) ? f0 : (MEME_ALIAS[f0] || 'macro');
    const num = v => { const x = Math.round(Number(v)); return Number.isFinite(x) ? x : null; };
    const lines = (Array.isArray(raw.lines) ? raw.lines : [])
        .map(l => {
            if (!l || typeof l !== 'object') return { who: '', text: cutWord(l, 320) };
            const o = { who: capFirst(cutWord(l.who || l.name || l.label, 60)), text: cutWord(l.text || l.say, 320) };
            const ps = memePose(l.pose);
            if (ps) o.pose = ps;
            const li = String(l.img || l.tpl || '').toLowerCase().trim();
            if (li && Object.hasOwn(MEME_TPL_SIZE, li)) o.img = li;
            const v = num(l.val ?? l.value ?? l.pct);
            if (v !== null) o.val = Math.max(0, Math.min(100, v));
            return o;
        })
        .filter((l, idx) => l.text || ((format === 'nobody' || format === 'stats') && l.who) || (format === 'bingo' && idx === 4)).slice(0, ['bingo', 'align', 'captcha'].includes(format) ? 9 : (format === 'week' ? 7 : (format === 'stick' ? 2 : 6)));
    const need = (MEME_DEFS[format] || {}).need || 0;
    if (need && lines.length < need) format = format === 'align' && lines.length >= 3 ? 'top' : 'macro';
    const top = cutWord(raw.top, 320), bottom = cutWord(raw.bottom, 320), title = cutWord(raw.title, 200), text = cutWord(raw.text, 500);
    const out = { format, top, bottom, title, text, lines, emoji: cut(raw.emoji, 12), public: capFirst(cutWord(raw.public || raw.channel, 60)), who: cutWord(raw.who || raw.author, 80), source: cutWord(raw.source || raw.handle, 80) };
    if (format === 'free') {
        const fr = cleanFreeMeme(raw);
        if (fr) Object.assign(out, fr);
        else if (!top && !bottom && !title && !text && !lines.length) return null;
        else out.format = format = 'macro';
    }
    const pose = memePose(raw.pose);
    if (pose) out.pose = pose;
    const imgKey = String(raw.img || raw.tpl || raw.template || '').toLowerCase().trim();
    if (imgKey && Object.hasOwn(MEME_TPL_SIZE, imgKey)) out.img = imgKey;
    // в меме должна быть хоть одна подпись
    if (!top && !bottom && !title && !text && !lines.length && !out.blocks) return null;
    for (const k of Object.keys(out)) if (out[k] === '' || (Array.isArray(out[k]) && !out[k].length)) delete out[k];
    out.format = format;
    const sc = num(raw.score ?? raw.level ?? raw.percent ?? raw.stars);
    if (sc !== null && ['sale', 'taxi', 'gmaps', 'unlock'].includes(format)) out.score = Math.max(1, Math.min(5, sc));
    else if (sc !== null && (format === 'story' || format === 'dsmsg' || format === 'dayswithout')) out.score = Math.max(format === 'dsmsg' || format === 'dayswithout' ? 0 : -999, Math.min(99999, sc));
    else if (sc !== null && ['meter', 'loading', 'review', 'battery', 'loadtip', 'match', 'bsod'].includes(format)) out.score = format === 'review' ? Math.max(1, Math.min(5, sc)) : Math.max(0, Math.min(100, sc));
    const n = v => { const x = Math.round(Number(v)); return Number.isFinite(x) && x > 0 ? Math.min(x, 9999999) : 0; };
    if (format === 'tweet' || format === 'tiktok') { if (n(raw.likes)) out.likes = n(raw.likes); if (n(raw.reposts)) out.reposts = n(raw.reposts); }
    return out;
}
// Мем одной строкой (для уведомления и «уже были»)
export function memePlain(m) {
    if (!m) return '';
    const parts = [m.title, m.top, m.text, ...(m.lines || []).map(l => (l.who ? `${l.who}: ` : '') + l.text), m.bottom].filter(Boolean);
    if (m.format === 'free' || Array.isArray(m.blocks)) {
        if (m.name) parts.push(m.name);
        for (const b of (Array.isArray(m.blocks) ? m.blocks : [])) {
            if (!b || typeof b !== 'object') continue;
            if (b.who && b.text) parts.push(`${b.who}: ${b.text}`);
            else if (b.text) parts.push(b.text);
            if (b.label) parts.push(b.label);
            if (Array.isArray(b.items)) {
                for (const it of b.items) {
                    if (typeof it === 'string') parts.push(it);
                    else if (it && typeof it === 'object') {
                        const s = [it.who, it.label, it.text].filter(Boolean).join(': ');
                        if (s) parts.push(s);
                    }
                }
            }
        }
    }
    return parts.filter(Boolean).join(' / ').slice(0, 200);
}
// С большой буквы — подписи, имена, кто болтает: «кухонный служка» → «Кухонный служка»
export function capFirst(t) {
    const x = String(t ?? '').trim();
    return x ? x[0].toLocaleUpperCase('ru') + x.slice(1) : x;
}
// Формы слуха: болтовня, подслушанный разговор, газета, глашатай, пост в сети, записка/листовка.
export const RUMOR_FORMS = ['talk', 'whisper', 'dialog', 'report', 'news', 'herald', 'post', 'note'];
export const RUMOR_FORM_NAMES = { talk: 'сплетня', whisper: 'шепчутся', dialog: 'подслушано', report: 'донесение', news: 'газета', herald: 'глашатай', post: 'пост', note: 'записка' };
// Эпоха мира — от неё зависит, как слух выглядит: шёпот на балу, газета, пост или перехват в сети
export const RUMOR_ERAS = ['medieval', 'retro', 'steam', 'modern', 'cyber'];
const RUMOR_ERA_RU = { 'средневековье': 'medieval', 'фэнтези': 'medieval', 'fantasy': 'medieval', 'ancient': 'medieval', 'древность': 'medieval', 'восток': 'medieval', 'eastern': 'medieval', 'xix': 'retro', 'victorian': 'retro', 'викторианская': 'retro', 'нуар': 'retro', 'noir': 'retro', 'стимпанк': 'steam', 'steampunk': 'steam', 'современность': 'modern', 'present': 'modern', 'киберпанк': 'cyber', 'cyberpunk': 'cyber', 'будущее': 'cyber', 'future': 'cyber', 'scifi': 'cyber', 'космос': 'cyber', 'space': 'cyber', 'постапокалипсис': 'medieval', 'postapoc': 'medieval' };
export function rumorEra(v) { const k = String(v || '').toLowerCase().trim(); return RUMOR_ERAS.includes(k) ? k : (RUMOR_ERA_RU[k] || ''); }
const RUMOR_FORM_RU = { 'сплетня': 'talk', 'болтовня': 'talk', 'разговор': 'dialog', 'диалог': 'dialog', 'шепот': 'dialog', 'шёпот': 'dialog', 'доклад': 'report', 'донесение': 'report', 'донос': 'report', 'отчёт': 'report', 'отчет': 'report', 'докладывает': 'report', 'report': 'report', 'газета': 'news', 'новость': 'news', 'статья': 'news', 'news': 'news', 'article': 'news', 'глашатай': 'herald', 'указ': 'herald', 'объявление': 'herald', 'пост': 'post', 'твит': 'post', 'tweet': 'post', 'репост': 'post', 'ретвит': 'post', 'инстаграм': 'post', 'instagram': 'post', 'сторис': 'post', 'чат': 'post', 'форум': 'post', 'записка': 'note', 'листовка': 'note', 'письмо': 'note', 'надпись': 'note', 'граффити': 'note', 'letter': 'note' };

export function cleanRumor(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const f0 = String(raw.form || '').toLowerCase().trim();
    let form = RUMOR_FORMS.includes(f0) ? f0 : (RUMOR_FORM_RU[f0] || '');
    const lines = (Array.isArray(raw.lines) ? raw.lines : [])
        .map(l => (l && typeof l === 'object') ? { who: capFirst(cut(l.who || l.name, 40)), text: capFirst(cut(l.text || l.say, 200)) } : { who: '', text: capFirst(cut(l, 200)) })
        .filter(l => l.text).slice(0, 5);
    const era = rumorEra(raw.era);
    if (!form) form = lines.length >= 2 ? (era === 'modern' || era === 'cyber' ? 'dialog' : 'whisper') : 'talk';
    // в мире без сетей и мессенджеров: переписка становится шёпотом, пост — запиской
    if (['medieval', 'retro', 'steam'].includes(era)) { if (form === 'dialog') form = 'whisper'; if (form === 'post') form = 'note'; }
    if ((form === 'dialog' || form === 'whisper') && lines.length < 2) form = 'talk';
    let text = cut(raw.text, 240);
    if (!text && (form === 'dialog' || form === 'whisper')) text = cut(lines.map(l => `${l.who ? l.who + ': ' : ''}${l.text}`).join(' — '), 240);
    if (!text) return null;
    const tr = String(raw.truth ?? '').toLowerCase();
    const about = cut(raw.about, 60);
    const town = /^(town|city|город|весь город)$/i.test(String(raw.scope || '').trim()) || /^(город|город[ае]?|все|всех|двор|столиц|деревн|округ|town|city|everyone)/i.test(about || '');
    const out = { who: capFirst(cut(raw.who, 60)), about: town ? '' : about, text: capFirst(text), truth: tr === 'true' || tr === 'правда' ? 'true' : (tr === 'false' || tr === 'ложь' ? 'false' : 'half') };
    if (town) out.town = true;
    if (form !== 'talk') out.form = form;
    if (form === 'dialog' || form === 'whisper') out.lines = lines;
    if (era) out.era = era;
    const place = cut(raw.place || raw.where, 60);
    if (place && form !== 'news' && form !== 'post') out.place = capFirst(place);
    if (form === 'report') { const to = cut(raw.to || raw.whom || raw.addressee, 60); if (to) out.to = capFirst(to); }
    const title = cut(raw.title || raw.headline, 120);
    if (title && (form === 'news' || form === 'post' || form === 'herald' || form === 'note')) out.title = title;
    const source = cut(raw.source || raw.handle || raw.paper, 60);
    if (source && !['talk', 'dialog', 'whisper'].includes(form)) out.source = /^@/.test(source) ? source : capFirst(source);
    if (form === 'post') {
        const via = cut(raw.via || raw.platform, 30);
        if (via) out.via = via;
        const n = v => { const x = Math.round(Number(v)); return Number.isFinite(x) && x > 0 ? Math.min(x, 9999999) : 0; };
        if (n(raw.likes)) out.likes = n(raw.likes);
        if (n(raw.reposts)) out.reposts = n(raw.reposts);
    }
    return out;
}

// Слух одной строкой (для подсказки модели и для уведомления)
export function rumorPlain(r) {
    if (!r) return '';
    if (r.form === 'dialog' && Array.isArray(r.lines) && r.lines.length) return r.lines.map(l => `${l.who ? l.who + ': ' : ''}«${l.text}»`).join(' ');
    if (r.form === 'news' && r.title) return `${r.source ? r.source + ': ' : ''}«${r.title}» — ${r.text}`;
    return r.text;
}

export function eventText(ev) {
    switch (ev.type) {
        case 'night': return ev.text;
        case 'rumor': return ev.plain || `«${ev.text}»`;
        case 'meme': return ev.text || '';
        case 'achievement': return `«${ev.text}»${ev.desc ? ` — ${ev.desc}` : ''}`;
        case 'want_done': return `«${ev.text}» — сбылось!`;
        case 'fear_real': return `«${ev.text}»`;
        case 'fear_gone': return `Больше не боится: «${ev.text}»`;
        case 'trait_new':
        case 'trait_up':
        case 'trait_down':
        case 'trait_gone': return `${ev.text}${ev.why ? ` — ${ev.why}` : ''}`;
        case 'dream_step': return `${ev.text} — выполнено`;
        case 'dream_done': return `«${ev.text}»`;
        case 'dream_change':
        case 'dream_grow': return `«${ev.text}»${ev.why ? ` — ${ev.why}` : ''}`;
        case 'reward': return ev.text || '';
        case 'impression': return `${ev.text} (${signed(ev.score)})${ev.why ? ` — ${ev.why}` : ''}`;
        case 'attitude': return ev.rel ? `${ev.text}${ev.why ? ` — ${ev.why}` : ''}` : `${signed(ev.from)} → ${signed(ev.to)}${ev.text ? `: ${ev.text}` : ''}`;
        default: return ev.text || '';
    }
}

// Шаблон ответа для модели: только включённые блоки, чтобы не тратить токены.
export function responseTemplate(modules, manualTurns) {
    const c = { name: 'Имя', g: 'm|f', who: 'кто это (только для нового персонажа)', met: 'true|false (только для НПС: новых и с no_met или met:false)', dead: 'true — только если персонажа нет в живых', role: 'key|major|minor (только для НПС: новых и с no_role)', heard: [{ fact: 'что игрок о нём знает (только при met:false)', from: 'откуда: кто рассказал, газета, слухи' }] };
    if (modules.mood) {
        c.mood = 'встревожен';
        c.mood_why = 'почему он сейчас такой — одной фразой';
        c.face = FACES.join('|');
        const ml = { emotion: 'облегчение', feel: 'как это ощущается внутри', why: 'что именно это вызвало', weight: 'light|medium|deep', tone: 'good|bad|mid', face: FACES.join('|') };
        if (!manualTurns) ml.turns = 2;
        c.moodlets = [ml];
        c.ended = ['эмоция, которую события сняли'];
    }
    if (modules.wants) c.wants = [{ text: 'долгосрочная цель из карточки или мечты', status: 'active' }, { text: 'живое желание по текущей сцене', status: 'active' }];
    if (modules.fears) c.fears = [{ text: 'глубокий страх из характера', level: 'пугает', strength: 2, status: 'active' }, { text: 'тревога по текущей ситуации', level: 'тревожит', strength: 1, status: 'active' }];
    if (modules.dream) c.dream = { title: 'мечта жизни', plus: '', steps: [{ text: 'этап', done: false }], change: 'same|change|add', why: '' };
    if (modules.traits) {
        c.traits = [{ name: 'черта характера', why: 'событие, после которого изменилась', kind: 'base|up|new|down|gone', about: 'почему эта черта у него (только если no_about)' }];
    }
    if (modules.ptype !== false) {
        c.ptype = 'INFP-T';
        c.ptype_note = 'как этот тип проявляется именно в нём (только при no_ptype)';
        c.temper = 'choleric|sanguine|phlegmatic|melancholic';
        c.temper_note = 'как темперамент виден в его поведении';
        c.born = 'ДД.ММ.ГГГГ, ДД.ММ или только ГГГГ (только при no_born)';
        c.age = 'настоящий возраст, не «выглядит на» (только при no_born)';
        c.orient = 'hetero|homo|bi|pan|poly|omni|ace|demi|gray|aro|andro|gyne|queer|fluid|questioning|нет (только при no_orient)';
    }
    if (modules.impression) {
        c.impression = { label: 'каким показался игрок, 1–3 слова', score: 0, why: 'что подумал при встрече', now: 'как лично относится к игроку сейчас — 1 короткая фраза (6–14 слов, до 115 знаков) про чувство и отношение, без пересказа действий сцены', now_score: 0, known: 'если давно знакомы: кто они друг другу', via: 'если связаны через третьего: кто этот персонаж тому, кого знает игрок' };
        c.chem = { level: CHEM_LEVELS.join('|'), why: 'какие черты сходятся или сталкиваются' };
        c.chem_now = { score: 0, changed: false, why: 'что сейчас тянет друг к другу или отталкивает' };
        c.rel = { friend: 0, romance: 0, formal: 'none|dating|engaged|married|ex|exspouse|kin|rivals', changed: false, why: '' };
    }
    if (modules.attraction) {
        c.turn_ons = ['что привлекает в других'];
        c.turn_offs = ['что отталкивает'];
    }
    if (modules.life !== false) {
        c.want_marry = 'yes|maybe|no|unknown';
        c.kids_attitude = 'love|neutral|dislike|unknown';
        c.can_kids = 'yes|no|unknown';
        c.want_kids = 'want|maybe|no|unknown';
        c.kids_when = 'now|later|never|unknown';
        c.kids_count = 0;
        c.family_why = 'откуда такие взгляды, коротко (только при no_family или по событию)';
    }
    return JSON.stringify({ characters: [c] });
}

export function buildSystemPrompt(settings, ctx) {
    // «что привлекает» берётся из карточки и лорбуков, а не из чата: просим только при «Лорбук» и «Всё сразу»
    const m = Object.assign({}, settings.modules, { attraction: !!settings.modules.attraction && !!(ctx.fromLore || ctx.kind === 'all' || ctx.kind === 'lore') });
    const lang = settings.language || 'русском';
    const user = ctx.userName || 'игрок';
    let who;
    const distinctMains = [];
    for (const mn of (ctx.mainNames || [])) {
        if (mn && !distinctMains.some(x => isMain(x, [mn]) || isMain(mn, [x]))) distinctMains.push(mn);
    }
    if (settings.showNpc === false) who = `только главный персонаж: ${(distinctMains.length ? distinctMains : [ctx.botName]).join(', ')}`;
    else if (settings.track === 'bot') who = `только ${ctx.botName}`;
    else if (settings.track === 'list') who = `только эти персонажи, если они есть в сцене: ${ctx.trackNames.join(', ')}`;
    else if (distinctMains.length > 1) who = `главные персонажи (${distinctMains.join(', ')} — обязательно верни КАЖДОГО из них) и значимые НПС из сцены (не больше ${Math.max(settings.maxChars, distinctMains.length + 2)})`;
    else who = `все значимые персонажи, которые есть в последней сцене (не больше ${settings.maxChars})`;

    const rules = [
        'Ты ведёшь «внутренний мир» персонажей ролевой истории, как в симуляторе жизни. По последним сообщениям обнови их состояние.',
        `Отвечай ТОЛЬКО JSON, без пояснений и без markdown. Все тексты и имена персонажей — на ${lang} языке, коротко. Если имя персонажа написано на другом языке (например, латиницей в английском тексте), переведи/транслитерируй его на ${lang} язык и пиши всех персонажей в одном языке (не дублируй одного человека под русским и латинским именем, а уже записанных в [Текущем состоянии] или [Известные персонажи] возвращай ровно их именем).`,
        ctx.onlyPersona
            ? `Кого вести: СЕЙЧАС ВЫБОРОЧНЫЙ РАЗБОР ТОЛЬКО ПЕРСОНЫ ИГРОКА (${user})${ctx.onlyPersonaHasBooks && settings.showNpc !== false ? ' и персонажей из её лорбука' : ''}. Главного персонажа карточки (${ctx.botName}) и других героев НЕ разбирай и в ответ НЕ включай. Заведи/обнови запись ${user} с name "${user}" (НЕ переводи и НЕ транслитерируй имя "${user}" — даже если оно латиницей, а всё остальное по-русски! Никогда не создавай дубль "${user}" под русским именем!) строго по её описанию${ctx.onlyPersonaHasBooks ? ' и лорбуку' : ''} и заполни ВСЕ блоки (ptype, temper, ptype_note, temper_note, born/age, orient, traits 4–6, wants 2–3, fears 2–3, dream 3–5 этапов, want_marry/kids_attitude/can_kids/want_kids/kids_when/kids_count/family_why, turn_ons/turn_offs). У ${user} impression — её отношение к ${ctx.botName} (если оно упоминается).`
            : (ctx.trackPersona
                ? `Кого вести: ${who}. Кроме них ВСЕГДА веди и ${user} — это персона игрока: отдельный персонаж с name "${user}" (НЕ переводи и НЕ транслитерируй имя "${user}" — даже если оно латиницей, а другие имена на ${lang} языке! Никогда не создавай отдельного НПС с русским переводом имени "${user}". Запись игрока нужна в КАЖДОМ ответе, даже в самом первом разборе). Обязательно заполни у ${user} всю основу из [Игрок: ${user}], лорбука персоны и её сообщений: ptype, temper, ptype_note, temper_note, born/age, orient, traits (4–6 черт), wants (2–3), fears (2–3), dream (3–5 этапов), want_marry/kids_attitude/can_kids/want_kids/kids_when/kids_count/family_why, turn_ons/turn_offs — не ограничивайся одним настроением! Не придумывай ей чужих поступков и мыслей. У ${user} impression — её отношение к ${ctx.botName} (а не к игроку).`
                : `Кого вести: ${who}. ${user} — это игрок: его внутренний мир не веди и в список не включай.`),
        ...(ctx.prevPersonas && ctx.prevPersonas.length ? [`Игрок сменил персону. Раньше он играл за ${ctx.prevPersonas.join(', ')} — теперь это обычные персонажи истории (их сообщения в чате — от них). Сейчас персона игрока — ${user}: впечатление (impression), отношения (rel), совместимость и всё «к игроку» пиши про ${user}, с чистого листа, если с ${user} ещё не знакомы; события и заслуги прежней персоны ${user} не приписывай.`] : []),
        'Если у персонажа уже есть пункты, повторяй их текст дословно, пока они не изменились. Ничего не выдумывай сверх того, что следует из текста и карточки.',
        'who — только для персонажа, которого ещё нет в текущем состоянии: кто это одной строкой. Начинай с короткого статуса — кем он приходится героям, с именем в родительном падеже («мама Вити», «друг Евы», «начальник Громова»), потом через запятую роль. У известных персонажей who не пиши.',
        'g — пол персонажа: m или f. Бери его из карточки, лорбука или текста (она сказала, он ушёл, окончания глаголов, имя). Все слова о персонаже (mood, feel, why, ended, who, traits, about, ptype_note, temper_note, желания и страхи) пиши в его роде: «встревожена», «успела», «сама», «недоверчивая», «ранима». Это касается и персоны игрока.',
        (() => {
            const pUser = proseName(user);
            const hasCyr = /[а-яё]/i.test(pUser);
            const uGen = hasCyr ? declineName(pUser, 'gen') : '';
            const uDat = hasCyr ? declineName(pUser, 'dat') : '';
            const uIns = hasCyr ? declineName(pUser, 'ins') : '';
            const ex = hasCyr ? ` (например: «для ${uGen}», «к ${uDat}», «${prepS(uIns)} ${uIns}»)` : '';
            return `Склонение имён: во всех связных русских текстах (mood_why, feel, why, wants, fears, dream, traits, ptype_note, temper_note, impression, chem, chem_now, family_why, night_dream, rumor, keepsakes.origin/desc, gift_given.how/meaning, achievement.desc) всегда правильно склоняй имена персонажей, НПС и персоны игрока по русским падежам${ex} и опускай технические приписки вроде «90е» внутри фраз. В самих JSON-полях-ключах (name, who, owner, from) оставляй точные исходные имена в именительном падеже.`;
        })(),
    ];
    if (ctx.fillGaps) {
        rules.push('Сейчас дозаполнение дневника после смены режима карточки (обычная ↔ мультибот). Уже записанные данные персонажей НЕ меняй и НЕ переписывай — заполни ТОЛЬКО недостающие блоки (указанные в [Нужно дописать в этом ответе] или для новых главных героев из [Новые главные герои]) на основе карточки, лорбуков и уже прошедшего чата. Если персонаж уже есть в состоянии — его текущее настроение, эмоции, желания, страхи, мечту, черты и отношения оставь прежними, дописывай только пустые поля. Если новый главный герой ещё не встречался с игроком лично — impression и rel не выдумывай, поставь unmet: true.');
    } else if (ctx.kind === 'all') {
        rules.push('Сейчас общий разбор «всё сразу». Сначала основа из карточки и лорбуков: врождённый характер, мечта, глубинные желания и страхи. Затем поверх неё — всё, что случилось в чате: события меняют основу только там, где они по-настоящему сильнее её. Сведи всё в одну согласованную картину на текущий момент.');
    } else if (ctx.fromLore) {
        rules.push('Сейчас разбор карточки и лорбуков. Это ОСНОВА персонажа: врождённые черты, мечта, глубинные желания и страхи должны опираться на карточку и лорбук. То, что уже есть в текущем состоянии, не стирай: если это сложилось по событиям чата — оставь и согласуй с основой (дополни, уточни формулировку), а пустые места заполни из лорбука. Сообщений чата в этом разборе нет: сцену не разбирай, текущее настроение и эмоции не меняй и новых не добавляй.');
    } else if (!(ctx.catchUp && ctx.catchUp.length)) {
        rules.push('Сейчас разбор новых сообщений чата. Текущее состояние — основа персонажа (из карточки, лорбука и прошлых событий), она остаётся. Меняй её только соразмерно событию: обычная сцена — эмоции, отметки «сбылось» и обновление ситуативных желаний по ходу сцены; заметное событие — также глубинные цели или страх; настоящее потрясение — мечту или черту характера. Если ничего важного не случилось — лишь дополняй, а не переписывай. Но если это первый разбор сцены или персонаж только заводится (или у него ещё не заполнены базовые черты, желания, страхи и мечта) — заполни всю основу личности целиком по карточке, лорбуку и первым сообщениям, не ограничивайся одним-двумя штрихами.');
    }
    if (settings.showNpc !== false && ctx.trackPersona !== false) {
        rules.push(`met — только для НПС (не для главного персонажа и не для ${user}): знаком ли этот персонаж с ${user} ЛИЧНО — они встречались, говорили, были в одной сцене или знакомы ещё до истории. Если ${user} знает о нём только понаслышке — ему рассказали (главный персонаж, другие), прочла в газете, письме, слышала слухи, или он вообще живёт только в чужой истории (умершие родные ГЛАВНОГО ПЕРСОНАЖА, его бывшие, люди из его прошлого, которых ${user} никогда не видела), — верни met: false. Но если ${user} САМА знала человека ещё до истории — это met: true, даже если в сцене его нет и никогда не будет: её бывший жених или бывший парень, её родные (и умершие тоже — дедушка, мать, брат), её друзья, коллеги, соседи. Умерших, которых ${user} знала лично, обязательно заводи с met: true и dead: true — они не появятся в сцене живыми, но знакомы ей. Для met: false пиши ТОЛЬКО name, g, met, who и heard — и всё это глазами ${user}: только то, что ${user} действительно узнала В СООБЩЕНИЯХ ЧАТА — ей прямо рассказал главный персонаж или другой НПС, она сама прочла (газета, письмо, документ), нашла улику или услышала слух. who — кем этот человек приходится, как это знает ${user} («дочь Роберта»), без подробностей сверх сказанного. heard — до 4 коротких новых фактов, каждый — с from: кто или что в чате это раскрыло («рассказал Роберт», «из газеты», «Марта проговорилась»). Карточка, лорбук и [Знакомые по предыстории] — это знание автора, а не ${user}: оттуда в who и heard НЕ бери ничего, даже если это правда, — например, как человек умер, чем увлекался, какие у него тайны, пока об этом не сказали в сообщениях. Если в сообщениях о нём ничего нового — heard не пиши; уже записанное не повторяй. Настроение, эмоции, желания, страхи, мечту, черты, impression, chem и всё остальное для met: false НЕ пиши: ${user} не видела этого человека и не может этого знать. Пиши met для новых НПС и для тех, у кого no_met: true или met: false; если персонаж с met: false лично встретился с ${user} в последних сообщениях — верни met: true и заполни всё как обычно.`);
    }
    if (settings.showNpc !== false) rules.push('role — только для НПС: насколько он важен для сюжета. key — ключевой (без него история не идёт: союзник, противник, любовь, близкая семья), major — заметный (часто рядом, влияет на события), minor — эпизодический (появился разок, фон, упомянут вскользь). Пиши role для новых НПС и для тех, у кого no_role: true. Меняй, только если роль в сюжете по-настоящему выросла или упала.');
    rules.push(`dead — true, если персонажа нет в живых: умер до начала истории или погиб в сцене. Для тех, с кем ${user} лично знакома (met: true), можно опираться на карточку, лорбук и сообщения; для знакомых понаслышке (met: false) — только если о смерти сказали в сообщениях чата (умершие родные, погибшие друзья, убитые). Это не про обморок, сон или ранение — только настоящая смерть. Призрак, дух или нежить, которые сами действуют и говорят в сцене, — не dead, их ведут как живых. Для умерших пиши только name, g, who, dead: true, met и heard (что о нём известно ${user}); настроение, эмоции, желания и всё остальное не пиши. Если у персонажа уже стоит dead: true — повтори это и больше ничего, кроме новых фактов в heard. Персона ${user} не может быть dead.`);
    if (settings.showNpc !== false && !ctx.fromLore) rules.push(`Новые НПС: заведи каждого, кто назван по имени и сам действует или говорит в последней сцене, обращаясь к ${ctx.botName} или к ${user} (подошёл, заговорил, угрожал, помог, задел), — даже если он появился впервые и пока эпизодический (role: minor). Не заводи безымянную толпу («придворные», «стражник») и тех, кого только упомянули вскользь.`);
    if (ctx.npcRoom !== undefined && settings.showNpc !== false) rules.push(ctx.npcRoom > 0 ? `Лимит НПС: новых НПС в этом ответе — не больше ${ctx.npcRoom}. Если подходящих больше — сначала те, кто взаимодействовал с ${user}, потом самые важные для сюжета.` : `Лимит НПС исчерпан: новых НПС не заводи, пиши только тех, кто уже есть в состоянии.`);
    if (ctx.acquainted && ctx.acquainted.length) {
        rules.push(`Персонажи из [Знакомые по предыстории] знакомы главному персонажу или ${user} ещё до начала истории. Заведи запись и для каждого из них, даже если в сцене их нет. Если они знакомы с ${user} лично (по карточке, лорбуку или чату они сами встречались и общались ещё до начала истории; знать одних и тех же людей — например, он друг её жениха — ещё не значит быть знакомыми) — met: true, who, характер (traits), желания, страхи и мечта — по лорбуку; настроение и эмоции не придумывай (moodlets пустые, mood — по характеру, спокойное); impression.known (кто они друг другу) и label/why/score по их общей истории. Если с ${user} лично не знакомы (знает их только главный персонаж) — met: false и только то, что ${user} узнала о них в сообщениях чата (who, heard); если в чате о них ещё не говорили — who пустой, heard не пиши.`);
    }
    if (ctx.fillNpc && ctx.fillNpc.length) {
        rules.push(`У этих НПС профиль пока пустой: ${ctx.fillNpc.join(', ')}. Верни запись для каждого из них, даже если сейчас их нет в сцене, и заполни основу личности: traits (3–5 черт), wants (2–3 желания), fears (2 страха) и dream — из карточки, лорбука, их описания и всего, что о них известно из чата; если прямо не сказано — выведи правдоподобно из их роли, положения и характера, без выдумок о событиях. Это персонажи со своей жизнью: желания и страхи — про их собственные цели, а не только про героев. Тем, кого нет в сцене, настроение и эмоции не придумывай (moodlets пустые, mood — по характеру, спокойное), impression и отношения не меняй.`);
    }
    if (ctx.catchUp && ctx.catchUp.length) {
        rules.push(`Это первое заполнение дневника для уже идущей истории. Восстанови состояние по всему, что видно в сообщениях и эпизодах из прошлого. Обязательно верни этих персонажей, если они лично появлялись в истории — даже мельком и молча, просто были в одной сцене, — или если ${ctx.userName || 'игрок'} знакома с ними ещё до истории (её бывшие, родня, друзья — по описанию персоны, карточке или лорбуку); не возвращай только тех, о ком лишь говорили и кого ${ctx.userName || 'игрок'} не знает: ${ctx.catchUp.join(', ')}. impression — каким было первое впечатление об игроке при знакомстве, now — нынешнее личное отношение к игроку одной короткой фразой (до 115 знаков, без пересказа сцен), now_score — оценка отношения к последней сцене. Желания и страхи — актуальные на конец. moodlets — только эмоции, которые ещё должны действовать сейчас.`);
    }
    if (ctx.knownNames && ctx.knownNames.length) {
        rules.push(`Известные персонажи этого мира: ${ctx.knownNames.join(', ')}. Если кто-то из них есть в сцене — называй его ровно так (на ${lang} языке, не переименовывай в латиницу или в уменьшительную форму вроде «Серёжа» вместо «Сергей»). Добавляй персонажа, только если он действительно присутствует или действует в последних сообщениях, а не просто упомянут.`);
    }
    if (m.mood) {
        rules.push('mood — общее состояние одним-двумя словами так, чтобы оно продолжало фразу «Сейчас он…» / «Сейчас она…»: краткое прилагательное или причастие в роде персонажа, со строчной буквы («встревожен», «весела», «не в духе», «сосредоточена»). Не существительное и не полная форма («замотанный» — нельзя, «вымотан» — можно). Главное состояние дневник считает сам, как в «Симс»: складывает силу всех эмоций (старых, что ещё не прошли, и новых) по похожим чувствам, и побеждает то, у которого сила больше. Поэтому mood называй по самому сильному чувству из всех эмоций, а не по последнему событию и не смесью — слово про другое чувство дневник не возьмёт. face — лицо этого самого сильного чувства. Общее состояние всегда опирается на эмоции из moodlets: если состояние называет чувство, которого среди эмоций нет (например, «сосредоточен», а сосредоточенности в списке нет), добавь эту эмоцию в moodlets с причиной. mood_why — одной короткой фразой, почему он сейчас такой (что к этому привело).');
        const manual = settings.moodMode === 'manual';
        rules.push('face — какое лицо сейчас у персонажа, выбирай самое точное: joy (радость, веселье), excited (азарт, восторг, воодушевление, предвкушение), playful (озорство, игривость, дурачится), energized (бодрость, прилив сил), inspired (вдохновение, озарение), pride (гордость, торжество), confident (уверенность, смелость, хладнокровие), hope (надежда), grateful (благодарность, тронут), calm (спокоен, облегчение), love (нежность, влюблённость, забота), flirty (кокетство, флирт), desire (страсть, влечение), shy (смущён), sad (грусть, горе, отчаяние), melancholy (тоска, одиночество, ностальгия), hurt (обида, разочарование), guilt (вина, стыд, раскаяние), angry (злость, гнев), irritated (раздражение, досада), envy (зависть, ревность), disgust (отвращение, брезгливость), contempt (презрение, высокомерие), fear (страх, испуг, ужас), anxious (тревога, беспокойство, напряжение), suspicious (подозрение, недоверие, настороженность), uncomfortable (телесный дискомфорт: голод, холод, жара, неудобство), tired (усталость), bored (скука, апатия, опустошённость), focus (сосредоточен, решителен), surprise (удивлён), dazed (оглушён, в ступоре, в тумане, пьян), confused (растерян, озадачен), curious (любопытство, интерес), neutral. У каждой эмоции в moodlets тоже свой face из этого же списка — по самому чувству.');
        rules.push('moodlets — новые эмоции, которые родились от событий в последних сообщениях (обычно 1–3 свежие эмоции за разбор для главных героев в сцене и персоны игрока). Старые эмоции из текущего состояния (moodlets_now) НЕ повторяй, не продлевай и не переименовывай синонимами: они живут свой срок (left), ослабевают к концу и угасают сами, а более сильные новые чувства перекрывают слабые — ровно как мудлеты в «Симс». Вместо повтора старых на каждый новый поворот, реплику, жест, деталь или смену атмосферы добавляй СВЕЖИЕ эмоции текущей сцены. emotion — ЧУВСТВО одним-двумя словами, существительное со строчной буквы («облегчение», «нежность», «ревность», «стыд»), никогда не поступок и не описание сцены; без уточнений «за кого / к кому / из-за чего» — не «тревога за неё», а «тревога» (за кого — пиши в why). feel — как это чувство ощущается внутри у самого персонажа, коротко и по-человечески («внутри теплеет, дыхание выравнивается», «сжимается в груди»). why — что его вызвало: конкретное событие с точки зрения персонажа, коротко («заметил старое письмо на столе»). feel и why ОБЯЗАТЕЛЬНЫ у каждой эмоции: эмоция без причины не нужна — если не можешь назвать, откуда она, не пиши её. Не путай: поступок персонажа — это причина (why), а не эмоция. weight — сила: light — только мимолётная бытовая мелочь на один миг (лёгкая усмешка, секундное замешательство), medium — любое заметное переживание сцены (тревога, нежность, смущение, обида, досада, интерес, настороженность, сосредоточенность, облегчение, радость от события), deep — сильная и долгая (горе, потрясение, влюблённость, страх после угрозы жизни).'
            + (manual ? '' : ' turns — сколько ответов продержится, по силе и по контексту: light 1–2, medium 3–6, deep 6–25.')
            + ' Если исполнилось желание — добавь приятную эмоцию, если сбылся страх — сильную неприятную. ended — только те эмоции из moodlets_now, которые событие в последних сообщениях ПРЯМО сняло (обида прошла после извинений, страх ушёл, когда опасность миновала). Если сцена просто сменилась — эмоцию не снимай: она догорит сама.');
    }
    rules.push('Желания, страхи и мечта должны быть правдой о ЭТОМ персонаже по его карточке и событиям, а не шаблонно-светлыми. Если персонаж мрачный, сломленный, жестокий или депрессивный — его желания и мечта тоже могут быть тёмными (исчезнуть, отомстить, чтобы всё закончилось, власть любой ценой). Не делай их позитивными и не смягчай, если этого нет в персонаже. Не включай режим «помогатора» и не смягчай характер: персонажи не обязаны угождать, защищать, спасать, успокаивать или сразу доверять игроку, если этого нет в карточке и событиях. Холодный, резкий, эгоистичный, занятый собой или подозрительный герой остаётся таким, а его желания и эмоции идут из его собственных целей.');
    rules.push('У каждого героя мультибота и каждого НПС — СВОИ собственные желания, страхи, мечта и черты, по его роли, возрасту и описанию. Никогда не копируй желания, цели, страхи или сюжетные линии владельца карточки другим героям мультибота или НПС.');
    if (m.wants) rules.push('wants — 3–4 текущих желания (для главных героев и персоны старайся держать 3–4 живых желания; если активных меньше 3 — обязательно добери до 3–4): сочетай 1–2 долгосрочных цели из карточки/мечты и 2 живых желания по текущей сцене; не только про игрока и не своди их к тому, чтобы помочь или угодить игроку, если это не в характере персонажа. Повторяй текст неизменившихся желаний ДОСЛОВНО и не переписывай их ради перефразировки. Исполнившееся помечай status "done", ставшее неважным/устаревшим — "dropped". Если активных уже 4 (не считая pinned) и в сцене появилось новое живое желание, помечай самое устаревшее незакреплённое желание как status "dropped", чтобы освободить место новому; если активных меньше 3 — добери до 3–4 сразу. Желания с pinned: true игрок закрепил: верни их как есть, не меняй текст и не отменяй — только status "done", когда исполнится.');
    if (m.fears) rules.push('fears — 3–4 глубоких страха и тревоги (для главных героев и персоны старайся держать 3–4 страха; если активных меньше 3 — обязательно добери до 3–4), из характера, прошлого, тайн и угроз текущей сцены; strength 1–3; level — одно слово. Страхи держатся долго: повторяй текст неизменившихся страхов ДОСЛОВНО. Если то, чего персонаж боялся, ПРОИЗОШЛО в последних сообщениях — обязательно помечай "realized" и добавь сильную неприятную эмоцию. Преодолённый или отступивший страх — "gone". Если активных уже 4 и появилась настоящая новая угроза, помечай самый слабый/устаревший страх как status "gone", чтобы освободить место новому; если активных меньше 3 — добери до 3–4 сразу. fears_realized_recently — что недавно сбылось: это ещё влияет на настроение и поведение, учитывай.');
    if (m.dream) rules.push(`dream — мечта всей жизни: одна большая личная цель, которая следует из характера и истории персонажа (карточка, прошлое, ценности), обязательно с 3–5 конкретными этапами в steps (если этапов меньше 3 — допиши недостающие этапы до 3–5). Это глобальное и личное, а не текущая сцена. ${user} может появиться в мечте, ТОЛЬКО если между ними уже по-настоящему близкие отношения (отношение +2 и выше) и было сильное общее событие; незнакомец, знакомый или просто приятель в мечту не попадает. Если мечта уже есть — повторяй её название, plus и этапы дословно, отмечай выполненные этапы (done: true) и ставь change "same". Меняй мечту, только если случилось настоящее потрясение, которое переворачивает жизнь персонажа: change "change" — новая мечта (новые title и steps), change "add" — мечта дополнилась (plus — короткое продолжение, например «…вместе с ней»); в why — какое событие. Мелкие события мечту не трогают. Мечта у каждого своя: если у одного персонажа (или у персоны игрока) мечта поменялась, это не повод менять мечту другого — у остальных повторяй их мечты дословно с change "same".`);
    if (m.ptype !== false) rules.push('ptype — тип личности по 16 типам (как в тесте 16personalities): четыре буквы и -A (уверенный) или -T (беспокойный), например INFP-T, ENTJ-A; temper — темперамент: choleric, sanguine, phlegmatic или melancholic. Определяй их по характеру из карточки, лорбука и поведения в чате. ptype_note и temper_note — по 1–2 предложения: как этот тип и темперамент проявляются именно в этом персонаже, в его привычках и поступках (не общее описание типа). Пиши ptype, ptype_note, temper и temper_note только для персонажей с no_ptype: true и для новых; у остальных эти поля не пиши вовсе — они уже сохранены. Если у персонажа стоит ptype_locked или temper_locked — эти значения выбрал игрок вручную: оставь их без изменений и опиши в ptype_note / temper_note именно под них. Тип и темперамент — устойчивые свойства характера, а не настроение: не выводи их из одной сцены. Если у персонажа есть ptype_was / temper_was или он есть в списке «Ранее определённые типы личности» — это уже определено по той же карточке: верни те же значения, если карточка и лорбук им прямо не противоречат. ptype_note — по каким чертам из карточки выбран тип.');
    if (m.ptype !== false) rules.push('orient — сексуальная ориентация: hetero (гетеро), homo (гей или лесбиянка), bi, pan, poly (полисексуальность), omni, ace (асексуальность), demi, gray (грейсексуальность), aro (аромантичность), andro (влечёт к мужчинам), gyne (влечёт к женщинам), queer, fluid, questioning (ищет себя). Пиши её, если она прямо названа в карточке, лорбуке, описании персоны игрока или сам персонаж прямо сказал о ней в чате — на любом языке и любым словом или формой («Orientation: Straight», «Sexuality: bi», «bisexual», «гетеросексуален», «лесбиянка», «openly gay» — всё это прямо названа). Не угадывай по поведению, внешности, стереотипам, по тому, с кем персонаж флиртует или в кого влюблён: влюблённость в человека своего пола ещё не называет ориентацию. Если прямо не названа — orient: "нет". Пиши только для персонажей с no_orient: true и для новых.');
    if (m.ptype !== false) rules.push('born — дата рождения, только если она прямо написана в карточке, лорбуке или (для персоны игрока) в её описании: "ДД.ММ.ГГГГ" или "ДД.ММ". Если даты нет, но назван знак зодиака — верни zodiac (по-русски, например "Скорпион"). Если названа дата без года, но назван возраст, а год истории известен ([Часы сцены] или прямо прописанный в карточке и лорбуке год сеттинга) — вычисли год рождения: born "ДД.ММ.ГГГГ". Если даты нет совсем, но назван возраст и известен год истории — вычисли год рождения и верни born: "ГГГГ" (только год) и age. Если год истории неизвестен — только age (число лет на начало истории). Возраст — только НАСТОЯЩИЙ, сколько лет персонажу на самом деле («ему 30», «тридцатилетний», «родился 300 лет назад»). Если у долгоживущих рас (эльф, ведьмак, вампир, маг, бессмертный) указан и настоящий возраст, и человеческий эквивалент (например, «**Age:** 73 (young by elven standards — roughly equivalent to a human in her mid-twenties)»), ВСЕГДА бери НАСТОЯЩИЙ прожитый возраст (73), а не эквивалент. Кажущийся возраст не возраст: «выглядит на 30», «на вид лет тридцать», «застыл в облике двадцатилетнего» у вампиров, бессмертных, эльфов, духов, андроидов — такое в age и born не бери. Если назван только кажущийся возраст, а настоящего нет — born: "нет", age не пиши. Ничего не выдумывай: если ни даты, ни знака, ни настоящего возраста нет — born: "нет". Пиши эти поля только для персонажей с no_born: true и для новых.');
    if (m.traits) rules.push('traits — 4–7 черт характера для главных героев и персоны игрока (минимум 4–5, даже если в карточке написано мало — выведи по роли, привычкам и манере) и 2–5 черт для НПС. Если у главного героя меньше 4 действующих черт — допиши недостающие с kind "base" и about. Черта — свойство характера одним прилагательным или коротким словосочетанием («недоверчивый», «вспыльчивый», «упрямый», «заботливый»), а не поступок, роль или отношение к кому-то: «опекает свидетельницу», «любит Еву», «следователь» — НЕ черты. Это касается и приобретённых (kind "new"): новая черта — тоже прилагательное о характере («доверчивее» → «доверчивый», «оттаявший», «ревнивый», «осторожный»), а не процесс или шаг: «учится принимать заботу», «начал доверять», «позволил себе слабость» — НЕ черты; что именно случилось — пиши в why. Если персонаж новый — только kind "base". Характер меняется ТОЛЬКО после по-настоящему значимого события: предательство, измена, потеря, спасение жизни, признание, тяжёлый выбор, крупная победа или провал. В обычной сцене верни черты без изменений. За раз одно изменение: new — появилась, up — усилилась, down — слабеет, gone — черта ушла совсем; в why — какое именно событие. Если событие ломает черту (был доверчив, а ему изменили), верни старую черту с kind "gone" и тут же новую с kind "new" («недоверчивый»). Черты с kind "gone" уже ушли: не возвращай их и не добавляй снова. about — 1–2 предложения, почему эта черта есть у персонажа: для основной — что в его прошлом, воспитании, работе или судьбе (по карточке и лорбуку) её выстроило; для приобретённой — как именно событие её породило. Пиши about только для новых черт и для тех, где стоит no_about: true; у остальных не пиши.');
    if (m.impression) rules.push(`impression — первое впечатление персонажа об игроке (${user}) при знакомстве — это МНЕНИЕ персонажа, а не описание сцены: label — каким игрок ему показался, 1–3 слова («тихая наблюдательница», «опасный тип»); why — что персонаж подумал о нём при встрече, его глазами («держалась в стороне и молча наблюдала — непонятно, что у неё на уме»), score от -3 до 3 (нейтральная встреча и обычная вежливость — 0, а не +1). chem — совместимость, как в «Симс»: насколько они подходят друг другу по чертам, типу личности и ценностям; level: amazing (родственные души), good (есть контакт), neutral (ровно), bad (не по душе), awful (как кошка с собакой); why — коротко, какие черты сходятся или сталкиваются. Если по карточке, лорбуку или чату персонаж и игрок уже давно знакомы (родня, друзья, коллеги, пара, супруги, бывшие) — это не первое впечатление: верни impression.known — кто они друг другу, 1–3 слова («супруги», «давние друзья», «бывшие»). known — только про них двоих: что связывает именно этого персонажа и игрока лично и ещё до начала истории. Если они впервые встретились в сообщениях чата или познакомились недавно — known не пиши, это обычное первое впечатление. Если же их связывает третий человек, которого игрок знает (персонаж — лучший друг главного героя, сестра её жениха, коллега её отца), — это не known, а impression.via: кем ЭТОТ персонаж приходится тому третьему, 2–5 слов, с его именем в родительном падеже («лучший друг Вити», «младшая сестра Кирилла»). via описывает самого персонажа, а не игрока («знакомая Кирилла» про игрока — ошибка). Пиши via, только если по карточке, лорбуку или чату персонаж действительно сам связан с этим человеком; не выводи связь через цепочку (если Лёша не знает Кирилла, никакого «через Кирилла» у Лёши быть не может); связи нет — via не пиши.  label и why — каким персонаж видит игрока с учётом их общей истории; chem — сложившаяся совместимость; chem_now — по их нынешним отношениям. Если они незнакомы — known не пиши. chem — это ПЕРВАЯ (или сложившаяся) совместимость, она не меняется: пиши её только при первом знакомстве и для тех, у кого no_chem: true. chem_now — как совместимость складывается сейчас по последнему сообщению относительно текущего chem_now в [Текущем состоянии]: score от -3 (сильное отторжение) до 3 (сильное притяжение), why — коротко, что их сейчас сближает или отталкивает (можно обновлять why по нюансам сцены, даже если score остался прежним). Двигай score постепенно: не больше ±1 за заметное событие (общий риск, забота, флирт, ссора, обман), а ±2 — ТОЛЬКО при по-настоящему переломном событии с changed: true и why. Если впечатление уже есть — label, score и why не меняй, обновляй только now (что думает об игроке теперь) и now_score (от -3 до 3). Каждый разбор честно оцени, сдвинулось ли отношение: обычная вежливость, бытовая помощь по роли или нейтральная реплика — это 0 (не завышай оценку автоматически); настоящая забота, честность, общее переживание, флирт, который зашёл, — повод подняться на 1; грубость, ложь, предательство — опуститься на 1 и больше. Отношения в долгой истории живые: если сближение идёт, отношение должно расти со временем, а не застревать на одном числе. now — ТОЛЬКО личное отношение и внутреннее чувство персонажа к ${user} сейчас, ОДНОЙ короткой ёмкой фразой (6–15 слов, строго до 120 знаков: например, «Всё сильнее теплеет к ней и боится спугнуть её тихую доверчивость» или «Начинает уважать её стойкость, но всё ещё держит осторожную дистанцию»). ЗАПРЕЩЕНО пересказывать в now сюжет, реплики, реквизит и действия последнего сообщения («увидела зал», «сыграла на пианино», «узнала арфу», «боялась испачкать платок» — это пересказ ответа, а не отношение!). Пиши только само чувство, взгляд и отношение героя к ${user}; если с прошлого хода отношение не изменилось — оставь короткую формулировку без раздувания текста.`);
    if (m.attraction) rules.push(`turn_ons и turn_offs — что этого персонажа привлекает в других и что отталкивает (как в «Симс»): по 3–8 коротких тегов во множественном числе — телосложение, внешность, приметы, стиль, голос и запах, характер, образ жизни, увлечения («спортивные», «темноволосые», «со шрамами», «низкий голос», «надёжные», «с тёмным прошлым», «грубые»). Бери теги из этого списка, слово в слово: ${Object.entries(ATTRACT_CATALOG).map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')}. Своё — только если в списке совсем нет подходящего. Выводи из характера, вкусов и истории персонажа. Не дели механически «хорошее нравится, плохое отталкивает»: живых людей часто тянет к «тёмному» (опасные, властные, циничные, с тёмным прошлым) и раздражает «светлое» (слишком правильные, наивные, послушные, жизнерадостные) — если это в характере персонажа, так и пиши; в обоих списках могут быть любые черты характера. Для персонажей с no_attraction: true и для новых — ОБЯЗАТЕЛЬНО напиши оба списка (и для персонажа игрока тоже), даже если в истории о вкусах прямо не сказано: выведи из характера, прошлого, ценностей и того, как он ведёт себя с людьми. Детям младше 18 лет и близкой родне без романтики (formal: kin) turn_ons и turn_offs не пиши. У остальных не пиши — они уже сохранены, а игрок мог их поправить. Совместимость (chem) с игроком учитывай и по этим тегам: подходит ли ему игрок внешностью и характером.`);
    if (m.impression) rules.push(`rel — отношения персонажа с игроком (${user}), как шкалы в «Симс 4»: friend — дружба от -100 до 100 (≤ -85 заклятые враги, -85 враги, -60 неприязнь, -35 холодок, -10…18 знакомые, 18 приятели, 35 друзья, 55 хорошие друзья, 75 близкие друзья, 90 лучшие друзья — только после долгой общей истории); romance — романтика от -100 до 100 (≤ -65 отвращение, -65 неприятие, -35 неловкость, около 0 — нет романтики, 8 искра, 20 симпатия, 35 романтический интерес, 52 влюблённость, 72 любовь, 90 родственные души — редко и не быстро); formal — кто они формально: dating (встречаются), engaged (помолвлены), married (супруги), ex (бывшие), exspouse (бывшие супруги), kin (родня), rivals (соперники) или none; met: false — если лично ещё не встречались. Для тех, у кого no_rel: true, и для новых — задай по карточке, лорбуку и всей истории (давние супруги — married и высокие шкалы; подруга — дружба 50–70; бывший, который преследует, — дружба в минусе и formal ex; только познакомились — около 0); rel_guess — прикидка дневника, поправь её. Для остальных оценивай ТОЛЬКО самое последнее сообщение (предыдущие сообщения из [Последние сообщения] уже учтены в [Текущем состоянии] — не начисляй за них очки повторно): обычное продолжение тёплой, нежной или флиртующей сцены без нового сдвига, а также обычная вежливость или деловая помощь по роли — 0 (тогда rel не пиши вовсе и не завышай дружбу/романтику за счёт дежурной учтивости!); обычный заметный момент (помощь, забота, откровенный разговор, удачный флирт, ссора) — сдвиг на 1–3; по-настоящему поворотное событие (первый поцелуй, признание, спасение жизни, предательство) — 5–10 вверх (или до 15–20 вниз при предательстве), и ТОГДА changed: true и why — что именно случилось. Отношения строятся неделями истории, а не за пару реплик: обычные ласковые сообщения не должны быстро толкать шкалу к 50–80. formal меняй только по событию истории (предложение, свадьба, разрыв, развод) — тогда changed: true и why. Ничего не сдвинулось — rel не пиши. Персоне игрока rel не пиши.`);
    if (settings.modules.life !== false) rules.push(`Брак и дети (как в «Симс») — плоскими полями персонажа: want_marry — хочет ли в брак: yes / maybe (не против) / no / unknown; kids_attitude — как относится к детям вообще: love / neutral / dislike / unknown; can_kids — может ли персонаж иметь своих биологических детей: yes / no (бесплодие, стерильность, ведьмачьи мутации, Испытание Травами и т. п.) / unknown; want_kids — хочет ли своих детей: want / maybe / no / unknown (независимо от can_kids: персонаж может хотеть детей, даже если не может их иметь); kids_when — когда: now / later / never / unknown; kids_count — сколько хотел бы, 0 — неизвестно (если want_kids: no или can_kids: no — kids_when и kids_count не пиши); family_why — коротко, откуда такие взгляды (и причина бесплодия, если оно есть). Бери из карточки, описания персоны игрока, лорбуков (включая лорбук персоны игрока) и чата; если не ясно — unknown, не выдумывай. Для персонажей с no_family: true, для новых главных героев и для взрослой персоны игрока (${user}) эти поля (включая family_why — короткую приписку, откуда такие взгляды на брак, семью и детей, и причину бесплодия, если оно есть) пиши ОБЯЗАТЕЛЬНО — даже если часть значений unknown; НПС, животным и детям младше 18 лет — не пиши. Дальше взгляды меняются только по сильному событию истории (предложение, беременность, рождение, развод, потеря, диагноз/исцеление бесплодия, долгий серьёзный разговор): тогда верни эти поля с новыми значениями, family_changed: true и family_why — что случилось. Без такого события не пиши их.`);
    if (ctx.clockNow) rules.push('scene_time — часы сцены, только по сообщениям чата (карточка и лорбук здесь не в счёт, даже если там написана другая дата): в запросе есть [Часы сцены] — какое время сейчас по дневнику. Верни scene_time на верхнем уровне JSON, рядом с characters, ТОЛЬКО если в САМОМ ПОСЛЕДНЕМ обмене репликами реально названы время или дата, явно сменилось время суток (наступило утро, стемнело, ночь), герои легли спать и проснулись, или случился скачок/долгая поездка во времени: {"time":"ЧЧ:ММ","date":"ГГГГ-ММ-ДД" или null,"said":"дословный кусок последнего сообщения с временем/датой/переходом, до 8 слов","flashback":false}. ВСЕГДА заполняй said дословной цитатой, если возвращаешь scene_time. Если дата прямо названа в последних сообщениях (в отметке, в повествовании, в письме или газете «сегодня», «наступило 9 мая») и она не совпадает с [Часами сцены] — обязательно верни её с said: дата из чата важнее часов дневника. Обычный непрерывный разговор, ужин, прогулка или сцена без прямого указания времени уже учтены шагом часов — НЕ выдумывай по ним скачки на часы вперёд и scene_time не пиши. Не округляй время из [Часов сцены] до круглых часов (например, 12:43 → 13:00), если новое время прямо не названо в тексте. Без прямо названной даты время только идёт вперёд. Дата в прямой речи о будущем или прошлом («в субботу 9 мая у меня…», «помнишь, в марте…») — не сегодняшняя, её не бери. Если сцена — воспоминание о прошлом, верни flashback: true. Если нового указания времени или скачка в последнем обмене нет — не пиши scene_time.');
    else if (ctx.clockMissing) rules.push('scene_time — часы сцены ещё не заведены. Если в карточке, описании или сообщениях чата (включая отметки времени, заголовки сцен, письма или OOC-указания) названы дата, год, день недели или время суток/час — обязательно верни на верхнем уровне JSON, рядом с characters: {"time":"ЧЧ:ММ" или null,"date":"ГГГГ-ММ-ДД" или null,"said":"дословный кусок до 8 слов","flashback":false}. Если ни дата, ни время нигде не угадываются — не пиши scene_time.');
    if (settings.achievements !== false && ctx.messages && ctx.messages.length && !ctx.fillGaps) {
        rules.push(`achievement — достижение, как в The Sims 4 / Steam. Пиши его на верхнем уровне JSON, рядом с characters, когда сама ситуация «просится» в ачивку. ${achRule(settings)} Поводы: веха сюжета (первая встреча, первый поцелуй, признание, раскрытая тайна, переломный момент); подвиг — кто-то сделал что-то сверх обычного (спас, рискнул, выиграл безнадёжное, провернул дерзкий план); забавная или абсурдная ситуация (нелепый провал, неловкость, комичное совпадение, кто-то уснул на допросе); милый момент (забота, трогательный жест); мрачное (предательство, потеря, жестокий выбор); тайное (герой узнал то, что от него прятали). Обычный разговор, мелкий шаг или повтор того, что уже было, — не повод: тогда achievement не пиши вовсе. Название — коротко, остроумно, с характером, можно с иронией, отсылкой или игрой слов («Чай, а не яд», «Мастер неловких пауз», «Не в этот раз, смерть», «Кто здесь?», «Держи дистанцию… не вышло»), а не скучное описание события. desc — что именно случилось, одной фразой, тоже живо, как подпись к ачивке («Пережить ночь в доме, где кто-то ходит по чердаку»). icon — выбери САМЫЙ ТОЧНЫЙ ситуативный значок из списка (оригинальные иконки The Sims 4): ${Object.entries(ACH_ICON_MEANING).map(([k, v]) => `${k} — ${v}`).join(', ')}; или лицо-эмоция для смешного, милого и неловкого: joy, playful, shy, dazed (пьян/оглушён), confused, surprise, tired, angry, sad, fear, love, flirty, guilt, pride, suspicious. kind — характер: story (сюжет), feat (подвиг), funny (забавное), cute (милое), romance (романтика), dark (мрачное), secret (тайное). tier — bronze (обычное), silver (заметное), gold (редкое, меняет историю). Формат: {"title":"","desc":"","icon":"","kind":"","tier":""}.${ctx.achTitles && ctx.achTitles.length ? ` Уже получены (не повторяй и не перефразируй): ${ctx.achTitles.join('; ')}.` : ''}`);
    }
    rules.push('Если в [Текущем состоянии] указано, что персонажей нет в сцене, — их не возвращай.');
    if (ctx.clockNow && settings.weather !== false) rules.push(`weather — погода в сцене, на верхнем уровне JSON рядом с characters: {"sky":"${WEATHER_SKIES.join('|')}","temp":"градусы числом или null","note":"2–5 слов, как ощущается"}. Пиши, только если погода прямо описана в последних сообщениях или явно сменилась${ctx.weatherNow ? ` (сейчас в дневнике: ${ctx.weatherNow})` : '; погоды в дневнике ещё нет — можешь назвать правдоподобную по месту, эпохе и времени года'}. Если не ясно и не изменилось — не пиши.`);
    if (settings.dreams !== false && !ctx.firstRun) {
        const ph = ctx.propheticHint || {};
        const phRoll = Array.isArray(ph.roll) ? ph.roll.filter(Boolean) : [];
        const phGifted = Array.isArray(ph.gifted) ? ph.gifted.filter(Boolean) : [];
        const phNote = (phRoll.length ? ` В этой ночи прокнул вещий сон у: ${phRoll.join(', ')} — обязательно верни им tone: "вещий" и "omen": "конкретное событие, которое должно сбыться в ближайших сценах".` : '')
            + (phGifted.length ? ` У этих героев дар предвидения (вещие сны снятся чаще): ${phGifted.join(', ')}.` : '')
            + (phRoll.length ? ' Для остальных героев (не из списка) НЕ ставь tone: "вещий", если вещий сон прямо не описан в тексте чата.' : ' Не ставь tone: "вещий", если вещий сон прямо не описан в тексте чата.');
        rules.push(`night_dream — сны. Ночь прошла, если в последних сообщениях кто-то лёг спать, уснул или проснулся, если сцена «наутро» или «на следующий день»${ctx.nightPassed ? ', а ещё — ПО ЧАСАМ СЦЕНЫ ночь уже прошла (см. [Часы сцены])' : ''}. Тогда верни на верхнем уровне JSON список: "night_dream":[{"who":"имя","thought":"о чём думал, засыпая — его голосом, одна фраза","text":"что снилось — 1–2 образные фразы","tone":"${DREAM_TONES.join('|')}","form":"${DREAM_FORMS.join('|')}"}] — по одному сну на каждого главного героя, который спал этой ночью${settings.persona !== false ? `, и на ${user} тоже (сон ${user} — только для дневника игрока: по событиям дня и чувствам, без новых поступков и решений за ${user})` : ''}. Сам сон в чате описывать не обязательно: если ночь прошла, а что снилось — не сказано, придумай сон по событиям дня, страхам и желаниям героя; если сон описан в тексте — бери его. Если ночь не прошла — не пиши. Сны бывают разные — выбирай форму "form" и чередуй её от ночи к ночи: scene — сцена сна (text); fragments — обрывки, "lines":["образ","образ","образ"] 3–4 коротких кадра, как вспоминаешь утром; dialog — разговор во сне, "lines":[{"who":"кто","text":"реплика"}] 2–4 реплики (с кем-то из жизни, умершим, собой в детстве, странным незнакомцем), text — суть в одной фразе; memory — сон-воспоминание о прошлом, "when":"когда это было (в детстве, год назад…)"; symbol — сон-знак, "symbol":"главный образ одним-двумя словами (ключ, ворон, разбитое зеркало)", text — что он значит для героя; recurring — давний повторяющийся сон, который вернулся. Сны — по сеттингу и характеру: у воина — поле боя, у мага — видения, у современного героя — бытовой абсурд вроде экзамена, к которому не готов.${phNote}${ctx.lastDream ? ` Уже записаны сны: ${ctx.lastDream} — за ту же ночь не повторяй.` : ''}`);
    }
    if (settings.rumors !== false && !ctx.firstRun && ctx.rumorDue !== 'no') rules.push(`rumor — слух: на верхнем уровне JSON {"form":"talk|whisper|dialog|report|news|herald|post|note","era":"medieval|retro|steam|modern|cyber","who":"кто разносит","about":"кого касается (имя героя или героев в именительном падеже, например «Никита» или «Никита и Фаина», либо «город», если это общее событие)","text":"суть слуха","truth":"true|half|false"} и поля по форме. era — эпоха и стиль мира, от неё зависит оформление: medieval — средневековье, фэнтези, древность, восток; retro — XIX — середина XX века, нуар; steam — стимпанк; modern — наши дни; cyber — киберпанк, будущее, космос.${ctx.rumorEra ? ` В этом чате эпоха уже определена: ${ctx.rumorEra} — держись её, если мир не сменился.` : ''} Формы: talk — сплетня одной живой фразой, можно "place":"где болтают"; whisper — перешёптывание на людях о заметных персонах (знатные дамы на балу, придворные в галерее, торговки на рынке, гости на приёме, пассажиры в вагоне), "place":"где именно","lines":[{"who":"кто","text":"реплика шёпотом"}] 2–4 реплики, text — суть в двух словах; dialog — переписка или подслушанный по связи разговор, только для modern и cyber, "lines" как у whisper; report — кто-то докладывает или доносит кому-то (служанка госпоже, шпион хозяину, охранник начальнику, сосед участковому, агент заказчику), "who":"кто докладывает","to":"кому", text — сам доклад его голосом, коротко; news — заметка, "source":"название газеты/канала","title":"заголовок", text — пара фраз в газетном стиле; herald — глашатай, указ, объявление на площади, по радио или на экранах, "source":"кто объявляет", text — как зачитывают; post — пост в сети, только modern и cyber, "source":"автор или @ник","via":"где (X, Instagram, Telegram, форум, чат дома, нейросеть города…)", text — сам пост с хэштегами или эмодзи, если к месту, можно "likes" и "reposts" числами; note — записка, листовка, надпись на стене, анонимное письмо, объявление на доске в таверне, "source":"где нашли". ФОРМА ДОЛЖНА БЫТЬ ВОЗМОЖНОЙ В ЭТОМ МИРЕ: в средневековье и фэнтези — шёпот на балу и в коридорах, интриги, сплетни слуг и в таверне, донесения, глашатай, записка, никаких соцсетей и переписок; в retro и steam — газета, телеграмма, письмо, разговоры в салоне; в modern — посты, сторис, чаты, бабки на лавке у подъезда, новостные каналы; в cyber — ленты, форумы, перехваченные сообщения, экраны на улицах. Если герои — важные персоны (правители, звёзды, главы домов), о них чаще шепчутся на людях. Чередуй формы: не повторяй форму прошлого слуха${ctx.rumorForms && ctx.rumorForms.length ? ` (прошлые: ${ctx.rumorForms.join(', ')})` : ''}. Не начинай с «Говорят» и «Ходят слухи» — пиши голосом того, кто разносит. Слух бывает о героях (о ком-то из них лично) или «по городу» ("scope":"town", "about":"город"): если герой своим поступком задел многих — спас, поджёг, устроил скандал на площади, отменил праздник, издал указ — об этом говорит весь город, и такой слух идёт шире: глашатай, газета, толпа на площади, все каналы. Повод: что-то заметное — героев видели вместе, ссора или скандал на людях, подвиг, странный поступок, новость о важной персоне; или событие, которое касается всех вокруг (пожар, свадьба наследника, приезд гостей, налог, эпидемия, война, ограбление). Слух бывает правдой, полуправдой или выдумкой. ${ctx.rumorDue === 'now' ? 'Слухов давно не было: сейчас напиши один, если в истории или вокруг героев есть хоть что-то, о чём могли бы болтать.' : 'Пиши, только если повод правда есть; если нет — не пиши.'}${ctx.rumorTexts && ctx.rumorTexts.length ? ` Уже ходят (не повторяй): ${ctx.rumorTexts.join('; ')}.` : ''}`);
    if (settings.memes !== false && ctx.memeDue) rules.push(memeRule(Object.assign({}, ctx, { forced: !!(ctx.memeFirst || (ctx.memeEvery && ctx.memeEvery <= 2)) })));
    if (ctx.hasGifts) rules.push(`gift_given — если у персонажа есть gift_pending и в последних сообщениях он уже вручил этот подарок ${user}, верни на верхнем уровне JSON, рядом с characters: "gift_given":[{"who":"кто подарил","title":"название подарка дословно","how":"как прошёл момент, одной фразой","meaning":"1–2 предложения: что эта вещь теперь значит для получателя и какое чувство или воспоминание вызывает"}]. Если подарок ещё не вручён — не пиши. Когда подарок вручён, обязательно выдай и achievement про этот момент — в тон подарку и тому, как его вручили и приняли (романтично, мило, забавно, неловко, холодно).`);
    if (ctx.messages && ctx.messages.length && !ctx.fillGaps) rules.push(`keepsakes — памятные вещи из сцены (0–2 шт., рядом с characters). Верни "keepsakes":[...], ТОЛЬКО если в последних сообщениях конкретный осязаемый предмет ВПЕРВЫЕ подарили, передали, доверили, оставили или нашли персонаж или ${user} (ключ, шарф, записка, кольцо, кулон, кассета, зажигалка, платок, кинжал, цветок, книга, улика, трофей и т. п.). СТРОГО ЗАПРЕЩЕНО добавлять предмет, который уже принадлежал герою или ${user} раньше и просто снова упомянут, открыт или использован в сцене! Обычная еда/напитки, съеденные сразу, и случайный быт без значения не считаются — если нового получения нет, keepsakes не пиши. Формат: {"owner":"у кого осталась вещь (имя героя или ${user})","from":"от кого досталась или пусто","how":"given|gifted|found|left|kept","title":"предмет, 2–4 слова","origin":"коротко откуда, до 7 слов («Передал Виктор на набережной», «Найдена в тайнике под половицей»)","desc":"2–3 живых предложения со смыслом (до 230 знаков): откуда эта вещь и почему оказалась у героя, что она значит именно для него/неё по характеру и какое чувство, воспоминание или тихую привычку вызывает (без мета-фраз вроде «на сюжет не влияет» и «памятная вещица в коллекцию»)","icon":"значок из списка достижений"}.${ctx.keptTitles && ctx.keptTitles.length ? ` Уже получены ранее (СТРОГО ЗАПРЕЩЕНО повторять их даже короче, другими словами или с эпитетами — например, нельзя писать «Мамина аптечка», если уже есть «Мамина жестяная аптечка»): ${ctx.keptTitles.join('; ')}.` : ''}`);
    if (ctx.hasProphecies) rules.push(`prophecy_fulfilled — если у персонажа есть prophecy_pending и это предзнаменование (или его узнаваемый смысл) уже сбылось в последних сообщениях, верни на верхнем уровне JSON, рядом с characters: "prophecy_fulfilled":[{"who":"чей сон","omen":"текст предзнаменования","how":"как именно оно сбылось, одной фразой"}]. Если ещё не сбылось (только намёк или разговор о сне) — НЕ возвращай.`);
    if (ctx.love) rules.push(`[Love Score] — счёт отношения к ${user} из другого расширения, ему доверяй: не противоречь ему. Для этих персонажей impression.now_score и chem_now.score держи по нему: от −100 до 0 ≈ от −3 до 0, от 0 до максимума ≈ от 0 до +3. Тип отношений (романтика, дружба, семья, соперничество, одержимость, ненависть) учитывай в now и в желаниях: например, при дружбе не пиши влюблённость.`);
    if (ctx.ignored && ctx.ignored.length) rules.push(`Этих персонажей игрок попросил не вести: ${ctx.ignored.join(', ')}. Не возвращай их в characters, даже если они есть в сцене.`);
    rules.push(`Формат ответа: ${responseTemplate(m, settings.moodMode === 'manual')}`);
    return rules.join('\n');
}

export function buildUserPrompt(ctx, state, modules, onlyKeys) {
    const parts = [];
    if (ctx.clockNow) parts.push(`[Часы сцены]\n${ctx.clockNow}`);
    if (ctx.card) {
        const cardHead = (ctx.mainNames || []).length > 1
            ? `[Карточка мультибота (${ctx.botName}) — здесь описаны разные герои; каждому персонажу пиши строго его собственные желания, страхи и цели]`
            : `[Карточка: ${ctx.botName}]`;
        parts.push(`${cardHead}\n${ctx.card}`);
    }
    if (ctx.persona) parts.push(`[Игрок: ${ctx.userName}]\n${ctx.persona}`);
    if (ctx.history && ctx.history.length) {
        parts.push(`[Раньше в истории — эпизоды с персонажами, которых ещё нет в дневнике]\n${ctx.history.join('\n\n')}`);
    }
    if (ctx.loreMain && ctx.loreMain.length) {
        parts.push(`[Карточка и лорбуки — сведения о мире, главных персонажах и персоне игрока]\n${ctx.loreMain.join('\n\n')}`);
    }
    if (ctx.lore && ctx.lore.length) {
        parts.push(`[Из лорбука: эти персонажи впервые появились в сцене — опирайся на описание, черты бери отсюда]\n${ctx.lore.join('\n')}`);
    }
    if (ctx.love) {
        const row = x => `${x.name} → ${ctx.userName || 'игрок'}: ${Math.round(x.score)} из ${x.max}${x.typeLabel ? `, ${x.typeLabel}` : ''}`;
        parts.push(`[Love Score — отношение к игроку, которое ведёт другое расширение]\n${[ctx.love.main, ...(ctx.love.npcs || [])].filter(Boolean).map(row).join('\n')}`);
    }
    if (ctx.acquainted && ctx.acquainted.length) {
        parts.push(`[Знакомые по предыстории — в сцене их может не быть, но герои знают их давно]\n${ctx.acquainted.join('\n')}`);
    }
    const recheckBorn = !!(ctx.fromLore || ctx.kind === 'all' || ctx.kind === 'lore' || ctx.recheckBorn);
    const hasLore = !!((ctx.loreMain && ctx.loreMain.length) || (ctx.lore && ctx.lore.length) || ctx.hasLore);
    const ageCtx = { clock: ctx.clock, now: ctx.now, year: ctx.year, clockNow: ctx.clockNow };
    const current = compactState(state, modules, onlyKeys, { recheckBorn, hasLore, mains: ctx.mainNames || [ctx.botName], typeHints: ctx.typeHints || null, ...ageCtx });
    // типы, определённые раньше по тем же карточкам (другой чат, очищенный дневник) — чтобы не скакали от разбора к разбору
    const hintList = ctx.typeHints ? Object.entries(ctx.typeHints).filter(([n]) => !(state && state.order && state.order.some(k => state.characters[k] && state.characters[k].name === n))).slice(0, 12) : [];
    // чек-лист: у кого в дневнике пусто — чтобы модель не пропустила (тип, отношения, брак и дети, вкусы, возраст, ориентация)
    {
        const need = [];
        const mainsList = ctx.mainNames || [ctx.botName];
        for (const k of (state && state.order) || []) {
            const c = state.characters[k];
            if (!c || c.heard || c.met === false) continue;
            if (onlyKeys && !onlyKeys.includes(k)) continue;
            const miss = [];
            const isMainC = !c.persona && isMain(c.name, mainsList);
            const isPersonaOrMain = Boolean(c.persona) || isMainC;
            const activeTraits = (c.traits || []).filter(t => t.kind !== 'gone').length;
            const activeWants = (c.wants || []).filter(w => w.status === 'active').length;
            const activeFears = (c.fears || []).filter(f => f.status === 'active').length;
            const activeMoodlets = (c.moodlets || []).filter(m => (m.left ?? 1) > 0).length;
            const dreamSteps = c.dream && Array.isArray(c.dream.steps) ? c.dream.steps.length : 0;
            if (ctx.fillGaps && modules.mood !== false && isMainC && !c.mood) miss.push('mood, face, moodlets');
            if (ctx.fillGaps && modules.traits !== false && isMainC && !activeTraits) miss.push('traits');
            if (ctx.fillGaps && modules.wants !== false && isMainC && !activeWants) miss.push('wants');
            if (ctx.fillGaps && modules.fears !== false && isMainC && !activeFears) miss.push('fears');
            if (ctx.fillGaps && modules.dream !== false && isMainC && !c.dream) miss.push('dream');
            if (modules.ptype !== false && isPersonaOrMain && !(c.ptype && c.temper)) miss.push('ptype и temper');
            if (ctx.fillGaps && modules.attraction !== false && isMainC && !c.attrSet && !(c.likes && c.likes.length) && !(c.dislikes && c.dislikes.length) && !shouldSkipAttraction(c, ageCtx)) miss.push('turn_ons и turn_offs');
            if (modules.impression && !c.persona && (!c.rel || c.rel.seeded) && c.impression) miss.push('rel');
            if (modules.life !== false && isPersonaOrMain && !c.lifeSet && !(c.life && (c.life.marry || c.life.kids || c.life.own)) && !shouldSkipLife(c, ageCtx)) miss.push('want_marry, kids_attitude, can_kids, want_kids, kids_when, kids_count, family_why');
            if (modules.mood !== false && isPersonaOrMain && !ctx.fillGaps && !ctx.fromLore && ctx.kind !== 'lore' && activeMoodlets < 2 && (Boolean(c.mood) || activeTraits > 0)) miss.push('moodlets (1–2 новые эмоции текущей сцены с feel и why, не повторяя старые)');
            if (modules.traits !== false && isPersonaOrMain && activeTraits < 4 && (activeTraits > 0 || !ctx.fillGaps)) miss.push('traits (добрать до 4–5)');
            if (modules.wants !== false && isPersonaOrMain && activeWants < 3 && (activeWants > 0 || !ctx.fillGaps)) miss.push('wants (добрать до 3–4)');
            else if (modules.wants !== false && isPersonaOrMain && activeWants < 4 && !ctx.fillGaps) miss.push('wants (добрать до 4)');
            if (modules.fears !== false && isPersonaOrMain && activeFears < 3 && (activeFears > 0 || !ctx.fillGaps)) miss.push('fears (добрать до 3–4)');
            else if (modules.fears !== false && isPersonaOrMain && activeFears < 4 && !ctx.fillGaps) miss.push('fears (добрать до 4)');
            if (modules.dream !== false && isPersonaOrMain && ((c.dream && dreamSteps < 3) || (!c.dream && !ctx.fillGaps))) miss.push('dream (с 3–5 этапами)');
            if (modules.ptype !== false && (!c.born || (!c.born.y && !c.ageAt && !c.ageSaid)) && !c.bornManual && (!c.bornChecked || recheckBorn || (hasLore && c.bornChecked !== 'lore'))) miss.push('born, age');
            if (modules.ptype !== false && !c.orient && !c.orientManual && (!c.orientChecked || recheckBorn || (hasLore && c.orientChecked !== 'lore'))) miss.push('orient');
            if (miss.length) need.push(`${c.name}: ${miss.join(', ')}`);
        }
        if (ctx.trackPersona && ctx.userName && !((state && state.order) || []).some(k => state.characters && state.characters[k] && (state.characters[k].persona || isPersonaMatch(k, ctx.userName, ctx.personaAliases)))) {
            const pFields = ['mood, face, moodlets'];
            if (modules.traits !== false) pFields.push('traits (4–5)');
            if (modules.wants !== false) pFields.push('wants (2–3)');
            if (modules.fears !== false) pFields.push('fears (2–3)');
            if (modules.dream !== false) pFields.push('dream (3–5 этапов)');
            if (modules.ptype !== false) pFields.push('ptype и temper с заметками, born/age, orient');
            if (modules.attraction !== false) pFields.push('turn_ons и turn_offs');
            if (modules.life !== false) pFields.push('want_marry, kids_attitude, can_kids, want_kids, kids_when, kids_count, family_why');
            need.unshift(`${ctx.userName}: полная карточка персоны игрока с name "${ctx.userName}" (${pFields.join(', ')})`);
        }
        if (need.length) parts.push(`[Нужно дописать в этом ответе — этого ещё нет в дневнике]\n${need.slice(0, 10).join('\n')}\nВерни этих персонажей с этими полями, даже если в сцене у них ничего не поменялось.`);
    }
    if (ctx.fillMains && ctx.fillMains.length) parts.push(`[Новые главные герои — их ещё нет в дневнике]\n${ctx.fillMains.join(', ')}\nЗаведи полную запись для каждого из них по карточке, лорбукам и чату (g, mood, wants, fears, dream, traits, ptype, temper, turn_ons, turn_offs, want_marry, kids_attitude, can_kids, want_kids, kids_when, kids_count, family_why). Если с игроком (${ctx.userName || 'игрок'}) лично ещё не встречались — impression и rel не пиши, поставь unmet: true.`);
    if (ctx.studyNames && ctx.studyNames.length) parts.push(`[Завести карточку]\n${ctx.studyNames.join(', ')} — игрок попросил завести карточку, даже если лично в сцене этого персонажа ещё не было. Верни его со всем, что можно понять по карточке, лорбуку и чату: g, who, role, mood (его обычное состояние), wants, fears, dream, traits, ptype, temper. Если с игроком (${ctx.userName || 'игрок'}) лично ещё не встречались — impression и rel не пиши, поставь unmet: true.`);
    if (hintList.length && modules.ptype !== false) parts.push(`[Ранее определённые типы личности]\n${hintList.map(([n, h]) => `${n}: ${[h.ptype, h.temper].filter(Boolean).join(', ')}`).join('\n')}`);
    const absent = onlyKeys ? (state.order || []).filter(k => !onlyKeys.includes(k)) : [];
    parts.push(`[Текущее состояние]\n${current || (absent.length ? 'у остальных персонажей всё уже заполнено — их не возвращай' : 'пока пусто — составь с нуля')}${absent.length ? `\nНет в сцене (не возвращай): ${absent.join(', ')}` : ''}`);
    if (ctx.messages && ctx.messages.length) parts.push(`[Последние сообщения]\n${ctx.messages.join('\n\n')}`);
    else if (ctx.kind === 'lore') parts.push('[Сообщения чата]\nВ этом разборе чат не читается — только карточка и лорбуки.');
    parts.push('Верни обновлённый JSON.');
    return parts.join('\n\n');
}

export function compactState(state, modules, onlyKeys, opts = {}) {
    if (!state || !state.order || !state.order.length) return '';
    const keys = onlyKeys ? state.order.filter(k => onlyKeys.includes(k)) : state.order;
    if (!keys.length) return '';
    const list = keys.map(k => {
        const c = state.characters[k];
        // пол отдаём модели, только если он известен наверняка: догадка по имени (Dracula → «она») иначе возвращалась бы назад как факт
        const o = { name: c.name };
        if (c.g === 'm' || c.g === 'f') o.g = c.g;
        const npc = !c.persona && !(opts.mains && isMain(c.name, opts.mains));
        if (npc && !c.role) o.no_role = true;
        const pend = (c.buffs || []).filter(b => b.kind === 'gift').map(b => b.title);
        if (pend.length) o.gift_pending = pend;
        const prop = (c.buffs || []).filter(b => b.kind === 'prophecy').map(b => b.effect || b.title);
        if (prop.length) o.prophecy_pending = prop;
        if (isShortRecord(c)) {
            if (c.met === false) o.met = false;
            if (c.dead) o.dead = true;
            if (c.heard && c.heard.length) o.heard = c.heard.map(h => h.fact);
            return o;
        }
        if (npc && c.met === undefined) o.no_met = true;
        if (modules.mood) {
            o.mood = c.mood;
            o.moodlets_now = (c.moodlets || []).map(m => ({ emotion: m.emotion, why: m.why, weight: m.weight, left: m.left }));
        }
        if (modules.wants) {
            o.wants = (c.wants || []).filter(w => w.status === 'active').map(w => (w.pinned ? { text: w.text, status: 'active', pinned: true } : { text: w.text, status: 'active' }));
            const doneNow = (c.wants || []).filter(w => w.status === 'done').map(w => w.text);
            if (doneNow.length) o.wants_done_recently = doneNow;
        }
        if (modules.fears) {
            o.fears = (c.fears || []).filter(f => f.status === 'active').map(f => ({ text: f.text, level: f.level, strength: f.strength, status: 'active' }));
            const realNow = (c.fears || []).filter(f => f.status === 'realized').map(f => f.text);
            if (realNow.length) o.fears_realized_recently = realNow;
        }
        if (modules.dream && c.dream) o.dream = { title: c.dream.title, plus: c.dream.plus || '', steps: c.dream.steps, pinned: !!c.dream.pinned };
        if (modules.traits) o.traits = (c.traits || []).map(t => Object.assign({ name: t.name, kind: t.kind, why: t.why }, t.about ? {} : { no_about: true }));
        if (modules.ptype !== false) {
            if (c.ptype && c.temper && c.ptypeNote && c.temperNote) o.ptype = c.ptype;
            else {
                o.no_ptype = true;
                if (c.ptypeManual && c.ptype) o.ptype_locked = c.ptype;
                if (c.temperManual && c.temper) o.temper_locked = c.temper;
                const hint = opts.typeHints && (opts.typeHints[c.name] || opts.typeHints[String(c.name).toLowerCase()]);
                if (c.ptype || (hint && hint.ptype)) o.ptype_was = c.ptype || hint.ptype;
                if (c.temper || (hint && hint.temper)) o.temper_was = c.temper || hint.temper;
            }
            // при разборе карточки и лорбука (или когда лорбук появился впервые) дату рождения и ориентацию спрашиваем заново
            const needBornLore = opts.hasLore && c.bornChecked !== 'lore';
            const needOrientLore = opts.hasLore && c.orientChecked !== 'lore';
            if ((!c.born || (!c.born.y && !c.ageAt)) && !c.bornManual && (!c.bornChecked || opts.recheckBorn || needBornLore)) o.no_born = true;
            if (!c.orient && !c.orientManual && (!c.orientChecked || opts.recheckBorn || needOrientLore)) o.no_orient = true;
        }
        if (modules.impression && c.impression) o.impression = { label: c.impression.label, score: c.impression.score, now: c.impression.now, now_score: c.impression.nowScore };
        if (modules.impression && c.impression && !c.chem) o.no_chem = true;
        if (c.unmet) o.unmet = true;
        if (modules.impression && !c.persona) {
            if (c.rel && !c.rel.seeded) o.rel = { friend: c.rel.friend || 0, romance: c.rel.romance || 0, formal: c.rel.formal || 'none' };
            else { o.no_rel = true; if (c.rel) o.rel_guess = { friend: c.rel.friend || 0, romance: c.rel.romance || 0, formal: c.rel.formal || 'none' }; }
        }
        if (modules.impression && (c.chem || c.chemNow)) {
            if (c.chem) o.chem = { level: c.chem.level, ...(c.chem.why ? { why: c.chem.why } : {}) };
            const cnScore = c.chemNow ? c.chemNow.score : (CHEM_SCORE[c.chem.level] ?? 0);
            o.chem_now = { score: cnScore, ...(c.chemNow && c.chemNow.why ? { why: c.chemNow.why } : {}) };
        }
        if (modules.attraction) {
            if ((c.likes && c.likes.length) || (c.dislikes && c.dislikes.length) || c.attrSet) {
                o.turn_ons = c.likes || [];
                o.turn_offs = c.dislikes || [];
            } else if (!shouldSkipAttraction(c, opts)) o.no_attraction = true;
        }
        if (modules.life !== false) {
            if (!npc) {
                const hasViews = !!(c.life && (c.life.marry || c.life.kids || c.life.own));
                if (!lifeEmpty(c.life)) o.family = { marry: c.life.marry || 'unknown', kids: c.life.kids || 'unknown', can: c.life.can || 'unknown', own: c.life.own || 'unknown', when: c.life.when || 'unknown', count: c.life.count || 0 };
                if (!hasViews && !shouldSkipLife(c, opts)) o.no_family = true;
            }
        }
        return o;
    });
    return JSON.stringify({ characters: list });
}

// Подсказка для основной модели: что сейчас внутри у персонажей.
// Мимолётные эмоции не передаём — они не должны заметно влиять на поведение.
const INFLUENCE_MIN = { all: 1, medium: 2, strong: 3, none: 99 };

// Love Score (отдельное расширение): его счёт −100…max переводим в нашу шкалу −3…+3
export function loveToAttitude(score, max = 100) {
    const v = Number(score) || 0;
    const top = Math.max(1, Number(max) || 100);
    const x = v >= 0 ? (v / top) * 3 : (v / 100) * 3;
    return Math.max(-3, Math.min(3, Math.round(x)));
}

// Кого из персонажей уже ведёт Love Score: { name, score, max, type, typeLabel }
export function loveFor(love, name) {
    if (!love || !name) return null;
    const all = [love.main, ...(love.npcs || [])].filter(Boolean);
    return all.find(x => sameName(x.name, name) || (x.nameEn && sameName(x.nameEn, name)) || namesMatch(x.name, name)) || null;
}

const REL_STATUS_EN_MAP = {
    strangers: 'strangers', know: 'acquaintances', pal: 'casual friends', friend: 'friends',
    good: 'good friends', close: 'close friends', best: 'best friends',
    cool: 'coolness', dislike: 'dislike', enemy: 'enemies', nemesis: 'sworn enemies',
    soul: 'soulmates', love: 'in love', smitten: 'infatuated', crush: 'romantic interest',
    fond: 'fondness', spark: 'spark', none: 'no romance', awkward: 'awkwardness',
    repel: 'repulsion', despise: 'revulsion',
    dating: 'dating', engaged: 'engaged', married: 'married', ex: 'exes',
    exspouse: 'ex-spouses', kin: 'relatives', rivals: 'rivals',
};
const CHEM_NOW_EN = {
    3: 'strong attraction', 2: 'drawn to each other', 1: 'mild chemistry',
    0: 'neutral', '-1': 'coolness', '-2': 'repelled', '-3': 'strong aversion',
};
const LIFE_EN_OPTS = {
    marry: { yes: 'wants', maybe: 'open', no: 'against' },
    kids: { love: 'loves', neutral: 'neutral', dislike: 'dislikes' },
    own: { want: 'wants', maybe: 'maybe', no: 'no' },
    when: { now: 'now', later: 'later', never: 'never' },
};
function relStatusEn(rel, met = true) {
    const st = relStatus(rel, met);
    return REL_STATUS_EN_MAP[st.key] || st.label;
}
function lifeTextEn(life) {
    if (!life) return '';
    const bits = [];
    if (life.marry && LIFE_EN_OPTS.marry[life.marry]) bits.push(`marriage: ${LIFE_EN_OPTS.marry[life.marry]}`);
    if (life.kids && LIFE_EN_OPTS.kids[life.kids]) bits.push(`kids: ${LIFE_EN_OPTS.kids[life.kids]}`);
    if (life.can === 'no') {
        const tail = life.own === 'want'
            ? 'wants, but infertile'
            : (life.own === 'maybe' ? 'maybe, but infertile' : 'infertile');
        bits.push(`own kids: ${tail}`);
    } else {
        const own = [
            life.own && LIFE_EN_OPTS.own[life.own] ? LIFE_EN_OPTS.own[life.own] : '',
            life.when && life.own !== 'no' && LIFE_EN_OPTS.when[life.when] ? LIFE_EN_OPTS.when[life.when] : '',
            life.count && life.own !== 'no' ? String(life.count) : '',
        ].filter(Boolean);
        if (own.length) bits.push(`own kids: ${own.join(', ')}`);
    }
    return bits.join('; ');
}

export function buildInjection(state, modules, userName, influence = 'medium', opts = {}) {
    const minRank = INFLUENCE_MIN[influence] ?? 2;
    if (!state || !state.order || !state.order.length) return '';
    const lines = [];
    for (const key of state.order) {
        const c = state.characters[key];
        if (!c || c.persona || (userName && sameName(c.name, userName))) continue; // дневник персоны — только для игрока
        if (isShortRecord(c)) continue; // незнаком лично или умер — его «изнутри» дневник не ведёт
        const bits = [];
        if (modules.mood && c.mood) {
            const ml = (c.moodlets || []).filter(m => (WEIGHT_RANK[m.weight] || 2) >= minRank)
                .map(m => `${m.emotion}${m.weight === 'deep' ? ' (strong)' : ''}${m.why ? ` — ${m.why}` : ''}`).join('; ');
            bits.push(`mood: ${c.mood}${ml ? `; feeling: ${ml}` : ''}`);
        }
        if (modules.wants) {
            const w = (c.wants || []).filter(x => x.status === 'active').map(x => x.text);
            if (w.length) bits.push(`wants: ${w.join('; ')}`);
            const got = (c.wants || []).filter(x => x.status === 'done').map(x => x.text);
            if (got.length) bits.push(`just fulfilled (still pleased): ${got.join('; ')}`);
        }
        if (modules.fears) {
            const f = (c.fears || []).filter(x => x.status === 'active').map(x => x.text);
            if (f.length) bits.push(`fears: ${f.join('; ')}`);
            const hit = (c.fears || []).filter(x => x.status === 'realized').map(x => x.text);
            if (hit.length) bits.push(`fear just came true (visibly shaken, affects behavior): ${hit.join('; ')}`);
        }
        if (modules.dream && c.dream) {
            const next = c.dream.steps.find(s => !s.done);
            bits.push(`life goal: ${c.dream.title}${c.dream.plus ? ` ${c.dream.plus}` : ''}${next ? ` (next step: ${next.text})` : ''}`);
        }
        if (modules.traits && c.traits && c.traits.length) {
            bits.push(`traits: ${c.traits.filter(t => t.kind !== 'down' && t.kind !== 'gone').map(t => t.name).join(', ')}`);
        }
        // если отношение к игроку уже ведёт Love Score — не дублируем его своей цифрой (иначе две подсказки спорят)
        if (modules.impression && c.impression && !loveFor(opts.love, c.name)) {
            bits.push(`attitude toward player${userName ? ` (${userName})` : ''}: ${signed(c.impression.nowScore ?? c.impression.score)}/3 — ${c.impression.now || c.impression.label}`);
        } else if (modules.impression && c.impression && c.impression.now) {
            bits.push(`thoughts on player: ${c.impression.now}`);
        }
        if (modules.impression && c.rel && !c.persona) {
            bits.push(`relationship: ${relStatusEn(c.rel, !!c.impression)} (friendship ${signed(c.rel.friend || 0)}, romance ${c.rel.romance || 0}/100)`);
        }
        if (bits.length) lines.push(`${c.name}: ${bits.join('. ')}.`);
    }
    if (!lines.length) return '';
    return `[Characters' inner state. Let this shape their behavior and dialogue naturally without stating it outright. Do not soften rough edges or turn characters into eager helpers: keep their personality, personal boundaries, and distance toward the player.]\n${lines.join('\n')}`;
}

// Купленное в лавке — отдельной подсказкой у самого конца чата: это выбор игрока, модель обязана
// учесть его прямо в следующем ответе. Идёт модели всегда, даже если «Влияние на ролевую» выключено.
export function buildBuyInjection(state, userName) {
    if (!state || !state.order) return '';
    const user = userName || 'player';
    const lines = [];
    for (const key of state.order) {
        const c = state.characters[key];
        if (!c || !Array.isArray(c.buffs) || !c.buffs.length) continue;
        if (c.persona || (userName && sameName(c.name, userName))) continue;
        const live = c.buffs.filter(b => b && b.kind !== 'prophecy' && (b.kind === 'gift' || (b.left ?? 1) > 0));
        const bare = t => String(t || '').replace(/\s+/g, ' ').trim().replace(/[.!…;,\s]+$/u, '');
        const events = live.filter(b => b.kind === 'event').map(b => bare(b.effect || b.title));
        const gifts = live.filter(b => b.kind === 'gift').map(b => `"${bare(b.title)}"${b.effect && b.effect !== b.title ? ` (${bare(b.effect)})` : ''}`);
        const lasting = live.filter(b => b.kind !== 'event' && b.kind !== 'gift').map(b => `${bare(b.effect || b.title)}${(b.left ?? 1) > 1 ? ` (${b.left} replies left)` : ' (last reply)'}`);
        const bits = [];
        if (events.length) bits.push(`MUST happen in THIS reply: ${events.join('; ')}. Show it directly in the text without delay`);
        if (gifts.length) bits.push(`${c.name} gives ${gifts.length > 1 ? 'gifts' : 'a gift'} (recipient: ${user}): ${gifts.join(', ')} — in this reply if at all possible in the scene (otherwise at the earliest moment), in a way fitting their relationship and personality (warmly, awkwardly, reluctantly, teasingly, or coldly)`);
        if (lasting.length) bits.push(`Active effect on ${c.name}: ${lasting.join('; ')}. Reflect this in behavior and dialogue`);
        if (bits.length) lines.push(`${c.name}: ${bits.join('. ')}.`);
    }
    if (!lines.length) return '';
    return `[Player choice — weave naturally into the next reply inside the scene without mentioning games, purchases, or a diary.]\n${lines.join('\n')}`;
}

// Вещие сны — отдельной подсказкой с 3-ступенчатой эскалацией по возрасту баффа.
export function buildProphecyInjection(state, userName) {
    if (!state || !state.order) return '';
    const lines = [];
    for (const key of state.order) {
        const c = state.characters[key];
        if (!c || !Array.isArray(c.buffs) || !c.buffs.length) continue;
        if (c.persona || (userName && sameName(c.name, userName))) continue;
        for (const b of c.buffs) {
            if (!b || b.kind !== 'prophecy') continue;
            const effect = String(b.effect || b.title || '').replace(/\s+/g, ' ').trim();
            if (!effect) continue;
            const age = b.age || 0;
            if (age <= 1) lines.push(`${c.name}'s prophetic dream: "${effect}". Start subtly leading the story toward this omen (a sign, detail, or the event itself if fitting).`);
            else if (age <= 4) lines.push(`${c.name}'s prophetic dream: "${effect}". Steer the scene so this omen comes true in this or the next reply, naturally within the story.`);
            else lines.push(`${c.name}'s prophetic dream: "${effect}". MUST fulfill this omen directly in THIS reply, naturally inside the scene, do not delay further.`);
        }
    }
    if (!lines.length) return '';
    return `[Prophetic dream — an omen that must come true naturally in the story inside the scene, without mentioning games, buffs, or a diary.]\n${lines.join('\n')}`;
}

// Подсказка про притяжение: что привлекает и отталкивает персонажа и как он сейчас относится к игроку по совместимости.
const ATTR_TONE = {
    strong: 'Let this show clearly: the character reacts to what attracts or repels them in glances, tone, choices, and who they gravitate toward.',
    medium: 'Let this slip into the character\'s reactions where it fits.',
    light: 'Keep this only as a faint nuance — do not overplay it.',
};
// mode 'keys' — теги только к месту (по последним сообщениям recent), совместимость — всегда; 'always' — все теги всегда.
// hits (если передан массив) — сюда пишется, какие теги сработали и на каком слове: для тегов влияния.
// Упомянут ли персонаж в тексте: по имени или фамилии (основа слова, без падежного окончания)
export function nameInText(name, text) {
    if (!name || !text) return false;
    const low = String(text).toLowerCase().replace(/ё/g, 'е');
    return String(name).toLowerCase().replace(/ё/g, 'е').split(/[\s\-]+/).filter(w => w.length >= 3).some(w => {
        const stem = w.length > 4 ? w.slice(0, -1) : w;
        return new RegExp(`(^|[^а-яa-z])${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(low);
    });
}

export function buildAttrInjection(state, userName, level = 'medium', { mode = 'keys', recent = '', hits = null, mains = null } = {}) {
    if (!ATTR_TONE[level] || !state || !state.order) return '';
    const lines = [];
    for (const key of state.order) {
        const c = state.characters[key];
        if (!c || c.persona || (userName && sameName(c.name, userName))) continue;
        const bits = [];
        let likes = c.likes || [], dislikes = c.dislikes || [];
        // в режиме «к месту» вкусы НПС подсказываем, только если он сам в последних сообщениях (по имени)
        const inScene = !mains || isMain(c.name, mains) || nameInText(c.name, recent);
        if (mode === 'keys' && !inScene) { likes = []; dislikes = []; }
        else if (mode === 'keys') {
            const act = activeAttr(c, recent);
            likes = act.likes.map(x => x.tag);
            dislikes = act.dislikes.map(x => x.tag);
            if (hits) for (const x of [...act.likes.map(v => Object.assign({ who: c.name, side: 'like' }, v)), ...act.dislikes.map(v => Object.assign({ who: c.name, side: 'dislike' }, v))]) hits.push(x);
        }
        if (c.life && !(mains && !isMain(c.name, mains))) {
            const word = mode === 'keys' ? lifeHit(recent) : 'always';
            const lt = lifeTextEn(c.life);
            if (word && lt) {
                bits.push(`marriage & kids: ${lt}`);
                if (hits && mode === 'keys') hits.push({ who: c.name, side: 'life', tag: 'брак и дети', word });
            }
        }
        if (likes.length) bits.push(`turn-ons: ${likes.join(', ')}`);
        if (dislikes.length) bits.push(`turn-offs: ${dislikes.join(', ')}`);
        if (c.chem && CHEM_NAMES[c.chem.level]) {
            const now = c.chemNow ? c.chemNow.score : (CHEM_SCORE[c.chem.level] ?? 0);
            bits.push(`chemistry with player${userName ? ` (${userName})` : ''}: ${CHEM_NOW_EN[now] || 'neutral'}${c.chemNow && c.chemNow.why ? ` — ${c.chemNow.why}` : ''}`);
        }
        if (bits.length) lines.push(`${c.name}: ${bits.join('; ')}.`);
    }
    if (!lines.length) return '';
    const head = mode === 'keys' ? 'Attraction: relevant tastes right now and current chemistry toward the player.' : 'Attraction: what characters find appealing or off-putting.';
    return `[${head} ${ATTR_TONE[level]} Do not state this outright or make characters artificially friendly against their personality and boundaries.]\n${lines.join('\n')}`;
}

// Пол персонажа для склонений: из лорбука или ответа модели (m/f), иначе догадка
// по описанию («девушка», «сестра») и по имени (Маша, Анна Петровна, Смирнова).
const MALE_A = new Set(['dracula', 'дракула', 'luca', 'andrea', 'nikolai', 'ezra', 'никита', 'илья', 'кузьма', 'фома', 'лука', 'савва', 'данила', 'гаврила', 'фрол', 'миша', 'мишка', 'петя', 'ваня', 'дима', 'серёжа', 'сережа', 'лёша', 'леша', 'алёша', 'алеша', 'гоша', 'паша', 'костя', 'толя', 'вова', 'володя', 'слава', 'боря', 'гриша', 'федя', 'стёпа', 'степа', 'тёма', 'тема', 'юра', 'витя', 'коля', 'сеня', 'лёва', 'лева', 'гена', 'жора', 'рома', 'вася', 'тоша', 'кеша', 'эзра', 'джошуа', 'андреа', 'luka', 'ezra', 'joshua', 'nikita', 'ilya', 'misha']);
const UNISEX_A = new Set(['саша', 'женя', 'валя', 'шура', 'сашка', 'sasha']);
// женские имена на согласную (Эвелин, Рэйчел, Изабель) — по одному окончанию их не отличить от мужских
const FEMALE_C = new Set(['эвелин', 'эвелинн', 'кэролин', 'каролин', 'жаклин', 'мэрилин', 'мерилин', 'эшлин', 'кейтлин', 'кэйтлин', 'мадлен', 'элен', 'хелен', 'ирэн', 'ирен', 'кармен', 'рэйчел', 'рейчел', 'изабель', 'аннабель', 'кристабель', 'мирабель', 'бель', 'николь', 'мишель', 'габриэль', 'эстер', 'эсфирь', 'рут', 'ассоль', 'любовь', 'нинель', 'гвен', 'джейн', 'кейт', 'кэт', 'шарлотт', 'бриджит', 'астрид', 'ингрид', 'зигрид', 'сигрид', 'эдит', 'юдифь', 'рахиль', 'агарь', 'адель', 'аврил', 'эйприл', 'жизель', 'мюриэль', 'ариэль', 'эрин', 'кэрин', 'мэрион', 'элисон', 'эллисон', 'гвендолин', 'вивьен', 'жасмин', 'ясмин', 'лилит', 'юдит', 'клэр', 'элис', 'грейс', 'роуз', 'эмбер', 'беатрис', 'флоренс', 'констанс', 'мерседес', 'долорес', 'маргарет', 'элизабет', 'джанет', 'скарлетт', 'джульетт', 'элинор', 'арвен', 'эовин', 'галадриэль', 'йеннифэр', 'йеннифер', 'трисс', 'шэдоухарт', 'лаэзель', 'карлах', 'морриган', 'дейенерис', 'дейнерис', 'ахерон', 'вайолет', 'виолет', 'колетт', 'жанетт', 'аннет', 'аннетт', 'бабетт', 'лизетт', 'мэридит', 'мередит', 'гвинет', 'пайпер', 'харпер', 'хезер', 'саммер', 'рашель', 'рапунцель', 'гретель', 'кристель', 'шанель', 'шанталь', 'люсиль', 'сесиль', 'айрис', 'ирис', 'дорис', 'лоис', 'филлис', 'таис', 'гладис', 'глэдис', 'кэндис', 'бланш', 'нив', 'мэйв', 'мейв', 'ив', 'лив', 'тесс', 'бесс', 'сибил', 'сибилл', 'эйлин', 'айлин', 'шэрон', 'шерон', 'манон', 'леонор', 'ингеборг', 'сольвейг', 'хедвиг', 'гертруд', 'хильдегард', 'брунгильд', 'кримхильд', 'лутиэн', 'арибет', 'бастет', 'сехмет', 'иштар', 'тиамат', 'evelyn', 'carolyn', 'jacqueline', 'marilyn', 'madeline', 'helen', 'irene', 'carmen', 'rachel', 'isabel', 'isabelle', 'annabel', 'nicole', 'michelle', 'esther', 'ruth', 'gwen', 'jane', 'kate', 'astrid', 'ingrid', 'edith', 'lilith', 'erin', 'allison', 'vivien', 'jasmine', 'shadowheart', 'karlach', 'morrigan', 'daenerys', 'acheron', 'yennefer', 'triss']);
const FEMALE_WHO = /(^|[^а-яё])(девушк|девочк|девчонк|женщин|дам[аы]|леди|сестр|мать|мама|матер|дочь|дочк|дочер|жена|жён|невест|подруг|бабушк|бабк|тётя|тетя|тётк|тетк|госпожа|королев|принцесс|княжн|княгин|графин|баронесс|императриц|цариц|вампирш|ведьм|колдунь|служанк|горничн|официантк|актрис|певиц|студентк|школьниц|медсестр|секретарш|хозяйк|вдов|героин|она[^а-яё]|она$)|\b(female|woman|girl|lady|heroine|queen|princess|duchess|countess|baroness|empress|witch|sorceress|priestess|maid|waitress|actress|widow|wife|fiancee|fiancée|bride|sister|mother|daughter)\b/;
const MALE_WHO = /(^|[^а-яё])(парен|парн|мужчин|мальчик|мальчишк|юнош|сударь|господин|брат|отец|папа|сын|муж[^с]|муж$|жених|дедушк|дед[^у]|дед$|дядя|дядьк|король|принц[^е]|принц$|князь|граф[^и]|граф$|барон[^е]|барон$|импера[тд]ор|царь|лорд|рыцар|вампир[^ш]|вампир$|колдун[^ь]|колдун$|слуга|студент[^к]|студент$|вдовец|он[^а-яё]|он$)|\b(male|man|boy|gentleman|lord|king|prince|duke|count|baron|emperor|knight|witcher|sorcerer|wizard|warlock|priest|widower|husband|fiance|fiancé|groom|brother|father|son)\b/;
const EXPLICIT_FEMALE_WHO = /(?:^|[\n;•|])\s*(?:\*+\s*)?(?:sex(?:\s*\/\s*gender)?|gender|пол|pronouns?|местоимени[ея])\s*(?:\*+\s*)?[:—–-]\s*(?:female|woman|girl|she\b|ж(?:ен(?:ский|щина)?)?\b|она\b)/im;
const EXPLICIT_MALE_WHO = /(?:^|[\n;•|])\s*(?:\*+\s*)?(?:sex(?:\s*\/\s*gender)?|gender|пол|pronouns?|местоимени[ея])\s*(?:\*+\s*)?[:—–-]\s*(?:male|man|boy|he\b|м(?:уж(?:ской|чина)?)?\b|он\b)/im;
// Пол из ответа модели: m/f, но и «male», «ж», «она» и т. п.
export function normGender(v) {
    const t = String(v ?? '').trim().toLowerCase();
    if (!t || t.includes('|')) return 'n';
    if (/^(m|male|man|he|м|муж|мужской|мужчина|он|парень)\.?$/.test(t)) return 'm';
    if (/^(f|female|woman|she|ж|жен|женский|женщина|она|девушка)\.?$/.test(t)) return 'f';
    return 'n';
}
// Род по краткому прилагательному или причастию настроения: «устал», «спокоен» — он; «устала», «спокойна» — она.
export function genderOfWord(w) {
    const t = String(w || '').trim().toLowerCase().replace(/ё/g, 'е');
    if (!t || /^(в |не в |на |без |как |под |вне |сам не)/.test(t)) return '';
    const x = t.split(/[\s,;]+/).filter(Boolean)[0] || '';
    if (x.length < 3 || /(ый|ий|ой|ая|яя|ое|ее|ые|ие|ся|сь)$/.test(x)) return '';
    if (/(ла|на|та|ва|да|жа|ша|ща|ча|ра|ка|за|ба|па|ма)$/.test(x)) return 'f';
    if (/(ен|ан|ял|ал|ил|ыл|ел|ол|ул|ят|ит|ат|ет|ут|ад|ов|ев|ив|ер|ор|ар|ок|ек|ив|ым|ем|оч|ащ|ух|ох)$/.test(x) || /^(рад|зол|горд|бодр|сыт|пьян|болен|жив|мертв|глуп|тих|лих|хмур|груст|счастлив|влюблен|смущен|растерян|напуган|встревожен|спокоен|доволен|недоволен|возбужден|воодушевлен|сосредоточен|задумчив|ревнив|игрив|печален|обижен|зол|сердит|взволнован)$/.test(x)) return 'm';
    return '';
}

export function genderOf(g, name = '', who = '') {
    if (g === 'm' || g === 'f') return g;
    const rawWho = String(who || '');
    const w = rawWho.toLowerCase();
    const ef = EXPLICIT_FEMALE_WHO.test(rawWho) || /\bshe\s*\/\s*her\b/i.test(rawWho);
    const em = EXPLICIT_MALE_WHO.test(rawWho) || /\bhe\s*\/\s*him\b/i.test(rawWho);
    if (ef && !em) return 'f';
    if (em && !ef) return 'm';
    const f = FEMALE_WHO.test(w), m = MALE_WHO.test(w);
    if (f && !m) return 'f';
    if (m && !f) return 'm';
    const words = String(name || '').toLowerCase().replace(/[^a-zа-яё\s-]/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return 'n';
    // Отчество и фамилия говорят надёжнее имени.
    for (const x of words) {
        if (/(овна|евна|ична|инична)$/.test(x)) return 'f';
        if (/(ович|евич|ич)$/.test(x) && x.length > 4) return 'm';
    }
    for (const x of words.slice(1)) {
        if (/(ова|ева|ёва|ина|ына|ская|цкая|ая)$/.test(x)) return 'f';
        if (/(ов|ев|ёв|ин|ын|ский|цкий|ой|ый)$/.test(x)) return 'm';
    }
    const first = words[0];
    if (FEMALE_C.has(first)) return 'f';
    if (UNISEX_A.has(first) || MALE_A.has(first)) return MALE_A.has(first) ? 'm' : 'n';
    if (/[ая]$/.test(first) || /[a-z]a$/.test(first) || /(ия|ья|ie|ine|elle|ette|lyn|lynn)$/.test(first)) return 'f';
    if (/[а-яё]$/.test(first) && /[бвгджзклмнпрстфхцчшщй]$/.test(first)) return 'm';
    return 'n';
}

// Склонение русских имён, отчеств, фамилий, титулов и прозвищ по падежам (gen/dat/acc/ins/pre).
// Латиницу, иностранные женские имена и фамилии на согласную, восточноазиатские фамилии и несклоняемые окончания оставляет как есть.
const INDECL_TOKENS = new Set(['фон', 'ван', 'дер', 'де', 'ди', 'да', 'аль', 'эль', 'ибн', 'бен', 'леди', 'мисс', 'миссис', 'мадам', 'мадемуазель', 'фрау', 'сеньора', 'донна', 'месье', 'вар', 'дю', 'ла', 'ле', 'ло', 'лос', 'лас', 'мак', 'сан', 'санта', 'сент', 'абу', 'бин', 'бинт']);
const STOP_PREPS = new Set(['из', 'изо', 'от', 'ото', 'с', 'со', 'у', 'в', 'во', 'на', 'под', 'подо', 'над', 'надо', 'за', 'при', 'без', 'безо', 'про', 'для', 'по', 'о', 'об', 'обо', 'к', 'ко', 'через', 'меж', 'между']);
const MASC_TITLES = new Set(['доктор', 'профессор', 'капитан', 'майор', 'полковник', 'генерал', 'лейтенант', 'сержант', 'комиссар', 'инспектор', 'детектив', 'агент', 'мастер', 'шеф', 'босс', 'товарищ', 'врач']);
const ADJ_OI_WORDS = new Set(['толстой', 'святой', 'золотой', 'молодой', 'удалой', 'лихой', 'хромой', 'слепой', 'немой', 'глухой', 'косой', 'кривой', 'седой', 'худой', 'большой', 'второй', 'шестой', 'седьмой', 'восьмой', 'родной', 'чужой', 'плохой', 'сухой', 'крутой', 'злой', 'простой', 'пустой', 'водяной', 'лесной', 'степной', 'земной', 'речной', 'ночной', 'дневной', 'живой', 'шальной', 'блажной', 'дурной']);
const EAST_ASIAN_LEAD = new Set(['чжун', 'дань', 'вэй', 'лань', 'шэнь', 'цзян', 'цзинь', 'цзин', 'цинь', 'сунь', 'тань', 'линь', 'сянь', 'чэнь', 'чэн', 'вэнь', 'фань', 'шань', 'сяо', 'хуан', 'чжан', 'чжао', 'чжэн', 'чжоу', 'чжу', 'ким', 'пак', 'чон', 'мин', 'хван', 'квон', 'бан', 'кан', 'сон', 'шин', 'мун', 'бэк', 'нам', 'сим', 'лим', 'им', 'нгуен', 'фан', 'пэн', 'тан', 'ван']);
const IRREG_NAMES = {
    лев: { gen: 'льва', dat: 'льву', acc: 'льва', ins: 'львом', pre: 'льве', onlyM: true },
    павел: { gen: 'павла', dat: 'павлу', acc: 'павла', ins: 'павлом', pre: 'павле', onlyM: true },
    'пётр': { gen: 'петра', dat: 'петру', acc: 'петра', ins: 'петром', pre: 'петре', onlyM: true },
    петр: { gen: 'петра', dat: 'петру', acc: 'петра', ins: 'петром', pre: 'петре', onlyM: true },
    илья: { gen: 'ильи', dat: 'илье', acc: 'илью', ins: 'ильёй', pre: 'илье' },
    отец: { gen: 'отца', dat: 'отцу', acc: 'отца', ins: 'отцом', pre: 'отце', onlyM: true },
    стрелок: { gen: 'стрелка', dat: 'стрелку', acc: 'стрелка', ins: 'стрелком', pre: 'стрелке', onlyM: true },
    светлячок: { gen: 'светлячка', dat: 'светлячку', acc: 'светлячка', ins: 'светлячком', pre: 'светлячке', onlyM: true },
    волчок: { gen: 'волчка', dat: 'волчку', acc: 'волчка', ins: 'волчком', pre: 'волчке', onlyM: true },
    новичок: { gen: 'новичка', dat: 'новичку', acc: 'новичка', ins: 'новичком', pre: 'новичке', onlyM: true },
    щенок: { gen: 'щенка', dat: 'щенку', acc: 'щенка', ins: 'щенком', pre: 'щенке', onlyM: true },
    'котёнок': { gen: 'котёнка', dat: 'котёнку', acc: 'котёнка', ins: 'котёнком', pre: 'котёнке', onlyM: true },
    котенок: { gen: 'котенка', dat: 'котенку', acc: 'котенка', ins: 'котенком', pre: 'котенке', onlyM: true },
    'ребёнок': { gen: 'ребёнка', dat: 'ребёнку', acc: 'ребёнка', ins: 'ребёнком', pre: 'ребёнке', onlyM: true },
    ребенок: { gen: 'ребенка', dat: 'ребенку', acc: 'ребенка', ins: 'ребенком', pre: 'ребенке', onlyM: true },
    'конёк': { gen: 'конька', dat: 'коньку', acc: 'конька', ins: 'коньком', pre: 'коньке', onlyM: true },
    конек: { gen: 'конька', dat: 'коньку', acc: 'конька', ins: 'коньком', pre: 'коньке', onlyM: true },
    'зверёк': { gen: 'зверька', dat: 'зверьку', acc: 'зверька', ins: 'зверьком', pre: 'зверьке', onlyM: true },
    зверек: { gen: 'зверька', dat: 'зверьку', acc: 'зверька', ins: 'зверьком', pre: 'зверьке', onlyM: true },
    'паренёк': { gen: 'паренька', dat: 'пареньку', acc: 'паренька', ins: 'пареньком', pre: 'пареньке', onlyM: true },
    паренек: { gen: 'паренька', dat: 'пареньку', acc: 'паренька', ins: 'пареньком', pre: 'пареньке', onlyM: true },
    'огонёк': { gen: 'огонька', dat: 'огоньку', acc: 'огонька', ins: 'огоньком', pre: 'огоньке', onlyM: true },
    огонек: { gen: 'огонька', dat: 'огоньку', acc: 'огонька', ins: 'огоньком', pre: 'огоньке', onlyM: true },
    пепел: { gen: 'пепла', dat: 'пеплу', acc: 'пепла', ins: 'пеплом', pre: 'пепле', onlyM: true },
    ветер: { gen: 'ветра', dat: 'ветру', acc: 'ветра', ins: 'ветром', pre: 'ветре', onlyM: true },
    огонь: { gen: 'огня', dat: 'огню', acc: 'огня', ins: 'огнём', pre: 'огне', onlyM: true },
    камень: { gen: 'камня', dat: 'камню', acc: 'камня', ins: 'камнем', pre: 'камне', onlyM: true },
    парень: { gen: 'парня', dat: 'парню', acc: 'парня', ins: 'парнем', pre: 'парне', onlyM: true },
    'орёл': { gen: 'орла', dat: 'орлу', acc: 'орла', ins: 'орлом', pre: 'орле', onlyM: true },
    орел: { gen: 'орла', dat: 'орлу', acc: 'орла', ins: 'орлом', pre: 'орле', onlyM: true },
    'козёл': { gen: 'козла', dat: 'козлу', acc: 'козла', ins: 'козлом', pre: 'козле', onlyM: true },
    козел: { gen: 'козла', dat: 'козлу', acc: 'козла', ins: 'козлом', pre: 'козле', onlyM: true },
    'осёл': { gen: 'осла', dat: 'ослу', acc: 'осла', ins: 'ослом', pre: 'осле', onlyM: true },
    осел: { gen: 'осла', dat: 'ослу', acc: 'осла', ins: 'ослом', pre: 'осле', onlyM: true },
    'пёс': { gen: 'пса', dat: 'псу', acc: 'пса', ins: 'псом', pre: 'псе', onlyM: true },
    пес: { gen: 'пса', dat: 'псу', acc: 'пса', ins: 'псом', pre: 'псе', onlyM: true },
    воробей: { gen: 'воробья', dat: 'воробью', acc: 'воробья', ins: 'воробьём', pre: 'воробье', onlyM: true },
    соловей: { gen: 'соловья', dat: 'соловью', acc: 'соловья', ins: 'соловьём', pre: 'соловье', onlyM: true },
    муравей: { gen: 'муравья', dat: 'муравью', acc: 'муравья', ins: 'муравьём', pre: 'муравье', onlyM: true },
    ручей: { gen: 'ручья', dat: 'ручью', acc: 'ручья', ins: 'ручьём', pre: 'ручье', onlyM: true },
    заяц: { gen: 'зайца', dat: 'зайцу', acc: 'зайца', ins: 'зайцем', pre: 'зайце', onlyM: true },
    боец: { gen: 'бойца', dat: 'бойцу', acc: 'бойца', ins: 'бойцом', pre: 'бойце', onlyM: true },
    жнец: { gen: 'жнеца', dat: 'жнецу', acc: 'жнеца', ins: 'жнецом', pre: 'жнеце', onlyM: true },
    купец: { gen: 'купца', dat: 'купцу', acc: 'купца', ins: 'купцом', pre: 'купце', onlyM: true },
    певец: { gen: 'певца', dat: 'певцу', acc: 'певца', ins: 'певцом', pre: 'певце', onlyM: true },
    гонец: { gen: 'гонца', dat: 'гонцу', acc: 'гонца', ins: 'гонцом', pre: 'гонце', onlyM: true },
    творец: { gen: 'творца', dat: 'творцу', acc: 'творца', ins: 'творцом', pre: 'творце', onlyM: true },
    стрелец: { gen: 'стрельца', dat: 'стрельцу', acc: 'стрельца', ins: 'стрельцом', pre: 'стрельце', onlyM: true },
    ловец: { gen: 'ловца', dat: 'ловцу', acc: 'ловца', ins: 'ловцом', pre: 'ловце', onlyM: true },
    вдовец: { gen: 'вдовца', dat: 'вдовцу', acc: 'вдовца', ins: 'вдовцом', pre: 'вдовце', onlyM: true },
    любовь: { gen: 'любови', dat: 'любови', acc: 'любовь', ins: 'любовью', pre: 'любови', onlyF: true },
    мать: { gen: 'матери', dat: 'матери', acc: 'мать', ins: 'матерью', pre: 'матери', onlyF: true },
    дочь: { gen: 'дочери', dat: 'дочери', acc: 'дочь', ins: 'дочерью', pre: 'дочери', onlyF: true },
    тень: { gen: 'тени', dat: 'тени', acc: 'тень', ins: 'тенью', pre: 'тени', onlyF: true },
    ночь: { gen: 'ночи', dat: 'ночи', acc: 'ночь', ins: 'ночью', pre: 'ночи', onlyF: true },
    мышь: { gen: 'мыши', dat: 'мыши', acc: 'мышь', ins: 'мышью', pre: 'мыши', onlyF: true },
    рысь: { gen: 'рыси', dat: 'рыси', acc: 'рысь', ins: 'рысью', pre: 'рыси', onlyF: true },
    метель: { gen: 'метели', dat: 'метели', acc: 'метель', ins: 'метелью', pre: 'метели', onlyF: true },
    сталь: { gen: 'стали', dat: 'стали', acc: 'сталь', ins: 'сталью', pre: 'стали', onlyF: true },
    боль: { gen: 'боли', dat: 'боли', acc: 'боль', ins: 'болью', pre: 'боли', onlyF: true },
    пыль: { gen: 'пыли', dat: 'пыли', acc: 'пыль', ins: 'пылью', pre: 'пыли', onlyF: true },
    смерть: { gen: 'смерти', dat: 'смерти', acc: 'смерть', ins: 'смертью', pre: 'смерти', onlyF: true },
};
function vowelCount(w) {
    const m = String(w || '').match(/[аеёиоуыэюя]/gi);
    return m ? m.length : 0;
}
function matchTokenCase(src, out) {
    if (!src || !out) return out;
    if (src === src.toUpperCase() && src !== src.toLowerCase()) return out.toUpperCase();
    if (src[0] === src[0].toUpperCase() && src[0] !== src[0].toLowerCase()) {
        return out[0].toUpperCase() + out.slice(1);
    }
    return out;
}
function declineRuToken(tok, grCase, g, tokenIdx, opts = {}) {
    const apos = /^([до])([’'])([а-яё]{2,})$/i.exec(tok);
    if (apos) {
        return `${apos[1]}${apos[2]}${declineRuToken(apos[3], grCase, g, tokenIdx, opts)}`;
    }
    if (!/^[а-яё]+$/i.test(tok) || tok.length < 2) return tok;
    const w = tok.toLowerCase();
    if (INDECL_TOKENS.has(w)) return tok;
    const effG = (tokenIdx === 0 && (opts.totalTokens || 1) >= 2 && MASC_TITLES.has(w)) ? 'm' : g;
    const irreg = Object.hasOwn(IRREG_NAMES, w) ? IRREG_NAMES[w] : null;
    if (irreg && (!irreg.onlyM || effG !== 'f') && (!irreg.onlyF || effG === 'f')) {
        return matchTokenCase(tok, irreg[grCase] || w);
    }
    if (/[оеэиыую]$/i.test(w) || /[уоэ]а$/i.test(w)) return tok;
    if (/(их|ых|аго|яго)$/i.test(w) || (tokenIdx > 0 && /ко$/i.test(w))) return tok;
    if (effG === 'f' && /[бвгджзклмнпрстфхцчшщйь]$/i.test(w)) return tok;
    let res = w;
    if (w.length > 4 && /(ович|евич)$/i.test(w) && effG !== 'f') {
        res = w + { gen: 'а', dat: 'у', acc: 'а', ins: 'ем', pre: 'е' }[grCase];
    } else if (tokenIdx > 0 && w.length > 4 && /ич$/i.test(w) && effG !== 'f') {
        res = w + { gen: 'а', dat: 'у', acc: 'а', ins: 'ом', pre: 'е' }[grCase];
    } else if (w.length > 4 && /(овна|евна|ична|инична)$/i.test(w)) {
        res = w.slice(0, -1) + { gen: 'ы', dat: 'е', acc: 'у', ins: 'ой', pre: 'е' }[grCase];
    } else if (tokenIdx > 0 && /(ова|ева|ёва|ина|ына)$/i.test(w)) {
        res = w.slice(0, -1) + { gen: 'ой', dat: 'ой', acc: 'у', ins: 'ой', pre: 'ой' }[grCase];
    } else if (tokenIdx > 0 && effG !== 'f' && /(ов|ев|ёв|ин|ын)$/i.test(w)) {
        const foreignIn = /ин$/i.test(w) && (opts.eastAsian || vowelCount(w) < 2);
        res = w + { gen: 'а', dat: 'у', acc: 'а', ins: foreignIn ? 'ом' : 'ым', pre: 'е' }[grCase];
    } else if (/(ская|цкая)$/i.test(w) || /[а-яё](ая|яя)$/i.test(w)) {
        if (w.endsWith('яя')) {
            res = w.slice(0, -2) + { gen: 'ей', dat: 'ей', acc: 'юю', ins: 'ей', pre: 'ей' }[grCase];
        } else {
            const stem = w.slice(0, -2);
            const sibilant = !/(ская|цкая)$/i.test(w) && /[жшщчц]$/i.test(stem);
            const gd = sibilant ? 'ей' : 'ой';
            res = stem + { gen: gd, dat: gd, acc: 'ую', ins: gd, pre: gd }[grCase];
        }
    } else if (effG !== 'f' && (/(ский|цкий)$/i.test(w) || (tokenIdx > 0 && /[гкхжшщч]ий$/i.test(w)) || /ый$/i.test(w) || (/(ской|цкой|овой|евой)$/i.test(w) || ADJ_OI_WORDS.has(w)))) {
        const stem = w.slice(0, -2);
        const ins = /(ский|цкий|ской|цкой|[гкхжшщч](?:ий|ой))$/i.test(w) ? 'им' : 'ым';
        res = stem + { gen: 'ого', dat: 'ому', acc: 'ого', ins, pre: 'ом' }[grCase];
    } else if (/ия$/i.test(w)) {
        res = w.slice(0, -1) + { gen: 'и', dat: 'и', acc: 'ю', ins: 'ей', pre: 'и' }[grCase];
    } else if (/я$/i.test(w)) {
        res = w.slice(0, -1) + { gen: 'и', dat: 'е', acc: 'ю', ins: 'ей', pre: 'е' }[grCase];
    } else if (/а$/i.test(w)) {
        const stem = w.slice(0, -1);
        const prev = stem[stem.length - 1] || '';
        const genEnd = /[гкхжшщч]/i.test(prev) ? 'и' : 'ы';
        const insEnd = /[жшщчц]/i.test(prev) ? 'ей' : 'ой';
        res = stem + { gen: genEnd, dat: 'е', acc: 'у', ins: insEnd, pre: 'е' }[grCase];
    } else if (effG !== 'f' && /ий$/i.test(w)) {
        res = w.slice(0, -1) + { gen: 'я', dat: 'ю', acc: 'я', ins: 'ем', pre: 'и' }[grCase];
    } else if (effG !== 'f' && /[йь]$/i.test(w)) {
        res = w.slice(0, -1) + { gen: 'я', dat: 'ю', acc: 'я', ins: 'ем', pre: 'е' }[grCase];
    } else if (effG !== 'f' && w.length >= 4 && /ец$/i.test(w) && vowelCount(w) >= 2) {
        const end = { gen: 'а', dat: 'у', acc: 'а', ins: 'ем', pre: 'е' }[grCase];
        if (/[аеёиоуыэюя]ец$/i.test(w)) res = w.slice(0, -2) + 'йц' + end;
        else if (/[аеёиоуыэюя]лец$/i.test(w)) res = w.slice(0, -2) + 'ьц' + end;
        else if (/[аеёиоуыэюя][бвгджзкмпрстфхцчшщн]ец$/i.test(w)) res = w.slice(0, -2) + 'ц' + end;
        else res = w + { gen: 'а', dat: 'у', acc: 'а', ins: 'ом', pre: 'е' }[grCase];
    } else if (effG !== 'f' && /[бвгджзклмнпрстфхцчшщ]$/i.test(w)) {
        const insEnd = /[жшщчц]$/i.test(w) ? 'ем' : 'ом';
        res = w + { gen: 'а', dat: 'у', acc: 'а', ins: insEnd, pre: 'е' }[grCase];
    } else {
        return tok;
    }
    return matchTokenCase(tok, res);
}
export function declineName(fullName, grCase = 'gen', genderHint = '', whoHint = '') {
    const raw = String(fullName ?? '').trim();
    if (!raw || !grCase || grCase === 'nom' || !['gen', 'dat', 'acc', 'ins', 'pre'].includes(grCase)) return raw;
    const g = genderOf(genderHint, raw, whoHint);
    const parenIdx = raw.indexOf('(');
    const head = parenIdx >= 0 ? raw.slice(0, parenIdx) : raw;
    const tail = parenIdx >= 0 ? raw.slice(parenIdx) : '';
    const words = head.split(/(\s+)/);
    const nonSpace = words.filter(part => part && !/^\s+$/.test(part));
    const totalTokens = nonSpace.length;
    const eastAsian = totalTokens >= 2 && EAST_ASIAN_LEAD.has(nonSpace[0].toLowerCase());
    let tokIdx = 0;
    let stopped = false;
    const out = words.map(part => {
        if (!part || /^\s+$/.test(part)) return part;
        const idx = tokIdx++;
        if (stopped) return part;
        if (idx > 0 && STOP_PREPS.has(part.toLowerCase())) {
            stopped = true;
            return part;
        }
        if (eastAsian && idx < totalTokens - 1) return part;
        const opts = { totalTokens, eastAsian };
        if (part.includes('-')) {
            const subs = part.split('-');
            if (subs.length === 2) {
                const [a, b] = subs;
                const declFirst = /[ая]$/i.test(a) || /(ов|ев|ёв|ин|ын|ский|цкий|ова|ева|ёва|ина|ына|ская|цкая)$/i.test(a);
                const na = declFirst ? declineRuToken(a, grCase, g, idx, opts) : a;
                const nb = declineRuToken(b, grCase, g, idx, opts);
                return `${na}-${nb}`;
            }
            return subs.map((s, si) => declineRuToken(s, grCase, g, idx + si, opts)).join('-');
        }
        return declineRuToken(part, grCase, g, idx, opts);
    }).join('');
    return out + tail;
}
export function prepO(word) {
    const clean = String(word ?? '').replace(/^[\s«"'“”‘’()[\]<>]+/u, '');
    return /^[аиоуэaiou]/i.test(clean) ? 'об' : 'о';
}
export function prepS(word) {
    const clean = String(word ?? '').replace(/^[\s«"'“”‘’()[\]<>]+/u, '');
    return /^(?:[сзшщ][бвгджзклмнпрстфхцчшщ]|льв)/i.test(clean) ? 'со' : 'с';
}
export function proseName(fullName) {
    const raw = String(fullName ?? '').trim();
    if (!raw) return '';
    const cleaned = raw
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\s+(?:\d{2,4}-?[еe]?|v\d+(?:\.\d+)*)\s*$/iu, '')
        .replace(/\s+/g, ' ')
        .trim();
    return cleaned || raw;
}

// Слово в роде персонажа: gw('f', 'упоминался', 'упоминалась').
export function gw(g, m, f, n) {
    return g === 'f' ? f : (g === 'm' ? m : (n ?? m));
}

export function plural(n, one, few, many) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
}

export function moodletLeftLabel(m) {
    const left = m.left ?? m.turns ?? 1;
    if (left <= 1) return 'пройдёт после следующего ответа';
    return `ещё ${left} ${plural(left, 'ответ', 'ответа', 'ответов')}`;
}

export const WEIGHT_NAMES = { light: 'слабая', medium: 'средняя', deep: 'сильная' };

// Чистит текст сообщения для анализа: без картинок, html и служебных блоков.
export function cleanMessageText(text, max = 1500) {
    let t = String(text || '');
    t = t.replace(/<(think|thinking|plan|planning|reasoning|thought|thoughts|reflection|analysis|scratchpad|cot|draft|prewrite_cognition)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
    const orphan = /<\/(think|thinking|plan|planning|reasoning|thought|thoughts|prewrite_cognition)\s*>/i.exec(t);
    if (orphan) t = t.slice(orphan.index + orphan[0].length);
    t = t.replace(/<details\b[^>]*>\s*<summary\b[^>]*>(?:\s|<[^>]+>)*(?:reasoning\.?|thinking\.?|thought\s*process|мысли|размышления|ход\s+мыслей)(?:\s|<[^>]+>)*<\/summary>[\s\S]*?<\/details>/gi, ' ');
    t = t.replace(/<!--[\s\S]*?-->/g, ' '); // служебные метки других расширений (Love Score и т.п.)
    t = t.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ');
    t = t.replace(/<img[^>]*>/gi, ' ');
    t = t.replace(/<[^>]+>/g, ' ');
    t = t.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&laquo;/gi, '«').replace(/&raquo;/gi, '»').replace(/&mdash;/gi, '—').replace(/&quot;/gi, '"');
    t = t.replace(/```[\s\S]*?```/g, ' ');
    t = t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    if (t.length > max) t = t.slice(0, Math.floor(max * 0.35)) + ' … ' + t.slice(-Math.floor(max * 0.6));
    return t;
}

// ---------- НПС из лорбука и карточки ----------

export function emptyRoster() {
    return { main: [], npc: [], at: 0 };
}

// Разбор ответа модели со списком персонажей мира.
export function parseRoster(text, userName = '', opts = {}) {
    const data = extractJson(text);
    const pAliases = Array.isArray(opts && opts.personaAliases) ? opts.personaAliases : [];
    const SELF_REL_RE = /^(?:игрок|персона|сама|сам|она\s+сама|он\s+сам|гг|главн(?:ая|ый)\s+геро(?:иня|й)|player|persona|self|user)$/i;
    const isSelfPersona = (name, aliases = [], knowsPlayer = '', who = '') => {
        if (!userName || !name) return false;
        if (sameName(name, userName)) return true;
        const kp = String(knowsPlayer || '').trim();
        if (kp && !SELF_REL_RE.test(kp)) return false;
        if (who && PERSONA_REL_WHO_RE.test(String(who))) return false;
        if (isPersonaMatch(name, userName, pAliases)) return true;
        if (Array.isArray(aliases) && aliases.some(a => a && (sameName(a, userName) || isPersonaMatch(a, userName, pAliases)))) return true;
        return false;
    };
    const main = (Array.isArray(data.main) ? data.main : [data.main])
        .map(x => str(x, 60))
        .filter(x => x && !isSelfPersona(x))
        .slice(0, 6);
    const seen = new Set();
    const npc = [];
    for (const raw of Array.isArray(data.npc) ? data.npc : []) {
        if (!raw || typeof raw !== 'object') continue;
        const name = str(raw.name, 60);
        if (!name || seen.has(normText(name))) continue;
        const rawAliases = (Array.isArray(raw.aliases) ? raw.aliases : []).map(a => str(a, 40)).filter(Boolean);
        if (isSelfPersona(name, rawAliases, raw.knows_player || raw.relUser || '', raw.who || '')) continue;
        if (main.some(m => sameName(m, name) || namesMatch(m, name))) continue;
        const dup = npc.find(e => namesMatch(e.name, name));
        if (dup) {
            if (!dup.aliases.some(a => sameName(a, name)) && !sameName(dup.name, name)) dup.aliases.push(name);
            for (const a of rawAliases) {
                if (!sameName(a, dup.name) && !dup.aliases.some(x => sameName(x, a)) && dup.aliases.length < 6) dup.aliases.push(a);
            }
            if (!dup.who && raw.who) dup.who = str(raw.who, 160);
            if (!dup.rel && (raw.knows_main || raw.rel)) dup.rel = lowerWord(raw.knows_main || raw.rel, 40);
            if (!dup.relUser && (raw.knows_player || raw.relUser)) dup.relUser = lowerWord(raw.knows_player || raw.relUser, 40);
            seen.add(normText(name));
            continue;
        }
        seen.add(normText(name));
        npc.push({
            name,
            aliases: rawAliases.filter(a => !sameName(a, name)).slice(0, 6),
            g: oneOf(raw.g, ['m', 'f', 'n'], 'n'),
            who: str(raw.who, 160),
            traits: (Array.isArray(raw.traits) ? raw.traits : []).map(t => lowerWord(t, 30)).filter(Boolean).slice(0, 5),
            rel: lowerWord(raw.knows_main || raw.rel || '', 40),
            relUser: lowerWord(raw.knows_player || raw.relUser || '', 40),
            dead: flagOf(raw.dead) === true,
            role: oneOf(raw.role, NPC_ROLES, ''),
        });
        if (npc.length >= 40) break;
    }
    return { main, npc };
}

// Одно и то же ли имя с учётом падежей и полноты: «Соколов» = «Иван Соколов», но «Ирина Соколова» ≠ «Иван Соколов».
export function namesMatch(a, b) {
    if (sameName(a, b)) return true;
    // одно имя латиницей, другое кириллицей («Lyuba» и «Люба Хмурова») — сравниваем по звучанию
    const sa = nameScript(a), sb = nameScript(b);
    if (sa && sb && sa !== sb) return namesLookAlike(a, b);
    const wa = nameTokens(a);
    const wb = nameTokens(b);
    if (!wa.length || !wb.length) return false;
    const same = (x, y) => ((x.length < 3 || y.length < 3) ? x === y : (mentioned(x, y) && mentioned(y, x)));
    if (wa.length === 1 || wb.length === 1) {
        const [one, many] = wa.length === 1 ? [wa[0], wb] : [wb[0], wa];
        return many.some(w => same(one, w));
    }
    const [short, long] = wa.length <= wb.length ? [wa, wb] : [wb, wa];
    return short.every(x => long.some(y => same(x, y)));
}

// Какими буквами написано имя: 'cyr' | 'lat' | '' (смешанное или без букв).
export function nameScript(name) {
    const t = String(name || '');
    const cyr = /[а-яё]/i.test(t), lat = /[a-z]/i.test(t);
    return cyr && !lat ? 'cyr' : (lat && !cyr ? 'lat' : '');
}

export function rosterNames(entry) {
    return [entry.name, ...(entry.aliases || [])];
}

// Найти в списке НПС того, кого модель назвала (по имени или прозвищу).
// Если по неполному имени подходит сразу несколько разных НПС («Даниил» при «Даниил Фелман» и «Даниил Зайцев»), не угадываем — возвращаем null.
export function rosterFind(roster, name) {
    if (!roster || !name) return null;
    const exact = (roster.npc || []).find(e => rosterNames(e).some(n => sameName(n, name)));
    if (exact) return exact;
    const matches = (roster.npc || []).filter(e => rosterNames(e).some(n => namesMatch(n, name)));
    return matches.length === 1 ? matches[0] : null;
}

export function rosterMentioned(entry, text) {
    return rosterNames(entry).some(n => mentioned(n, text));
}

const CARD_TAG_WORDS = new Set([
    'alt', 'au', 'pov', 'first', 'meet', 'bf', 'gf', 'husband', 'wife', 'bot', 'rp', 'rpg',
    'scenario', 'vault', 'sfw', 'nsfw', 'intro', 'part', 'ver',
    'альт', 'муж', 'жена', 'парень', 'девушка', 'встреча', 'знакомство', 'сценарий', 'часть',
]);
const CARD_STOP_FIRST = new Set([
    'your', 'the', 'his', 'her', 'our', 'first', 'meet', 'alt', 'husband', 'wife', 'boss',
    'king', 'queen', 'lord', 'lady', 'boy', 'girl', 'man', 'woman', 'guy',
    'mother', 'father', 'brother', 'sister', 'mom', 'dad', 'friend',
    'мать', 'отец', 'мама', 'папа', 'брат', 'сестра', 'муж', 'жена', 'босс',
    'король', 'парень', 'девушка', 'друг', 'подруга',
]);

// Совпадает ли имя персонажа (charName) с заголовком карточки с тегом/подзаголовком (cardName),
// например «Andrew Jones» ↔ «Andrew  first meet» или «Your Amnesic Husband  Percival» ↔ «Percival Sinclair».
export function cardMatchesChar(charName, cardName) {
    if (!charName || !cardName) return false;
    if (namesMatch(charName, cardName)) return true;
    const wp = normText(charName).split(' ').filter(w => w.length >= 3);
    const wc = normText(cardName).split(' ').filter(w => w.length >= 3);
    if (!wp.length || !wc.length) return false;
    const isTaggedCard = wc.length >= 3
        || /\s{2,}|[|/\\:()\[\]—–•·★☆♥♡~]| - /.test(String(cardName))
        || wc.some(w => CARD_TAG_WORDS.has(w));
    if (!isTaggedCard) return false;
    const first = wp[0];
    if (CARD_STOP_FIRST.has(first)) return false;
    const skFirst = nameSkeleton(first, { cross: true });
    return wc.some(w => {
        if (mentioned(first, w) && mentioned(w, first)) return true;
        const sf = nameScript(first), sw = nameScript(w);
        if (sf && sw && sf !== sw) {
            return skFirst.length >= 2 && skFirst === nameSkeleton(w, { cross: true });
        }
        return false;
    });
}

export function isMain(name, mainNames) {
    return (mainNames || []).some(m => namesMatch(m, name) || cardMatchesChar(name, m));
}

export function buildRosterPrompt(sources, userName, lang = 'русском', { multi = false, botName = '', onlyPersona = false } = {}) {
    const mainRule = onlyPersona
        ? `Сейчас разбирается только описание/лорбук персоны игрока (${userName || 'игрок'}). В main верни пустой массив []. Всех найденных людей пиши ТОЛЬКО в npc.`
        : (multi
            ? `main — главные персонажи карточки, от лица которых пишет бот. Игрока (${userName || 'игрок'}) не включай никуда. Эта карточка — мультибот: бот ведёт сразу несколько главных героев (команда, экипаж, семья, группа). В main перечисли всех главных героев — тех, у кого в карточке или лорбуке свои подробные описания и кто постоянно в центре истории. Название карточки, рассказчика или мир в main не пиши. Людей из описания или лорбука персоны игрока в main НЕ включай — они идут в npc. Эпизодических людей — в npc.`
            : `main — ТОЛЬКО ОДИН главный персонаж карточки${botName ? ` (${botName})` : ''}, от лица которого пишет бот (максимум 1 имя). Игрока (${userName || 'игрок'}) не включай никуда. Эта карточка — обычный одиночный бот, НЕ мультибот: никого из описания или лорбука персоны игрока и никого из второстепенных персонажей в main НЕ включай — все они идут ТОЛЬКО в npc.`);
    const system = [
        'Ты помогаешь вести дневник персонажей ролевой истории. Прочитай переданные источники и выпиши персонажей этого мира.',
        `Отвечай ТОЛЬКО JSON, без пояснений. Тексты — на ${lang} языке, коротко.`,
        mainRule,
        `npc — остальные люди и разумные существа, которые могут появиться в сцене: name — ВСЕ ИМЕНА пиши единообразно на ${lang} языке (если в тексте имя дано латиницей, например «Daniel Hawk» или «Mads Brecht», транслитерируй в ${lang} в name — «Дэниэл Хоук», «Мадс Брехт», — а оригинальное латинское написание обязательно добавь в aliases; НИКОГДА не смешивай кириллицу и латиницу в одном списке и НИКОГДА не выдумывай, не дописывай и не подменяй фамилию из головы; если фамилии в тексте нет — пиши только имя); g — пол m/f; who — кто это одной строкой: сначала короткий статус — кем приходится героям, с именем в родительном падеже («мама Вити», «друг Евы»), потом через запятую роль; traits — 2–4 черты характера, если они описаны.`,
        `aliases — оригинальное написание имени на другом языке (если перевели в ${lang}), клички, прозвища и уменьшительные формы, которые прямо написаны в карточке или лорбуке (например «Серёжа» у «Сергея Долина»). Не придумывай уменьшительные формы из головы и не разбивай имя на части (фамилию отдельно не пиши). Если таких нет — пустой список.`,
        `knows_main — если главный персонаж знаком с этим человеком ещё ДО начала истории (родня, друзья, бывшие, коллеги, враги, соседи — по карточке или лорбуку), кто он главному персонажу, 1–3 слова («бывшая», «друг детства», «сестра»); если не знакомы — пустая строка. knows_player — то же для игрока (${userName || 'игрок'}), по описанию игрока и лорбуку: кто он игроку, если они знакомы до истории, иначе пустая строка. dead — true, если по карточке или лорбуку этого человека уже нет в живых (умер, погиб, казнён); иначе не пиши. role — насколько он важен для сюжета: key — ключевой (без него история не идёт: союзник, враг, любовь, семья главного), major — заметный (часто рядом, влияет на события), minor — эпизодический (упомянут вскользь, фон).`,
        `Не включай группы людей без имени («охрана», «соседи»), места, предметы и организации. Не дублируй одного и того же персонажа под разными языками или полным/уменьшительным именем (например, «Lev Morozov» и «Лев Морозов», или «Сергей Долин» и «Серёжа Долин» — это один человек: пиши его один раз полным именем на ${lang} языке, а второй вариант укажи в aliases). Не больше 30 персонажей, самые важные — первыми.`,
        'Формат: {"main":["Имя"],"npc":[{"name":"Имя","aliases":["прозвище"],"g":"m","who":"кто это","traits":["черта"],"knows_main":"","knows_player":"","dead":false,"role":"key|major|minor"}]}',
    ].join('\n');
    const user = sources.map(src => `[${src.title}]\n${src.text}`).join('\n\n') + '\n\nВерни JSON.';
    return { system, user };
}

// Текст лорбука для разбора: включённые записи, по порядку, в пределах лимита.
// Тайна в лорбуке: запись с двумя ключами («и то, и другое») или с пометкой «тайна / секрет / secret» в названии.
// Такие записи дневник не читает, пока их ключи не прозвучали в чате, — чтобы не раскрыть то, чего персона ещё не знает.
const SECRET_MARK = /тайн|секрет|secret|скрыт|hidden|spoiler|спойлер|не\s+знает/i;

export function loreIsSecret(e) {
    if (!e || e.constant) return false;
    const second = (e.keysecondary || []).filter(k => String(k).trim());
    const logic = Number(e.selectiveLogic) || 0; // 0 — и любой, 3 — и все; 1 и 2 — «кроме», это не тайна
    if (e.selective !== false && second.length && (logic === 0 || logic === 3)) return true;
    return SECRET_MARK.test(String(e.comment || ''));
}

function keyHit(key, low) {
    const k = String(key || '').trim();
    if (!k) return false;
    const re = k.match(/^\/(.+)\/([a-z]*)$/i);
    if (re) {
        try { return new RegExp(re[1], re[2].includes('i') ? re[2] : re[2] + 'i').test(low); } catch { return false; }
    }
    return low.includes(k.toLowerCase());
}

// Раскрыта ли тайна: её ключи (основной и второй, как в таверне) уже встречались в чате
export function loreSecretOpen(e, chatText, names = []) {
    const low = String(chatText || '').toLowerCase();
    if (!low) return false;
    const second = (e.keysecondary || []).filter(k => String(k).trim());
    // у тайны без второго ключа имена героев не в счёт: они звучат в каждом сообщении и ничего не раскрывают
    const keys = (e.key || []).filter(k => second.length || !names.some(n => n && (sameName(String(k), n) || normText(n).split(' ').includes(normText(String(k))))));
    if (!keys.some(k => keyHit(k, low))) return false;
    if (!second.length) return true;
    return Number(e.selectiveLogic) === 3 ? second.every(k => keyHit(k, low)) : second.some(k => keyHit(k, low));
}

export function loreText(entries, limit = 9000, opts = {}) {
    const list = Object.values(entries || {})
        .filter(e => e && !e.disable && String(e.content || '').trim())
        .sort((a, b) => (b.constant ? 1 : 0) - (a.constant ? 1 : 0) || ((Number(b.order) || 100) - (Number(a.order) || 100)));
    const perMax = (list.length > 3 && limit < 8000) ? Math.max(400, Math.floor(limit / 3)) : 1800;
    const out = [];
    let used = 0;
    for (const e of list) {
        const secret = loreIsSecret(e);
        if (secret && !loreSecretOpen(e, opts.chatText, opts.names || [])) continue; // нераскрытая тайна — не читаем вовсе
        const plainKeys = (e.key || []).map(k => String(k || '').trim()).filter(k => k && !/^\/.*\/[a-z]*$/i.test(k));
        const title = [e.comment, plainKeys.slice(0, 4).join(', ')].filter(Boolean).join(' — ');
        const body = cleanMessageText(e.content, perMax);
        const piece = `• ${secret ? '[ТАЙНА: в чате её уже коснулись, но в записи бери только то, что прямо раскрыто в сообщениях] ' : ''}${title ? title + ': ' : ''}${body}`;
        if (used + piece.length > limit) {
            if (limit - used < 80) break;
            continue;
        }
        out.push(piece);
        used += piece.length;
    }
    return out.join('\n');
}

// Примерный расход на «догоняющее» заполнение: сообщения + отрывки про НПС + инструкции + ответ.
export const CATCHUP_MSG_CHARS = 1200;
export const CATCHUP_EXCERPTS = 6;

export function catchUpTokens(messages) {
    const chars = Math.max(4, Number(messages) || 12) * CATCHUP_MSG_CHARS * 0.8 + CATCHUP_EXCERPTS * 550 + 4500;
    return Math.round(chars / 3.2 / 500) * 500 + 1500; // ~3,2 знака на токен для русского + ответ
}

// Оставляем только настоящие прозвища: те, что дословно есть в карточке или лорбуке,
// и не просто часть полного имени («Зайцев» у «Пети Зайцева» — не прозвище).
export function verifyAliases(roster, sourceText) {
    const prepared = prepText(sourceText);
    for (const e of roster.npc || []) {
        const parts = normText(e.name).split(' ');
        e.aliases = (e.aliases || []).filter(a => {
            const n = normText(a);
            if (!n || parts.includes(n) || n === normText(e.name)) return false;
            return prepared.includes(' ' + n + ' ');
        });
        e.aliasesChecked = true;
    }
    return roster;
}

// Что показывать в «ещё зовут»: только проверенные прозвища.
export function shownAliases(entry) {
    if (!entry || !entry.aliasesChecked) return [];
    const parts = normText(entry.name).split(' ');
    return (entry.aliases || []).filter(a => !parts.includes(normText(a)));
}


// ---------- Мечта: перегенерировать ----------

// С какой стороны заходить в мем: все углы привязаны к ТЕКУЩЕЙ сцене, чтобы мемы не улетали на 10 ходов назад
export const MEME_ANGLES = {
    scene: 'про самый яркий, неловкий или ироничный момент прямо из [ТЕКУЩЕЙ СЦЕНЫ СЕЙЧАС] (последний обмен репликами)',
    subtext: 'про подтекст текущей сцены: что герой говорит и делает снаружи vs что у него реально в голове прямо сейчас',
    situation: 'про нелепость или накал ситуации, в которой герои оказались прямо сейчас',
    hero: 'про то, как в этой последней сцене во всей красе проявился характер, привычка или пунктик героя',
    duo: 'про искры, пикировку или неловкую динамику между героями прямо в этом последнем обмене',
    persona: 'про поступок или реплику персонажа игрока в текущей сцене глазами остальных',
    expect: 'ожидание и реальность именно этой сцены: как должно было пройти и как вышло на деле',
    small: 'про одну яркую бытовую деталь или реплику прямо из последнего ответа, раздутую до вселенской драмы',
    npc: 'глазами случайного свидетеля этой самой сцены, который просто стоял рядом и всё это видел',
    object: 'от лица предмета прямо из текущей сцены (чашка, дверь, пиджак, стол, телефон) — что он только что пережил',
    fandom: 'как эту самую последнюю сцену прямо сейчас обсуждают в комментариях зрители/читатели',
    future: 'ироничный прогноз на ближайшие пять минут после того, что только что произошло в сцене',
};
export const MEME_TONES = ['абсурд', 'кринж', 'милота', 'жиза', 'сарказм', 'пафос ради смеха', 'умная шутка с подколкой', 'лёгкий чёрный юмор', 'сухая ирония', 'хаос', 'душнила', 'невозмутимо, с каменным лицом', 'восторг фанатки капслоком', 'драма на пустом месте', 'пафос пацанского паблика', 'вайб бабушкиных открыток', 'нежный стёб'];
// комедийный приём (не случайная тема вроде школы/аптечки, чтобы шутка всегда оставалась в контексте сцены!)
export const MEME_HOOKS = [
    'контраст между каменным лицом снаружи и паникой внутри',
    'перевод с вежливого или пафосного на честный',
    'самообман «всё под контролем» на фоне явного хаоса',
    'раздуть мелкую деталь текущей сцены до вселенской трагедии',
    'столкновение упрямства и неловкой заботы',
    'внутренний монолог, который совсем не совпадает со словами вслух',
    'рейтинг/оценка происходящего как товара или услуги',
    'официально-бюрократическая серьёзность по поводу личной драмы',
    'мгновенная карма за самоуверенную фразу',
    'тихий шок от чужой прямоты',
    'как это объяснить нормальному человеку со стороны',
    'неожиданный панчлайн в самом конце',
];
export function pickMemeHook(seen = [], rnd = Math.random) {
    const recent = (seen || []).slice(-6).map(x => x && x.hook).filter(Boolean);
    const pool = MEME_HOOKS.filter(k => !recent.includes(k));
    return pool[Math.floor(rnd() * pool.length)] || MEME_HOOKS[0];
}
export function pickMemeAngle(seen = [], rnd = Math.random) {
    const recent = (seen || []).slice(-6).map(x => x && x.angle).filter(Boolean);
    const pool = Object.keys(MEME_ANGLES).filter(k => !recent.includes(k));
    return pool[Math.floor(rnd() * pool.length)] || 'scene';
}
export function pickMemeTone(seen = [], rnd = Math.random) {
    const recent = (seen || []).slice(-6).map(x => x && x.tone).filter(Boolean);
    const pool = MEME_TONES.filter(k => !recent.includes(k));
    if (!recent.includes('вайб бабушкиных открыток') && rnd() < 0.11) return 'вайб бабушкиных открыток';
    const base = pool.filter(k => k !== 'вайб бабушкиных открыток');
    return base[Math.floor(rnd() * base.length)] || pool[0] || 'абсурд';
}
// Правило для мема: формат из сбалансированной горсти, угол и приём — по текущей сцене
export function memeRule(ctx = {}) {
    let offer = (ctx.memeOffer && ctx.memeOffer.length ? ctx.memeOffer : pickMemeFormats(ctx.memeRecent || [], 10)).filter(f => MEME_DEFS[f]);
    const angle = MEME_ANGLES[ctx.memeAngle] ? ctx.memeAngle : pickMemeAngle();
    const tone = ctx.memeTone || pickMemeTone();
    const hook = ctx.memeHook || pickMemeHook();
    if (tone === 'вайб бабушкиных открыток' && MEME_DEFS.otkrytka && !offer.includes('otkrytka')) {
        offer = ['otkrytka', ...offer.slice(0, Math.max(1, offer.length - 1))];
    }
    return `meme — мем строго по ТЕКУЩЕЙ сцене истории. На верхнем уровне JSON "meme":{"format":"один из форматов ниже", ...поля}. Юмор — живой, как в русском интернете (паблики ВК, пикабу, твиттер, тикток, рилсы, открытки из WhatsApp, актуальные мемы 2025–2026): смешно, узнаваемо, колко, с неожиданным поворотом — без заунывных или непонятных формулировок. ОБЯЗАТЕЛЬНАЯ АКТУАЛЬНОСТЬ: если дана [ТЕКУЩАЯ СЦЕНА СЕЙЧАС], шути ИМЕННО про то, что случилось в этом последнем обмене (а [Краткая предыстория] нужна только чтобы понимать имена и контекст — НЕ делай мем про давние события из прошлых ходов!). В этот раз зайди так: мем ${MEME_ANGLES[angle]}. Тон: ${tone}. Комедийный приём (если ложится): ${hook}. ОДНА карточка = ОДНА понятная с первого взгляда шутка (не лепи кучу несвязанных героев и тем сразу). ЧТОБЫ МЕМЫ НЕ БЫЛИ КУЦЫМИ: короткие лимиты («1–3 слова», «до N знаков») действуют ТОЛЬКО там, где в описании формата прямо написано «до N знаков» (облачка комиксов, надписи на картинках и плакатах). Во всех остальных форматах (открытка WhatsApp, переписка, чек, заметки, отзывы, списки, Госуслуги, ПВЗ, новости, диалоги, история, вики) пиши ЖИВО, СОЧНО И С ДЕТАЛЯМИ сцены — не ужимай шутку до двух сухих словосочетаний! В полях "who" указывай точное имя героя из истории, если речь о конкретном персонаже (в некоторых мемах его круглая аватарка подставится прямо на картинку!). НЕ пересказывай сюжет сухо — обыграй его с юмором, как фанат, который только что прочитал этот пост. Сленг к месту, без пошлости. Выбери формат, который лучше всего подходит именно к этой шутке, из этих: ${offer.map(f => `${f} (${MEME_DEFS[f].name}) — ${MEME_DEFS[f].spec}`).join('; ')}. Свой формат free используй ТОЛЬКО для лаконичной шутки из 2–4 коротких блоков и максимум ОДНОЙ картинки. У строки "lines" поля: "who" — подпись или имя героя, "text" — текст, "val" — число, если формат его просит, "img" — точная картинка-реакция (если уместна). Для форматов с одной картинкой (${MEME_PIC.join(', ')}, wikihow, free) выбирай точный мем в поле "img" по его смыслу: okak (чёрный кот в капюшоне: «окак» / ступор), chillguy (спокойный пёс в свитере: «все строят интриги / а я просто чилловый парень»), sadhamster (крошечный грустный хомяк с огромными глазами), sobachka (тигр в бассейне жалуется овчарке: «вот такая вот хуйня, собачка»), fine (всё горит, но «всё норм»), harold (улыбка сквозь боль), rollsafe («хитрый план»), pablo (тоскливое ожидание), pepe-silvia (безумная теория заговора), math-lady (сложные расчёты в голове), pikachu или kramer (внезапный шок), facepalm или michael-scott или regret (испанский стыд), khaby-lame (немое «зачем усложнять?»), cheers или laughing-leo (довольный тост/самодовольство), kermit (спокойно пью чай — ТОЛЬКО если есть чай или язвительное спокойствие), evil-kermit (тёмный соблазн), cryingfloor или sadfrog или squidward (тоска и драма), millers («а вам за это платят?»), bihw (честный скромный труд), wddth («у нас так не принято»), other-women («наверняка думает о других»), cinema (абсолютное кино), stonks (сомнительный успех), disastergirl (довольный виновник хаоса), undertaker (угроза за спиной), doge (ирония), grumpycat (ворчание), boat (утренний ступор), fry (подозрительный прищур), wonka (саркастичная ухмылка), agnes (хитрое подмигивание), scientist (научный абсурд), awkward (неловкость).${ctx.memeTexts && ctx.memeTexts.length ? ` Уже были, не повторяй ни шутку, ни заход, ни формат: ${ctx.memeTexts.join('; ')}.` : ''}${ctx.forced ? ' Мем нужен обязательно — найди, над чем посмеяться в текущей сцене.' : ' Когда мем запрошен, обязательно подбери живой юмористический, ироничный или наблюдательный заход; пропускай ТОЛЬКО в по-настоящему тяжёлой трагической или жестокой сцене, где юмор неуместен.'} Иногда, примерно у каждого третьего мема, впиши "public" — смешное название паблика по сеттингу истории (например «Подслушано во дворце», «Типичный Велесгар»), тогда мем покажется как репост из паблика; у остальных "public" не пиши.`;
}
// Отдельная просьба: другой мем (кнопка «Другой мем» и «Сгенерировать мем»)
export function buildMemePrompt(info, lang = 'русском') {
    const system = [
        'Ты придумываешь меткие, смешные мемы к последней сцене ролевой истории — как будто её обсуждают в русском интернете.',
        `Отвечай ТОЛЬКО JSON, без пояснений: {"meme":{...}}. Тексты мема — на ${lang} языке.`,
        memeRule({ memeRecent: info.recent || [], memeTexts: info.texts || [], memeAngle: info.angle, memeTone: info.tone, memeHook: info.hook, forced: true }),
        info.was ? `Прошлый вариант был такой: ${info.was}. Придумай ДРУГОЙ мем: другой формат и другую шутку, но тоже по [ТЕКУЩЕЙ СЦЕНЕ СЕЙЧАС].` : '',
    ].filter(Boolean).join('\n');
    const parts = [];
    if (info.cast && info.cast.length) parts.push(`[Герои в сцене сейчас]\n${info.cast.join('\n')}`);
    if (info.background && info.background.length) parts.push(`[Краткая предыстория — ТОЛЬКО для понимания контекста, НЕ делай мем про старые сцены отсюда!]\n${info.background.join('\n\n')}`);
    if (info.currentScene && info.currentScene.length) parts.push(`[ТЕКУЩАЯ СЦЕНА СЕЙЧАС — мем ОБЯЗАЛЬНО должен быть именно про то, что происходит в этом последнем обмене!]\n${info.currentScene.join('\n\n')}`);
    else if (info.messages && info.messages.length) parts.push(`[Сообщения истории]\n${info.messages.join('\n\n')}`);
    parts.push('Верни JSON.');
    return { system, user: parts.join('\n\n') };
}

function formatDossierPart(info, c, user, opts = {}) {
    const charName = opts.charName || (c && c.name) || info.botName || 'персонаж';
    const isOtherChar = opts.isOtherChar !== undefined
        ? opts.isOtherChar
        : (!info.persona && !(c && c.persona) && (info.isCardOwner === false || !!info.dossier));
    const parts = [];
    if (info.card && !isOtherChar) {
        parts.push(`[${info.persona ? 'Описание персоны игрока' : 'Карточка'}: ${info.botName}]\n${info.card}`);
    } else if (info.card && isOtherChar && info.multiCard) {
        parts.push(`[Общая карточка мультибота — бери ТОЛЬКО сведения про ${charName}, игнорируй остальных героев]\n${info.card}`);
    }
    if (isOtherChar && info.dossier) {
        if (typeof info.dossier === 'string') {
            parts.push(`[Досье: ${charName}]\n${info.dossier}`);
        } else if (typeof info.dossier === 'object') {
            const d = info.dossier;
            const dLines = [];
            if (d.who) dLines.push(`Кто: ${d.who}`);
            if (d.age !== undefined && d.age !== null && d.age !== '') dLines.push(`Возраст: ${d.age}`);
            if (d.rel) dLines.push(`Связь с главным героем: ${d.rel}`);
            if (d.relUser) dLines.push(`Связь с ${user}: ${d.relUser}`);
            if (Array.isArray(d.loreTraits) && d.loreTraits.length) dLines.push(`Черты из лорбука: ${d.loreTraits.join(', ')}`);
            else if (Array.isArray(d.traits) && d.traits.length) dLines.push(`Черты из лорбука: ${d.traits.join(', ')}`);
            if (d.cardSnippet || d.card) dLines.push(`Из карточки:\n${d.cardSnippet || d.card}`);
            if (d.loreSnippet || d.lore) dLines.push(`Из лорбука:\n${d.loreSnippet || d.lore}`);
            if (dLines.length) parts.push(`[Досье: ${charName}]\n${dLines.join('\n')}`);
        }
    } else if (isOtherChar && c && c.who) {
        parts.push(`[Досье: ${charName}]\nКто: ${c.who}`);
    }
    return parts;
}

export function buildDreamPrompt(info, c, lang = 'русском') {
    const user = info.userName || 'игрок';
    const charName = (c && c.name) || info.botName || 'персонаж';
    const isOtherChar = !info.persona && (info.isCardOwner === false || !!info.dossier);
    const pastDreams = c && c.dream && Array.isArray(c.dream.history) ? c.dream.history.map(h => h && h.title).filter(Boolean) : [];
    const system = [
        'Ты ведёшь «внутренний мир» персонажа ролевой истории. Придумай заново его МЕЧТУ ВСЕЙ ЖИЗНИ (как Жизненную цель в The Sims 4).',
        `Отвечай ТОЛЬКО JSON, без пояснений. Тексты — на ${lang} языке, коротко.`,
        'Мечта — одна большая личная цель на годы вперёд, которая следует из характера, биографии, прошлого, ценностей, амбиций и внутренних ран персонажа (в первую очередь из карточки, лорбука и устойчивых черт). 3–5 конкретных крупных этапов. Если персонаж мрачный или сломленный — мечта может быть тёмной; не делай её шаблонно-светлой.',
        'СТРОГО ЗАПРЕЩЕНО превращать в мечту жизни текущую сцену, бытовой разговор, недавнее поручение или планы на один вечер! Это не сиюминутное желание, а смысл жизни / глобальное стремление персонажа.',
        `${user} может быть в мечте только если отношения уже по-настоящему близкие (отношение +2 и выше) и было сильное общее событие. Тогда лучше добавь это в plus («…вместе с ней»), а саму мечту оставь личной.`,
        c && c.dream && c.dream.title ? (info.choices ? `Прошлая мечта «${c.dream.title}» исполнилась — все её этапы пройдены. Новая мечта вырастает из того, каким он стал после этого.` : `Прошлая мечта была: «${c.dream.title}». Игроку нужен ДРУГОЙ вариант: не перефразируй её, а возьми другую грань характера, прошлого или амбиций из карточки и лорбука.`) : '',
        pastDreams.length ? `Ранее уже были мечты (не повторяй их, продолжай личную линию развития): ${pastDreams.join('; ')}.` : '',
        info.choices ? `Предложи ${info.choices} РАЗНЫЕ варианта новой мечты на выбор. Каждая — из личности героя, его жизненной позиции, ценностей, прошлого и ключевых поворотов истории. Мечты не должны крутиться вокруг ${user}: это его собственные цели в жизни — дело, призвание, семья, свобода, власть, искупление, знание, дом, месть, творчество и так далее; ${user} может быть разве что в plus у одной из них. Варианты из разных сфер жизни, не пересказ одного и того же.` : '',
        'В полях title, plus, steps и why всегда правильно склоняй имена персонажей и персоны игрока по русским падежам (без технических приписок вроде «90е»).',
        info.persona ? `Это персонаж игрока — ${info.botName}. Придумай мечту ИМЕННО ЕГО, по его описанию и тому, что с ним было в истории. Это не мечта ${user}: ${user} здесь — другой персонаж.` : '',
        isOtherChar ? `Это отдельный персонаж: ${charName}. Новая мечта ДОЛЖНА принадлежать строго ${charName} — исходя из его роли, возраста, характера и личного лора из [Досье]. Игнорируй чужие сюжетные линии и цели главного героя.` : '',
        info.choices ? 'Формат: {"dreams":[{"title":"мечта","plus":"","why":"почему именно она — одной фразой","steps":[{"text":"этап","done":false}]}]}' : 'Формат: {"dream":{"title":"мечта","plus":"","steps":[{"text":"этап","done":false}]}}',
    ].filter(Boolean).join('\n');
    const parts = formatDossierPart(info, c, user, { charName, isOtherChar });
    if (info.loreMain && info.loreMain.length) parts.push(`[Лорбук]\n${info.loreMain.join('\n\n')}`);
    if (c) {
        const coreTraits = (c.traits || []).filter(t => t && t.kind !== 'gone').map(t => (t.about ? `${t.name} (${t.about})` : t.name));
        const snap = {
            name: c.name,
            ...(c.who ? { who: c.who } : {}),
            ...(c.ptype ? { ptype: c.ptype } : {}),
            ...(c.temper ? { temper: c.temper } : {}),
            ...(c.ptypeNote ? { ptype_note: c.ptypeNote } : {}),
            traits: coreTraits,
            fears: (c.fears || []).filter(f => f && f.status === 'active').map(f => f.text),
            ...(c.life && !lifeEmpty(c.life) ? { family_views: lifeText(c.life) } : {}),
            attitude_to_player: c.impression ? (c.impression.nowScore ?? c.impression.score) : null,
            ...(pastDreams.length ? { dream_history: pastDreams } : {}),
        };
        parts.push(`[Личность и основа персонажа]\n${JSON.stringify(snap)}`);
    }
    const msText = Array.isArray(info.milestones) ? info.milestones.filter(Boolean).join('\n') : String(info.milestones || '').trim();
    if (msText) parts.push(`[Вехи прожитой истории (только крупные повороты, без быта текущей сцены)]\n${msText}`);
    if (info.messages && info.messages.length) parts.push(`[Последние сообщения]\n${info.messages.join('\n\n')}`);
    parts.push('Верни JSON.');
    return { system, user: parts.join('\n\n') };
}

export function parseDream(text) {
    const data = extractJson(text);
    const raw = data.dream || data;
    const c = cleanCharacter({ name: 'x', dream: raw });
    if (!c || !c.dream) throw new Error('модель не вернула мечту');
    return { title: c.dream.title, plus: c.dream.plus || '', steps: dedupeSteps(c.dream.steps) };
}

// Несколько вариантов новой мечты на выбор (после исполненной)
export function parseDreamOptions(text) {
    const data = extractJson(text);
    const arr = Array.isArray(data) ? data : (data.dreams || data.options || (data.dream ? [data.dream] : []));
    const out = [];
    for (const raw of arr) {
        const c = cleanCharacter({ name: 'x', dream: raw });
        if (!c || !c.dream || out.some(o => o.title === c.dream.title)) continue;
        out.push({ title: c.dream.title, plus: c.dream.plus || '', why: cut(raw && raw.why, 160), steps: dedupeSteps(c.dream.steps).map(s => ({ text: s.text, done: false })) });
        if (out.length >= 4) break;
    }
    if (!out.length) throw new Error('модель не вернула мечты');
    return out;
}

// ---------- Что привлекает и отталкивает — отдельной просьбой, если разбор их не дал ----------
export function buildAttractionPrompt(info, list, lang = 'русском') {
    const system = [
        'Ты ведёшь «внутренний мир» персонажей ролевой истории, как в «Симс». Для каждого персонажа ниже определи, что его привлекает в других людях и что отталкивает (turn-ons / turn-offs).',
        `Отвечай ТОЛЬКО JSON, без пояснений. Тексты — на ${lang} языке.`,
        `По 3–8 коротких тегов во множественном числе. Бери теги из этого списка, слово в слово: ${Object.entries(ATTRACT_CATALOG).map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')}. Своё — только если в списке совсем нет подходящего.`,
        'Выводи из характера, прошлого, ценностей, вкусов и того, как персонаж ведёт себя с людьми в истории — даже если прямо об этом не сказано. Не дели механически «хорошее нравится, плохое отталкивает»: людей часто тянет к опасным или властным и раздражают слишком правильные — если это в характере, так и пиши.',
        'Формат: {"characters":[{"name":"Имя","turn_ons":["…"],"turn_offs":["…"]}]}',
    ].join('\n');
    const parts = [];
    if (info.card) parts.push(`[Карточка: ${info.botName}]\n${info.card}`);
    if (info.personaText) parts.push(`[Персона игрока: ${info.userName}]\n${info.personaText}`);
    if (info.loreMain && info.loreMain.length) parts.push(`[Лорбук]\n${info.loreMain.join('\n\n')}`);
    parts.push(`[Персонажи]\n${JSON.stringify(list.map(c => ({ name: c.name, traits: (c.traits || []).map(t => t.name), who: c.who || '', ptype: c.ptype || '' })))}`);
    if (info.messages && info.messages.length) parts.push(`[Последние сообщения]\n${info.messages.join('\n\n')}`);
    parts.push('Верни JSON.');
    return { system, user: parts.join('\n\n') };
}
export function parseAttraction(text) {
    const data = extractJson(text);
    const arr = Array.isArray(data) ? data : (data.characters || []);
    return arr.map(x => cleanCharacter({ name: x && x.name, turn_ons: x && x.turn_ons, turn_offs: x && x.turn_offs })).filter(c => c && c.name && ((c.likes || []).length || (c.dislikes || []).length));
}

// ---------- Желания и страхи заново ----------
export function buildWishesPrompt(info, c, lang = 'русском') {
    const user = info.userName || 'игрок';
    const charName = (c && c.name) || info.botName || 'персонаж';
    const isOtherChar = !info.persona && (info.isCardOwner === false || !!info.dossier);
    const keep = (c && c.wants || []).filter(w => w.pinned && w.status === 'active').map(w => w.text);
    const system = [
        `Ты ведёшь «внутренний мир» персонажа ${charName} в ролевой истории, как в «Симс». Придумай заново его текущие желания и страхи.`,
        `Отвечай ТОЛЬКО JSON, без пояснений. Тексты — на ${lang} языке, коротко, конкретно, как пункты списка.`,
        'wants — 3–4 желания: что он хочет сделать или получить в ближайшее время, по характеру, ценностям и тому, что сейчас происходит в истории. Конкретно и выполнимо в сцене («Поговорить с Евэй без свидетелей», «Выиграть спор с советником»), не общие слова.',
        'fears — 3–4 страха: чего он сейчас боится, по характеру и обстоятельствам. strength — 1 (слабый), 2 (сильный), 3 (очень сильный).',
        `${user} может быть в желаниях и страхах, только если это следует из их отношений в истории.`,
        'В текстах wants и fears всегда правильно склоняй имена персонажей и персоны игрока по русским падежам (без технических приписок вроде «90е»).',
        keep.length ? `Эти желания закреплены игроком и остаются — не повторяй их: ${keep.join('; ')}.` : '',
        c && ((c.wants || []).length || (c.fears || []).length) ? 'Прошлые желания и страхи даны ниже — придумай свежие, а не перефразируй старые; правдивое для персонажа можно оставить, если оно всё ещё живо.' : '',
        info.persona ? `Это персонаж игрока — ${info.botName}. Желания и страхи — ЕГО, по его описанию и истории.` : '',
        isOtherChar ? `Это отдельный персонаж: ${charName}. Все желания и страхи ДОЛЖНЫ принадлежать строго ${charName} — по его роли, возрасту, чертам и [Досье]. НИКОГДА не бери желания, страхи, цели или сюжетные линии владельца карточки или других героев, даже если они есть в [Последние сообщения].` : '',
        'Формат: {"wants":[{"text":""}],"fears":[{"text":"","strength":2}]}',
    ].filter(Boolean).join('\n');
    const parts = formatDossierPart(info, c, user, { charName, isOtherChar });
    if (info.loreMain && info.loreMain.length) parts.push(`[Лорбук]\n${info.loreMain.join('\n\n')}`);
    if (c) parts.push(`[Персонаж сейчас]\n${JSON.stringify({ name: c.name, ...(c.who ? { who: c.who } : {}), mood: c.mood, traits: (c.traits || []).map(t => t.name), dream: c.dream ? c.dream.title : '', wants_before: (c.wants || []).map(w => w.text), fears_before: (c.fears || []).map(f => f.text), attitude_to_player: c.impression ? (c.impression.nowScore ?? c.impression.score) : null })}`);
    if (info.messages && info.messages.length) parts.push(`[Последние сообщения]\n${info.messages.join('\n\n')}`);
    parts.push('Верни JSON.');
    return { system, user: parts.join('\n\n') };
}

export function parseWishes(text) {
    const data = extractJson(text);
    const c = cleanCharacter({ name: 'x', wants: Array.isArray(data.wants) ? data.wants : [], fears: Array.isArray(data.fears) ? data.fears : [] });
    const wants = (c && c.wants || []).map(w => ({ text: w.text, status: 'active' }));
    const fears = (c && c.fears || []).map(f => ({ text: f.text, strength: f.strength || 2, status: 'active' }));
    if (!wants.length && !fears.length) throw new Error('модель не вернула желаний и страхов');
    return { wants, fears };
}

// ---------- Награды ----------

export function buildRewardsPrompt(info, c, lang = 'русском') {
    const user = info.userName || 'игрок';
    const keepIcons = [...new Set([...REWARD_ICONS, ...Object.keys(ACH_ICON_MEANING).slice(0, 48)])].join(', ');
    // лавка персоны игрока — памятные вещи для неё самой, с живыми осмысленными описаниями
    if (c && c.persona) {
        const system = [
            `Ты придумываешь памятные вещи для персоны игрока (${c.name}) в ролевой истории, как коллекцию в симуляторе жизни: игрок покупает их за очки, и они ложатся в личную коллекцию ${c.name}.`,
            `Отвечай ТОЛЬКО JSON, без пояснений. Тексты — на ${lang} языке, тепло, образно и без штампов.`,
            `Придумай 8 осязаемых вещиц строго под ${c.name}: её характер, вкусы, привычки, прошлое, вещи из кармана/комнаты, памятные находки и эпоху мира` + (info.style ? `, в стиле «${info.style}»` : '') + '. title — понятный предмет из 2–4 слов («Потёртый блокнот», «Брошь с совой», «Билет с ночного поезда»). desc — 2–3 живых предложения (до 220 знаков): откуда эта вещь взялась или как могла попасть к ' + c.name + ', что она значит именно для неё и какое чувство, воспоминание или тихую привычку вызывает, когда её берёшь в руки. ЗАПРЕЩЕНО писать в desc мета-фразы и заглушки вроде «на сюжет не влияет», «на поведение не влияет», «памятная вещица в коллекцию…», «милая вещица для…», «просто на память» — сразу описывай саму вещь и её смысл для ' + c.name + '. Все с kind "collect". cost — от 10 до 120. icon — одно из: ' + keepIcons + '.',
            'В описаниях desc всегда правильно склоняй имена персонажей и персоны игрока по русским падежам (без технических приписок вроде «90е»).',
            info.obtainedTitles && info.obtainedTitles.length ? `СТРОГО ЗАПРЕЩЕНО предлагать уже полученные предметы (в том числе короче, с другими эпитетами или перефразировками — например, нельзя «Мамина аптечка», если есть «Мамина жестяная аптечка»): ${info.obtainedTitles.join('; ')}.` : '',
            'Формат: {"rewards":[{"title":"","desc":"","kind":"collect","cost":30,"icon":"gift"}]}',
        ].filter(Boolean).join('\n');
        const parts = [];
        if (info.persona) parts.push(`[Персона: ${c.name}]\n${info.persona}`);
        parts.push(`[Персона]\n${JSON.stringify({ name: c.name, traits: (c.traits || []).map(t => t.name), dream: c.dream ? c.dream.title : '', wants: (c.wants || []).map(w => w.text) })}`);
        if (info.messages && info.messages.length) parts.push(`[Последние сообщения]\n${info.messages.slice(-3).join('\n\n')}`);
        parts.push('Верни JSON.');
        return { system, user: parts.join('\n\n') };
    }
    const charName = (c && c.name) || info.botName || 'персонаж';
    const isOtherChar = !(c && c.persona) && (info.isCardOwner === false || !!info.dossier);
    const system = [
        `Ты придумываешь «магазин наград» для персонажа ${charName} в ролевой истории, как в симуляторе жизни: игрок тратит очки, которые заработал в чате за желания, мечту и достижения.`,
        `Отвечай ТОЛЬКО JSON, без пояснений. Тексты — на ${lang} языке, живо и точно.`,
        `Придумай 10 наград строго под ${charName}, его характер, мир и историю. Награда — это ВЕЩЬ или СЛУЧАЙ: зелье, амулет, талисман, письмо, подарок, книга, угощение, билет на событие, памятный предмет и т. п. — в духе мира истории` + (info.style ? ` и в стиле «${info.style}»` : '') + '. Никогда не называй награду просто чувством или состоянием («Щемящая нежность», «Надёжный щит» — нельзя): title — понятный предмет или случай из 2–4 слов («Зелье нежности», «Амулет спокойствия», «Письмо от сестры», «Билет: тихий вечер вдвоём»).',
        isOtherChar ? `Это лавка строго для отдельного персонажа ${charName} (НЕ для владельца карточки и НЕ для других героев). Все 10 наград (buff, event, gift, collect) ДОЛЖНЫ подходить именно характеру, положению, возрасту, вещам и миру ${charName} из [Досье] и [Персонаж]. Игнорируй чужие детали других героев из [Последние сообщения].` : '',
        `Четыре вида: buff — предмет, который действует несколько ответов (turns 3–10) и меняет поведение персонажа; event — случай, который рассказчик вплетёт в ближайший ответ; gift — подарок, который САМ персонаж в силу своего характера, вкусов и возможностей мог бы подарить ${user} (2–3 таких: от трогательных и романтичных до забавных, практичных или неловких — как он умеет; у сурового человека подарок может быть грубоватым и полезным, у циника — с подколкой); collect — памятная осязаемая вещь в коллекцию (2–3 таких: то, что персонаж или ${user} хранит из прошлого, носит при себе, мог бы найти, сохранить после сцены или получить в память о важном моменте).`,
        `desc — для игрока: для buff и event — коротко и конкретно, одной фразой, что изменится в истории («Ещё 5 ответов Роберт мягче и ласковее с тобой», «В следующем ответе Еве приходит письмо от сестры»); для gift — 2 живые фразы (до 220 знаков): чем этот подарок личный для ${charName} и что он несёт, когда ${charName} отдаёт его ${user}; для collect — 2–3 живых предложения со смыслом (до 220 знаков): откуда эта вещь и как попала к герою (или в их общую историю), что она значит именно для него/неё и какое чувство, воспоминание или привычку вызывает. ЗАПРЕЩЕНО писать в desc мета-фразы и заглушки вроде «на сюжет не влияет», «на поведение не влияет», «памятная вещица в коллекцию…», «милая вещица для…», «просто на память» — сразу пиши живую историю самой вещи.`,
        'В описаниях desc и effect всегда правильно склоняй имена персонажей и персоны игрока по русским падежам (без технических приписок вроде «90е»).',
        'effect — для buff, event и gift: что именно передать рассказчику, одной фразой (для gift — что за вещь и откуда она у персонажа; для collect оставь ""). tone — только для gift: romantic, cute, funny, practical, awkward или dark. cost — от 10 до 150, сильнее и редкое — дороже. icon — одно из: ' + keepIcons + '.',
        `Лавка одна на чат. buff, event и gift — всегда о ${charName}. Среди collect можно одну-две вещицы для персоны игрока (${user}) — под её характер, привычки и вкусы; у таких поставь "for":"user". Остальные collect — для персонажа, без for.`,
        info.obtainedTitles && info.obtainedTitles.length ? `СТРОГО ЗАПРЕЩЕНО предлагать в collect и gift уже полученные предметы (в том числе короче, с другими эпитетами или перефразировками — например, нельзя «Мамина аптечка», если есть «Мамина жестяная аптечка»): ${info.obtainedTitles.join('; ')}.` : '',
        'Формат: {"rewards":[{"title":"название","desc":"описание для игрока","kind":"buff|event|gift|collect","effect":"для рассказчика","turns":5,"cost":40,"icon":"gift","tone":"romantic","for":""}]}',
    ].filter(Boolean).join('\n');
    const parts = formatDossierPart(info, c, user, { charName, isOtherChar });
    if (info.personaText) parts.push(`[Персона игрока: ${user}]\n${info.personaText}`);
    if (c) parts.push(`[Персонаж]\n${JSON.stringify({ name: c.name, ...(c.who ? { who: c.who } : {}), traits: (c.traits || []).map(t => t.name), dream: c.dream ? c.dream.title : '', wants: (c.wants || []).map(w => w.text), fears: (c.fears || []).map(f => f.text) })}`);
    if (info.loreMain && info.loreMain.length) parts.push(`[Лорбук — сведения из прошлого разбора]\n${info.loreMain.join('\n\n')}`);
    if (info.messages && info.messages.length) parts.push(`[Последние сообщения]\n${info.messages.slice(-4).join('\n\n')}`);
    parts.push('Верни JSON.');
    return { system, user: parts.join('\n\n') };
}

export function parseRewards(text) {
    const data = extractJson(text);
    const list = Array.isArray(data) ? data : (data.rewards || []);
    return list.map((r, i) => {
        const rawIc = String(r && r.icon || '').trim();
        const kind = oneOf(r && r.kind, REWARD_KINDS, 'buff');
        const rawDesc = str(r && r.desc, 280);
        return {
            id: `r${Date.now().toString(36)}${i}`,
            title: str(r && r.title, 60),
            desc: kind === 'collect' ? cleanKeepsakeDesc(rawDesc) : rawDesc,
            kind,
            effect: str(r && r.effect, 220),
            turns: num(r && r.turns, 1, 20, 5),
            cost: num(r && r.cost, 5, 500, 30),
            icon: Object.hasOwn(ACH_ICON_MEANING, rawIc) ? rawIc : oneOf(rawIc, REWARD_ICONS, 'gift'),
            tone: oneOf(r && r.tone, GIFT_TONES, ''),
            forUser: !!(r && r.kind === 'collect' && /^(user|игрок|персона|me)$/i.test(String(r.for || '').trim())),
        };
    }).filter(r => r.title).slice(0, 12);
}

// Общий кошелёк чата: сюда падают монеты за успехи всех — персонажей, НПС и персоны игрока.
// Старые дневники, где у каждого был свой счёт, при первом обращении складываются в один.
export function purseOf(state) {
    if (!state) return 0;
    if (state.purse === undefined) {
        state.purse = Object.values(state.characters || {}).reduce((a, c) => a + (c && !c.persona ? (c.points || 0) : 0), 0);
    }
    return Math.max(0, state.purse || 0);
}

// Отменить купленное (действие или событие, которое ещё не случилось): убираем и возвращаем монеты целиком.
// Возвращает, сколько монет вернулось, или null, если отменять нечего.
export function cancelReward(c, id, state = null) {
    if (!c || !Array.isArray(c.buffs)) return null;
    const b = c.buffs.find(x => x.id === id);
    if (!b) return null;
    c.buffs = c.buffs.filter(x => x.id !== id);
    if (b.kind === 'prophecy' || b.free) {
        c.log = [{ type: 'reward', text: `${b.title} — снято`, m: null }].concat(c.log || []).slice(0, 40);
        return 0;
    }
    const cost = b.cost ?? (((c.shop || []).find(r => r.id === id) || {}).cost || 0);
    if (state) state.purse = purseOf(state) + cost;
    else c.points = (c.points || 0) + cost;
    c.log = [{ type: 'reward', text: `${b.title} — отменено (+${cost})`, m: null }].concat(c.log || []).slice(0, 40);
    return cost;
}

// Купить награду: списывает монеты из общего кошелька и применяет. Возвращает текст ошибки или null.
// «По одному за раз» (настройка buyOne): у персонажа ждёт не больше одного подарка, одного события и действует
// один эффект — следующее того же вида после того, как прошлое случится. Выключено — можно сколько угодно сразу.
export const BUY_ONE = { gift: 'подарок', event: 'событие', buff: 'эффект' };
export function buyBlock(c, kind, on = true) {
    if (!on || !c || !BUY_ONE[kind]) return '';
    const b = (c.buffs || []).find(x => x && x.kind === kind && (kind === 'gift' || (x.left ?? 1) > 0));
    if (!b) return '';
    return kind === 'gift' ? `Сначала ${c.name || 'персонаж'} вручит «${b.title}» — потом можно купить следующий подарок`
        : kind === 'event' ? `«${b.title}» ещё не случилось — следующее событие можно купить после него`
            : `Сейчас действует «${b.title}» — новый эффект можно купить, когда он закончится`;
}
export function buyReward(c, reward, state = null, one = true) {
    if (!c || !reward) return 'нет такой награды';
    if ((reward.kind === 'collect' || reward.kind === 'gift') && state && hasObtainedKeepsake(state, reward.title)) {
        purgeObtainedFromShops(state, reward.title);
        return 'эта вещь уже получена и лежит на витрине';
    }
    const blocked = buyBlock(c, reward.kind, one);
    if (blocked) return blocked;
    const have = state ? purseOf(state) : (c.points || 0);
    if (have < reward.cost) return 'не хватает монет';
    if (state) state.purse = have - reward.cost;
    else c.points = (c.points || 0) - reward.cost;
    if (reward.kind === 'collect') {
        c.collection = (c.collection || []).concat([{ title: reward.title, icon: reward.icon, desc: reward.desc, got: Date.now() }]).slice(-30);
        if (state) recordObtainedKeepsake(state, reward.title);
    } else {
        c.buffs = (c.buffs || []).filter(b => b.id !== reward.id).concat([{
            id: reward.id, title: reward.title, icon: reward.icon, kind: reward.kind,
            effect: reward.effect || reward.desc || reward.title,
            left: reward.kind === 'event' || reward.kind === 'gift' ? 1 : reward.turns,
            turns: reward.kind === 'event' || reward.kind === 'gift' ? 1 : reward.turns,
            cost: reward.cost,
            desc: reward.desc || '',
            tone: reward.tone || '',
        }]);
        if (reward.kind === 'gift' && state) purgeObtainedFromShops(state, reward.title);
    }
    c.log = [{ type: 'reward', text: `${reward.title} (−${reward.cost})`, m: null }].concat(c.log || []).slice(0, 40);
    return null;
}

// ---------- Несколько лорбуков ----------

// Новый разбор лорбука дополняет список, а при полном переразборе (replace: true) — убирает старых НПС, которых уже нет в текущих источниках.
export function mergeRoster(old, fresh, { multi = false, replace = false } = {}) {
    const out = { main: [...((old && old.main) || [])], npc: replace ? [] : ((old && old.npc) || []).map(e => Object.assign({}, e)) };
    if (!multi && out.main.length > 1) out.main = out.main.slice(0, 1);
    for (const m of fresh.main || []) {
        if (!multi && out.main.length === 1) {
            if (cardMatchesChar(m, out.main[0]) && !cardMatchesChar(out.main[0], m)) out.main[0] = m;
            break;
        }
        if (!out.main.some(x => sameName(x, m))) out.main.push(m);
    }
    const oldNpc = (old && old.npc) || [];
    const findPrev = (list, e) => list.find(x => sameName(x.name, e.name))
        || (() => { const m = list.filter(x => namesMatch(x.name, e.name) || rosterNames(x).some(n => sameName(n, e.name))); return m.length === 1 ? m[0] : null; })();
    for (const e of fresh.npc || []) {
        if (replace) {
            if (out.main.some(m => isMain(e.name, [m]))) continue;
            const prev = findPrev(oldNpc, e);
            const item = Object.assign({}, e);
            if (prev) {
                if (!item.who && prev.who) item.who = prev.who;
                item.traits = [...new Set([...(item.traits || []), ...(prev.traits || [])])].slice(0, 6);
                const extraAlias = nameScript(prev.name) === 'lat' && nameScript(item.name) === 'cyr' ? [prev.name] : [];
                item.aliases = [...new Set([...(item.aliases || []), ...(prev.aliases || []), ...extraAlias])].slice(0, 8);
                if ((!item.g || item.g === 'n') && prev.g) item.g = prev.g;
                if (!item.rel && prev.rel) item.rel = prev.rel;
                if (!item.relUser && prev.relUser) item.relUser = prev.relUser;
                if (prev.dead) item.dead = true;
            }
            out.npc.push(item);
            continue;
        }
        const prev = findPrev(out.npc, e);
        if (prev) {
            if (nameScript(prev.name) === 'lat' && nameScript(e.name) === 'cyr') {
                prev.aliases = [...new Set([...(prev.aliases || []), prev.name, ...(e.aliases || [])])].slice(0, 8);
                prev.name = e.name;
            } else {
                prev.aliases = [...new Set([...(prev.aliases || []), ...(e.aliases || [])])].slice(0, 8);
            }
            if (!prev.who && e.who) prev.who = e.who;
            prev.traits = [...new Set([...(prev.traits || []), ...(e.traits || [])])].slice(0, 6);
            if (prev.g === 'n' && e.g) prev.g = e.g;
            if (e.rel) prev.rel = e.rel;
            if (e.relUser) prev.relUser = e.relUser;
            if (e.dead) prev.dead = true;
            if (e.role) prev.role = e.role;
        } else if (!out.main.some(m => isMain(e.name, [m]))) {
            out.npc.push(Object.assign({}, e));
        }
    }
    out.npc = out.npc.slice(0, 60);
    return out;
}


// ---------- Как часто выдавать достижения ----------
// Гарантий «раз в N ответов» нет: процент меняет только то, насколько значимым должно быть событие.
// 40% — стандарт, как было изначально; ниже — нужно событие крупнее, выше — годятся и мелочи.
export const ACH_RATE_NAMES = { 1: 'только эпохальное', 2: 'крупные события', 3: 'стандарт', 4: 'чаще', 5: 'часто' };
export const ACH_RATE_RULE = {
    1: 'Очень редко: только по-настоящему эпохальное, что переворачивает историю (признание в любви, смерть, свадьба, предательство, раскрытие главной тайны, решающая победа). Почти всегда achievement НЕ пиши. Всё, что меньше, — не повод.',
    2: 'Редко: только крупные вехи и яркие моменты. Если сомневаешься — не пиши.',
    3: 'Редко, не чаще раза в несколько сцен.',
    4: 'Можно чаще: заметные моменты, яркие шутки и маленькие победы тоже годятся, но не каждая сцена.',
    5: 'Часто: любой заметный, смешной или трогательный момент может стать ачивкой, но не повторяйся.',
};
// Старая настройка уровнями 1–5 переводится в проценты.
const ACH_LEVEL_PCT = { 1: 10, 2: 20, 3: 40, 4: 65, 5: 90 };
export function achPctOf(s) {
    const p = Math.round(Number(s && s.achPct));
    if (p >= 5 && p <= 100) return p;
    const v = Math.round(Number(s && s.achRate));
    return ACH_LEVEL_PCT[v] || 40;
}
export function achRateOf(s) { const p = achPctOf(s); return p <= 15 ? 1 : p <= 30 ? 2 : p <= 50 ? 3 : p <= 75 ? 4 : 5; }
export function achPctLabel(p) { return `${p}% · ${ACH_RATE_NAMES[achRateOf({ achPct: p })]}`; }
export function achRule(s) { return ACH_RATE_RULE[achRateOf(s)]; }
// Достижение от модели принимаем как есть: частоту задаёт порог значимости в подсказке, а не счётчик
export function achGate(a) { return !!a; }

// ---------- Картинка памятной вещи для витрины ----------
// Модель рисует маленький SVG-набросок по смыслу вещи и истории. Мы пропускаем только безопасное:
// фигуры, линии, градиенты — без скриптов, ссылок, картинок и стилей.
const ART_TAGS = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'defs', 'lineargradient', 'radialgradient', 'stop']);
const ART_ATTRS = new Set(['viewbox', 'xmlns', 'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'fx', 'fy', 'points', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity', 'transform', 'id', 'offset', 'stop-color', 'stop-opacity', 'gradientunits', 'gradienttransform', 'width', 'height', 'fill-rule']);
const ART_STYLE_ATTRS = new Set(['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity', 'stop-color', 'stop-opacity', 'fill-rule']);
const ART_CASE = { viewbox: 'viewBox', lineargradient: 'linearGradient', radialgradient: 'radialGradient', gradientunits: 'gradientUnits', gradienttransform: 'gradientTransform' };
export function cleanArt(raw, uid = 'x') {
    let src = String(raw || '');
    const m = src.match(/<svg[\s\S]*?<\/svg>/i);
    if (!m) return '';
    src = m[0].slice(0, 12000);
    // Вычищаем неподдерживаемые теги-контейнеры целиком вместе с содержимым, чтобы внутренние <rect>/<path> не вылезали на холст
    let prev;
    do {
        prev = src;
        src = src.replace(/<(clippath|mask|pattern|filter|symbol|marker|style|script|foreignobject|text|tspan|title|desc|metadata)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    } while (src !== prev);
    src = src.replace(/<(clippath|mask|pattern|filter|symbol|marker|style|script|foreignobject|text|tspan|image|use)\b[^>]*\/\s*>/gi, '');
    const cleanUid = String(uid).replace(/[^a-z0-9]/gi, '').slice(0, 12);
    let pre;
    if (cleanUid) {
        pre = 'iwa' + cleanUid + '-';
    } else {
        let h = 0;
        const s = String(uid);
        for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
        pre = 'iwah' + Math.abs(h).toString(36) + '-';
    }
    const cleanVal = (key, v) => {
        let val = String(v || '').trim();
        if (/javascript|data:|expression|@import|<|>/i.test(val)) return null;
        if (/url\(/i.test(val)) {
            const u = val.match(/^url\(\s*['"]?#([\w-]+)['"]?\s*\)$/i);
            if (!u) return null;
            const bare = u[1].replace(/^(?:iwa[a-z0-9]+-)+/i, '') || 'g';
            val = `url(#${pre}${bare})`;
        }
        if (key === 'id') {
            const bare = val.replace(/[^\w-]/g, '').replace(/^(?:iwa[a-z0-9]+-)+/i, '') || 'g';
            val = pre + bare;
        }
        return val.replace(/"/g, '');
    };
    let depth = 0, out = '', ok = true;
    src.replace(/<\/?([a-zA-Z][\w:-]*)([^>]*?)(\/?)>|([^<]+)/g, (all, tag, attrs, selfClose, text) => {
        if (!ok) return '';
        if (text !== undefined) return '';
        const name = tag.toLowerCase();
        if (!ART_TAGS.has(name)) return '';
        const isClose = all.startsWith('</');
        const nm = ART_CASE[name] || name;
        if (isClose) { out += `</${nm}>`; depth--; return ''; }
        const seen = new Set();
        const styleExtra = [];
        let a = '';
        String(attrs).replace(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g, (x, k, _q, v1, v2) => {
            const key = k.toLowerCase();
            const rawV = v1 !== undefined ? v1 : v2;
            if (key === 'style') {
                String(rawV).split(';').forEach(decl => {
                    const ci = decl.indexOf(':');
                    if (ci < 0) return;
                    const sk = decl.slice(0, ci).trim().toLowerCase();
                    const sv = decl.slice(ci + 1).trim();
                    if (ART_STYLE_ATTRS.has(sk) && sv) styleExtra.push([sk, sv]);
                });
                return '';
            }
            if (!ART_ATTRS.has(key)) return '';
            const val = cleanVal(key, rawV);
            if (val === null) return '';
            if (key === 'width' || key === 'height') { if (name === 'svg') return ''; }
            seen.add(key);
            a += ` ${ART_CASE[key] || key}="${val}"`;
            return '';
        });
        for (const [sk, sv] of styleExtra) {
            if (seen.has(sk)) continue;
            const val = cleanVal(sk, sv);
            if (val === null) continue;
            seen.add(sk);
            a += ` ${sk}="${val}"`;
        }
        if (name === 'svg') {
            if (!/viewBox=/.test(a)) a += ' viewBox="0 0 64 64"';
            a += ' width="64" height="64"';
            a = a.replace(/ xmlns="[^"]*"/, '') + ' xmlns="http://www.w3.org/2000/svg" aria-hidden="true"';
        }
        out += `<${nm}${a}${selfClose ? ' /' : ''}>`;
        if (!selfClose) depth++;
        return '';
    });
    if (!/^<svg/.test(out) || !/<\/svg>$/.test(out) || !/<(path|circle|ellipse|rect|line|polyline|polygon)\b/.test(out)) return '';
    return out;
}
export function buildArtPrompt(item, owner, story, lang = 'ru') {
    const system = `Ты художник-иллюстратор маленьких значков. Рисуешь одну памятную вещь как аккуратный SVG-набросок для витрины в дневнике ролевой игры.
Правила:
- Только один элемент <svg viewBox="0 0 64 64">…</svg>, ничего кроме SVG в ответе.
- Разрешены: path, circle, ellipse, rect, line, polyline, polygon, g, defs, linearGradient, radialGradient, stop. Никаких text, image, style, script, foreignObject, ссылок.
- Стиль: тёплый скетч, как рисунок тушью с мягкой акварельной заливкой: контуры stroke-width 1.6–2.2, stroke-linecap round, мягкие полупрозрачные заливки (fill-opacity .35–.8), 3–5 цветов, подходящих вещи и сеттингу.
- Не используй clipPath, mask и filter; цвета и градиенты пиши обычными SVG-атрибутами fill и stroke (не в CSS style).
- Вещь узнаётся с первого взгляда, целиком влезает с полями 4px, без фона и рамки. Можно 1–2 маленькие детали из истории (лепесток, лента, сургуч, искорка), если они в тему.
- Не больше 40 фигур.`;
    const user = `Вещь: «${String(item.title || '').slice(0, 80)}»${item.desc ? ` — ${String(item.desc).slice(0, 200)}` : ''}.
Чья: ${String(owner || '').slice(0, 60)}.
${story ? `Что сейчас в истории (для настроения и деталей):\n${String(story).slice(-1500)}` : ''}
Нарисуй её. Ответ — только SVG.`;
    return { system, user };
}

// Индивидуальная заметка под выбранный вручную MBTI или темперамент персонажа (1–2 предложения, в его роде).
export function buildPersonaNotePrompt(ch, kind, info = {}, lang = 'русском') {
    const isPtype = kind === 'ptype';
    const g = ch && ch.g === 'f' ? 'женский (она)' : ch && ch.g === 'm' ? 'мужской (он)' : 'нейтральный';
    const code = isPtype ? String(ch.ptype || '').slice(0, 4) : '';
    const valLabel = isPtype
        ? `${ch.ptype}${PTYPES[code] ? ` (${PTYPES[code]})` : ''}`
        : `${TEMPERS[ch.temper] || ch.temper}`;
    const traits = ((ch && ch.traits) || []).filter(t => t && t.kind !== 'gone').map(t => t.name).slice(0, 8);
    const system = `Ты ведёшь личный дневник наблюдений о персонажах ролевой игры на ${lang} языке.
Игрок выбрал для персонажа ${isPtype ? 'тип личности (MBTI)' : 'темперамент'}: ${valLabel}.
Напиши 1–2 коротких точных предложения (до 240 знаков) о том, как именно этот ${isPtype ? 'тип личности' : 'темперамент'} проявляется конкретно в этом персонаже — в его привычках, речи, реакциях и поступках.
Не повторяй общее книжное определение типа. Пиши строго в грамматическом роде персонажа (${g}).
Верни ТОЛЬКО JSON вида {"note": "..."} без комментариев и пояснений.`;
    const ctxParts = [
        `Персонаж: ${ch.name || ''} (${g})`,
        ch.who ? `Кто это: ${ch.who}` : '',
        traits.length ? `Черты: ${traits.join(', ')}` : '',
        info.persona && ch.persona ? `Описание персоны:\n${String(info.persona).slice(0, 1800)}` : '',
        info.card && !ch.persona ? `Карточка/мир:\n${String(info.card).slice(0, 1800)}` : '',
        Array.isArray(info.messages) && info.messages.length ? `Последние сообщения:\n${info.messages.slice(-4).join('\n').slice(0, 1600)}` : '',
    ].filter(Boolean);
    return { system, user: ctxParts.join('\n\n') };
}
export function parsePersonaNote(raw) {
    try {
        const data = extractJson(raw);
        if (data && typeof data === 'object' && typeof data.note === 'string') return str(data.note, 260);
    } catch { /* ниже запасной разбор обычного текста */ }
    const txt = String(raw || '').replace(/```[\s\S]*?```/g, '').replace(/^[\s"«]+|[\s"»]+$/g, '').trim();
    if (!txt || txt.startsWith('{') || txt.startsWith('[')) return '';
    return str(txt, 260);
}

// Ручной выбор или возврат к «Авто» для MBTI (ptype) и темперамента (temper):
// при возврате к «Авто» мгновенно восстанавливает ранее сгенерированное значение и заметку (если анализ уже был).
export function applyPersonaChoice(ch, kind, rawVal) {
    if (!ch || (kind !== 'ptype' && kind !== 'temper')) return { changed: false, needNote: false, value: '' };
    const isPtype = kind === 'ptype';
    const val = isPtype ? cleanPtype(rawVal) : cleanTemper(rawVal);
    const manualKey = `${kind}Manual`;
    const noteKey = `${kind}Note`;
    const autoKey = `${kind}Auto`;
    if (val) {
        if (!ch[manualKey] && ch[kind] && !ch[autoKey]) {
            ch[autoKey] = { value: ch[kind], note: ch[noteKey] || '' };
        }
        if (ch[kind] === val && ch[manualKey]) return { changed: false, needNote: false, value: val };
        ch[kind] = val;
        ch[manualKey] = true;
        delete ch[noteKey];
        return { changed: true, needNote: true, value: val };
    }
    const wasManual = !!ch[manualKey];
    delete ch[manualKey];
    if (ch[autoKey] && ch[autoKey].value) {
        const same = ch[kind] === ch[autoKey].value && (ch[noteKey] || '') === (ch[autoKey].note || '');
        ch[kind] = ch[autoKey].value;
        if (ch[autoKey].note) ch[noteKey] = ch[autoKey].note;
        else delete ch[noteKey];
        return { changed: wasManual || !same, needNote: false, restored: true, value: ch[kind] };
    }
    const hadVal = !!(ch[kind] || ch[noteKey]);
    delete ch[kind];
    delete ch[noteKey];
    return { changed: wasManual || hadVal, needNote: false, restored: false, value: '' };
}

// Нормализация и очистка состояния дневника при загрузке из истории чата (защита от поддельных .jsonl).
export function sanitizeLoadedState(state) {
    if (!state || typeof state !== 'object') return state;
    const chars = state.characters;
    if (!chars || typeof chars !== 'object') return state;
    const VALID_TONES = new Set(['good', 'bad', 'mid']);
    const VALID_WEIGHTS = new Set(['light', 'medium', 'deep']);
    const VALID_FEAR_STATUS = new Set(['active', 'realized', 'gone']);
    const VALID_TRAIT_KIND = new Set(['base', 'new', 'up', 'down', 'gone']);
    const VALID_BUFF_KIND = new Set(['buff', 'event', 'gift', 'prophecy']);
    for (const c of Object.values(chars)) {
        if (!c || typeof c !== 'object') continue;
        if (c.face !== undefined) c.face = safeFace(c.face, 'neutral');
        if (c.faceSaid !== undefined && !(typeof c.faceSaid === 'string' && Object.hasOwn(FACE_NAMES, c.faceSaid))) delete c.faceSaid;
        if (Array.isArray(c.moodlets)) {
            for (const m of c.moodlets) {
                if (!m || typeof m !== 'object') continue;
                if (m.face !== undefined && !(typeof m.face === 'string' && Object.hasOwn(FACE_NAMES, m.face))) delete m.face;
                m.tone = typeof m.tone === 'string' && VALID_TONES.has(m.tone) ? m.tone : 'mid';
                m.weight = typeof m.weight === 'string' && VALID_WEIGHTS.has(m.weight) ? m.weight : 'medium';
            }
        }
        if (c.born && typeof c.born === 'object') {
            for (const k of ['y', 'm', 'd']) {
                if (c.born[k] !== undefined && c.born[k] !== null) {
                    const v = Number(c.born[k]);
                    if (Number.isFinite(v)) c.born[k] = Math.trunc(v);
                    else delete c.born[k];
                }
            }
        }
        if (Array.isArray(c.fears)) {
            for (const f of c.fears) {
                if (!f || typeof f !== 'object') continue;
                const s = Number(f.strength);
                f.strength = Math.max(1, Math.min(3, Math.round(Number.isFinite(s) ? s : 1)));
                f.status = typeof f.status === 'string' && VALID_FEAR_STATUS.has(f.status) ? f.status : 'active';
            }
        }
        if (c.impression && typeof c.impression === 'object') {
            if (typeof c.impression.now === 'string' && c.impression.now.length >= 195 && !/[.!?…»")]\s*$/.test(c.impression.now)) {
                c.impression.now = trimProse(c.impression.now, 188);
            }
            if (typeof c.impression.why === 'string' && c.impression.why.length >= 195 && !/[.!?…»")]\s*$/.test(c.impression.why)) {
                c.impression.why = trimProse(c.impression.why, 188);
            }
        }
        if (Array.isArray(c.traits)) {
            for (const t of c.traits) {
                if (!t || typeof t !== 'object') continue;
                t.kind = typeof t.kind === 'string' && VALID_TRAIT_KIND.has(t.kind) ? t.kind : 'base';
                if (t.left !== undefined) {
                    const lv = Number(t.left);
                    t.left = Math.max(0, Math.round(Number.isFinite(lv) ? lv : 0));
                }
            }
        }
        if (Array.isArray(c.log)) {
            for (const e of c.log) {
                if (!e || typeof e !== 'object') continue;
                e.type = String(e.type || 'note').replace(/[^a-z0-9_-]/gi, '') || 'note';
            }
        }
        if (Array.isArray(c.buffs)) {
            for (const b of c.buffs) {
                if (!b || typeof b !== 'object') continue;
                b.kind = typeof b.kind === 'string' && VALID_BUFF_KIND.has(b.kind) ? b.kind : 'buff';
                if (b.left !== undefined) {
                    const lv = Number(b.left);
                    b.left = Math.max(0, Math.round(Number.isFinite(lv) ? lv : 0));
                }
                if (b.cost !== undefined) {
                    const cv = Number(b.cost);
                    b.cost = Math.max(0, Math.round(Number.isFinite(cv) ? cv : 0));
                }
                if (b.art) b.art = cleanArt(b.art, b.id || 'b');
            }
        }
        if (Array.isArray(c.shop)) {
            for (const r of c.shop) {
                if (!r || typeof r !== 'object') continue;
                if (r.cost !== undefined) {
                    const cv = Number(r.cost);
                    r.cost = Math.max(0, Math.round(Number.isFinite(cv) ? cv : 0));
                }
                if (r.turns !== undefined) {
                    const tv = Number(r.turns);
                    r.turns = Math.max(0, Math.round(Number.isFinite(tv) ? tv : 0));
                }
                if (r.kind === 'collect' && typeof r.desc === 'string') {
                    r.desc = cleanKeepsakeDesc(r.desc);
                }
            }
        }
        if (Array.isArray(c.collection)) {
            for (const it of c.collection) {
                if (!it || typeof it !== 'object') continue;
                if (it.art) it.art = cleanArt(it.art, it.id || it.title || 'c');
                if (typeof it.desc === 'string') it.desc = cleanKeepsakeDesc(it.desc);
            }
        }
        if (c.chemNow && typeof c.chemNow === 'object' && c.chemNow.score !== undefined) {
            const sv = Number(c.chemNow.score);
            c.chemNow.score = Math.max(-3, Math.min(3, Math.round(Number.isFinite(sv) ? sv : 0)));
        }
        if (Array.isArray(c.attitude)) {
            for (const p of c.attitude) {
                if (p && typeof p === 'object' && p.s !== undefined) {
                    const pv = Number(p.s);
                    p.s = Math.max(-3, Math.min(3, Number.isFinite(pv) ? pv : 0));
                }
            }
        }
        if (c.life && typeof c.life === 'object' && c.life.can !== undefined) {
            c.life.can = c.life.can === 'yes' || c.life.can === 'no' ? c.life.can : '';
        }
    }
    // постоянный реестр полученных вещей и схлопывание старых дублей на витрине (сохраняем SVG-арт!)
    const normObtained = [];
    if (Array.isArray(state.obtainedItems)) {
        for (const x of state.obtainedItems) {
            const rawT = typeof x === 'string' ? x : (x && typeof x === 'object' ? x.title : '');
            const title = String(rawT || '').replace(/\s+/g, ' ').trim().slice(0, 80);
            if (!title || normObtained.some(o => sameKeepsake(o.title, title))) continue;
            const rec = { title };
            if (x && typeof x === 'object') {
                if (x.mes !== undefined && x.mes !== null) rec.mes = x.mes;
                if (x.story) rec.story = true;
            }
            normObtained.push(rec);
        }
    }
    state.obtainedItems = normObtained.slice(-200);
    const seenItems = [];
    const charKeys = [...new Set([...(Array.isArray(state.order) ? state.order : []), ...Object.keys(chars)])];
    for (const k of charKeys) {
        const c = chars[k];
        if (!c || !Array.isArray(c.collection)) continue;
        const kept = [];
        for (const it of c.collection) {
            if (!it || typeof it !== 'object' || !it.title) continue;
            const dup = seenItems.find(x => sameKeepsake(x.title, it.title));
            if (dup) {
                if (!dup.art && it.art) dup.art = it.art;
                continue;
            }
            seenItems.push(it);
            kept.push(it);
            recordObtainedKeepsake(state, it.title, { mes: it.mes ?? null, story: !!it.story });
        }
        c.collection = kept;
    }
    purgeObtainedFromShops(state);
    return state;
}
