import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  addDoc,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// CRITICAL: Pass firebaseConfig.firestoreDatabaseId explicitly (never rely on '(default)')
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export interface CloudInquiryPayload {
  refId?: string;
  name: string;
  guardianName: string;
  dob: string;
  phone: string;
  parentPhone: string;
  email: string;
  address: string;
  school: string;
  program: string;
  marks10: number;
  marks12: string;
  mode: 'classroom';
  preferredTiming: string;
  includeCrashCourse: boolean;
  quotedFee: number;
  subjectsIncluded: string[];
  notes: string;
}

export interface CloudInquiryRecord {
  id: string;
  refId: string;
  name: string;
  guardianName: string;
  dob: string;
  phone: string;
  parentPhone: string;
  email: string;
  address: string;
  school: string;
  program: string;
  marks10: number;
  marks12: string;
  mode: 'classroom';
  preferredTiming: string;
  includeCrashCourse: boolean;
  quotedFee: number;
  subjectsIncluded: string[];
  notes: string;
  status: 'new' | 'contacted' | 'enrolled' | 'closed';
  counselorNotes: string;
  source: string;
  createdAt: string;
  updatedAt: string;
  storageSource: 'cloud';
}

export interface CloudFeedbackPayload {
  refId?: string;
  studentName: string;
  course: string;
  faculty: string;
  category: string;
  rating: number;
  wouldRecommend: boolean;
  message: string;
}

export interface CloudFeedbackRecord {
  id: string;
  refId: string;
  studentName: string;
  course: string;
  faculty: string;
  category: string;
  rating: number;
  wouldRecommend: boolean;
  message: string;
  published: boolean;
  counselorReply: string;
  createdAt: string;
}

function clampStr(val: unknown, maxLen: number): string {
  return String(val ?? '')
    .trim()
    .slice(0, maxLen);
}

function timestampToIso(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) return ts;
  return new Date().toISOString();
}

export function generateInquiryRefId(): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  return `AC-${num}`;
}

export function generateFeedbackRefId(): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  return `FB-${num}`;
}

export async function saveAdmissionInquiryToFirestore(
  input: CloudInquiryPayload
): Promise<{ id: string; refId: string }> {
  const rawRef = clampStr(input.refId, 20);
  const refId = /^AC-[0-9]{4,8}$/.test(rawRef) ? rawRef : generateInquiryRefId();
  const marks10Num = Number(input.marks10);
  const clampedMarks10 = Number.isFinite(marks10Num)
    ? Math.min(100, Math.max(30, Math.round(marks10Num * 10) / 10))
    : 30;
  const quotedFeeNum = Number(input.quotedFee);
  const clampedFee = Number.isFinite(quotedFeeNum)
    ? Math.min(200000, Math.max(0, Math.round(quotedFeeNum)))
    : 0;
  const subjectsIncluded = Array.isArray(input.subjectsIncluded)
    ? input.subjectsIncluded
        .map((s) => clampStr(s, 140))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const sourceHost =
    typeof window !== 'undefined' ? clampStr(window.location.hostname || 'web', 120) : 'web';

  const docPayload = {
    refId,
    name: clampStr(input.name, 80),
    guardianName: clampStr(input.guardianName, 80),
    dob: clampStr(input.dob, 20),
    phone: clampStr(input.phone, 20),
    parentPhone: clampStr(input.parentPhone, 20),
    email: clampStr(input.email, 120),
    address: clampStr(input.address, 220),
    school: clampStr(input.school, 140),
    program: clampStr(input.program, 60),
    marks10: clampedMarks10,
    marks12: clampStr(input.marks12, 30),
    mode: 'classroom' as const,
    preferredTiming: clampStr(input.preferredTiming, 60) || 'Morning Batch (07:00 AM – 11:30 AM)',
    includeCrashCourse: Boolean(input.includeCrashCourse),
    quotedFee: clampedFee,
    subjectsIncluded,
    notes: clampStr(input.notes, 600),
    status: 'new' as const,
    counselorNotes: '',
    source: sourceHost,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'inquiries'), docPayload);
    return { id: ref.id, refId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'inquiries');
  }
}

