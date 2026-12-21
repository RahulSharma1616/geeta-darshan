# Geeta Darshan Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & Verified Identity**: Every document under `/users/{userId}`, `/users/{userId}/notes/{noteId}`, and `/users/{userId}/qaHistory/{qaId}` is private to `request.auth.uid == userId` with `request.auth.token.email_verified == true`. No user can read, list, or write another user's study data.
2. **Master Gate**: Notes and Ask Gita history documents can only be created or updated when the parent `/users/{userId}` profile document exists and belongs to the signed-in user.
3. **Immutability & Temporal Integrity**: `ownerId` and `createdAt` are immutable after document creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Volumetric & Type Safety**: Every string, array, integer, and document ID is strictly bounded and type-checked to prevent shadow fields, type poisoning, and storage abuse.
5. **No Global Scraping**: Listing `/users` is strictly denied (`allow list: if false`). Listing subcollections enforces `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uid_alice` with `auth = null`.
2. **Cross-User Read**: `GET /users/uid_alice` with `auth.uid = 'uid_bob'`.
3. **Unverified Email Write**: `CREATE /users/uid_alice` with `email_verified = false`.
4. **Identity Spoofing on Create**: `CREATE /users/uid_alice` with `ownerId: 'uid_bob'`.
5. **Shadow Ghost Field**: `CREATE /users/uid_alice` with extra field `isAdmin: true`.
6. **Immutable Field Tampering**: `UPDATE /users/uid_alice` attempting to modify `createdAt` or `ownerId`.
7. **Client-Forged Timestamp**: `UPDATE /users/uid_alice` with `updatedAt: 2020-01-01T00:00:00Z` instead of `request.time`.
8. **ID Poisoning**: `CREATE /users/uid_alice/notes/bad..id..with..spaces` or 200-char ID.
9. **Orphaned Subcollection Write**: `CREATE /users/uid_alice/notes/2_47` when parent `/users/uid_alice` does not exist.
10. **Oversized Note Value Poisoning**: `CREATE /users/uid_alice/notes/2_47` with 10,000-character `text`.
11. **Array Type Poisoning**: `UPDATE /users/uid_alice` with `bookmarks: [12345]` (number instead of string) or 702 items.
12. **Blanket Collection Scraping**: `LIST /users` by any signed-in user.
