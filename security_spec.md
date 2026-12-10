# Security Specification — Nuestro Pequeño Mundo (Firestore)

## 1. Data Invariants
1. All world data lives under `/worlds/main` (only `worldId == 'main'` is valid).
2. Subcollections (`sections/catalog`, `memories/{memoryId}`, `questions/{questionId}`) require the parent `/worlds/main` document to exist (`exists(...)`), enforce `worldId == 'main'`, and verify every field type and length bound.
3. Public visitors (the partner opening the romantic gift link) can read (`get` on `worlds/main` and `sections/catalog`, `get`/`list` scoped with `resource.data.worldId == 'main'` on `memories` and `questions`) with zero PII stored.
4. Only the verified bootstrapped admin (`wjpe901@gmail.com` with `email_verified == true`) or an authorized UID in `/admins/{uid}` can `create`, `update`, or `delete` documents.
5. Every write enforces `ownerUid == request.auth.uid`, `updatedAt == request.time`, exact `keys().hasAll(...) && keys().hasOnly(...)`, and `diff(existing()).affectedKeys().hasOnly(...)` on updates.

## 2. The "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. Unauthenticated create/update on `/worlds/main`.
2. Signed-in user with `email_verified: false` claiming admin email `wjpe901@gmail.com`.
3. Non-admin signed-in user trying to write `/admins/{uid}` to escalate privileges.
4. Shadow update adding undeclared ghost field (`isVerified: true`) to `/worlds/main`.
5. Spoofed `ownerUid` different from `request.auth.uid` on `memories` create.
6. Forged client `updatedAt` timestamp not equal to `request.time`.
7. Maliciously long document ID (>128 chars or containing invalid characters) on `memories/{memoryId}`.
8. Resource exhaustion string >450,000 bytes in `imageUrl` or >1,200 bytes in `description`.
9. Invalid `category` enum (`"Hacker"`) on `memories/{memoryId}`.
10. Invalid `correctIndex` out of bounds (`correctIndex >= options.size()`) on `questions/{questionId}`.
11. Deleting `/worlds/main` or `/worlds/main/sections/catalog` (`allow delete: if false`).
12. Unscoped list query on `/worlds` or `/admins` (`allow list: if false`).
