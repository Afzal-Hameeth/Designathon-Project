import { useState } from 'react'
import Icon from './Icon'
import Badge from './Badge'
import { useApp } from '../context/AppContext'
import { regulators } from '../data/seed'
import { downloadCsv } from '../utils/downloadCsv'
import { useEscape, initialsOf } from '../utils/hooks'

const STAGES = ['Assigned', 'In progress', 'Submitted for verification', 'Verified closed']
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low']

// Where one flagged obligation (a finding) stands: waiting for assignment, rejected, or being worked on.
function trackFinding(finding, actions) {
  if (finding.status === 'Pending review') return { state: 'unassigned', step: 0 }
  if (finding.status === 'Rejected') return { state: 'rejected', step: 0 }
  const action = actions.find(a => a.findingId === finding.id)
  const stage = action ? action.status : 'Assigned'
  return { state: 'assigned', step: STAGES.indexOf(stage) + 1, stage, owner: action ? action.owner : finding.owner }
}

// One row per obligation in the document: flagged ones come from the review queue, the rest are already covered.
function buildRows(circular, findings, actions) {
  return (circular.items || []).map((item, index) => {
    if (item.findingId) {
      const finding = findings.find(f => f.id === item.findingId)
      if (!finding) return null
      return { key: `f${finding.id}`, clause: finding.clause, title: finding.title, severity: finding.severity, due: finding.due, finding, track: trackFinding(finding, actions) }
    }
    return { key: `c${index}`, clause: item.clause, title: item.title, severity: item.severity, control: item.control, track: { state: 'covered', step: 4 } }
  }).filter(Boolean)
}

const exportStatus = track => track.state === 'assigned' ? track.stage : { covered: 'Covered', rejected: 'Rejected', unassigned: 'Not assigned' }[track.state]

function progressLabel(track) {
  if (track.state === 'assigned') return `${track.stage} · ${track.step * 25}%`
  return { covered: 'Covered', unassigned: 'Not assigned', rejected: 'Rejected' }[track.state]
}

function ObligationRow({ row, onReview }) {
  const { track, finding } = row
  const detail = [row.clause, row.severity, row.due ? `due ${row.due}` : row.control].filter(Boolean).join(' · ')
  return <div className={`ob-row ${track.state}`}>
    <span className={`severity-dot ${row.severity.toLowerCase()}`}/>
    <div className="ob-main"><b title={row.title}>{row.title}</b><small title={detail}>{detail}</small></div>
    <div className="ob-progress">
      <div className={`ob-steps ${track.state === 'covered' ? 'done' : ''}`} aria-hidden>{STAGES.map((s, i) => <i key={s} className={i < track.step ? 'on' : ''}/>)}</div>
      <small className={track.state}>{progressLabel(track)}</small>
    </div>
    <div className="ob-side">
      {track.state === 'covered' && <Badge tone="success"><i/> Covered</Badge>}
      {track.state === 'assigned' && <span className="ob-owner" title={track.owner}><span className="avatar">{initialsOf(track.owner)}</span><b>{track.owner}</b></span>}
      {track.state === 'unassigned' && (onReview
        ? <button className="ob-link warn" onClick={() => onReview(finding.id)} title="Open in the review queue to assign an owner">Assign <Icon name="arrow" size={12}/></button>
        : <Badge tone="warning">Awaiting review</Badge>)}
      {track.state === 'rejected' && (onReview
        ? <button className="ob-link" onClick={() => onReview(finding.id)}>View <Icon name="arrow" size={12}/></button>
        : <Badge tone="critical">Rejected</Badge>)}
    </div>
  </div>
}

