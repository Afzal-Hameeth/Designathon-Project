import Icon from '../components/Icon'
import Topbar from '../components/Topbar'
import RegulationBrowser from '../components/RegulationBrowser'
import { useApp } from '../context/AppContext'

// Administrators upload regulations here, sync them from regulator websites and can remove them. Officers only read them.
export default function AdminRegulations() {
  const { circulars, setCirculars, findings, setFindings, openUpload, addAudit, notify, feed, syncFeed } = useApp()
  const waiting = feed.reduce((sum, site) => sum + site.items.length, 0)

  // Removing a regulation also withdraws findings still waiting in the review queue.
  // Anything an officer already approved or rejected stays on record.
  const remove = circular => {
    const withdrawn = findings.filter(f => f.circularNo === circular.no && f.status === 'Pending review').length
    setCirculars(list => list.filter(c => c.no !== circular.no))
    setFindings(list => list.filter(f => !(f.circularNo === circular.no && f.status === 'Pending review')))
    addAudit('Removed regulation', circular.title, `${circular.reg} · ${circular.no} · ${circular.obligations} obligations withdrawn · ${withdrawn} pending finding${withdrawn === 1 ? '' : 's'} removed`)
    notify(`${circular.title} was removed.`)
  }

  return <>
    <Topbar title="Regulations" subtitle="Upload and maintain the regulatory publications that Aegis analyzes for officers." action={<button className="primary" onClick={() => openUpload('regulation')}><Icon name="plus" size={16}/> Add regulation</button>}/>
    <div className="page-content">
      <section className="panel feed-panel">
        <div className="panel-head">
          <div><h2>Regulator websites</h2><p>New publications are fetched, analyzed and added to the register.</p></div>
          <button className="secondary" onClick={() => syncFeed(null)} disabled={!waiting}><Icon name="refresh" size={15}/> Sync all</button>
        </div>
        <div className="feed-grid">{feed.map(site => <div className="feed-card" key={site.reg}>
          <div className="feed-top"><span className={`reg-logo ${site.reg.toLowerCase()}`}>{site.reg.slice(0, 2)}</span><div><b>{site.reg}</b><small><Icon name="globe" size={11}/> {site.site}</small></div></div>
          <div className="feed-meta"><span>Last checked</span><b>{site.checked}</b></div>
          <div className="feed-meta"><span>New publications</span><b className={site.items.length ? 'new' : ''}>{site.items.length}</b></div>
          <ul className="feed-items">{site.items.map(item => <li key={item.no}>{item.title}</li>)}</ul>
          <button className="secondary feed-sync" onClick={() => syncFeed(site.reg)} disabled={!site.items.length}>{site.items.length ? 'Sync now' : 'Up to date'}</button>
        </div>)}</div>
      </section>
      <RegulationBrowser circulars={circulars} canManage onRemove={remove} emptyHint="Add a regulation to start the analysis."/>
    </div>
  </>
}