export async function listCloudInquiriesFromFirestore(): Promise<CloudInquiryRecord[]> {
  if (!auth.currentUser) return [];
  const path = 'inquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        refId: clampStr(data.refId, 20),
        name: clampStr(data.name, 80),
        guardianName: clampStr(data.guardianName, 80),
        dob: clampStr(data.dob, 20),
        phone: clampStr(data.phone, 20),
        parentPhone: clampStr(data.parentPhone, 20),
        email: clampStr(data.email, 120),
        address: clampStr(data.address, 220),
        school: clampStr(data.school, 140),
        program: clampStr(data.program, 60),
        marks10: Number(data.marks10) || 0,
        marks12: clampStr(data.marks12, 30),
        mode: 'classroom',
        preferredTiming: clampStr(data.preferredTiming, 60),
        includeCrashCourse: Boolean(data.includeCrashCourse),
        quotedFee: Number(data.quotedFee) || 0,
        subjectsIncluded: Array.isArray(data.subjectsIncluded)
          ? data.subjectsIncluded.map((s) => String(s))
          : [],
        notes: clampStr(data.notes, 600),
        status: (['new', 'contacted', 'enrolled', 'closed'].includes(String(data.status))
          ? String(data.status)
          : 'new') as CloudInquiryRecord['status'],
        counselorNotes: clampStr(data.counselorNotes, 600),
        source: clampStr(data.source, 120),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
        storageSource: 'cloud',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateCloudInquiryInFirestore(
  docId: string,
  updates: { status: 'new' | 'contacted' | 'enrolled' | 'closed'; counselorNotes: string }
): Promise<void> {
  if (!auth.currentUser) throw new Error('Authentication required.');
  const path = `inquiries/${docId}`;
  try {
    await updateDoc(doc(db, 'inquiries', docId), {
      status: updates.status,
      counselorNotes: clampStr(updates.counselorNotes, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudInquiryInFirestore(docId: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Authentication required.');
  const path = `inquiries/${docId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listPublishedFeedbackFromFirestore(): Promise<CloudFeedbackRecord[]> {
  const path = 'feedback';
  try {
    const q = query(collection(db, path), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          refId: clampStr(data.refId, 20),
          studentName: clampStr(data.studentName, 80),
          course: clampStr(data.course, 60),
          faculty: clampStr(data.faculty, 80),
          category: clampStr(data.category, 60),
          rating: Math.min(5, Math.max(1, Number(data.rating) || 5)),
          wouldRecommend: Boolean(data.wouldRecommend),
          message: clampStr(data.message, 600),
          published: Boolean(data.published),
          counselorReply: clampStr(data.counselorReply, 400),
          createdAt: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFeedbackInFirestore(
  input: CloudFeedbackPayload
): Promise<CloudFeedbackRecord> {
  const rawRef = clampStr(input.refId, 20);
  const refId = /^FB-[0-9]{4,8}$/.test(rawRef) ? rawRef : generateFeedbackRefId();
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));

  const payload = {
    refId,
    studentName: clampStr(input.studentName, 80),
    course: clampStr(input.course, 60),
    faculty: clampStr(input.faculty, 80),
    category: clampStr(input.category, 60),
    rating,
    wouldRecommend: Boolean(input.wouldRecommend),
    message: clampStr(input.message, 600),
    published: true,
    counselorReply: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'feedback'), payload);
    return {
      id: ref.id,
      refId,
      studentName: payload.studentName,
      course: payload.course,
      faculty: payload.faculty,
      category: payload.category,
      rating,
      wouldRecommend: payload.wouldRecommend,
      message: payload.message,
      published: true,
      counselorReply: '',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'feedback');
  }
}

export async function signInCounselorWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutCounselorGoogle(): Promise<void> {
  await signOut(auth);
}

export function subscribeCounselorAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export interface AuthorizedCounselorRecord {
  email: string;
  label: string;
  addedBy: string;
  createdAt: string;
}

const COUNSELOR_EMAIL_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export async function listAuthorizedCounselorsFromFirestore(): Promise<AuthorizedCounselorRecord[]> {
  if (!auth.currentUser) return [];
  const path = 'authorized_counselors';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        email: clampStr(data.email || d.id, 120).toLowerCase(),
        label: clampStr(data.label, 80),
        addedBy: clampStr(data.addedBy, 120),
        createdAt: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAuthorizedCounselorInFirestore(
  rawEmail: string,
  label: string
): Promise<AuthorizedCounselorRecord> {
  if (!auth.currentUser?.email) {
    throw new Error('Please sign in with Google first.');
  }
  const email = rawEmail.trim().toLowerCase().slice(0, 120);
  if (!COUNSELOR_EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid Google email address.');
  }
  const safeLabel = clampStr(label, 80);
  const addedBy = auth.currentUser.email.trim().toLowerCase().slice(0, 120);
  const path = `authorized_counselors/${email}`;
  try {
    await setDoc(doc(db, 'authorized_counselors', email), {
      email,
      label: safeLabel,
      addedBy,
      createdAt: serverTimestamp(),
    });
    return {
      email,
      label: safeLabel,
      addedBy,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAuthorizedCounselorInFirestore(rawEmail: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Authentication required.');
  const email = rawEmail.trim().toLowerCase().slice(0, 120);
  const path = `authorized_counselors/${email}`;
  try {
    await deleteDoc(doc(db, 'authorized_counselors', email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
