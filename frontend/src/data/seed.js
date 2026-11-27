import { seedObligations } from './obligations'

export const seedFindings = [
  { id: 1, title: 'Implement consent withdrawal within 72 hours', regulator: 'MeitY', circularNo: 'Act No. 22 of 2023', circular: 'DPDP Act, 2023', clause: 'Section 6(4)', quote: 'The Data Principal shall have the right to withdraw her consent at any time, with the ease of doing so being comparable to the ease with which such consent was given.', severity: 'Critical', confidence: 94, due: '18 Jun 2025', days: 12, coverage: 'Gap', policy: 'SEC-DP-4.2 · Consent Withdrawal', control: 'No control mapped', systems: ['Customer Portal', 'CRM'], owner: 'Priya Nair', action: 'Update the consent management policy and implement a self-service withdrawal workflow across Customer Portal and CRM.', status: 'Pending review' },
  { id: 2, title: 'Report cyber incidents to RBI within six hours', regulator: 'RBI', circularNo: 'RBI/2025-26/42', circular: 'Cyber Resilience Framework', clause: 'Clause 11.2', quote: 'Regulated entities shall report cyber incidents to the Reserve Bank within six hours of detection by the security operations centre.', severity: 'High', confidence: 91, due: '30 Jun 2025', days: 24, coverage: 'Partial', policy: 'SEC-IR-2.1 · Incident Escalation', control: 'CTL-IR-03 · SOC Escalation', systems: ['SOC', 'Core Banking'], owner: 'Arjun Mehta', action: 'Revise the incident escalation SLA from 24 hours to six hours and update the SOC runbook.', status: 'Pending review' },
  { id: 3, title: 'Review third-party cloud concentration risk', regulator: 'SEBI', circularNo: 'SEBI/HO/ITD/2025/08', circular: 'Cloud Services Guidelines', clause: 'Para 7.3(b)', quote: 'The regulated entity shall assess concentration risk arising from reliance on a single cloud service provider at least annually.', severity: 'High', confidence: 88, due: '15 Jul 2025', days: 39, coverage: 'Gap', policy: 'SEC-TP-5.1 · Cloud Providers', control: 'CTL-TP-08 · Vendor Review', systems: ['Data Lake', 'Analytics'], owner: 'Kabir Shah', action: 'Add cloud concentration risk to the annual critical vendor assessment and document alternate-provider exit plans.', status: 'Pending review' },
  { id: 4, title: 'Retain audit logs for a minimum of 180 days', regulator: 'IRDAI', circularNo: 'IRDAI/ICT/GDL/2025/11', circular: 'Information Security Guidelines', clause: 'Clause 9.6', quote: 'Audit trails for critical information systems shall be preserved securely for not less than one hundred and eighty days.', severity: 'Medium', confidence: 96, due: '02 Aug 2025', days: 57, coverage: 'Partial', policy: 'SEC-IT-5.2 · Log Retention', control: 'CTL-LOG-02 · SIEM Archive', systems: ['Policy Admin', 'SIEM'], owner: 'Neha Rao', action: 'Align the Policy Administration System retention setting to the approved 180-day standard.', status: 'Pending review' },
  { id: 5, title: 'Publish grievance redressal response timelines', regulator: 'RBI', circularNo: 'RBI/2025-26/31', circular: 'Digital Lending Directions', clause: 'Clause 8.1', quote: 'The regulated entity shall prominently publish the details of the grievance redressal officer and the response timelines.', severity: 'Low', confidence: 89, due: '20 Aug 2025', days: 75, coverage: 'Covered', policy: 'SEC-CX-2.3 · Grievance Redressal', control: 'CTL-CX-01 · Website Disclosure', systems: ['Corporate Website'], owner: 'Rhea Sen', action: 'Validate the quarterly disclosure review and retain evidence of the latest publication.', status: 'Pending review' },
  { id: 6, title: 'Maintain a board-approved cyber crisis management plan', regulator: 'RBI', circularNo: 'RBI/2025-26/42', circular: 'Cyber Resilience Framework', clause: 'Clause 4.3', quote: 'The Board shall approve a cyber crisis management plan and review it at least once every year.', severity: 'High', confidence: 90, due: '25 Jun 2025', days: 19, coverage: 'Gap', policy: 'SEC-IR-1.4 · Crisis Management', control: 'No control mapped', systems: ['SOC', 'Core Banking'], owner: 'Arjun Mehta', action: 'Draft a cyber crisis management plan, obtain Board approval and schedule the annual review.', status: 'Pending review' },
  { id: 7, title: 'Run quarterly red-team exercises on payment systems', regulator: 'RBI', circularNo: 'RBI/2025-26/42', circular: 'Cyber Resilience Framework', clause: 'Clause 7.5', quote: 'Regulated entities shall conduct red-team exercises on payment systems at least once every quarter.', severity: 'Medium', confidence: 87, due: '31 Jul 2025', days: 55, coverage: 'Partial', policy: 'SEC-VA-3.2 · Security Testing', control: 'CTL-VA-02 · VAPT Programme', systems: ['Payments Hub'], owner: 'Arjun Mehta', action: 'Extend the annual penetration test into a quarterly red-team calendar covering the payments hub.', status: 'Pending review' },
  { id: 8, title: 'Notify the Data Protection Board of a personal data breach', regulator: 'MeitY', circularNo: 'Act No. 22 of 2023', circular: 'DPDP Act, 2023', clause: 'Section 8(6)', quote: 'In the event of a personal data breach, the Data Fiduciary shall give the Board and each affected Data Principal intimation of such breach in such form and manner as may be prescribed.', severity: 'Critical', confidence: 93, due: '22 Jun 2025', days: 16, coverage: 'Gap', policy: 'SEC-DP-6.1 · Breach Notification', control: 'No control mapped', systems: ['Customer Portal', 'SIEM'], owner: 'Priya Nair', action: 'Define a breach notification workflow with templates and a named owner for Board and customer intimation.', status: 'Pending review' },
  { id: 9, title: 'Obtain verifiable parental consent for children’s data', regulator: 'MeitY', circularNo: 'Act No. 22 of 2023', circular: 'DPDP Act, 2023', clause: 'Section 9(1)', quote: 'The Data Fiduciary shall, before processing any personal data of a child, obtain verifiable consent of the parent or lawful guardian.', severity: 'High', confidence: 90, due: '10 Jul 2025', days: 34, coverage: 'Partial', policy: 'SEC-DP-4.5 · Minor Data', control: 'CTL-DP-02 · Consent Capture', systems: ['Customer Portal', 'CRM'], owner: 'Rhea Sen', action: 'Add age screening and a guardian verification step to the onboarding journey.', status: 'Pending review' },
  { id: 10, title: 'Publish Data Protection Officer contact details', regulator: 'MeitY', circularNo: 'Act No. 22 of 2023', circular: 'DPDP Act, 2023', clause: 'Section 8(9)', quote: 'The Data Fiduciary shall publish the business contact information of a Data Protection Officer or a person able to answer questions about the processing of personal data.', severity: 'Low', confidence: 92, due: '12 Aug 2025', days: 67, coverage: 'Gap', policy: 'SEC-DP-1.2 · Governance Roles', control: 'No control mapped', systems: ['Corporate Website'], owner: 'Priya Nair', action: 'Publish the DPO contact details on the website and in the privacy notice.', status: 'Pending review' },
  { id: 11, title: 'Maintain a tested exit strategy for critical cloud workloads', regulator: 'SEBI', circularNo: 'SEBI/HO/ITD/2025/08', circular: 'Cloud Services Guidelines', clause: 'Para 8.2', quote: 'The regulated entity shall maintain and periodically test an exit strategy for each critical workload hosted with a cloud service provider.', severity: 'Medium', confidence: 86, due: '05 Aug 2025', days: 60, coverage: 'Partial', policy: 'SEC-TP-5.4 · Exit Planning', control: 'CTL-TP-08 · Vendor Review', systems: ['Data Lake', 'Analytics'], owner: 'Kabir Shah', action: 'Document exit runbooks for critical workloads and run a tabletop exercise.', status: 'Pending review' },
  { id: 12, title: 'Commission an annual independent information security audit', regulator: 'IRDAI', circularNo: 'IRDAI/ICT/GDL/2025/11', circular: 'Information Security Guidelines', clause: 'Clause 11.1', quote: 'An independent information systems audit shall be conducted at least once every financial year and its findings reported to the Board.', severity: 'Medium', confidence: 85, due: '28 Jul 2025', days: 52, coverage: 'Partial', policy: 'SEC-IT-7.1 · Independent Audit', control: 'CTL-AUD-01 · Internal Audit Plan', systems: ['Policy Admin', 'SIEM'], owner: 'Neha Rao', action: 'Appoint an external auditor and present the audit scope to the Board audit committee.', status: 'Pending review' },
]

