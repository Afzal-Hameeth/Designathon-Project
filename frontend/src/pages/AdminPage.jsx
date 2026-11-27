import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import Setting from '../components/Setting'
import LoadState from '../components/LoadState'
import { statusTone } from '../api/mappers/circular'
import { useApp } from '../context/AppContext'
import { useCirculars } from '../hooks/useCirculars'
import { useReprocessCircular } from '../hooks/useReprocessCircular'
import { useEscape, initialsOf } from '../utils/hooks'
import { isEmail, nameFromEmail } from '../utils/validation'

const ROLES = ['Compliance Officer', 'Control Owner', 'Auditor', 'Administrator']

function InviteModal({ existing, onClose, onInvite }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Control Owner')
  const [error, setError] = useState('')
  useEscape(onClose)
  const submit = e => {
    e.preventDefault()
    const address = email.trim().toLowerCase()
    if (!isEmail(address)) { setError('Enter a valid work email address.'); return }
    if (existing.includes(address)) { setError('This person already has access.'); return }
    onInvite(address, role)
  }
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><form className="modal" onSubmit={submit} noValidate role="dialog" aria-modal="true" aria-label="Invite user">
    <div className="modal-head"><div><h2>Invite user</h2><p>Assign role-based access to the compliance workspace.</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
    <label htmlFor="invite-email">Work email</label>
    <div className="form-input"><Icon name="mail" size={15}/><input id="invite-email" autoFocus value={email} onChange={e => { setEmail(e.target.value); setError('') }} placeholder="name@company.com"/></div>
    {error && <div className="field-error" role="alert"><Icon name="alert" size={13}/> {error}</div>}
    <label htmlFor="invite-role">Access role</label>
    <select id="invite-role" value={role} onChange={e => setRole(e.target.value)}>{ROLES.map(r => <option key={r}>{r}</option>)}</select>
    <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={!email.trim()}><Icon name="send" size={15}/> Send invite</button></div>
  </form></div>
}

// Which of the three pipeline steps a circular has finished.
const EXTRACTED_STAGES = ['extracted', 'analysing', 'analysed', 'planning', 'planned']
const ANALYSED_STAGES = ['analysed', 'planning', 'planned']

function CircularJob({ circular, onRetry, retrying }) {
  const tone = statusTone(circular)
  return <div className="job-row">
    <span className={`job-icon ${circular.failed ? 'warning' : 'success'}`}><Icon name={circular.failed ? 'alert' : circular.processing ? 'activity' : 'fileCheck'}/></span>
    <div><b title={circular.title}>{circular.title}</b><small>{circular.added} · {circular.obligations} obligations · {circular.gaps} open gaps</small></div>
    <div className="job-steps">
      <span className={EXTRACTED_STAGES.includes(circular.stage) ? 'done' : ''}>Extract</span><i/>
      <span className={ANALYSED_STAGES.includes(circular.stage) ? 'done' : ''}>Analyse</span><i/>
      <span className={circular.stage === 'planned' ? 'done' : ''}>Plan</span>
    </div>
    <Badge tone={tone}>{circular.status}</Badge>
    <button className="icon-button small" onClick={() => onRetry(circular)} disabled={!circular.failed || retrying} title={circular.failed ? 'Process again' : 'Nothing to retry'} aria-label={circular.failed ? `Process ${circular.title} again` : 'Nothing to retry'}><Icon name="rotate"/></button>
  </div>
}

function Ingestion() {
  const { jobs, notify } = useApp()
  const circularsQuery = useCirculars()
  const reprocess = useReprocessCircular()
  const circulars = circularsQuery.data || []
  const done = circulars.filter(c => c.stage === 'planned').length
  const processing = circulars.filter(c => c.processing).length
  const failed = circulars.filter(c => c.failed).length
  const obligations = circulars.reduce((sum, c) => sum + c.obligations, 0)
  const retry = circular => reprocess.mutate(circular.id, {
    onSuccess: () => notify(`${circular.title} is being processed again.`, 'info'),
    onError: error => notify(error.message, 'error'),
  })
  return <><Topbar title="Ingestion activity" subtitle="Monitor regulation processing and knowledge source indexing."/><div className="page-content">
    <div className="admin-summary"><section><span className="metric-icon green"><Icon name="circleCheck"/></span><div><b>{done}</b><small>Regulations analysed</small></div></section><section><span className="metric-icon purple"><Icon name="activity"/></span><div><b>{processing}</b><small>Processing now</small></div></section><section><span className="metric-icon amber"><Icon name="alert"/></span><div><b>{failed}</b><small>Failed</small></div></section><section><span className="metric-icon purple"><Icon name="scan"/></span><div><b>{obligations}</b><small>Obligations extracted</small></div></section></div>
    <section className="panel"><div className="panel-head"><div><h2>Regulation processing</h2><p>PDF reading, obligation extraction, gap analysis and action planning</p></div></div>
      {circularsQuery.data ? circulars.map(c => <CircularJob key={c.id} circular={c} onRetry={retry} retrying={reprocess.isPending}/>) : <LoadState queries={[circularsQuery]} label="Loading processing history…"/>}
      {circularsQuery.data && !circulars.length && <div className="empty"><b>No regulations yet</b><p>Uploaded regulations appear here while they are processed.</p></div>}
    </section>
    <section className="panel"><div className="panel-head"><div><h2>Knowledge source indexing</h2><p>Sample history · the company graph is loaded from files on the server</p></div></div>{jobs.map((j, i) => <div className="job-row" key={`${j.name}-${i}`}><span className={`job-icon ${j.stage === 'Completed' ? 'success' : 'warning'}`}><Icon name={j.stage === 'Completed' ? 'fileCheck' : 'alert'}/></span><div><b>{j.name}</b><small>{j.time} · {j.sections} sections detected</small></div><div className="job-steps"><span className="done">Extract</span><i/><span className="done">Chunk</span><i/><span className={j.stage === 'Completed' ? 'done' : ''}>Index</span></div><Badge tone={j.stage === 'Completed' ? 'success' : 'warning'}>{j.stage}</Badge><span/></div>)}</section>
  </div></>
}

