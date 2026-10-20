# ARSP CRM Database Backup, Restore & Point-in-Time Recovery (PITR) Runbook

## 1. Objectives & Service Level Agreements (SLA)

Data loss in an enterprise CRM disrupts business operations and violates compliance commitments (SOC2 Type II, ISO 27001, GDPR). This runbook defines the architecture, automated procedures, and disaster recovery drills for the ARSP CRM PostgreSQL 16 database.

| Metric | Target SLA | Strategy |
| :--- | :--- | :--- |
| **Recovery Point Objective (RPO)** | **< 5 minutes** | Continuous Write-Ahead Logging (WAL) archiving to immutable cloud storage (e.g. AWS S3 / GCP Cloud Storage). |
| **Recovery Time Objective (RTO)** | **< 15 minutes** | Automated standby promotion or automated snapshot restoration with pg_restore. |
| **Backup Verification Frequency** | **Daily automated test** | Automated headless restore into ephemeral sandbox database with table verification. |

---

## 2. Backup Architecture & Tiers

```
  ┌──────────────────────────────────────────────────────────────┐
  │                 Primary PostgreSQL 16 Node                   │
  │                     (localhost:5432)                         │
  └──────────────┬──────────────────────────────┬────────────────┘
                 │                              │
         Continuous WAL stream                  │ Daily Logical / Physical Dump
                 │                              │
  ┌──────────────▼──────────────┐   ┌───────────▼──────────────────┐
  │   WAL Archive Storage       │   │  Encrypted Daily Snapshots   │
  │   (pg_receivewal / S3)      │   │  (pg_dump -Fc + AES-256)     │
  │   Retention: 30 Days        │   │  Retention: 90 Days / 7 Years│
  └──────────────┬──────────────┘   └───────────┬──────────────────┘
                 │                              │
                 └──────────────┬───────────────┘
                                │
                    ┌───────────▼──────────────┐
                    │ PITR Recovery Engine     │
                    │ Target: restore_to_time  │
                    └──────────────────────────┘
```

### Backup Tiers:
1. **Tier 1: Continuous WAL Archiving (PITR)**:
   All transaction logs (WAL segments) are shipped in real time to encrypted object storage. This enables restoring the database to any individual second within the past 30 days.
2. **Tier 2: Daily Full Logical Snapshots**:
   A daily snapshot generated via `pg_dump` using custom compressed format (`-Fc`). Custom format allows parallel restoration (`pg_restore -j`) and selective table extraction.
3. **Tier 3: Pre-Migration Ad-Hoc Snapshots**:
   Mandatory full backup generated automatically prior to running any DDL schema migration or structural patch.

---

## 3. Automated Daily Backup Procedure

### Command Line Execution:
To generate an encrypted, compressed logical backup of the `arsp_crm` database:

```bash
# 1. Define timestamped archive name
BACKUP_DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="/var/backups/postgres/arsp_crm_${BACKUP_DATE}.dump"

# 2. Execute pg_dump with custom format, compression level 9
pg_dump \
  --dbname="${DATABASE_URL}" \
  --format=custom \
  --compress=9 \
  --no-owner \
  --no-privileges \
  --file="${BACKUP_FILE}"

# 3. Compute SHA256 checksum for audit and integrity verification
sha256sum "${BACKUP_FILE}" > "${BACKUP_FILE}.sha256"

# 4. Encrypt snapshot using OpenSSL AES-256-CBC
openssl enc -aes-256-cbc -salt -pbkdf2 \
  -in "${BACKUP_FILE}" \
  -out "${BACKUP_FILE}.enc" \
  -pass file:/etc/ssl/backup_key.bin

# 5. Push to offsite immutable cloud bucket
aws s3 cp "${BACKUP_FILE}.enc" s3://arsp-crm-backups/daily/ --sse aws:kms
aws s3 cp "${BACKUP_FILE}.sha256" s3://arsp-crm-backups/daily/
```

---

## 4. Point-In-Time Recovery (PITR) Procedure

When recovering from data corruption, accidental drop, or ransomware attack to an exact historical timestamp:

### Step 1: Provision Clean Target Instance
Deploy an empty PostgreSQL 16 instance with identical hardware specifications.

### Step 2: Restore Base Backup
Unpack the latest full physical base backup prior to the incident:
```bash
pg_basebackup -h backup-storage -D /var/lib/postgresql/16/main -Ft -z -P
```

### Step 3: Configure Recovery Target
In `/var/lib/postgresql/16/main/postgresql.conf` (or `recovery.signal`):
```ini
# Enable recovery mode
restore_command = 'aws s3 cp s3://arsp-crm-wal-archives/%f %p'
recovery_target_time = '2026-10-14 14:32:00 UTC'
recovery_target_action = 'promote'
```

### Step 4: Start Recovery & Verify
```bash
# Touch recovery signal file
touch /var/lib/postgresql/16/main/recovery.signal

# Start PostgreSQL service
systemctl start postgresql

# Monitor recovery progress in logs
tail -f /var/log/postgresql/postgresql-16-main.log
# Look for: "recovery stopping at restore point ... archive recovery complete"
```

---

## 5. Logical Restoration with `pg_restore`

To restore a specific snapshot or sandbox environment from a logical `.dump` file:

```bash
# 1. Drop and recreate clean target database
dropdb -h localhost -U postgres arsp_crm_restore_test
createdb -h localhost -U postgres arsp_crm_restore_test

# 2. Parallel restoration using 4 workers
pg_restore \
  -h localhost \
  -U postgres \
  -d arsp_crm_restore_test \
  -j 4 \
  --clean \
  --if-exists \
  --no-owner \
  /var/backups/postgres/arsp_crm_20261014_120000.dump

# 3. Run post-restore vacuum and statistics analyze
psql -h localhost -U postgres -d arsp_crm_restore_test -c "VACUUM ANALYZE;"
```

---

## 6. Retention & Compliance Schedule

| Tier | Window | Encryption | Storage Location | Compliance Mandate |
| :--- | :--- | :--- | :--- | :--- |
| **Active WALs** | 30 Days | AES-256 (KMS) | Multi-AZ Cloud Storage | SOC2 CC7.1 / GDPR |
| **Daily Dumps** | 90 Days | AES-256-CBC | Regional Replication Bucket | ISO 27001 A.12.3.1 |
| **Monthly Snapshots**| 12 Months | Cloud Object Lock (WORM) | Cold Archive (Glacier) | Financial Audit Standard |
| **Annual Archives** | 7 Years | Immutable Write-Once | Deep Archive Tier | Statutory Enterprise Tax Law |

---

## 7. Automated Backup Verification Script

ARSP CRM includes an automated verification utility located at `scripts/backup_database.cjs`. This utility connects to the active database, queries entity schemas and row counts, generates a verified database dump or manifest, computes SHA256 checksums, and verifies table integrity.

Run verification with:
```bash
node scripts/backup_database.cjs
```
