// LIFE OS API — Cloudflare Pages Function backed by D1.
const COOKIE = 'lifeos_session';
const SESSION_DAYS = 180;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

function bufToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken(bytes = 32) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return bufToHex(d);
}

async function pbkdf2(passcode, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 50000, hash: 'SHA-256' },
    key,
    256,
  );
  return bufToHex(bits);
}

function getCookie(request, name) {
  const raw = request.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function sessionCookie(token, maxAge) {
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

async function currentUser(request, env) {
  const token = getCookie(request, COOKIE);
  if (!token) return null;
  const hash = await sha256(token);
  const row = await env.DB.prepare(
    `SELECT s.user_id AS id, s.expires_at AS expires_at, u.name AS name
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`,
  )
    .bind(hash)
    .first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
    return null;
  }
  return { id: row.id, name: row.name, tokenHash: hash };
}


async function bumpFailure(env, ip) {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT count, first_at FROM login_attempts WHERE ip = ?').bind(ip).first();
  if (!row) {
    await env.DB.prepare('INSERT INTO login_attempts (ip, count, first_at) VALUES (?,?,?)').bind(ip, 1, new Date(now).toISOString()).run();
    return;
  }
  const first = new Date(row.first_at).getTime();
  if (now - first > 15 * 60 * 1000) {
    await env.DB.prepare('UPDATE login_attempts SET count = 1, first_at = ? WHERE ip = ?').bind(new Date(now).toISOString(), ip).run();
  } else {
    await env.DB.prepare('UPDATE login_attempts SET count = count + 1 WHERE ip = ?').bind(ip).run();
  }
}

async function isLocked(env, ip) {
  const row = await env.DB.prepare('SELECT count, first_at FROM login_attempts WHERE ip = ?').bind(ip).first();
  if (!row) return false;
  if (Date.now() - new Date(row.first_at).getTime() > 15 * 60 * 1000) return false;
  return row.count >= 6;
}

async function clearFailures(env, ip) {
  await env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip).run();
}

async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

const MODULE_RE = /^[a-z0-9_-]{1,40}$/;

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = request.method.toUpperCase();

  try {
    if (!env.DB) return json({ error: 'no_database' }, 500);

    if (path === '/me' && method === 'GET') {
      const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
      const setup = (count?.n || 0) > 0;
      const user = setup ? await currentUser(request, env) : null;
      return json({ setup, name: user?.name || null, authed: !!user });
    }

    if (path === '/setup' && method === 'POST') {
      const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
      if ((count?.n || 0) > 0) return json({ error: 'already_setup' }, 409);
      const body = await readBody(request);
      const name = String(body.name || '').trim().slice(0, 60);
      const passcode = String(body.passcode || '');
      if (passcode.length < 4) return json({ error: 'weak_passcode' }, 400);
      const salt = randomToken(16);
      const hash = await pbkdf2(passcode, salt);
      const id = 'u_' + randomToken(8);
      await env.DB.prepare('INSERT INTO users (id, name, passcode_hash, salt, created_at) VALUES (?,?,?,?,?)')
        .bind(id, name || 'Owner', hash, salt, new Date().toISOString())
        .run();
      const token = randomToken();
      const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
      await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)')
        .bind(await sha256(token), id, new Date().toISOString(), expires)
        .run();
      return json({ ok: true, name: name || 'Owner' }, 200, {
        'set-cookie': sessionCookie(token, SESSION_DAYS * 86400),
      });
    }

    if (path === '/login' && method === 'POST') {
      const body = await readBody(request);
      const passcode = String(body.passcode || '');
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      if (await isLocked(env, ip)) return json({ error: 'too_many_attempts' }, 429);
      const user = await env.DB.prepare('SELECT id, name, passcode_hash, salt FROM users LIMIT 1').first();
      if (!user) return json({ error: 'not_setup' }, 409);
      const hash = await pbkdf2(passcode, user.salt);
      if (hash !== user.passcode_hash) {
        await bumpFailure(env, ip);
        return json({ error: 'bad_passcode' }, 401);
      }
      await clearFailures(env, ip);
      const token = randomToken();
      const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
      await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)')
        .bind(await sha256(token), user.id, new Date().toISOString(), expires)
        .run();
      return json({ ok: true, name: user.name }, 200, { 'set-cookie': sessionCookie(token, SESSION_DAYS * 86400) });
    }

    if (path === '/logout' && method === 'POST') {
      const user = await currentUser(request, env);
      if (user) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(user.tokenHash).run();
      return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0) });
    }

    // Everything below requires a session.
    const user = await currentUser(request, env);
    if (!user) return json({ error: 'unauthorized' }, 401);

    if (path === '/state' && method === 'GET') {
      const { results } = await env.DB.prepare('SELECT module, body, updated_at FROM docs WHERE user_id = ?')
        .bind(user.id)
        .all();
      const docs = {};
      let updatedAt = null;
      for (const row of results || []) {
        try {
          docs[row.module] = JSON.parse(row.body);
        } catch {
          docs[row.module] = null;
        }
        if (!updatedAt || row.updated_at > updatedAt) updatedAt = row.updated_at;
      }
      return json({ docs, updatedAt, name: user.name });
    }

    if (path === '/doc' && method === 'PUT') {
      const body = await readBody(request);
      const module = String(body.module || '');
      if (!MODULE_RE.test(module)) return json({ error: 'bad_module' }, 400);
      const payload = JSON.stringify(body.body ?? null);
      if (payload.length > 2_000_000) return json({ error: 'too_large' }, 413);
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO docs (user_id, module, body, updated_at) VALUES (?,?,?,?)
         ON CONFLICT(user_id, module) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
      )
        .bind(user.id, module, payload, now)
        .run();
      return json({ ok: true, module, updatedAt: now });
    }

    if (path === '/restore' && method === 'POST') {
      const body = await readBody(request);
      const docs = body.docs || {};
      const now = new Date().toISOString();
      let n = 0;
      for (const [module, value] of Object.entries(docs)) {
        if (!MODULE_RE.test(module)) continue;
        await env.DB.prepare(
          `INSERT INTO docs (user_id, module, body, updated_at) VALUES (?,?,?,?)
           ON CONFLICT(user_id, module) DO UPDATE SET body = excluded.body, updated_at = excluded.updated_at`,
        )
          .bind(user.id, module, JSON.stringify(value ?? null), now)
          .run();
        n++;
      }
      return json({ ok: true, modules: n });
    }

    if (path === '/passcode' && method === 'POST') {
      const body = await readBody(request);
      const next = String(body.passcode || '');
      if (next.length < 4) return json({ error: 'weak_passcode' }, 400);
      const row = await env.DB.prepare('SELECT salt, passcode_hash FROM users WHERE id = ?').bind(user.id).first();
      const current = await pbkdf2(String(body.current || ''), row.salt);
      if (current !== row.passcode_hash) return json({ error: 'bad_passcode' }, 401);
      const salt = randomToken(16);
      const hash = await pbkdf2(next, salt);
      await env.DB.prepare('UPDATE users SET passcode_hash = ?, salt = ? WHERE id = ?').bind(hash, salt, user.id).run();
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(user.id, user.tokenHash).run();
      return json({ ok: true });
    }

    return json({ error: 'not_found' }, 404);
  } catch (err) {
    return json({ error: 'server_error', detail: String(err && err.message ? err.message : err) }, 500);
  }
}
