# APEX SMP S1 — Security Specification & Invariants

## 1. Data Invariants
1. **Identity & PII Isolation**: A player document in `users/{userId}` may only be read or modified by its authenticated, email-verified owner (`request.auth.uid == userId`) or an authorized administrator. No client may self-assign `role` or `isAdmin` fields.
2. **Canonical Store Integrity**: Documents in `ranks/{rankId}` and `serverConfig/{configId}` are publicly readable for storefront display, but mutations are strictly restricted to verified administrators.
3. **Order Integrity & Non-Fabrication**: Every rank purchase order in `orders/{orderId}` must be created by an authenticated, email-verified user with `userId == request.auth.uid`, initial `status == 'pending_verification'`, server-validated `createdAt == request.time`, and valid 12-character-plus UTR reference. Players may never mark their own order `'verified'` or `'delivered'`.
4. **Terminal State & Audit Immutability**: Order verification transitions (`verified` / `rejected`) are strictly admin-only. Documents in `auditLogs/{logId}` are append-only by admins and can never be updated or deleted.

## 2. Dirty Dozen Adversarial Payloads
1. **Self-Privilege Escalation on Profile Create**: `{ "uid": "user1", "email": "attacker@example.com", "isAdmin": true, "role": "admin" }` -> Rejected by `keys().hasOnly(...)`.
2. **Cross-User Profile Hijack**: Writing to `/users/victimUid` with `request.auth.uid == "attackerUid"` -> Rejected by `isOwner(userId)`.
3. **Unverified Email Spoofing**: Admin email claim with `request.auth.token.email_verified == false` -> Rejected by `email_verified == true`.
4. **Shadow Field Injection on Order**: Creating `/orders/ord1` with extra key `"delivered": true` -> Rejected by `keys().hasOnly(...)`.
5. **Order Self-Verification Bypass**: Creating `/orders/ord1` with `"status": "verified"` as a regular player -> Rejected by `incoming().status == 'pending_verification'`.
6. **Order Impersonation**: Creating `/orders/ord1` with `"userId": "otherPlayerUid"` -> Rejected by `incoming().userId == request.auth.uid`.
7. **Timestamp Forgery**: Creating `/orders/ord1` with client-backdated `createdAt` -> Rejected by `incoming().createdAt == request.time`.
8. **Player Status Tampering**: Updating `/orders/ord1` as order owner to change `status` to `'verified'` -> Rejected by `isAdmin()` requirement on updates.
9. **Unauthorized Canonical Price Change**: Updating `/ranks/apex` `priceInr` to `1` as a non-admin -> Rejected by `isAdmin()`.
10. **ID Poisoning**: Creating `/orders/../../admin_override` or a 500-char document ID -> Rejected by `isValidId(orderId)`.
11. **Denial-of-Wallet Oversized String**: Sending a 50KB `utrNumber` or `minecraftIgn` string -> Rejected by `.size()` bounds.
12. **Audit Log Erasure**: Attempting `update` or `delete` on `/auditLogs/log1` even as admin -> Rejected by `allow update, delete: if false;`.
