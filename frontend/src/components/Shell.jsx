import Icon from './Icon'
import { officerNav, adminNav } from '../data/seed'

export default function Shell({ role, page, setPage, onLogout, children, pending, openAssistant, collapsed, onToggle }) {
  const nav = role === 'admin' ? adminNav : officerNav
  const name = role === 'admin' ? 'Admin User' : 'Priya Nair'
  return <div className={`app-shell ${collapsed ? 'collapsed' : ''}`}>
    <aside>
      <button className="sidebar-toggle" onClick={onToggle} title={collapsed ? 'Expand sidebar' : 'Minimize sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}><Icon name={collapsed ? 'panelOpen' : 'panelClose'} size={14}/></button>
      <div className="sidebar-brand"><div className="brand-mark"><Icon name="shield" size={19}/></div><span>Aegis</span></div>
      <div className="workspace-label">{role === 'admin' ? 'ADMINISTRATION' : 'COMPLIANCE WORKSPACE'}</div>
      <nav>{nav.map(([id, icon, label]) => <button key={id} title={label} className={page === id ? 'active' : ''} onClick={() => setPage(id)}><Icon name={icon}/><span>{label}</span>{id === 'review' && pending > 0 && <i>{pending}</i>}</button>)}</nav>
      <div className="sidebar-bottom">
        <button className="help-card" title={role === 'admin' ? 'System health' : 'Aegis AI'} onClick={role === 'admin' ? () => setPage('ingestion') : openAssistant}><span className="icon-box"><Icon name={role === 'admin' ? 'activity' : 'sparkle'}/></span><span><b>{role === 'admin' ? 'System health' : 'Aegis AI'}</b><small>{role === 'admin' ? 'All systems operational' : 'Policy-grounded assistant'}</small></span></button>
        <div className="profile">
          <span className="avatar" title={name}>{role === 'admin' ? 'AD' : 'PN'}</span>
          <span><b>{name}</b><small>{role === 'admin' ? 'System Administrator' : 'Compliance Officer'}</small></span>
          <button onClick={onLogout} title="Sign out"><Icon name="logout" size={17}/></button>
        </div>
      </div>
    </aside>
    <section className="main-area">{children}</section>
  </div>
}
