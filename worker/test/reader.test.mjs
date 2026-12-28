import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const env = { APP_ORIGIN: 'https://example.com' };
const request = (path, options = {}) => new Request('https://worker.test' + path, {
  ...options,
  headers: { Origin: 'https://example.com', ...(options.headers || {}) }
});

test('pdf proxy rejects documents outside the five-document allowlist', async () => {
  const res = await worker.fetch(request('/api/pdf?id=UNKNOWN'), env);
  assert.equal(res.status, 404);
});

test('pdf proxy returns a valid PDF with CORS and cache headers', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF'), {
    status: 200,
    headers: { 'Content-Type': 'application/pdf' }
  });
  try {
    const res = await worker.fetch(request('/api/pdf?id=SLYT799'), env);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Content-Type'), 'application/pdf');
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://example.com');
    assert.match(res.headers.get('Cache-Control'), /public/);
    const text = await res.text();
    assert.ok(text.startsWith('%PDF-'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('pdf proxy accepts validated vendor PDF URLs for on-demand translation', async () => {
  const originalFetch = globalThis.fetch;
  let requested = '';
  globalThis.fetch = async url => {
    requested = String(url);
    return new Response(new TextEncoder().encode('%PDF-1.4\n%%EOF'), { status: 200 });
  };
  try {
    const target = encodeURIComponent('https://www.ti.com/lit/an/slyt499/slyt499.pdf');
    const res = await worker.fetch(request(`/api/pdf?id=SLYT499&url=${target}`), env);
    assert.equal(res.status, 200);
    assert.equal(requested, 'https://www.ti.com/lit/an/slyt499/slyt499.pdf');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('pdf proxy rejects disallowed hosts and non-PDF URLs', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('fetch should not be called'); };
  try {
    const badHost = encodeURIComponent('https://example.com/file.pdf');
    const nonPdf = encodeURIComponent('https://www.ti.com/lit/an/slyt499/');
    assert.equal((await worker.fetch(request(`/api/pdf?id=X&url=${badHost}`), env)).status, 404);
    assert.equal((await worker.fetch(request(`/api/pdf?id=X&url=${nonPdf}`), env)).status, 404);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('pdf proxy accepts newly added vendor PDF hosts and leading bytes before %PDF-', async () => {
  const originalFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (url, init) => {
    seen.push({ url: String(url), referer: init && init.headers && init.headers.Referer });
    return new Response(new TextEncoder().encode('\n  %PDF-1.7\n%%EOF'), { status: 200 });
  };
  try {
    const urls = [
      'https://www.ti.com.cn/lit/an/slyt867/slyt867.pdf',
      'https://statics.cirrus.com/pubs/appNote/AN321.pdf',
      'https://www.vishay.com/docs/12345/appnote.pdf',
      'https://www.te.com/content/dam/te-com/documents/guide.pdf',
      'https://www.molex.com/content/dam/molex/guide.pdf'
    ];
    for (const u of urls) {
      const res = await worker.fetch(request(`/api/pdf?id=TEST&url=${encodeURIComponent(u)}`), env);
      assert.equal(res.status, 200, `Expected 200 for ${u}`);
    }
    assert.equal(seen.length, urls.length);
    assert.equal(seen[0].referer, 'https://www.ti.com.cn/');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('translation aggregation falls back to MyMemory when Google fails', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    if (String(url).includes('translate.googleapis.com')) return new Response('blocked', { status: 429 });
    if (String(url).includes('api.mymemory.translated.net')) {
      return new Response(JSON.stringify({ responseStatus: 200, responseData: { translatedText: '你好' } }), { status: 200 });
    }
    throw new Error('Unexpected provider');
  };
  try {
    const res = await worker.fetch(request('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello' })
    }), env);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { text: '你好', provider: 'mymemory' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('translation aggregation reports failure when every provider fails', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('down', { status: 503 });
  try {
    const res = await worker.fetch(request('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello' })
    }), env);
    assert.equal(res.status, 502);
    const data = await res.json();
    assert.match(data.message, /All free translation providers failed/);
    assert.equal(data.providers.length, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
