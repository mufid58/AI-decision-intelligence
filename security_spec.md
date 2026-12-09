# Security Specification — NexusIntelligence BI Platform

## 1. Data Invariants
1. Every document in `/users/{userId}/private/profile`, `/users/{userId}/monthlyRecords/{recordId}`, `/users/{userId}/sales/{saleId}`, and `/users/{userId}/expenses/{expenseId}` belongs strictly to the authenticated, email-verified user whose UID equals `{userId}` and `data.ownerId`.
2. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time` at write time.
3. All numeric financial fields (`revenue`, `expenses`, `customers`, `productsSold`, `unitsSold`, `unitPrice`, `totalRevenue`, `amount`) must be valid non-negative numbers within strict bounds.
4. All document IDs (`userId`, `recordId`, `saleId`, `expenseId`) must match `^[a-zA-Z0-9_\\-]+$` with length <= 128.
5. `period` must match `^\\d{4}-(0[1-9]|1[0-2])$` and `date` must match `^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$`.
6. No shadow or extra keys are permitted (`keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: Reading `/users/u1/monthlyRecords/2026-09` with `auth == null`.
2. **Unverified email write**: Writing with `auth.token.email_verified == false`.
3. **Cross-tenant read**: User `u2` reading `/users/u1/private/profile` or `/users/u1/monthlyRecords/2026-09`.
4. **Cross-tenant list**: User `u2` listing `/users/u1/sales`.
5. **Identity spoofing on create**: User `u1` creating `/users/u1/monthlyRecords/2026-09` with `ownerId: "u2"`.
6. **Shadow field injection**: User `u1` creating a `MonthlyRecord` with an extra key `isAdmin: true`.
7. **ID poisoning**: Creating `/users/u1/sales/bad$id..with..chars` or a 500-char ID.
8. **Negative financial value**: Creating a `MonthlyRecord` with `revenue: -5000`.
9. **Client timestamp forgery**: Creating a `MonthlyRecord` with a hardcoded past `createdAt` instead of `request.time`.
10. **Immutable field mutation**: Updating `createdAt` or `ownerId` on an existing `MonthlyRecord`.
11. **Oversized string DoS**: Creating a `SaleRecord` with a 5,000-character `productName`.
12. **Blanket root read/write**: Reading or writing `/unlistedCollection/doc1`.
