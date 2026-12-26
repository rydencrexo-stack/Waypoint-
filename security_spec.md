# WAYPOINT Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **PII Isolation**: Private account fields (`email`, `phone`) live exclusively in `/users/{userId}` and are readable only by `owner` (`request.auth.uid == userId`) or `admin`. Public marketplace discovery uses `/studentProfiles/{userId}` and `/businessProfiles/{userId}`, which omit private email/phone.
2. **No Self-Assigned Admin**: Users may only register as `student` or `business` (`role in ['student', 'business']`). Admin privilege is granted strictly via `/admins/{uid}` existence check or verified runtime admin email (`request.auth.token.email == 'atharva.main.co@gmail.com' && request.auth.token.email_verified == true`).
3. **Immutable Ownership & Timestamps**: `ownerId`, `studentId`, `businessId`, `projectId`, `assignmentId`, and `createdAt` cannot be modified after creation. Writes validate `request.time` server timestamps where required.
4. **Participant-Only Workspace & Chat**: `/assignments/{assignmentId}` and its subcollection `/assignments/{assignmentId}/messages/{messageId}` are readable and writable exclusively by the assigned student, hiring business, or verified admin.
5. **Strict Schema Keys & Size Caps**: Every document creation enforces `keys().hasAll(...)` and `keys().hasOnly(...)`, string `.size()` ceilings, bounded array `.size() <= MAX`, and regex ID validation `^[a-zA-Z0-9_\-]+$`.
6. **Terminal State Locking**: Completed/rejected/resolved documents reject subsequent non-admin mutations.

## 2. The "Dirty Dozen" Payloads
1. **Admin Self-Escalation**: Creating `/users/attacker` with `role: "admin"` -> DENIED.
2. **Unverified Admin Email Spoof**: Accessing admin routes with `email: "atharva.main.co@gmail.com"` and `email_verified: false` -> DENIED.
3. **Cross-User PII Read**: Authenticated Student A reading `/users/studentB` -> DENIED.
4. **Shadow Field Injection**: Updating `/studentProfiles/uid` with ghost key `verified: true` -> DENIED.
5. **Project Ownership Hijack**: Updating `/projects/p1` with `ownerId: "attacker"` -> DENIED.
6. **Duplicate / Spoofed Application**: Creating `/applications/a1` with `studentId: "someoneElse"` -> DENIED.
7. **Unauthorized Workspace Read**: Third-party student listing `/assignments/asg1/messages` -> DENIED.
8. **Fake Payment Completion**: Student updating `/payments/pay1` to `status: "completed"` -> DENIED.
9. **Resource Exhaustion String**: Creating a project with a 50,000-character `title` -> DENIED.
10. **ID Poisoning**: Creating `/projects/bad$id!@#` -> DENIED.
11. **Terminal State Reopen**: Non-admin changing completed assignment back to `active` -> DENIED.
12. **Blanket Unscoped Query**: Calling `list` on `/notifications` without scoping to `resource.data.userId == request.auth.uid` -> DENIED.

## 3. Verification Mapping
Every rule in `firestore.rules` enforces:
- Authentication check (`request.auth != null`) before DB reads.
- `isValidId(id)` on single-document operations.
- Standalone `isValid[Entity](data)` validators called on both `create` and `update`.
- `affectedKeys().hasOnly(...)` on every action-based update branch.
- `isAdmin()` override checked with `email_verified == true`.
