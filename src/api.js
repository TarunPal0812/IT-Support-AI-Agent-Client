const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

function getToken() {
  return localStorage.getItem('it_support_token') || '';
}

function authHeaders(extra = {}) {
  const token = getToken();
  const headers = { 'Accept': 'application/json', ...extra };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export async function loginApi(password) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Login failed');
  return data;
}

export async function verifyAuthApi() {
  const res = await fetch(`${BASE_URL}/api/auth/verify`, {
    method: 'POST',
    headers: authHeaders(),
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${BASE_URL}/api/health`, {
      headers: { 'Accept': 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Health check failed:', err);
    throw err;
  }
}

export async function sendChatQuestion(question, threadId = null) {
  const payload = { question };
  if (threadId) payload.thread_id = threadId;

  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    if (res.status === 429) throw new Error('RATE_LIMITED: ' + (data.detail || 'Too many chat requests. Please wait a minute.'));
    throw new Error(data.detail || 'Failed to process chat query');
  }
  return data;
}

export async function sendChatQuestionStream(
  question,
  threadId = null,
  { onToken, onTrace, onDone, onError } = {}
) {
  const payload = { question };
  if (threadId) payload.thread_id = threadId;

  const res = await fetch(`${BASE_URL}/api/chat/stream`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json', 'Accept': 'text/event-stream' }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    const errorData = await res.json().catch(() => ({}));
    if (res.status === 429) {
      throw new Error(errorData.detail || 'Rate limit reached: Maximum 20 requests per minute. Please wait.');
    }
    throw new Error(errorData.detail || `HTTP ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const processChunk = (chunk) => {
    const lines = chunk.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.replace(/^data:\s*/, '');
      try {
        const data = JSON.parse(jsonStr);
        if (data.type === 'token') {
          onToken && onToken(data.delta);
        } else if (data.type === 'trace') {
          onTrace && onTrace(data.step);
        } else if (data.type === 'done') {
          onDone && onDone(data);
        } else if (data.type === 'error') {
          onError && onError(new Error(data.error || 'Server error during generation'));
        }
      } catch (e) {
        console.warn('Failed to parse SSE line:', jsonStr, e);
      }
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const boundary = buffer.lastIndexOf('\n\n');
      if (boundary !== -1) {
        const complete = buffer.substring(0, boundary + 2);
        buffer = buffer.substring(boundary + 2);
        processChunk(complete);
      }
    }
    if (buffer.trim()) {
      processChunk(buffer);
    }
  } catch (err) {
    onError && onError(err);
    throw err;
  }
}

export async function uploadDocument(file, adminKey) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${BASE_URL}/api/ingest`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'X-Admin-Key': adminKey,
    },
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || 'Failed to ingest document');
  }
  return data;
}

export async function submitDocumentForReview(file, notes = '') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('notes', notes);

  const res = await fetch(`${BASE_URL}/api/ingest/submit`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    throw new Error(data.detail || 'Failed to submit document for review');
  }
  return data;
}

export async function fetchAdminDocuments(statusFilter = '') {
  const url = statusFilter
    ? `${BASE_URL}/api/admin/documents?status=${encodeURIComponent(statusFilter)}`
    : `${BASE_URL}/api/admin/documents`;

  const res = await fetch(url, {
    headers: authHeaders(),
  });

  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    throw new Error(data.detail || 'Failed to fetch pending documents');
  }
  return data;
}

export async function approveDocument(documentId, reviewNotes = '') {
  const res = await fetch(`${BASE_URL}/api/admin/documents/${documentId}/approve`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ review_notes: reviewNotes }),
  });

  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    throw new Error(data.detail || 'Failed to approve document');
  }
  return data;
}

export async function rejectDocument(documentId, reviewNotes = '') {
  const res = await fetch(`${BASE_URL}/api/admin/documents/${documentId}/reject`, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ review_notes: reviewNotes }),
  });

  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    throw new Error(data.detail || 'Failed to reject document');
  }
  return data;
}

export async function fetchThreadsList() {
  try {
    const res = await fetch(`${BASE_URL}/api/threads`, {
      headers: authHeaders(),
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
      return [];
    }
    return await res.json();
  } catch (err) {
    if (err.message === 'AUTH_EXPIRED') throw err;
    return [];
  }
}

export async function fetchThreadState(threadId) {
  const res = await fetch(`${BASE_URL}/api/threads/${threadId}`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    return null;
  }
  return await res.json();
}

export async function deleteThreadApi(threadId) {
  const res = await fetch(`${BASE_URL}/api/threads/${threadId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new Error('AUTH_EXPIRED');
    return false;
  }
  return true;
}
