'use strict';

/* ---------- Constants (kept in step with src/bootstrap.php) ---------- */
const CATEGORIES = ['Harassment', 'Theft', 'Facilities hazard', 'Lighting', 'Medical', 'Other'];
const STATUSES = ['New', 'In review', 'Resolved'];
const PUBLIC_MESSAGES = {
  'New': 'Received. Waiting for staff review.',
  'In review': 'A staff member is reviewing this report.',
  'Resolved': 'This report has been resolved.'
};
/* Allowed status changes (mirrors TRANSITIONS in api/triage.php) */
const TRANSITIONS = { 'New': ['In review'], 'In review': ['New', 'Resolved'], 'Resolved': ['In review'] };
const PREF_KEY = 'campus-safety-staff-sort';   // the only thing kept in browser storage (non-sensitive)

/* ---------- Helpers ---------- */
const $ = (sel) => document.querySelector(sel);

/* Build elements with textContent only, so user text is never parsed as HTML */
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function fillSelect(select, values) {
  values.forEach((v) => {
    const o = el('option', v);
    o.value = v;
    select.appendChild(o);
  });
}

function todayISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* One place for every Fetch call. Throws an Error that carries status and field errors. */
async function api(method, url, body) {
  const options = { method, headers: { 'Accept': 'application/json' }, credentials: 'same-origin' };
  if (method !== 'GET') {
    options.headers['Content-Type'] = 'application/json';
    options.headers['X-CSRF-Token'] = document.querySelector('meta[name="csrf-token"]').content;
    options.body = JSON.stringify(body || {});
  }
  let response;
  try {
    response = await fetch(url, options);
  } catch (networkError) {
    throw Object.assign(new Error('Could not reach the server. Check your connection and try again.'), { status: 0 });
  }
  let data = {};
  try { data = await response.json(); } catch (parseError) { /* non-JSON error page */ }
  if (response.status === 401) {                       // session expired: go back to login
    window.location.href = 'login.php';
    throw Object.assign(new Error('Please log in again.'), { status: 401 });
  }
  if (!response.ok) {
    throw Object.assign(new Error(data.error || `Request failed (${response.status}).`),
      { status: response.status, fields: data.fields || {} });
  }
  return data;
}

/* Show one of: loading, error, empty, or nothing (success) in a status paragraph */
function setState(node, kind, message) {
  node.textContent = message || '';
  node.className = 'state' + (kind ? ' state-' + kind : '');
  node.hidden = !message;
}

/* ===================== STUDENT (reporter) ===================== */
const FIELD_NAMES = ['category', 'location', 'date', 'description'];

