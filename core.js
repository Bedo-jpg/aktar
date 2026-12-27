'use strict';

const apps = ['ChatGPT', 'Claude', 'Antigravity'];
const memory = ['project', 'goal', 'notes', 'next'];
const count = text => Math.ceil(Array.from(text).length / 4);

function handoff(values, provider, t) {
  const [name, ...parts] = values.map(value => value.trim());
  if (!parts.some(Boolean)) return '';
  const blocks = name ? ['# ' + name] : [];
  parts.forEach((value, i) => {
    if (value) blocks.push('## ' + t(memory[i + 1]) + '\n' + value);
  });
  return [...blocks, t(apps[provider])].join('\n\n');
}

function parseProject(text) {
  const data = JSON.parse(text);
  const strings = (row, size) => Array.isArray(row) && row.length === size &&
    row.every(value => typeof value === 'string');
  if (data?.format !== 'aktar-1' || !strings(data.memory, 4) ||
      !Array.isArray(data.quota) || data.quota.length !== apps.length ||
      !data.quota.every(row => strings(row, 3))) {
    throw new TypeError('Invalid Aktar project');
  }
  return data;
}

function deduplicate(text) {
  const paragraphs = text.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/);
  return [...new Set(paragraphs.map(s => s.trim()).filter(Boolean))].join('\n\n');
}

function scanCode(code, t) {
  const rules = [
    [/\bdebugger\b/, 'debug'],
    [/(?<![=!])(?:==|!=)(?!=)/, 'loose'],
    [/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/, 'catch']
  ];
  const results = [];
  code.split('\n').forEach((line, i) => {
    for (const [re, key] of rules) {
      if (re.test(line)) results.push(t('line') + ' ' + (i + 1) + ' · ' + t(key));
    }
  });
  return results;
}

function describeIssue(issue, t) {
  const details = [t(issue.code), issue.path];
  if (issue.expected) {
    const list = items => items.join(', ') || '∅';
    details.push(list(issue.expected) + ' → ' + list(issue.actual));
  }
  return details.join(' · ');
}

if (typeof module !== 'undefined') {
  module.exports = { apps, count, handoff, parseProject, deduplicate, scanCode, describeIssue };
}
