import { DEMO_TODAY, daysUntil } from '../utils/dates'
const OWNER_NAMES = ['Priya Nair', 'Arjun Mehta', 'Kabir Shah', 'Neha Rao', 'Rhea Sen']

// Every regulation lists all of its obligations. An entry is either
//   { findingId }                                   – flagged for officer review (lives in the review queue), or
//   { clause, title, severity, control }            – already covered by an existing control.
// Ordered by clause, exactly as they appear in the source document.
export const seedObligations = {
  'RBI/2025-26/42': [
    { clause: 'Clause 3.1', title: 'Appoint a Chief Information Security Officer', severity: 'High', control: 'CTL-GOV-01 · CISO Mandate' },
    { clause: 'Clause 3.4', title: 'Maintain a board-approved cyber security policy', severity: 'High', control: 'CTL-GOV-04 · Policy Governance' },
    { findingId: 6 },
    { clause: 'Clause 6.2', title: 'Perform annual vulnerability assessment and penetration testing', severity: 'Medium', control: 'CTL-VA-02 · VAPT Programme' },
    { findingId: 7 },
    { clause: 'Clause 8.1', title: 'Enforce multi-factor authentication for privileged access', severity: 'High', control: 'CTL-IAM-05 · Privileged Access MFA' },
    { clause: 'Clause 9.3', title: 'Encrypt payment data in transit and at rest', severity: 'Medium', control: 'CTL-ENC-01 · Payment Data Encryption' },
    { findingId: 2 },
  ],
  'Act No. 22 of 2023': [
    { clause: 'Section 4(1)', title: 'Process personal data only for a lawful purpose', severity: 'Medium', control: 'CTL-DP-03 · Purpose Limitation' },
    { clause: 'Section 5(1)', title: 'Give notice of the data and purpose before seeking consent', severity: 'High', control: 'CTL-DP-01 · Consent Notice' },
    { clause: 'Section 6(1)', title: 'Obtain free, specific and unambiguous consent', severity: 'High', control: 'CTL-DP-02 · Consent Capture' },
    { findingId: 1 },
    { clause: 'Section 8(3)', title: 'Ensure personal data is accurate and complete', severity: 'Medium', control: 'CTL-DP-06 · Data Quality' },
    { clause: 'Section 8(5)', title: 'Implement reasonable security safeguards', severity: 'High', control: 'CTL-SEC-02 · Safeguards Baseline' },
    { findingId: 8 },
    { clause: 'Section 8(7)', title: 'Erase personal data once its purpose is served', severity: 'Medium', control: 'CTL-DP-08 · Retention & Erasure' },
    { findingId: 10 },
    { clause: 'Section 8(10)', title: 'Provide a grievance redressal mechanism', severity: 'Low', control: 'CTL-CX-02 · Grievance Intake' },
    { findingId: 9 },
    { clause: 'Section 11(1)', title: 'Honour the right to access information about processing', severity: 'Medium', control: 'CTL-DP-10 · Data Access Requests' },
  ],
  'SEBI/HO/ITD/2025/08': [
    { clause: 'Para 3.1', title: 'Obtain board approval for the cloud adoption strategy', severity: 'High', control: 'CTL-GOV-07 · Cloud Governance' },
    { clause: 'Para 5.2', title: 'Perform due diligence on the cloud service provider', severity: 'High', control: 'CTL-TP-03 · Vendor Due Diligence' },
    { clause: 'Para 6.4', title: 'Keep regulated data localised within India', severity: 'Medium', control: 'CTL-DATA-04 · Data Residency' },
    { findingId: 3 },
    { findingId: 11 },
    { clause: 'Para 9.1', title: 'Hold a contractual right to audit the provider', severity: 'Medium', control: 'CTL-TP-05 · Contract Clauses' },
  ],
  'IRDAI/ICT/GDL/2025/11': [
    { clause: 'Clause 4.1', title: 'Appoint an Information Security Officer', severity: 'High', control: 'CTL-GOV-02 · ISO Mandate' },
    { clause: 'Clause 5.3', title: 'Classify information assets by criticality', severity: 'Medium', control: 'CTL-AST-01 · Asset Classification' },
    { clause: 'Clause 6.1', title: 'Apply role-based access to critical systems', severity: 'High', control: 'CTL-IAM-02 · RBAC Review' },
    { clause: 'Clause 7.2', title: 'Run a Security Operations Centre with 24x7 monitoring', severity: 'High', control: 'CTL-SOC-01 · SOC Monitoring' },
    { clause: 'Clause 8.4', title: 'Patch critical vulnerabilities within 30 days', severity: 'Medium', control: 'CTL-VM-03 · Patch Management' },
    { findingId: 4 },
    { clause: 'Clause 10.2', title: 'Maintain and test business continuity and disaster recovery plans', severity: 'Medium', control: 'CTL-BCP-01 · DR Testing' },
    { findingId: 12 },
    { clause: 'Clause 12.3', title: 'Train employees on information security every year', severity: 'Low', control: 'CTL-HR-02 · Security Awareness' },
  ],
  'RBI/2025-26/31': [
    { clause: 'Clause 3.1', title: 'Disburse loans only into the borrower’s bank account', severity: 'High', control: 'CTL-LN-01 · Direct Disbursal' },
    { clause: 'Clause 4.2', title: 'Provide a Key Fact Statement before the loan is executed', severity: 'High', control: 'CTL-LN-03 · KFS Generation' },
    { clause: 'Clause 5.1', title: 'Disclose the all-in cost as an annualised percentage rate', severity: 'Medium', control: 'CTL-LN-04 · APR Disclosure' },
    { clause: 'Clause 6.3', title: 'Allow borrowers a cooling-off exit period', severity: 'Medium', control: 'CTL-LN-06 · Cooling-off Window' },
    { findingId: 5 },
  ],
}