function setError(name, message) {
  const input = $('#' + name);
  $('#' + name + '-err').textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

/* Browser-side check for quick feedback. The server repeats every rule. */
function validateReport(data) {
  const errors = {};
  if (!CATEGORIES.includes(data.category)) errors.category = 'Choose a category from the list.';
  if (data.location.length < 3) errors.location = 'Enter a location of at least 3 characters.';
  if (!data.date) errors.date = 'Choose the date it happened.';
  else if (data.date > todayISO()) errors.date = 'The date cannot be in the future.';
  if (data.description.length < 20) errors.description = 'Describe what happened in at least 20 characters.';
  else if (data.description.length > 500) errors.description = 'Keep the description under 500 characters.';
  return errors;
}

let myReports = [];

async function loadMine() {
  const state = $('#mine-state');
  setState(state, 'loading', 'Loading your reports...');
  try {
    const data = await api('GET', 'api/reports.php');
    myReports = data.reports;
    renderMine();
  } catch (err) {
    $('#mine-list').replaceChildren();
    setState(state, 'error', err.message);
  }
}

function renderMine() {
  const list = $('#mine-list');
  list.replaceChildren();
  if (myReports.length === 0) {
    setState($('#mine-state'), 'empty', 'You have not submitted any reports yet. Use the form to send your first one.');
    return;
  }
  setState($('#mine-state'), '', '');
  myReports.forEach((r) => list.appendChild(buildMineCard(r)));
}

function buildMineCard(r) {
  const card = el('article', undefined, `card sev-${r.severity}`);
  card.dataset.id = r.id;
  card.appendChild(el('span', r.status, `badge badge-${r.status.replace(' ', '')}`));
  card.appendChild(el('h3', `${r.trackingId}: ${r.category}`));
  card.appendChild(el('p', `${r.severity} severity | ${r.location} | ${r.date}`, 'meta'));
  card.appendChild(el('p', r.description));
  if (r.editable) {
    const row = el('div', undefined, 'actions');
    const edit = el('button', 'Edit', 'btn secondary small');
    edit.type = 'button';
    edit.dataset.action = 'edit';
    const del = el('button', 'Withdraw', 'btn danger small');
    del.type = 'button';
    del.dataset.action = 'withdraw';
    row.append(edit, del);
    card.appendChild(row);
  } else {
    card.appendChild(el('p', 'Locked: staff have started reviewing this report.', 'hint'));
  }
  return card;
}

function startEdit(report) {
  $('#edit-id').value = report.id;
  $('#category').value = report.category;
  $('#location').value = report.location;
  $('#date').value = report.date;
  $('#description').value = report.description;
  document.querySelector(`input[name="severity"][value="${report.severity}"]`).checked = true;
  $('#count').textContent = report.description.length;
  $('#form-title').textContent = `Edit report ${report.trackingId}`;
  $('#submit-btn').textContent = 'Save changes';
  $('#cancel-edit').hidden = false;
  $('#confirm').hidden = true;
  $('#category').focus();
  $('#report-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetForm() {
  const form = $('#report-form');
  form.reset();
  $('#edit-id').value = '';
  $('#count').textContent = '0';
  $('#form-title').textContent = 'Submit a demo report';
  $('#submit-btn').textContent = 'Submit report';
  $('#cancel-edit').hidden = true;
  FIELD_NAMES.forEach((n) => setError(n, ''));
}

function showConfirm(message, ok = true) {
  const box = $('#confirm');
  box.hidden = false;
  box.className = 'confirm' + (ok ? '' : ' bad');
  box.textContent = message;
}

async function handleReportSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const data = {
    category: form.elements.category.value,
    location: form.elements.location.value.trim(),
    date: form.elements.date.value,
    severity: form.elements.severity.value,
    description: form.elements.description.value.trim()
  };
  const errors = validateReport(data);
  FIELD_NAMES.forEach((name) => setError(name, errors[name] || ''));
  const firstBad = FIELD_NAMES.find((name) => errors[name]);
  if (firstBad) {
    $('#confirm').hidden = true;
    $('#' + firstBad).focus();
    return;
  }

  const editId = $('#edit-id').value;
  const button = $('#submit-btn');
  button.disabled = true;
  showConfirm(editId ? 'Saving changes...' : 'Sending report...');
  try {
    const result = editId
      ? await api('PUT', 'api/reports.php', { id: Number(editId), ...data })
      : await api('POST', 'api/reports.php', data);
    const r = result.report;
    resetForm();
    showConfirm(editId
      ? `Report ${r.trackingId} updated.`
      : `Report received. Your tracking ID is ${r.trackingId}. Keep it to check the status later.`);
    await loadMine();
  } catch (err) {
    // Show server-side field errors next to the fields, plus a summary
    Object.entries(err.fields || {}).forEach(([name, msg]) => { if (FIELD_NAMES.includes(name)) setError(name, msg); });
    showConfirm(err.message, false);
    const firstServerBad = FIELD_NAMES.find((n) => err.fields && err.fields[n]);
    if (firstServerBad) $('#' + firstServerBad).focus();
    if (err.status === 409) await loadMine();   // status changed while editing
  } finally {
    button.disabled = false;
  }
}

async function handleTrack(event) {
  event.preventDefault();
  const out = $('#track-result');
  const id = $('#track-id').value.trim().toUpperCase();
  if (!id) { out.textContent = 'Enter a tracking ID.'; return; }
  out.textContent = 'Looking up...';
  try {
    const { report } = await api('GET', 'api/reports.php?id=' + encodeURIComponent(id));
    /* Reporters see status only. Staff notes are never sent to them. */
    out.textContent = `${report.trackingId} (${report.category}): ${report.status}. ${PUBLIC_MESSAGES[report.status]}`;
  } catch (err) {
    out.textContent = err.message;
  }
}

async function handleMineClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = Number(button.closest('.card').dataset.id);
  const report = myReports.find((r) => r.id === id);
  if (!report) return;
  if (button.dataset.action === 'edit') { startEdit(report); return; }
  if (!confirm(`Withdraw report ${report.trackingId}? This cannot be undone.`)) return;
  button.disabled = true;
  try {
    await api('DELETE', 'api/reports.php?id=' + id);
    showConfirm(`Report ${report.trackingId} withdrawn.`);
    if ($('#edit-id').value === String(id)) resetForm();
    await loadMine();
  } catch (err) {
    showConfirm(err.message, false);
    await loadMine();
  }
}

