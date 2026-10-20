# ARSP CRM Incident Response Runbook & Coordinated Vulnerability Disclosure (CVD) Policy

## 1. Objectives & Governance

This policy defines the protocol for detecting, triaging, containing, remediating, and reporting security incidents within the ARSP CRM ecosystem. It also establishes the enterprise Coordinated Vulnerability Disclosure (CVD) framework for external security researchers.

### Security Guiding Principles:
1. **Customer Data Protection First**: Protecting customer PII and tenant isolation supersedes short-term service availability.
2. **Transparent, Blameless Culture**: Post-incident investigations focus on systemic engineering and process improvements rather than personal blame.
3. **Regulatory Compliance**: Adhere strictly to mandatory reporting timelines (GDPR Article 33 72-hour notification, SOC2 CC7.3 / CC7.4).

---

## 2. Incident Severity Classification Matrix

| Severity Level | Definition | Response SLA | Escalation Target | Example Triggers |
| :--- | :--- | :--- | :--- | :--- |
| **P1 - Critical** | Active data breach, cross-tenant leakage, remote code execution (RCE), unauthenticated admin access, complete service outage. | **Immediate (< 15 min)** | CISO, CTO, Lead Architect, Incident Commander | Cross-tenant RLS bypass, SQL injection in auth, total database loss. |
| **P2 - High** | Privilege escalation within tenant, critical business workflow broken, persistent denial of service, unauthorized mutation of financial records. | **< 1 hour** | Security Lead, Backend Lead | Deal pipeline corruption, lead exfiltration, payment webhook replay. |
| **P3 - Medium** | Non-critical security bypass, rate limiter evasion, non-sensitive information disclosure, partial UI disruption. | **< 4 hours** | On-call Engineer | Incomplete audit logging, verbose error stack leak in staging. |
| **P4 - Low** | Minor security hygiene issue, informational security finding, cosmetic bug with no security impact. | **< 24 hours** | Sprint Planning Team | Outdated non-vulnerable dev dependency, missing security header on static doc. |

---

## 3. Incident Response Lifecycle

```
  ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
  │  1. Detection   ├────►│ 2. Containment  ├────►│ 3. Eradication  │
  │   & Triage      │     │  & Isolation    │     │  & Remediation  │
  └─────────────────┘     └─────────────────┘     └────────┬────────┘
                                                           │
  ┌─────────────────┐                             ┌────────▼────────┐
  │ 5. Post-Mortem  │◄────────────────────────────┤  4. Recovery    │
  │   & Learning    │                             │  & Verification │
  └─────────────────┘                             └─────────────────┘
```

### Phase 1: Detection & Triage
- **Automated Detection**: GuardDuty alerts, rate limit threshold trips, abnormal audit log spikes (`action = 'TENANT_BREACH_ATTEMPT'`), or Prometheus error rate alerts (`http_5xx_rate > 1%`).
- **Triage Action**: Incident Commander assesses impact, determines severity level (P1–P4), and establishes an isolated Incident War Room (Slack channel `#incident-<id>` and dedicated video bridge).

### Phase 2: Containment & Isolation
- **Credential & Token Invalidation**:
  If compromised session tokens are detected:
  ```bash
  # Rotate JWT Secret immediately if system-wide compromise is suspected
  # Emergency token revocation across PostgreSQL active sessions:
  psql $DATABASE_URL -c "UPDATE sessions SET is_revoked = TRUE WHERE expires_at > NOW();"
  ```
- **Tenant Isolation**:
  If a specific tenant account is compromised or infected:
  ```sql
  UPDATE organizations SET status = 'suspended' WHERE id = 'compromised-org-id';
  ```
- **WAF & IP Blocking**: Block attacking IP addresses or CIDRs at Cloudflare / AWS WAF edge.

### Phase 3: Eradication & Remediation
- Identify root cause in application logic or infrastructure.
- Develop atomic hotfix branch with accompanying regression test.
- Verify hotfix locally and run the master regression suite (`scripts/run_all_remediation_tests.cjs`).

### Phase 4: Recovery & Verification
- Deploy hotfix through zero-downtime deployment pipeline (`docs/DEPLOYMENT_RUNBOOK.md`).
- Execute targeted smoke tests and audit log monitors to confirm threat activity has ceased.
- Gradually restore suspended accounts or lifted traffic restrictions.

### Phase 5: Post-Incident Review & Blameless Post-Mortem
- Within 48 hours of incident closure, conduct a blameless post-mortem.
- Publish a formal Incident Report detailing: Timeline, Root Cause, Impact Assessment, Preventative Action Items, and Lessons Learned.

---

## 4. Coordinated Vulnerability Disclosure (CVD) Policy

ARSP CRM welcomes reports from independent security researchers and white-hat ethical hackers.

### Reporting Channels:
- **Email**: `security@arsp-crm.example.com` (Enforced PGP encryption key ID: `0xDEADBEEF2026`)
- **Bug Bounty Portal**: `https://hackerone.com/arsp-crm` (or equivalent)

### Safe Harbor Commitment:
We will not initiate legal action against security researchers who:
1. Make a good-faith effort to avoid privacy violations, destruction of data, and service interruption.
2. Only interact with synthetic test accounts they own or have explicit authorization to inspect.
3. Allow reasonable time for remediation before making any public disclosure.
4. Do not extort compensation or access customer records.

### Researcher SLA Commitments:
- **Initial Acknowledgement**: Within **24 business hours**.
- **Triage & Validation**: Within **48 business hours**.
- **Remediation & Patch Deployment**:
  - Critical (P1): Target **< 7 business days**.
  - High (P2): Target **< 14 business days**.
  - Medium/Low (P3/P4): Target **< 30 business days**.
- **Public Disclosure**: Coordinated release following patch availability and verification.

---

## 5. Mandatory Regulatory Breach Notification Protocols

### GDPR Article 33 / 34 (EU Users):
- If personal data breach is confirmed: Notify the relevant Supervisory Authority within **72 hours** of becoming aware of the breach.
- If breach presents high risk to individuals' rights: Notify affected data subjects without undue delay with clear remediation instructions.

### SOC2 Type II Trust Services Criteria Notification:
- Notify enterprise customer security contacts within **24 hours** of confirming an unauthorized breach affecting their tenant data.
- Maintain immutable, cryptographically verifiable audit records of all forensic investigations.
