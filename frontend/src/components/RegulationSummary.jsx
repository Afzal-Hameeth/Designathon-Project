import Icon from './Icon'

// The plain-language summary Aegis wrote for a circular: what changed, who it affects and what it means for us.
export default function RegulationSummary({ summary }) {
  if (!summary) {
    return <section className="ov-card ov-summary empty-summary"><Icon name="sparkle" size={16}/><span>The plain-language summary appears once the analysis finishes.</span></section>
  }
  return <section className="ov-card ov-summary">
    <div className="ov-summary-head"><Icon name="sparkle" size={16}/><b>{summary.headline}</b></div>
    <p>{summary.summary}</p>
    {summary.key_changes?.length > 0 && <><h4>What changed</h4><ul>{summary.key_changes.map(change => <li key={change}>{change}</li>)}</ul></>}
    <div className="ov-summary-grid">
      {summary.who_is_affected && <div><h4>Who is affected</h4><p>{summary.who_is_affected}</p></div>}
      {summary.key_dates?.length > 0 && <div><h4>Key dates</h4><ul>{summary.key_dates.map(d => <li key={d}>{d}</li>)}</ul></div>}
    </div>
    {summary.impact_on_us && <div className="ov-impact"><h4>What this means for us</h4><p>{summary.impact_on_us}</p></div>}
  </section>
}
