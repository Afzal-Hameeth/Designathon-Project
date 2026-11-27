import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import Portal from '../components/Portal'
import { useApp } from '../context/AppContext'
import { useEscape } from '../utils/hooks'
import { useGraphSummary } from '../hooks/useGraphSummary'
import { useSyncGraph } from '../hooks/useSyncGraph'

const count = (summary, label) => summary?.nodes?.[label] ?? 0

function GraphModal({ summary, onClose, onSynced, onFailed }) {
  const sync = useSyncGraph()
  useEscape(onClose)
  const run = () => sync.mutate(undefined, { onSuccess: onSynced, onError: onFailed })
  return <Portal><div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="modal graph-modal" role="dialog" aria-modal="true" aria-label="Organization knowledge graph">
    <div className="modal-head"><div><h2>Organization knowledge graph</h2><p>Neo4j · {summary ? `${summary.total_nodes} nodes · ${summary.total_relationships} relationships` : 'Loading…'}</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
    <div className="network-map"><span className="node center">Policies</span><span className="node n1">Controls</span><span className="node n2">Systems</span><span className="node n3">Owners</span><span className="node n4">Domains</span><i/><i/><i/><i/></div>
    <div className="graph-legend"><Badge tone="info">{count(summary, 'Policy')} policies · {count(summary, 'PolicySection')} sections</Badge><Badge tone="success">{count(summary, 'Control')} controls</Badge><Badge>{count(summary, 'System')} systems</Badge><Badge>{count(summary, 'Owner')} owners</Badge></div>
    <div className="modal-actions"><button className="secondary" onClick={onClose}>Close</button><button className="primary" onClick={run} disabled={sync.isPending}><Icon name="refresh" size={15}/> {sync.isPending ? 'Synchronizing…' : 'Synchronize graph'}</button></div>
  </div></div></Portal>
}

function SourceModal({ doc, onClose, onRemove, onReindex }) {
  useEscape(onClose)
  const [confirming, setConfirming] = useState(false)
  return <Portal><div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="modal" role="dialog" aria-modal="true" aria-label={doc.name}>
    <div className="modal-head"><div><Badge tone={doc.status === 'Indexed' ? 'success' : 'warning'}>{doc.status}</Badge><h2>{doc.name}</h2><p>{doc.type} · {doc.owner}</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
    <div className="detail-summary"><section><b>{doc.chunks}</b><span>Indexed sections</span></section><section><b>384</b><span>Vector dimensions</span></section><section><b>{doc.updated}</b><span>Last updated</span></section></div>
    {confirming
      ? <div className="confirm-box"><Icon name="alert" size={16}/><span>Remove <b>{doc.name}</b> and its embeddings? This can’t be undone.</span></div>
      : null}
    <div className="modal-actions">
      {confirming
        ? <><button className="secondary" onClick={() => setConfirming(false)}>Keep source</button><button className="primary danger" onClick={onRemove}><Icon name="trash" size={15}/> Yes, remove</button></>
        : <><button className="danger-outline" onClick={() => setConfirming(true)}><Icon name="trash" size={15}/> Remove</button><button className="secondary" onClick={onReindex}><Icon name="refresh" size={15}/> Re-index</button><button className="primary" onClick={onClose}>Done</button></>}
    </div>
  </div></div></Portal>
}

