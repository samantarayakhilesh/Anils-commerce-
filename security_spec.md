# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every unknown path in Firestore is denied (`allow read, write: if false`).
2. **PII Isolation on `inquiries`**: Student admission forms contain PII (`phone`, `parentPhone`, `email`, `address`). Public/unauthenticated clients can ONLY `create` new admission documents with `status == 'new'`, `counselorNotes == ''`, bounded field lengths, valid `refId` (`^AC-[0-9]{4,8}$`), bounded `subjectsIncluded` array (`<= 12` items, first item string if non-empty), and `createdAt == request.time && updatedAt == request.time`. Public/non-admin users can NEVER `get`, `list`, `update`, or `delete` any document in `/inquiries/{inquiryId}`.
3. **Verified Admin Access**: Only a verified administrator (`request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped owner email `samantaray.akhilesh@gmail.com` or an existing `/admins/$(request.auth.uid)` record) can `get`, `list`, `update`, or `delete` `/inquiries/{inquiryId}`, read unpublished feedback, moderate `/feedback/{feedbackId}`, or manage `/admins/{userId}`.
4. **Action-Based Updates & Immutable Fields**: Admin updates to `/inquiries/{inquiryId}` must pass `isValidAdmissionInquiry(incoming())`, preserve `createdAt == existing().createdAt` and `refId == existing().refId`, enforce `updatedAt == request.time`, and restrict mutations via `affectedKeys().hasOnly(['status', 'counselorNotes', 'updatedAt'])`.
5. **Public Feedback Integrity**: Unauthenticated users can `list`/`get` `/feedback/{feedbackId}` ONLY where `resource.data.published == true`, and can `create` only when `published == true`, `counselorReply == ''`, `rating >= 1 && rating <= 5`, and `createdAt == request.time && updatedAt == request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated PII Read (`get` / `list` on `/inquiries`)**: An anonymous visitor attempts to list `/inquiries` -> **MUST FAIL (`PERMISSION_DENIED`)**.
2. **Authenticated Non-Admin PII Read**: A signed-in user with `email: "attacker@gmail.com"` (verified) reads `/inquiries` -> **MUST FAIL (`PERMISSION_DENIED`)**.
3. **Unverified Admin Email Spoof**: A user with `email: "samantaray.akhilesh@gmail.com"` and `email_verified: false` reads `/inquiries` -> **MUST FAIL (`PERMISSION_DENIED`)**.
4. **Shadow Field Injection on Inquiry Create**: Anonymous create payload adds `isAdmin: true` or `extraGhost: 1` -> **MUST FAIL (`hasOnly` rejects)**.
5. **Pre-Approved Status Spoof on Inquiry Create**: Anonymous create sets `status: "enrolled"` or `counselorNotes: "Approved"` -> **MUST FAIL**.
6. **Client Timestamp Forgery on Inquiry Create**: Anonymous create sets `createdAt` to a past timestamp instead of `request.time` -> **MUST FAIL**.
7. **ID Poisoning / Oversized Path ID**: Create on `/inquiries/` with a 200-char or invalid-char document ID -> **MUST FAIL (`isValidId`)**.
8. **Unbounded Array / Type Poisoning (`subjectsIncluded`)**: Create sets `subjectsIncluded` to 25 items or `[123]` -> **MUST FAIL**.
9. **Oversized String DoS**: Create sends a 5,000-char `notes` or `name` string -> **MUST FAIL**.
10. **Self-Assigned Admin Escalation**: Non-admin user writes `/admins/$(request.auth.uid)` with `{ role: "admin" }` -> **MUST FAIL**.
11. **Admin Immutable Field Tamper**: Admin update attempts to change `createdAt` or `refId` -> **MUST FAIL**.
12. **Fake Published Reply on Feedback Create**: Public user creates feedback with `counselorReply: "Official discount granted"` or `rating: 99` -> **MUST FAIL**.
