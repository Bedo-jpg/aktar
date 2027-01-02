'use strict';

const $ = id => document.getElementById(id);
const sections = {
  transfer: 'M3 7h17l-4-4m5 14H4l4 4',
  trim: 'M5 5h14M5 10h10M5 15h14M5 20h7',
  quota: 'M3 17a10 10 0 1 1 18 0M12 14l5-6M6 17h12',
  code: 'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
  lang: 'M2 5h12M8 2v3M12 5q-1 9-10 12M4 8q1 4 7 7m1 6 5-13 5 13m-8-4h6'
};
let language = 'tr', active = 'transfer', provider = 0;
let timer, demo = true;
const t = key => translate(key, language);
const values = () => memory.map(key => $(key).value);
const tools = ['raw', 'clean', 'js', 'src', 'dst'];

function toast(key) {
  clearTimeout(timer);
  $('toast').hidden = false;
  $('toast').textContent = t(key);
  timer = setTimeout(() => $('toast').hidden = true, 3400);
}

function go(tab) {
  active = tab;
  for (const id of Object.keys(sections)) {
    $(id).hidden = id !== tab;
    $('nav-' + id).setAttribute('aria-current', id === tab ? 'page' : 'false');
  }
  $('title').textContent = t(tab);
  $('intro').textContent = t(tab + 'Intro');
  refreshResetNotices();
  window.scrollTo(0, 0);
}

for (const [id, path] of Object.entries(sections)) {
  const button = document.createElement('button');
  button.id = 'nav-' + id;
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg><span data-i18n="' + id + '"></span>';
  button.onclick = () => go(id);
  $('nav').append(button);
}

function preview() {
  const name = $('project').value.trim() || t('unnamed');
  $('crumb').textContent = (demo ? t('demo') + ' · ' : '') + name;
  const md = handoff(values(), provider, t);
  $('preview').textContent = md || t('empty');
  $('size').textContent = md ? '≈ ' + count(md) + ' ' + t('unit') + '¹' : '';
  $('copy').disabled = $('md').disabled = !md;
  $('targetHint').textContent = t('hint').replace('{app}', apps[provider]);
  Array.from($('providers').children).forEach((button, i) =>
    button.setAttribute('aria-pressed', i === provider));
}

function changed() {
  demo = false;
  refreshGuard();
  preview();
}
for (const key of memory) $(key).oninput = changed;
Array.from($('providers').children).forEach((button, i) => {
  button.onclick = () => { provider = i; preview(); };
});

$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('preview').textContent);
    toast('copied');
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('preview'));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    toast('selected');
  }
};

function download(filename, text, type) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = URL.createObjectURL(new Blob([text], {type}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
$('md').onclick = () => download('aktar-' + apps[provider] + '.md',
  $('preview').textContent, 'text/markdown;charset=utf-8');

function localize(root) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-placeholder]')) el.placeholder = t(el.dataset.placeholder);
}

let resetTimer;
function refreshResetNotices() {
  clearTimeout(resetTimer);
  if (active !== 'quota' || document.hidden) return;
  const inputs = Array.from($('quotaRows').querySelectorAll('input[type="datetime-local"]'));
  const now = Date.now();
  const { due, nextDelay, nextIndices } = quotaResetStatus(inputs.map(input => input.value), now);
  let summary = t('noReset');
  if (nextDelay !== null) {
    summary = new Intl.DateTimeFormat(language, {
      dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23'
    }).format(now + nextDelay);
  }
  if ($('nextReset').textContent !== summary) $('nextReset').textContent = summary;
  const targets = $('resetTargets');
  const buttons = nextIndices.map(i => {
    const row = inputs[i].closest('.quota');
    const provider = row.closest('.quota-group').getAttribute('aria-label');
    const number = Array.from(row.parentElement.children).indexOf(row) + 1;
    return resetButton(row.querySelector('input[type="number"]'), provider, number, row.querySelector('input').value, t);
  });
  if (buttons.length !== targets.childElementCount || buttons.some((button, i) => targets.children[i] !== button)) {
    targets.replaceChildren(...buttons);
  }
  inputs.forEach((input, i) => {
    input.classList.toggle('reset-due', due[i]);
    input.parentElement.querySelector('.reset-note').hidden = !due[i];
  });
  // One timer for all rows. Recheck long waits to handle local clock changes.
  if (nextDelay !== null) {
    resetTimer = setTimeout(refreshResetNotices, Math.min(nextDelay, 60000));
  }
}
document.addEventListener('visibilitychange', refreshResetNotices);
window.addEventListener('focus', refreshResetNotices);