// Generic requirement wording used to mock the analysis of a document an officer or admin uploads.
const POOL = [
  ['Maintain a board-approved policy covering this requirement', 'High', 'CTL-GOV-10 · Policy Governance'],
  ['Assign a named senior owner accountable for compliance', 'Medium', 'CTL-GOV-11 · Accountability Register'],
  ['Keep documented procedures and review them every year', 'Medium', 'CTL-GOV-12 · Procedure Reviews'],
  ['Retain supporting evidence for at least five years', 'Medium', 'CTL-LOG-05 · Evidence Retention'],
  ['Report material incidents to the regulator within the prescribed time', 'High', 'CTL-IR-04 · Regulatory Reporting'],
  ['Train relevant staff on the requirement every year', 'Low', 'CTL-HR-02 · Security Awareness'],
  ['Test the related controls at least once a year', 'Medium', 'CTL-TST-01 · Control Testing'],
  ['Include the requirement in third-party contracts', 'Medium', 'CTL-TP-05 · Contract Clauses'],
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const dueIn = days => {
  const date = new Date(DEMO_TODAY.getFullYear(), DEMO_TODAY.getMonth(), DEMO_TODAY.getDate() + days)
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

// Builds the obligation list and the review-queue findings for a freshly uploaded regulation.
export function analyzeUpload(circular, firstFindingId) {
  const total = circular.obligations
  const flagged = new Set(Array.from({ length: circular.gaps }, (_, k) => Math.floor(((k + 1) * total) / (circular.gaps + 1))))
  const findings = []
  const items = Array.from({ length: total }, (_, i) => {
    const [title, severity, control] = POOL[i % POOL.length]
    const clause = `Clause ${i + 1}.${(i % 3) + 1}`
    if (!flagged.has(i)) return { clause, title, severity, control }
    const id = firstFindingId + findings.length
    const due = dueIn(21 + findings.length * 14)
    findings.push({
      id, title, regulator: circular.reg, circularNo: circular.no, circular: circular.title, clause,
      quote: `Regulated entities shall ${title.charAt(0).toLowerCase()}${title.slice(1)}.`,
      severity, confidence: 84 + ((id * 3) % 12), due, days: daysUntil(due), coverage: i % 2 ? 'Partial' : 'Gap',
      policy: 'SEC-GEN-1.0 · Policy Review', control: 'No control mapped', systems: ['Core Banking'],
      owner: OWNER_NAMES[findings.length % OWNER_NAMES.length],
      action: `Assess the current position against ${clause} and document the remediation plan.`,
      status: 'Pending review',
    })
    return { findingId: id }
  })
  return { items, findings }
}
