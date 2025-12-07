import { Platform } from 'react-native';
// Allow override via Expo env (e.g. EXPO_PUBLIC_API_BASE_URL) or fallback to local dev
export const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'; // For production set EXPO_PUBLIC_API_BASE_URL=https://your-service.onrender.com

export async function fetchItems(page = 1) {
  const res = await fetch(`${BASE_URL}/api/items/?page=${page}`);
  if (!res.ok) throw new Error('Failed to load items');
  return await res.json(); // paginated: {count, next, previous, results}
}

export async function fetchItem(id) {
  const res = await fetch(`${BASE_URL}/api/items/${id}/`, { credentials: 'include' });
  if (!res.ok) throw new Error('Failed to load item');
  return await res.json();
}

export async function createItem(token, data) {
  const form = new FormData();
  // Primitive fields
  form.append('name', data.name);
  form.append('category', data.category);
  if (data.description) form.append('description', data.description);
  form.append('date_found', data.date_found);
  // Image (if provided)
  if (data.image && data.image.uri) {
    if (Platform.OS === 'web') {
      // Convert to Blob for web fetch compatibility
      const blob = await uriToBlob(data.image.uri);
      form.append('image', blob, data.image.name || 'upload.jpg');
    } else {
      form.append('image', {
        uri: data.image.uri,
        name: data.image.name || 'upload.jpg',
        type: data.image.type || 'image/jpeg'
      });
    }
  }
  const res = await fetch(`${BASE_URL}/api/items/`, {
    method: 'POST',
    headers: { 'Authorization': `Token ${token}` },
    body: form,
  });
  if (!res.ok) {
    let detail = await safeRead(res);
    console.log('Item POST failed', res.status, detail);
    throw new Error(detail || `Failed to create item (${res.status})`);
  }
  return await res.json();
}

async function uriToBlob(uri){
  const res = await fetch(uri);
  return await res.blob();
}

async function safeRead(res){
  try {
    const text = await res.text();
    try {
      const js = JSON.parse(text);
      if (js.detail) return js.detail;
      if (typeof js === 'object' && js !== null) {
        // Flatten field errors {field: [msg,...]}
        return Object.entries(js).map(([k,v]) => `${k}: ${Array.isArray(v)? v.join('; '): v}`).join('\n');
      }
      return text;
    } catch { return text; }
  } catch { return ''; }
}

export async function ping() {
  try {
    const res = await fetch(`${BASE_URL}/api/items/`);
    return { ok: res.ok, status: res.status };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export async function register(username, password, first_name = '', last_name = '', email = '', gender = 'unspecified') {
  const res = await fetch(`${BASE_URL}/api/items/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, first_name, last_name, email, gender })
  });
  if (!res.ok) {
    let text = 'Registration failed';
    try { const js = await res.json(); if (js.detail) text = js.detail; } catch {}
    throw new Error(text);
  }
  return await res.json();
}

export async function login(username, password) {
  const res = await fetch(`${BASE_URL}/api/items/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = null; }
  if (!res.ok) {
    // Prefer structured error from backend if available
    const msg = (data && (data.detail || data.error)) || text || `Login failed (${res.status})`;
    throw new Error(msg);
  }
  return data || {};
}

export async function updateItemClaimed(token, id, claimed) {
  const url = `${BASE_URL}/api/items/${id}/`;
  // Build headers and opts
  const headers = { 'Accept': 'application/json' };
  if (token) headers['Authorization'] = `Token ${token}`;
  const opts = {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ claimed }),
  };
  if (!token) opts.credentials = 'include';

  try {
    // Log request details (do not print token value)
    console.log('[API] PATCH', url, { method: opts.method, credentials: opts.credentials, body: { claimed } });
    const res = await fetch(url, opts);
    const text = await res.clone().text();
    console.log('[API] PATCH response', url, 'status=', res.status, 'body=', text);
    if (!res.ok) {
      let detail;
      try { detail = text ? JSON.parse(text) : text; } catch { detail = text; }
      throw new Error(detail || `Failed to update claimed (${res.status})`);
    }
    try { return await res.json(); } catch { return null; }
  } catch (err) {
    console.error('[API] PATCH error', url, err);
    throw err;
  }
}

export async function updateItemFound(token, id, found) {
  const url = `${BASE_URL}/api/items/${id}/`;
  const headers = { 'Accept': 'application/json', 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Token ${token}`;
  const opts = {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ found }),
  };
  if (!token) opts.credentials = 'include';

  try {
    console.log('[API] PATCH found', url, { found, hasToken: !!token });
    const res = await fetch(url, opts);
    const text = await res.clone().text();
    console.log('[API] PATCH found response', url, 'status=', res.status, 'body=', text);
    if (!res.ok) {
      let detail;
      try { detail = text ? JSON.parse(text) : text; } catch { detail = text; }
      throw new Error(detail || `Failed to update found (${res.status})`);
    }
    try { return await res.json(); } catch { return null; }
  } catch (err) {
    console.error('[API] PATCH found error', url, err);
    throw err;
  }
}