function Users() {
  const { users, setUsers, addAudit, notify } = useApp()
  const [invite, setInvite] = useState(false)

  const changeRole = (user, role) => {
    setUsers(all => all.map(u => u.email === user.email ? { ...u, role } : u))
    addAudit('Changed user role', user.name, `${user.role} → ${role}`)
    notify(`${user.name} is now ${role}.`)
  }
  const toggle = user => {
    const status = user.status === 'Active' ? 'Suspended' : 'Active'
    setUsers(all => all.map(u => u.email === user.email ? { ...u, status } : u))
    addAudit(status === 'Suspended' ? 'Suspended user access' : 'Restored user access', user.name, user.email)
    notify(status === 'Suspended' ? `${user.name}’s access was suspended.` : `${user.name}’s access was restored.`)
  }
  const send = (email, role) => {
    const name = nameFromEmail(email)
    setUsers(v => [...v, { name, email, role, status: 'Active', initials: initialsOf(name), last: 'Invited' }])
    setInvite(false)
    addAudit('Invited user', name, `${email} · ${role}`)
    notify(`Invitation sent to ${email}.`)
  }

  return <><Topbar title="Users & roles" subtitle="Manage access and role-based permissions." action={<button className="primary" onClick={() => setInvite(true)}><Icon name="userPlus" size={15}/> Invite user</button>}/><div className="page-content">
    <div className="access-banner"><Icon name="shield" size={22}/><div><b>Role-based access control</b><p>Permissions are enforced by role. Administrators can manage users; officers approve findings; owners update assigned actions; auditors have read-only access.</p></div></div>
    <div className="table-panel"><div className="table-head user-table"><span>USER</span><span>ROLE</span><span>STATUS</span><span>LAST ACTIVE</span><span></span></div>{users.map(u => <div className="table-row user-table" key={u.email}><div className="owner"><span className="avatar">{u.initials}</span><span><b>{u.name}</b><small>{u.email}</small></span></div><select value={u.role} onChange={e => changeRole(u, e.target.value)} aria-label={`Role for ${u.name}`}>{ROLES.map(r => <option key={r}>{r}</option>)}</select><Badge tone={u.status === 'Active' ? 'success' : 'neutral'}>{u.status}</Badge><span>{u.last}</span><button className="icon-button small" onClick={() => toggle(u)} title={u.status === 'Active' ? 'Suspend access' : 'Restore access'} aria-label={u.status === 'Active' ? `Suspend ${u.name}` : `Restore ${u.name}`}><Icon name={u.status === 'Active' ? 'ban' : 'circleCheck'}/></button></div>)}</div>
  </div>{invite && <InviteModal existing={users.map(u => u.email)} onClose={() => setInvite(false)} onInvite={send}/>}</>
}

function SystemSettings() {
  const { settings, setSettings, addAudit } = useApp()
  const [saved, setSaved] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const set = (key, value) => { setSettings(s => ({ ...s, [key]: value })); setSaved(false) }
  const save = () => {
    addAudit('Updated system settings', 'System settings', `Confidence threshold ${settings.minConfidence}% · session timeout ${settings.timeout} min`)
    setSaved(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(false), 2200)
  }
  return <><Topbar title="System settings" subtitle="Configure analysis, models, and integrations." action={<button className="primary" onClick={save}><Icon name="save" size={15}/> Save changes</button>}/><div className="page-content settings-layout">
    {saved && <div className="save-toast" role="status"><Icon name="circleCheck" size={16}/> Settings saved successfully.</div>}
    <section className="panel settings-card"><div className="panel-head"><div><h2>AI analysis</h2><p>Extraction and gap-assessment behavior</p></div><Icon name="sparkle"/></div>
      <Setting label="Require verbatim quote verification" detail="Cap confidence when a source quote cannot be verified." on={settings.verifyQuotes} onChange={v => set('verifyQuotes', v)}/>
      <Setting label="Route all findings for officer review" detail="AI findings cannot update policies without human sign-off." on={settings.routeAll} onChange={v => set('routeAll', v)}/>
      <div className="setting-select"><div><b>Minimum confidence threshold</b><p>Findings below this score are flagged for manual inspection.</p></div><select value={settings.minConfidence} onChange={e => set('minConfidence', e.target.value)} aria-label="Minimum confidence threshold"><option value="60">60%</option><option value="70">70%</option><option value="80">80%</option></select></div>
    </section>
    <section className="panel settings-card"><div className="panel-head"><div><h2>Security & retention</h2><p>Session and audit controls</p></div><Icon name="key"/></div>
      <Setting label="Multi-factor authentication" detail="Require an additional verification factor for administrators." on={settings.mfa} onChange={v => set('mfa', v)}/>
      <Setting label="Immutable audit snapshots" detail="Preserve before-and-after values for every decision." on={settings.snapshots} onChange={v => set('snapshots', v)}/>
      <div className="setting-select"><div><b>Session timeout</b><p>Automatically sign out inactive users.</p></div><select value={settings.timeout} onChange={e => set('timeout', e.target.value)} aria-label="Session timeout"><option value="30">30 minutes</option><option value="60">1 hour</option><option value="240">4 hours</option></select></div>
    </section>
  </div></>
}

export default function AdminPage({ page }) {
  if (page === 'ingestion') return <Ingestion/>
  if (page === 'users') return <Users/>
  return <SystemSettings/>
}
