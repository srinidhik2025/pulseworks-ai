import { LayoutDashboard, CheckSquare, ChartNoAxesCombined, Settings, HelpCircle, ChevronDown, X } from 'lucide-react';

const links = [
  { label: 'Overview', icon: LayoutDashboard, path: '/' },
  { label: 'Tasks', icon: CheckSquare, path: '/tasks' },
  { label: 'Analytics', icon: ChartNoAxesCombined, path: '/analytics' },
];

export default function Sidebar({ open, onClose, path, taskCount, workspaceName, onNavigate }) {
  function navigate(event, destination) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(destination);
  }

  return (
    <>
      {open && <button className="sidebar-scrim" onClick={onClose} aria-label="Close navigation" />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="workspace-switch"><div className="workspace-icon">{workspaceName.charAt(0).toUpperCase()}</div><div><strong>{workspaceName}</strong><span>Workspace</span></div><ChevronDown size={16} /></div>
        <div className="side-label">WORKSPACE</div>
        <nav>{links.map(({ label, icon: Icon, path: destination }) => <a href={destination} key={label} className={`side-link ${path === destination ? 'active' : ''}`} aria-current={path === destination ? 'page' : undefined} onClick={event => navigate(event, destination)}><Icon size={18} /><span>{label}</span>{destination === '/tasks' && <small>{taskCount}</small>}</a>)}</nav>
        <div className="side-label tools-label">PREFERENCES</div>
        <a href="/settings" className={`side-link ${path === '/settings' ? 'active' : ''}`} aria-current={path === '/settings' ? 'page' : undefined} onClick={event => navigate(event, '/settings')}><Settings size={18} /><span>Settings</span></a>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><HelpCircle size={17} /></div><strong>Need a hand?</strong><p>Explore the help center or contact our team.</p><a href="mailto:support@pulseworks.ai">Contact support ↗</a></div><div className="side-footer"><span>PulseWorks AI</span><span>v1.0.0</span></div></div>
        <button className="sidebar-close" onClick={onClose} aria-label="Close sidebar"><X size={18} /></button>
      </aside>
    </>
  );
}