// Full names of the regulators Aegis monitors.
export const regulators = {
  RBI: 'Reserve Bank of India',
  MeitY: 'Ministry of Electronics & IT',
  SEBI: 'Securities and Exchange Board of India',
  IRDAI: 'Insurance Regulatory & Development Authority',
}

export const regulationTypes = ['Circular', 'Master Direction', 'Act', 'Guidelines']

// `date` is when the regulator published it; `added` is when an administrator uploaded it to Aegis.
const baseCirculars = [
  { reg: 'RBI', title: 'Cyber Resilience and Digital Payment Security Controls', no: 'RBI/2025-26/42', type: 'Circular', date: '24 May 2025', added: '26 May 2025', addedBy: 'Admin User', obligations: 8, gaps: 3, status: 'Analysis complete' },
  { reg: 'RBI', title: 'Digital Lending Directions', no: 'RBI/2025-26/31', type: 'Master Direction', date: '08 May 2025', added: '10 May 2025', addedBy: 'Admin User', obligations: 5, gaps: 1, status: 'Analysis complete' },
  { reg: 'MeitY', title: 'Digital Personal Data Protection Act, 2023', no: 'Act No. 22 of 2023', type: 'Act', date: '11 Aug 2023', added: '02 Jun 2025', addedBy: 'Admin User', obligations: 12, gaps: 4, status: 'Analysis complete' },
  { reg: 'SEBI', title: 'Framework for Adoption of Cloud Services', no: 'SEBI/HO/ITD/2025/08', type: 'Circular', date: '09 May 2025', added: '12 May 2025', addedBy: 'Admin User', obligations: 6, gaps: 2, status: 'Analysis complete' },
  { reg: 'IRDAI', title: 'Information and Cyber Security Guidelines', no: 'IRDAI/ICT/GDL/2025/11', type: 'Guidelines', date: '02 May 2025', added: '05 May 2025', addedBy: 'Admin User', obligations: 9, gaps: 2, status: 'Analysis complete' },
]

