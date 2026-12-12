# Security Specification — Nuestro Pequeño Mundo (Firestore)

## 1. Data Invariants
1. All world data lives under `/worlds/main` (only `worldId == 'main'` is valid).
2. Subcollections (`sections/catalog`, `memories/{memoryId}`, `calendar/{entryId}`, `questions/{questionId}`) require the parent `/worlds/main` document to exist (`exists(...)`), enforce `worldId == 'main'`, and verify every field type and length bound.
3. Public visitors (the partner opening the romantic gift link) can read (`get` on `worlds/main` and `sections/catalog`, `get`/`list` scoped with `resource.data.worldId == 'main'` on `memories`, `calendar`, and `questions`) with zero PII stored.
4. Only the verified bootstrapped admin (`wjpe901@gmail.com` with `email_verified == true`) or an authorized UID in `/admins/{uid}` can `create`, `update`, or `delete` `/worlds/main`, `/sections/catalog`, `/questions/*`, and edit/delete existing `/memories/*`.
5. Partner sessions (using Firebase Anonymous Auth `isSignedIn()` or verified admin) can `create` new photo memories in `/worlds/main/memories/{memoryId}` (with `ownerUid == request.auth.uid`, strict size limits) and `create`/`update` daily records in `/worlds/main/calendar/{entryId}` (keeping `ownerUid`, `worldId`, and `date == entryId` immutable, enforcing `lastUpdatedByUid == request.auth.uid`, and limiting updates via `affectedKeys().hasOnly(...)`).
6. Every write enforces `updatedAt == request.time`, exact `keys().hasAll(...) && keys().hasOnly(...)`, and `diff(existing()).affectedKeys().hasOnly(...)` on updates.

## 2. The "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. Unauthenticated create/update on `/worlds/main`, `/worlds/main/memories/{memoryId}`, or `/worlds/main/calendar/{entryId}`.
2. Signed-in user with `email_verified: false` claiming admin email `wjpe901@gmail.com` trying to modify `/worlds/main`.
3. Non-admin signed-in user trying to write `/admins/{uid}` to escalate privileges.
4. Shadow update adding undeclared ghost field (`isVerified: true`) to `/worlds/main` or `/worlds/main/calendar/{entryId}`.
5. Spoofed `ownerUid` different from `request.auth.uid` on `memories` or `calendar` create, or mutating `ownerUid` on `calendar` update.
6. Forged client `updatedAt` timestamp not equal to `request.time`.
7. Maliciously long document ID (>128 chars) or mismatched date ID (`entryId != date`) on `calendar/{entryId}`.
8. Resource exhaustion string >450,000 bytes in `imageUrl` or >800 bytes in `reason`.
9. Invalid `category` enum (`"Hacker"`) on `memories/{memoryId}` or invalid `status` (`"maybe"`) on `calendar/{entryId}`.
10. Anonymous user attempting to `update` or `delete` someone else's `memories/{memoryId}` document.
11. Deleting `/worlds/main` or `/worlds/main/sections/catalog` (`allow delete: if false`).
12. Unscoped list query on `/worlds` or `/admins` (`allow list: if false`).
