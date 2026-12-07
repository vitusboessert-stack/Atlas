# Atlas Firestore Security Specification

## 1. Data Invariants
1. Every document in `/users/{userId}` and its subcollections (`measurements`, `templates`, `workouts`, `customExercises`) belongs exclusively to `request.auth.uid == userId`.
2. Users must be authenticated and email-verified (`request.auth.token.email_verified == true`).
3. Identity fields (`uid`, `ownerId`) and creation timestamps (`createdAt`) are immutable after creation.
4. Timestamps (`createdAt`, `updatedAt`) must equal `request.time` (server timestamp).
5. All strings and arrays have strict upper size bounds to prevent storage exhaustion.
6. No shadow/arbitrary keys are allowed on create (`hasOnly`) or update (`affectedKeys().hasOnly()`).

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/u1/workouts/w1`.
2. Unverified email user attempting to create `/users/u1`.
3. Cross-user read: `u2` attempting `get` or `list` on `/users/u1/workouts`.
4. Identity spoofing on create: `u1` creating `/users/u1/workouts/w1` with `ownerId: "u2"`.
5. Shadow field injection: `u1` creating `/users/u1` with extra key `isAdmin: true`.
6. Invalid unit enum: `u1` setting `preferredUnit: "stone"` on `/users/u1`.
7. Client timestamp spoofing: `u1` creating `/users/u1/workouts/w1` with a past client timestamp instead of `request.time`.
8. Immutable field tampering: `u1` updating `createdAt` or `uid` on `/users/u1`.
9. Oversized document ID poisoning: `u1` writing to `/users/u1/workouts/` + 300-char ID or invalid characters (`../hack`).
10. Oversized string DoW attack: `u1` writing 300,000-char string to `displayName` or `notes`.
11. Unbounded array attack: `u1` writing 100 items in `workouts.exercises` (limit 30).
12. Cross-user template deletion: `u2` deleting `/users/u1/templates/t1`.