export const circulars = baseCirculars.map(c => ({ ...c, items: seedObligations[c.no] || [] }))

export const auditSeed = [
  { time: 'Today, 10:42', person: 'Priya Nair', initials: 'PN', action: 'Approved finding with edits', target: 'FIN-0042 · Log retention', detail: 'Changed action due date to 02 Aug 2025' },
  { time: 'Today, 09:18', person: 'Compliance AI', initials: 'AI', action: 'Analysis completed', target: 'RBI/2025-26/42', detail: '8 obligations extracted · 3 gaps identified' },
  { time: 'Yesterday, 17:06', person: 'Arjun Mehta', initials: 'AM', action: 'Submitted action for verification', target: 'ACT-0038 · SOC escalation SLA', detail: 'Evidence package attached' },
  { time: 'Yesterday, 14:31', person: 'System', initials: 'SY', action: 'Policy graph synchronized', target: 'SEC-DP-3.2 · Deletion and Disposal', detail: 'Embedding recomputed · 384 dimensions' },
  { time: '05 Jun, 11:22', person: 'Neha Rao', initials: 'NR', action: 'Rejected finding', target: 'FIN-0036 · Backup encryption', detail: 'Existing control evidence was not considered' },
]

export const adminDocs = [
  { name: 'Enterprise Policy Handbook v4.2', type: 'Policy handbook', size: '3.8 MB', updated: '05 Jun 2025', chunks: 148, status: 'Indexed', owner: 'Compliance' },
  { name: 'Control Register FY 2025–26', type: 'Control register', size: '924 KB', updated: '04 Jun 2025', chunks: 86, status: 'Indexed', owner: 'Risk' },
  { name: 'Systems & Data Inventory', type: 'System inventory', size: '1.2 MB', updated: '01 Jun 2025', chunks: 53, status: 'Indexed', owner: 'Technology' },
  { name: 'Third-party Risk Standard', type: 'Policy handbook', size: '680 KB', updated: '28 May 2025', chunks: 31, status: 'Needs review', owner: 'Procurement' },
]

