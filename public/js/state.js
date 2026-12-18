/**
 * Centralized Client-Side State Module (M1 / M2 Requirement)
 * Maintains canonical state and computes derived data for rendering.
 */
const state = {
  requests: [],
  selectedRequestId: null,
  filters: {
    search: '',
    category: '',
    urgency: '',
    status: ''
  },
  banner: {
    type: '',
    message: ''
  }
};

export function getState() {
  return state;
}

export function setRequests(records) {
  state.requests = Array.isArray(records) ? records : [];
  if (
    state.selectedRequestId !== null &&
    !state.requests.some((r) => r.id === state.selectedRequestId)
  ) {
    state.selectedRequestId = null;
  }
}

export function upsertRequest(record) {
  if (!record || !record.id) return;
  const idx = state.requests.findIndex((r) => r.id === record.id);
  if (idx >= 0) {
    state.requests[idx] = record;
  } else {
    state.requests.unshift(record);
  }
  state.selectedRequestId = record.id;
}

export function removeRequest(id) {
  state.requests = state.requests.filter((r) => r.id !== id);
  if (state.selectedRequestId === id) {
    state.selectedRequestId = null;
  }
}

export function setSelectedRequestId(id) {
  state.selectedRequestId = id;
}

export function getSelectedRequest() {
  return state.requests.find((r) => r.id === state.selectedRequestId) || null;
}

export function setFilters(nextFilters) {
  state.filters = { ...state.filters, ...nextFilters };
}

export function resetFilters() {
  state.filters = { search: '', category: '', urgency: '', status: '' };
}

export function setBanner(type, message) {
  state.banner = { type, message };
}

export function getSummaryStats() {
  const total = state.requests.length;
  const open = state.requests.filter((r) => r.status === 'Open').length;
  const inReview = state.requests.filter((r) => r.status === 'In Review').length;
  const resolved = state.requests.filter((r) => r.status === 'Resolved').length;
  return { total, open, inReview, resolved };
}
