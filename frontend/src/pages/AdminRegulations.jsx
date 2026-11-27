import Icon from '../components/Icon'
import Topbar from '../components/Topbar'
import RegulationBrowser from '../components/RegulationBrowser'
import { useApp } from '../context/AppContext'

// Administrators upload regulations here and can remove them. Officers only read them.
export default function AdminRegulations() {
  const { circulars, setCirculars, findings, setFindings, openUpload, addAudit, notify } = useApp()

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
      <RegulationBrowser circulars={circulars} canManage onRemove={remove} emptyHint="Add a regulation to start the analysis."/>
    </div>
  </>
}
