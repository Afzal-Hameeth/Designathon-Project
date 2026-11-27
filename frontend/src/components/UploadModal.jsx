import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { regulators, regulationTypes } from '../data/seed'
import { useEscape, formatSize } from '../utils/hooks'
import { demoTodayIso } from '../utils/dates'

const MAX_BYTES = 25 * 1024 * 1024
const ACCEPTED = ['pdf', 'docx', 'csv', 'xlsx']

// Upload dialog. `mode` is either 'source' (an internal knowledge source, admin only)
// or 'regulation' (a regulatory publication shown in the Regulations list).
export default function UploadModal({ close, mode = 'source', onDone }) {
  const regulation = mode === 'regulation'
  const input = useRef(null)
  const timers = useRef([])
  const [file, setFile] = useState(null)
  const [stage, setStage] = useState(0)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [docType, setDocType] = useState('Policy handbook')
  const [regulator, setRegulator] = useState('RBI')
  const [regType, setRegType] = useState('Circular')
  const [reference, setReference] = useState('')
  const [published, setPublished] = useState(demoTodayIso())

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
    if (regulation && !published) { setError('Choose the date the regulator published this document.'); return }
    setStage(1)
    timers.current.push(window.setTimeout(() => setStage(2), 700))
    timers.current.push(window.setTimeout(() => {
      setStage(3)
      if (onDone) onDone(file, regulation
        ? { mode, regulator, docType: regType, reference: reference.trim(), published }
        : { mode, type: docType })
    }, 1500))
  }

  const locked = stage > 0
  const title = regulation ? 'Add regulation' : 'Add knowledge source'

  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && cancel()}>
    <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-head"><div><h2>{title}</h2><p>{regulation ? 'Upload a regulatory publication to analyze its obligations.' : 'Upload internal policy, control, or system documents.'}</p></div><button className="icon-button" onClick={cancel} aria-label="Close"><Icon name="close"/></button></div>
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
        {regulation
          ? <div className="up-grid">
            <div className="up-field"><label htmlFor="regulator">Source (regulator)</label><select id="regulator" value={regulator} onChange={e => setRegulator(e.target.value)} disabled={locked}>{Object.entries(regulators).map(([short, full]) => <option key={short} value={short}>{short} — {full}</option>)}</select></div>
            <div className="up-field"><label htmlFor="reg-type">Document type</label><select id="reg-type" value={regType} onChange={e => setRegType(e.target.value)} disabled={locked}>{regulationTypes.map(t => <option key={t}>{t}</option>)}</select></div>
            <div className="up-field"><label htmlFor="reg-ref">Reference number <em>(optional)</em></label><input id="reg-ref" value={reference} onChange={e => setReference(e.target.value)} placeholder="e.g. RBI/2025-26/42" disabled={locked}/></div>
            <div className="up-field"><label htmlFor="reg-date">Published on</label><input id="reg-date" type="date" value={published} max={demoTodayIso()} onChange={e => { setPublished(e.target.value); setError('') }} disabled={locked}/></div>
          </div>
          : <><label htmlFor="doc-type" className="up-label">Document type</label><select id="doc-type" value={docType} onChange={e => setDocType(e.target.value)} disabled={locked}><option>Policy handbook</option><option>Control register</option><option>System inventory</option><option>Standard operating procedure</option></select></>}
        {stage > 0 && <div className="processing"><div><span>Extracting text</span><Icon name="check" size={15}/></div><div><span>Detecting clauses and sections</span>{stage > 1 ? <Icon name="check" size={15}/> : <i/>}</div><div><span>{regulation ? 'Extracting obligations' : 'Generating vector index'}</span>{stage > 1 ? <i/> : <small>Waiting</small>}</div></div>}
        <div className="modal-actions"><button className="secondary" onClick={cancel}>Cancel</button><button className="primary" disabled={!file || locked} onClick={process}>{locked ? 'Processing…' : regulation ? 'Analyze regulation' : 'Upload & index'}</button></div>
      </> : <div className="upload-success"><span className="icon-box success"><Icon name="check" size={24}/></span><h3>Document processed</h3><p>{regulation ? 'Obligations and potential gaps are now in the Regulations list.' : 'The knowledge source has been indexed and is ready for review.'}</p><button className="primary" onClick={close}>Done</button></div>}
    </div>
  </div>
}
