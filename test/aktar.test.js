'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { messages, translate } = require('../messages');
const { updateLeaveGuard, quotaGroups, projectForSave, quotaResetStatus, resetButton } = require('../core');
const { apps, count, handoff, parseProject, deduplicate, scanCode, describeIssue } = require('../core');
const { compare } = require('../vendor/compare');
const build = require('../build.cjs');
const tr = key => translate(key, 'tr');
const en = key => translate(key, 'en');

test('all form labels, hints and messages have both languages', () => {
  for (const pair of Object.values(messages)) {
    assert.equal(pair.length, 2);
    assert.ok(pair.every(value => value.trim()));
  }
  const html = build();
  for (const [, key] of html.matchAll(/data-(?:i18n|placeholder)="(\w+)"/g)) {
    assert.ok(en(key) && tr(key), key);
  }
});

test('all assistant templates preserve user text and localize headings', () => {
  const values = ['Şehir', 'Notlar 📝', '', 'İlerle'];
  apps.forEach((name, i) => {
    assert.equal(handoff(values, i, tr), '# Şehir\n\n## Amaç\nNotlar 📝\n\n## Sıradaki görev\nİlerle\n\n' + tr(name));
    assert.equal(handoff(values, i, en), '# Şehir\n\n## Goal\nNotlar 📝\n\n## Next task\nİlerle\n\n' + en(name));
    assert.notEqual(tr(name), en(name));
  });
  assert.equal(handoff(['Name', ' ', '', ''], 0, en), '');
});

const project = {
  format: 'aktar-1', memory: ['İş', 'Plan', 'A\nB', ''],
  quota: [['weekly', '0', ''], ['hafta', '55.5', '2026-01-02T10:00'], ['', '', '']]
};
test('original project format round trips across languages', () => {
  const data = parseProject(JSON.stringify(project));
  assert.deepEqual(data, project);
  assert.doesNotMatch(handoff(data.memory, 1, en), /55.5|hafta|weekly/);
});

test('single-limit projects keep the original file format without changing values', () => {
  const groups = quotaGroups(parseProject(JSON.stringify(project)));
  assert.deepEqual(groups, project.quota.map(row => [row]));
  assert.deepEqual(projectForSave(project.memory, groups), project);
});

test('multi-limit projects keep order, duplicate names and independent reset times', () => {
  const groups = quotaGroups(project);
  groups[0].push(['weekly', '100', '2027-01-05T12:30']);
  groups[2].push(['aylık', '0.5', ''], ['oturum', '', '2027-01-01T00:00']);
  const data = projectForSave(project.memory, groups);
  assert.equal(data.format, 'aktar-2');
  const loaded = parseProject(JSON.stringify(data));
  assert.deepEqual(quotaGroups(loaded), groups);
  assert.doesNotMatch(handoff(loaded.memory, 2, tr), /aylık|weekly|2027/);
  assert.deepEqual(projectForSave(loaded.memory, groups.map(group => group.slice(0, 1))), project);
});

test('multi-limit files reject missing assistants, empty groups and mixed formats', () => {
  const groups = project.quota.map(row => [row]);
  const invalid = [[], null, {}, project.quota[1], [['name', 50, '']], [['missing']]];
  for (const group of invalid) {
    const quota = [groups[0], group, groups[2]];
    assert.throws(() => parseProject(JSON.stringify({...project, format: 'aktar-2', quota})));
  }
  assert.throws(() => parseProject(JSON.stringify({...project, format: 'aktar-2', quota: groups.slice(1)})));
  assert.throws(() => parseProject(JSON.stringify({...project, quota: groups})));
});

test('quota reset becomes due at the entered local minute, including at midnight', () => {
  const midnight = new Date(2027, 0, 1, 0, 0).getTime();
  const times = ['2027-01-01T00:00'];
  assert.deepEqual(quotaResetStatus(times, midnight - 1), { due: [false], nextDelay: 1, nextIndices: [0] });
  assert.deepEqual(quotaResetStatus(times, midnight), { due: [true], nextDelay: null, nextIndices: [] });
  assert.deepEqual(quotaResetStatus(times, midnight + 1), { due: [true], nextDelay: null, nextIndices: [] });
});

