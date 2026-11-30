import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initialTasks } from '../src/data/tasks.js';
import { taskSchema } from '../src/lib/taskSchema.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.resolve(process.env.TASKS_DATA_DIR || path.join(projectRoot, 'server', '.data'));
const dataFile = path.join(dataDirectory, 'tasks.json');
const distDirectory = path.join(projectRoot, 'dist');
const port = Number(process.env.PORT || 8000);
const maxBodySize = 1024 * 1024;
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

let tasks;
let writes = Promise.resolve();

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

async function readBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > maxBodySize) {
      const error = new Error('Request body is too large.');
      error.status = 413;
      throw error;
    }
  }
  try {
    return JSON.parse(body);
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.status = 400;
    throw error;
  }
}

function validateTask(value, { allowPastDueDate = false } = {}) {
  let result = taskSchema.safeParse(value);
  if (!result.success && allowPastDueDate && value.dueDate < new Date().toISOString().slice(0, 10)) {
    result = taskSchema.safeParse({ ...value, dueDate: new Date().toISOString().slice(0, 10) });
    if (result.success) result.data.dueDate = value.dueDate;
  }
  if (!result.success) {
    const error = new Error(result.error.issues[0]?.message || 'Task details are invalid.');
    error.status = 400;
    throw error;
  }
  return result.data;
}

function persistTasks() {
  const snapshot = JSON.stringify(tasks, null, 2);
  const pendingWrite = writes.then(async () => {
    const temporaryFile = `${dataFile}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(temporaryFile, snapshot, 'utf8');
    await rename(temporaryFile, dataFile);
  });
  writes = pendingWrite.catch(() => {});
  return pendingWrite;
}

async function serveStatic(request, response, pathname) {
  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.resolve(distDirectory, `.${requestedPath}`);
  if (filePath !== distDirectory && !filePath.startsWith(`${distDirectory}${path.sep}`)) {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }

  let resolvedPath = filePath;
  try {
    const fileStat = await stat(resolvedPath);
    if (fileStat.isDirectory()) resolvedPath = path.join(resolvedPath, 'index.html');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    resolvedPath = path.join(distDirectory, 'index.html');
  }

  try {
    const fileStat = await stat(resolvedPath);
    if (!fileStat.isFile()) {
      sendJson(response, 404, { error: 'Not found.' });
      return;
    }
    response.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(resolvedPath)] || 'application/octet-stream',
      'Content-Length': fileStat.size,
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(resolvedPath).pipe(response);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    sendJson(response, 404, { error: 'Not found.' });
  }
}

async function handleRequest(request, response) {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/api/health' && request.method === 'GET') {
    sendJson(response, 200, { status: 'ok' });
    return;
  }

  if (url.pathname === '/api/tasks' && request.method === 'GET') {
    const search = url.searchParams.get('q')?.trim().toLowerCase();
    const status = url.searchParams.get('status');
    const priority = url.searchParams.get('priority');
    const result = tasks.filter(task => {
      const matchesSearch = !search || [task.title, task.description, task.tag, task.assignee]
        .some(value => value?.toLowerCase().includes(search));
      return matchesSearch
        && (!status || task.status === status)
        && (!priority || task.priority === priority);
    });
    sendJson(response, 200, result);
    return;
  }

  if (url.pathname === '/api/tasks' && request.method === 'POST') {
    const task = validateTask(await readBody(request));
    const created = { ...task, id: randomUUID() };
    tasks.unshift(created);
    await persistTasks();
    sendJson(response, 201, created);
    return;
  }

  const taskMatch = url.pathname.match(/^\/api\/tasks\/([^/]+)$/);
  if (taskMatch) {
    const id = decodeURIComponent(taskMatch[1]);
    const index = tasks.findIndex(task => String(task.id) === id);
    if (index < 0) {
      sendJson(response, 404, { error: 'Task not found.' });
      return;
    }
    if (request.method === 'GET') {
      sendJson(response, 200, tasks[index]);
      return;
    }
    if (request.method === 'PATCH') {
      const updates = await readBody(request);
      const updated = validateTask({ ...tasks[index], ...updates }, {
        allowPastDueDate: updates.dueDate === tasks[index].dueDate,
      });
      tasks[index] = { ...updated, id: tasks[index].id };
      await persistTasks();
      sendJson(response, 200, tasks[index]);
      return;
    }
    if (request.method === 'DELETE') {
      const [deleted] = tasks.splice(index, 1);
      await persistTasks();
      sendJson(response, 200, deleted);
      return;
    }
  }

  if (url.pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'API endpoint not found.' });
    return;
  }
  if (request.method === 'GET' || request.method === 'HEAD') {
    await serveStatic(request, response, url.pathname);
    return;
  }
  sendJson(response, 405, { error: 'Method not allowed.' });
}

async function start() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    tasks = JSON.parse(await readFile(dataFile, 'utf8'));
    if (!Array.isArray(tasks)) throw new Error('Task data must be an array.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    tasks = initialTasks.map(task => ({ ...task }));
    await persistTasks();
  }

  const server = createServer((request, response) => {
    handleRequest(request, response).catch(error => {
      if (response.headersSent) {
        response.destroy(error);
        return;
      }
      if (error.status) {
        sendJson(response, error.status, { error: error.message });
        return;
      }
      console.error('Request failed:', error);
      sendJson(response, 500, { error: 'The server could not complete the request.' });
    });
  });

  server.listen(port, () => {
    console.log(`PulseWorks API ready at http://localhost:${port}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close(error => {
      if (error) {
        console.error('Unable to close the API server cleanly:', error);
        process.exitCode = 1;
      }
    }));
  }
}

start().catch(error => {
  console.error('Unable to start the API server:', error);
  process.exitCode = 1;
});
