import { useState } from 'react'
import Icon from '../Icon'
import Dropzone from './Dropzone'
import ProcessingSteps from './ProcessingSteps'
import { useApp } from '../../context/AppContext'
import { useUploadCircular } from '../../hooks/useUploadCircular'
import { useCircularProgress } from '../../hooks/useCircularProgress'
import { useCircular } from '../../hooks/useCircular'

// Uploads a regulatory PDF to the backend and follows its processing live. The backend reads the
// issuer, reference and dates from the document itself.
export default function RegulationUpload({ close }) {
  const { user, notify } = useApp()
  const upload = useUploadCircular()
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [duplicate, setDuplicate] = useState(null)
  const [circularId, setCircularId] = useState(null)
  const progress = useCircularProgress(circularId)
  const circular = useCircular(progress.finished ? circularId : null)

  const send = force => {
    setError('')
    upload.mutate({ file, actor: user.name, force }, {
      onSuccess: result => {
        if (result.duplicate) { setDuplicate(result.circular); return }
        setDuplicate(null)
        setCircularId(result.circular.id)
      },
      onError: failure => setError(failure.message),
    })
  }

  const leave = () => {
    if (circularId && !progress.finished) notify('Processing continues in the background. The Regulations list shows its progress.', 'info')
    close()
  }

  const finished = progress.finished && circularId
  const succeeded = finished && progress.stage === 'planned'
  const started = circularId != null
  const counts = circular.data

  if (succeeded) {
    return <div className="upload-success">
      <span className="icon-box success"><Icon name="check" size={24}/></span>
      <h3>Document processed</h3>
      <p>{counts ? `${counts.obligations} obligations extracted, ${counts.gaps} open gaps sent to the review queue.` : 'Obligations and gaps are now in the Regulations list.'}</p>
      <button className="primary" onClick={close}>Done</button>
    </div>
  }

  return <>
    <Dropzone file={file} onFile={picked => { setFile(picked); setError(''); setDuplicate(null) }} onError={message => { setFile(null); setError(message) }}
      error={error} accepted={['pdf']} hint="PDF · Maximum 25 MB" disabled={started || upload.isPending}/>
    {error && <div className="field-error" role="alert"><Icon name="alert" size={13}/> {error}</div>}
    {!started && !duplicate && <p className="up-note"><Icon name="sparkle" size={13}/> Aegis reads the issuer, reference number and dates from the document.</p>}
    {duplicate && <div className="confirm-box"><Icon name="alert" size={16}/><span>This file was already analysed as <b>{duplicate.no}</b> ({duplicate.status.toLowerCase()}). You can analyse it again, which replaces its findings and actions.</span></div>}
    {started && <ProcessingSteps progress={progress}/>}
    <div className="modal-actions">
      <button className="secondary" onClick={leave}>{started && !finished ? 'Close' : 'Cancel'}</button>
      {duplicate
        ? <button className="primary" disabled={upload.isPending} onClick={() => send(true)}>{upload.isPending ? 'Uploading…' : 'Analyse again'}</button>
        : !finished && <button className="primary" disabled={!file || started || upload.isPending} onClick={() => send(false)}>{upload.isPending ? 'Uploading…' : started ? 'Processing…' : 'Analyze regulation'}</button>}
    </div>
  </>
}
