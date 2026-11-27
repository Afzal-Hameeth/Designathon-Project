import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { useEscape, formatSize } from '../utils/hooks'

const MAX_BYTES = 25 * 1024 * 1024
const ACCEPTED = ['pdf', 'docx', 'csv', 'xlsx']

export default function UploadModal({ close, admin = false, onDone }) {
  const input = useRef(null)
  const timers = useRef([])
  const [file, setFile] = useState(null)
  const [stage, setStage] = useState(0)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [docType, setDocType] = useState('Policy handbook')
  const [regulator, setRegulator] = useState('RBI')

  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])
  const cancel = () => { timers.current.forEach(window.clearTimeout); close() }
  useEscape(cancel)

  const choose = picked => {
    if (!picked) return
    const extension = picked.name.split('.').pop().toLowerCase()
    if (!ACCEPTED.includes(extension)) { setFile(null); setError('Unsupported file type. Upload a PDF, DOCX, CSV, or XLSX file.'); return }
    if (picked.size > MAX_BYTES) { setFile(null); setError('This file is larger than 25 MB. Choose a smaller file.'); return }
    setError('')
    setFile(picked)
  }

  const process = () => {
    setStage(1)
    timers.current.push(window.setTimeout(() => setStage(2), 700))
    timers.current.push(window.setTimeout(() => { setStage(3); if (onDone) onDone(file, admin ? { type: docType } : { regulator }) }, 1500))
  }

  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && cancel()}>
    <div className="modal" role="dialog" aria-modal="true" aria-label={admin ? 'Add knowledge source' : 'Add regulation'}>
      <div className="modal-head"><div><h2>{admin ? 'Add knowledge source' : 'Add regulation'}</h2><p>{admin ? 'Upload internal policy, control, or system documents.' : 'Upload a circular for AI-powered obligation analysis.'}</p></div><button className="icon-button" onClick={cancel} aria-label="Close"><Icon name="close"/></button></div>
      {stage < 3 ? <>
        <div
          className={`dropzone ${file ? 'has-file' : ''} ${dragging ? 'dragging' : ''} ${error ? 'has-error' : ''}`}
          onClick={() => stage === 0 && input.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); if (stage === 0) choose(e.dataTransfer.files?.[0]) }}
        >
          <input ref={input} type="file" accept=".pdf,.docx,.csv,.xlsx" hidden onChange={e => { choose(e.target.files?.[0]); e.target.value = '' }}/>
          <span className="upload-icon"><Icon name={file ? 'file' : 'upload'} size={23}/></span>
          {file ? <><b>{file.name}</b><p>{formatSize(file.size)} · Ready to process</p></> : <><b>{dragging ? 'Release to upload' : 'Drop a file here, or click to browse'}</b><p>PDF, DOCX, CSV, or XLSX · Maximum 25 MB</p></>}
        </div>
        {error && <div className="field-error" role="alert"><Icon name="alert" size={13}/> {error}</div>}
        {admin
          ? <><label htmlFor="doc-type">Document type</label><select id="doc-type" value={docType} onChange={e => setDocType(e.target.value)} disabled={stage > 0}><option>Policy handbook</option><option>Control register</option><option>System inventory</option><option>Standard operating procedure</option></select></>
          : <><label htmlFor="regulator">Regulator</label><select id="regulator" value={regulator} onChange={e => setRegulator(e.target.value)} disabled={stage > 0}><option>RBI</option><option>SEBI</option><option>IRDAI</option><option>MeitY</option></select></>}
        {stage > 0 && <div className="processing"><div><span>Extracting text</span><Icon name="check" size={15}/></div><div><span>Detecting clauses and sections</span>{stage > 1 ? <Icon name="check" size={15}/> : <i/>}</div><div><span>Generating vector index</span>{stage > 1 ? <i/> : <small>Waiting</small>}</div></div>}
        <div className="modal-actions"><button className="secondary" onClick={cancel}>Cancel</button><button className="primary" disabled={!file || stage > 0} onClick={process}>{stage ? 'Processing…' : admin ? 'Upload & index' : 'Analyze regulation'}</button></div>
      </> : <div className="upload-success"><span className="icon-box success"><Icon name="check" size={24}/></span><h3>Document processed</h3><p>{admin ? 'The knowledge source has been indexed and is ready for review.' : 'Obligations and potential gaps are ready for officer review.'}</p><button className="primary" onClick={close}>Done</button></div>}
    </div>
  </div>
}
