async function req(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    const err = new Error(data.error || 'request_failed');
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

export const api = {
  me: () => req('/me'),
  setup: (name, passcode) => req('/setup', { method: 'POST', body: { name, passcode } }),
  login: (passcode) => req('/login', { method: 'POST', body: { passcode } }),
  logout: () => req('/logout', { method: 'POST' }),
  state: () => req('/state'),
  putDoc: (module, body) => req('/doc', { method: 'PUT', body: { module, body } }),
  restore: (docs) => req('/restore', { method: 'POST', body: { docs } }),
  passcode: (current, passcode) => req('/passcode', { method: 'POST', body: { current, passcode } }),
};
