
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ListTodo,
  Plus,
  SlidersHorizontal,
  Sparkles,
  LogOut
} from 'lucide-react';

import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import SystemBanner from './components/SystemBanner.jsx';
import TaskCard from './components/TaskCard.jsx';
import TaskForm from './components/TaskForm.jsx';
import AuthPage from './components/AuthPage.jsx';
import AnalyticsPage from './components/AnalyticsPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import ActivityFeed from './components/ActivityFeed.jsx';

import {
  createTask,
  deleteTask,
  getTasks,
  updateTask,
  uploadTaskAttachment
} from './lib/taskStorage.js';

import {
  defaultWorkspaceSettings,
  loadWorkspaceSettings,
  saveWorkspaceSettings
} from './lib/workspaceSettings.js';

import {
  connectSocket,
  disconnectSocket
} from './lib/socket.js';

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const AUTH_URL = `${API_URL}/auth`;

const filters = ['All tasks', 'In progress', 'To do', 'Review', 'Done'];
const routes = ['/', '/tasks', '/analytics', '/settings'];

function currentPath() {
  return routes.includes(window.location.pathname)
    ? window.location.pathname
    : '/';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('All tasks');
  const [priorityFilter, setPriorityFilter] = useState('All priorities');
  const [search, setSearch] = useState('');
  const [path, setPath] = useState(currentPath);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [actionError, setActionError] = useState('');
  const [authError, setAuthError] = useState('');
  const [settings, setSettings] = useState(defaultWorkspaceSettings);
  const [settingsError, setSettingsError] = useState('');

  // Check login session
  async function checkSession() {
    const response = await fetch(`${AUTH_URL}/me`, {
      credentials: 'include'
    });

    const result = await response.json();

    if (!response.ok) {
      setUser(null);
      const message = result.message || 'Could not verify your login.';
      setAuthError(message);
      throw new Error(message);
    }

    setUser(result.data);
    setAuthError('');
  }

  // Initialize authentication
  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      try {
        const response = await fetch(`${AUTH_URL}/me`, {
          credentials: 'include'
        });

        const result = await response.json();

        if (!active) return;

        if (response.ok) {
          setUser(result.data);
        } else {
          setUser(null);

          if (response.status !== 401) {
            setAuthError(
              result.message || 'Could not verify your login.'
            );
          }
        }
      } catch {
        if (active) {
          setUser(null);
          setAuthError(
            'Cannot connect to the authentication server.'
          );
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    initializeAuth();

    return () => {
      active = false;
    };
  }, []);

  // Connect Socket.IO after authentication
  useEffect(() => {
    if (!user) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket();

    const handleConnect = () => {
      console.log('PulseWorks live connection established');
    };

    const handleConnectError = error => {
      console.error('Socket connection error:', error.message);
    };

    socket.on('connect', handleConnect);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('connect_error', handleConnectError);
      disconnectSocket();
    };
  }, [user]);

  // Load tasks
  useEffect(() => {
    if (!user) {
      setTasks([]);
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);
    setStorageError('');

    getTasks()
      .then(result => {
        if (active) {
          setTasks(result);
          setStorageError('');
        }
      })
      .catch(error => {
        if (active) {
          setStorageError(error.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  // Navigation
  useEffect(() => {
    function syncPath() {
      setPath(currentPath());
      setSidebarOpen(false);
    }

    window.addEventListener('popstate', syncPath);

    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  // Load workspace settings
  useEffect(() => {
    try {
      setSettings(loadWorkspaceSettings());
    } catch (error) {
      setSettingsError(error.message);
    }
  }, []);

  async function handleLogin() {
    await checkSession();
  }

  // Logout
  async function handleLogout() {
    try {
      const response = await fetch(`${AUTH_URL}/logout`, {
        method: 'POST',
        credentials: 'include'
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Logout failed');
      }

      setUser(null);
      setTasks([]);
      setShowForm(false);
      setEditingTask(null);
      setActionError('');
      setStorageError('');
      setAuthError('');
    } catch (error) {
      setActionError(error.message);
    }
  }

  function navigate(destination) {
    if (destination !== window.location.pathname) {
      window.history.pushState({}, '', destination);
    }

    setPath(destination);
    setSidebarOpen(false);
    setActionError('');
  }

  // Filter tasks
  const filtered = useMemo(() => tasks.filter(task => {
    const matchesStatus =
      filter === 'All tasks' || task.status === filter;

    const matchesPriority =
      priorityFilter === 'All priorities' ||
      task.priority === priorityFilter;

    const query = search.trim().toLowerCase();

    const matchesSearch =
      !query ||
      [task.title, task.description, task.tag, task.assignee]
        .some(value => value?.toLowerCase().includes(query));

    return matchesStatus && matchesPriority && matchesSearch;
  }), [tasks, filter, priorityFilter, search]);

  const completed = tasks.filter(
    task => task.status === 'Done'
  ).length;

  const inProgress = tasks.filter(
    task => task.status === 'In progress'
  ).length;

  // Save settings
  function saveSettings(values) {
    try {
      const saved = saveWorkspaceSettings(values);
      setSettings(saved);
      setSettingsError('');
      return true;
    } catch (error) {
      setSettingsError(error.message);
      return false;
    }
  }

  // Create or update task
  async function saveTask(values, file) {
    let saved;

    if (editingTask) {
      saved = await updateTask(editingTask.id, values);
    } else {
      saved = await createTask(values);
    }

    setTasks(current => {
      const exists = current.some(
        task => String(task.id) === String(saved.id)
      );

      return exists
        ? current.map(task =>
            String(task.id) === String(saved.id) ? saved : task
          )
        : [saved, ...current];
    });

    // Upload optional attachment
    if (file) {
      try {
        const attachment = await uploadTaskAttachment(
          saved.id,
          file
        );

        saved = {
          ...saved,
          attachments: [
            ...(saved.attachments || []),
            attachment
          ]
        };

        setTasks(current =>
          current.map(task =>
            String(task.id) === String(saved.id) ? saved : task
          )
        );
      } catch (error) {
        setActionError(
          `Task was saved, but attachment upload failed: ${error.message}. Edit the task to retry the attachment upload.`
        );

        throw error;
      }
    }

    setActionError('');
    setShowForm(false);
    setEditingTask(null);
  }

  // Delete task - Admin only
  async function removeTask(task) {
    if (user?.role !== 'admin') {
      setActionError('Only Admin users can delete tasks.');
      return;
    }

    if (!window.confirm(
      `Delete "${task.title}"? This cannot be undone.`
    )) {
      return;
    }

    try {
      await deleteTask(task.id);

      setTasks(current =>
        current.filter(item => item.id !== task.id)
      );

      setActionError('');
    } catch (error) {
      setActionError(error.message);
    }
  }

  // Authentication loading
  if (authLoading) {
    return (
      <div style={screenStyles}>
        Checking your PulseWorks session...
      </div>
    );
  }

  // Login and registration
  if (!user) {
    return (
      <>
        {authError && (
          <p style={{ textAlign: 'center', color: '#c62828' }}>
            {authError}
          </p>
        )}

        <AuthPage onLogin={handleLogin} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <SystemBanner />

      <Navbar
        onMenuClick={() => setSidebarOpen(true)}
        onSearchChange={setSearch}
        memberName={user.name || settings.memberName}
      />

      <div style={accountBarStyles}>
        <span>
          Signed in as <strong>{user.name}</strong>
          {' · '}
          <strong style={{ textTransform: 'capitalize' }}>
            {user.role}
          </strong>
        </span>

        <button
          type="button"
          onClick={handleLogout}
          style={logoutButtonStyles}
        >
          <LogOut size={15} />
          Logout
        </button>
      </div>

      <div className="workspace-layout">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          path={path}
          taskCount={tasks.length}
          workspaceName={settings.workspaceName}
          onNavigate={navigate}
        />

        <main className="main-content">
          {storageError && (
            <div className="api-error" role="alert">
              <strong>Couldn’t load workspace tasks.</strong>
              <span>{storageError}</span>

              <button
                className="button-secondary"
                onClick={() => window.location.reload()}
              >
                Retry
              </button>
            </div>
          )}

          {path === '/analytics' ? (
            <AnalyticsPage tasks={tasks} />
          ) : path === '/settings' ? (
            <SettingsPage
              settings={settings}
              error={settingsError}
              onSave={saveSettings}
            />
          ) : (
            <>
              <div className="welcome-row">
                <div>
                  <div className="breadcrumb">
                    Workspace <span>/</span>{' '}
                    {path === '/tasks' ? 'Tasks' : 'Overview'}
                  </div>

                  <h1>
                    {path === '/tasks'
                      ? 'Tasks'
                      : `Good morning, ${(user.name || settings.memberName).split(' ')[0]}`}
                    {' '}
                    <span className="wave">✦</span>
                  </h1>

                  <p>
                    {path === '/tasks'
                      ? 'Create, organize, and update your workspace tasks.'
                      : 'Here’s what’s happening across your workspace today.'}
                  </p>
                </div>

                <button
                  className="button-primary create-top"
                  onClick={() => {
                    setEditingTask(null);
                    setShowForm(true);
                  }}
                >
                  <Plus size={17} /> New task
                </button>
              </div>

              {path === '/' && (
                <div className="insight-banner">
                  <div className="insight-icon">
                    <Sparkles size={19} />
                  </div>

                  <div>
                    <strong>Your workspace at a glance</strong>

                    <p>
                      You have {tasks.length - completed} active tasks.
                      Keep the momentum going — small steps make big progress.
                    </p>
                  </div>

                  <button
                    aria-label="View tasks"
                    onClick={() => navigate('/tasks')}
                  >
                    <ArrowUpRight size={19} />
                  </button>
                </div>
              )}

              {path === '/' && (
                <section className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon purple">
                      <ListTodo size={18} />
                    </div>

                    <span>Total tasks</span>
                    <strong>{tasks.length}</strong>
                    <small>Across this workspace</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon blue">
                      <Clock3 size={18} />
                    </div>

                    <span>In progress</span>
                    <strong>{inProgress}</strong>
                    <small>Currently being worked on</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon green">
                      <CheckCircle2 size={18} />
                    </div>

                    <span>Completed</span>
                    <strong>{completed}</strong>
                    <small>Successfully wrapped up</small>
                  </div>
                </section>
              )}

              <section className="tasks-section" id="tasks">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">
                      {path === '/tasks'
                        ? 'TASK MANAGEMENT'
                        : 'YOUR WORKLOAD'}
                    </span>

                    <h2>
                      Tasks <span className="task-count">{tasks.length}</span>
                    </h2>
                  </div>

                  <label className="filter-button">
                    <SlidersHorizontal size={16} />

                    <select
                      aria-label="Filter by priority"
                      value={priorityFilter}
                      onChange={event =>
                        setPriorityFilter(event.target.value)
                      }
                    >
                      <option>All priorities</option>
                      <option>High</option>
                      <option>Medium</option>
                      <option>Low</option>
                    </select>
                  </label>
                </div>

                <div className="task-toolbar">
                  <div className="filter-tabs">
                    {filters.map(item => (
                      <button
                        key={item}
                        onClick={() => setFilter(item)}
                        className={filter === item ? 'selected' : ''}
                        aria-pressed={filter === item}
                      >
                        {item}
                      </button>
                    ))}
                  </div>

                  <span className="showing-count">
                    Showing {filtered.length} tasks
                  </span>
                </div>

                {actionError && (
                  <p className="action-error" role="alert">
                    {actionError}
                  </p>
                )}

                {loading ? (
                  <div className="empty-state">
                    Loading workspace tasks…
                  </div>
                ) : !storageError ? (
                  <div className="task-grid">
                    {filtered.map(task => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        userRole={user.role}
                        onEdit={() => {
                          setEditingTask(task);
                          setShowForm(true);
                        }}
                        onDelete={() => removeTask(task)}
                      />
                    ))}

                    {filtered.length === 0 && (
                      <div className="empty-state">
                        {search ||
                        filter !== 'All tasks' ||
                        priorityFilter !== 'All priorities'
                          ? 'No tasks match these filters.'
                          : 'No tasks yet. Create one to get started.'}
                      </div>
                    )}
                  </div>
                ) : null}
              </section>

              {/* Live Workspace Chat - Overview only */}
              {path === '/' && (
                <ChatPanel currentUser={user} />
              )}

              {/* Live Workspace Activity Feed - Overview only */}
              {path === '/' && (
                <ActivityFeed />
              )}

              <footer className="page-footer">
                <span>© 2026 PulseWorks AI</span>

                <span>
                  <i className={`footer-dot ${storageError ? 'offline' : ''}`} />

                  {storageError
                    ? 'API unavailable'
                    : loading
                      ? 'Loading…'
                      : 'MongoDB connected'}
                </span>
              </footer>
            </>
          )}
        </main>
      </div>

      {showForm && (
        <TaskForm
          initialTask={editingTask}
          onClose={() => {
            setShowForm(false);
            setEditingTask(null);
          }}
          onSubmit={saveTask}
        />
      )}
    </div>
  );
}

const screenStyles = {
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  fontFamily: 'Arial, sans-serif',
  color: '#444'
};

const accountBarStyles = {
  display: 'flex',
  justifyContent: 'flex-end',
  alignItems: 'center',
  gap: '16px',
  padding: '10px 28px',
  background: '#ffffff',
  borderBottom: '1px solid #eeeeF3',
  fontSize: '13px',
  color: '#555'
};

const logoutButtonStyles = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '8px 12px',
  border: '1px solid #e2e2ea',
  borderRadius: '8px',
  background: '#ffffff',
  cursor: 'pointer',
  color: '#444'
};
