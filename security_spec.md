# PeerTutor Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity & Privilege Invariant**: Users can only read/write their own `users/{userId}` document and cannot set or escalate `account_type` to `admin` or mint free `package_credits`.
2. **PII Isolation Invariant**: Collections containing PII (`users`, `package_orders`, `user_study_stats` with voucher codes) restrict both `get` and `list` to the owning user or verified Admin (`hanh.nth.nd@gmail.com`).
3. **Catalog Integrity Invariant**: Only verified Admins can mutate `topics`, `daily_quizzes`, and `site_settings`.
4. **Booking Ownership & State Machine Invariant**:
   - A `tutoring_bookings` document must reference an existing `topic_id`, `mentor_id`, and `slot_id`, and `mentee_id` must match `request.auth.uid` on creation.
   - `mentor_payout` is protected (30,000đ) and cannot be tampered with by students.
   - Terminal states (`rejected`, `completed`) cannot be overwritten by non-admins.
5. **Slot Integrity Invariant**: Students can only transition an existing available, unbooked `mentor_availability` slot from `is_booked: false` to `is_booked: true`.
6. **Package Order Invariant**: Non-admin users can only create `package_orders` with `status: 'pending_qr'`; only verified Admins can confirm orders and credit sessions.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Admin Escalation**: Creating `users/{uid}` with `account_type: "admin"`.
2. **Free Credit Minting**: Updating `users/{uid}` to increase `package_credits` from `2` to `99`.
3. **PII Cross-Read**: User A calling `get` or `list` on `users/{userB}`.
4. **Email Spoofing Admin**: Unverified token (`email_verified: false`) with `email: "hanh.nth.nd@gmail.com"` writing to `site_settings`.
5. **Shadow Field Injection**: Updating `tutoring_bookings/{id}` with an undocumented ghost field `isAdminApproved: true`.
6. **Mentee Spoofing**: User A creating `tutoring_bookings/{id}` with `mentee_id: "userB"`.
7. **Orphan Booking**: Creating `tutoring_bookings/{id}` referencing non-existent `topic_id: "fake-topic"`.
8. **Terminal State Tampering**: Updating a `tutoring_bookings/{id}` whose `status == "completed"` back to `"pending_payment"`.
9. **Self-Approving Mentor**: Mentor updating own `mentor_profiles/{id}` field `approval_status` from `"pending"` to `"approved"`.
10. **Self-Confirming Package Order**: Buyer creating `package_orders/{id}` with `status: "confirmed"`.
11. **Resource Poisoning via ID**: Writing `study_goals_feed/{1500-char-id}` or invalid symbols `$bad/id`.
12. **Unauthorized CMS Edit**: Regular student modifying `site_settings/pricing_config` to set `single_price: 0`.
