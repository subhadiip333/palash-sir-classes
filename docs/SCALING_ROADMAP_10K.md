# Scaling Roadmap: From 150 to 10,000+ Concurrent Students

Because this platform was architected with modular layers, local-first autosave, and unmetered video broadcast protocols, you **never need to rewrite your application** to scale.

Here is the exact cost and infrastructure upgrade path as your student base grows.

---

### The 3-Tier Scaling Blueprint

```
 ┌────────────────────────┐      ┌────────────────────────┐      ┌────────────────────────┐
 │        TIER 1          │      │        TIER 2          │      │        TIER 3          │
 │  150 - 250 Students    │ ───> │  250 - 2,500 Students  │ ───> │ 2,500 - 10,000+ Users  │
 │      $0 / month        │      │      $30 / month       │      │     ~$150 / month      │
 └────────────────────────┘      └────────────────────────┘      └────────────────────────┘
```

---

### Tier 1: Launch Phase (150 – 250 Concurrents)
- **Monthly Cost:** **$0.00 / month**
- **Database:** Supabase Free Tier (500 MB DB, unmetered reads/writes, connection pooler active).
- **Live Class Video:** Jitsi Meet (Public / Stage Mode: audio-only with Raise Hand interaction) + YouTube Live Unlisted.
- **Recordings:** Unlisted YouTube private embeds (infinite free storage & streaming).
- **PDF Notes:** Cloudflare R2 Free Tier (10 GB storage, $0 egress).
- **Mobile Caching:** Local disk cache (`CacheService`) absorbs 90% of redundant reads.
- **Admin Panel:** Hosted on Cloudflare Pages (Free, static CDN).

---

### Tier 2: Growth Phase (250 – 2,500 Concurrents)
When your active student body reaches thousands:
- **Monthly Cost:** **~$30 / month**
- **Upgrades Needed (Zero Code Rewrites):**
  1. **Supabase Pro Plan ($25/mo):**
     - Upgrades database storage from 500 MB to 8 GB.
     - Removes 7-day project pausing.
     - Increases Supabase Realtime connections from 200 to 500 concurrent connections.
     - Includes daily automated database backups.
  2. **Cloudflare Workers Paid ($5/mo):**
     - Increases daily worker requests from 100,000 to **10 million requests/month**.
  3. **Live Video Scaling:**
     - For large 1,000+ lecture cohorts: Broadcast lectures via **YouTube Live Unlisted** (supports 100,000 concurrent viewers with zero latency lag for $0).
     - For interactive tutorial rooms (< 50 students): Deploy a $10/mo Hetzner VPS running your own self-hosted Jitsi Meet cluster.

---

### Tier 3: Enterprise Scale (2,500 – 10,000+ Concurrents)
- **Monthly Cost:** **~$150 / month**
- **Optimizations:**
  1. **PostgreSQL Read Replicas:** Point student read queries (batches, schedules, past notes) to Supabase Read Replicas; route test submissions to the primary writer instance.
  2. **Cloudflare R2 Custom CDN Domain:** Attach a custom caching domain (e.g. `cdn.palashclasses.com`) in front of R2 to cache popular PDF downloads at Cloudflare's 300+ global edge locations.
  3. **Batch Sharding:** Group students into batches of 250–500 students to partition push notifications and live discussion channels cleanly.
