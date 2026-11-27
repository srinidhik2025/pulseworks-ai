import { initialTasks } from '../data/tasks.js';

const storageKey = 'pulseworks.tasks';

function saveTasks(tasks) {
  window.localStorage.setItem(storageKey, JSON.stringify(tasks));
}

function readTasks() {
  const storedTasks = window.localStorage.getItem(storageKey);
  if (storedTasks === null) {
    const tasks = initialTasks.map(task => ({ ...task }));
    saveTasks(tasks);
    return tasks;
  }

  const tasks = JSON.parse(storedTasks);
  if (!Array.isArray(tasks)) {
    throw new Error('Saved tasks must be a list.');
  }
  return tasks;
}

export async function getTasks() {
  return readTasks();
}

export async function createTask(task) {
  const tasks = readTasks();
  const created = { ...task, id: crypto.randomUUID() };
  tasks.unshift(created);
  saveTasks(tasks);
  return created;
}

export async function updateTask(id, task) {
  const tasks = readTasks();
  const index = tasks.findIndex(item => String(item.id) === String(id));
  if (index < 0) throw new Error('Task not found.');

  const updated = { ...task, id: tasks[index].id };
  tasks[index] = updated;
  saveTasks(tasks);
  return updated;
}

export async function deleteTask(id) {
  const tasks = readTasks();
  const index = tasks.findIndex(item => String(item.id) === String(id));
  if (index < 0) throw new Error('Task not found.');

  const [deleted] = tasks.splice(index, 1);
  saveTasks(tasks);
  return deleted;
}
