import { useCallback, useMemo, useRef, useState } from 'react'
import Icon from './components/Icon'
import Shell from './components/Shell'
import Toast from './components/Toast'
import UploadModal from './components/UploadModal'
import Chat from './components/Chat'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Circulars from './pages/Circulars'
import ReviewQueue from './pages/ReviewQueue'
import Actions from './pages/Actions'
import Audit from './pages/Audit'
import AdminSources from './pages/AdminSources'
import AdminRegulations from './pages/AdminRegulations'
import AdminPage from './pages/AdminPage'
import { AppContext } from './context/AppContext'
import { seedFindings, seedActions, seedJobs, seedUsers, defaultSettings, auditSeed, adminDocs, circulars as seedCirculars } from './data/seed'
import { analyzeUpload } from './data/obligations'
import { regulatorSites } from './data/regulatorFeeds'
import { demoTodayLabel, fromIso } from './utils/dates'
import { formatSize } from './utils/hooks'

export default function App() {
  const [role, setRole] = useState(null)
  const [page, setPage] = useState('dashboard')
  const [findings, setFindings] = useState(seedFindings)
  const [actions, setActions] = useState(seedActions)
  const [circulars, setCirculars] = useState(seedCirculars)
  const [audit, setAudit] = useState(auditSeed)
  const [docs, setDocs] = useState(adminDocs)
  const [feed, setFeed] = useState(regulatorSites)
  const [jobs, setJobs] = useState(seedJobs)
  const [users, setUsers] = useState(seedUsers)
  const [settings, setSettings] = useState(defaultSettings)
  const [upload, setUpload] = useState(null) // null, 'source' or 'regulation'
  const [chat, setChat] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [unread, setUnread] = useState(true)
  const [focus, setFocus] = useState(null)
  const [toast, setToast] = useState(null)
  const autoCollapsed = useRef(false)
  const toastTimer = useRef(null)
  const pending = useMemo(() => findings.filter(f => f.status === 'Pending review').length, [findings])

  const notify = useCallback((message, tone = 'success') => {
    window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), 3200)
  }, [])

  // The review queue has its own list pane, so the main sidebar minimizes itself
  // there to give the three-pane review screen room. It restores when you leave,
  // unless you toggled it manually.
  const go = next => {
    if (next === 'review' && !collapsed) { setCollapsed(true); autoCollapsed.current = true }
    else if (next !== 'review' && autoCollapsed.current) { setCollapsed(false); autoCollapsed.current = false }
    setPage(next)
  }
  const navigate = next => { setFocus(null); go(next) }
  const openFinding = id => { setFocus({ id, n: Date.now() }); go('review') }
  const toggleSidebar = () => { autoCollapsed.current = false; setCollapsed(c => !c) }
  const login = r => {
    setRole(r)
    setCollapsed(false)
    autoCollapsed.current = false
    setFocus(null)
    setChat(false)
    setUpload(null)
    setPage(r === 'admin' ? 'sources' : 'dashboard')
  }
  const logout = () => { setRole(null); setChat(false); setUpload(null); setToast(null) }

  const addAudit = (action, target, detail) => setAudit(rows => [
    role === 'admin'
      ? { time: 'Just now', person: 'Admin User', initials: 'AD', action, target, detail }
      : { time: 'Just now', person: 'Priya Nair', initials: 'PN', action, target, detail },
    ...rows,
  ])

  const createAction = f => setActions(list => [{
    ref: `ACT-${String(f.id).padStart(4, '0')}`, findingId: f.id, action: f.action, owner: f.owner,
    severity: f.severity, due: f.due, regulator: f.regulator, clause: f.clause, status: 'Assigned',
    policyUpdate: f.policyUpdate,
  }, ...list.filter(a => a.findingId !== f.id)])

  // Shared by uploads and regulator feeds: analyze each regulation, list its obligations,
  // send the gaps to the review queue and record it in the audit trail.
  const ingestRegulations = (items, source) => {
    let nextId = findings.reduce((max, f) => Math.max(max, f.id), 0) + 1
    const built = items.map(item => {
      const circular = {
        reg: item.reg, title: item.title, no: item.no, type: item.type, date: item.date,
        added: demoTodayLabel(), addedBy: item.addedBy, obligations: item.obligations, gaps: item.gaps, status: 'Analysis complete',
      }
      const analysis = analyzeUpload(circular, nextId)
      nextId += analysis.findings.length
      return { circular: { ...circular, items: analysis.items }, found: analysis.findings }
    })
    const nos = new Set(built.map(b => b.circular.no))
    setCirculars(c => [...built.map(b => b.circular), ...c.filter(x => !nos.has(x.no))])
    setFindings(fs => [...fs.filter(f => !nos.has(f.circularNo)), ...built.flatMap(b => b.found)])
    built.forEach(({ circular, found }) => addAudit('Added regulation', circular.title, `${circular.reg} · ${circular.no} · ${circular.obligations} obligations extracted · ${found.length} sent to review · from ${source}`))
    return built
  }

  // Both roles can upload; the audit entry and the "added by" name follow whoever is signed in.
  const handleUploaded = (file, meta) => {
    if (meta.mode === 'regulation') {
      const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')
      const [built] = ingestRegulations([{
        reg: meta.regulator, title, no: meta.reference || `UPLOAD-${String(Date.now()).slice(-5)}`, type: meta.docType,
        date: fromIso(meta.published), addedBy: role === 'admin' ? 'Admin User' : 'Priya Nair',
        obligations: 4 + (title.length % 5), gaps: 1 + (title.length % 3),
      }], 'an uploaded document')
      notify(`${title} was analyzed: ${built.circular.obligations} obligations, ${built.found.length} sent to the review queue.`)
      return
    }
    const doc = {
      name: file.name, type: meta.type, size: formatSize(file.size), updated: 'Just now',
      chunks: Math.min(220, Math.max(8, Math.round(file.size / 4000))), status: 'Needs review', owner: 'Compliance',
    }
    setDocs(d => [doc, ...d.filter(x => x.name !== doc.name)])
    addAudit('Added knowledge source', doc.name, `${doc.type} · ${doc.chunks} sections detected`)
    notify(`${doc.name} was added and is ready for review.`)
  }

  // Pulls the new publications from one regulator's website, or from every site when `only` is empty.
  const syncFeed = only => {
    const sites = feed.filter(s => (!only || s.reg === only) && s.items.length)
    if (!sites.length) { notify('Regulator websites are already up to date.'); return }
    const items = sites.flatMap(s => s.items.map(item => ({ ...item, reg: s.reg, addedBy: 'Regulator feed' })))
    ingestRegulations(items, 'the regulator website feed')
    setFeed(list => list.map(s => ((!only || s.reg === only) ? { ...s, items: [], checked: 'Just now' } : s)))
    notify(`${items.length} new publication${items.length === 1 ? '' : 's'} synced from regulator websites.`)
  }

  const context = {
    role, findings, setFindings, actions, setActions, circulars, setCirculars, docs, setDocs, jobs, setJobs, users, setUsers,
    settings, setSettings, audit, addAudit, createAction, notify, navigate, openFinding, unread, setUnread,
    openUpload: mode => setUpload(mode === 'regulation' ? 'regulation' : 'source'),
    feed, syncFeed,
  }

  if (!role) return <Login onLogin={login}/>
  return <AppContext.Provider value={context}>
    <Shell role={role} page={page} setPage={navigate} onLogout={logout} pending={pending} collapsed={collapsed} onToggle={toggleSidebar}>
      {role === 'officer' && page === 'dashboard' && <Dashboard/>}
      {role === 'officer' && page === 'circulars' && <Circulars/>}
      {role === 'officer' && page === 'review' && <ReviewQueue key={focus?.n ?? 0} initialId={focus?.id ?? null}/>}
      {role === 'officer' && page === 'actions' && <Actions/>}
      {role === 'officer' && page === 'audit' && <Audit/>}
      {role === 'admin' && page === 'sources' && <AdminSources/>}
      {role === 'admin' && page === 'regulations' && <AdminRegulations/>}
      {role === 'admin' && page !== 'sources' && page !== 'regulations' && <AdminPage page={page}/>}
      {role === 'officer' && <button className={`chat-fab ${page === 'review' ? 'above-bar' : ''}`} onClick={() => setChat(!chat)} aria-expanded={chat}><Icon name="sparkle"/><span>Ask Aegis</span></button>}
      {chat && <Chat close={() => setChat(false)}/>}
      {upload && <UploadModal mode={upload} close={() => setUpload(null)} onDone={handleUploaded}/>}
    </Shell>
    <Toast toast={toast} onClose={() => setToast(null)}/>
  </AppContext.Provider>
}
