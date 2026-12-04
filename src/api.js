// Отдельное подключение для дневника: OpenRouter, свой OpenAI-совместимый адрес или Google Gemini.
// Запросы идут прямо из браузера, как в расширениях для картинок.

import { thinkingBody } from './core.js';

export const API_KINDS = [
    ['profile', 'профиль подключения таверны'],
    ['openrouter', 'OpenRouter'],
    ['openai', 'свой адрес (OpenAI-совместимый)'],
    ['gemini', 'Google Gemini (AI Studio)'],
];

const OPENROUTER = 'https://openrouter.ai/api/v1';
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';

// Ключ живёт только в настройках таверны. Сюда он попадает на время запроса и уходит
// только в заголовке выбранному сервису: не в адресе, не в логах, не в чате.
function cleanKey(key) {
    return String(key ?? '').trim().replace(/^Bearer\s+/i, '').replace(/[^\x21-\x7e]/g, '');
}
// Из текста ошибки убираем всё, что похоже на ключ: сервисы иногда повторяют присланный ключ в ответе
export function scrubSecrets(text, keys = []) {
    let t = String(text || '');
    for (const k of keys) { const c = cleanKey(k); if (c.length >= 6) t = t.split(c).join('•••'); }
    return t
        .replace(/\b(sk|rk|pk)-[A-Za-z0-9_\-]{8,}/g, '•••')
        .replace(/\bAIza[0-9A-Za-z_\-]{20,}/g, '•••')
        .replace(/\b(Bearer)\s+[A-Za-z0-9._\-]{8,}/gi, '$1 •••')
        .replace(/([?&](key|api_key|apikey|token)=)[^&\s]+/gi, '$1•••');
}
const geminiHeaders = key => ({ 'Content-Type': 'application/json', 'x-goog-api-key': key });

export function baseUrl(s) {
    if (s.apiKind === 'openrouter') return OPENROUTER;
    if (s.apiKind === 'gemini') return GEMINI;
    let url = String(s.apiEndpoint || '').trim().replace(/\/+$/, '');
    url = url.replace(/\/chat\/completions$/i, '').replace(/\/models$/i, '');
    if (url && !/^https?:\/\//i.test(url)) return '';
    return url;
}

// Что не заполнено — чтобы подсказать человеку, а не падать с непонятной ошибкой.
export function missingFields(s) {
    if (s.apiKind === 'profile') return s.profileId ? [] : ['профиль'];
    const out = [];
    if (s.apiKind === 'openai' && !baseUrl(s)) out.push('адрес');
    if (!cleanKey(s.apiKey)) out.push('ключ');
    if (!s.apiModel) out.push('модель');
    return out;
}

async function readError(res, key = '') {
    let text = '';
    try {
        text = await res.text();
        const j = JSON.parse(text);
        text = (j.error && (j.error.message || j.error)) || j.message || text;
    } catch { /* как есть */ }
    return `${res.status}: ${scrubSecrets(String(text).slice(0, 300), [key])}`;
}

export async function fetchModels(s, fetchImpl = fetch) {
    const key = cleanKey(s.apiKey);
    if (s.apiKind === 'gemini') {
        const res = await fetchImpl(`${GEMINI}/models?pageSize=200`, { headers: { 'x-goog-api-key': key } });
        if (!res.ok) throw new Error(await readError(res, key));
        const data = await res.json();
        return (data.models || [])
            .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
            .map(m => String(m.name).replace(/^models\//, ''))
            .sort();
    }
    const base = baseUrl(s);
    if (!base) throw new Error('не указан адрес');
    const res = await fetchImpl(`${base}/models`, { headers: key ? { Authorization: `Bearer ${key}` } : {} });
    if (!res.ok) throw new Error(await readError(res, key));
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.data || data.models || []);
    return list.map(m => (typeof m === 'string' ? m : m.id || m.name)).filter(Boolean).sort();
}

// Читает поток SSE: на каждую строку «data: …» вызывает onData(разобранный JSON).
async function readSse(res, onData) {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (!data || data === '[DONE]') continue;
            try { onData(JSON.parse(data)); } catch { /* неполная строка — пропускаем */ }
        }
    }
}