function initStudent() {
  fillSelect($('#category'), CATEGORIES);
  $('#date').max = todayISO();
  $('#report-form').addEventListener('submit', handleReportSubmit);
  $('#cancel-edit').addEventListener('click', () => { resetForm(); $('#confirm').hidden = true; });
  $('#track-form').addEventListener('submit', handleTrack);
  $('#mine-list').addEventListener('click', handleMineClick);
  $('#report-form').addEventListener('input', (event) => {
    const name = event.target.name;
    if (FIELD_NAMES.includes(name)) setError(name, '');
    $('#confirm').hidden = true;
    $('#count').textContent = $('#description').value.length;
  });
  loadMine();
}

/* ===================== STAFF ===================== */
function getFilters() {
  const params = new URLSearchParams();
  const map = { q: '#f-search', category: '#f-category', status: '#f-status', severity: '#f-severity', sort: '#f-sort' };
  Object.entries(map).forEach(([key, sel]) => {
    const v = $(sel).value.trim();
    if (v) params.set(key, v);
  });
  return params.toString();
}

let staffRequest = 0;   // ignore answers that arrive after a newer request was sent

async function loadStaff() {
  const mine = ++staffRequest;
  const state = $('#staff-state');
  setState(state, 'loading', 'Loading reports...');
  try {
    const data = await api('GET', 'api/reports.php?' + getFilters());
    if (mine !== staffRequest) return;
    renderStaff(data.reports, data.total);
  } catch (err) {
    if (mine !== staffRequest) return;
    $('#staff-list').replaceChildren();
    $('#staff-count').textContent = '';
    setState(state, 'error', err.message);
  }
}

function renderStaff(reports, total) {
  const list = $('#staff-list');
  list.replaceChildren();
  $('#staff-count').textContent = `Showing ${reports.length} of ${total} reports.`;
  if (reports.length === 0) {
    setState($('#staff-state'), 'empty', 'No reports match these filters. Clear a filter or change your search.');
    return;
  }
  setState($('#staff-state'), '', '');
  reports.forEach((r) => list.appendChild(buildStaffCard(r)));
}

function buildStaffCard(r) {
  const card = el('article', undefined, `card sev-${r.severity}`);
  card.dataset.id = r.id;
  card.appendChild(el('span', r.status, `badge badge-${r.status.replace(' ', '')}`));
  card.appendChild(el('h3', `${r.trackingId}: ${r.category}`));
  card.appendChild(el('p', `${r.severity} severity | ${r.location} | ${r.date} | by ${r.reporter}`, 'meta'));
  card.appendChild(el('p', r.description));

  const row = el('div', undefined, 'status-row');
  const label = el('label', 'Status');
  const select = el('select', undefined, 'status-select');
  select.id = `status-${r.id}`;
  label.htmlFor = select.id;
  fillSelect(select, [r.status, ...TRANSITIONS[r.status]]);   // current status plus the moves staff may make
  select.value = r.status;
  row.append(label, select);
  card.appendChild(row);

  card.appendChild(el('h4', 'Staff notes'));
  if (r.notes.length === 0) {
    card.appendChild(el('p', 'No notes yet.', 'hint'));
  } else {
    const ul = el('ul', undefined, 'notes');
    r.notes.forEach((n) => ul.appendChild(el('li', `${n.text} (${n.by}, ${n.at})`)));
    card.appendChild(ul);
  }

  const form = el('form', undefined, 'note-form');
  const noteLabel = el('label', 'Add a note');
  const input = el('input');
  input.type = 'text';
  input.required = true;
  input.minLength = 3;
  input.maxLength = 200;
  input.id = `note-${r.id}`;
  noteLabel.htmlFor = input.id;
  const err = el('p', '', 'error');
  err.setAttribute('role', 'alert');
  err.id = `note-error-${r.id}`;
  input.setAttribute('aria-describedby', err.id);
  const btn = el('button', 'Save note', 'btn secondary');
  btn.type = 'submit';
  form.append(noteLabel, input, err, btn);
  card.appendChild(form);
  return card;
}

