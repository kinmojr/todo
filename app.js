'use strict';

// ── State ──────────────────────────────────────────────────────────────
const STORAGE_KEY = 'todos-v1';

/** @type {{ id: string, text: string, completed: boolean }[]} */
let todos = [];
let currentFilter = 'all';

// ── Persistence ────────────────────────────────────────────────────────
function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    todos = raw ? JSON.parse(raw) : [];
  } catch {
    todos = [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// ── CRUD ───────────────────────────────────────────────────────────────
function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  todos.unshift({ id: crypto.randomUUID(), text: trimmed, completed: false });
  saveTodos();
  render();
  return true;
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveTodos();
    render();
  }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  render();
}

function editTodo(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) {
    deleteTodo(id);
    return;
  }
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.text = trimmed;
    saveTodos();
    render();
  }
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed);
  saveTodos();
  render();
}

// ── Filter ─────────────────────────────────────────────────────────────
function getFilteredTodos() {
  switch (currentFilter) {
    case 'active':    return todos.filter(t => !t.completed);
    case 'completed': return todos.filter(t =>  t.completed);
    default:          return todos;
  }
}

// ── Render ─────────────────────────────────────────────────────────────
function render() {
  renderList();
  renderFooter();
}

function renderList() {
  const list = document.getElementById('todo-list');
  const filtered = getFilteredTodos();

  if (filtered.length === 0) {
    const messages = {
      all:       { emoji: '✨', text: 'タスクがありません。追加してみましょう！' },
      active:    { emoji: '🎉', text: 'すべてのタスクが完了しています！' },
      completed: { emoji: '📝', text: '完了したタスクはありません。' },
    };
    const { emoji, text } = messages[currentFilter];
    list.innerHTML = `
      <li class="empty-state">
        <span class="emoji">${emoji}</span>
        ${text}
      </li>`;
    return;
  }

  list.innerHTML = '';
  for (const todo of filtered) {
    list.appendChild(createItem(todo));
  }
}

function createItem(todo) {
  const li = document.createElement('li');
  li.className = `todo-item${todo.completed ? ' completed' : ''}`;
  li.dataset.id = todo.id;

  // Checkbox
  const label = document.createElement('label');
  label.className = 'checkbox-wrap';
  label.setAttribute('aria-label', todo.completed ? '未完了にする' : '完了にする');

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = todo.completed;
  checkbox.addEventListener('change', () => toggleTodo(todo.id));

  const checkmark = document.createElement('span');
  checkmark.className = 'checkmark';

  label.append(checkbox, checkmark);

  // Text
  const span = document.createElement('span');
  span.className = 'todo-text';
  span.textContent = todo.text;
  span.setAttribute('title', 'ダブルクリックで編集');
  span.addEventListener('dblclick', () => startEdit(li, todo));

  // Delete button
  const btn = document.createElement('button');
  btn.className = 'delete-btn';
  btn.innerHTML = '&#x2715;';
  btn.setAttribute('aria-label', '削除');
  btn.addEventListener('click', () => deleteTodo(todo.id));

  li.append(label, span, btn);
  return li;
}

// ── Inline Editing ─────────────────────────────────────────────────────
function startEdit(li, todo) {
  const span = li.querySelector('.todo-text');
  if (!span) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'edit-input';
  input.value = todo.text;

  let committed = false;

  function commit() {
    if (committed) return;
    committed = true;
    editTodo(todo.id, input.value);
  }

  function cancel() {
    if (committed) return;
    committed = true;
    render();
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
  });
  input.addEventListener('blur', commit);

  span.replaceWith(input);
  input.focus();
  input.select();
}

// ── Footer ─────────────────────────────────────────────────────────────
function renderFooter() {
  const footer = document.getElementById('footer');
  if (todos.length === 0) {
    footer.classList.add('hidden');
    return;
  }
  footer.classList.remove('hidden');

  const activeCount = todos.filter(t => !t.completed).length;
  const countEl = document.getElementById('count');
  countEl.textContent = `${activeCount} item${activeCount !== 1 ? 's' : ''} left`;

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === currentFilter);
  });

  // Clear button visibility
  const clearBtn = document.getElementById('clear-btn');
  const hasCompleted = todos.some(t => t.completed);
  clearBtn.style.visibility = hasCompleted ? 'visible' : 'hidden';
}

// ── Event Listeners ────────────────────────────────────────────────────
function init() {
  loadTodos();

  const input  = document.getElementById('todo-input');
  const addBtn = document.getElementById('add-btn');

  function handleAdd() {
    if (addTodo(input.value)) {
      input.value = '';
    }
  }

  addBtn.addEventListener('click', handleAdd);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleAdd();
  });

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  document.getElementById('clear-btn').addEventListener('click', clearCompleted);

  render();
}

document.addEventListener('DOMContentLoaded', init);
