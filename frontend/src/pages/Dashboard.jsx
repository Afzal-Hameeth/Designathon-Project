import Icon from '../components/Icon'
import Badge from '../components/Badge'
import Topbar from '../components/Topbar'
import Metric from '../components/Metric'
import { useApp } from '../context/AppContext'
import { downloadCsv } from '../utils/downloadCsv'

// [system, open gaps, bar width %] — sorted by exposure.
const SYSTEMS = [['Core Banking', 8, 82], ['Customer Portal', 6, 64], ['Data Lake', 5, 52], ['CRM', 4, 43]]

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Dashboard() {
  const { findings, circulars, navigate, openFinding } = useApp()
  const pendingList = findings.filter(f => f.status === 'Pending review')
  const totalGaps = circulars.reduce((sum, c) => sum + c.gaps, 0)
  const dueSoon = pendingList.filter(f => f.days <= 30).length
  const upcoming = [...findings].filter(f => f.status === 'Pending review').sort((a, b) => a.days - b.days).slice(0, 3)
  return <>
    <Topbar title={`${greeting()}, Priya`} subtitle="Here’s what needs your attention today." action={<button className="secondary" onClick={() => downloadCsv('aegis-compliance-report.csv', [['Finding','Regulator','Clause','Severity','Confidence','Status'], ...findings.map(f => [f.title,f.regulator,f.clause,f.severity,f.confidence,f.status])])}><Icon name="download" size={16}/> Export report</button>}/>
    <div className="page-content">
      <div className="notice"><span className="icon-box"><Icon name="sparkle"/></span><div><b>3 new regulatory updates analyzed</b><p>Aegis identified {totalGaps} potential gaps across RBI, SEBI, IRDAI, and MeitY publications.</p></div><button onClick={() => navigate('review')}>Review findings <Icon name="arrow" size={15}/></button></div>
      <div className="metrics">
        <Metric label="Open obligations" value="28" note="5 due this month" icon="file" tone="purple" onClick={() => navigate('circulars')}/>
        <Metric label="Pending review" value={String(pendingList.length)} note={`${dueSoon} due within 30 days`} icon="review" tone="amber" onClick={() => navigate('review')}/>
        <Metric label="Actions overdue" value="3" note="Requires attention" icon="clock" tone="red" onClick={() => navigate('actions')}/>
        <Metric label="Closed this quarter" value="42" note="+18% from last quarter" icon="check" tone="green" onClick={() => navigate('actions')}/>
      </div>
      <div className="dashboard-grid">
        <section className="panel span-2">
          <div className="panel-head"><div><h2>Priority review queue</h2><p>AI findings waiting for officer sign-off</p></div><button className="text-btn" onClick={() => navigate('review')}>View all <Icon name="arrow" size={14}/></button></div>
          <div className="finding-list">{pendingList.slice(0, 4).map(f => <button key={f.id} className="finding-row" onClick={() => openFinding(f.id)}>
            <div className={`severity-dot ${f.severity.toLowerCase()}`}></div>
            <div className="finding-main"><b>{f.title}</b><span>{f.regulator} · {f.clause} · <strong>{f.confidence}% confidence</strong></span></div>
            <Badge tone={f.severity.toLowerCase()}>{f.severity}</Badge>
            <div className="due"><small>Due</small><span>{f.due}</span></div><Icon name="chevron" size={16}/>
          </button>)}
          {!pendingList.length && <div className="empty"><span className="icon-box success"><Icon name="check"/></span><b>Queue cleared</b><p>Every finding has been signed off.</p></div>}</div>
        </section>
        <section className="panel">
          <div className="panel-head"><div><h2>Risk distribution</h2><p>Open gaps by severity</p></div><button className="icon-button small" onClick={() => navigate('review')} title="Open findings"><Icon name="arrow"/></button></div>
          <div className="risk-chart">
            <div className="donut"><div><b>18</b><span>Open gaps</span></div></div>
            <div className="legend">
              <div><i className="critical"/><span>Critical</span><b>3</b></div>
              <div><i className="high"/><span>High</span><b>6</b></div>
              <div><i className="medium"/><span>Medium</span><b>7</b></div>
              <div><i className="low"/><span>Low</span><b>2</b></div>
            </div>
          </div>
        </section>
        <section className="panel half">
          <div className="panel-head"><div><h2>Upcoming deadlines</h2><p>Next 30 days</p></div></div>
          <div className="deadlines">{upcoming.map(f => <button key={f.id} className="deadline-row" onClick={() => openFinding(f.id)}><span className={f.days < 15 ? 'urgent' : ''}><b>{f.days}</b><small>days</small></span><div><b>{f.title}</b><small>{f.regulator} · {f.due}</small></div></button>)}
          {!upcoming.length && <div className="empty"><span className="icon-box success"><Icon name="check"/></span><b>No upcoming deadlines</b><p>Nothing is waiting on review.</p></div>}</div>
        </section>
        <section className="panel half">
          <div className="panel-head"><div><h2>Most affected systems</h2><p>Systems with active regulatory gaps</p></div></div>
          <div className="systems-bars">{SYSTEMS.map(([name, n, w]) => <div key={name}><span>{name}</span><div><i style={{width: `${w}%`}}/></div><b>{n}</b></div>)}</div>
          <div className="systems-foot"><span>Highest exposure</span><b>{SYSTEMS[0][0]} · {SYSTEMS[0][1]} gaps</b></div>
        </section>
      </div>
    </div>
  </>
}
