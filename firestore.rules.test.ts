/**
 * Security Rule Verification Matrix for NexusIntelligence
 * Validates the Dirty Dozen attack payloads against DRAFT_firestore.rules / firestore.rules.
 */

export interface DirtyDozenCheck {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCheck[] = [
  {
    id: 1,
    name: 'Unauthenticated Read/Write',
    targetPath: '/users/u1/monthlyRecords/2026-09',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) requires request.auth != null',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    targetPath: '/users/u1/monthlyRecords/2026-09',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedOwner(userId) checks request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Cross-Tenant Profile Read',
    targetPath: '/users/u1/private/profile',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) enforces request.auth.uid == userId',
  },
  {
    id: 4,
    name: 'Cross-Tenant List Query',
    targetPath: '/users/u1/sales',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) && resource.data.ownerId == request.auth.uid',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Create',
    targetPath: '/users/u1/monthlyRecords/2026-09',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidMonthlyRecord requires data.ownerId == userId && data.ownerId == request.auth.uid',
  },
  {
    id: 6,
    name: 'Shadow Field Injection',
    targetPath: '/users/u1/monthlyRecords/2026-09',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'data.keys().hasOnly([...]) rejects unapproved fields like isAdmin',
  },
  {
    id: 7,
    name: 'ID Poisoning',
    targetPath: '/users/u1/sales/bad$id',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId(saleId) requires ^[a-zA-Z0-9_\\-]+$ and size <= 128',
  },
  {
    id: 8,
    name: 'Negative Financial Value',
    targetPath: '/users/u1/monthlyRecords/2026-09',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidMonthlyRecord enforces revenue >= 0 && expenses >= 0',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    targetPath: '/users/u1/monthlyRecords/2026-09',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
  {
    id: 10,
    name: 'Immutable Field Mutation',
    targetPath: '/users/u1/monthlyRecords/2026-09',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt && affectedKeys().hasOnly([...])',
  },
  {
    id: 11,
    name: 'Oversized String DoS',
    targetPath: '/users/u1/sales/sale-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'data.productName.size() <= 120',
  },
  {
    id: 12,
    name: 'Unlisted Collection Access',
    targetPath: '/unlistedCollection/doc1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'Global Safety Net match /{document=**} { allow read, write: if false; }',
  },
];
