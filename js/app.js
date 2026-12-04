// js/app.js — Todo List Life Dashboard
// Widget implementations will be added in tasks 2–7

// =============================================================================
// StorageManager — all localStorage reads and writes
// Requirements: 5.1, 5.2, 5.3, 5.4
// =============================================================================
const StorageManager = {
  KEYS: {
    TASKS: 'tld_tasks',
    LINKS: 'tld_links',
  },

  /**
   * Read and deserialise a value from localStorage.
   * Returns null if the key is absent, localStorage is unavailable,
   * or the stored value is not valid JSON.
   * @param {string} key
   * @returns {any|null}
   */
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  /**
   * Serialise a value to JSON and write it to localStorage.
   * Silently swallows any exceptions (quota exceeded, private-browsing, etc.).
   * @param {string} key
   * @param {any} value
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Swallow silently — in-memory state is unaffected
    }
  },
};

// =============================================================================
// GreetingWidget — live time, date, and contextual greeting
// Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7
// =============================================================================
const GreetingWidget = {
  /**
   * Maps an integer hour (0–23) to a greeting string.
   * @param {number} hour
   * @returns {string}
   */
  _getGreeting(hour) {
    if (hour >= 5 && hour <= 11) return 'Good Morning';
    if (hour >= 12 && hour <= 17) return 'Good Afternoon';
    if (hour >= 18 && hour <= 20) return 'Good Evening';
    return 'Good Night'; // 21–23 and 0–4
  },

  /**
   * Reads the current time and date, then writes them to the DOM.
   */
  _render() {
    const now = new Date();
    const hour = now.getHours();
    const minutes = now.getMinutes();

    // HH:MM, zero-padded, 24-hour clock (Requirement 1.1)
    const hh = String(hour).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    document.getElementById('current-time').textContent = `${hh}:${mm}`;

    // Human-readable date, e.g. "Wednesday, 3 December 2026" (Requirement 1.2)
    const dateStr = now.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    document.getElementById('current-date').textContent = dateStr;

    // Contextual greeting (Requirements 1.3–1.6)
    document.getElementById('greeting-text').textContent = this._getGreeting(hour);
  },

  /**
   * Renders immediately and schedules a refresh every 60 seconds (Requirement 1.7).
   */
  init() {
    this._render();
    setInterval(() => this._render(), 60_000);
  },
};

// =============================================================================
// TimerWidget — 25-minute focus (Pomodoro) countdown timer
// Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9
// =============================================================================
let remaining = 1500;   // seconds (25 minutes)
let intervalId = null;

const TimerWidget = {
  /**
   * Zero-pads seconds into a MM:SS string.
   * @param {number} seconds
   * @returns {string}  e.g. 65 → "01:05"
   */
  _format(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  },

  /**
   * Writes the current remaining time to the timer display element.
   */
  _render() {
    document.getElementById('timer-display').textContent = this._format(remaining);
  },

  /**
   * Called every second by the interval: decrements remaining, re-renders,
   * and stops the timer when it reaches zero.
   */
  _tick() {
    remaining -= 1;
    TimerWidget._render();
    if (remaining <= 0) {
      TimerWidget._stop();
    }
  },

  /**
   * Starts the countdown. Guards against double-starts.
   */
  _start() {
    if (intervalId !== null) return;
    intervalId = setInterval(TimerWidget._tick, 1000);
    document.getElementById('btn-start').disabled = true;
    document.getElementById('btn-stop').disabled = false;
  },

  /**
   * Stops the countdown and re-enables the Start button.
   */
  _stop() {
    clearInterval(intervalId);
    intervalId = null;
    document.getElementById('btn-start').disabled = false;
    document.getElementById('btn-stop').disabled = true;
  },

  /**
   * Stops the timer, resets remaining to 25 minutes, and re-renders.
   */
  _reset() {
    this._stop();
    remaining = 1500;
    this._render();
  },

  /**
   * Binds button click handlers and renders the initial display.
   * Sets initial button states: Stop is disabled (timer not running), Start is enabled.
   */
  init() {
    document.getElementById('btn-start').addEventListener('click', () => TimerWidget._start());
    document.getElementById('btn-stop').addEventListener('click', () => TimerWidget._stop());
    document.getElementById('btn-reset').addEventListener('click', () => TimerWidget._reset());
    // Requirement 2.9: Stop button disabled when timer is stopped/reset
    document.getElementById('btn-stop').disabled = true;
    document.getElementById('btn-start').disabled = false;
    this._render();
  },
};

// =============================================================================
// TodoWidget — persistent to-do list (CRUD)
// Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10
// =============================================================================
let tasks = [];

