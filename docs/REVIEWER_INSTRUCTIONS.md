# Google Play Console: Reviewer Access Instructions

Google Play review engineers test the app before approval. You must provide them with active demo student credentials under **App access > All or some functionality is restricted**.

---

### Reviewer Credentials

- **Username / Email:** `demo-student@palashclasses.com`
- **Password:** `DemoStudentPass@2026`
- **Assigned Batch:** `Morning Batch Alpha`

---

### Reviewer Instructions to Enter in Play Console:

```text
Welcome Google Play Review Team!
1. Sign in with the provided test student credentials.
2. The home screen immediately renders the student's enrolled batch ("Morning Batch Alpha").
3. Tap on the batch to explore:
   - "Live" tab: Displays scheduled live classes with interactive stage audio/video.
   - "Recordings" tab: Displays past video lectures.
   - "Notes" tab: Displays study PDFs with secure Cloudflare R2 downloads.
   - "Tests" tab: Displays timed mock exams with local autosave and instant scoring.
4. Account deletion compliance is accessible anytime under My Profile -> Delete Account & Data, as well as via our public compliance link.
```

---

### How to Create This User in Supabase:
1. Open Supabase Dashboard -> **Authentication > Users > Add user**.
2. Email: `demo-student@palashclasses.com`
3. Password: `DemoStudentPass@2026`
4. Confirm user directly.
5. In Supabase SQL Editor, run:
```sql
INSERT INTO public.batch_enrollments (batch_id, student_id, is_active)
VALUES (
    (SELECT id FROM public.batches LIMIT 1),
    (SELECT id FROM public.profiles WHERE email = 'demo-student@palashclasses.com'),
    true
)
ON CONFLICT DO NOTHING;
```