// onText(весь текст на сейчас, размышления на сейчас) — если передан, ответ идёт потоком.
export async function chatRequest(s, system, user, maxTokens, fetchImpl = fetch, onText = null) {
    const think = thinkingBody(s.thinking);
    const budget = { low: 1024, medium: 4096, high: 12000 }[s.thinking];
    const key = cleanKey(s.apiKey);
    if (s.apiKind === 'gemini' && onText) {
        const res = await fetchImpl(`${GEMINI}/models/${encodeURIComponent(s.apiModel)}:streamGenerateContent?alt=sse`, {
            method: 'POST',
            headers: geminiHeaders(key),
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: system }] },
                contents: [{ role: 'user', parts: [{ text: user }] }],
                generationConfig: Object.assign({ maxOutputTokens: maxTokens, temperature: 0.7 }, budget ? { thinkingConfig: { thinkingBudget: Math.min(budget, Math.floor(maxTokens / 2)) } } : {}),
            }),
        });
        if (!res.ok) throw new Error(await readError(res, key));
        let text = '';
        let think = '';
        await readSse(res, d => {
            const parts = (d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts) || [];
            for (const p of parts) {
                if (p.thought) think += p.text || '';
                else text += p.text || '';
            }
            onText(text, think);
        });
        if (!text) throw new Error('модель вернула пустой ответ');
        return text;
    }
    if (s.apiKind === 'gemini') {
        const res = await fetchImpl(`${GEMINI}/models/${encodeURIComponent(s.apiModel)}:generateContent`, {
            method: 'POST',
            headers: geminiHeaders(key),
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: system }] },
                contents: [{ role: 'user', parts: [{ text: user }] }],
                generationConfig: Object.assign({ maxOutputTokens: maxTokens, temperature: 0.7 }, budget ? { thinkingConfig: { thinkingBudget: Math.min(budget, Math.floor(maxTokens / 2)) } } : {}),
            }),
        });
        if (!res.ok) throw new Error(await readError(res, key));
        const data = await res.json();
        const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
        const text = parts.filter(p => !p.thought).map(p => p.text || '').join('');
        if (!text) throw new Error('модель вернула пустой ответ');
        return text;
    }
    const base = baseUrl(s);
    const headers = { 'Content-Type': 'application/json' };
    if (key) headers.Authorization = `Bearer ${key}`;
    if (s.apiKind === 'openrouter') {
        headers['HTTP-Referer'] = 'https://github.com/sloppyvrush/SillyTavern-InnerWorld'; // адрес своей таверны сервису не сообщаем
        headers['X-Title'] = 'Inner World (SillyTavern)';
    }
    const res = await fetchImpl(`${base}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            model: s.apiModel,
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
            max_tokens: maxTokens,
            temperature: 0.7,
            ...think,
            ...(onText ? { stream: true } : {}),
        }),
    });
    if (!res.ok) throw new Error(await readError(res, key));
    if (onText && res.body && /event-stream/i.test(res.headers.get('content-type') || '')) {
        let text = '';
        let think = '';
        await readSse(res, d => {
            const delta = d.choices && d.choices[0] && (d.choices[0].delta || d.choices[0].message) || {};
            const c = delta.content;
            if (typeof c === 'string') text += c;
            else if (Array.isArray(c)) text += c.map(x => x.text || '').join('');
            const r = delta.reasoning || delta.reasoning_content;
            if (typeof r === 'string') think += r;
            onText(text, think);
        });
        if (!text) throw new Error('модель вернула пустой ответ');
        return text;
    }
    const data = await res.json();
    const msg = data.choices && data.choices[0] && (data.choices[0].message || data.choices[0]);
    const text = msg && (msg.content ?? msg.text);
    if (!text) throw new Error('модель вернула пустой ответ');
    return Array.isArray(text) ? text.map(p => p.text || '').join('') : String(text);
}
