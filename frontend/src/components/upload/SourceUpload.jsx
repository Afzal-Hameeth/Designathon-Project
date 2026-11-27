import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon'
import Dropzone from './Dropzone'

const SOURCE_TYPES = ['Policy handbook', 'Control register', 'System inventory', 'Standard operating procedure']

// Mocked: the company graph is loaded by the backend from files, so adding a knowledge source here
// only simulates indexing and records it in the mocked source list.
export default function SourceUpload({ close, onAdded }) {
  const timers = useRef([])
  const [file, setFile] = useState(null)
  const [stage, setStage] = useState(0)
  const [error, setError] = useState('')
  const [docType, setDocType] = useState(SOURCE_TYPES[0])
  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  const process = () => {
    setStage(1)
    timers.current.push(window.setTimeout(() => setStage(2), 700))
    timers.current.push(window.setTimeout(() => { setStage(3); onAdded(file, { type: docType }) }, 1500))
  }
  const locked = stage > 0

  if (stage === 3) {
    return <div className="upload-success"><span className="icon-box success"><Icon name="check" size={24}/></span><h3>Document processed</h3><p>The knowledge source has been indexed and is ready for review.</p><button className="primary" onClick={close}>Done</button></div>
  }
  return <>
    <Dropzone file={file} onFile={picked => { setFile(picked); setError('') }} onError={message => { setFile(null); setError(message) }}
      error={error} accepted={['pdf', 'docx', 'csv', 'xlsx']} hint="PDF, DOCX, CSV, or XLSX · Maximum 25 MB" disabled={locked}/>
    {error && <div className="field-error" role="alert"><Icon name="alert" size={13}/> {error}</div>}
    <label htmlFor="doc-type" className="up-label">Document type</label>
    <select id="doc-type" value={docType} onChange={e => setDocType(e.target.value)} disabled={locked}>{SOURCE_TYPES.map(t => <option key={t}>{t}</option>)}</select>
    {locked && <div className="processing"><div><span>Extracting text</span><Icon name="check" size={15}/></div><div><span>Detecting clauses and sections</span>{stage > 1 ? <Icon name="check" size={15}/> : <i/>}</div><div><span>Generating vector index</span>{stage > 1 ? <i/> : <small>Waiting</small>}</div></div>}
    <div className="modal-actions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" disabled={!file || locked} onClick={process}>{locked ? 'Processing…' : 'Upload & index'}</button></div>
  </>
}