async function loadAudit() {
  const state = $('#audit-state');
  const ol = $('#audit-list');
  setState(state, 'loading', 'Loading audit trail...');
  try {
    const { audit } = await api('GET', 'api/audit.php');
    ol.replaceChildren();
    if (audit.length === 0) { setState(state, 'empty', 'No changes recorded yet.'); return; }
    setState(state, '', '');
    audit.forEach((a) => ol.appendChild(el('li', `${a.at} | ${a.user || 'unknown'} (${a.role}) | ${a.action}`)));
  } catch (err) {
    ol.replaceChildren();
    setState(state, 'error', err.message);
  }
}

async function handleStaffChange(event) {
  if (!event.target.classList.contains('status-select')) return;
  const select = event.target;
  const id = Number(select.closest('.card').dataset.id);
  select.disabled = true;
  try {
    await api('PUT', 'api/triage.php', { id, status: select.value });
    await Promise.all([loadStaff(), loadAudit()]);
    document.getElementById(`status-${id}`)?.focus();
  } catch (err) {
    setState($('#staff-state'), 'error', err.message);
    await loadStaff();
  }
}

async function handleNoteSubmit(event) {
  if (!event.target.classList.contains('note-form')) return;
  event.preventDefault();
  const form = event.target;
  const id = Number(form.closest('.card').dataset.id);
  const input = form.querySelector('input');
  const err = form.querySelector('.error');
  const text = input.value.trim();
  if (text.length < 3) { err.textContent = 'Write a note of at least 3 characters.'; input.focus(); return; }
  err.textContent = '';
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    await api('POST', 'api/triage.php', { id, note: text });
    await Promise.all([loadStaff(), loadAudit()]);
    document.getElementById(`note-${id}`)?.focus();
  } catch (e) {
    err.textContent = e.message;
    button.disabled = false;
  }
}

function initStaff() {
  fillSelect($('#f-category'), CATEGORIES);
  fillSelect($('#f-status'), STATUSES);

  /* Remembered sort order: a harmless preference, so browser storage is fine here */
  try {
    const saved = localStorage.getItem(PREF_KEY);
    if (saved === 'severity' || saved === 'newest') $('#f-sort').value = saved;
  } catch (e) { /* storage blocked: ignore */ }

  $('#filters').addEventListener('submit', (event) => event.preventDefault());
  let timer;
  $('#f-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(loadStaff, 250); });
  ['#f-category', '#f-status', '#f-severity'].forEach((sel) => $(sel).addEventListener('change', loadStaff));
  $('#f-sort').addEventListener('change', () => {
    try { localStorage.setItem(PREF_KEY, $('#f-sort').value); } catch (e) { /* ignore */ }
    loadStaff();
  });
  $('#f-clear').addEventListener('click', () => {
    $('#filters').reset();
    $('#f-sort').value = 'severity';
    try { localStorage.removeItem(PREF_KEY); } catch (e) { /* ignore */ }
    loadStaff();
  });

  const list = $('#staff-list');
  list.addEventListener('change', handleStaffChange);
  list.addEventListener('submit', handleNoteSubmit);
  loadStaff();
  loadAudit();
}

/* ===================== PUBLIC SUMMARY ===================== */
async function loadPublic() {
  const state = $('#public-state');
  setState(state, 'loading', 'Loading totals...');
  try {
    const data = await api('GET', 'api/summary.php');
    const stats = $('#public-status');
    stats.replaceChildren();
    if (data.total === 0) { setState(state, 'empty', 'No reports have been filed yet.'); }
    else setState(state, '', '');
    STATUSES.forEach((s) => {
      const box = el('div', undefined, `stat stat-${s.replace(' ', '')}`);
      const num = el('strong', '0');
      box.append(num, el('span', s));
      stats.appendChild(box);
      animateCount(num, data.byStatus[s] || 0);
    });
    const body = $('#public-table');
    body.replaceChildren();
    CATEGORIES.forEach((c) => {
      const tr = el('tr');
      tr.append(el('td', c), el('td', String(data.byCategory[c] || 0)));
      body.appendChild(tr);
    });
  } catch (err) {
    setState(state, 'error', err.message);
  }
}

/* Count up to a number; jumps straight to it if the user prefers reduced motion */
function animateCount(node, target) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || target === 0) {
    node.textContent = String(target);
    return;
  }
  const duration = 700;
  const start = performance.now();
  function step(t) {
    const progress = Math.min((t - start) / duration, 1);
    node.textContent = String(Math.round(target * progress));
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if ($('[data-view="reporter"]')) initStudent();
  else if ($('[data-view="staff"]')) initStaff();
  else if ($('[data-view="public"]')) loadPublic();
});
