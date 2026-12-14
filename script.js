const $ = id => document.getElementById(id);
const KEY = 'pinned-todo';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.lists.length) return d;
  } catch (e) {}
  return { current: 'l1', lists: [{ id: 'l1', name: 'My tasks' }], tasks: [] };
}

let state = load(), filter = 'all', editing = null, dragged = null, backup = null, timer;

const list = () => state.lists.find(l => l.id === state.current);
const inList = () => state.tasks.filter(t => t.list === state.current);
const due = t => t.date ? new Date(`${t.date}T${t.time || '23:59'}`) : null;

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  render();
}

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}

function dueLabel(t) {
  const time = t.time ? new Date(`2000-01-01T${t.time}`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  if (!t.date) return time;
  const day = due(t).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return time ? `${day}, ${time}` : day;
}

function render() {
  $('lists').replaceChildren(...state.lists.map(l => {
    const open = state.tasks.filter(t => t.list === l.id && !t.done).length;
    return el('li', {}, el('button', {
      className: l.id === state.current ? 'on' : '',
      onclick: () => { state.current = l.id; save(); }
    }, el('span', { textContent: l.name }), el('span', { textContent: open })));
  }));

  const all = inList(), done = all.filter(t => t.done).length;
  $('title').textContent = list().name;
  $('count').textContent = all.length ? `${done} of ${all.length} completed` : 'No tasks yet';
  $('progress').style.width = all.length ? `${done / all.length * 100}%` : '0';
  $('deleteList').hidden = state.lists.length === 1;
  $('clear').hidden = !done;
  document.querySelectorAll('#filters button').forEach(b => b.classList.toggle('on', b.dataset.f === filter));

  const query = $('search').value.toLowerCase();
  const shown = all.filter(t =>
    (filter === 'all' || t.done === (filter === 'done')) && t.text.toLowerCase().includes(query));
  const manual = $('sort').value === 'manual';
  if (!manual) shown.sort((a, b) => (due(a) ?? Infinity) - (due(b) ?? Infinity) || 0);

  $('tasks').replaceChildren(...shown.map(t => taskItem(t, manual)));
  if (!shown.length) $('tasks').append(el('li', { className: 'empty',
    textContent: all.length ? 'No tasks match this view.' : 'Add your first task above.' }));
}

function taskItem(t, manual) {
  const late = !t.done && t.date && due(t) < new Date();
  const check = el('input', { type: 'checkbox', checked: t.done, ariaLabel: `Complete ${t.text}`,
    onchange: () => { t.done = check.checked; save(); } });
  const li = el('li', { className: `task${t.done ? ' done' : ''}${late ? ' late' : ''}`, draggable: manual },
    check,
    el('div', { className: 'body' },
      el('span', { className: 'name', textContent: t.text }),
      el('small', { textContent: (late ? 'Overdue: ' : '') + dueLabel(t) })),
    el('button', { className: 'ghost', textContent: 'Edit', onclick: () => openEditor(t) }),
    el('button', { className: 'ghost', textContent: 'Delete', onclick: () => remove([t.id], 'Task deleted') }));

  li.ondragstart = e => { dragged = t.id; li.classList.add('drag'); e.dataTransfer.setData('text/plain', t.id); };
  li.ondragend = () => { dragged = null; li.classList.remove('drag'); };
  li.ondragover = e => e.preventDefault();
  li.ondrop = e => {
    e.preventDefault();
    if (!manual || !dragged || dragged === t.id) return;
    const from = state.tasks.findIndex(x => x.id === dragged);
    const to = state.tasks.indexOf(t);
    state.tasks.splice(to, 0, ...state.tasks.splice(from, 1));
    save();
  };
  return li;
}

function remove(ids, message) {
  backup = [...state.tasks];
  const removed = backup.filter(t => ids.includes(t.id));
  state.tasks = state.tasks.filter(t => !ids.includes(t.id));
  save();
  $('toast').querySelector('span').textContent = message;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => $('toast').hidden = true, 5000);
  // Undo restores only what was removed, keeping later changes
  $('undo').onclick = () => {
    removed.forEach(t => state.tasks.splice(Math.min(backup.indexOf(t), state.tasks.length), 0, t));
    $('toast').hidden = true;
    save();
  };
}

function openEditor(t) {
  editing = t;
  $('eText').value = t.text;
  $('eDate').value = t.date;
  $('eTime').value = t.time;
  $('eList').replaceChildren(...state.lists.map(l => new Option(l.name, l.id)));
  $('eList').value = t.list;
  $('editor').returnValue = '';
  $('editor').showModal();
}

$('editor').onclose = () => {
  const text = $('eText').value.trim();
  if ($('editor').returnValue !== 'save' || !text) return;
  Object.assign(editing, { text, date: $('eDate').value, time: $('eTime').value, list: $('eList').value });
  save();
};

$('taskForm').onsubmit = e => {
  e.preventDefault();
  const text = $('text').value.trim();
  if (!text) return;
  state.tasks.unshift({ id: uid(), list: state.current, text, date: $('date').value, time: $('time').value, done: false });
  e.target.reset();
  filter = 'all';
  $('search').value = '';
  save();
};

$('listForm').onsubmit = e => {
  e.preventDefault();
  const name = $('listName').value.trim();
  if (!name) return;
  const id = uid();
  state.lists.push({ id, name });
  state.current = id;
  e.target.reset();
  save();
};

$('renameList').onclick = () => {
  const name = prompt('New name for this list', list().name)?.trim();
  if (name) { list().name = name.slice(0, 30); save(); }
};

$('deleteList').onclick = () => {
  if (!confirm(`Delete "${list().name}" and all its tasks?`)) return;
  state.tasks = state.tasks.filter(t => t.list !== state.current);
  state.lists = state.lists.filter(l => l.id !== state.current);
  state.current = state.lists[0].id;
  $('toast').hidden = true;
  save();
};

$('filters').onclick = e => { if (e.target.dataset.f) { filter = e.target.dataset.f; render(); } };
$('search').oninput = $('sort').onchange = render;
$('clear').onclick = () => remove(inList().filter(t => t.done).map(t => t.id), 'Completed tasks cleared');

setInterval(render, 60000); // refresh overdue labels
render();
