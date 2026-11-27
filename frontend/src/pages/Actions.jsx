import { useState } from 'react'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import { useApp } from '../context/AppContext'
import { downloadCsv } from '../utils/downloadCsv'
import { initialsOf } from '../utils/hooks'

const STAGES = ['Assigned', 'In progress', 'Submitted for verification', 'Verified closed']
const NEXT = { 'Assigned': 'In progress', 'In progress': 'Submitted for verification', 'Submitted for verification': 'Verified closed' }
const NEXT_LABEL = { 'Assigned': 'Start work', 'In progress': 'Submit for verification', 'Submitted for verification': 'Verify and close' }
const TONE = { 'Assigned': 'info', 'In progress': 'warning', 'Submitted for verification': 'info', 'Verified closed': 'success' }

export default function Actions() {
  const { actions, setActions, addAudit, notify } = useApp()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const count = status => actions.filter(a => a.status === status).length
  const shown = actions.filter(a => (filter === 'All' || a.status === filter) && `${a.action} ${a.owner} ${a.ref} ${a.regulator}`.toLowerCase().includes(query.toLowerCase()))

  const advance = item => {
    const next = NEXT[item.status]
    if (!next) return
    setActions(list => list.map(a => a.ref === item.ref ? { ...a, status: next } : a))
    addAudit(next === 'Verified closed' ? 'Verified and closed action' : `Moved action to ${next.toLowerCase()}`, `${item.ref} · ${item.action}`, `${item.status} → ${next}`)
    notify(`${item.ref} is now ${next.toLowerCase()}.`)
  }

  return <>
    <Topbar title="Actions" subtitle="Track remediation work from assignment to verification." action={<button className="secondary" onClick={() => downloadCsv('aegis-actions.csv', [['Reference','Action','Owner','Severity','Due','Status'], ...shown.map(a => [a.ref,a.action,a.owner,a.severity,a.due,a.status])])}><Icon name="download" size={16}/> Export actions</button>}/>
    <div className="page-content">
      <div className="action-stats">
        {STAGES.map(stage => <button key={stage} className={`stat-tile ${filter === stage ? 'active' : ''}`} onClick={() => setFilter(filter === stage ? 'All' : stage)} aria-pressed={filter === stage}><b>{count(stage)}</b><span>{stage === 'Submitted for verification' ? 'Awaiting verification' : stage === 'Verified closed' ? 'Closed' : stage}</span></button>)}
      </div>
      <div className="toolbar"><div className="search-box"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search actions..."/></div><div className="select-button"><Icon name="filter" size={16}/><select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by status"><option>All</option>{STAGES.map(s => <option key={s}>{s}</option>)}</select></div><span className="result-count">{shown.length} action{shown.length === 1 ? '' : 's'}</span></div>
      <div className="table-panel">
        <div className="table-head actions"><span>ACTION</span><span>SEVERITY</span><span>DUE DATE</span><span>OWNER</span><span>STATUS</span><span></span></div>
        {shown.map(a => <div className="table-row actions" key={a.ref}>
          <div><b>{a.action}</b><small>{a.ref} · {a.regulator} {a.clause}</small>{a.policyUpdate && <div className="policy-callout" title={a.policyUpdate}><span className="policy-callout-label"><Icon name="sparkle" size={11}/> Policy update</span><p>{a.policyUpdate}</p></div>}</div>
          <Badge tone={a.severity.toLowerCase()}>{a.severity}</Badge><span>{a.due}</span>
          <div className="owner"><span className="avatar">{initialsOf(a.owner)}</span><b>{a.owner}</b></div>
          <Badge tone={TONE[a.status]}>{a.status}</Badge>
          <button className="icon-button small" onClick={() => advance(a)} disabled={a.status === 'Verified closed'} title={a.status === 'Verified closed' ? 'Action closed' : NEXT_LABEL[a.status]} aria-label={a.status === 'Verified closed' ? 'Action closed' : NEXT_LABEL[a.status]}><Icon name={a.status === 'Submitted for verification' ? 'fileCheck' : a.status === 'Verified closed' ? 'circleCheck' : 'arrow'}/></button>
        </div>)}
        {!shown.length && <div className="empty"><span className="icon-box"><Icon name="search"/></span><b>{actions.length ? 'No matching actions' : 'No actions yet'}</b><p>{actions.length ? 'Try a different search or status filter.' : 'Approve a finding to create its action.'}</p></div>}
      </div>
    </div>
  </>
}
