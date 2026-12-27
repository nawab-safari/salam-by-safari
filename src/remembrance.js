import { get, set } from './space.js';
import remembrances from './data/remembrance.json';
import { esc } from './utils.js';

const PRESET_TARGETS = [33, 99, 100];
const getSelectedId = () => {
  const id = get('remembrance-dhikr', remembrances[0].id);
  return remembrances.some(item => item.id === id) ? id : remembrances[0].id;
};
const getTarget = () => {
  const value = Number(get('remembrance-target', 33));
  return Number.isInteger(value) && value >= 1 && value <= 1000 ? value : 33;
};
const getCount = () => {
  const value = Number(get('tasbih', 0));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
};
const getHistory = () => {
  const value = get('remembrance-history', []);
  return Array.isArray(value) ? value.filter(item => item && typeof item === 'object' && item.dhikr && Number.isFinite(Number(item.count)) && Number(item.count) >= 0) : [];
};
const selectedDhikr = id => remembrances.find(item => item.id === id) || remembrances[0];
const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function historyDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Saved round';
  try { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date); } catch { return date.toLocaleString(); }
}

function historyMarkup() {
  const history = getHistory();
  if (!history.length) return '<p class="remembrance-empty">Your saved rounds will appear here. Count at your own pace, then save a round whenever you like.</p>';
  return `<ul class="remembrance-history-list">${history.map(item => {
    const dhikr = selectedDhikr(item.dhikr);
    const savedTarget = Number(item.target);
    const target = Number.isInteger(savedTarget) && savedTarget >= 1 && savedTarget <= 1000 ? savedTarget : getTarget();
    return `<li data-history-id="${esc(item.id || '')}"><div><strong>${esc(dhikr.name)}</strong><span>${Number(item.count)} / ${target}</span></div><small>${esc(historyDate(item.date))}</small><button type="button" data-delete-history="${esc(item.id || '')}" aria-label="Delete saved round">×</button></li>`;
  }).join('')}</ul>`;
}

