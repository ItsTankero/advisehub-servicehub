import { getState, getSelectedRequest, getSummaryStats } from './state.js';

/**
 * Decodes HTML entities stored by server sanitization back into safe text
 * for assignment via DOM textContent (preventing double-encoding while remaining XSS-safe).
 */
function decodeEntities(str = '') {
  return String(str)
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

export function renderBanner() {
  const { banner } = getState();
  const el = document.getElementById('status-banner');
  if (!el) return;

  if (!banner.message) {
    el.className = 'status-banner hidden';
    el.textContent = '';
    return;
  }

  el.className = `status-banner ${banner.type || 'info'}`;
  el.textContent = banner.message;
}

export function renderStats() {
  const stats = getSummaryStats();
  document.getElementById('stat-total').textContent = String(stats.total);
  document.getElementById('stat-open').textContent = String(stats.open);
  document.getElementById('stat-review').textContent = String(stats.inReview);
  document.getElementById('stat-resolved').textContent = String(stats.resolved);
}

export function renderRequestsList(onSelectCard) {
  const { requests, selectedRequestId } = getState();
  const listEl = document.getElementById('requests-list');
  const countLabel = document.getElementById('requests-count-label');

  countLabel.textContent = `Showing ${requests.length} advising request${requests.length === 1 ? '' : 's'}`;
  listEl.innerHTML = '';

  if (requests.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No advising requests match the current filter criteria.';
    listEl.appendChild(empty);
    return;
  }

  requests.forEach((req) => {
    const card = document.createElement('article');
    card.className = `request-card${req.id === selectedRequestId ? ' selected' : ''}`;
    card.setAttribute('role', 'listitem');
    card.setAttribute('tabindex', '0');
    card.dataset.id = String(req.id);

    const top = document.createElement('div');
    top.className = 'card-top';

    const title = document.createElement('span');
    title.className = 'card-id';
    title.textContent = `#${req.id} — ${decodeEntities(req.courseCode)} (${req.category})`;

    const badges = document.createElement('div');
    badges.className = 'badge-group';

    const urgencyBadge = document.createElement('span');
    urgencyBadge.className = `badge urgency-${req.urgency}`;
    urgencyBadge.textContent = req.urgency;

    const statusBadge = document.createElement('span');
    statusBadge.className = `badge status-${req.status.replace(/\s+/g, '-')}`;
    statusBadge.textContent = req.status;

    badges.append(urgencyBadge, statusBadge);
    top.append(title, badges);

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    meta.textContent = `Student: ${decodeEntities(req.studentName)} (ID: ${req.studentId}) • ${req.studentEmail}`;

    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = decodeEntities(req.description);

    card.append(top, meta, desc);

    if (req.advisorName || req.advisorNote) {
      const resolution = document.createElement('div');
      resolution.className = 'card-resolution';
      const advisorText = req.advisorName ? `Advisor: ${decodeEntities(req.advisorName)}` : 'Advisor Unassigned';
      const noteText = req.advisorNote ? ` — Note: ${decodeEntities(req.advisorNote)}` : '';
      resolution.textContent = `${advisorText}${noteText}`;
      card.appendChild(resolution);
    }

    card.addEventListener('click', () => onSelectCard(req.id));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectCard(req.id);
      }
    });

    listEl.appendChild(card);
  });
}

export function renderInspector() {
  const selected = getSelectedRequest();
  const emptyEl = document.getElementById('inspector-empty');
  const formEl = document.getElementById('j3-update-form');

  clearFieldErrors('j3');

  if (!selected) {
    emptyEl.classList.remove('hidden');
    formEl.classList.add('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  formEl.classList.remove('hidden');

  document.getElementById('inspect-title').textContent =
    `Request #${selected.id}: ${decodeEntities(selected.courseCode)} — ${selected.category}`;
  document.getElementById('inspect-student-meta').textContent =
    ` | ${decodeEntities(selected.studentName)} (${selected.studentId})`;
  document.getElementById('inspect-description').textContent = decodeEntities(selected.description);

  document.getElementById('j3-status').value = selected.status;
  document.getElementById('j3-urgency').value = selected.urgency;
  document.getElementById('j3-advisor-name').value = decodeEntities(selected.advisorName || '');
  document.getElementById('j3-advisor-note').value = decodeEntities(selected.advisorNote || '');
}

export function clearFieldErrors(prefix) {
  document.querySelectorAll(`[id^="err-${prefix}-"]`).forEach((el) => {
    el.textContent = '';
  });
}

export function showFieldErrors(prefix, fieldsObj = {}) {
  clearFieldErrors(prefix);
  Object.entries(fieldsObj).forEach(([field, msg]) => {
    const errEl = document.getElementById(`err-${prefix}-${field}`);
    if (errEl) {
      errEl.textContent = msg;
    }
  });
}

export function renderAll(onSelectCard) {
  renderBanner();
  renderStats();
  renderRequestsList(onSelectCard);
  renderInspector();
}
