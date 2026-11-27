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
import { useFindings } from './hooks/useFindings'
import { useLogAudit } from './hooks/useLogAudit'
import { useRegulatorFeed } from './hooks/useRegulatorFeed'
import { useUsers } from './hooks/useUsers'
import { useSettings } from './hooks/useSettings'
import { useKnowledgeSources } from './hooks/useKnowledgeSources'
import { formatSize, initialsOf } from './utils/hooks'
import { nameFromEmail } from './utils/validation'

const ADMIN = { name: 'Admin User', initials: 'AD', title: 'System Administrator' }

// Sign-in is mocked: the signed-in person is looked up in the user list by email.
function resolveUser(role, email, users) {
  if (role === 'admin') return ADMIN
  const known = users.find(u => u.email === email) || users.find(u => u.role === 'Compliance Officer')
  const name = known?.name || nameFromEmail(email || 'officer')
  return { name, initials: initialsOf(name), title: 'Compliance Officer' }
}

export default function App() {
  const [session, setSession] = useState(null)
  const [page, setPage] = useState('dashboard')
  const [upload, setUpload] = useState(null) // null, 'source' or 'regulation'
  const [chat, setChat] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [unread, setUnread] = useState(true)
  const [focus, setFocus] = useState(null)
  const [toast, setToast] = useState(null)
  const autoCollapsed = useRef(false)
  const toastTimer = useRef(null)

  const { users, setUsers } = useUsers()
  const { settings, setSettings } = useSettings()
  const { docs, setDocs, jobs, setJobs } = useKnowledgeSources()
  const { feed, markChecked } = useRegulatorFeed()
  const logAudit = useLogAudit()

  const role = session?.role || null
  const user = useMemo(() => (session ? resolveUser(session.role, session.email, users) : null), [session, users])
  const findings = useFindings({ enabled: role === 'officer' })
  const pending = (findings.data || []).filter(f => f.status === 'Pending review').length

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
  const login = (nextRole, email) => {
    setSession({ role: nextRole, email })
    setCollapsed(false)
    autoCollapsed.current = false
    setFocus(null)
    setChat(false)
    setUpload(null)
    setPage(nextRole === 'admin' ? 'sources' : 'dashboard')
  }
  const logout = () => { setSession(null); setChat(false); setUpload(null); setToast(null) }

  // For changes the backend does not record itself (mocked admin features). Server-side changes
  // such as reviews, action updates, uploads and deletes are audited by the backend.
  const addAudit = (action, target, detail) => logAudit.mutate(
    { actor: user.name, action, target, detail },
    { onError: error => notify(`The audit entry could not be saved: ${error.message}`, 'error') },
  )

  const addKnowledgeSource = (file, meta) => {
    const doc = {
      name: file.name, type: meta.type, size: formatSize(file.size), updated: 'Just now',
      chunks: Math.min(220, Math.max(8, Math.round(file.size / 4000))), status: 'Needs review', owner: 'Compliance',
    }
    setDocs(d => [doc, ...d.filter(x => x.name !== doc.name)])
    addAudit('Added knowledge source', doc.name, `${doc.type} · ${doc.chunks} sections detected`)
    notify(`${doc.name} was added and is ready for review.`)
  }

  // Aegis does not crawl regulator websites yet: checking a site lists what it published,
  // and the administrator downloads the PDF and adds it as a regulation.
  const syncFeed = only => {
    const sites = feed.filter(s => !only || s.reg === only)
    const waiting = sites.reduce((sum, s) => sum + s.items.length, 0)
    markChecked(only)
    notify(waiting
      ? `${waiting} publication${waiting === 1 ? '' : 's'} listed. Download the PDF from the regulator website and add it as a regulation to analyse it.`
      : 'Regulator websites are already up to date.', waiting ? 'info' : 'success')
  }

  const context = {
    role, user, notify, navigate, openFinding, unread, setUnread,
    docs, setDocs, jobs, setJobs, users, setUsers, settings, setSettings, addAudit,
    openUpload: mode => setUpload(mode === 'regulation' ? 'regulation' : 'source'),
    feed, syncFeed,
  }

  if (!role) return <Login onLogin={login}/>
  return <AppContext.Provider value={context}>
    <Shell role={role} user={user} page={page} setPage={navigate} onLogout={logout} pending={pending} collapsed={collapsed} onToggle={toggleSidebar}>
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
      {upload && <UploadModal mode={upload} close={() => setUpload(null)} onSourceAdded={addKnowledgeSource}/>}
    </Shell>
    <Toast toast={toast} onClose={() => setToast(null)}/>
  </AppContext.Provider>
}
