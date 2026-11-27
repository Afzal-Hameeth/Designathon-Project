import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { useEscape } from '../utils/hooks'
import { answerQuestion, suggestedQuestions } from '../data/policyKb'

export default function Chat({ close }) {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [thinking, setThinking] = useState(false)
  const bodyRef = useRef(null)
  const timer = useRef(null)
  useEscape(close)

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, thinking])

  const ask = text => {
    const trimmed = text.trim()
    if (!trimmed || thinking) return
    setMessages(m => [...m, { from: 'user', text: trimmed }])
    setQuestion('')
    setThinking(true)
    timer.current = window.setTimeout(() => {
      setMessages(m => [...m, { from: 'ai', ...answerQuestion(trimmed) }])
      setThinking(false)
    }, 650)
  }

  return <div className="chat-panel" role="dialog" aria-label="Ask Aegis">
    <div className="chat-head"><span className="icon-box"><Icon name="sparkle"/></span><div><b>Ask Aegis</b><small>Grounded in approved policies</small></div>
      {messages.length > 0 && <button onClick={() => { setMessages([]); setThinking(false) }} title="Clear conversation" aria-label="Clear conversation"><Icon name="refresh" size={15}/></button>}
      <button onClick={close} title="Close" aria-label="Close"><Icon name="close"/></button>
    </div>
    <div className="chat-body" ref={bodyRef}>
      <div className="ai-message">Ask a policy question. I’ll answer only from approved internal sources and cite every claim.</div>
      {!messages.length && <div className="chip-list">{suggestedQuestions.map(s => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}</div>}
      {messages.map((m, i) => m.from === 'user'
        ? <div className="user-message" key={i}>{m.text}</div>
        : <div className="ai-message" key={i}><b>{m.headline}</b><br/><br/>{m.body}{m.cites.map(c => <div className="citation" key={c.id}><Icon name={c.icon} size={14}/><span><b>{c.id}</b><small>{c.label}</small></span></div>)}</div>)}
      {thinking && <div className="ai-message typing" aria-label="Aegis is typing"><i/><i/><i/></div>}
    </div>
    <div className="chat-input"><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about an approved policy..." onKeyDown={e => e.key === 'Enter' && ask(question)} autoFocus/><button disabled={!question.trim() || thinking} onClick={() => ask(question)} aria-label="Send"><Icon name="send"/></button></div>
  </div>
}
