# ARSP CRM High Availability (HA) & Disaster Recovery (DR) Runbook

## 1. Executive Summary & Availability Objectives

ARSP CRM is engineered to maintain enterprise continuity under severe hardware, network, and data center disruptions.

### Target Service Level Objectives (SLO):
- **Service Availability Target**: **99.99% ("Four Nines")** — Maximum unplanned downtime $\le$ 4.38 minutes/month.
- **Recovery Point Objective (RPO)**: **< 5 minutes** (0 seconds for intra-region database failover via synchronous replication).
- **Recovery Time Objective (RTO)**: **< 15 minutes** for full regional disaster recovery; **< 60 seconds** for automated node failover.

---

## 2. Multi-AZ High Availability Architecture

```
                    ┌──────────────────────────────────────────────┐
                    │      Global Anycast DNS / CDN (Cloudflare)   │
                    └──────────────────────┬───────────────────────┘
                                           │
                    ┌──────────────────────▼───────────────────────┐
                    │      Multi-AZ Application Load Balancer      │
                    │        (AWS ALB / Ingress Controller)        │
                    └───────────┬──────────────────────┬───────────┘
                                │                      │
                 AZ-A (Primary) │                      │ AZ-B (Secondary)
        ┌───────────────────────▼──────┐    ┌──────────▼───────────────────┐
        │  ARSP Backend Replicas (x2)  │    │  ARSP Backend Replicas (x2)  │
        │      (Port 5000, Node.js)    │    │      (Port 5000, Node.js)    │
        └───────────────┬──────────────┘    └──────────┬───────────────────┘
                        │                              │
                        │                              │
        ┌───────────────▼──────────────┐    ┌──────────▼───────────────────┐
        │  PostgreSQL 16 Primary Node  ├────► Synchronous Standby (Hot)    │
        │       (Read-Write 5432)      │    │     (Read-Only Replica)      │
        └───────────────┬──────────────┘    └──────────────────────────────┘
                        │ Streaming Replication
        ┌───────────────▼──────────────┐
        │     etcd Consensus Cluster   │ (Patroni Quorum & Leader Election)
        └──────────────────────────────┘
```

### Architectural Principles:
1. **Stateless Compute**: Backend Express/Node.js instances maintain zero sticky state on local disks. All authentication state is cryptographically self-contained in JWT tokens.
2. **Decoupled Real-Time Sync**: Real-time SSE streams utilize ticket-based handshake authentication (`POST /api/v1/realtime/ticket` -> `GET /api/v1/realtime/stream?token=...`), permitting any healthy backend replica to serve clients without session affinity.
3. **Database Quorum & Fencing**: PostgreSQL high availability is managed via Patroni or AWS RDS Multi-AZ. Distributed consensus guarantees that split-brain scenarios are impossible through automatic node fencing (STONITH).

---

## 3. Failure Scenarios & Recovery Matrix

| Incident Type | Detection Mechanism | Automated Action | Target RTO | Operator Action Required |
| :--- | :--- | :--- | :--- | :--- |
| **Backend Container Crash** | Kubernetes Liveness Probe (`/health/live` fails 3x) | Container restarted immediately by kubelet | < 10s | None (inspect crash log post-event). |
| **Backend Slow Hang / Deadlock** | Kubernetes Readiness Probe (`/health/ready` fails) | Traffic diverted instantly; container killed if liveness fails | < 15s | None. |
| **Primary Database Loss (AZ Crash)** | Patroni heartbeat timeout / AWS RDS health monitor | Hot standby promoted to Primary; DNS/VIP switched | < 60s | Verify sync replication on newly provisioned secondary node. |
| **Sudden Traffic Spike (10x)** | Horizontal Pod Autoscaler (CPU > 70% or Latency > 200ms) | Scale backend pods from 3 to 15 replicas | < 90s | Monitor connection pool saturation. |
| **Total Cloud Region Outage** | Route53 Health Checks fail globally across primary region | Traffic shifted via DNS to secondary standby cloud region | < 15 min | Execute Multi-Region DR Playbook (§5). |

---

## 4. Database Failover & Promotion Mechanics

When the active PostgreSQL primary becomes unresponsive:

### Automated Failover Sequence (Patroni / DCS):
1. **Leader Lease Expiration**: The primary fails to renew its etcd lease within 10 seconds.
2. **Consensus Voting**: The standby node with the highest LSN (Log Sequence Number) wins leadership.
3. **Standby Promotion**:
   ```sql
   SELECT pg_promote();
   ```
4. **Virtual IP / Endpoint Re-assignment**: Database connection strings resolve via virtual IP or CNAME to the promoted node.
5. **Node Fencing**: The failed primary is marked unready and prevented from re-joining without being re-initialized as a standby.

### Manual Emergency Promotion (If DCS fails):
```bash
# On the designated standby server:
su - postgres
pg_ctl promote -D /var/lib/postgresql/16/main

# Verify promotion from read-only to read-write:
psql -c "SELECT pg_is_in_recovery();"
# Expected output: false
```

---

## 5. Catastrophic Multi-Region Disaster Recovery Playbook

In the event of an entire cloud region failure (e.g. `us-east-1` offline):

### Step 1: Declare Disaster Status
The Incident Commander authorizes execution of the Regional DR procedure.

### Step 2: Shift Global Ingress DNS
Update Cloudflare or AWS Route53 Anycast routing:
```bash
aws route53 change-resource-record-sets \
  --hosted-zone-id Z12345678 \
  --change-batch file://dns-failover-dr-region.json
```

### Step 3: Promote Cross-Region Read Replica
```bash
# Promote secondary region database
aws rds promote-read-replica \
  --db-instance-identifier arsp-crm-dr-db
```

### Step 4: Scale Out Application Replicas
```bash
kubectl scale deployment/arsp-crm-backend --replicas=8 -n production --context=dr-cluster
```

### Step 5: Post-Failover Integrity Verification
Run the verification test suite against the disaster recovery endpoint:
```bash
DATABASE_URL="postgresql://...dr-host:5432/arsp_crm" node scripts/backup_database.cjs
```

---

## 6. Disaster Recovery Drill Schedule & Chaos Testing

To guarantee operational readiness, the following drills are mandated:

| Drill Type | Frequency | Methodology | Success Criteria |
| :--- | :--- | :--- | :--- |
| **Pod Termination Chaos** | Weekly (Automated) | Chaos Mesh terminates 25% of backend pods randomly | 0 dropped HTTP 5xx responses; < 50ms latency impact |
| **Database Primary Kill** | Quarterly (Scheduled) | Abruptly kill primary PostgreSQL process during staging load test | Automatic promotion within 60s; 0 lost committed transactions |
| **Full Regional Failover Drill**| Bi-annually | Route 100% of staging traffic to secondary DR region | Full cutover completed in < 15 minutes |