test('quota notices skip unset dates and schedule the nearest future reset', () => {
  const now = new Date(2026, 11, 31, 12, 0).getTime();
  const times = ['', 'invalid', '2026-12-31T12:45', '2026-12-31T11:00', '2026-12-31T12:02'];
  assert.deepEqual(quotaResetStatus(times, now), {
    due: [false, false, false, true, false], nextDelay: 120000, nextIndices: [4]
  });
  assert.deepEqual(quotaResetStatus(['', 'invalid'], now), { due: [false, false], nextDelay: null, nextIndices: [] });
});

test('simultaneous resets leave the next later limit scheduled independently', () => {
  const now = new Date(2026, 11, 31, 10, 30).getTime();
  const times = ['2026-12-31T10:31', '2026-12-31T10:45', '2026-12-31T10:31'];
  const first = quotaResetStatus(times, now);
  assert.equal(first.nextDelay, 60000);
  assert.deepEqual(first.nextIndices, [0, 2]);
  assert.deepEqual(quotaResetStatus(times, now + first.nextDelay), {
    due: [true, false, true], nextDelay: 14 * 60000, nextIndices: [1]
  });
});

test('the earliest reset replaces later ties and keeps all matching row positions', () => {
  const now = new Date(2027, 0, 1, 10, 0).getTime();
  const times = ['2027-01-02T08:00', '2027-01-02T08:00', '2027-01-01T11:00', '', '2027-01-01T11:00'];
  assert.deepEqual(quotaResetStatus(times, now).nextIndices, [2, 4]);
  assert.deepEqual(quotaResetStatus(times, now + 3600000).nextIndices, [0, 1]);
});

function leavingIsBlocked(target) {
  return !target.dispatchEvent(new Event('beforeunload', { cancelable: true }));
}

test('only actual changes to project or quota fields block leaving', () => {
  const tab = new EventTarget();
  const saved = [...project.memory, ...project.quota.flat()];
  for (let i = 0; i < saved.length; i++) {
    const current = saved.slice();
    current[i] += '1';
    assert.equal(updateLeaveGuard(tab, saved, current, false), 'unsaved');
    assert.ok(leavingIsBlocked(tab));
    current[i] = saved[i];
    assert.equal(updateLeaveGuard(tab, saved, current, false), '');
    assert.equal(leavingIsBlocked(tab), false);
  }
});

test('saving a project leaves temporary tool text protected until it is cleared', () => {
  const tab = new EventTarget();
  const draft = ['Edit'];
  assert.equal(updateLeaveGuard(tab, [''], draft, true), 'unsavedBoth');
  assert.ok(leavingIsBlocked(tab));
  assert.equal(updateLeaveGuard(tab, draft, draft, true), 'temporary');
  assert.ok(leavingIsBlocked(tab));
  assert.equal(updateLeaveGuard(tab, draft, draft, false), '');
  assert.equal(leavingIsBlocked(tab), false);
});

test('independent tabs and both warning languages work without persistent storage', () => {
  const a = new EventTarget(), b = new EventTarget();
  const key = updateLeaveGuard(a, [''], ['new'], false);
  assert.match(tr(key), /Kaydedilmemiş/);
  assert.match(en(key), /Unsaved/);
  assert.ok(leavingIsBlocked(a));
  assert.equal(leavingIsBlocked(b), false);
});

test('malformed projects are rejected', () => {
  for (const change of [{format: 'x'}, {memory: [1,2,3,4]}, {quota: []}, {quota: [[],[],[]]}]) {
    assert.throws(() => parseProject(JSON.stringify({...project, ...change})));
  }
  assert.throws(() => parseProject('null'));
  assert.throws(() => parseProject('bad json'));
});

test('paragraphs are deduplicated in order and token estimates count Unicode code points', () => {
  assert.equal(deduplicate('A\r\n \r\nB\n\nA\n\nb'), 'A\n\nB\n\nb');
  assert.equal(count('🪴çğü'), 1);
  assert.equal(count(''), 0);
});

