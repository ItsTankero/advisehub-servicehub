/**
 * Modular HTTP Client for AdviseHub REST API
 */
async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch (_) {
    payload = {};
  }

  return {
    ok: response.ok,
    status: response.status,
    payload
  };
}

export async function fetchRequests(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val && String(val).trim() !== '') {
      params.set(key, String(val).trim());
    }
  });
  const queryString = params.toString() ? `?${params.toString()}` : '';
  return requestJson(`/api/requests${queryString}`, { method: 'GET' });
}

export async function createRequest(formData) {
  return requestJson('/api/requests', {
    method: 'POST',
    body: JSON.stringify(formData)
  });
}

export async function updateRequest(id, updateData, advisorToken) {
  return requestJson(`/api/requests/${id}`, {
    method: 'PATCH',
    headers: {
      'X-Advisor-Token': advisorToken || ''
    },
    body: JSON.stringify(updateData)
  });
}

export async function deleteRequest(id, advisorToken) {
  return requestJson(`/api/requests/${id}`, {
    method: 'DELETE',
    headers: {
      'X-Advisor-Token': advisorToken || ''
    }
  });
}