export const owners = [
  { name: 'Priya Nair', role: 'Data Protection Officer' },
  { name: 'Arjun Mehta', role: 'Head of Security Operations' },
  { name: 'Kabir Shah', role: 'Vendor Risk Manager' },
  { name: 'Neha Rao', role: 'IT Governance Lead' },
  { name: 'Rhea Sen', role: 'Customer Experience Lead' },
]

export const seedActions = [
  { ref: 'ACT-0038', findingId: null, action: 'Revise the SOC escalation runbook to include the six-hour RBI reporting trigger.', owner: 'Arjun Mehta', severity: 'High', due: '28 Jun 2025', regulator: 'RBI', clause: 'Clause 11.2', status: 'Submitted for verification' },
  { ref: 'ACT-0034', findingId: null, action: 'Enable an immutable audit log archive for the Policy Administration System.', owner: 'Neha Rao', severity: 'Medium', due: '15 Jun 2025', regulator: 'IRDAI', clause: 'Clause 9.4', status: 'In progress' },
  { ref: 'ACT-0031', findingId: null, action: 'Publish the updated data-principal rights notice on the Customer Portal.', owner: 'Rhea Sen', severity: 'High', due: '10 Jun 2025', regulator: 'MeitY', clause: 'Section 5(1)', status: 'Assigned' },
  { ref: 'ACT-0027', findingId: null, action: 'Complete the annual vendor concentration assessment for the primary cloud provider.', owner: 'Kabir Shah', severity: 'Medium', due: '01 Jun 2025', regulator: 'SEBI', clause: 'Para 6.2', status: 'Verified closed' },
]

export const seedJobs = [
  { name: 'Enterprise Policy Handbook v4.2', time: 'Today, 10:18', stage: 'Completed', sections: 148 },
  { name: 'Third-party Risk Standard', time: 'Today, 09:42', stage: 'Review required', sections: 31 },
  { name: 'Control Register FY 2025–26', time: 'Yesterday, 16:05', stage: 'Completed', sections: 86 },
]

export const seedUsers = [
  { name: 'Priya Nair', email: 'priya@aegis.ai', role: 'Compliance Officer', status: 'Active', initials: 'PN', last: 'Today' },
  { name: 'Arjun Mehta', email: 'arjun@aegis.ai', role: 'Control Owner', status: 'Active', initials: 'AM', last: 'Today' },
  { name: 'Rhea Sen', email: 'rhea@aegis.ai', role: 'Auditor', status: 'Active', initials: 'RS', last: 'Yesterday' },
]

export const defaultSettings = { verifyQuotes: true, routeAll: true, minConfidence: '70', mfa: true, snapshots: true, timeout: '30' }

export const officerNav = [
  ['dashboard', 'grid', 'Overview'], ['circulars', 'file', 'Regulations'], ['review', 'review', 'Review queue'],
  ['actions', 'check', 'Actions'], ['audit', 'history', 'Audit trail'],
]

export const adminNav = [
  ['sources', 'database', 'Knowledge sources'], ['regulations', 'file', 'Regulations'], ['ingestion', 'upload', 'Ingestion activity'],
  ['users', 'users', 'Users & roles'], ['settings', 'settings', 'System settings'],
]
