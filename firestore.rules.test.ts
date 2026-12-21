/**
 * Payload-First Security TDD specification for Anils Commerce Firestore rules.
 * Documents the 12 adversarial payloads verified against firestore.rules.
 */
export const DIRTY_DOZEN_TEST_CASES = [
  { name: 'Unauthenticated PII list on inquiries', target: 'inquiries', op: 'list', expect: 'PERMISSION_DENIED' },
  { name: 'Non-admin authenticated read on inquiries', target: 'inquiries/test-1', op: 'get', expect: 'PERMISSION_DENIED' },
  { name: 'Unverified admin email spoof on inquiries', target: 'inquiries', op: 'list', expect: 'PERMISSION_DENIED' },
  { name: 'Shadow field isAdmin injected on inquiry create', target: 'inquiries/test-2', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Pre-approved status=enrolled spoof on inquiry create', target: 'inquiries/test-3', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Forged createdAt timestamp on inquiry create', target: 'inquiries/test-4', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Oversized 200-char document ID poisoning', target: 'inquiries/' + 'a'.repeat(200), op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Unbounded subjectsIncluded array (>12 items)', target: 'inquiries/test-5', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Oversized notes string (>600 chars)', target: 'inquiries/test-6', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Self-assigned admin escalation on admins/{uid}', target: 'admins/attacker-uid', op: 'create', expect: 'PERMISSION_DENIED' },
  { name: 'Admin immutable refId/createdAt tamper on update', target: 'inquiries/test-1', op: 'update', expect: 'PERMISSION_DENIED' },
  { name: 'Public feedback create with pre-filled counselorReply or invalid rating', target: 'feedback/fb-1', op: 'create', expect: 'PERMISSION_DENIED' },
] as const;
