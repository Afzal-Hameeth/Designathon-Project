import { useState } from 'react'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import LoadState from '../components/LoadState'
import { useApp } from '../context/AppContext'
import { useActions } from '../hooks/useActions'
import { useUpdateAction } from '../hooks/useUpdateAction'
import { ACTION_NEXT_STATUS, ACTION_STAGES, ACTION_STATUS_LABELS } from '../api/mappers/action'
import { downloadCsv } from '../utils/downloadCsv'
import { initialsOf } from '../utils/hooks'

const NEXT_LABEL = { open: 'Start work', in_progress: 'Submit for verification', submitted: 'Verify and close' }
const TONE = { open: 'info', in_progress: 'warning', submitted: 'info', done: 'success' }
const TILE_LABEL = { open: 'Assigned', in_progress: 'In progress', submitted: 'Awaiting verification', done: 'Closed' }

export default function Actions() {
  const { notify } = useApp()
  const actionsQuery = useActions()
  const updateAction = useUpdateAction()
  const actions = actionsQuery.data || []
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const count = stage => actions.filter(a => a.stage === stage).length
  const shown = actions.filter(a => (filter === 'All' || a.stage === filter) && `${a.title} ${a.action} ${a.owner} ${a.ref} ${a.regulator}`.toLowerCase().includes(query.toLowerCase()))

  const canAdvance = item => item.stage in NEXT_LABEL
  const buttonLabel = item => canAdvance(item) ? NEXT_LABEL[item.stage] : 'Action closed'

  const advance = item => {
    const next = ACTION_NEXT_STATUS[item.stage]
    if (!next || !canAdvance(item)) return
    updateAction.mutate({ code: item.ref, status: next }, {
      onSuccess: () => notify(`${item.ref} is now ${ACTION_STATUS_LABELS[next].toLowerCase()}.`),
      onError: error => notify(error.message, 'error'),
    })
  }

  return <>
    <Topbar title="Actions" subtitle="Track remediation work from assignment to verification." action={<button className="secondary" onClick={() => downloadCsv('aegis-actions.csv', [['Reference', 'Action', 'Description', 'Owner', 'Severity', 'Due', 'Status'], ...shown.map(a => [a.ref, a.title, a.action, a.owner, a.severity, a.due, a.status])])}><Icon name="download" size={16}/> Export actions</button>}/>
    <div className="page-content">
      <div className="action-stats">
        {ACTION_STAGES.map(stage => <button key={stage} className={`stat-tile ${filter === stage ? 'active' : ''}`} onClick={() => setFilter(filter === stage ? 'All' : stage)} aria-pressed={filter === stage}><b>{count(stage)}</b><span>{TILE_LABEL[stage]}</span></button>)}
      </div>
      <div className="toolbar"><div className="search-box"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search actions..."/></div><div className="select-button"><Icon name="filter" size={16}/><select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by status"><option value="All">All</option>{ACTION_STAGES.map(s => <option key={s} value={s}>{ACTION_STATUS_LABELS[s]}</option>)}</select></div><span className="result-count">{shown.length} action{shown.length === 1 ? '' : 's'}</span></div>
      {actionsQuery.data ? <div className="table-panel">
        <div className="table-head actions"><span>ACTION</span><span>SEVERITY</span><span>DUE DATE</span><span>OWNER</span><span>STATUS</span><span></span></div>
        {shown.map(a => <div className="table-row actions" key={a.ref}>
          <div><b>{a.title}</b><small>{a.ref} · {a.regulator} · {a.clause}</small><p className="action-desc">{a.action}</p>{a.policyUpdate && <div className="policy-callout" title={a.policyUpdate}><span className="policy-callout-label"><Icon name="sparkle" size={11}/> Policy update</span><p>{a.policyUpdate}</p></div>}</div>
          <Badge tone={a.severity.toLowerCase()}>{a.severity}</Badge><span title={a.dueBasis}>{a.due}</span>
          <div className="owner"><span className="avatar">{initialsOf(a.owner)}</span><b>{a.owner}</b></div>
          <Badge tone={TONE[a.stage]}>{a.status}</Badge>
          <button className="icon-button small" onClick={() => advance(a)} disabled={!canAdvance(a) || updateAction.isPending} title={buttonLabel(a)} aria-label={buttonLabel(a)}><Icon name={a.stage === 'submitted' ? 'fileCheck' : a.stage === 'done' ? 'circleCheck' : 'arrow'}/></button>
        </div>)}
        {!shown.length && <div className="empty"><span className="icon-box"><Icon name="search"/></span><b>{actions.length ? 'No matching actions' : 'No actions yet'}</b><p>{actions.length ? 'Try a different search or status filter.' : 'Approve a finding in the review queue to assign its action.'}</p></div>}
      </div> : <LoadState queries={[actionsQuery]} label="Loading actions…"/>}
    </div>
  </>
}
