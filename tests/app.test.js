/**
 * Automated End-to-End Store & DOM Test Suite for Taskflow Pro
 * Run with: npm test
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function createMockElement(tagName = 'div', id = '') {
  const listeners = {};
  let _innerHTML = '';

  const el = {
    tagName: tagName.toUpperCase(),
    id,
    value: '',
    textContent: '',
    type: '',
    checked: false,
    style: {},
    dataset: {},
    attributes: {},
    children: [],
    parentNode: null,
    onclick: null,
    onchange: null,
    onblur: null,
    onkeydown: null,
    ondblclick: null,

    classList: {
      _set: new Set(),
      add(...cls) {
        cls.forEach(c => this._set.add(c));
      },
      remove(...cls) {
        cls.forEach(c => this._set.delete(c));
      },
      toggle(c, force) {
        if (typeof force === 'boolean') {
          force ? this._set.add(c) : this._set.delete(c);
          return force;
        }
        if (this._set.has(c)) {
          this._set.delete(c);
          return false;
        }
        this._set.add(c);
        return true;
      },
      contains(c) {
        return this._set.has(c);
      }
    },

    get className() {
      return Array.from(this.classList._set).join(' ');
    },
    set className(val) {
      this.classList._set = new Set(String(val || '').split(/\s+/).filter(Boolean));
    },

    get innerHTML() {
      return _innerHTML;
    },
    set innerHTML(val) {
      _innerHTML = String(val || '');
      this.children = [];
      if (_innerHTML) {
        const tagRegex = /<(button|span|div|select|input|option|h3|p)\b([^>]*)>/gi;
        let m;
        while ((m = tagRegex.exec(_innerHTML)) !== null) {
          const child = createMockElement(m[1]);
          const attrs = m[2] || '';
          const idMatch = attrs.match(/\bid=["']([^"']+)["']/i);
          if (idMatch) child.id = idMatch[1];
          const clsMatch = attrs.match(/\bclass=["']([^"']+)["']/i);
          if (clsMatch) child.className = clsMatch[1];
          this.appendChild(child);
        }
      }
    },

    setAttribute(name, val) {
      this.attributes[name] = String(val);
      if (name.startsWith('data-')) {
        const camel = name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[camel] = String(val);
      }
    },
    getAttribute(name) {
      return this.attributes[name] || null;
    },

    appendChild(child) {
      if (!child) return child;
      if (child.tagName === '#FRAGMENT') {
        child.children.forEach(c => this.appendChild(c));
        return child;
      }
      child.parentNode = this;
      this.children.push(child);
      return child;
    },

    remove() {
      if (this.parentNode) {
        this.parentNode.children = this.parentNode.children.filter(c => c !== this);
      }
    },

    replaceWith(node) {
      if (this.parentNode) {
        const idx = this.parentNode.children.indexOf(this);
        if (idx !== -1) this.parentNode.children[idx] = node;
      }
    },

    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },

    dispatchEvent(event) {
      const evt = {
        preventDefault: () => {},
        stopPropagation: () => {},
        target: el,
        currentTarget: el,
        ...event
      };
      const fnName = 'on' + evt.type;
      if (typeof el[fnName] === 'function') el[fnName](evt);
      (listeners[evt.type] || []).forEach(fn => fn(evt));
    },

    click() {
      this.dispatchEvent({ type: 'click', clientX: 100, clientY: 100 });
    },
    focus() {},
    blur() {},
    select() {},
    reset() {
      this.value = '';
    },
    closest() {
      return null;
    },
    getContext() {
      return null;
    },

    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    },

    querySelectorAll(selector) {
      const results = [];
      const visit = (node) => {
        for (const child of node.children || []) {
          if (matchesSelector(child, selector)) results.push(child);
          visit(child);
        }
      };
      visit(this);
      return results;
    }
  };

  return el;
}

function matchesSelector(el, selector) {
  if (!selector) return false;
  if (selector.startsWith('#')) return el.id === selector.slice(1);
  if (selector.startsWith('.')) return el.classList.contains(selector.slice(1));
  if (selector.startsWith('[') && selector.endsWith(']')) {
    const inner = selector.slice(1, -1);
    const [k, v] = inner.split('=');
    const actual = el[k] !== undefined ? String(el[k]) : el.getAttribute(k);
    return v ? actual === v.replace(/["']/g, '') : actual !== null;
  }
  return el.tagName === selector.toUpperCase();
}

function createTestEnvironment(initialStorage = {}) {
  const elementsById = {};
  const idList = [
    'viewContentArea', 'quickAddForm', 'quickTaskInput', 'quickTaskDate',
    'quickTaskPriority', 'quickTaskCategory', 'priorityFilterSelect', 'globalSearchInput',
    'activeViewHeading', 'activeViewSubtitle',
    'count-all', 'count-today', 'count-tomorrow', 'count-upcoming',
    'count-overdue', 'count-starred', 'count-completed',
    'categoriesListNav', 'tagsListNav', 'productivityPercent',
    'productivityProgressBar', 'productivityRatio', 'streakCount',
    'bulkSelectToggleBtn', 'modalTaskCategory', 'toastContainer',
    'exportJsonBtn', 'exportCsvBtn', 'exportMdBtn', 'printTasksBtn',
    'taskModal', 'taskModalForm', 'modalTaskId', 'modalTaskTitle',
    'modalTaskDescription', 'modalTaskDueDate', 'modalTaskDueTime',
    'modalTaskPriority', 'modalTaskTags', 'modalTaskRecurrence',
    'modalSubtasksList', 'shortcutsModal', 'focusModal', 'focusTaskSelect', 'focusTimerClock',
    'focusHeaderPill', 'focusProgressFill', 'focusSessionsCount', 'focusMinutesCount',
    'focusStartBtn', 'focusStartBtnText', 'focusStartIcon', 'focusTimerStatus', 'focusTimerToggleBtn'
  ];

  idList.forEach(id => {
    const tag = id.includes('Form') ? 'form' : (id.includes('Select') || id.includes('Priority') || id.includes('Category') ? 'select' : 'div');
    elementsById[id] = createMockElement(tag, id);
  });
  elementsById.quickTaskPriority.value = 'medium';
  elementsById.quickTaskCategory.value = 'general';

  const windowListeners = {};
  const createdDownloads = [];
  const blobs = [];
  const intervals = {};
  let nextIntervalId = 1;

  const segmentedBtns = ['list', 'kanban', 'calendar', 'matrix', 'analytics'].map(view => {
    const btn = createMockElement('button');
    btn.className = view === 'list' ? 'segmented-btn active' : 'segmented-btn';
    btn.dataset.view = view;
    return btn;
  });

  const localStorageMock = {
    _data: { ...initialStorage },
    getItem(k) {
      return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null;
    },
    setItem(k, v) {
      this._data[k] = String(v);
    }
  };

  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Set,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    parseInt,
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: (fn) => {
      const id = nextIntervalId++;
      intervals[id] = fn;
      return id;
    },
    clearInterval: (id) => {
      delete intervals[id];
    },
    requestAnimationFrame: () => 0,
    Blob: class MockBlob {
      constructor(parts, opts) {
        this.parts = parts;
        this.type = opts?.type || '';
        blobs.push(this);
      }
    },
    URL: {
      createObjectURL(blob) {
        return `blob:mock/${blobs.indexOf(blob)}`;
      },
      revokeObjectURL() {}
    },
    localStorage: localStorageMock,
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener(type, fn) {
        if (!windowListeners[type]) windowListeners[type] = [];
        windowListeners[type].push(fn);
      },
      removeEventListener() {},
      print() {},
      dispatchEvent(evt) {
        const normalized = { preventDefault: () => {}, stopPropagation: () => {}, ...evt };
        (windowListeners[normalized.type] || []).forEach(fn => fn(normalized));
      }
    },
    document: {
      readyState: 'complete',
      activeElement: { tagName: 'BODY' },
      documentElement: { setAttribute() {} },
      getElementById(id) {
        return elementsById[id] || null;
      },
      querySelectorAll(selector) {
        if (selector === '.segmented-btn') return segmentedBtns;
        return [];
      },
      createElement(tag) {
        const el = createMockElement(tag);
        if (tag.toLowerCase() === 'a') {
          const origClick = el.click.bind(el);
          el.click = () => {
            createdDownloads.push({ href: el.href, download: el.download });
            origClick();
          };
        }
        return el;
      },
      createDocumentFragment() {
        return createMockElement('#FRAGMENT');
      },
      addEventListener() {}
    }
  };

  const appCode = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  vm.runInNewContext(appCode, sandbox);

  return {
    sandbox,
    elementsById,
    segmentedBtns,
    intervals,
    localStorage: localStorageMock,
    blobs,
    createdDownloads,
    getTasks() {
      return JSON.parse(localStorageMock.getItem('taskflow_tasks_v2') || '[]');
    }
  };
}

function runTests() {
  let passed = 0;

  function test(name, fn) {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  }

  console.log('Running Taskflow Pro Automated Tests...\n');

  test('initializes with default demo tasks and updates streak from today completed demo task', () => {
    const env = createTestEnvironment();
    const cards = env.elementsById.viewContentArea.querySelectorAll('.task-card');
    assert.strictEqual(cards.length, 4);
    assert.strictEqual(env.elementsById.streakCount.textContent, '🔥 1 day streak');
    assert.strictEqual(env.elementsById.productivityRatio.textContent, '1/4 completed');
  });

  test('Quick-Add NLP parses title, due date, due time, priority, tags, category, and recurrence', () => {
    const env = createTestEnvironment();
    env.elementsById.quickTaskInput.value = 'Sprint planning tomorrow at 2:30pm !urgent #work #sync every week';
    env.elementsById.quickAddForm.dispatchEvent({ type: 'submit' });

    const tasks = env.getTasks();
    const added = tasks[0];
    assert.strictEqual(added.title, 'Sprint planning');
    assert.strictEqual(added.priority, 'urgent');
    assert.strictEqual(added.category, 'work');
    assert.strictEqual(added.dueTime, '14:30');
    assert.strictEqual(added.recurrence, 'weekly');
    assert.deepStrictEqual(added.tags, ['work', 'sync']);

    const expectedDate = new Date();
    expectedDate.setDate(expectedDate.getDate() + 1);
    assert.strictEqual(added.dueDate, expectedDate.toISOString().split('T')[0]);
  });

  test('completing a recurring task advances due date, keeps task active, and preserves streak activity', () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const seedTask = {
      id: 'rec-1',
      title: 'Daily standup',
      description: '',
      dueDate: todayStr,
      dueTime: '09:00',
      priority: 'high',
      category: 'work',
      tags: ['standup'],
      recurrence: 'daily',
      completed: false,
      completedAt: null,
      starred: false,
      subtasks: [{ id: 's1', title: 'Prep updates', completed: true }],
      order: 0,
      createdAt: new Date().toISOString()
    };

    const env = createTestEnvironment({
      taskflow_tasks_v2: JSON.stringify([seedTask])
    });

    const card = env.elementsById.viewContentArea.querySelector('.task-card');
    assert.ok(card, 'Task card should be rendered');
    const checkbox = card.querySelector('.custom-checkbox');
    assert.ok(checkbox, 'Task checkbox should exist');
    checkbox.click();

    const updated = env.getTasks()[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    assert.strictEqual(updated.completed, false, 'Recurring task remains active');
    assert.strictEqual(updated.dueDate, tomorrow.toISOString().split('T')[0]);
    assert.strictEqual(updated.subtasks[0].completed, false, 'Subtasks reset on rollover');
    assert.strictEqual(env.elementsById.streakCount.textContent, '🔥 1 day streak');
  });

  test('duplicating a task creates an unchecked copy right below the source task', () => {
    const env = createTestEnvironment();
    const initialCount = env.elementsById.viewContentArea.querySelectorAll('.task-card').length;
    const firstCard = env.elementsById.viewContentArea.querySelector('.task-card');
    const dupBtn = firstCard.querySelector('[title="Duplicate task"]');
    assert.ok(dupBtn, 'Duplicate button should be present on task card');
    dupBtn.click();

    const tasks = env.getTasks();
    assert.strictEqual(tasks.length, initialCount + 1);
    assert.strictEqual(tasks[1].title, `${tasks[0].title} (Copy)`);
    assert.strictEqual(tasks[1].completed, false);
    assert.notStrictEqual(tasks[1].id, tasks[0].id);
  });

  test('bulk multi-select supports selecting all, setting priority, and deleting with Ctrl+Z Undo', () => {
    const env = createTestEnvironment();
    const originalCount = env.elementsById.viewContentArea.querySelectorAll('.task-card').length;

    env.elementsById.bulkSelectToggleBtn.click();
    const bar = env.elementsById.viewContentArea.querySelector('.bulk-action-bar');
    assert.ok(bar, 'Bulk action bar should appear when selection mode is enabled');

    const selectAllBtn = bar.querySelectorAll('.bulk-btn')[0];
    selectAllBtn.click();

    const updatedBar = env.elementsById.viewContentArea.querySelector('.bulk-action-bar');
    const prioritySelect = updatedBar.querySelector('.bulk-priority-select');
    prioritySelect.dispatchEvent({ type: 'change', target: { value: 'urgent' } });
    assert.ok(env.getTasks().every(t => t.priority === 'urgent'));

    const deleteBtn = env.elementsById.viewContentArea.querySelector('.bulk-btn-danger');
    deleteBtn.click();
    assert.strictEqual(env.getTasks().length, 0);

    env.sandbox.window.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
    assert.strictEqual(env.getTasks().length, originalCount, 'Ctrl+Z should restore bulk-deleted tasks');
  });

  test('exports valid Markdown, CSV, and JSON payloads', () => {
    const env = createTestEnvironment();

    env.elementsById.exportMdBtn.click();
    env.elementsById.exportCsvBtn.click();
    env.elementsById.exportJsonBtn.click();

    assert.strictEqual(env.blobs.length, 3);
    assert.ok(env.blobs[0].parts[0].includes('# Taskflow Pro — Productivity Report'));
    assert.ok(env.blobs[1].parts[0].startsWith('ID,Title,Description,Due Date'));
    const parsedJson = JSON.parse(env.blobs[2].parts[0]);
    assert.strictEqual(parsedJson.version, 2);
    assert.strictEqual(parsedJson.tasks.length, 4);
  });

  test('renders overdue banner and reschedules overdue tasks to today in one click', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];

    const env = createTestEnvironment({
      taskflow_tasks_v2: JSON.stringify([{
        id: 'od-1',
        title: 'Overdue report',
        description: '',
        dueDate: yesterdayStr,
        dueTime: '',
        priority: 'high',
        category: 'work',
        tags: [],
        recurrence: 'none',
        completed: false,
        completedAt: null,
        starred: false,
        subtasks: [],
        order: 0,
        createdAt: new Date().toISOString()
      }])
    });

    const reschedBtn = env.elementsById.viewContentArea.querySelector('#rescheduleOverdueBtn');
    assert.ok(reschedBtn, 'Overdue reschedule button should be rendered');
    reschedBtn.click();

    const updated = env.getTasks()[0];
    assert.strictEqual(updated.dueDate, todayStr);
  });

  test('supports inline quick subtask addition and Clear Completed with Undo', () => {
    const env = createTestEnvironment();

    // Add subtask inline on the first active card (demo-1 has 3 subtasks)
    const firstCard = env.elementsById.viewContentArea.querySelector('.task-card');
    const subInput = firstCard.querySelector('.inline-subtask-input');
    const subBtn = firstCard.querySelector('.inline-subtask-btn');
    assert.ok(subInput && subBtn, 'Inline subtask input and add button should exist');
    subInput.value = 'Verify deployment checklist';
    subBtn.click();

    const afterSub = env.getTasks().find(t => t.id === 'demo-1');
    assert.strictEqual(afterSub.subtasks.length, 4);
    assert.strictEqual(afterSub.subtasks[3].title, 'Verify deployment checklist');

    // Clear completed tasks (demo-2 is completed by default)
    const clearCompBtn = env.elementsById.viewContentArea.querySelector('.btn-clear-completed');
    assert.ok(clearCompBtn, 'Clear Completed button should render in Completed group');
    clearCompBtn.click();
    assert.strictEqual(env.getTasks().some(t => t.completed), false);

    // Undo restores cleared completed task
    env.sandbox.window.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
    assert.strictEqual(env.getTasks().some(t => t.completed), true);
  });

  test('displays active filter pills bar and supports launching focus timer per task', () => {
    const env = createTestEnvironment();

    // Filter by tag and priority
    const tagChip = env.elementsById.viewContentArea.querySelector('.badge-tag');
    assert.ok(tagChip, 'Task card should show tag badge');
    tagChip.click();

    env.elementsById.priorityFilterSelect.dispatchEvent({ type: 'change', target: { value: 'urgent' } });

    const filtersBar = env.elementsById.viewContentArea.querySelector('.active-filters-bar');
    assert.ok(filtersBar, 'Active filters bar should render');
    assert.strictEqual(filtersBar.querySelectorAll('.active-filter-pill').length, 2);

    const clearAllBtn = filtersBar.querySelector('.btn-clear-filters');
    assert.ok(clearAllBtn, 'Clear all filters button should appear with 2+ filters');
    clearAllBtn.click();
    assert.strictEqual(env.elementsById.viewContentArea.querySelector('.active-filters-bar'), null);

    // Quick task focus launcher pre-selects the task and opens focus modal
    const firstCard = env.elementsById.viewContentArea.querySelector('.task-card');
    const focusBtn = firstCard.querySelector('[title="Focus on this task"]');
    assert.ok(focusBtn, 'Quick focus button should exist on uncompleted task card');
    focusBtn.click();

    assert.ok(env.elementsById.focusModal.classList.contains('active'));
    assert.strictEqual(env.elementsById.focusTaskSelect.value, 'demo-1');
  });

  test('server handles /health, bad URIs, and prevents path traversal', () => {
    const { createAppServer } = require('../server');
    const server = createAppServer();

    function invoke(url) {
      let status = 0;
      let headers = {};
      let body = '';
      server.emit('request', { url }, {
        writeHead(code, hdrs) {
          status = code;
          headers = hdrs || {};
        },
        end(chunk = '') {
          body += chunk;
        }
      });
      return { status, headers, body };
    }

    const health = invoke('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(JSON.parse(health.body).status, 'ok');

    assert.strictEqual(invoke('/%ZZ').status, 400);
    assert.strictEqual(invoke('/../../etc/passwd').status, 403);
    assert.strictEqual(invoke('/.git/config').status, 403);
  });

  test('supports bulk category move with Undo recovery', () => {
    const env = createTestEnvironment();
    env.elementsById.bulkSelectToggleBtn.click();

    const selectAllBtn = env.elementsById.viewContentArea.querySelector('.bulk-action-bar').querySelector('.bulk-btn');
    selectAllBtn.click();

    const categorySelect = env.elementsById.viewContentArea.querySelector('.bulk-category-select');
    assert.ok(categorySelect, 'Bulk category selector should render when tasks are selected');
    categorySelect.dispatchEvent({ type: 'change', target: { value: 'personal' } });

    assert.ok(env.getTasks().every(t => t.category === 'personal'));

    env.sandbox.window.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
    assert.strictEqual(env.getTasks()[0].category, 'work', 'Ctrl+Z should restore prior categories');
  });

  test('Kanban board supports moving tasks without subtasks into In Progress and Done', () => {
    const env = createTestEnvironment();
    env.segmentedBtns[1].click(); // switch to kanban

    const columns = env.elementsById.viewContentArea.querySelectorAll('.kanban-column-body');
    assert.strictEqual(columns.length, 3);

    const inProgressCol = columns.find(c => c.dataset.columnId === 'inprogress');
    assert.ok(inProgressCol, 'In Progress column should exist');

    // demo-4 has no subtasks and starts in To Do; drop onto In Progress
    inProgressCol.dispatchEvent({
      type: 'drop',
      dataTransfer: { getData: () => 'demo-4' }
    });

    const movedTask = env.getTasks().find(t => t.id === 'demo-4');
    assert.strictEqual(movedTask.status, 'inprogress');
    assert.strictEqual(movedTask.completed, false);

    const refreshedInProgress = env.elementsById.viewContentArea
      .querySelectorAll('.kanban-column-body')
      .find(c => c.dataset.columnId === 'inprogress');
    assert.ok(refreshedInProgress.querySelectorAll('.task-card').some(c => c.dataset.taskId === 'demo-4'));
  });

  test('tracks focus minutes on linked tasks and summarizes focus metrics in Analytics view', () => {
    const env = createTestEnvironment();
    const firstCard = env.elementsById.viewContentArea.querySelector('.task-card');
    firstCard.querySelector('[title="Focus on this task"]').click();
    assert.strictEqual(env.elementsById.focusTaskSelect.value, 'demo-1');

    env.elementsById.focusStartBtn.click();
    const tickFn = Object.values(env.intervals)[0];
    assert.ok(typeof tickFn === 'function', 'Focus interval callback should be registered');

    for (let i = 0; i <= 25 * 60; i++) {
      tickFn();
    }

    const updatedTask = env.getTasks().find(t => t.id === 'demo-1');
    assert.strictEqual(updatedTask.focusMinutes, 25);

    const focusBadge = env.elementsById.viewContentArea.querySelector('.badge-focus-time');
    assert.ok(focusBadge, 'Focus badge should appear on the task card');
    assert.strictEqual(focusBadge.textContent, '🍅 25m');

    env.segmentedBtns[4].click(); // switch to analytics
    const statsGrid = env.elementsById.viewContentArea.querySelector('.stats-grid');
    assert.ok(statsGrid.innerHTML.includes('Focus Today'));
    assert.ok(statsGrid.innerHTML.includes('1 session completed'));
  });

  test('Quick-Add NLP supports next week, weekday names, and !star / !important shorthands', () => {
    const env = createTestEnvironment();

    env.elementsById.quickTaskInput.value = 'Release retrospective next week !star #work';
    env.elementsById.quickAddForm.dispatchEvent({ type: 'submit' });

    const nextWeekDate = new Date();
    nextWeekDate.setDate(nextWeekDate.getDate() + 7);
    const expectedNextWeek = `${nextWeekDate.getFullYear()}-${String(nextWeekDate.getMonth() + 1).padStart(2, '0')}-${String(nextWeekDate.getDate()).padStart(2, '0')}`;

    const firstAdded = env.getTasks()[0];
    assert.strictEqual(firstAdded.title, 'Release retrospective');
    assert.strictEqual(firstAdded.starred, true);
    assert.strictEqual(firstAdded.category, 'work');
    assert.strictEqual(firstAdded.dueDate, expectedNextWeek);

    env.elementsById.quickTaskInput.value = 'Doctor checkup on Friday !important';
    env.elementsById.quickAddForm.dispatchEvent({ type: 'submit' });

    const secondAdded = env.getTasks()[0];
    assert.strictEqual(secondAdded.title, 'Doctor checkup');
    assert.strictEqual(secondAdded.starred, true);
    const parsedDue = new Date(`${secondAdded.dueDate}T00:00:00`);
    assert.strictEqual(parsedDue.getDay(), 5, 'Should resolve to an upcoming Friday');
  });

  test('quick postpone shifts due date by +1 day with Undo and supports S/? keyboard shortcuts', () => {
    const today = new Date();
    const origDueDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const env = createTestEnvironment();
    const firstCard = env.elementsById.viewContentArea.querySelector('.task-card');

    const postponeBtn = firstCard.querySelector('[title="Postpone +1 day"]');
    assert.ok(postponeBtn, 'Postpone +1 day button should be present on active cards');
    postponeBtn.click();

    const expectedTomorrow = new Date(`${origDueDate}T00:00:00`);
    expectedTomorrow.setDate(expectedTomorrow.getDate() + 1);
    const expectedStr = `${expectedTomorrow.getFullYear()}-${String(expectedTomorrow.getMonth() + 1).padStart(2, '0')}-${String(expectedTomorrow.getDate()).padStart(2, '0')}`;
    assert.strictEqual(env.getTasks()[0].dueDate, expectedStr);

    // Undo restores previous due date
    env.sandbox.window.dispatchEvent({ type: 'keydown', key: 'z', ctrlKey: true });
    assert.strictEqual(env.getTasks()[0].dueDate, origDueDate);

    // Press S to toggle Bulk Select Mode
    env.sandbox.window.dispatchEvent({ type: 'keydown', key: 's' });
    assert.ok(env.elementsById.viewContentArea.querySelector('.bulk-action-bar'), 'S shortcut should toggle selection mode');

    // Press ? to open Keyboard Shortcuts modal
    env.sandbox.window.dispatchEvent({ type: 'keydown', key: '?' });
    assert.ok(env.elementsById.shortcutsModal.classList.contains('active'), '? shortcut should open shortcuts modal');
  });

  test('bulkComplete syncs Kanban status for standard and recurring tasks', () => {
    const env = createTestEnvironment();
    env.elementsById.quickTaskInput.value = 'Run database backup !high every week';
    env.elementsById.quickAddForm.dispatchEvent({ type: 'submit' });

    env.elementsById.bulkSelectToggleBtn.click();
    env.elementsById.viewContentArea.querySelector('.bulk-action-bar').querySelector('.bulk-btn').click();
    env.elementsById.viewContentArea.querySelector('.bulk-btn-success').click();

    const tasks = env.getTasks();
    const recurring = tasks.find(t => t.title === 'Run database backup');
    const standard = tasks.find(t => t.id === 'demo-1');
    assert.strictEqual(recurring.status, 'todo');
    assert.strictEqual(recurring.completed, false);
    assert.strictEqual(standard.status, 'done');
    assert.strictEqual(standard.completed, true);
  });

  console.log(`\n✅ All ${passed} tests passed!`);
}

runTests();