export default function AdminSources() {
  const { docs, setDocs, openUpload, notify, addAudit } = useApp()
  const graphQuery = useGraphSummary()
  const summary = graphQuery.data
  const [query, setQuery] = useState('')
  const [type, setType] = useState('All')
  const [selectedName, setSelectedName] = useState(null)
  const [graph, setGraph] = useState(false)
  const timers = useRef([])
  useEffect(() => { const list = timers.current; return () => list.forEach(window.clearTimeout) }, [])

  const selected = docs.find(d => d.name === selectedName) || null
  const shown = docs.filter(d => (type === 'All' || d.type === type) && `${d.name} ${d.owner}`.toLowerCase().includes(query.toLowerCase()))
  const sections = docs.reduce((sum, d) => sum + d.chunks, 0)
  const needsReview = docs.filter(d => d.status === 'Needs review').length

  const setStatus = (name, status, extra = {}) => setDocs(list => list.map(d => d.name === name ? { ...d, status, ...extra } : d))

  const reindex = doc => {
    setSelectedName(null)
    setStatus(doc.name, 'Indexing…')
    timers.current.push(window.setTimeout(() => {
      setStatus(doc.name, 'Indexed', { updated: 'Just now' })
      addAudit('Re-indexed knowledge source', doc.name, `${doc.chunks} sections re-embedded · 384 dimensions`)
      notify(`${doc.name} was re-indexed.`)
    }, 1400))
  }

  const remove = doc => {
    setSelectedName(null)
    setDocs(list => list.filter(d => d.name !== doc.name))
    addAudit('Removed knowledge source', doc.name, `${doc.chunks} sections removed from the vector index`)
    notify(`${doc.name} was removed.`)
  }

  return <>
    <Topbar title="Knowledge sources" subtitle="Manage the internal documents that ground Aegis analysis." action={<button className="primary" onClick={openUpload}><Icon name="plus" size={16}/> Add source</button>}/>
    <div className="page-content">
      <div className="admin-summary">
        <section><span className="metric-icon purple"><Icon name="book"/></span><div><b>{docs.length}</b><small>Knowledge sources</small></div></section>
        <section><span className="metric-icon green"><Icon name="database"/></span><div><b>{sections}</b><small>Indexed sections</small></div></section>
        <section><span className="metric-icon amber"><Icon name="alert"/></span><div><b>{needsReview}</b><small>Needs review</small></div></section>
        <section><span className="metric-icon purple"><Icon name="link"/></span><div><b>{summary ? summary.total_relationships : '—'}</b><small>Graph relationships</small></div></section>
      </div>
      <div className="admin-callout"><div className="graph-visual"><i/><i/><i/><i/><i/></div><div><Badge tone="info">KNOWLEDGE GRAPH</Badge>
        {graphQuery.isError
          ? <><h2>The knowledge graph is unreachable</h2><p>{graphQuery.error.message}</p></>
          : <><h2>{summary ? 'Your organization model is loaded' : 'Loading the organization model…'}</h2><p>{summary ? `${count(summary, 'Policy')} policies with ${count(summary, 'PolicySection')} sections, ${count(summary, 'Control')} controls, ${count(summary, 'System')} systems and ${count(summary, 'Owner')} owners are linked across ${summary.total_relationships} relationships in Neo4j.` : 'Reading node and relationship counts from Neo4j.'}</p></>}
      </div><button className="secondary" onClick={() => setGraph(true)}><Icon name="network" size={16}/> View graph</button></div>
      <div className="toolbar"><div className="search-box"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search knowledge sources..."/></div><div className="select-button"><Icon name="filter" size={16}/><select value={type} onChange={e => setType(e.target.value)} aria-label="Filter by type"><option>All</option><option>Policy handbook</option><option>Control register</option><option>System inventory</option><option>Standard operating procedure</option></select></div><span className="result-count">{shown.length} source{shown.length === 1 ? '' : 's'}</span></div>
      <div className="table-panel">
        <div className="table-head sources"><span>DOCUMENT</span><span>OWNER</span><span>UPDATED</span><span>INDEX</span><span>STATUS</span><span></span></div>
        {shown.map(d => <div className="table-row sources clickable" key={d.name} onClick={() => setSelectedName(d.name)}><div className="doc-title"><span className="file-icon"><Icon name={d.type.includes('register') || d.type.includes('inventory') ? 'database' : 'book'}/></span><span><b>{d.name}</b><small>{d.type} · {d.size}</small></span></div><span>{d.owner}</span><span>{d.updated}</span><div><b>{d.chunks} sections</b><small>384d embeddings</small></div><Badge tone={d.status === 'Indexed' ? 'success' : d.status === 'Indexing…' ? 'info' : 'warning'}>{d.status}</Badge><button className="icon-button small" onClick={e => { e.stopPropagation(); setSelectedName(d.name) }} title="Manage source" aria-label={`Manage ${d.name}`}><Icon name="more"/></button></div>)}
        {!shown.length && <div className="empty"><span className="icon-box"><Icon name="search"/></span><b>{docs.length ? 'No matching sources' : 'No knowledge sources'}</b><p>{docs.length ? 'Try a different search or type filter.' : 'Add a source to ground Aegis analysis.'}</p></div>}
      </div>
    </div>
    {graph && <GraphModal summary={summary} onClose={() => setGraph(false)}
      onSynced={result => { setGraph(false); addAudit('Synchronized policy graph', 'Organization knowledge graph', `${result.total_nodes} nodes · ${result.total_relationships} relationships · embeddings recomputed`); notify('Knowledge graph synchronized.') }}
      onFailed={error => notify(error.message, 'error')}/>}
    {selected && <SourceModal doc={selected} onClose={() => setSelectedName(null)} onRemove={() => remove(selected)} onReindex={() => reindex(selected)}/>}
  </>
}
