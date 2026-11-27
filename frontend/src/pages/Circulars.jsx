import { useState } from 'react'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import { useApp } from '../context/AppContext'
import { downloadCsv } from '../utils/downloadCsv'
import { useEscape } from '../utils/hooks'

function DetailModal({ circular, findings, onClose, onReview }) {
  useEscape(onClose)
  const related = findings.filter(f => f.regulator === circular.reg)
  const exportRows = related.length
    ? related.map(f => [circular.title, circular.no, f.clause, f.title, f.severity, f.coverage, f.due])
    : [[circular.title, circular.no, '', `${circular.obligations} obligations extracted`, '', '', '']]
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="modal detail-modal" role="dialog" aria-modal="true" aria-label={circular.title}>
    <div className="modal-head"><div><Badge tone="info">{circular.reg}</Badge><h2>{circular.title}</h2><p>{circular.no} · Published {circular.date}</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
    <div className="detail-summary"><section><b>{circular.obligations}</b><span>Obligations</span></section><section><b>{circular.gaps}</b><span>Potential gaps</span></section><section><b>94%</b><span>Extraction confidence</span></section></div>
    <div className="document-preview"><Icon name="file" size={26}/><div><b>Source document verified</b><p>Clause text was extracted and checked against the original publication. All citations remain linked to source pages.</p></div></div>
    {related.length > 0 && <div className="related-list"><h4>Findings from this regulator</h4>{related.map(f => <button key={f.id} onClick={() => onReview(f.id)}><span className={`severity-dot ${f.severity.toLowerCase()}`}/><span><b>{f.title}</b><small>{f.clause} · {f.status === 'Pending review' ? 'Pending review' : f.decision || f.status}</small></span><Icon name="chevron" size={14}/></button>)}</div>}
    <div className="modal-actions"><button className="secondary" onClick={() => downloadCsv(`${circular.reg}-obligations.csv`, [['Regulation','Reference','Clause','Obligation','Severity','Coverage','Due'], ...exportRows])}><Icon name="download" size={15}/> Export obligations</button><button className="primary" onClick={onClose}>Close</button></div>
  </div></div>
}

export default function Circulars() {
  const { circulars, findings, openFinding, openUpload } = useApp()
  const [query, setQuery] = useState('')
  const [regulator, setRegulator] = useState('All')
  const [selected, setSelected] = useState(null)
  const shown = circulars.filter(c => (regulator === 'All' || c.reg === regulator) && `${c.title} ${c.reg} ${c.no}`.toLowerCase().includes(query.toLowerCase()))
  return <>
    <Topbar title="Regulations" subtitle="Monitor and analyze regulatory publications." action={<button className="primary" onClick={openUpload}><Icon name="plus" size={16}/> Add regulation</button>}/>
    <div className="page-content">
      <div className="toolbar"><div className="search-box"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search circulars, regulators, or clauses..."/></div><div className="select-button"><Icon name="filter" size={16}/><select value={regulator} onChange={e => setRegulator(e.target.value)} aria-label="Filter by regulator"><option>All</option><option>RBI</option><option>MeitY</option><option>SEBI</option><option>IRDAI</option></select></div><span className="result-count">{shown.length} document{shown.length === 1 ? '' : 's'}</span></div>
      <div className="table-panel">
        <div className="table-head regulations"><span>REGULATION</span><span>PUBLISHED</span><span>ANALYSIS</span><span>STATUS</span><span></span></div>
        {shown.map(c => <div className="table-row regulations clickable" key={c.no} onClick={() => setSelected(c)}>
          <div className="doc-title"><span className={`reg-logo ${c.reg.toLowerCase()}`}>{c.reg.slice(0, 2)}</span><span><b>{c.title}</b><small>{c.reg} · {c.no}</small></span></div>
          <span>{c.date}</span>
          <div><b>{c.obligations} obligations</b><small>{c.gaps} potential gaps</small></div>
          <Badge tone="success"><i/> {c.status}</Badge>
          <button className="icon-button small" onClick={e => { e.stopPropagation(); setSelected(c) }} title="View regulation" aria-label={`View ${c.title}`}><Icon name="chevron"/></button>
        </div>)}
        {!shown.length && <div className="empty"><span className="icon-box"><Icon name="search"/></span><b>No regulations found</b><p>Try a different search or regulator filter.</p></div>}
      </div>
    </div>
    {selected && <DetailModal circular={selected} findings={findings} onClose={() => setSelected(null)} onReview={id => { setSelected(null); openFinding(id) }}/>}
  </>
}