test('duplicate prose is removed but every fenced example keeps its whitespace', () => {
  const code = '  ```js\n  run();  \n\n    run();\n\n    run();\n\n\n  ```';
  const input = ['Note', code, 'Note', code].join('\n\n');
  assert.equal(deduplicate(input.replaceAll('\n', '\r\n')), ['Note', code, code].join('\n\n'));
  assert.ok(handoff(['', '', code, ''], 0, en).includes(code));
});

test('a closer must match the marker, length and end of line', () => {
  for (const marker of ['~~~~', '````']) {
    const block = [marker + 'md', '```', '~~~', marker + ' text', '', 'X', '', 'X', '', marker + marker[0] + '\t'].join('\n');
    assert.equal(deduplicate('X\n' + block + '\nX\n\nY\n\nY'), 'X\n' + block + '\n\nY');
  }
});

test('unclosed code extends to the end and preserves trailing whitespace', () => {
  const code = '~~~sh\n\n  echo hi\n\n  echo hi  \n\n';
  assert.equal(deduplicate('A\n\nA\n\n' + code), 'A\n\n' + code);
});

test('inline code, short markers and invalid backtick info do not start fences', () => {
  for (const line of ['Example ```', '~~', '```foo`bar']) {
    assert.equal(deduplicate(line + '\n\nA\n\nA'), line + '\n\nA');
  }
});

test('reset shortcuts focus the matching usage field even when names repeat', () => {
  let focused;
  const field = () => ({
    ownerDocument: { createElement: tag => ({ tag }) },
    focus() { focused = this; },
    scrollIntoView() {}
  });
  const first = field(), second = field();
  const a = resetButton(first, 'Claude', 1, 'Weekly', en);
  const b = resetButton(second, 'Claude', 2, 'Weekly', en);
  assert.equal(b.tag, 'button');
  assert.equal(b.type, 'button');
  assert.equal(a.textContent, 'Claude · Limit 1 · Weekly');
  assert.equal(b.textContent, 'Claude · Limit 2 · Weekly');
  b.onclick();
  assert.equal(focused, second);
  a.onclick();
  assert.equal(focused, first);
});

test('timer refresh, language changes and renumbering reuse the same shortcut', () => {
  const field = { ownerDocument: { createElement: () => ({}) } };
  const button = resetButton(field, 'ChatGPT', 2, '   ', en);
  assert.equal(button.textContent, 'ChatGPT · Limit 2');
  assert.equal(resetButton(field, 'ChatGPT', 2, '', en), button);
  assert.equal(resetButton(field, 'ChatGPT', 1, ' <b>Hafta</b> ', tr), button);
  assert.equal(button.textContent, 'ChatGPT · Sınır 1 · <b>Hafta</b>');
  assert.match(button.title, /git/);
});

test('JavaScript checks skip strict equality and report localized line numbers', () => {
  const code = 'a === b; b !== c;\ndebugger;\na != b;\ncatch {}';
  assert.equal(scanCode(code, tr).length, 3);
  assert.match(scanCode(code, tr)[0], /^Satır 2/);
  assert.match(scanCode(code, en)[2], /^Line 4/);
});

test('DilKontrol paths and placeholder names survive localization', () => {
  const issues = compare({'a/b': '{name}', x: 'a'}, {'a/b': '{isim}'});
  assert.equal(describeIssue(issues[0], en), 'Placeholder mismatch · /a~1b · {name} → {isim}');
  assert.equal(describeIssue(issues[1], tr), 'Eksik anahtar · /x');
});

test('download is self-contained, carries both licenses and matches source', () => {
  const html = build();
  assert.doesNotMatch(html, /<script src=|<link rel="stylesheet"/);
  assert.match(html, /DilKontrol contributors/);
  assert.match(html, /Aktar contributors/);
  assert.equal(fs.readFileSync(path.join(__dirname, '../Aktar.html'), 'utf8').replace(/\r\n/g, '\n'), html);
});
