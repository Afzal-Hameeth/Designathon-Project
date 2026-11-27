// Plain-language summary, AI rationale and drafted policy wording for each seeded finding.
// Findings created later by an upload or a regulator feed use the generated text at the bottom.
const EXPLANATIONS = {
  1: {
    summary: 'A customer must be able to withdraw consent as easily as they gave it, and the company must stop using their data once they do.',
    rationale: 'The consent policy has no withdrawal workflow and no control checks it, so the Customer Portal and CRM could keep processing data after a withdrawal.',
    draft: {
      section: 'SEC-DP-4.2 · Consent Withdrawal',
      before: 'Consent can be withdrawn by contacting customer support. Requests are handled manually.',
      after: 'Consent can be withdrawn at any time through the same channel used to give it, with no more effort than giving consent. Processing stops once a withdrawal is recorded, and the customer is confirmed within 72 hours.',
    },
  },
  2: {
    summary: 'Any cyber incident must be reported to the Reserve Bank within six hours of the security operations centre detecting it.',
    rationale: 'Escalation exists, but the incident SLA allows 24 hours. The SOC could miss the six-hour reporting deadline.',
    draft: {
      section: 'SEC-IR-2.1 · Incident Escalation',
      before: 'Security incidents are escalated to the CISO within 24 hours of detection.',
      after: 'Cyber incidents are escalated to the CISO and reported to the Reserve Bank within six hours of detection by the security operations centre. The SOC runbook records the detection time as evidence.',
    },
  },
  3: {
    summary: 'Reliance on a single cloud provider must be assessed for concentration risk at least once a year.',
    rationale: 'The vendor review assesses each provider on its own. It does not measure how much of the business depends on one provider.',
    draft: {
      section: 'SEC-TP-5.1 · Cloud Providers',
      before: 'Cloud providers are assessed individually during onboarding and renewal.',
      after: 'At least annually, the Vendor Risk team assesses concentration risk from reliance on any single cloud service provider, and records alternate-provider options in the critical vendor assessment.',
    },
  },
  4: {
    summary: 'Audit trails for critical systems must be kept securely for at least 180 days.',
    rationale: 'The SIEM archive keeps logs, but the Policy Administration System retention setting does not yet match the 180-day standard.',
    draft: {
      section: 'SEC-IT-5.2 · Log Retention',
      before: 'Audit logs follow the default retention period of each system.',
      after: 'Audit trails for critical information systems, including the Policy Administration System, are retained securely for at least 180 days in the SIEM archive.',
    },
  },
  5: {
    summary: 'The details of the grievance officer and the response timelines must be published prominently.',
    rationale: 'A website disclosure control already covers this. The review only needs to confirm the latest publication is live.',
    draft: {
      section: 'SEC-CX-2.3 · Grievance Redressal',
      before: 'Grievance officer details and response timelines are published on the corporate website.',
      after: 'Grievance officer details and response timelines are published prominently on the corporate website, reviewed every quarter, with the publication date kept as evidence.',
    },
  },
  6: {
    summary: 'The Board must approve a cyber crisis management plan and review it at least once every year.',
    rationale: 'No approved crisis plan or annual review is on record, so there is nothing for the Board to sign off.',
    draft: {
      section: 'SEC-IR-1.4 · Crisis Management',
      before: 'The SOC documents incident response procedures. No Board-level crisis plan is on record.',
      after: 'The Board approves a cyber crisis management plan covering roles, decision authority and communication, and reviews it at least once every year. Approval and review dates are recorded in Board minutes.',
    },
  },
  7: {
    summary: 'Red-team exercises on payment systems must run every quarter, not just once a year.',
    rationale: 'The VAPT programme tests once a year. That covers the requirement only in part, so a quarterly calendar is needed.',
    draft: {
      section: 'SEC-VA-3.2 · Security Testing',
      before: 'Penetration testing of the payments hub is performed annually.',
      after: 'Red-team exercises on payment systems are conducted at least once every quarter, scheduled within the VAPT programme and covering the payments hub.',
    },
  },
  8: {
    summary: 'After a personal data breach, the Data Protection Board and each affected customer must be notified in the prescribed form.',
    rationale: 'No breach notification workflow or named owner exists, so notices could be late or incomplete.',
    draft: {
      section: 'SEC-DP-6.1 · Breach Notification',
      before: 'Suspected personal data breaches are passed to the Security team for internal investigation.',
      after: 'On a personal data breach, the Data Protection Officer notifies the Data Protection Board and each affected Data Principal using the prescribed templates, and logs the time of notification in the incident record.',
    },
  },
  9: {
    summary: 'Before processing a child’s data, the company must get verifiable consent from a parent or lawful guardian.',
    rationale: 'Consent is captured for all customers, but there is no age check or guardian verification for minors.',
    draft: {
      section: 'SEC-DP-4.5 · Minor Data',
      before: 'Consent is captured at onboarding for all customers.',
      after: 'Onboarding screens for age. For minors, verifiable consent is obtained from the parent or lawful guardian before any personal data is processed.',
    },
  },
  10: {
    summary: 'The business contact details of the Data Protection Officer must be published so people can ask about their data.',
    rationale: 'No control publishes the DPO details, and the privacy notice does not show them yet.',
    draft: {
      section: 'SEC-DP-1.2 · Governance Roles',
      before: 'The Data Protection Officer is named in the internal governance charter.',
      after: 'Business contact details of the Data Protection Officer are published on the corporate website and in the privacy notice.',
    },
  },
  11: {
    summary: 'Each critical workload hosted with a cloud provider needs an exit strategy that is tested regularly.',
    rationale: 'An exit consideration is noted in the vendor file, but it has never been tested, so the requirement is only partly met.',
    draft: {
      section: 'SEC-TP-5.4 · Exit Planning',
      before: 'Exit considerations are noted in the cloud vendor file.',
      after: 'Each critical workload hosted with a cloud provider has a documented exit strategy, tested periodically through a tabletop exercise, with results recorded for audit.',
    },
  },
  12: {
    summary: 'An independent information systems audit must be carried out every financial year and reported to the Board.',
    rationale: 'Internal audit covers part of the work, but no independent auditor is appointed for this year, so the requirement is only partly met.',
    draft: {
      section: 'SEC-IT-7.1 · Independent Audit',
      before: 'Internal audit reviews information security controls each year.',
      after: 'An independent information systems audit is commissioned each financial year, and its findings are reported to the Board through the audit committee.',
    },
  },
}

// Returns the explanation for a finding. Generated findings get wording built from their own fields.
export function explainFinding(finding) {
  if (EXPLANATIONS[finding.id]) return EXPLANATIONS[finding.id]
  const requirement = finding.title.charAt(0).toLowerCase() + finding.title.slice(1)
  return {
    summary: `${finding.clause} requires the organization to ${requirement}.`,
    rationale: finding.coverage === 'Partial'
      ? `${finding.policy} covers part of this obligation, so it needs a clause for the rest.`
      : `${finding.policy} does not address this obligation, and no control is mapped to it.`,
    draft: {
      section: finding.policy,
      before: 'No current policy wording maps to this obligation.',
      after: `${finding.title}. Owner: ${finding.owner}. Evidence is retained and reviewed every year.`,
    },
  }
}
