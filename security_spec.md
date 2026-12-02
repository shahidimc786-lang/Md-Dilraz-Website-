# BMZ MOBILE Firestore Security Specification

## 1. Data Invariants

1. **Public Read, Admin-Only Write**: Every visitor may browse `/products`, `/banners`, and `/storeSettings` without creating an account (`get`, `list`), while `create`, `update`, and `delete` strictly require a verified Google admin (`request.auth.token.email_verified == true` and either the bootstrapped admin email `shahidimc786@gmail.com` or an entry in `/adminEmails/{lowercaseEmail}`).
2. **PII Isolation on Admin Allowlist**: `/adminEmails/{emailId}` is never publicly readable or listable. A signed-in verified user may only `get` their own lowercase email doc to check authorization, and only verified admins may `list`, `create`, or `delete` admin entries.
3. **Strict Schema & Volumetric Bounds**: All writes validate required keys (`hasAll`), forbid shadow keys (`hasOnly`), verify data types, bound string and array sizes, and validate document IDs (`^[a-zA-Z0-9_\-]+$` for products/banners/settings, lowercase email regex for `adminEmails`).
4. **Temporal & Identity Integrity**: `createdAt` and `updatedAt` must equal `request.time`; `createdAt` is immutable on update; `updatedBy` / `addedBy` must match `request.auth.uid`.
5. **One Verified Rating Per User Per Product**: `/productRatings/{ratingId}` enforces `ratingId == incoming().productId + '__' + request.auth.uid`, verified Google Auth (`email_verified == true`), integer stars `1..5`, and author-or-admin deletion only.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)

1. **Unauthenticated Product Create**: Anonymous visitor tries `setDoc('/products/hack-1', validProduct)`.
2. **Non-Admin Signed-In Product Create**: Random authenticated Google user (`other@gmail.com`) tries `setDoc('/products/hack-2', validProduct)`.
3. **Unverified Admin Email Spoof**: User with `email: 'shahidimc786@gmail.com'` and `email_verified: false` tries to write `/products/hack-3`.
4. **Shadow Field Injection on Product**: Admin tries `create` with extra field `isVerified: true` (blocked by `keys().hasOnly(...)`).
5. **Missing Required Field on Product**: Admin tries `create` omitting `inStock` (blocked by `keys().hasAll(...)`).
6. **Oversized Document ID Poisoning**: Admin tries `setDoc('/products/' + 'a'.repeat(200), ...)` (blocked by `isValidId`).
7. **Invalid Path Traversal / Junk ID**: Admin tries `setDoc('/products/bad$id!', ...)` (blocked by `isValidId`).
8. **Client-Forged Timestamp**: Admin sends `createdAt: Timestamp.fromMillis(1000)` instead of `serverTimestamp()` (`request.time`).
9. **Immutable `createdAt` Tampering on Update**: Admin updates a product while altering `createdAt`.
10. **Identity Spoofing on `updatedBy`**: Admin sets `updatedBy: 'someone-else-uid'` instead of `request.auth.uid`.
11. **Non-Admin Listing `/adminEmails`**: Signed-in customer calls `getDocs('/adminEmails')` (blocked by `allow list: if isAdmin()`).
12. **Self-Promotion in `/adminEmails`**: Signed-in customer tries `setDoc('/adminEmails/attacker@gmail.com', ...)` (blocked by `allow create: if isAdmin()`).
