import { LayoutDashboard, CheckSquare, FolderOpen, Users, Settings, HelpCircle, ChevronDown, X } from 'lucide-react';

const links = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'My tasks', icon: CheckSquare, count: '8' },
  { label: 'Documents', icon: FolderOpen },
  { label: 'Team workspace', icon: Users }
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <button className="sidebar-scrim" onClick={onClose} aria-label="Close navigation" />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="workspace-switch"><div className="workspace-icon">P</div><div><strong>PulseWorks HQ</strong><span>Enterprise workspace</span></div><ChevronDown size={16} /></div>
        <div className="side-label">WORKSPACE</div>
        <nav>{links.map(({ label, icon: Icon, active, count }) => <a href="#" key={label} className={`side-link ${active ? 'active' : ''}`} onClick={e => e.preventDefault()}><Icon size={18} /><span>{label}</span>{count && <small>{count}</small>}</a>)}</nav>
        <div className="side-label tools-label">PREFERENCES</div>
        <a href="#" className="side-link" onClick={e => e.preventDefault()}><Settings size={18} /><span>Settings</span></a>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><HelpCircle size={17} /></div><strong>Need a hand?</strong><p>Explore the help center or contact our team.</p><a href="#" onClick={e => e.preventDefault()}>Visit help center ↗</a></div><div className="side-footer"><span>PulseWorks AI</span><span>v1.0.0</span></div></div>
        <button className="sidebar-close" onClick={onClose} aria-label="Close sidebar"><X size={18} /></button>
      </aside>
    </>
  );
}
