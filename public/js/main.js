import { bindEvents, loadRequestsFromServer } from './events.js';

document.addEventListener('DOMContentLoaded', async () => {
  bindEvents();
  await loadRequestsFromServer();
});
