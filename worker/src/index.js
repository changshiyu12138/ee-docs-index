const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_API_URL = 'https://api.github.com';
const TOKEN_COOKIE = '__Host-eeidx_gh_token';
const STATE_COOKIE = '__Host-eeidx_oauth_state';
import { handleReaderRequest } from './reader.js';

function appOrigin(env) {
  return String(env.APP_ORIGIN || '').replace(/\/$/, '');
}

function returnPath(env) {
  const value = String(env.APP_RETURN_PATH || '/ee-docs-index/');
  return value.startsWith('/') ? value : '/' + value;
}

function corsHeaders(env) {
  return {
    'Access-Control-Allow-Origin': appOrigin(env),
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Vary': 'Origin'
  };
}

function securityHeaders() {
  return {
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff'
  };
}

function json(data, status, env) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(env),
      ...securityHeaders()
    }
  });
}

function redirect(location, env, headers) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      ...corsHeaders(env),
      ...securityHeaders(),
      ...(headers || {})
    }
  });
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (key !== name) continue;
    try { return decodeURIComponent(part.slice(index + 1).trim()); }
    catch (e) { return part.slice(index + 1).trim(); }
  }
  return '';
}

function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${maxAge}`;
}

function clearCookie(name) {
  return `${name}=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

function randomState() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function authError(env, message) {
  const url = new URL(appOrigin(env) + returnPath(env));
  url.searchParams.set('auth', 'error');
  url.searchParams.set('message', message);
  url.searchParams.set('v', String(Date.now()));
  return redirect(url.toString(), env);
}

async function github(path, token, options) {
  const opts = options || {};
  const headers = new Headers(opts.headers || {});
  headers.set('Accept', 'application/vnd.github+json');
  headers.set('User-Agent', 'eeidx-sync-worker');
  headers.set('Authorization', `Bearer ${token}`);
  if (opts.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return fetch(GITHUB_API_URL + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body
  });
}

async function proxyGitHub(request, env, path, options) {
  const token = readCookie(request, TOKEN_COOKIE);
  if (!token) return json({ message: 'Not authenticated' }, 401, env);
  const upstream = await github(path, token, options);
  const text = await upstream.text();
  const headers = {
    'Content-Type': upstream.headers.get('Content-Type') || 'application/json; charset=utf-8',
    ...corsHeaders(env),
    ...securityHeaders()
  };
  if (upstream.status === 401) headers['Set-Cookie'] = clearCookie(TOKEN_COOKIE);
  return new Response(text || '{}', { status: upstream.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...corsHeaders(env), ...securityHeaders() } });
    }

    if (url.pathname === '/api/pdf' || url.pathname === '/api/translate') {
      const handled = await handleReaderRequest(request, env, url);
      if (handled) return handled;
    }

    if (url.pathname === '/auth/start' && method === 'GET') {
      if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
        return json({ message: 'OAuth is not configured' }, 500, env);
      }
      const state = randomState();
      const callback = `${url.origin}/auth/callback`;
      const authorize = new URL(GITHUB_AUTHORIZE_URL);
      authorize.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
      authorize.searchParams.set('redirect_uri', callback);
      authorize.searchParams.set('scope', 'gist');
      authorize.searchParams.set('state', state);
      authorize.searchParams.set('allow_signup', 'true');
      return redirect(authorize.toString(), env, { 'Set-Cookie': cookie(STATE_COOKIE, state, 600) });
    }

    if (url.pathname === '/auth/callback' && method === 'GET') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state') || '';
      const expected = readCookie(request, STATE_COOKIE);
      if (!code || !safeEqual(state, expected)) {
        return json({ message: 'Invalid OAuth state or missing code' }, 400, env);
      }
      if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
        return json({ message: 'OAuth is not configured' }, 500, env);
      }
      try {
        const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'eeidx-sync-worker'
          },
          body: new URLSearchParams({
            client_id: env.GITHUB_CLIENT_ID,
            client_secret: env.GITHUB_CLIENT_SECRET,
            code,
            redirect_uri: `${url.origin}/auth/callback`
          })
        });
        const data = await tokenResponse.json();
        if (!tokenResponse.ok || data.error || !data.access_token) {
          return authError(env, data.error_description || data.error || 'GitHub 授权失败');
        }
        const target = new URL(appOrigin(env) + returnPath(env));
        target.searchParams.set('auth', 'success');
        target.searchParams.set('v', String(Date.now()));
        const headers = new Headers({
          Location: target.toString(),
          ...corsHeaders(env),
          ...securityHeaders()
        });
        headers.append('Set-Cookie', cookie(TOKEN_COOKIE, data.access_token, 60 * 60 * 24 * 30));
        headers.append('Set-Cookie', clearCookie(STATE_COOKIE));
        return new Response(null, { status: 302, headers });
      } catch (e) {
        return authError(env, '无法连接 GitHub，请稍后重试');
      }
    }

    if (url.pathname === '/auth/logout' && method === 'POST') {
      const headers = new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders(env),
        ...securityHeaders()
      });
      headers.append('Set-Cookie', clearCookie(TOKEN_COOKIE));
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    if (url.pathname === '/api/me' && method === 'GET') {
      return proxyGitHub(request, env, '/user');
    }

    if (url.pathname === '/api/gists' && method === 'GET') {
      return proxyGitHub(request, env, '/gists' + url.search);
    }

    if (url.pathname === '/api/gists' && method === 'POST') {
      const body = await request.text();
      return proxyGitHub(request, env, '/gists', { method: 'POST', body });
    }

    const gistMatch = url.pathname.match(/^\/api\/gists\/([A-Za-z0-9]+)$/);
    if (gistMatch && method === 'PATCH') {
      const body = await request.text();
      return proxyGitHub(request, env, `/gists/${gistMatch[1]}`, { method: 'PATCH', body });
    }

    return json({ message: 'Not found' }, 404, env);
  }
};
