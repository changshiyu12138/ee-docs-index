import { BILINGUAL_DOCS } from './bilingual-config.js';

const MAX_TRANSLATE_CHARS = 12000;
const MAX_PDF_BYTES = 20 * 1024 * 1024;
const ALLOWED_PDF_HOSTS = [
  'ti.com', 'ti.com.cn', 'analog.com', 'st.com', 'nxp.com', 'renesas.com', 'microchip.com',
  'infineon.com', 'onsemi.com', 'wolfspeed.com', 'rohm.com', 'monolithicpower.com',
  'nexperia.com', 'cirrus.com', 'vishay.com', 'te.com', 'molex.com'
];

function safePdfUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (!ALLOWED_PDF_HOSTS.some(host => url.hostname === host || url.hostname.endsWith('.' + host))) return null;
    if (!url.pathname.toLowerCase().endsWith('.pdf')) return null;
    return url.toString();
  } catch (e) { return null; }
}

function cors(env) {
  return {
    'Access-Control-Allow-Origin': String(env.APP_ORIGIN || '').replace(/\/$/, ''),
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Vary': 'Origin'
  };
}

function json(data, status, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...cors(env)
    }
  });
}

function decodeHtml(value) {
  return String(value || '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function translateGoogle(text) {
  const endpoints = [
    {
      url: new URL('https://clients5.google.com/translate_a/t'),
      params: { client: 'dict-chrome-ex', sl: 'en', tl: 'zh-CN', q: text }
    },
    {
      url: new URL('https://translate.googleapis.com/translate_a/single'),
      params: { client: 'gtx', sl: 'en', tl: 'zh-CN', dt: 't', q: text }
    }
  ];
  let lastError = null;
  for (const endpoint of endpoints) {
    try {
      Object.entries(endpoint.params).forEach(([key, value]) => endpoint.url.searchParams.set(key, value));
      const res = await fetch(endpoint.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
          'Accept-Language': 'en-US,en;q=0.9',
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(20000)
      });
      if (!res.ok) throw new Error('Google Translate HTTP ' + res.status);
      const data = await res.json();
      let translated = '';
      if (Array.isArray(data) && typeof data[0] === 'string') translated = data.join('');
      else if (Array.isArray(data && data[0])) translated = data[0].map(part => Array.isArray(part) ? part[0] : '').join('');
      if (!translated.trim()) throw new Error('Google Translate returned empty text');
      return translated;
    } catch (e) { lastError = e; }
  }
  throw lastError || new Error('Google Translate failed');
}

async function translateMyMemory(text) {
  const url = new URL('https://api.mymemory.translated.net/get');
  url.searchParams.set('q', text);
  url.searchParams.set('langpair', 'en|zh-CN');
  const res = await fetch(url, {
    headers: { 'User-Agent': 'eeidx-bilingual-reader', Accept: 'application/json' },
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error('MyMemory HTTP ' + res.status);
  const data = await res.json();
  if (data.responseStatus !== 200 || data.quotaFinished) {
    throw new Error(data.responseDetails || 'MyMemory quota exhausted');
  }
  const translated = decodeHtml(data.responseData && data.responseData.translatedText);
  if (!translated.trim()) throw new Error('MyMemory returned empty text');
  return translated;
}

async function translateLibreTranslate(text, env) {
  const endpoint = String(env.LIBRETRANSLATE_URL || 'https://libretranslate.com/translate');
  const body = { q: text, source: 'en', target: 'zh', format: 'text' };
  if (env.LIBRETRANSLATE_API_KEY) body.api_key = env.LIBRETRANSLATE_API_KEY;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'eeidx-bilingual-reader' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error('LibreTranslate HTTP ' + res.status);
  const data = await res.json();
  const translated = String(data.translatedText || '').trim();
  if (!translated) throw new Error('LibreTranslate returned empty text');
  return translated;
}

async function translateFree(text, env) {
  const providers = [
    ['google', () => translateGoogle(text)],
    ['mymemory', () => translateMyMemory(text)],
    ['libretranslate', () => translateLibreTranslate(text, env)]
  ];
  const errors = [];
  for (const [name, run] of providers) {
    try {
      const translated = await run();
      if (translated && translated.trim()) return { text: translated.trim(), provider: name };
    } catch (e) {
      errors.push(name + ': ' + (e && e.message ? e.message : String(e)));
    }
  }
  const err = new Error('All free translation providers failed');
  err.providers = errors;
  throw err;
}

async function handlePdf(request, env, url) {
  const id = url.searchParams.get('id') || '';
  const upstreamUrl = BILINGUAL_DOCS[id] || safePdfUrl(url.searchParams.get('url'));
  if (!upstreamUrl) return json({ message: 'Document is not enabled for bilingual reading' }, 404, env);

  try {
    const upstreamOrigin = new URL(upstreamUrl).origin + '/';
    const upstream = await fetch(upstreamUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
        Accept: 'application/pdf,*/*',
        Referer: upstreamOrigin
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(30000),
      cf: { cacheTtl: 86400, cacheEverything: true }
    });
    if (!upstream.ok) return json({ message: 'PDF source returned HTTP ' + upstream.status }, upstream.status, env);
    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength > MAX_PDF_BYTES) return json({ message: 'PDF is too large for the MVP reader' }, 413, env);
    const head = new TextDecoder('latin1').decode(buffer.slice(0, 1024));
    if (!head.includes('%PDF-')) return json({ message: 'PDF source did not return a valid PDF' }, 502, env);
    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Length': String(buffer.byteLength),
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': String(env.APP_ORIGIN || '').replace(/\/$/, ''),
        'Access-Control-Expose-Headers': 'Content-Length, Accept-Ranges, Content-Range',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (e) {
    return json({ message: 'Unable to fetch PDF: ' + (e && e.message ? e.message : String(e)) }, 502, env);
  }
}

async function handleTranslate(request, env) {
  let data;
  try { data = await request.json(); }
  catch (e) { return json({ message: 'Invalid JSON body' }, 400, env); }
  const text = String(data && data.text || '').trim();
  if (!text) return json({ message: 'Text is required' }, 400, env);
  if (text.length > MAX_TRANSLATE_CHARS) return json({ message: 'Text is too long' }, 413, env);
  try {
    const result = await translateFree(text, env);
    return json(result, 200, env);
  } catch (e) {
    return json({ message: e.message, providers: e.providers || [] }, 502, env);
  }
}

export async function handleReaderRequest(request, env, url) {
  if (url.pathname === '/api/pdf' && request.method === 'GET') return handlePdf(request, env, url);
  if (url.pathname === '/api/translate' && request.method === 'POST') return handleTranslate(request, env);
  return null;
}