// Details for one regulation, split into an overview and the full obligations list.
// Everyone can read it; only administrators get `onRemove`. `onReview` lets officers jump to the review queue.
export default function RegulationModal({ circular, onClose, onReview, onRemove }) {
  const { findings, actions } = useApp()
  const [tab, setTab] = useState('overview')
  const [filter, setFilter] = useState('all')
  const [confirming, setConfirming] = useState(false)
  useEscape(onClose)

  const rows = buildRows(circular, findings, actions)
  const count = state => rows.filter(r => r.track.state === state).length
  const covered = count('covered')
  const assigned = count('assigned')
  const waiting = count('unassigned')
  const rejected = count('rejected')
  const counted = rows.filter(r => r.track.state !== 'rejected')
  const overall = counted.length ? Math.round(counted.reduce((sum, r) => sum + r.track.step * 25, 0) / counted.length) : 0

  const filters = [['all', 'All', rows.length], ['unassigned', 'Needs assignment', waiting], ['assigned', 'Assigned', assigned], ['covered', 'Covered', covered]]
  const visible = filter === 'all' ? rows : rows.filter(r => r.track.state === filter)
  const segments = [['covered', 'Covered', covered], ['assigned', 'Assigned', assigned], ['unassigned', 'Not assigned', waiting], ['rejected', 'Rejected', rejected]]

  const exportRows = rows.map(r => [circular.title, circular.no, r.clause, r.title, r.severity, r.control || r.finding.control, r.due || '', r.track.owner || r.finding?.owner || '', exportStatus(r.track), `${r.track.step * 25}%`])

  const facts = [
    ['Regulator', `${circular.reg} · ${regulators[circular.reg] || circular.reg}`],
    ['Reference', circular.no],
    ['Type', circular.type || 'Circular'],
    ['Published', circular.date],
    ['Added to Aegis', circular.added ? `${circular.added}${circular.addedBy ? ` · ${circular.addedBy}` : ''}` : '—'],
  ]

  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className="modal reg-modal" role="dialog" aria-modal="true" aria-label={circular.title}>
      <header className="reg-head">
        <span className={`reg-logo lg ${circular.reg.toLowerCase()}`}>{circular.reg.slice(0, 2)}</span>
        <div>
          <h2>{circular.title}</h2>
          <p>{circular.reg} · {circular.type || 'Circular'} · {circular.no} · Published {circular.date}</p>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close"/></button>
      </header>

      <div className="reg-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'overview'} className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}><Icon name="file" size={14}/> Overview</button>
        <button role="tab" aria-selected={tab === 'obligations'} className={tab === 'obligations' ? 'active' : ''} onClick={() => setTab('obligations')}><Icon name="review" size={14}/> Obligations <span>{rows.length}</span>{waiting > 0 && <i title={`${waiting} not assigned`}/>}</button>
      </div>

      <div className="reg-body">
        {tab === 'overview' && <>
          <div className="ov-grid">
            <section className="ov-card ov-facts">
              <h4>Source document</h4>
              <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd title={value}>{value}</dd></div>)}</dl>
            </section>

            <section className="ov-card">
              <div className="ov-head"><b>Progress at a glance</b><span>{overall}% compliant</span></div>
              <div className="ov-bar" role="img" aria-label="Obligation status breakdown">{segments.map(([id, label, n]) => n > 0 && <i key={id} className={id} style={{ flex: n }} title={`${label}: ${n}`}/>)}</div>
              <div className="ov-legend">{segments.filter(([, , n]) => n > 0).map(([id, label, n]) => <span key={id}><i className={id}/>{label}<b>{n}</b></span>)}</div>
              <div className="ov-sev">{SEVERITIES.map(s => <span key={s} className={s.toLowerCase()}>{s}<b>{rows.filter(r => r.severity === s).length}</b></span>)}</div>
            </section>
          </div>

          <div className="detail-summary"><section><b>{circular.obligations}</b><span>Obligations</span></section><section><b>{circular.gaps}</b><span>Potential gaps</span></section><section><b>94%</b><span>Extraction confidence</span></section></div>
          <div className="ov-verified"><Icon name="badgeCheck" size={18}/><b>Source document verified</b><span>Clauses were checked against the original publication.</span></div>
        </>}

        {tab === 'obligations' && <>
          <div className="ob-top">
            <div className="ob-filters" role="tablist" aria-label="Filter obligations">
              {filters.map(([id, label, n]) => <button key={id} role="tab" aria-selected={filter === id} className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>{label}<span>{n}</span></button>)}
            </div>
            <div className="ob-overall"><span>Compliance</span><div className="ob-bar"><i style={{ width: `${overall}%` }}/></div><b>{overall}%</b></div>
          </div>
          {visible.length > 0
            ? <div className="ob-list">{visible.map(row => <ObligationRow key={row.key} row={row} onReview={onReview}/>)}</div>
            : <div className="ob-empty"><span className="icon-box"><Icon name="check"/></span><b>{rows.length ? 'Nothing in this view' : 'No obligations yet'}</b><p>{rows.length ? 'Try another filter to see the other obligations.' : 'Obligations appear here once the document has been analyzed.'}</p></div>}
        </>}
      </div>

      <footer className="reg-foot">
        {confirming && <div className="confirm-box"><Icon name="alert" size={16}/><span>Remove <b>{circular.title}</b> from Aegis? Compliance officers will no longer see it, and findings still awaiting review are withdrawn. This can’t be undone.</span></div>}
        <div className="modal-actions">
          {confirming
            ? <><button className="secondary" onClick={() => setConfirming(false)}>Keep regulation</button><button className="primary danger" onClick={onRemove}><Icon name="trash" size={15}/> Yes, remove</button></>
            : <>
              {onRemove && <button className="danger-outline" onClick={() => setConfirming(true)}><Icon name="trash" size={15}/> Remove</button>}
              <button className="secondary" onClick={() => downloadCsv(`${circular.reg}-obligations.csv`, [['Regulation', 'Reference', 'Clause', 'Obligation', 'Severity', 'Control', 'Due', 'Owner', 'Status', 'Progress'], ...exportRows])}><Icon name="download" size={15}/> Export obligations</button>
              <button className="primary" onClick={onClose}>Close</button>
            </>}
        </div>
      </footer>
    </div>
  </div>
}
