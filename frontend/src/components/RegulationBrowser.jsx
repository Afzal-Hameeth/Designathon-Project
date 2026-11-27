import { useState } from 'react'
import Icon from './Icon'
import Badge from './Badge'
import RegulationModal from './RegulationModal'
import { regulators } from '../data/seed'

const SOURCES = Object.keys(regulators)

// The regulation register: summary, source filters, and a column-per-fact table.
// `canManage` is true for administrators, who can also remove a regulation from the modal.
export default function RegulationBrowser({ circulars, canManage = false, onRemove, onReview, emptyHint }) {
  const [query, setQuery] = useState('')
  const [source, setSource] = useState('All')
  const [selectedNo, setSelectedNo] = useState(null)

  const countFor = reg => circulars.filter(c => c.reg === reg).length
  const shown = circulars.filter(c => (source === 'All' || c.reg === source) && `${c.title} ${c.reg} ${c.no} ${c.type} ${regulators[c.reg] || ''}`.toLowerCase().includes(query.toLowerCase()))
  const selected = circulars.find(c => c.no === selectedNo) || null
  const obligations = circulars.reduce((sum, c) => sum + c.obligations, 0)
  const gaps = circulars.reduce((sum, c) => sum + c.gaps, 0)

  return <>
    <div className="admin-summary">
      <section><span className="metric-icon purple"><Icon name="file"/></span><div><b>{circulars.length}</b><small>Regulations</small></div></section>
      <section><span className="metric-icon green"><Icon name="landmark"/></span><div><b>{new Set(circulars.map(c => c.reg)).size}</b><small>Regulators</small></div></section>
      <section><span className="metric-icon purple"><Icon name="scan"/></span><div><b>{obligations}</b><small>Obligations extracted</small></div></section>
      <section><span className="metric-icon amber"><Icon name="alert"/></span><div><b>{gaps}</b><small>Potential gaps</small></div></section>
    </div>

    <div className="toolbar">
      <div className="search-box"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by title, regulator, or reference..."/></div>
      <div className="source-chips" role="tablist" aria-label="Filter by source">
        {['All', ...SOURCES].map(name => <button key={name} role="tab" aria-selected={source === name} className={source === name ? 'active' : ''} onClick={() => setSource(name)}>{name}<span>{name === 'All' ? circulars.length : countFor(name)}</span></button>)}
      </div>
      <span className="result-count">{shown.length} of {circulars.length}</span>
    </div>

    <div className="table-panel">
      <div className="table-head regs"><span>REGULATION</span><span>SOURCE</span><span>PUBLISHED</span><span>ADDED TO AEGIS</span><span>ANALYSIS</span><span>STATUS</span><span></span></div>
      {shown.map(c => <div className="table-row regs clickable" key={c.no} onClick={() => setSelectedNo(c.no)}>
        <div className="reg-title"><b>{c.title}</b><small>{c.type || 'Circular'} · {c.no}</small></div>
        <div className="doc-title"><span className={`reg-logo ${c.reg.toLowerCase()}`}>{c.reg.slice(0, 2)}</span><span><b>{c.reg}</b><small>{regulators[c.reg] || c.reg}</small></span></div>
        <span className="cell-date">{c.date}</span>
        <div><b>{c.added || '—'}</b><small>{c.addedBy ? `by ${c.addedBy}` : ''}</small></div>
        <div><b>{c.obligations} obligations</b><small>{c.gaps} potential gaps</small></div>
        <Badge tone="success"><i/> {c.status}</Badge>
        <button className="icon-button small" onClick={e => { e.stopPropagation(); setSelectedNo(c.no) }} title={canManage ? 'Manage regulation' : 'View regulation'} aria-label={`${canManage ? 'Manage' : 'View'} ${c.title}`}><Icon name={canManage ? 'more' : 'chevron'}/></button>
      </div>)}
      {!shown.length && <div className="empty"><span className="icon-box"><Icon name="search"/></span><b>{circulars.length ? 'No regulations found' : 'No regulations yet'}</b><p>{circulars.length ? 'Try a different search or source filter.' : emptyHint}</p></div>}
    </div>

    {selected && <RegulationModal
      circular={selected}
      onClose={() => setSelectedNo(null)}
      onReview={onReview ? id => { setSelectedNo(null); onReview(id) } : undefined}
      onRemove={canManage ? () => { setSelectedNo(null); onRemove(selected) } : undefined}
    />}
  </>
}
