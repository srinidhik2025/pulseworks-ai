import { useEffect, useMemo, useState } from 'react';
import { Activity, CheckCircle2, Clock3, ListTodo, RefreshCw, Users } from 'lucide-react';
import { getSampleUsers } from '../lib/externalApi.js';

export default function AnalyticsPage({ tasks }) {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userError, setUserError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoadingUsers(true);
    setUserError('');

    getSampleUsers(controller.signal)
      .then(result => {
        if (active) setUsers(result);
      })
      .catch(error => {
        if (active && error.name !== 'AbortError') setUserError(error.message);
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const totals = useMemo(() => ({
    total: tasks.length,
    completed: tasks.filter(task => task.status === 'Done').length,
    inProgress: tasks.filter(task => task.status === 'In progress').length,
    open: tasks.filter(task => task.status !== 'Done').length,
  }), [tasks]);
  const completionRate = totals.total ? Math.round((totals.completed / totals.total) * 100) : 0;
  const statusCounts = ['To do', 'In progress', 'Review', 'Done'].map(status => ({
    status,
    count: tasks.filter(task => task.status === status).length,
  }));

  return (
    <section className="workspace-page">
      <div className="page-heading">
        <div>
          <div className="breadcrumb">Workspace <span>/</span> Analytics</div>
          <span className="eyebrow">WORKSPACE INSIGHTS</span>
          <h1>Analytics</h1>
          <p>Track task progress and review sample data from a public API.</p>
        </div>
      </div>

      <div className="analytics-metrics">
        <article className="analytics-metric"><div className="stat-icon purple"><ListTodo size={18} /></div><span>Total tasks</span><strong>{totals.total}</strong><small>Saved in this browser</small></article>
        <article className="analytics-metric"><div className="stat-icon green"><CheckCircle2 size={18} /></div><span>Completed</span><strong>{totals.completed}</strong><small>{completionRate}% completion rate</small></article>
        <article className="analytics-metric"><div className="stat-icon blue"><Clock3 size={18} /></div><span>In progress</span><strong>{totals.inProgress}</strong><small>{totals.open} tasks still open</small></article>
      </div>

      <div className="analytics-columns">
        <section className="content-panel">
          <div className="panel-heading"><div><span className="eyebrow">TASK BREAKDOWN</span><h2>Status overview</h2></div><Activity size={18} /></div>
          <div className="status-breakdown">
            {statusCounts.map(({ status, count }) => {
              const percent = totals.total ? Math.round((count / totals.total) * 100) : 0;
              return (
                <div className="status-row" key={status}>
                  <div className="status-row-label"><span>{status}</span><strong>{count}</strong></div>
                  <div className="progress-track" role="progressbar" aria-label={`${status} tasks`} aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="completion-summary"><span>Overall completion</span><strong>{completionRate}%</strong></div>
        </section>

        <section className="content-panel external-panel">
          <div className="panel-heading"><div><span className="eyebrow">EXTERNAL API · DEMO DATA</span><h2><Users size={18} /> Sample users</h2></div>
            <button className="icon-button refresh-button" onClick={() => setReloadKey(key => key + 1)} aria-label="Refresh sample users" disabled={loadingUsers}><RefreshCw size={16} /></button>
          </div>
          <p className="panel-description">Read-only sample data from JSONPlaceholder. No API key or personal workspace data is sent.</p>
          {loadingUsers ? <div className="api-state" role="status">Loading sample users…</div> : userError ? (
            <div className="api-state api-state-error" role="alert">
              <span>{userError}</span>
              <button className="button-secondary" onClick={() => setReloadKey(key => key + 1)}>Try again</button>
            </div>
          ) : (
            <div className="sample-user-list">
              {users.map(user => <article className="sample-user" key={user.id}>
                <div className="mini-avatar">{user.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase()}</div>
                <div><strong>{user.name}</strong><span>{user.email}</span></div>
              </article>)}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
