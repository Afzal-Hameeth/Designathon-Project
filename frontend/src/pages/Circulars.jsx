import Icon from '../components/Icon'
import Topbar from '../components/Topbar'
import RegulationBrowser from '../components/RegulationBrowser'
import { useApp } from '../context/AppContext'
import { regulators } from '../data/seed'
import { downloadCsv } from '../utils/downloadCsv'

// Officers and administrators can add regulations; only administrators can remove them.
export default function Circulars() {
  const { circulars, openFinding, openUpload } = useApp()
  const exportRegister = () => downloadCsv('aegis-regulations.csv', [
    ['Regulation', 'Source', 'Reference', 'Type', 'Published', 'Added to Aegis', 'Obligations', 'Potential gaps', 'Status'],
    ...circulars.map(c => [c.title, regulators[c.reg] || c.reg, c.no, c.type, c.date, c.added, c.obligations, c.gaps, c.status]),
  ])

  return <>
    <Topbar title="Regulations" subtitle="Regulatory publications and the obligations Aegis extracted from them." action={<><button className="secondary" onClick={exportRegister}><Icon name="download" size={16}/> Export register</button><button className="primary" onClick={() => openUpload('regulation')}><Icon name="plus" size={16}/> Add regulation</button></>}/>
    <div className="page-content">
      <RegulationBrowser circulars={circulars} onReview={openFinding} emptyHint="Add a regulation to start the analysis."/>
    </div>
  </>
}
