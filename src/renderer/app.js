'use strict';
const api = window.clipForge;
const state = { items: [], filter: 'all' };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function toast(msg) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; $('toastStack').appendChild(el); setTimeout(() => el.remove(), 2200); }

function render() {
  const q = $('searchInput').value.trim().toLowerCase();
  const rows = state.items
    .filter((x) => {
      if (state.filter === 'pinned' && !x.pinned) return false;
      if (['url', 'code', 'text'].includes(state.filter) && x.type !== state.filter) return false;
      return !q || x.text.toLowerCase().includes(q);
    })
    .sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.ts - a.ts));

  $('list').innerHTML = rows.map((x) => `
    <div class="card">
      <div class="ctop">
        <div class="badges">${x.pinned ? '<span class="badge b-pin">Pinned</span>' : ''}<span class="badge b-${x.type}">${x.type}</span></div>
        <div style="display:flex;gap:5px">
          <button class="btn btn-xs" data-pin="${x.id}">${x.pinned ? 'Unpin' : 'Pin'}</button>
          <button class="btn btn-xs" data-cp="${x.id}">Copy</button>
          <button class="btn btn-xs" data-del="${x.id}">✕</button>
        </div>
      </div>
      <pre data-cp="${x.id}">${esc(x.text)}</pre>
    </div>`).join('') || '<div class="card">Copy anything to start capturing clipboard history!</div>';

  $('list').querySelectorAll('[data-cp]').forEach((el) => el.addEventListener('click', () => {
    const it = state.items.find((x) => x.id === el.dataset.cp);
    if (it) { api.copy(it.text); toast('Copied to clipboard'); }
  }));
  $('list').querySelectorAll('[data-pin]').forEach((el) => el.addEventListener('click', async () => { state.items = await api.togglePin(el.dataset.pin); render(); }));
  $('list').querySelectorAll('[data-del]').forEach((el) => el.addEventListener('click', async () => { state.items = await api.remove(el.dataset.del); render(); }));
}

document.addEventListener('DOMContentLoaded', async () => {
  state.items = await api.list(); render();
  api.onUpdated((arr) => { state.items = arr; render(); });
  $('searchInput').addEventListener('input', render);
  $('clearBtn').addEventListener('click', async () => { state.items = await api.clearUnpinned(); render(); toast('Cleared unpinned items'); });
  $('filterPills').querySelectorAll('.pill').forEach((p) => p.addEventListener('click', () => {
    $('filterPills').querySelectorAll('.pill').forEach((x) => x.classList.remove('active'));
    p.classList.add('active'); state.filter = p.dataset.f; render();
  }));
});
