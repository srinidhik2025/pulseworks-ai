import { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Clock3, ListTodo, Plus, SlidersHorizontal, Sparkles } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import SystemBanner from './components/SystemBanner.jsx';
import TaskCard from './components/TaskCard.jsx';
import TaskForm from './components/TaskForm.jsx';
import { initialTasks } from './data/tasks.js';

const filters = ['All tasks', 'In progress', 'To do', 'Review', 'Done'];
export default function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState('All tasks');
  const [showForm, setShowForm] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const filtered = useMemo(() => filter === 'All tasks' ? tasks : tasks.filter(task => task.status === filter), [tasks, filter]);
  const completed = tasks.filter(task => task.status === 'Done').length;
  return (
    <div className="app-shell">
      <SystemBanner />
      <Navbar onMenuClick={() => setSidebarOpen(true)} />
      <div className="workspace-layout"><Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="main-content">
          <div className="welcome-row"><div><div className="breadcrumb">Workspace <span>/</span> Overview</div><h1>Good morning, Srinidhi <span className="wave">✦</span></h1><p>Here’s what’s happening across your workspace today.</p></div><button className="button-primary create-top" onClick={() => setShowForm(true)}><Plus size={17} /> New task</button></div>
          <div className="insight-banner"><div className="insight-icon"><Sparkles size={19} /></div><div><strong>Your workspace at a glance</strong><p>You have {tasks.length - completed} active tasks. Keep the momentum going — small steps make big progress.</p></div><button aria-label="View insights"><ArrowUpRight size={19} /></button></div>
          <section className="stats-grid">
            <div className="stat-card"><div className="stat-icon purple"><ListTodo size={18} /></div><span>Total tasks</span><strong>{tasks.length}</strong><small>Across this workspace</small></div>
            <div className="stat-card"><div className="stat-icon blue"><Clock3 size={18} /></div><span>In progress</span><strong>{tasks.filter(t => t.status === 'In progress').length}</strong><small>Currently being worked on</small></div>
            <div className="stat-card"><div className="stat-icon green"><CheckCircle2 size={18} /></div><span>Completed</span><strong>{completed}</strong><small>Successfully wrapped up</small></div>
          </section>
          <section className="tasks-section"><div className="section-heading"><div><span className="eyebrow">YOUR WORKLOAD</span><h2>Tasks <span className="task-count">{tasks.length}</span></h2></div><button className="filter-button"><SlidersHorizontal size={16} /> Filter</button></div>
            <div className="task-toolbar"><div className="filter-tabs">{filters.map(item => <button key={item} onClick={() => setFilter(item)} className={filter === item ? 'selected' : ''}>{item}</button>)}</div><span className="showing-count">Showing {filtered.length} tasks</span></div>
            <div className="task-grid">{filtered.map(task => <TaskCard key={task.id} task={task} />)}{filtered.length === 0 && <div className="empty-state">No tasks in this view. Create a task to get started.</div>}</div>
          </section>
          <footer className="page-footer"><span>© 2026 PulseWorks AI</span><span><i className="footer-dot" /> All systems operational</span></footer>
        </main>
      </div>
      {showForm && <TaskForm onClose={() => setShowForm(false)} onCreate={task => setTasks(current => [task, ...current])} />}
    </div>
  );
}
