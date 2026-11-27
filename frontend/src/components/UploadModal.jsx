import Icon from './Icon'
import Portal from './Portal'
import RegulationUpload from './upload/RegulationUpload'
import SourceUpload from './upload/SourceUpload'
import { useEscape } from '../utils/hooks'

// Upload dialog. `mode` is either 'source' (an internal knowledge source, admin only)
// or 'regulation' (a regulatory publication analysed by the backend).
export default function UploadModal({ close, mode = 'source', onSourceAdded }) {
  const regulation = mode === 'regulation'
  useEscape(close)
  const title = regulation ? 'Add regulation' : 'Add knowledge source'

  return <Portal><div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && close()}>
    <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-head"><div><h2>{title}</h2><p>{regulation ? 'Upload a regulatory publication to analyze its obligations.' : 'Upload internal policy, control, or system documents.'}</p></div><button className="icon-button" onClick={close} aria-label="Close"><Icon name="close"/></button></div>
      {regulation ? <RegulationUpload close={close}/> : <SourceUpload close={close} onAdded={onSourceAdded}/>}
    </div>
  </div></Portal>
}