const TodoWidget = {
  /**
   * Persists the current tasks array to localStorage.
   */
  _persist() {
    StorageManager.set(StorageManager.KEYS.TASKS, tasks);
  },

  /**
   * Adds a new task. Silently rejects empty or whitespace-only text.
   * @param {string} text
   */
  _addTask(text) {
    const trimmed = text.trim();
    if (trimmed === '') return;
    tasks.push({
      id: (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : (Date.now().toString() + Math.random()),
      text: trimmed,
      completed: false,
    });
    this._persist();
    this._render();
  },

  /**
   * Removes the task with the given id.
   * @param {string} id
   */
  _deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    this._persist();
    this._render();
  },

  /**
   * Flips the completed state of the task with the given id.
   * @param {string} id
   */
  _toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) task.completed = !task.completed;
    this._persist();
    this._render();
  },

  /**
   * Replaces a task's read-only view with an inline edit input + Confirm button.
   * @param {string} id
   */
  _startEdit(id) {
    const li = document.querySelector(`#todo-list [data-id="${id}"]`);
    if (!li) return;
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Replace the li's contents with an edit input and confirm button
    li.innerHTML = '';
    const input = document.createElement('input');
    input.type = 'text';
    input.value = task.text;
    input.className = 'edit-input';

    const confirmBtn = document.createElement('button');
    confirmBtn.textContent = 'Confirm';
    confirmBtn.className = 'btn-confirm-edit';
    confirmBtn.addEventListener('click', () => this._confirmEdit(id, input.value));

    // Also allow pressing Enter in the edit input to confirm
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this._confirmEdit(id, input.value);
      }
    });

    li.appendChild(input);
    li.appendChild(confirmBtn);
    input.focus();
  },

  /**
   * Saves an in-progress edit. Rejects empty/whitespace-only newText by restoring
   * the original view without mutating the task.
   * @param {string} id
   * @param {string} newText
   */
  _confirmEdit(id, newText) {
    const trimmed = newText.trim();
    if (trimmed === '') {
      // Reject — restore original view without mutation
      this._render();
      return;
    }
    const task = tasks.find(t => t.id === id);
    if (task) task.text = trimmed;
    this._persist();
    this._render();
  },

  /**
   * Creates and returns an <li> element representing a single task.
   * @param {{ id: string, text: string, completed: boolean }} task
   * @returns {HTMLLIElement}
   */
  _renderTask(task) {
    const li = document.createElement('li');
    li.dataset.id = task.id;
    if (task.completed) li.classList.add('completed');

    // Toggle checkbox
    const toggleBtn = document.createElement('input');
    toggleBtn.type = 'checkbox';
    toggleBtn.checked = task.completed;
    toggleBtn.className = 'task-toggle';
    toggleBtn.setAttribute('aria-label', 'Toggle completion');
    toggleBtn.addEventListener('change', () => this._toggleTask(task.id));

    // Task text
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;

    // Edit button
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.className = 'btn-edit-task';
    editBtn.addEventListener('click', () => this._startEdit(task.id));

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.className = 'btn-delete-task';
    deleteBtn.addEventListener('click', () => this._deleteTask(task.id));

    li.appendChild(toggleBtn);
    li.appendChild(span);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);

    return li;
  },

  /**
   * Clears and re-renders the entire task list from the in-memory tasks array.
   */
  _render() {
    const ul = document.getElementById('todo-list');
    ul.innerHTML = '';
    tasks.forEach(t => ul.appendChild(this._renderTask(t)));
  },

  /**
   * Loads persisted tasks, renders them, and binds the add-task form handler.
   */
  init() {
    const stored = StorageManager.get(StorageManager.KEYS.TASKS);
    tasks = Array.isArray(stored) ? stored : [];
    this._render();

    const form = document.getElementById('todo-form');
    const input = document.getElementById('todo-input');

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = input.value;
      if (value.trim() === '') {
        input.focus();
        return;
      }
      this._addTask(value);
      input.value = '';
      input.focus();
    });
  },
};

// =============================================================================
// QuickLinksWidget — persistent quick-link launcher
// Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7
// =============================================================================
let links = [];

const QuickLinksWidget = {
  /**
   * Persists the current links array to localStorage.
   */
  _persist() {
    StorageManager.set(StorageManager.KEYS.LINKS, links);
  },

  /**
   * Adds a new link. Silently rejects if either label or url is empty/whitespace.
   * @param {string} label
   * @param {string} url
   */
  _addLink(label, url) {
    const trimmedLabel = label.trim();
    const trimmedUrl = url.trim();
    if (trimmedLabel === '' || trimmedUrl === '') return;
    links.push({
      id: (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : (Date.now().toString() + Math.random()),
      label: trimmedLabel,
      url: trimmedUrl,
    });
    this._persist();
    this._render();
  },

  /**
   * Removes the link with the given id.
   * @param {string} id
   */
  _deleteLink(id) {
    links = links.filter(l => l.id !== id);
    this._persist();
    this._render();
  },

  /**
   * Creates and returns a container <div> element representing a single link.
   * @param {{ id: string, label: string, url: string }} link
   * @returns {HTMLDivElement}
   */
  _renderLink(link) {
    const div = document.createElement('div');
    div.className = 'link-item';
    div.dataset.id = link.id;

    const a = document.createElement('a');
    a.href = link.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = link.label;
    a.className = 'link-anchor';

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Delete';
    deleteBtn.className = 'btn-delete-link';
    deleteBtn.addEventListener('click', () => this._deleteLink(link.id));

    div.appendChild(a);
    div.appendChild(deleteBtn);

    return div;
  },

  /**
   * Clears and re-renders the entire links container from the in-memory links array.
   */
  _render() {
    const container = document.getElementById('links-container');
    container.innerHTML = '';
    links.forEach(l => container.appendChild(this._renderLink(l)));
  },

  /**
   * Loads persisted links, renders them, and binds the add-link button handler.
   */
  init() {
    const stored = StorageManager.get(StorageManager.KEYS.LINKS);
    links = Array.isArray(stored) ? stored : [];
    this._render();

    const btn = document.getElementById('btn-add-link');
    const labelInput = document.getElementById('link-label');
    const urlInput = document.getElementById('link-url');

    btn.addEventListener('click', (event) => {
      event.preventDefault();
      const label = labelInput.value;
      const url = urlInput.value;
      const prevLength = links.length;
      this._addLink(label, url);
      // Clear inputs only if the link was actually added
      if (links.length > prevLength) {
        labelInput.value = '';
        urlInput.value = '';
        labelInput.focus();
      }
    });
  },
};

// =============================================================================
// Bootstrap — initialise all widgets on DOMContentLoaded
// =============================================================================
document.addEventListener('DOMContentLoaded', () => {
  GreetingWidget.init();
  TimerWidget.init();
  TodoWidget.init();
  QuickLinksWidget.init();
});
