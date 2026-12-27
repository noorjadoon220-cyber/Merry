# Security Specification — Meridian Motors

## 1. Data Invariants
1. **Default Deny**: Every unmatched path denies all reads and writes.
2. **Identity & Email Verification**: All write operations and PII reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Admin Trust Boundary**: Administrator status is verified strictly via `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or the verified bootstrapped admin email (`noorjadoon220@gmail.com` with `email_verified == true`). No client-supplied roles or custom token claims are trusted.
4. **PII Isolation**: `/testDriveBookings/{bookingId}` contains customer name, email, and phone. Both `get` and `list` explicitly enforce `isAdmin() || resource.data.ownerId == request.auth.uid`.
5. **Catalog Integrity**: `carId` in every booking must match one of the known showroom vehicle IDs (`meridian-s7`, `caldera-rx`, `vanguard-gt`, `solaris-e4`, `nordic-v9`, `apex-k2`).
6. **Immutable Ownership & Timestamps**: `ownerId`, `bookingRef`, and `createdAt` cannot change on update; `createdAt` and `updatedAt` must equal `request.time`.
7. **Terminal State Locking**: Once a booking reaches `completed` or `cancelled`, non-admin owners can no longer modify it.
8. **Strict Action-Based Updates**: Customers can only reschedule (`preferredDate`, `preferredTime`, `notes`, `updatedAt`) or cancel (`status: 'cancelled'`, `updatedAt`). Admins can update status/schedule/notes or delete records.
9. **No Shadow Fields**: `create` enforces exact `hasAll` and `hasOnly` key sets; `update` enforces `affectedKeys().hasOnly(...)` inside every action branch.
10. **Path Variable Hardening**: Every single-doc operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Spoofed Owner on Create**: Customer `uid_a` submits booking with `ownerId: "uid_b"`.
2. **Shadow Field Injection on Create**: Valid booking plus `isAdmin: true`.
3. **Unverified Admin Email Spoof**: Token email equals `noorjadoon220@gmail.com` with `email_verified: false`.
4. **Client Timestamp Forgery**: `createdAt` set to a historical client timestamp instead of `request.time`.
5. **Invalid Catalog Car ID**: `carId: "fake-hypercar-999"`.
6. **Status Shortcutting on Create**: Customer submits booking with `status: "confirmed"`.
7. **Customer Self-Confirm on Update**: Owner attempts to change `status` from `"pending"` to `"confirmed"`.
8. **Terminal State Mutation**: Owner tries to reschedule a booking whose `status` is `"cancelled"` or `"completed"`.
9. **Cross-User PII Get/List**: Signed-in user `uid_b` reads or lists `uid_a`'s bookings.
10. **Value Poisoning on Update**: Owner updates `notes` with a 10,000-character string.
11. **ID Poisoning**: Creating a document at `/testDriveBookings/` with an ID containing spaces or > 128 characters.
12. **Self-Promotion in `/admins`**: Authenticated user attempts `setDoc('/admins/{ownUid}', { email: ... })`.
