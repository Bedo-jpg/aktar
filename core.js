'use strict';

const apps = ['ChatGPT', 'Claude', 'Antigravity'];
const memory = ['project', 'goal', 'notes', 'next'];
const count = text => Math.ceil(Array.from(text).length / 4);

function requestLeaveConfirmation(event) {
  event.preventDefault();
}

function updateLeaveGuard(target, saved, current, temporary) {
  const changed = current.some((value, index) => value !== saved[index]);
  // Reuse one listener and remove it as soon as there is nothing to lose.
  if (changed || temporary) {
    target.addEventListener('beforeunload', requestLeaveConfirmation);
  } else {
    target.removeEventListener('beforeunload', requestLeaveConfirmation);
  }
  if (changed) return temporary ? 'unsavedBoth' : 'unsaved';
  return temporary ? 'temporary' : '';
}

function handoff(values, provider, t) {
  // Indentation at the start of a Markdown fence affects its contents.
  const [name, ...parts] = values.map((value, i) =>
    memory[i] === 'notes' && value.trim() ? value : value.trim());
  if (!parts.some(Boolean)) return '';
  const blocks = name ? ['# ' + name] : [];
  parts.forEach((value, i) => {
    if (value) blocks.push('## ' + t(memory[i + 1]) + '\n' + value);
  });
  return [...blocks, t(apps[provider])].join('\n\n');
}

function quotaResetStatus(times, now = Date.now()) {
  let nextDelay = null;
  const nextIndices = [];
  const due = times.map((value, index) => {
    // datetime-local values have no offset. Interpret them in the device's time zone.
    const reset = Date.parse(value);
    if (!Number.isFinite(reset)) return false;
    if (reset <= now) return true;
    const delay = reset - now;
    if (nextDelay === null || delay < nextDelay) {
      nextDelay = delay;
      nextIndices.length = 0;
    }
    if (delay === nextDelay) nextIndices.push(index);
    return false;
  });
  return { due, nextDelay, nextIndices };
}

// Keep keyboard focus through timer refreshes. A row's name and position can change.
const resetButtons = new WeakMap();
function resetButton(field, provider, number, name, t) {
  let button = resetButtons.get(field);
  if (!button) {
    button = field.ownerDocument.createElement('button');
    button.type = 'button';
    button.onclick = () => {
      field.focus({ preventScroll: true });
      field.scrollIntoView({ block: 'center' });
    };
    resetButtons.set(field, button);
  }
  const label = [provider, t('unnamedLimit') + ' ' + number, name.trim()].filter(Boolean).join(' · ');
  if (button.textContent !== label) button.textContent = label;
  button.title = t('goToUsage');
  button.ariaLabel = label + ' — ' + button.title;
  return button;
}

function quotaGroups(project) {
  return project.format === 'aktar-1' ? project.quota.map(row => [row]) : project.quota;
}

function projectForSave(notes, groups) {
  // Legacy readers only know one row per assistant. Never silently drop extra rows.
  if (groups.every(group => group.length === 1)) {
    return { format: 'aktar-1', memory: notes, quota: groups.map(group => group[0]) };
  }
  return { format: 'aktar-2', memory: notes, quota: groups };
}

function parseProject(text) {
  const data = JSON.parse(text);
  const strings = (row, size) => Array.isArray(row) && row.length === size &&
    row.every(value => typeof value === 'string');
  if (!['aktar-1', 'aktar-2'].includes(data?.format) || !strings(data.memory, 4) ||
      !Array.isArray(data.quota) || data.quota.length !== apps.length ||
      !quotaGroups(data).every(group => Array.isArray(group) && group.length > 0 &&
        group.every(row => strings(row, 3)))) {
    throw new TypeError('Invalid Aktar project');
  }
  return data;
}

function deduplicate(text) {
  const seen = new Set();
  const output = [];
  const paragraph = [];
  let fence = '';
  let blank = false;

  function emit(value) {
    if (blank && output.length) output.push('');
    output.push(value);
    blank = false;
  }

  function flush() {
    const value = paragraph.join('\n').trim();
    paragraph.length = 0;
    if (value && !seen.has(value)) {
      seen.add(value);
      emit(value);
    }
  }

  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    // Copy fenced lines directly, including blank lines and unfinished examples.
    if (fence) {
      output.push(line);
      const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1].startsWith(fence)) fence = '';
      continue;
    }
    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (open && (open[1][0] === '~' || !open[2].includes('`'))) {
      flush();
      fence = open[1];
      emit(line);
    } else if (/^[ \t]*$/.test(line)) {
      flush();
      blank = true;
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return output.join('\n');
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
  module.exports = { apps, count, handoff, parseProject, quotaGroups, projectForSave, quotaResetStatus,
    resetButton, deduplicate, scanCode, describeIssue, updateLeaveGuard };
}