function addQuotaRow(list, data = ['', '', '']) {
  const row = document.createElement('div');
  row.className = 'quota';
  row.innerHTML = '<label><span data-i18n="limit"></span><input maxlength="60" data-placeholder="limitHint"></label>' +
    '<label><span data-i18n="used"></span><input type="number" min="0" max="100" step="any" placeholder="—"><progress max="100" value="0"></progress></label>' +
    '<label><span data-i18n="reset"></span><input type="datetime-local">' +
    '<small class="reset-note" data-i18n="resetDue" hidden></small></label>' +
    '<button type="button" data-i18n="removeLimit"></button>';
  localize(row);
  const fields = Array.from(row.querySelectorAll('input'));
  const meter = row.querySelector('progress');
  function refresh() {
    meter.value = Number(fields[1].value);
    meter.style.visibility = fields[1].value === '' ? 'hidden' : 'visible';
  }
  fields.forEach((field, i) => {
    field.value = data[i];
    field.oninput = () => {
      refresh();
      if (field.type !== 'number') refreshResetNotices();
      refreshGuard();
    };
  });
  row.querySelector('button').onclick = () => {
    if (list.childElementCount === 1) return;
    if (fields.some(field => field.value || field.validity.badInput) && !confirm(t('confirmLimit'))) return;
    const neighbor = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    refreshResetNotices();
    neighbor.querySelector('input').focus();
    refreshGuard();
  };
  list.append(row);
  refresh();
  return fields[0];
}

const quotaLists = apps.map(name => {
  const group = document.createElement('div');
  group.className = 'quota-group';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', name);
  group.innerHTML = '<div class="bar"><strong></strong><small data-i18n="manual"></small>' +
    '<button type="button" data-i18n="addLimit"></button></div><div class="limit-list"></div>';
  group.querySelector('strong').textContent = name;
  const list = group.querySelector('.limit-list');
  group.querySelector('button').onclick = () => {
    addQuotaRow(list).focus();
    refreshGuard();
  };
  $('quotaRows').append(group);
  addQuotaRow(list);
  return list;
});

function readQuotas() {
  return quotaLists.map(list => Array.from(list.children, row =>
    Array.from(row.querySelectorAll('input'), field => field.validity.badInput ? null : field.value)));
}

function projectFields() {
  // Keep row boundaries and assistant ownership in the unsaved-change comparison.
  return [...values(), ...readQuotas().map(group => JSON.stringify(group))];
}

let savedFields = projectFields();
function refreshGuard() {
  const key = updateLeaveGuard(window, savedFields, projectFields(), tools.some(id => $(id).value));
  const message = key ? t(key) : '';
  if ($('changeStatus').textContent !== message) $('changeStatus').textContent = message;
  return key;
}