export function remembranceView() {
  const selected = selectedDhikr(getSelectedId());
  const count = getCount();
  const target = getTarget();
  const vibration = Boolean(get('remembrance-vibration', false));
  const custom = !PRESET_TARGETS.includes(target);
  const progress = target ? Math.min(100, Math.round(count / target * 100)) : 0;
  return `<main class="learn-page section remembrance-page" id="remembrance-root">
    <nav class="learn-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/space">My Space</a><span>/</span><span aria-current="page">Remembrance</span></nav>
    <section class="remembrance-hero"><div><div class="eyebrow">A MOMENT OF REMEMBRANCE <span>✦</span></div><h1>Return to <em>remembrance.</em></h1><p>Choose a dhikr, set an optional target, and count at your own pace. Your rounds stay private to this browser.</p></div><div class="remembrance-hero-mark" aria-hidden="true">✳</div></section>
    <div class="remembrance-layout">
      <section class="remembrance-tool"><div class="remembrance-tool-heading"><div><div class="eyebrow">YOUR CURRENT ROUND</div><h2>Digital <em>tasbih.</em></h2></div><span class="panel-count">PRIVATE TO THIS DEVICE</span></div>
        <label class="remembrance-field" for="remembrance-dhikr">Choose a dhikr<select id="remembrance-dhikr">${remembrances.map(item => `<option value="${esc(item.id)}" ${item.id === selected.id ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label>
        <div class="remembrance-dhikr-copy"><p class="remembrance-arabic" id="remembrance-arabic" lang="ar" dir="rtl">${esc(selected.arabic)}</p><strong id="remembrance-transliteration">${esc(selected.transliteration)}</strong><p id="remembrance-translation">${esc(selected.translation)}</p></div>
        <button type="button" class="tasbih-orb remembrance-orb" id="remembrance-count" aria-label="Count remembrance"><small>TAP TO COUNT</small><strong>${count}</strong><span>✳</span></button>
        <div class="remembrance-progress" aria-hidden="true"><span id="remembrance-progress-bar" style="width:${progress}%"></span></div><p class="remembrance-progress-text" id="remembrance-progress-text">${count} / ${target}</p>
        <div class="remembrance-options"><label for="remembrance-target">Target<select id="remembrance-target">${PRESET_TARGETS.map(value => `<option value="${value}" ${target === value ? 'selected' : ''}>${value}</option>`).join('')}<option value="custom" ${custom ? 'selected' : ''}>Custom</option></select></label><label for="remembrance-custom-target" id="remembrance-custom-label" ${custom ? '' : 'hidden'}>Custom target<input id="remembrance-custom-target" type="number" min="1" max="1000" value="${custom ? target : ''}" ${custom ? '' : 'hidden'}></label><label class="remembrance-vibration" for="remembrance-vibration"><span>Vibration<small>Optional gentle feedback</small></span><input id="remembrance-vibration" type="checkbox" ${vibration ? 'checked' : ''}></label></div>
        <div class="remembrance-actions"><button type="button" class="gold-button" id="remembrance-save-round">Save round <span>↗</span></button><button type="button" class="quiet-button" id="remembrance-reset">Reset counter ↺</button></div><p class="remembrance-status" id="remembrance-status" role="status" aria-live="polite"></p>
      </section>
      <aside class="remembrance-history-panel"><div class="panel-heading"><div><div class="eyebrow">YOUR PRIVATE HISTORY</div><h2>Saved <em>rounds.</em></h2></div><span class="panel-count">${getHistory().length} SAVED</span></div><div id="remembrance-history-list">${historyMarkup()}</div><button type="button" class="quiet-button" id="remembrance-clear-history">Clear history</button><p class="remembrance-privacy">Counts, targets, and history are stored only in this browser. This personal tool is marked noindex.</p><a href="/learn/dua-adhkar">Read Dua & Adhkar <span>↗</span></a></aside>
    </div>
    <div class="prayer-page-links"><a href="/space">← Back to My Space</a><a href="/prayer">Prayer tools <span>↗</span></a></div>
  </main>`;
}

export function bindRemembrance() {
  const root = document.querySelector('#remembrance-root');
  if (!root) return;
  const dhikrSelect = root.querySelector('#remembrance-dhikr');
  const targetSelect = root.querySelector('#remembrance-target');
  const customTarget = root.querySelector('#remembrance-custom-target');
  const customLabel = root.querySelector('#remembrance-custom-label');
  const vibrationInput = root.querySelector('#remembrance-vibration');
  const status = root.querySelector('#remembrance-status');
  let selectedId = getSelectedId();
  let vibration = Boolean(get('remembrance-vibration', false));
  const showStatus = message => { if (status?.isConnected) status.textContent = message; };
  const render = () => {
    if (!root.isConnected) return;
    selectedId = getSelectedId();
    const selected = selectedDhikr(selectedId);
    const count = getCount();
    const target = getTarget();
    const custom = !PRESET_TARGETS.includes(target);
    dhikrSelect.value = selectedId;
    root.querySelector('#remembrance-arabic').textContent = selected.arabic;
    root.querySelector('#remembrance-transliteration').textContent = selected.transliteration;
    root.querySelector('#remembrance-translation').textContent = selected.translation;
    root.querySelector('#remembrance-count strong').textContent = count;
    root.querySelector('#remembrance-progress-text').textContent = `${count} / ${target}`;
    root.querySelector('#remembrance-progress-bar').style.width = `${target ? Math.min(100, Math.round(count / target * 100)) : 0}%`;
    targetSelect.value = custom ? 'custom' : String(target);
    customLabel.hidden = !custom;
    customTarget.hidden = !custom;
    if (custom) customTarget.value = target;
    vibrationInput.checked = vibration;
    root.querySelector('#remembrance-history-list').innerHTML = historyMarkup();
    const countLabel = root.querySelector('.remembrance-history-panel .panel-count');
    if (countLabel) countLabel.textContent = `${getHistory().length} SAVED`;
  };

  dhikrSelect.onchange = () => {
    const next = dhikrSelect.value;
    if (next === selectedId) return;
    if (getCount() > 0 && !window.confirm('Start a new round for this dhikr? Your current count will be reset.')) {
      dhikrSelect.value = selectedId;
      return;
    }
    if (!set('remembrance-dhikr', next) || !set('tasbih', 0)) {
      dhikrSelect.value = selectedId;
      showStatus('Could not start this round. Please check browser storage.');
      return;
    }
    selectedId = next;
    render();
    showStatus(`Started a new round for ${selectedDhikr(selectedId).name}.`);
  };
  targetSelect.onchange = () => {
    if (targetSelect.value === 'custom') {
      customLabel.hidden = false;
      customTarget.hidden = false;
      customTarget.focus();
      showStatus('Enter a target from 1 to 1,000.');
      return;
    }
    if (set('remembrance-target', Number(targetSelect.value))) {
      render();
      showStatus('Target updated.');
    } else showStatus('Could not save this target. Please check browser storage.');
  };
  customTarget.onchange = () => {
    const value = Number(customTarget.value);
    if (!Number.isInteger(value) || value < 1 || value > 1000) {
      showStatus('Choose a whole-number target from 1 to 1,000.');
      customTarget.value = getTarget();
      return;
    }
    if (!set('remembrance-target', value)) {
      showStatus('Could not save this target. Please check browser storage.');
      return;
    }
    render();
    showStatus('Custom target saved.');
  };
  vibrationInput.onchange = () => {
    const next = vibrationInput.checked;
    if (!set('remembrance-vibration', next)) {
      vibrationInput.checked = vibration;
      showStatus('Could not save the vibration preference. Please check browser storage.');
      return;
    }
    vibration = next;
    showStatus(vibration && !navigator.vibrate ? 'Vibration preference saved; this device does not support vibration.' : vibration ? 'Vibration enabled.' : 'Vibration disabled.');
  };
  root.querySelector('#remembrance-count').onclick = () => {
    const count = getCount() + 1;
    if (!set('tasbih', count)) {
      showStatus('Could not save the count. Please check browser storage.');
      return;
    }
    if (vibration && navigator.vibrate) {
      try { navigator.vibrate(15); } catch { /* Vibration is optional. */ }
    }
    render();
    const target = getTarget();
    showStatus(count >= target ? 'Target reached — save this round or continue at your own pace.' : 'Count saved in this browser.');
  };
  root.querySelector('#remembrance-save-round').onclick = () => {
    const count = getCount();
    if (!count) {
      showStatus('Count at least once before saving a round.');
      return;
    }
    const entry = { id: newId(), dhikr: selectedId, count, target: getTarget(), date: new Date().toISOString() };
    const history = [entry, ...getHistory()].slice(0, 20);
    if (!set('remembrance-history', history)) {
      showStatus('Could not save this round. Please check browser storage.');
      return;
    }
    render();
    showStatus('Round saved to your private history.');
  };
  root.querySelector('#remembrance-reset').onclick = () => {
    if (!getCount()) return;
    if (!window.confirm('Reset the current remembrance counter?')) return;
    if (!set('tasbih', 0)) {
      showStatus('Could not reset the counter. Please check browser storage.');
      return;
    }
    render();
    showStatus('Counter reset. Your saved history is unchanged.');
  };
  root.querySelector('#remembrance-clear-history').onclick = () => {
    if (!getHistory().length) return;
    if (!window.confirm('Clear all saved remembrance rounds?')) return;
    if (!set('remembrance-history', [])) {
      showStatus('Could not clear history. Please check browser storage.');
      return;
    }
    render();
    showStatus('Saved history cleared.');
  };
  root.addEventListener('click', event => {
    const button = event.target.closest?.('[data-delete-history]');
    if (!button) return;
    const remaining = getHistory().filter(item => String(item.id) !== button.dataset.deleteHistory);
    if (!set('remembrance-history', remaining)) {
      showStatus('Could not delete this round. Please check browser storage.');
      return;
    }
    render();
    showStatus('Saved round deleted.');
  });
  render();
}
