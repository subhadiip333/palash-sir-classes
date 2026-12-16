# Free-Tier Cost Monitoring & Quota Guardrails

To ensure your platform **never incurs unexpected charges** while operating at 150 concurrent students, configure these monitoring limits and alerts.

---

### Free-Tier Quota Thresholds

| Service | Free Monthly Quota | Warning Threshold (Alert at 75%) | Safe Pattern Implemented |
| :--- | :--- | :--- | :--- |
| **Supabase Database** | 500 MB storage | Alert at **375 MB** | Only text and relational foreign keys stored. No binary assets. |
| **Supabase Monthly Active Users** | 50,000 MAUs | Alert at **35,000 MAUs** | Handles your initial 150 students $\approx 330\times$ over. |
| **Cloudflare Workers** | 100,000 requests / day | Alert at **75,000 requests/day** | Cached mobile tokens minimize worker invocations. |
| **Cloudflare R2 Storage** | 10 GB file storage | Alert at **7.5 GB** | Store only PDFs and mock test diagrams. Videos kept as unlisted YouTube archives. |
| **Cloudflare R2 Operations** | 1M Class A (write)<br>10M Class B (read) | Alert at **750,000 Class A** | Student devices cache downloaded PDFs locally on disk. |
| **Firebase Cloud Messaging** | Unlimited (100% Free) | No limit | Topic broadcasts (`batch_xyz`) keep compute load at zero. |

---

### Step-by-Step Alerting Setup

#### 1. Supabase Billing & Usage Notifications
1. Go to [Supabase Dashboard](https://supabase.com/dashboard) -> **Organization > Settings > Billing**.
2. Enable **Usage-based alerts** and set your threshold notification email to `admin@palashclasses.com`.
3. Under **Database Settings**, confirm that **Spend Cap** is turned **ON**.
   > *When the Spend Cap is on, Supabase will never automatically charge your credit card; operations simply throttle if limits are reached rather than creating surprise bills.*

#### 2. Cloudflare Usage Alerts
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com) -> **Notifications > Add**.
2. Select **Workers and Pages** -> Alert Type: **Worker Daily Request Limit Warning**.
3. Set alert to trigger when requests cross **70,000 / day**.
4. Set destination to your email address or Discord/Slack webhook.

#### 3. Database Health Monitoring Query
Run this query weekly in Supabase SQL Editor to monitor table sizes and row counts:

```sql
SELECT 
    schemaname,
    relname AS table_name,
    n_live_tup AS active_rows,
    pg_size_pretty(pg_total_relation_size(relid)) AS total_disk_size
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC;
```
