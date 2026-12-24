import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

const env = {
  APP_ORIGIN: 'https://example.com',
  APP_RETURN_PATH: '/ee-docs-index/',
  GITHUB_CLIENT_ID: 'client-id',
  GITHUB_CLIENT_SECRET: 'client-secret'
};
const origin = 'https://example.com';

function request(path, options = {}) {
  return new Request('https://worker.test' + path, {
    ...options,
    headers: { Origin: origin, ...(options.headers || {}) }
  });
}

test('auth/start redirects to GitHub with state and a secure state cookie', async () => {
  const res = await worker.fetch(request('/auth/start'), env);
  assert.equal(res.status, 302);
  const location = new URL(res.headers.get('Location'));
  assert.equal(location.origin, 'https://github.com');
  assert.equal(location.searchParams.get('client_id'), 'client-id');
  assert.equal(location.searchParams.get('scope'), 'gist');
  assert.ok(location.searchParams.get('state'));
  const setCookie = res.headers.get('Set-Cookie') || '';
  assert.ok(setCookie.includes('__Host-eeidx_oauth_state'));
  assert.ok(setCookie.includes('HttpOnly'));
  assert.ok(setCookie.includes('Secure'));
  assert.ok(setCookie.includes('SameSite=None'));
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), origin);
});

test('api/me rejects unauthenticated requests', async () => {
  const res = await worker.fetch(request('/api/me'), env);
  assert.equal(res.status, 401);
  assert.equal(res.headers.get('Access-Control-Allow-Credentials'), 'true');
  assert.deepEqual(await res.json(), { message: 'Not authenticated' });
});

test('auth/callback rejects missing or mismatched state', async () => {
  const res = await worker.fetch(request('/auth/callback?code=fake&state=wrong'), env);
  assert.equal(res.status, 400);
});

test('auth/callback exchanges a valid code and sets the session cookie', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://github.com/login/oauth/access_token');
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('client_id'), 'client-id');
    assert.equal(body.get('client_secret'), 'client-secret');
    assert.equal(body.get('code'), 'valid-code');
    return new Response(JSON.stringify({ access_token: 'gh-token' }), { status: 200 });
  };
  try {
    const res = await worker.fetch(request('/auth/callback?code=valid-code&state=expected', {
      headers: { Cookie: '__Host-eeidx_oauth_state=expected' }
    }), env);
    assert.equal(res.status, 302);
    const location = new URL(res.headers.get('Location'));
    assert.equal(location.origin, 'https://example.com');
    assert.equal(location.pathname, '/ee-docs-index/');
    assert.equal(location.searchParams.get('auth'), 'success');
    assert.ok(location.searchParams.get('v'));
    const cookies = res.headers.get('Set-Cookie') || '';
    assert.ok(cookies.includes('__Host-eeidx_gh_token=gh-token'));
    assert.ok(cookies.includes('__Host-eeidx_oauth_state='));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('api/me proxies GitHub with the HttpOnly session token', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.github.com/user');
    assert.equal(options.headers.get('Authorization'), 'Bearer gh-token');
    return new Response(JSON.stringify({ login: 'tester' }), { status: 200 });
  };
  try {
    const res = await worker.fetch(request('/api/me', {
      headers: { Cookie: '__Host-eeidx_gh_token=gh-token' }
    }), env);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { login: 'tester' });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('api/gists PATCH forwards the v2 payload', async () => {
  const originalFetch = globalThis.fetch;
  let received;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, 'https://api.github.com/gists/abc123');
    assert.equal(options.method, 'PATCH');
    received = JSON.parse(options.body);
    return new Response(JSON.stringify({ id: 'abc123' }), { status: 200 });
  };
  try {
    const payload = { files: { 'progress.json': { content: '{"version":2}' } } };
    const res = await worker.fetch(request('/api/gists/abc123', {
      method: 'PATCH',
      headers: { Cookie: '__Host-eeidx_gh_token=gh-token', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }), env);
    assert.equal(res.status, 200);
    assert.deepEqual(received, payload);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('auth/logout clears the session cookie', async () => {
  const res = await worker.fetch(request('/auth/logout', { method: 'POST' }), env);
  assert.equal(res.status, 200);
  assert.ok((res.headers.get('Set-Cookie') || '').includes('__Host-eeidx_gh_token='));
  assert.ok((res.headers.get('Set-Cookie') || '').includes('Max-Age=0'));
});