function openProject(notes, quota = []) {
  for (const id of tools) $(id).value = '';
  for (const id of ['findings', 'differences', 'delta']) $(id).textContent = '';
  $('addCode').hidden = $('addLang').hidden = true;
  provider = 0;
  demo = false;
  memory.forEach((key, i) => $(key).value = notes[i] || '');
  quotaLists.forEach((list, i) => {
    list.replaceChildren();
    if (quota[i]) quota[i].forEach(data => addQuotaRow(list, data));
    else addQuotaRow(list);
  });
  savedFields = projectFields();
  refreshGuard();
  preview();
  go('transfer');
}
function mayReplace() {
  return !refreshGuard() || confirm(t('replace'));
}
$('new').onclick = () => {
  if (mayReplace()) { openProject([]); $('project').focus(); }
};
$('load').onclick = () => $('file').click();
$('save').onclick = () => {
  for (const field of $('quotaRows').querySelectorAll('input')) {
    if (!field.validity.valid) { go('quota'); field.reportValidity(); return; }
  }
  const data = projectForSave(values(), readQuotas());
  const filename = language === 'en' ? 'aktar-project.json' : 'aktar-proje.json';
  download(filename, JSON.stringify(data, null, 2), 'application/json');
  savedFields = projectFields();
  refreshGuard();
  toast('saved');
};
$('file').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const data = parseProject(await file.text());
    if (mayReplace()) { openProject(data.memory, quotaGroups(data)); toast('opened'); }
  } catch { toast('badFile'); }
};

function append(text) {
  if (!text.trim()) return toast('needText');
  $('notes').value = [$('notes').value, text].filter(value => value.trim()).join('\n\n');
  changed();
  go('transfer');
  toast('added');
}
function delta() {
  const a = $('raw').value, b = $('clean').value;
  $('delta').textContent = Array.from(a).length + ' → ' + Array.from(b).length +
    ' ' + t('chars') + ' ' + count(a) + ' → ' + count(b) + ' ' + t('unit');
}
$('raw').oninput = () => { $('clean').value = ''; $('delta').textContent = ''; };
$('clean').oninput = () => $('delta').textContent = '';
$('reduce').onclick = () => { $('clean').value = deduplicate($('raw').value); delta(); };
$('append').onclick = () => append($('clean').value);

function show(id, button, items) {
  $(id).textContent = items.length ? items.join('\n') : t('ok');
  $(button).hidden = !items.length;
}
$('js').oninput = () => { $('findings').textContent = ''; $('addCode').hidden = true; };
$('scan').onclick = () => {
  if (!$('js').value.trim()) return toast('needCode');
  show('findings', 'addCode', scanCode($('js').value, t));
};
$('addCode').onclick = () => append(t('codeNotes') + '\n' + $('findings').textContent);
$('src').oninput = $('dst').oninput = () => {
  $('differences').textContent = '';
  $('addLang').hidden = true;
};
$('compareBtn').onclick = () => {
  let side = 'source';
  try {
    const check = createChecker(JSON.parse($('src').value.trim()));
    side = 'translation';
    const issues = check(JSON.parse($('dst').value.trim()));
    show('differences', 'addLang', issues.map(issue => describeIssue(issue, t)));
  } catch (error) {
    $('differences').textContent = t(side) + ' ' + t('invalid') +
      (error.path ? ' ' + t('path') + ' ' + error.path : '');
    $('addLang').hidden = true;
  }
};
$('addLang').onclick = () => append(t('langNotes') + '\n' + $('differences').textContent);
for (const id of tools) $(id).addEventListener('input', refreshGuard);

function renderLanguage() {
  document.documentElement.lang = language;
  document.title = t('title');
  $('locale').value = language;
  $('toast').hidden = true;
  localize(document);
  if (demo) {
    const sample = ['DilKontrol', t('sampleGoal'), t('sampleNotes'), t('sampleNext')];
    memory.forEach((key, i) => $(key).value = sample[i]);
    // Translating the untouched sample must not mark quota edits as saved.
    savedFields.splice(0, memory.length, ...values());
  }
  refreshGuard();
  if ($('delta').textContent) delta();
  if ($('findings').textContent) $('scan').onclick();
  if ($('differences').textContent) $('compareBtn').onclick();
  go(active);
  preview();
}
$('locale').onchange = () => {
  language = $('locale').value;
  try { localStorage.setItem('aktar.language', language); } catch {}
  renderLanguage();
};
try {
  if (localStorage.getItem('aktar.language') === 'en') language = 'en';
} catch {}
renderLanguage();
