import { useRef, useState } from 'react'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import OwnerSelect from '../components/OwnerSelect'
import LoadState from '../components/LoadState'
import { isReady } from '../utils/queries'
import { useApp } from '../context/AppContext'
import { useFindings } from '../hooks/useFindings'
import { useOwners } from '../hooks/useOwners'
import { useReviewFinding } from '../hooks/useReviewFinding'
import { useUpdateAction } from '../hooks/useUpdateAction'
import { downloadCsv } from '../utils/downloadCsv'
import { todayIso } from '../utils/dates'

const STANCE_LABELS = { supports: 'Supports', partially_supports: 'Partly supports', contradicts: 'Contradicts', unrelated: 'Unrelated' }

function timeLeft(days) {
  if (days === null) return '—'
  if (days < 0) return `${-days} days overdue`
  return `${days} days`
}

export default function ReviewQueue({ initialId = null }) {
  const { user, notify } = useApp()
  const findingsQuery = useFindings()
  const ownersQuery = useOwners()
  const review = useReviewFinding()
  const updateAction = useUpdateAction()
  const findings = findingsQuery.data || []
  const owners = ownersQuery.data || []

  const pending = findings.filter(f => f.status === 'Pending review')
  const reviewed = findings.filter(f => f.status !== 'Pending review')
  const initial = findings.find(f => f.id === initialId)
  const [tab, setTab] = useState(initial && initial.status !== 'Pending review' ? 'reviewed' : 'pending')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(initialId)
  const [comment, setComment] = useState('')
  const [commentError, setCommentError] = useState(false)
  // Officer edits to the action and the policy wording, kept per finding until saved or decided.
  const [edits, setEdits] = useState({})
  const commentRef = useRef(null)

  const queries = [findingsQuery, ownersQuery]
  const list = (tab === 'pending' ? pending : reviewed)
    .filter(f => `${f.title} ${f.regulator} ${f.clause} ${f.owner} ${f.code}`.toLowerCase().includes(query.toLowerCase()))
  const current = list.find(f => f.id === selected) || list[0]
  const locked = current ? current.status !== 'Pending review' : true
  const busy = review.isPending || updateAction.isPending
  const switchTab = next => { setTab(next); setQuery(''); setSelected(null); setComment(''); setCommentError(false) }
  const select = id => { setSelected(id); setComment(''); setCommentError(false) }

  const edit = current ? edits[current.id] || {} : {}
  const actionText = edit.action ?? current?.action ?? ''
  const draftText = edit.draftText ?? current?.draftText ?? ''
  const patch = changes => setEdits(all => ({ ...all, [current.id]: { ...all[current.id], ...changes } }))
  const changedFields = () => ({
    actionText: edit.action !== undefined && edit.action !== current.action ? edit.action : undefined,
    draftText: edit.draftText !== undefined && edit.draftText !== current.draftText ? edit.draftText : undefined,
  })
  const clearEdits = id => setEdits(all => { const next = { ...all }; delete next[id]; return next })

  const decide = decision => {
    if (decision === 'rejected' && !comment.trim()) {
      setCommentError(true)
      commentRef.current?.focus()
      return
    }
    const finding = current
    review.mutate({ id: finding.id, actor: user.name, decision, comment: comment.trim() || null, ...changedFields() }, {
      onSuccess: () => {
        clearEdits(finding.id)
        notify(decision === 'approved'
          ? (finding.actionCode ? `Approved and assigned to ${finding.owner}.` : 'Approved. No remediation action is needed.')
          : 'Finding rejected. The decision was added to the audit trail.')
        const next = pending.find(f => f.id !== finding.id)
        setSelected(next ? next.id : null)
        setComment('')
        setCommentError(false)
      },
      onError: error => notify(error.message, 'error'),
    })
  }

  const saveEdits = () => {
    const changes = changedFields()
    if (changes.actionText === undefined && changes.draftText === undefined) { notify('There are no edits to save.', 'info'); return }
    const finding = current
    review.mutate({ id: finding.id, actor: user.name, comment: comment.trim() || null, ...changes }, {
      onSuccess: () => { clearEdits(finding.id); notify('Draft edits saved and recorded in the audit trail.') },
      onError: error => notify(error.message, 'error'),
    })
  }

  const updatePrimaryAction = (changes, message) => {
    if (!current.actionCode) { notify('This finding has no remediation action to update.', 'info'); return }
    updateAction.mutate({ code: current.actionCode, actor: user.name, ...changes }, {
      onSuccess: () => notify(message),
      onError: error => notify(error.message, 'error'),
    })
  }

  const reassign = name => {
    const owner = owners.find(o => o.name === name)
    if (!owner || owner.id === current.ownerId) return
    updatePrimaryAction({ ownerId: owner.id }, `Action reassigned to ${name}.`)
  }

  const changeDate = iso => {
    if (!iso || iso === current.dueIso) return
    updatePrimaryAction({ dueDate: iso }, 'Target date updated.')
  }

  const ownerOptions = current && !owners.some(o => o.name === current.owner)
    ? [{ name: current.owner, role: 'Not in the company graph' }, ...owners]
    : owners

  return <>
    <Topbar title="Review queue" subtitle={`${pending.length} AI finding${pending.length === 1 ? '' : 's'} require${pending.length === 1 ? 's' : ''} officer sign-off.`} action={<Badge tone="info"><Icon name="sparkle" size={13}/> AI proposes · You decide</Badge>}/>
    {!isReady(queries) ? <div className="page-content"><LoadState queries={queries} label="Loading the review queue…"/></div> : <div className="review-layout">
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
              ? <><span><Icon name="clock" size={13}/> {timeLeft(f.days)}</span><span>{f.coverage}</span></>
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
        <div className="detail-title"><div><div><Badge tone={current.severity.toLowerCase()}>{current.severity}</Badge><Badge>{current.coverage}</Badge><Badge>{current.code}</Badge></div><h2>{current.title}</h2><p>{current.regulator} · {current.circular} · {current.clause}</p></div><span className="score"><b>{current.confidence}%</b><small>AI confidence</small></span></div>
        <div className="three-pane">
          <section>
            <div className="section-label"><span>01</span> SOURCE OBLIGATION</div>
            <div className="source-card"><div><span className={`reg-logo ${current.regulator.toLowerCase()}`}>{current.regulator.slice(0, 2)}</span><div><b title={current.circular}>{current.circular}</b><small>{current.clause}</small></div></div><blockquote>“{current.quote}”</blockquote><button className="text-btn" onClick={() => downloadCsv(`source-${current.code}.csv`, [['Regulation', 'Reference', 'Clause', 'Verbatim quote'], [current.circular, current.circularNo, current.clause, current.quote]])}><Icon name="external" size={14}/> Download source extract</button></div>
            <div className="pane-facts">
              <div><small>Issuer</small><b title={current.issuer}>{current.issuer}</b></div>
              <div><small>Reference</small><b title={current.circularNo}>{current.circularNo}</b></div>
              <div><small>Clause</small><b>{current.clause}</b></div>
              <div><small>Severity</small><b>{current.severity}</b></div>
              <div><small>Due date</small><b>{current.due || '—'}</b></div>
              <div><small>Time left</small><b>{timeLeft(current.days)}</b></div>
            </div>
            <h4>Plain-language summary</h4><p>{current.summary}</p>
            <div className="pane-foot"><span><Icon name={current.quoteVerified ? 'badgeCheck' : 'alert'} size={14}/> {current.quoteVerified ? 'Quote matched word for word in the original publication' : 'Quote could not be matched exactly; check the source'}</span></div>
          </section>
          <section>
            <div className="section-label"><span>02</span> INTERNAL MAPPING</div>
            <div className="map-item"><span className="map-icon"><Icon name="book"/></span><div><small>POLICY SECTION</small><b>{current.policy}</b><p>{current.policyPath || 'No approved policy section covers this obligation'}</p></div><Badge tone={current.coverage === 'Covered' ? 'success' : 'warning'}>{current.coverage}</Badge></div>
            <div className="map-line"/>
            <div className="map-item"><span className="map-icon"><Icon name="shield"/></span><div><small>CONTROL</small><b>{current.control}</b><p>{current.controlStatus ? `Control status: ${current.controlStatus}` : 'A new control may be required'}</p></div></div>
            <h4>Coverage</h4>
            <div className="coverage-track" aria-label={`Coverage: ${current.coverage}`}>{['Gap', 'Partial', 'Covered'].map(level => <span key={level} className={`${level.toLowerCase()} ${current.coverage === level ? 'on' : ''}`}>{level}</span>)}</div>
            <h4>Impacted systems</h4><div className="tag-list">{current.systems.length ? current.systems.map(s => <Badge key={s}>{s}</Badge>) : <small>No systems identified</small>}</div>
            <h4>AI rationale</h4><p>{current.rationale}</p>
            {current.missing.length > 0 && <><h4>What is missing</h4><ul className="missing-list">{current.missing.map(m => <li key={m}>{m}</li>)}</ul></>}
            {current.evidence.length > 0 && <><h4>Evidence checked</h4><ul className="evidence-list">{current.evidence.map((e, i) => <li key={`${e.node_id}-${i}`}><b>{e.node_id}</b> <Badge tone={e.stance === 'contradicts' ? 'critical' : e.stance === 'supports' ? 'success' : 'warning'}>{STANCE_LABELS[e.stance] || e.stance}</Badge><q>{e.value}</q></li>)}</ul></>}
            <div className="pane-foot"><span>AI confidence</span><div className="confidence-bar"><i style={{ width: `${current.confidence}%` }}/></div><b>{current.confidence}%</b></div>
          </section>
          <section>
            <div className="section-label"><span>03</span> PROPOSED ACTION</div>
            <label htmlFor="owner-select">Responsible owner</label>
            <OwnerSelect id="owner-select" value={current.owner} options={ownerOptions} disabled={locked || busy || !current.actionCode} onChange={reassign}/>
            <label htmlFor="action-plan">Action plan</label>
            <textarea id="action-plan" value={actionText} readOnly={locked} onChange={e => patch({ action: e.target.value })}/>
            {current.draft || draftText
              ? <div className="draft-box">
                <div className="draft-head"><span><Icon name="sparkle" size={12}/> Drafted policy update</span><small>{current.draft?.section || current.policy}</small></div>
                {current.draft && <p className="draft-current"><b>Current wording:</b> {current.draft.before}</p>}
                <label htmlFor="policy-draft">Proposed wording</label>
                <textarea id="policy-draft" value={draftText} readOnly={locked} onChange={e => patch({ draftText: e.target.value })}/>
                {current.draft?.note && <small className="draft-note">{current.draft.note}</small>}
              </div>
              : <div className="draft-box"><div className="draft-head"><span><Icon name="sparkle" size={12}/> Drafted policy update</span></div><p className="draft-current">{current.coverage === 'Covered' ? 'The existing policy already covers this obligation, so no wording change was drafted.' : 'No policy wording change was drafted for this finding.'}</p></div>}
            <label htmlFor="officer-comment">Officer comment</label>
            <textarea id="officer-comment" ref={commentRef} className={`comment ${commentError ? 'invalid' : ''}`} placeholder={locked ? 'No comment recorded' : 'Required when rejecting a finding...'} value={locked ? current.reviewerComment || '' : comment} readOnly={locked} onChange={e => { setComment(e.target.value); if (e.target.value.trim()) setCommentError(false) }}/>
            {commentError && <div className="field-error" role="alert"><Icon name="alert" size={12}/> Add an officer comment before rejecting this finding.</div>}
            <div className="date-row pane-end">
              <span><small>Target date</small><input type="date" className="date-input" value={current.dueIso || ''} min={todayIso()} disabled={locked || busy || !current.actionCode} onChange={e => changeDate(e.target.value)} aria-label="Target date"/></span>
              <span><small>Target policy</small><b>{current.policy.split(' · ')[0]}</b></span>
            </div>
          </section>
        </div>
        {!locked ? <div className="decision-bar"><span><Icon name="shield" size={16}/> Your decision will be recorded in the immutable audit trail.</span><div><button className="danger-outline" disabled={busy} onClick={() => decide('rejected')}>Reject</button><button className="secondary" disabled={busy} onClick={saveEdits}><Icon name="save" size={15}/> Save edits</button><button className="primary" disabled={busy} onClick={() => decide('approved')}><Icon name="check" size={16}/> {current.actionCode ? 'Approve & assign' : 'Approve'}</button></div></div> :
          <div className={`decision-bar decided ${current.decision === 'Rejected' ? 'rejected' : ''}`}><span><Icon name={current.decision === 'Rejected' ? 'ban' : 'check'}/> {current.decision === 'Rejected' ? 'This finding was rejected' : current.actionCode ? `Approved and assigned to ${current.owner}` : 'Approved'}{current.reviewedBy ? ` by ${current.reviewedBy}` : ''}{current.edited && current.decision !== 'Rejected' ? ' with edits' : ''}.</span></div>}
      </div> : <div className="review-detail"><div className="placeholder-panel">
        <span className={`icon-box ${tab === 'pending' ? 'success' : ''}`}><Icon name={tab === 'pending' ? 'circleCheck' : 'history'} size={22}/></span>
        <h2>{tab === 'pending' ? 'You’re all caught up' : 'No reviewed findings'}</h2>
        <p>{tab === 'pending' ? 'Every AI finding has been signed off. Switch to the Reviewed tab to revisit past decisions.' : 'Decisions you make in the Pending tab will be listed here with their outcome.'}</p>
        <button className="secondary" onClick={() => switchTab(tab === 'pending' ? 'reviewed' : 'pending')}>{tab === 'pending' ? 'View reviewed findings' : 'Back to pending'}</button>
      </div></div>}
    </div>}
  </>
}
