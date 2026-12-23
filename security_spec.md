# KINETIX Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Orders can only be created by signed-in, email-verified users with `userId == request.auth.uid`, initial `status == 'new'`, and `webhookStatus == 'pending'`.
2. Buyers can only read/list their own orders (`resource.data.userId == request.auth.uid`). Only verified admins can list all orders, change fulfillment `status`, or delete orders.
3. User profiles (`users/{userId}`) contain PII and are strictly isolated to `request.auth.uid == userId` or verified admins. No role/privilege fields are permitted.
4. Webhook settings (`settings/webhook`) contain outbound endpoint credentials and are readable/writable strictly by verified admins (`email_verified == true` and matching bootstrapped admin email or `/admins/{uid}`).
5. All timestamps (`createdAt`, `updatedAt`) are enforced to equal `request.time`. All strings and arrays have bounded lengths.

## 2. The Dirty Dozen Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated `create` on `/orders/KX-1`
2. Unverified email (`email_verified: false`) `create` on `/orders/KX-1`
3. Spoofed `userId` (`userId: 'other-user'`) on `/orders/KX-1`
4. Pre-confirmed `status: 'shipped'` on `/orders/KX-1` create
5. Shadow field (`isAdmin: true`) injected into `/orders/KX-1` create
6. Invalid oversized `items` array (11 items) on `/orders/KX-1`
7. Client-forged `createdAt` timestamp on `/orders/KX-1`
8. Non-admin buyer changing `status` to `'confirmed'` on their own order
9. Non-admin buyer reading another user's order via `get` or blanket `list`
10. Non-admin reading `/settings/webhook`
11. Unverified email spoofing the admin email string to access `/settings/webhook`
12. Client writing to `/admins/{uid}` to escalate privileges
