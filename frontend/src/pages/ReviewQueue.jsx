import { useRef, useState } from 'react'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import OwnerSelect from '../components/OwnerSelect'
import { useApp } from '../context/AppContext'
import { owners, regulators } from '../data/seed'
import { downloadCsv } from '../utils/downloadCsv'
import { fromIso, toIso, daysUntil, demoTodayIso } from '../utils/dates'
import { explainFinding } from '../data/explanations'
const refOf = f => `FIN-${String(f.id).padStart(4, '0')} · ${f.title}`

// The policy wording the officer sees: their own edit if they changed it, otherwise the drafted wording.
const draftOf = f => f.draftText ?? explainFinding(f).draft.after

export default function ReviewQueue({ initialId = null }) {
  const { findings, setFindings, addAudit, createAction, notify } = useApp()
  const pending = findings.filter(f => f.status === 'Pending review')
  const reviewed = findings.filter(f => f.status !== 'Pending review')
  const initial = findings.find(f => f.id === initialId)
  const [tab, setTab] = useState(initial && initial.status !== 'Pending review' ? 'reviewed' : 'pending')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(initial ? initial.id : pending[0]?.id ?? null)
  const [comment, setComment] = useState('')
  const [commentError, setCommentError] = useState(false)
  const commentRef = useRef(null)

  const list = (tab === 'pending' ? pending : reviewed)
    .filter(f => `${f.title} ${f.regulator} ${f.clause} ${f.owner}`.toLowerCase().includes(query.toLowerCase()))
  const current = list.find(f => f.id === selected) || list[0]
  const locked = current ? current.status !== 'Pending review' : true
  const explanation = current ? explainFinding(current) : null
  const switchTab = next => { setTab(next); setQuery(''); setSelected(null); setComment(''); setCommentError(false) }
  const select = id => { setSelected(id); setComment(''); setCommentError(false) }
  const patch = changes => setFindings(fs => fs.map(f => f.id === current.id ? { ...f, ...changes } : f))

  const decide = decision => {
    if (decision === 'Rejected' && !comment.trim()) {
      setCommentError(true)
      commentRef.current?.focus()
      return
    }
    const approved = decision === 'Approved'
    patch({ status: approved ? 'Assigned' : 'Rejected', decision })
    if (approved) createAction({ ...current, policyUpdate: draftOf(current) })
    addAudit(`${decision} finding`, refOf(current), comment.trim() || (approved ? `Assigned to ${current.owner} · due ${current.due}` : 'Decision recorded without comment'))
    notify(approved ? `Approved and assigned to ${current.owner}.` : 'Finding rejected. The decision was added to the audit trail.')
    const next = pending.find(f => f.id !== current.id)
    setSelected(next ? next.id : null)
    setComment('')
    setCommentError(false)
  }

  const saveEdits = () => {
    addAudit('Saved finding edits', refOf(current), comment.trim() || 'Updated draft action plan')
    notify('Draft edits saved and recorded in the audit trail.')
  }

  const reassign = name => {
    if (name === current.owner) return
    patch({ owner: name })
    addAudit('Reassigned action owner', refOf(current), `${current.owner} → ${name}`)
    notify(`Action reassigned to ${name}.`)
  }

  const changeDate = iso => {
    if (!iso) return
    const due = fromIso(iso)
    if (due === current.due) return
    patch({ due, days: daysUntil(due) })
    addAudit('Changed target date', refOf(current), `${current.due} → ${due}`)
  }

  return <>
    <Topbar title="Review queue" subtitle={`${pending.length} AI finding${pending.length === 1 ? '' : 's'} require${pending.length === 1 ? 's' : ''} officer sign-off.`} action={<Badge tone="info"><Icon name="sparkle" size={13}/> AI proposes · You decide</Badge>}/>
    <div className="review-layout">
      <div className="review-list">
        <div className="review-filter" role="tablist">
          <button role="tab" aria-selected={tab === 'pending'} className={tab === 'pending' ? 'active' : ''} onClick={() => switchTab('pending')}>Pending <span>{pending.length}</span></button>
          <button role="tab" aria-selected={tab === 'reviewed'} className={tab === 'reviewed' ? 'active' : ''} onClick={() => switchTab('reviewed')}>Reviewed <span>{reviewed.length}</span></button>
        </div>
        <div className="mini-search"><Icon name="search" size={15}/><input placeholder="Search findings" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search findings"/></div>
        {list.map(f => <button key={f.id} className={`review-card ${current?.id === f.id ? 'selected' : ''}`} onClick={() => select(f.id)}>
          <div><Badge tone={f.severity.toLowerCase()}>{f.severity}</Badge><span className="confidence">{f.confidence}%</span></div>
          <b>{f.title}</b><small>{f.regulator} · {f.clause}</small>
          <div className="review-meta">
            {tab === 'pending'
              ? <><span><Icon name="clock" size={13}/> {f.days} days</span><span>{f.coverage}</span></>
              : <><Badge tone={f.decision === 'Rejected' ? 'critical' : 'success'}>{f.decision || f.status}</Badge><span>{f.owner}</span></>}
          </div>
        </button>)}
        {!list.length && <div className="empty">
          <span className={`icon-box ${tab === 'pending' && !query ? 'success' : ''}`}><Icon name={tab === 'pending' && !query ? 'check' : 'search'}/></span>
          <b>{query ? 'No matching findings' : tab === 'pending' ? 'Queue cleared' : 'Nothing reviewed yet'}</b>
          <p>{query ? 'Try a different search term.' : tab === 'pending' ? 'All findings have been reviewed.' : 'Approved and rejected findings will appear here.'}</p>
        </div>}
      </div>
      {current ? <div className="review-detail" key={current.id}>
        <div className="detail-title"><div><div><Badge tone={current.severity.toLowerCase()}>{current.severity}</Badge><Badge>{current.coverage}</Badge></div><h2>{current.title}</h2><p>{current.regulator} · {current.circular} · {current.clause}</p></div><span className="score"><b>{current.confidence}%</b><small>AI confidence</small></span></div>
        <div className="three-pane">
          <section>
            <div className="section-label"><span>01</span> SOURCE OBLIGATION</div>
            <div className="source-card"><div><span className={`reg-logo ${current.regulator.toLowerCase()}`}>{current.regulator.slice(0, 2)}</span><div><b>{current.circular}</b><small>{current.clause}</small></div></div><blockquote>“{current.quote}”</blockquote><button className="text-btn" onClick={() => downloadCsv(`source-${current.id}.csv`, [['Regulation','Clause','Verbatim quote'],[current.circular,current.clause,current.quote]])}><Icon name="external" size={14}/> Open source extract</button></div>
            <div className="pane-facts">
              <div><small>Regulator</small><b title={regulators[current.regulator]}>{regulators[current.regulator] || current.regulator}</b></div>
              <div><small>Reference</small><b title={current.circularNo}>{current.circularNo}</b></div>
              <div><small>Clause</small><b>{current.clause}</b></div>
              <div><small>Severity</small><b>{current.severity}</b></div>
              <div><small>Due date</small><b>{current.due}</b></div>
              <div><small>Time left</small><b>{current.days} days</b></div>
            </div>
            <h4>Plain-language summary</h4><p>{explanation.summary}</p>
            <div className="pane-foot"><span><Icon name="badgeCheck" size={14}/> Clause checked against the original publication</span></div>
          </section>
          <section>
            <div className="section-label"><span>02</span> INTERNAL MAPPING</div>
            <div className="map-item"><span className="map-icon"><Icon name="book"/></span><div><small>POLICY SECTION</small><b>{current.policy}</b><p>Data Privacy Policy › Operational Requirements</p></div><Badge tone="warning">{current.coverage}</Badge></div>
            <div className="map-line"/>
            <div className="map-item"><span className="map-icon"><Icon name="shield"/></span><div><small>CONTROL</small><b>{current.control}</b><p>{current.control.startsWith('No') ? 'A new control is required' : 'Existing control needs enhancement'}</p></div></div>
            <h4>Coverage</h4>
            <div className="coverage-track" aria-label={`Coverage: ${current.coverage}`}>{['Gap', 'Partial', 'Covered'].map(level => <span key={level} className={`${level.toLowerCase()} ${current.coverage === level ? 'on' : ''}`}>{level}</span>)}</div>
            <h4>Impacted systems</h4><div className="tag-list">{current.systems.map(s => <Badge key={s}>{s}</Badge>)}</div>
            <h4>AI rationale</h4><p>{explanation.rationale}</p>
            <div className="pane-foot"><span>AI confidence</span><div className="confidence-bar"><i style={{ width: `${current.confidence}%` }}/></div><b>{current.confidence}%</b></div>
          </section>
          <section>
            <div className="section-label"><span>03</span> PROPOSED ACTION</div>
            <label htmlFor="owner-select">Responsible owner</label>
            <OwnerSelect id="owner-select" value={current.owner} options={owners} disabled={locked} onChange={reassign}/>
            <label htmlFor="action-plan">Action plan</label>
            <textarea id="action-plan" value={current.action} readOnly={locked} onChange={e => patch({ action: e.target.value })}/>
            <div className="draft-box">
              <div className="draft-head"><span><Icon name="sparkle" size={12}/> Drafted policy update</span><small>{explanation.draft.section}</small></div>
              <p className="draft-current"><b>Current wording:</b> {explanation.draft.before}</p>
              <label htmlFor="policy-draft">Proposed wording</label>
              <textarea id="policy-draft" value={draftOf(current)} readOnly={locked} onChange={e => patch({ draftText: e.target.value })}/>
            </div>
            <label htmlFor="officer-comment">Officer comment</label>
            <textarea id="officer-comment" ref={commentRef} className={`comment ${commentError ? 'invalid' : ''}`} placeholder={locked ? 'No comment recorded' : 'Required when rejecting a finding...'} value={comment} readOnly={locked} onChange={e => { setComment(e.target.value); if (e.target.value.trim()) setCommentError(false) }}/>
            {commentError && <div className="field-error" role="alert"><Icon name="alert" size={12}/> Add an officer comment before rejecting this finding.</div>}
            <div className="date-row pane-end">
              <span><small>Target date</small><input type="date" className="date-input" value={toIso(current.due)} min={demoTodayIso()} disabled={locked} onChange={e => changeDate(e.target.value)} aria-label="Target date"/></span>
              <span><small>Target policy</small><b>{current.policy.split(' · ')[0]}</b></span>
            </div>
          </section>
        </div>
        {!locked ? <div className="decision-bar"><span><Icon name="shield" size={16}/> Your decision will be recorded in the immutable audit trail.</span><div><button className="danger-outline" onClick={() => decide('Rejected')}>Reject</button><button className="secondary" onClick={saveEdits}><Icon name="save" size={15}/> Save edits</button><button className="primary" onClick={() => decide('Approved')}><Icon name="check" size={16}/> Approve & assign</button></div></div> :
          <div className={`decision-bar decided ${current.decision === 'Rejected' ? 'rejected' : ''}`}><span><Icon name={current.decision === 'Rejected' ? 'ban' : 'check'}/> {current.decision === 'Rejected' ? 'This finding was rejected.' : `Approved and assigned to ${current.owner}.`}</span></div>}
      </div> : <div className="review-detail"><div className="placeholder-panel">
        <span className={`icon-box ${tab === 'pending' ? 'success' : ''}`}><Icon name={tab === 'pending' ? 'circleCheck' : 'history'} size={22}/></span>
        <h2>{tab === 'pending' ? 'You’re all caught up' : 'No reviewed findings'}</h2>
        <p>{tab === 'pending' ? 'Every AI finding has been signed off. Switch to the Reviewed tab to revisit past decisions.' : 'Decisions you make in the Pending tab will be listed here with their outcome.'}</p>
        <button className="secondary" onClick={() => switchTab(tab === 'pending' ? 'reviewed' : 'pending')}>{tab === 'pending' ? 'View reviewed findings' : 'Back to pending'}</button>
      </div></div>}
    </div>
  </>
}
