# Stayhard Firestore Security Specification (Phase 0)

## Data Invariants
1. **Strict Ownership Isolation**: Every document in `/users/{userId}` and all subcollections (`dayLogs`, `challenges`, `urges`, `journalEntries`, `relapses`, `reminders`) can ONLY be read, listed, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId` and `data.uid == request.auth.uid`.
2. **Parent Existence (Master Gate)**: No subcollection record (`dayLogs`, `challenges`, `urges`, `journalEntries`, `relapses`, `reminders`) may be created unless `/users/{userId}` already exists (`exists(/databases/$(database)/documents/users/$(userId))`), preventing orphaned records.
3. **Immutable Ownership & Timestamps**: `uid` and `createdAt` may never change on update. `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Schema & Size Guards**: Every document enforces exact `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, numeric range bounds (`mood` 1..5, `intensity` 1..10), and `.size()` caps on every string and array.
5. **Verified Users Only**: All user data reads and writes require `request.auth.token.email_verified == true`.
6. **Zero List Scraping**: Listing `/users` is denied (`allow list: if false`). Listing subcollections enforces `resource.data.uid == request.auth.uid` directly in the rule without `get()`/`exists()` inside list blocks.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read/write** on `/users/userA/dayLogs/2026-11-24`.
2. **Cross-user access**: Authenticated `userB` reads or creates `/users/userA/journalEntries/entry1`.
3. **UID spoofing on create**: Authenticated `userA` writes `/users/userA/urges/urge1` with payload `uid: "userB"`.
4. **Shadow field injection**: `userA` creates `/users/userA` with an unexpected `"role": "admin"` or `"isVerified": true` field.
5. **Unverified email bypass**: Authenticated `userA` with `email_verified: false` attempts write to `/users/userA`.
6. **Orphaned subcollection write**: `userA` writes `/users/userA/dayLogs/2026-11-24` before `/users/userA` exists.
7. **Timestamp spoofing**: `userA` sets `createdAt` to a client-chosen past date instead of `request.time`.
8. **ID poisoning**: `userA` creates `/users/userA/challenges/../../../etc/passwd` or a 500-char ID.
9. **Denial-of-Wallet string bloat**: `userA` sends a 50KB `body` string to `/users/userA/journalEntries/j1`.
10. **Array bloat / poison**: `userA` sends 100 items in `completedChallengeIds` or a number as `completedChallengeIds[0]`.
11. **Immutable field mutation**: `userA` updates `/users/userA/dayLogs/2026-11-24` trying to change `uid` or `createdAt`.
12. **User collection enumeration**: Authenticated `userA` attempts `list` on `/users` collection.
