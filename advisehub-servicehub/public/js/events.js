import {
  getState,
  setRequests,
  upsertRequest,
  removeRequest,
  setSelectedRequestId,
  setFilters,
  resetFilters,
  setBanner
} from './state.js';
import { fetchRequests, createRequest, updateRequest, deleteRequest } from './api.js';
import { renderAll, clearFieldErrors, showFieldErrors } from './ui.js';

export async function loadRequestsFromServer() {
  const { filters } = getState();
  const result = await fetchRequests(filters);
  if (result.ok) {
    setRequests(result.payload.data || []);
  } else {
    setBanner('error', result.payload.message || 'Failed to load advising requests.');
  }
  renderAll(handleSelectCard);
}

export function handleSelectCard(id) {
  setSelectedRequestId(id);
  renderAll(handleSelectCard);
}

export function bindEvents() {
  const filterForm = document.getElementById('filter-form');
  const clearFiltersBtn = document.getElementById('btn-clear-filters');
  const refreshBtn = document.getElementById('btn-refresh');
  const createForm = document.getElementById('j2-create-form');
  const updateForm = document.getElementById('j3-update-form');
  const deleteBtn = document.getElementById('btn-delete-request');

  // J1 Filter Form Submission
  filterForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setFilters({
      search: document.getElementById('filter-search').value,
      category: document.getElementById('filter-category').value,
      urgency: document.getElementById('filter-urgency').value,
      status: document.getElementById('filter-status').value
    });
    setBanner('info', 'Filters applied to advising queue.');
    await loadRequestsFromServer();
  });

  // J1 Reset Filters
  clearFiltersBtn.addEventListener('click', async () => {
    filterForm.reset();
    resetFilters();
    setBanner('info', 'Filters reset. Showing all advising requests.');
    await loadRequestsFromServer();
  });

  // J1 Refresh Button
  refreshBtn.addEventListener('click', async () => {
    setBanner('info', 'Refreshed advising requests from server.');
    await loadRequestsFromServer();
  });

  // J2 Create Request Form Submission
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors('j2');

    const payload = {
      studentId: document.getElementById('j2-student-id').value,
      courseCode: document.getElementById('j2-course-code').value,
      studentName: document.getElementById('j2-student-name').value,
      studentEmail: document.getElementById('j2-student-email').value,
      category: document.getElementById('j2-category').value,
      urgency: document.getElementById('j2-urgency').value,
      description: document.getElementById('j2-description').value
    };

    const result = await createRequest(payload);
    if (!result.ok) {
      if (result.payload.fields) {
        showFieldErrors('j2', result.payload.fields);
      }
      setBanner('error', `[HTTP ${result.status}] ${result.payload.message || 'Validation failed.'}`);
      renderAll(handleSelectCard);
      return;
    }

    createForm.reset();
    upsertRequest(result.payload.data);
    setBanner('success', `[HTTP 201] ${result.payload.message} (Request #${result.payload.data.id})`);
    renderAll(handleSelectCard);
  });

  // J3 Advisor Update Form Submission
  updateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors('j3');

    const { selectedRequestId } = getState();
    if (!selectedRequestId) return;

    const advisorToken = document.getElementById('j3-advisor-token').value;
    const payload = {
      status: document.getElementById('j3-status').value,
      urgency: document.getElementById('j3-urgency').value,
      advisorName: document.getElementById('j3-advisor-name').value,
      advisorNote: document.getElementById('j3-advisor-note').value
    };

    const result = await updateRequest(selectedRequestId, payload, advisorToken);
    if (!result.ok) {
      if (result.payload.fields) {
        showFieldErrors('j3', result.payload.fields);
      }
      setBanner('error', `[HTTP ${result.status}] ${result.payload.message || 'Update failed.'}`);
      renderAll(handleSelectCard);
      return;
    }

    upsertRequest(result.payload.data);
    setBanner('success', `[HTTP 200] ${result.payload.message}`);
    renderAll(handleSelectCard);
  });

  // J3 Authorized Delete Button
  deleteBtn.addEventListener('click', async () => {
    const { selectedRequestId } = getState();
    if (!selectedRequestId) return;

    const advisorToken = document.getElementById('j3-advisor-token').value;
    const result = await deleteRequest(selectedRequestId, advisorToken);

    if (!result.ok) {
      setBanner('error', `[HTTP ${result.status}] ${result.payload.message || 'Delete failed.'}`);
      renderAll(handleSelectCard);
      return;
    }

    removeRequest(selectedRequestId);
    setBanner('success', `[HTTP 200] ${result.payload.message}`);
    renderAll(handleSelectCard);
  });
}
