import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import writeXlsxFile from 'write-excel-file/node';
import type { Sheet, FileContent, Row } from 'write-excel-file/node';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const EXCEL_LEDGER_PATH = path.join(DATA_DIR, 'transactions-ledger.xlsx');
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_ROLLING_BACKUPS = 10;

const CLASS_12_CRASH_COURSE_FEE = 2000;

interface FeeEntry {
  label: string;
  classroom: number;
  online: number;
  installments: string;
}

const FEE_TABLE: Record<string, FeeEntry> = {
  'CA Foundation': {
    label: 'CA Foundation',
    classroom: 6650,
    online: 6650,
    installments: '2 interest-free installments available · Printed books included',
  },
  'CA Intermediate': {
    label: 'CA Intermediate',
    classroom: 12250,
    online: 12250,
    installments: '3 interest-free installments available · 16 mock tests included',
  },
  'CA Final': {
    label: 'CA Final',
    classroom: 20000,
    online: 20000,
    installments: '3 interest-free installments available · Amendment modules included',
  },
  'CMA Foundation': {
    label: 'CMA Foundation',
    classroom: 6650,
    online: 6650,
    installments: '2 interest-free installments available · Printed books included',
  },
  'CMA Intermediate': {
    label: 'CMA Intermediate',
    classroom: 12250,
    online: 12250,
    installments: '3 interest-free installments available · Practical workbooks included',
  },
  'CMA Final': {
    label: 'CMA Final',
    classroom: 20000,
    online: 20000,
    installments: '3 interest-free installments available · Amendment & case modules included',
  },
  'Class XI Commerce': {
    label: 'Class XI Commerce',
    classroom: 9600,
    online: 9600,
    installments: 'Quarterly fee plan available · Printed workbooks & tests included',
  },
  'Class XII Commerce': {
    label: 'Class XII Commerce',
    classroom: 9600,
    online: 9600,
    installments: 'Quarterly fee plan available · Board test series included',
  },
  '+3 1st Year (B.Com Hons)': {
    label: '+3 1st Year (B.Com Hons)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester I & II fee plan available · Past paper bank included',
  },
  '+3 2nd Year (B.Com Hons)': {
    label: '+3 2nd Year (B.Com Hons)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester III & IV fee plan available · Corporate & Tax workbooks included',
  },
  '+3 3rd Year (B.Com Hons)': {
    label: '+3 3rd Year (B.Com Hons)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester V & VI fee plan available · GST & FM mock series included',
  },
  'B.Com (Hons/Prog)': {
    label: 'B.Com (Hons/Prog)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester-wise payment available · Past paper bank included',
  },
};

const COURSE_SUBJECTS: Record<string, string[]> = {
  'Class XI Commerce': [
    'Financial Accounting (Journal, Ledger, BRS & Final Accounts)',
    'Business Studies & Management Principles',
    'Microeconomics & Statistics for Economics',
    'Business Mathematics / Applied Maths',
  ],
  'Class XII Commerce': [
    'Accountancy (Partnership, Company Accounts & Cash Flow)',
    'Business Studies (Management, Finance & Marketing)',
    'Macroeconomics & Indian Economic Development',
    'Costing / Business Mathematics (Board Electives & PYQs)',
  ],
  '+3 1st Year (B.Com Hons)': [
    'Financial Accounting (Ind AS & Departmental/Branch Accounts)',
    'Business Law (Contract Act, Sale of Goods & LLP)',
    'Business Economics & Quantitative Methods',
    'Cost Accounting Fundamentals & Business Organisation',
  ],
  '+3 2nd Year (B.Com Hons)': [
    'Corporate Accounting (Shares, Debentures & Amalgamation)',
    'Cost & Management Accounting (Budgets & Variance Analysis)',
    'Income Tax Law & Practice (Direct Taxation)',
    'Company Law & Corporate Governance',
  ],
  '+3 3rd Year (B.Com Hons)': [
    'Auditing & Corporate Governance',
    'Indirect Tax Laws (GST & Customs Practice)',
    'Financial Management & Investment Analysis',
    'Business Statistics, Research & Project Work',
  ],
  'B.Com (Hons/Prog)': [
    'Financial & Corporate Accounting',
    'Cost & Management Accounting',
    'Direct & Indirect Taxation (Income Tax & GST)',
    'Business, Company Law & Auditing',
  ],
  'CA Foundation': [
    'Paper 1: Accounting (Descriptive)',
    'Paper 2: Business Laws (Descriptive)',
    'Paper 3: Quantitative Aptitude (Maths, Stats & LR)',
    'Paper 4: Business Economics',
  ],
  'CA Intermediate': [
    'Paper 1: Advanced Accounting',
    'Paper 2: Corporate & Other Laws',
    'Paper 3: Taxation (Direct Tax + GST)',
    'Paper 4: Cost & Management Accounting',
    'Paper 5: Auditing & Ethics',
    'Paper 6: Financial Management & Strategic Management',
  ],
  'CA Final': [
    'Paper 1: Financial Reporting (Ind AS)',
    'Paper 2: Advanced Financial Management (AFM)',
    'Paper 3: Advanced Auditing, Assurance & Ethics',
    'Paper 4: Direct Tax Laws & International Taxation',
    'Paper 5: Indirect Tax Laws (GST & Customs)',
    'Paper 6: Integrated Business Solutions (Multi-Disciplinary)',
  ],
  'CMA Foundation': [
    'Paper 1: Fundamentals of Business Laws & Communication',
    'Paper 2: Fundamentals of Financial & Cost Accounting',
    'Paper 3: Fundamentals of Business Mathematics & Statistics',
    'Paper 4: Fundamentals of Business Economics & Management',
  ],
  'CMA Intermediate': [
    'Paper 5 & 6: Business Laws & Ethics · Financial Accounting',
    'Paper 7 & 8: Direct & Indirect Tax · Cost Accounting',
    'Paper 9 & 10: Operations & Strategic Mgmt · Corp Accounting & Audit',
    'Paper 11 & 12: Financial Mgmt & Data Analytics · Management Accounting',
  ],
  'CMA Final': [
    'Paper 13 & 14: Corporate & Economic Laws · Strategic Financial Mgmt',
    'Paper 15 & 16: Direct Tax & Intl Tax · Strategic Cost Management',
    'Paper 17 & 18: Cost & Management Audit · Corporate Financial Reporting',
    'Paper 19 & 20: Indirect Tax Laws & Practice · Strategic Performance & Valuation',
  ],
};

interface BatchRecord {
  id: string;
  course: string;
  level: string;
  startDate: string;
  timing: string;
  mode: 'Classroom' | 'Live Online';
  seatsLeft: number;
}

type InquiryStatus = 'new' | 'contacted' | 'enrolled' | 'closed';
type DemoStatus = 'pending' | 'confirmed' | 'attended' | 'cancelled';

interface AdmissionInquiry {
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
  mode: 'classroom' | 'online';
  preferredTiming: string;
  includeCrashCourse: boolean;
  quotedFee: number;
  subjectsIncluded: string[];
  notes: string;
  status: InquiryStatus;
  counselorNotes: string;
  createdAt: string;
  updatedAt: string;
}

interface DemoBooking {
  id: string;
  refId: string;
  studentName: string;
  phone: string;
  course: string;
  mode: 'Offline Classroom' | 'Live Interactive Online';
  status: DemoStatus;
  counselorNotes: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

type AllowedAnswerSheetMime = 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';

interface AnswerSheetRecord {
  id: string;
  refId: string;
  studentName: string;
  course: string;
  testTitle: string;
  monthKey?: string;
  score: number;
  maxScore: number;
  percentage: number;
  checkedBy: string;
  remarks: string;
  originalFileName: string;
  storedFileName: string;
  mimeType: AllowedAnswerSheetMime;
  fileSizeBytes: number;
  checkedAt: string;
  updatedAt: string;
}

type TransactionType = 'income' | 'expense';

const INCOME_CATEGORIES = [
  'Tuition Fee',
  'Crash Course Fee',
  'Study Material / Books',
  'Mock Test Series',
  'Other Income',
] as const;

const EXPENSE_CATEGORIES = [
  'Faculty Honorarium / Salary',
  'Campus Rent & Maintenance',
  'Electricity & Internet',
  'Printing & Study Material',
  'Mock Test Evaluation',
  'Marketing & Stationery',
  'Other Expense',
] as const;

const PAYMENT_MODES = ['UPI', 'Cash', 'Bank Transfer', 'Card', 'Cheque'] as const;

interface TransactionRecord {
  id: string;
  refId: string;
  date: string;
  monthKey: string;
  type: TransactionType;
  category: string;
  partyName: string;
  course: string;
  paymentMode: string;
  amount: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface MonthlyExpenseClosing {
  monthKey: string;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  transactionCount: number;
  status: 'open' | 'closed';
  remarks: string;
  closedAt: string;
  updatedAt: string;
}

interface MonthlyExpenseSummary {
  monthKey: string;
  monthLabel: string;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  expenseRatioPct: number;
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
  topExpenseCategory: string;
  expenseBreakdown: { category: string; amount: number; sharePct: number; count: number }[];
  status: 'open' | 'closed';
  remarks: string;
  closedAt: string;
}

interface MonthlyTopperEntry {
  id: string;
  refId: string;
  monthKey: string;
  studentName: string;
  course: string;
  testTitle: string;
  score: number;
  maxScore: number;
  percentage: number;
  remarks: string;
  createdAt: string;
  updatedAt: string;
}

interface PrizeMonthConfig {
  monthKey: string;
  isPrizeMonth: boolean;
  prizeTitle: string;
  prize1: string;
  prize2: string;
  prize3: string;
  distributionNote: string;
  updatedAt: string;
}

interface MonthlyTopStudentRanked {
  id: string;
  refId: string;
  rank: number;
  studentName: string;
  course: string;
  testTitle: string;
  score: number;
  maxScore: number;
  percentage: number;
  remarks: string;
  source: 'merit' | 'sheet';
  prizeAward: string;
  checkedAt: string;
}

interface MonthlyTopperSummary {
  monthKey: string;
  monthLabel: string;
  isPrizeMonth: boolean;
  prizeTitle: string;
  prize1: string;
  prize2: string;
  prize3: string;
  distributionNote: string;
  totalParticipants: number;
  topThree: MonthlyTopStudentRanked[];
  rankings: MonthlyTopStudentRanked[];
}

type FeedbackCategory =
  | 'Teaching Quality & Clarity'
  | 'Study Material & Workbooks'
  | 'Mock Tests & Evaluation'
  | 'Doubt Clearing & Mentorship'
  | 'Classroom & Online Support';

interface StudentFeedbackRecord {
  id: string;
  refId: string;
  studentName: string;
  course: string;
  faculty: string;
  category: FeedbackCategory;
  rating: number;
  wouldRecommend: boolean;
  message: string;
  published: boolean;
  counselorReply: string;
  createdAt: string;
  updatedAt: string;
}

type NoticeCategory = 'announcement' | 'event' | 'holiday';

interface CampusNoticeRecord {
  id: string;
  refId: string;
  category: NoticeCategory;
  title: string;
  dateStr: string;
  details: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StoreData {
  adminAuth: AdminAuthRecord | null;
  batches: BatchRecord[];
  inquiries: AdmissionInquiry[];
  demos: DemoBooking[];
  answerSheets: AnswerSheetRecord[];
  transactions: TransactionRecord[];
  monthlyClosings: MonthlyExpenseClosing[];
  monthlyToppers: MonthlyTopperEntry[];
  prizeMonths: PrizeMonthConfig[];
  feedback: StudentFeedbackRecord[];
  notices: CampusNoticeRecord[];
}

const DEFAULT_BATCHES: BatchRecord[] = [
  {
    id: 'batch-ca-foundation',
    course: 'CA Foundation',
    level: 'May / Sep Attempt',
    startDate: '08 Dec 2026',
    timing: '07:30 AM – 11:30 AM',
    mode: 'Classroom',
    seatsLeft: 14,
  },
  {
    id: 'batch-ca-inter',
    course: 'CA Intermediate (G1 + G2)',
    level: 'Sep / Jan Attempt',
    startDate: '14 Dec 2026',
    timing: '07:00 AM – 01:00 PM',
    mode: 'Classroom',
    seatsLeft: 9,
  },
  {
    id: 'batch-cma-inter',
    course: 'CMA Intermediate (All 8)',
    level: 'June 2027 Attempt',
    startDate: '16 Dec 2026',
    timing: '06:00 PM – 09:00 PM',
    mode: 'Classroom',
    seatsLeft: 18,
  },
  {
    id: 'batch-class-12',
    course: 'Class XII Commerce',
    level: '2026–27 Board Batch',
    startDate: '05 Jan 2027',
    timing: '04:00 PM – 06:30 PM',
    mode: 'Classroom',
    seatsLeft: 11,
  },
  {
    id: 'batch-ca-final',
    course: 'CA Final (FR + AFM + DT)',
    level: 'May 2027 Attempt',
    startDate: '10 Jan 2027',
    timing: '06:45 AM – 09:45 AM',
    mode: 'Classroom',
    seatsLeft: 22,
  },
  {
    id: 'batch-bcom-hons',
    course: '+3 Commerce (1st–3rd Yr) / B.Com',
    level: 'University & Hons Exam Prep',
    startDate: '12 Jan 2027',
    timing: '05:00 PM – 07:30 PM',
    mode: 'Classroom',
    seatsLeft: 16,
  },
];

const DEFAULT_PRIZE_MONTHS: PrizeMonthConfig[] = [
  {
    monthKey: '2026-12',
    isPrizeMonth: true,
    prizeTitle: 'December 2026 Merit Prize Month',
    prize1: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
    prize2: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
    prize3: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
    distributionNote: 'Monthly Top 3 Prizes awarded at Gandhi Nagar Campus assembly',
    updatedAt: '2026-12-15T10:00:00.000Z',
  },
  {
    monthKey: '2026-11',
    isPrizeMonth: true,
    prizeTitle: 'November 2026 Prize Month',
    prize1: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
    prize2: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
    prize3: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
    distributionNote: 'Prizes distributed on 30 Nov 2026 after monthly evaluation',
    updatedAt: '2026-11-30T10:00:00.000Z',
  },
  {
    monthKey: '2026-10',
    isPrizeMonth: true,
    prizeTitle: 'October 2026 Prize Month',
    prize1: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
    prize2: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
    prize3: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
    distributionNote: 'Prizes distributed on 31 Oct 2026 after Grand Mock Series',
    updatedAt: '2026-10-31T10:00:00.000Z',
  },
];

const DEFAULT_MONTHLY_TOPPERS: MonthlyTopperEntry[] = [
  {
    id: 'mt-2026-12-1',
    refId: 'MT-26121',
    monthKey: '2026-12',
    studentName: 'Riya Panda',
    course: 'CA Intermediate',
    testTitle: 'December Grand Accounts & Audit Mock',
    score: 97,
    maxScore: 100,
    percentage: 97.0,
    remarks: 'Full marks in Ind AS consolidation and crisp working notes.',
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'mt-2026-12-2',
    refId: 'MT-26122',
    monthKey: '2026-12',
    studentName: 'Subham Sahoo',
    course: 'Class XII Commerce',
    testTitle: 'December Pre-Board Accountancy Test',
    score: 95,
    maxScore: 100,
    percentage: 95.0,
    remarks: 'Zero calculation errors in Cash Flow Statement and Partnership.',
    createdAt: '2026-12-14T10:05:00.000Z',
    updatedAt: '2026-12-14T10:05:00.000Z',
  },
  {
    id: 'mt-2026-12-3',
    refId: 'MT-26123',
    monthKey: '2026-12',
    studentName: 'Ankita Patro',
    course: '+3 1st Year (B.Com Hons)',
    testTitle: 'December Financial Accounting & Law Evaluation',
    score: 93,
    maxScore: 100,
    percentage: 93.0,
    remarks: 'Strong statutory case citations and balanced final accounts.',
    createdAt: '2026-12-14T10:10:00.000Z',
    updatedAt: '2026-12-14T10:10:00.000Z',
  },
  {
    id: 'mt-2026-12-4',
    refId: 'MT-26124',
    monthKey: '2026-12',
    studentName: 'Debashis Behera',
    course: 'CMA Intermediate',
    testTitle: 'December Cost & Direct Tax Evaluation',
    score: 90,
    maxScore: 100,
    percentage: 90.0,
    remarks: 'Accurate standard variance and marginal costing workings.',
    createdAt: '2026-12-14T10:15:00.000Z',
    updatedAt: '2026-12-14T10:15:00.000Z',
  },
  {
    id: 'mt-2026-11-1',
    refId: 'MT-26111',
    monthKey: '2026-11',
    studentName: 'Priyanka Dash',
    course: 'CA Foundation',
    testTitle: 'November Full Syllabus Evaluation Test',
    score: 96,
    maxScore: 100,
    percentage: 96.0,
    remarks: 'Topped Quantitative Aptitude and Descriptive Accounting.',
    createdAt: '2026-11-28T10:00:00.000Z',
    updatedAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'mt-2026-11-2',
    refId: 'MT-26112',
    monthKey: '2026-11',
    studentName: 'Swayam Patnaik',
    course: '+3 2nd Year (B.Com Hons)',
    testTitle: 'November Corporate & Income Tax Test',
    score: 94,
    maxScore: 100,
    percentage: 94.0,
    remarks: 'Excellent step-by-step PGBP and share forfeiture schedules.',
    createdAt: '2026-11-28T10:05:00.000Z',
    updatedAt: '2026-11-28T10:05:00.000Z',
  },
  {
    id: 'mt-2026-11-3',
    refId: 'MT-26113',
    monthKey: '2026-11',
    studentName: 'Niharika Sahu',
    course: 'Class XI Commerce',
    testTitle: 'November Journal, Ledger & BRS Assessment',
    score: 91.5,
    maxScore: 100,
    percentage: 91.5,
    remarks: 'Clean presentation in Bank Reconciliation and Trial Balance.',
    createdAt: '2026-11-28T10:10:00.000Z',
    updatedAt: '2026-11-28T10:10:00.000Z',
  },
  {
    id: 'mt-2026-11-4',
    refId: 'MT-26114',
    monthKey: '2026-11',
    studentName: 'Bibek Mohapatra',
    course: 'CMA Foundation',
    testTitle: 'November Cost & Law Monthly Test',
    score: 88,
    maxScore: 100,
    percentage: 88.0,
    remarks: 'Strong accuracy in Contract Act case questions.',
    createdAt: '2026-11-28T10:15:00.000Z',
    updatedAt: '2026-11-28T10:15:00.000Z',
  },
  {
    id: 'mt-2026-10-1',
    refId: 'MT-26101',
    monthKey: '2026-10',
    studentName: 'Swati Mishra',
    course: '+3 3rd Year (B.Com Hons)',
    testTitle: 'October GST, Auditing & FM Cumulative Mock',
    score: 95.5,
    maxScore: 100,
    percentage: 95.5,
    remarks: 'Flawless Input Tax Credit computation and Capital Budgeting.',
    createdAt: '2026-10-29T10:00:00.000Z',
    updatedAt: '2026-10-29T10:00:00.000Z',
  },
  {
    id: 'mt-2026-10-2',
    refId: 'MT-26102',
    monthKey: '2026-10',
    studentName: 'Rohan Nayak',
    course: 'CA Intermediate',
    testTitle: 'October Direct & Indirect Tax Series',
    score: 92,
    maxScore: 100,
    percentage: 92.0,
    remarks: 'Clear statutory section references across all answers.',
    createdAt: '2026-10-29T10:05:00.000Z',
    updatedAt: '2026-10-29T10:05:00.000Z',
  },
  {
    id: 'mt-2026-10-3',
    refId: 'MT-26103',
    monthKey: '2026-10',
    studentName: 'Ipsita Jena',
    course: 'Class XII Commerce',
    testTitle: 'October Company Accounts & Economics Mock',
    score: 89.5,
    maxScore: 100,
    percentage: 89.5,
    remarks: 'High precision in National Income numericals and debenture issue.',
    createdAt: '2026-10-29T10:10:00.000Z',
    updatedAt: '2026-10-29T10:10:00.000Z',
  },
];

const ALLOWED_FEEDBACK_FACULTY = [
  'Overall Academy',
  'Dr. B. Hari Prasad Rao',
  'Mr. Suman Shetty',
  'Mrs. Roja',
] as const;

const ALLOWED_FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  'Teaching Quality & Clarity',
  'Study Material & Workbooks',
  'Mock Tests & Evaluation',
  'Doubt Clearing & Mentorship',
  'Classroom & Online Support',
];

const DEFAULT_STUDENT_FEEDBACK: StudentFeedbackRecord[] = [
  {
    id: 'fb-2026-1',
    refId: 'FB-26101',
    studentName: 'Ananya Senapati',
    course: 'CA Intermediate',
    faculty: 'Dr. B. Hari Prasad Rao',
    category: 'Mock Tests & Evaluation',
    rating: 5,
    wouldRecommend: true,
    message:
      'Every checked answer sheet came back with exact step-by-step marking notes on Ind AS and Tax working notes. That helped me jump 18 marks between mocks.',
    published: true,
    counselorReply: 'Thank you, Ananya! Wishing you the very best for your CA Intermediate rank.',
    createdAt: '2026-12-06T11:20:00.000Z',
    updatedAt: '2026-12-06T11:20:00.000Z',
  },
  {
    id: 'fb-2026-2',
    refId: 'FB-26102',
    studentName: 'Pratyush Panigrahi',
    course: 'Class XII Commerce',
    faculty: 'Mr. Suman Shetty',
    category: 'Teaching Quality & Clarity',
    rating: 5,
    wouldRecommend: true,
    message:
      'Company Accounts, Cash Flow Statements, and past board PYQs were practiced in class until everyone got the format right without memorizing blindly.',
    published: true,
    counselorReply: '',
    createdAt: '2026-12-03T16:45:00.000Z',
    updatedAt: '2026-12-03T16:45:00.000Z',
  },
  {
    id: 'fb-2026-3',
    refId: 'FB-26103',
    studentName: 'Debasmita Mohanty',
    course: '+3 3rd Year (B.Com Hons)',
    faculty: 'Mrs. Roja',
    category: 'Study Material & Workbooks',
    rating: 5,
    wouldRecommend: true,
    message:
      'Printed GST & Auditing summary charts made final semester revision calm and structured. Doubt counters right after class saved hours of self-study confusion.',
    published: true,
    counselorReply: '',
    createdAt: '2026-11-26T10:15:00.000Z',
    updatedAt: '2026-11-26T10:15:00.000Z',
  },
];

const ALLOWED_NOTICE_CATEGORIES: NoticeCategory[] = ['announcement', 'event', 'holiday'];

const DEFAULT_CAMPUS_NOTICES: CampusNoticeRecord[] = [
  {
    id: 'ntc-2026-1',
    refId: 'NT-26101',
    category: 'announcement',
    title: 'CA Foundation & Class XII Pre-Board Mock Series Registration Open',
    dateStr: '2026-12-18',
    details: 'Collect test schedules and answer booklets at the Gandhi Nagar office desk before 6:00 PM.',
    active: true,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: 'ntc-2026-2',
    refId: 'NT-26102',
    category: 'event',
    title: 'Workshop: ICAI Answer Presentation & Ind AS Working Notes (10:00 AM)',
    dateStr: '2026-12-22',
    details: 'Interactive session by Dr. B. Hari Prasad Rao in Main Lecture Hall 1 for CA & +3 students.',
    active: true,
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
  },
  {
    id: 'ntc-2026-3',
    refId: 'NT-26103',
    category: 'holiday',
    title: 'Christmas Holiday — Campus & Online Doubt Desk Closed',
    dateStr: '2026-12-25',
    details: 'No morning or evening lectures scheduled on 25 Dec. Regular batches resume 26 Dec.',
    active: true,
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'ntc-2027-1',
    refId: 'NT-27101',
    category: 'holiday',
    title: 'New Year Day Holiday — Regular Classes Resume 02 Jan',
    dateStr: '2027-01-01',
    details: 'Academy closed on 1st January 2027. Test evaluation uploads will continue normally.',
    active: true,
    createdAt: '2026-12-13T10:00:00.000Z',
    updatedAt: '2026-12-13T10:00:00.000Z',
  },
  {
    id: 'ntc-2027-2',
    refId: 'NT-27102',
    category: 'event',
    title: 'December Top 3 Prize Month Award Ceremony (04:30 PM)',
    dateStr: '2027-01-02',
    details: 'Merit trophies, book grants, and fee scholarships awarded to December rank holders.',
    active: true,
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
  },
  {
    id: 'ntc-2027-3',
    refId: 'NT-27103',
    category: 'announcement',
    title: 'Class XII Commerce Crash Course (Revision & PYQs) Batch Starts',
    dateStr: '2027-01-05',
    details: 'Intensive 04:00 PM batch covering Accountancy, Business Studies, Economics, and Costing PYQs.',
    active: true,
    createdAt: '2026-12-11T10:00:00.000Z',
    updatedAt: '2026-12-11T10:00:00.000Z',
  },
];

// Session signing key held in memory when SESSION_SECRET env var is unset
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

// Serialize disk read-modify-write operations so concurrent requests never clobber store.json
let storeLock: Promise<void> = Promise.resolve();

function withStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = storeLock.then(fn, fn);
  storeLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function normalizeStoreData(parsed: Partial<StoreData>): StoreData {
  return {
    adminAuth:
      parsed.adminAuth &&
      typeof parsed.adminAuth.salt === 'string' &&
      typeof parsed.adminAuth.hash === 'string'
        ? parsed.adminAuth
        : null,
    batches:
      Array.isArray(parsed.batches) && parsed.batches.length > 0
        ? parsed.batches.map((b) => ({
            ...b,
            mode: 'Classroom' as const,
          }))
        : [...DEFAULT_BATCHES],
    inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    demos: Array.isArray(parsed.demos) ? parsed.demos : [],
    answerSheets: Array.isArray(parsed.answerSheets) ? parsed.answerSheets : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    monthlyClosings: Array.isArray(parsed.monthlyClosings) ? parsed.monthlyClosings : [],
    monthlyToppers: Array.isArray(parsed.monthlyToppers)
      ? parsed.monthlyToppers
      : [...DEFAULT_MONTHLY_TOPPERS],
    prizeMonths: Array.isArray(parsed.prizeMonths)
      ? parsed.prizeMonths
      : [...DEFAULT_PRIZE_MONTHS],
    feedback: Array.isArray(parsed.feedback)
      ? parsed.feedback
      : [...DEFAULT_STUDENT_FEEDBACK],
    notices: Array.isArray(parsed.notices)
      ? parsed.notices
      : [...DEFAULT_CAMPUS_NOTICES],
  };
}

async function tryRecoverFromLatestBackup(): Promise<StoreData | null> {
  try {
    const entries = await fs.readdir(BACKUPS_DIR);
    const snapshotFiles = entries
      .filter((name) => /^store-\d{4}-\d{2}-\d{2}\.json$/.test(name))
      .sort((a, b) => b.localeCompare(a));

    for (const fileName of snapshotFiles) {
      const candidatePath = path.resolve(BACKUPS_DIR, fileName);
      if (!candidatePath.startsWith(BACKUPS_DIR + path.sep)) continue;
      try {
        const raw = await fs.readFile(candidatePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<StoreData>;
        return normalizeStoreData(parsed);
      } catch {
        continue;
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function writeRollingBackupSnapshot(data: StoreData): Promise<void> {
  try {
    await fs.mkdir(BACKUPS_DIR, { recursive: true });
    const dayKey = new Date().toISOString().slice(0, 10);
    const snapshotPath = path.join(BACKUPS_DIR, `store-${dayKey}.json`);
    const tmpSnapshot = `${snapshotPath}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpSnapshot, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpSnapshot, snapshotPath);

    const entries = await fs.readdir(BACKUPS_DIR);
    const snapshots = entries
      .filter((name) => /^store-\d{4}-\d{2}-\d{2}\.json$/.test(name))
      .sort((a, b) => b.localeCompare(a));
    for (const stale of snapshots.slice(MAX_ROLLING_BACKUPS)) {
      const stalePath = path.resolve(BACKUPS_DIR, stale);
      if (stalePath.startsWith(BACKUPS_DIR + path.sep)) {
        await fs.unlink(stalePath).catch(() => undefined);
      }
    }
  } catch {
    // Rolling snapshot failure must never block primary write
  }
}

async function cleanOrphanedTempFiles(): Promise<void> {
  for (const dir of [DATA_DIR, BACKUPS_DIR, UPLOADS_DIR]) {
    try {
      const entries = await fs.readdir(dir);
      for (const entry of entries) {
        if (entry.endsWith('.tmp')) {
          const target = path.resolve(dir, entry);
          if (target.startsWith(dir + path.sep)) {
            await fs.unlink(target).catch(() => undefined);
          }
        }
      }
    } catch {
      // Directory may not exist yet before first write
    }
  }
}

async function readStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return normalizeStoreData(parsed);
  } catch {
    const recovered = await tryRecoverFromLatestBackup();
    if (recovered) {
      await writeStore(recovered);
      return recovered;
    }
    const initial = normalizeStoreData({});
    await writeStore(initial);
    return initial;
  }
}

async function writeStore(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, STORE_PATH);
  await writeRollingBackupSnapshot(data);
}

// Validation helpers
const PHONE_REGEX = /^[0-9+\-\s]{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOB_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

function isValidIsoDate(dateStr: string): boolean {
  if (!DOB_REGEX.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === dateStr;
}

function formatMonthLabel(monthKey: string): string {
  if (!MONTH_KEY_REGEX.test(monthKey)) return monthKey;
  const [yr, mo] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(yr, mo - 1, 1));
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function safeExcelCellText(value: string): string {
  if (!value) return '';
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function sortTransactionsNewestFirst(items: TransactionRecord[]): TransactionRecord[] {
  return [...items].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function computeMonthlyExpenseSummaries(
  transactions: TransactionRecord[],
  closings: MonthlyExpenseClosing[],
  ensureMonthKey?: string
): MonthlyExpenseSummary[] {
  const monthSet = new Set<string>();
  transactions.forEach((t) => {
    if (MONTH_KEY_REGEX.test(t.monthKey)) monthSet.add(t.monthKey);
  });
  closings.forEach((c) => {
    if (MONTH_KEY_REGEX.test(c.monthKey)) monthSet.add(c.monthKey);
  });
  if (ensureMonthKey && MONTH_KEY_REGEX.test(ensureMonthKey)) {
    monthSet.add(ensureMonthKey);
  }

  const closingMap = new Map(closings.map((c) => [c.monthKey, c]));

  return Array.from(monthSet)
    .sort((a, b) => b.localeCompare(a))
    .map((monthKey) => {
      const monthTxns = transactions.filter((t) => t.monthKey === monthKey);
      let totalIncome = 0;
      let totalExpenses = 0;
      let incomeCount = 0;
      let expenseCount = 0;
      const catTotals = new Map<string, { amount: number; count: number }>();

      monthTxns.forEach((t) => {
        if (t.type === 'income') {
          totalIncome += t.amount;
          incomeCount += 1;
        } else {
          totalExpenses += t.amount;
          expenseCount += 1;
          const prev = catTotals.get(t.category) ?? { amount: 0, count: 0 };
          catTotals.set(t.category, {
            amount: prev.amount + t.amount,
            count: prev.count + 1,
          });
        }
      });

      totalIncome = Math.round(totalIncome * 100) / 100;
      totalExpenses = Math.round(totalExpenses * 100) / 100;
      const netBalance = Math.round((totalIncome - totalExpenses) * 100) / 100;
      const expenseRatioPct =
        totalIncome > 0 ? Math.round((totalExpenses / totalIncome) * 1000) / 10 : totalExpenses > 0 ? 100 : 0;

      const expenseBreakdown = Array.from(catTotals.entries())
        .map(([category, info]) => ({
          category,
          amount: Math.round(info.amount * 100) / 100,
          sharePct: totalExpenses > 0 ? Math.round((info.amount / totalExpenses) * 1000) / 10 : 0,
          count: info.count,
        }))
        .sort((a, b) => b.amount - a.amount);

      const topExpenseCategory = expenseBreakdown[0]?.category || 'None recorded';
      const closing = closingMap.get(monthKey);

      return {
        monthKey,
        monthLabel: formatMonthLabel(monthKey),
        totalIncome,
        totalExpenses,
        netBalance,
        expenseRatioPct,
        transactionCount: monthTxns.length,
        incomeCount,
        expenseCount,
        topExpenseCategory,
        expenseBreakdown,
        status: closing?.status === 'closed' ? 'closed' : 'open',
        remarks: closing?.remarks || '',
        closedAt: closing?.closedAt || '',
      };
    });
}

function buildTransactionWorkbookSheets(
  transactions: TransactionRecord[],
  closings: MonthlyExpenseClosing[],
  filterMonth?: string
): Sheet<FileContent>[] {
  const validFilter = filterMonth && MONTH_KEY_REGEX.test(filterMonth) ? filterMonth : undefined;
  const scopedTxns = sortTransactionsNewestFirst(
    validFilter ? transactions.filter((t) => t.monthKey === validFilter) : transactions
  );

  const headerStyle = {
    fontWeight: 'bold' as const,
    backgroundColor: '#14284B',
    color: '#FFFFFF',
  };

  const totalStyle = {
    fontWeight: 'bold' as const,
    backgroundColor: '#F3EFE7',
    color: '#16191F',
  };

  const ledgerHeader: Row = [
    { value: 'Ref ID', ...headerStyle },
    { value: 'Date', ...headerStyle },
    { value: 'Month', ...headerStyle },
    { value: 'Type', ...headerStyle },
    { value: 'Category', ...headerStyle },
    { value: 'Student / Vendor / Party', ...headerStyle },
    { value: 'Course / Wing', ...headerStyle },
    { value: 'Payment Mode', ...headerStyle },
    { value: 'Income (INR)', ...headerStyle, align: 'right' },
    { value: 'Expense (INR)', ...headerStyle, align: 'right' },
    { value: 'Notes', ...headerStyle },
  ];

  let totalIncome = 0;
  let totalExpenses = 0;
  const ledgerRows: Row[] = scopedTxns.map((t) => {
    const inc = t.type === 'income' ? t.amount : 0;
    const exp = t.type === 'expense' ? t.amount : 0;
    totalIncome += inc;
    totalExpenses += exp;
    return [
      { value: safeExcelCellText(t.refId), type: String },
      { value: t.date, type: String },
      { value: t.monthKey, type: String },
      { value: t.type === 'income' ? 'Income' : 'Expense', type: String },
      { value: safeExcelCellText(t.category), type: String },
      { value: safeExcelCellText(t.partyName), type: String },
      { value: safeExcelCellText(t.course), type: String },
      { value: safeExcelCellText(t.paymentMode), type: String },
      { value: inc, type: Number, format: '#,##0.00', align: 'right' },
      { value: exp, type: Number, format: '#,##0.00', align: 'right' },
      { value: safeExcelCellText(t.notes), type: String },
    ];
  });

  if (ledgerRows.length === 0) {
    ledgerRows.push([
      { value: 'No transactions recorded for this period', type: String },
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      { value: 0, type: Number, format: '#,##0.00' },
      { value: 0, type: Number, format: '#,##0.00' },
      null,
    ]);
  }

  const netLedger = Math.round((totalIncome - totalExpenses) * 100) / 100;
  const ledgerTotalRow: Row = [
    { value: 'TOTAL', ...totalStyle },
    { value: `${scopedTxns.length} entries`, ...totalStyle },
    { value: validFilter || 'All Months', ...totalStyle },
    { value: '', ...totalStyle },
    { value: '', ...totalStyle },
    { value: `Net Balance: INR ${netLedger.toFixed(2)}`, ...totalStyle },
    { value: '', ...totalStyle },
    { value: '', ...totalStyle },
    { value: Math.round(totalIncome * 100) / 100, type: Number, format: '#,##0.00', align: 'right', ...totalStyle },
    { value: Math.round(totalExpenses * 100) / 100, type: Number, format: '#,##0.00', align: 'right', ...totalStyle },
    { value: '', ...totalStyle },
  ];

  // Sheet 2: Month-End Expense Tracker
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const summaries = computeMonthlyExpenseSummaries(
    validFilter ? scopedTxns : transactions,
    validFilter ? closings.filter((c) => c.monthKey === validFilter) : closings,
    validFilter || currentMonthKey
  );

  const monthlyHeader: Row = [
    { value: 'Month Key', ...headerStyle },
    { value: 'Month', ...headerStyle },
    { value: 'Entries', ...headerStyle, align: 'right' },
    { value: 'Total Income (INR)', ...headerStyle, align: 'right' },
    { value: 'Total Expenses (INR)', ...headerStyle, align: 'right' },
    { value: 'Net Balance (INR)', ...headerStyle, align: 'right' },
    { value: 'Expense % of Income', ...headerStyle, align: 'right' },
    { value: 'Top Expense Category', ...headerStyle },
    { value: 'Month-End Status', ...headerStyle },
    { value: 'Month-End Remarks', ...headerStyle },
  ];

  const monthlyRows: Row[] = summaries.map((m) => [
    { value: m.monthKey, type: String },
    { value: m.monthLabel, type: String },
    { value: m.transactionCount, type: Number, align: 'right' },
    { value: m.totalIncome, type: Number, format: '#,##0.00', align: 'right' },
    { value: m.totalExpenses, type: Number, format: '#,##0.00', align: 'right' },
    { value: m.netBalance, type: Number, format: '#,##0.00', align: 'right' },
    { value: m.expenseRatioPct, type: Number, format: '0.0"%"', align: 'right' },
    { value: safeExcelCellText(m.topExpenseCategory), type: String },
    { value: m.status === 'closed' ? 'Closed' : 'Open', type: String },
    { value: safeExcelCellText(m.remarks), type: String },
  ]);

  const grandIncome = summaries.reduce((sum, m) => sum + m.totalIncome, 0);
  const grandExpenses = summaries.reduce((sum, m) => sum + m.totalExpenses, 0);
  const grandNet = Math.round((grandIncome - grandExpenses) * 100) / 100;
  const grandEntries = summaries.reduce((sum, m) => sum + m.transactionCount, 0);

  const monthlyTotalRow: Row = [
    { value: 'GRAND TOTAL', ...totalStyle },
    { value: `${summaries.length} month(s)`, ...totalStyle },
    { value: grandEntries, type: Number, align: 'right', ...totalStyle },
    { value: Math.round(grandIncome * 100) / 100, type: Number, format: '#,##0.00', align: 'right', ...totalStyle },
    { value: Math.round(grandExpenses * 100) / 100, type: Number, format: '#,##0.00', align: 'right', ...totalStyle },
    { value: grandNet, type: Number, format: '#,##0.00', align: 'right', ...totalStyle },
    { value: '', ...totalStyle },
    { value: '', ...totalStyle },
    { value: '', ...totalStyle },
    { value: '', ...totalStyle },
  ];

  // Sheet 3: Expense Category Breakdown
  const expenseCatHeader: Row = [
    { value: 'Expense Category', ...headerStyle },
    { value: 'Entries', ...headerStyle, align: 'right' },
    { value: 'Total Expense (INR)', ...headerStyle, align: 'right' },
    { value: 'Share of Expenses (%)', ...headerStyle, align: 'right' },
  ];

  const expenseMap = new Map<string, { count: number; amount: number }>();
  scopedTxns
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      const prev = expenseMap.get(t.category) ?? { count: 0, amount: 0 };
      expenseMap.set(t.category, { count: prev.count + 1, amount: prev.amount + t.amount });
    });

  const scopedExpenseTotal = Array.from(expenseMap.values()).reduce((s, v) => s + v.amount, 0);
  const expenseCatRows: Row[] = Array.from(expenseMap.entries())
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([cat, info]) => [
      { value: safeExcelCellText(cat), type: String },
      { value: info.count, type: Number, align: 'right' },
      { value: Math.round(info.amount * 100) / 100, type: Number, format: '#,##0.00', align: 'right' },
      {
        value: scopedExpenseTotal > 0 ? Math.round((info.amount / scopedExpenseTotal) * 1000) / 10 : 0,
        type: Number,
        format: '0.0"%"',
        align: 'right',
      },
    ]);

  if (expenseCatRows.length === 0) {
    expenseCatRows.push([
      { value: 'No expenses recorded yet', type: String },
      { value: 0, type: Number },
      { value: 0, type: Number, format: '#,##0.00' },
      { value: 0, type: Number, format: '0.0"%"' },
    ]);
  }

  return [
    {
      sheet: 'Transactions Ledger',
      columns: [
        { width: 13 },
        { width: 13 },
        { width: 11 },
        { width: 11 },
        { width: 26 },
        { width: 26 },
        { width: 24 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
        { width: 32 },
      ],
      data: [ledgerHeader, ...ledgerRows, ledgerTotalRow],
    },
    {
      sheet: 'Month-End Expense Tracker',
      columns: [
        { width: 13 },
        { width: 20 },
        { width: 10 },
        { width: 18 },
        { width: 18 },
        { width: 18 },
        { width: 18 },
        { width: 26 },
        { width: 17 },
        { width: 34 },
      ],
      data: [monthlyHeader, ...monthlyRows, monthlyTotalRow],
    },
    {
      sheet: 'Expense Categories',
      columns: [{ width: 30 }, { width: 12 }, { width: 20 }, { width: 20 }],
      data: [expenseCatHeader, ...expenseCatRows],
    },
  ];
}

async function syncTransactionsExcelFile(store: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const sheets = buildTransactionWorkbookSheets(store.transactions, store.monthlyClosings);
  const tmpPath = `${EXCEL_LEDGER_PATH}.${crypto.randomUUID()}.tmp`;
  await writeXlsxFile(sheets).toFile(tmpPath);
  await fs.rename(tmpPath, EXCEL_LEDGER_PATH);
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function hashPasscode(passcode: string, saltHex: string): Buffer {
  return crypto.scryptSync(passcode, saltHex, 64);
}

function verifyEnvPasscode(candidate: string, configured: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

function createAuthToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'counselor',
      exp: Date.now() + TOKEN_TTL_MS,
      jti: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'counselor' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

// Simple in-memory login rate limiter (10 attempts per 15 min per IP)
const loginAttempts = new Map<string, number[]>();
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  if (loginAttempts.size > 500) {
    for (const [k, list] of loginAttempts.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) loginAttempts.delete(k);
    }
  }
  const recent = (loginAttempts.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 10) {
    loginAttempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  loginAttempts.set(ip, recent);
  return false;
}

// Public form spam guard (25 submissions per 15 min per IP)
const publicFormAttempts = new Map<string, number[]>();
function isPublicFormRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  if (publicFormAttempts.size > 1000) {
    for (const [k, list] of publicFormAttempts.entries()) {
      if (list.every((ts) => now - ts >= windowMs)) publicFormAttempts.delete(k);
    }
  }
  const recent = (publicFormAttempts.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 25) {
    publicFormAttempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  publicFormAttempts.set(ip, recent);
  return false;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.header('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match || !verifyAuthToken(match[1])) {
    res.status(401).json({ error: 'Unauthorized. Please sign in to the Counselor Portal.' });
    return;
  }
  next();
}

function generateUniqueRef(prefix: string, existingRefs: Set<string>): string {
  for (let i = 0; i < 10; i++) {
    const code = `${prefix}-${crypto.randomInt(10000, 99999)}`;
    if (!existingRefs.has(code)) return code;
  }
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

function detectAnswerSheetFileType(
  buf: Buffer
): { mimeType: AllowedAnswerSheetMime; ext: string } | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { mimeType: 'application/pdf', ext: 'pdf' };
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', ext: 'webp' };
  }
  return null;
}

function sanitizeDownloadFilename(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  return cleaned || 'checked-answer-sheet';
}

function sortAnswerSheetsHighestFirst(sheets: AnswerSheetRecord[]): AnswerSheetRecord[] {
  return [...sheets].sort((a, b) => {
    if (b.percentage !== a.percentage) return b.percentage - a.percentage;
    if (b.score !== a.score) return b.score - a.score;
    return new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime();
  });
}

function getDefaultPrizeConfig(monthKey: string): PrizeMonthConfig {
  const label = formatMonthLabel(monthKey);
  return {
    monthKey,
    isPrizeMonth: true,
    prizeTitle: `${label} Prize Month`,
    prize1: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
    prize2: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
    prize3: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
    distributionNote: 'Monthly Top 3 Prizes awarded at Gandhi Nagar Campus assembly',
    updatedAt: '',
  };
}

function computeMonthlyTopperSummaries(store: StoreData): MonthlyTopperSummary[] {
  const monthSet = new Set<string>();
  store.monthlyToppers.forEach((m) => {
    if (MONTH_KEY_REGEX.test(m.monthKey)) monthSet.add(m.monthKey);
  });
  store.prizeMonths.forEach((p) => {
    if (MONTH_KEY_REGEX.test(p.monthKey)) monthSet.add(p.monthKey);
  });
  store.answerSheets.forEach((s) => {
    const mk = s.monthKey && MONTH_KEY_REGEX.test(s.monthKey) ? s.monthKey : s.checkedAt.slice(0, 7);
    if (MONTH_KEY_REGEX.test(mk)) monthSet.add(mk);
  });

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  if (monthSet.size === 0 && MONTH_KEY_REGEX.test(currentMonthKey)) {
    monthSet.add(currentMonthKey);
  }

  const prizeMap = new Map(store.prizeMonths.map((p) => [p.monthKey, p]));

  return Array.from(monthSet)
    .sort((a, b) => b.localeCompare(a))
    .map((monthKey) => {
      const defaults = getDefaultPrizeConfig(monthKey);
      const prizeCfg = prizeMap.get(monthKey) ?? defaults;
      const prize1 = prizeCfg.prize1 || defaults.prize1;
      const prize2 = prizeCfg.prize2 || defaults.prize2;
      const prize3 = prizeCfg.prize3 || defaults.prize3;

      const combined: Omit<MonthlyTopStudentRanked, 'rank' | 'prizeAward'>[] = [];
      const seenKeys = new Set<string>();

      // Answer sheets checked in this month participate automatically
      store.answerSheets.forEach((sheet) => {
        const mk =
          sheet.monthKey && MONTH_KEY_REGEX.test(sheet.monthKey)
            ? sheet.monthKey
            : sheet.checkedAt.slice(0, 7);
        if (mk !== monthKey) return;
        const dedupKey = `${sheet.studentName.trim().toLowerCase()}::${sheet.testTitle.trim().toLowerCase()}`;
        seenKeys.add(dedupKey);
        combined.push({
          id: sheet.id,
          refId: sheet.refId,
          studentName: sheet.studentName,
          course: sheet.course,
          testTitle: sheet.testTitle,
          score: sheet.score,
          maxScore: sheet.maxScore,
          percentage: sheet.percentage,
          remarks: sheet.remarks,
          source: 'sheet',
          checkedAt: sheet.checkedAt,
        });
      });

      // Recorded monthly topper entries
      store.monthlyToppers.forEach((entry) => {
        if (entry.monthKey !== monthKey) return;
        const dedupKey = `${entry.studentName.trim().toLowerCase()}::${entry.testTitle.trim().toLowerCase()}`;
        if (seenKeys.has(dedupKey)) return;
        combined.push({
          id: entry.id,
          refId: entry.refId,
          studentName: entry.studentName,
          course: entry.course,
          testTitle: entry.testTitle,
          score: entry.score,
          maxScore: entry.maxScore,
          percentage: entry.percentage,
          remarks: entry.remarks,
          source: 'merit',
          checkedAt: entry.createdAt,
        });
      });

      combined.sort((a, b) => {
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        if (b.score !== a.score) return b.score - a.score;
        return new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime();
      });

      const rankings: MonthlyTopStudentRanked[] = combined.map((item, idx) => {
        const rank = idx + 1;
        let prizeAward = '';
        if (prizeCfg.isPrizeMonth) {
          if (rank === 1) prizeAward = prize1;
          else if (rank === 2) prizeAward = prize2;
          else if (rank === 3) prizeAward = prize3;
        }
        return {
          ...item,
          rank,
          prizeAward,
        };
      });

      return {
        monthKey,
        monthLabel: formatMonthLabel(monthKey),
        isPrizeMonth: prizeCfg.isPrizeMonth,
        prizeTitle: prizeCfg.prizeTitle || defaults.prizeTitle,
        prize1,
        prize2,
        prize3,
        distributionNote: prizeCfg.distributionNote || defaults.distributionNote,
        totalParticipants: rankings.length,
        topThree: rankings.slice(0, 3),
        rankings,
      };
    });
}

function toPublicAnswerSheet(sheet: AnswerSheetRecord) {
  const monthKey =
    sheet.monthKey && MONTH_KEY_REGEX.test(sheet.monthKey)
      ? sheet.monthKey
      : sheet.checkedAt.slice(0, 7);
  return {
    id: sheet.id,
    refId: sheet.refId,
    studentName: sheet.studentName,
    course: sheet.course,
    testTitle: sheet.testTitle,
    monthKey,
    score: sheet.score,
    maxScore: sheet.maxScore,
    percentage: sheet.percentage,
    checkedBy: sheet.checkedBy,
    remarks: sheet.remarks,
    originalFileName: sheet.originalFileName,
    mimeType: sheet.mimeType,
    fileSizeBytes: sheet.fileSizeBytes,
    checkedAt: sheet.checkedAt,
    fileUrl: `api/answer-sheets/${encodeURIComponent(sheet.id)}/file`,
  };
}

function sortFeedbackNewestFirst(items: StudentFeedbackRecord[]): StudentFeedbackRecord[] {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function toPublicFeedback(item: StudentFeedbackRecord) {
  return {
    id: item.id,
    refId: item.refId,
    studentName: item.studentName,
    course: item.course,
    faculty: item.faculty,
    category: item.category,
    rating: item.rating,
    wouldRecommend: item.wouldRecommend,
    message: item.message,
    counselorReply: item.counselorReply,
    createdAt: item.createdAt,
  };
}

function computeFeedbackSummary(items: StudentFeedbackRecord[]) {
  const published = items.filter((item) => item.published !== false);
  const totalCount = published.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      averageRating: 0,
      recommendPct: 0,
    };
  }
  const sumRating = published.reduce((acc, item) => acc + item.rating, 0);
  const recommendCount = published.filter((item) => item.wouldRecommend).length;
  return {
    totalCount,
    averageRating: Math.round((sumRating / totalCount) * 10) / 10,
    recommendPct: Math.round((recommendCount / totalCount) * 100),
  };
}

function sortNoticesChronological(items: CampusNoticeRecord[]): CampusNoticeRecord[] {
  return [...items].sort((a, b) => {
    if (a.dateStr !== b.dateStr) return a.dateStr.localeCompare(b.dateStr);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function toPublicNotice(item: CampusNoticeRecord) {
  return {
    id: item.id,
    refId: item.refId,
    category: item.category,
    title: item.title,
    dateStr: item.dateStr,
    details: item.details,
    createdAt: item.createdAt,
  };
}

async function createServer() {
  await cleanOrphanedTempFiles();
  try {
    await fs.access(STORE_PATH);
    await fs.access(EXCEL_LEDGER_PATH).catch(async () => {
      await withStoreLock(async () => {
        const store = await readStore();
        await syncTransactionsExcelFile(store);
      });
    });
  } catch {
    // Store will initialize on first request
  }

  const app = express();
  const httpServer = http.createServer(app);
  httpServer.requestTimeout = 30000;
  httpServer.headersTimeout = 35000;
  httpServer.keepAliveTimeout = 65000;
  app.set('trust proxy', 1);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/api/admin/answer-sheets' && req.method === 'POST') {
      express.json({ limit: '8mb' })(req, res, next);
      return;
    }
    if (req.path === '/api/admin/restore' && req.method === 'POST') {
      express.json({ limit: '64mb' })(req, res, next);
      return;
    }
    express.json({ limit: '64kb' })(req, res, next);
  });

  // Public Health & Catalog
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'anils-commerce-backend' });
  });

  app.get('/api/catalog', async (_req: Request, res: Response) => {
    try {
      const store = await withStoreLock(() => readStore());
      res.json({
        feeTable: FEE_TABLE,
        courseSubjects: COURSE_SUBJECTS,
        batches: store.batches,
        crashCourseFee: CLASS_12_CRASH_COURSE_FEE,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load course catalog.' });
    }
  });

  // Public Announcements, Events & Holidays Ticker
  app.get('/api/notices', async (_req: Request, res: Response) => {
    try {
      const store = await withStoreLock(() => readStore());
      const activeNotices = sortNoticesChronological(store.notices).filter((n) => n.active !== false);
      res.json({
        notices: activeNotices.map(toPublicNotice),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load campus notices.' });
    }
  });

  // Public Monthly Top Students & Prize Month Top 3
  app.get('/api/monthly-toppers', async (_req: Request, res: Response) => {
    try {
      const store = await withStoreLock(() => readStore());
      const months = computeMonthlyTopperSummaries(store);
      res.json({ months });
    } catch {
      res.status(500).json({ error: 'Failed to load monthly top students.' });
    }
  });

  // Public Student Feedback Wall & Submission
  app.get('/api/feedback', async (_req: Request, res: Response) => {
    try {
      const store = await withStoreLock(() => readStore());
      const published = sortFeedbackNewestFirst(store.feedback).filter((item) => item.published !== false);
      res.json({
        feedback: published.map(toPublicFeedback),
        summary: computeFeedbackSummary(store.feedback),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load student feedback.' });
    }
  });

  app.post('/api/feedback', async (req: Request, res: Response) => {
    if (isPublicFormRateLimited(req.ip || 'unknown')) {
      res.status(429).json({ error: 'Too many submissions right now. Please wait a few minutes.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const studentName = sanitizeText(body.studentName, 80);
    const courseRaw = sanitizeText(body.course, 80);
    const facultyRaw = sanitizeText(body.faculty, 80);
    const categoryRaw = sanitizeText(body.category, 80);
    const ratingNum = Number(body.rating);
    const wouldRecommend = Boolean(body.wouldRecommend);
    const message = sanitizeText(body.message, 600);

    if (studentName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }

    const isAllowedCourse =
      Object.prototype.hasOwnProperty.call(FEE_TABLE, courseRaw) ||
      courseRaw === 'General / All Programs';
    if (!isAllowedCourse) {
      res.status(400).json({ error: 'Please select a valid course or program.' });
      return;
    }

    const faculty = ALLOWED_FEEDBACK_FACULTY.includes(
      facultyRaw as (typeof ALLOWED_FEEDBACK_FACULTY)[number]
    )
      ? facultyRaw
      : 'Overall Academy';

    const category = ALLOWED_FEEDBACK_CATEGORIES.includes(categoryRaw as FeedbackCategory)
      ? (categoryRaw as FeedbackCategory)
      : 'Teaching Quality & Clarity';

    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({ error: 'Please choose a star rating between 1 and 5.' });
      return;
    }

    if (message.length < 8) {
      res.status(400).json({ error: 'Please write at least 8 characters of feedback.' });
      return;
    }

    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const existingRefs = new Set(store.feedback.map((item) => item.refId));
        const now = new Date().toISOString();
        const created: StudentFeedbackRecord = {
          id: crypto.randomUUID(),
          refId: generateUniqueRef('FB', existingRefs),
          studentName,
          course: courseRaw,
          faculty,
          category,
          rating: ratingNum,
          wouldRecommend,
          message,
          published: true,
          counselorReply: '',
          createdAt: now,
          updatedAt: now,
        };
        store.feedback.unshift(created);
        await writeStore(store);
        const published = sortFeedbackNewestFirst(store.feedback).filter((item) => item.published !== false);
        return {
          entry: toPublicFeedback(created),
          feedback: published.map(toPublicFeedback),
          summary: computeFeedbackSummary(store.feedback),
        };
      });

      res.status(201).json(result);
    } catch {
      res.status(500).json({ error: 'Failed to submit student feedback.' });
    }
  });

  // Public Evaluated Answer Sheets (Always sorted Highest to Lowest score)
  app.get('/api/answer-sheets', async (_req: Request, res: Response) => {
    try {
      const store = await withStoreLock(() => readStore());
      const sorted = sortAnswerSheetsHighestFirst(store.answerSheets).map(toPublicAnswerSheet);
      res.json({ answerSheets: sorted });
    } catch {
      res.status(500).json({ error: 'Failed to load evaluated answer sheets.' });
    }
  });

  app.get('/api/answer-sheets/:id/file', async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    try {
      const store = await withStoreLock(() => readStore());
      const sheet = store.answerSheets.find((s) => s.id === id);
      if (!sheet) {
        res.status(404).json({ error: 'Checked answer sheet not found.' });
        return;
      }

      const resolvedPath = path.resolve(UPLOADS_DIR, sheet.storedFileName);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(403).json({ error: 'Invalid file path.' });
        return;
      }

      const fileBytes = await fs.readFile(resolvedPath);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', sheet.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${sanitizeDownloadFilename(sheet.originalFileName)}"`
      );
      res.send(fileBytes);
    } catch {
      res.status(404).json({ error: 'Checked answer sheet file could not be read.' });
    }
  });

  // Public Admission Application & Inquiry
  app.post('/api/inquiries', async (req: Request, res: Response) => {
    if (isPublicFormRateLimited(req.ip || 'unknown')) {
      res.status(429).json({ error: 'Too many applications submitted right now. Please wait a few minutes.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const name = sanitizeText(body.name, 80);
    const guardianName = sanitizeText(body.guardianName, 80);
    const dobRaw = sanitizeText(body.dob, 20);
    const dob = dobRaw && DOB_REGEX.test(dobRaw) ? dobRaw : '';
    const phone = sanitizeText(body.phone, 20);
    const parentPhone = sanitizeText(body.parentPhone, 20);
    const email = sanitizeText(body.email, 120);
    const address = sanitizeText(body.address, 220);
    const school = sanitizeText(body.school, 140);
    const program = sanitizeText(body.program, 60);
    const marks10Num = Number(body.marks10);
    const marks12 = sanitizeText(body.marks12, 30);
    const mode: 'classroom' | 'online' = 'classroom';
    const preferredTiming = sanitizeText(body.preferredTiming, 60) || 'Morning Batch (07:00 AM – 11:30 AM)';
    const includeCrashCourse = program === 'Class XII Commerce' && Boolean(body.includeCrashCourse);
    const notes = sanitizeText(body.notes, 600);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter the student full name.' });
      return;
    }
    if (!PHONE_REGEX.test(phone)) {
      res.status(400).json({ error: 'Please enter a valid student mobile number.' });
      return;
    }
    if (!PHONE_REGEX.test(parentPhone)) {
      res.status(400).json({ error: 'Please enter a valid parent mobile number.' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (dobRaw && !dob) {
      res.status(400).json({ error: 'Please enter a valid date of birth.' });
      return;
    }
    if (school.length < 2) {
      res.status(400).json({ error: 'Please enter your school or college name.' });
      return;
    }
    const feeEntry = FEE_TABLE[program];
    if (!feeEntry) {
      res.status(400).json({ error: 'Please select a valid target program.' });
      return;
    }
    if (!Number.isFinite(marks10Num) || marks10Num < 30 || marks10Num > 100) {
      res.status(400).json({ error: 'Class 10th marks must be between 30 and 100.' });
      return;
    }
    const requiresMarks12 = program.startsWith('CA ') || program.startsWith('CMA ');
    if (requiresMarks12 && marks12.length < 1) {
      res.status(400).json({ error: 'Please enter Class 12th marks or "Appearing" for CA/CMA.' });
      return;
    }

    const baseFee = feeEntry.classroom;
    const quotedFee = baseFee + (includeCrashCourse ? CLASS_12_CRASH_COURSE_FEE : 0);
    const subjectsIncluded = COURSE_SUBJECTS[program] ?? [];

    try {
      const inquiry = await withStoreLock(async () => {
        const store = await readStore();
        const existingRefs = new Set(store.inquiries.map((inq) => inq.refId));
        const now = new Date().toISOString();
        const created: AdmissionInquiry = {
          id: crypto.randomUUID(),
          refId: generateUniqueRef('AC', existingRefs),
          name,
          guardianName,
          dob,
          phone,
          parentPhone,
          email,
          address,
          school,
          program,
          marks10: Math.round(marks10Num * 10) / 10,
          marks12: program === 'Class XI Commerce' || program === 'Class XII Commerce' ? '' : marks12,
          mode,
          preferredTiming,
          includeCrashCourse,
          quotedFee,
          subjectsIncluded,
          notes,
          status: 'new',
          counselorNotes: '',
          createdAt: now,
          updatedAt: now,
        };
        store.inquiries.unshift(created);
        await writeStore(store);
        return created;
      });

      res.status(201).json({ inquiry });
    } catch {
      res.status(500).json({ error: 'Unable to submit admission application right now.' });
    }
  });

  // Counselor / Admin Portal Auth Status
  app.get('/api/admin/auth-status', async (_req: Request, res: Response) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    if (envPasscode) {
      res.json({ configured: true, source: 'env' });
      return;
    }
    const store = await withStoreLock(() => readStore());
    res.json({
      configured: Boolean(store.adminAuth),
      source: store.adminAuth ? 'claimed' : 'unclaimed',
    });
  });

  // One-Time First-Run Passcode Claim (only when ADMIN_PASSCODE is unset and unclaimed)
  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    if (envPasscode) {
      res.status(409).json({ error: 'Admin passcode is already configured on the server.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({ error: 'Choose a staff passcode between 6 and 128 characters.' });
      return;
    }

    try {
      const claimed = await withStoreLock(async () => {
        const store = await readStore();
        if (store.adminAuth) {
          return false;
        }
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = hashPasscode(passcode, salt).toString('hex');
        store.adminAuth = {
          salt,
          hash,
          createdAt: new Date().toISOString(),
        };
        await writeStore(store);
        return true;
      });

      if (!claimed) {
        res.status(409).json({ error: 'Staff passcode has already been claimed.' });
        return;
      }

      res.status(201).json({ token: createAuthToken() });
    } catch {
      res.status(500).json({ error: 'Failed to initialize staff passcode.' });
    }
  });

  // Counselor Sign-In
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait 15 minutes.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Please enter the staff passcode.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    if (envPasscode) {
      if (!verifyEnvPasscode(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid staff passcode.' });
        return;
      }
      res.json({ token: createAuthToken() });
      return;
    }

    const store = await withStoreLock(() => readStore());
    if (!store.adminAuth) {
      res.status(400).json({ error: 'Staff passcode is not set up yet.' });
      return;
    }

    const derived = hashPasscode(passcode, store.adminAuth.salt);
    const storedHash = Buffer.from(store.adminAuth.hash, 'hex');
    if (derived.length !== storedHash.length || !crypto.timingSafeEqual(derived, storedHash)) {
      res.status(401).json({ error: 'Invalid staff passcode.' });
      return;
    }

    res.json({ token: createAuthToken() });
  });

  // Protected Counselor Routes
  app.get('/api/admin/submissions', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const store = await withStoreLock(() => readStore());
      const sortedAnswerSheets = sortAnswerSheetsHighestFirst(store.answerSheets).map(toPublicAnswerSheet);
      const sortedTransactions = sortTransactionsNewestFirst(store.transactions);
      const currentMonthKey = new Date().toISOString().slice(0, 7);
      const monthlySummaries = computeMonthlyExpenseSummaries(
        sortedTransactions,
        store.monthlyClosings,
        currentMonthKey
      );
      const monthlyTopperSummaries = computeMonthlyTopperSummaries(store);
      const sortedFeedback = sortFeedbackNewestFirst(store.feedback);
      const sortedNotices = sortNoticesChronological(store.notices);
      const stats = {
        totalInquiries: store.inquiries.length,
        newInquiries: store.inquiries.filter((i) => i.status === 'new').length,
        enrolledInquiries: store.inquiries.filter((i) => i.status === 'enrolled').length,
        totalDemos: store.demos.length,
        pendingDemos: store.demos.filter((d) => d.status === 'pending').length,
        totalAnswerSheets: sortedAnswerSheets.length,
        totalTransactions: sortedTransactions.length,
        totalFeedback: sortedFeedback.length,
        totalNotices: sortedNotices.length,
      };
      res.json({
        inquiries: store.inquiries,
        demos: store.demos,
        batches: store.batches,
        answerSheets: sortedAnswerSheets,
        transactions: sortedTransactions,
        monthlySummaries,
        monthlyTopperSummaries,
        feedback: sortedFeedback,
        notices: sortedNotices,
        stats,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load submissions.' });
    }
  });

  // Monthly Top Students & Prize Month Administration
  app.post('/api/admin/monthly-toppers', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const monthKey = sanitizeText(body.monthKey, 10);
    const studentName = sanitizeText(body.studentName, 80);
    const course = sanitizeText(body.course, 60);
    const testTitle = sanitizeText(body.testTitle, 100);
    const remarks = sanitizeText(body.remarks, 300);
    const score = Number(body.score);
    const maxScore = Number(body.maxScore);

    if (!MONTH_KEY_REGEX.test(monthKey)) {
      res.status(400).json({ error: 'Please select a valid month (YYYY-MM).' });
      return;
    }
    if (studentName.length < 2) {
      res.status(400).json({ error: 'Please enter the student name.' });
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(FEE_TABLE, course)) {
      res.status(400).json({ error: 'Please select a valid course.' });
      return;
    }
    if (testTitle.length < 2) {
      res.status(400).json({ error: 'Please enter the test or evaluation title.' });
      return;
    }
    if (!Number.isFinite(maxScore) || maxScore <= 0 || maxScore > 1000) {
      res.status(400).json({ error: 'Total marks must be between 1 and 1000.' });
      return;
    }
    if (!Number.isFinite(score) || score < 0 || score > maxScore) {
      res.status(400).json({ error: `Score must be between 0 and ${maxScore}.` });
      return;
    }

    const roundedScore = Math.round(score * 10) / 10;
    const roundedMax = Math.round(maxScore * 10) / 10;
    const percentage = Math.round((roundedScore / roundedMax) * 1000) / 10;

    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const existingRefs = new Set(store.monthlyToppers.map((m) => m.refId));
        const now = new Date().toISOString();
        const created: MonthlyTopperEntry = {
          id: crypto.randomUUID(),
          refId: generateUniqueRef('MT', existingRefs),
          monthKey,
          studentName,
          course,
          testTitle,
          score: roundedScore,
          maxScore: roundedMax,
          percentage,
          remarks,
          createdAt: now,
          updatedAt: now,
        };
        store.monthlyToppers.unshift(created);
        await writeStore(store);
        return {
          entry: created,
          months: computeMonthlyTopperSummaries(store),
        };
      });

      res.status(201).json(result);
    } catch {
      res.status(500).json({ error: 'Failed to save monthly top student.' });
    }
  });

  app.delete('/api/admin/monthly-toppers/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const before = store.monthlyToppers.length;
        store.monthlyToppers = store.monthlyToppers.filter((m) => m.id !== id);
        if (store.monthlyToppers.length === before) return null;
        await writeStore(store);
        return {
          months: computeMonthlyTopperSummaries(store),
        };
      });

      if (!result) {
        res.status(404).json({ error: 'Monthly topper entry not found.' });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to delete monthly topper entry.' });
    }
  });

  app.post('/api/admin/prize-months', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const monthKey = sanitizeText(body.monthKey, 10);
    if (!MONTH_KEY_REGEX.test(monthKey)) {
      res.status(400).json({ error: 'Please select a valid prize month (YYYY-MM).' });
      return;
    }

    const defaults = getDefaultPrizeConfig(monthKey);
    const isPrizeMonth = body.isPrizeMonth === undefined ? true : Boolean(body.isPrizeMonth);
    const prizeTitle = sanitizeText(body.prizeTitle, 100) || defaults.prizeTitle;
    const prize1 = sanitizeText(body.prize1, 140) || defaults.prize1;
    const prize2 = sanitizeText(body.prize2, 140) || defaults.prize2;
    const prize3 = sanitizeText(body.prize3, 140) || defaults.prize3;
    const distributionNote = sanitizeText(body.distributionNote, 220) || defaults.distributionNote;

    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const now = new Date().toISOString();
        const nextConfig: PrizeMonthConfig = {
          monthKey,
          isPrizeMonth,
          prizeTitle,
          prize1,
          prize2,
          prize3,
          distributionNote,
          updatedAt: now,
        };
        const idx = store.prizeMonths.findIndex((p) => p.monthKey === monthKey);
        if (idx >= 0) {
          store.prizeMonths[idx] = nextConfig;
        } else {
          store.prizeMonths.push(nextConfig);
        }
        await writeStore(store);
        return {
          prizeMonth: nextConfig,
          months: computeMonthlyTopperSummaries(store),
        };
      });

      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to save prize month settings.' });
    }
  });

  // Record Transaction (Automatically updates data/transactions-ledger.xlsx)
  app.post('/api/admin/transactions', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const typeRaw = sanitizeText(body.type, 20);
    const type: TransactionType | null =
      typeRaw === 'income' ? 'income' : typeRaw === 'expense' ? 'expense' : null;
    const date = sanitizeText(body.date, 20);
    const category = sanitizeText(body.category, 80);
    const partyName = sanitizeText(body.partyName, 100);
    const course = sanitizeText(body.course, 60) || 'General / Campus';
    const paymentMode = sanitizeText(body.paymentMode, 40);
    const amount = Number(body.amount);
    const notes = sanitizeText(body.notes, 300);

    if (!type) {
      res.status(400).json({ error: 'Transaction type must be income or expense.' });
      return;
    }
    if (!isValidIsoDate(date)) {
      res.status(400).json({ error: 'Please enter a valid transaction date (YYYY-MM-DD).' });
      return;
    }
    const allowedCategories: readonly string[] =
      type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!allowedCategories.includes(category)) {
      res.status(400).json({ error: 'Please select a valid transaction category.' });
      return;
    }
    if (partyName.length < 2) {
      res.status(400).json({ error: 'Please enter the student, faculty, or vendor name.' });
      return;
    }
    if (
      course !== 'General / Campus' &&
      !Object.prototype.hasOwnProperty.call(FEE_TABLE, course)
    ) {
      res.status(400).json({ error: 'Please select a valid course or General / Campus.' });
      return;
    }
    if (!(PAYMENT_MODES as readonly string[]).includes(paymentMode)) {
      res.status(400).json({ error: 'Please select a valid payment mode.' });
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
      res.status(400).json({ error: 'Amount must be greater than 0 and up to ₹1,00,00,000.' });
      return;
    }

    const monthKey = date.slice(0, 7);
    const roundedAmount = Math.round(amount * 100) / 100;

    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const existingRefs = new Set(store.transactions.map((t) => t.refId));
        const now = new Date().toISOString();
        const created: TransactionRecord = {
          id: crypto.randomUUID(),
          refId: generateUniqueRef('TXN', existingRefs),
          date,
          monthKey,
          type,
          category,
          partyName,
          course,
          paymentMode,
          amount: roundedAmount,
          notes,
          createdAt: now,
          updatedAt: now,
        };
        store.transactions.unshift(created);
        await writeStore(store);
        await syncTransactionsExcelFile(store);
        const sortedTransactions = sortTransactionsNewestFirst(store.transactions);
        return {
          transaction: created,
          transactions: sortedTransactions,
          monthlySummaries: computeMonthlyExpenseSummaries(
            sortedTransactions,
            store.monthlyClosings,
            monthKey
          ),
        };
      });

      res.status(201).json(result);
    } catch {
      res.status(500).json({ error: 'Failed to record transaction to Excel ledger.' });
    }
  });

  app.delete('/api/admin/transactions/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const before = store.transactions.length;
        store.transactions = store.transactions.filter((t) => t.id !== id);
        if (store.transactions.length === before) return null;
        await writeStore(store);
        await syncTransactionsExcelFile(store);
        const sortedTransactions = sortTransactionsNewestFirst(store.transactions);
        const currentMonthKey = new Date().toISOString().slice(0, 7);
        return {
          transactions: sortedTransactions,
          monthlySummaries: computeMonthlyExpenseSummaries(
            sortedTransactions,
            store.monthlyClosings,
            currentMonthKey
          ),
        };
      });

      if (!result) {
        res.status(404).json({ error: 'Transaction not found.' });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to delete transaction.' });
    }
  });

  // Month-End Expense Tracking & Closing
  app.post('/api/admin/monthly-closings', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const monthKey = sanitizeText(body.monthKey, 10);
    const statusRaw = sanitizeText(body.status, 20);
    const status: 'open' | 'closed' = statusRaw === 'open' ? 'open' : 'closed';
    const remarks = sanitizeText(body.remarks, 400);

    if (!MONTH_KEY_REGEX.test(monthKey)) {
      res.status(400).json({ error: 'Please select a valid month (YYYY-MM).' });
      return;
    }

    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const monthTxns = store.transactions.filter((t) => t.monthKey === monthKey);
        const totalIncome =
          Math.round(
            monthTxns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0) * 100
          ) / 100;
        const totalExpenses =
          Math.round(
            monthTxns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0) * 100
          ) / 100;
        const netBalance = Math.round((totalIncome - totalExpenses) * 100) / 100;
        const now = new Date().toISOString();

        const nextRecord: MonthlyExpenseClosing = {
          monthKey,
          totalIncome,
          totalExpenses,
          netBalance,
          transactionCount: monthTxns.length,
          status,
          remarks,
          closedAt: status === 'closed' ? now : '',
          updatedAt: now,
        };

        const idx = store.monthlyClosings.findIndex((c) => c.monthKey === monthKey);
        if (idx >= 0) {
          store.monthlyClosings[idx] = nextRecord;
        } else {
          store.monthlyClosings.push(nextRecord);
        }

        await writeStore(store);
        await syncTransactionsExcelFile(store);
        const sortedTransactions = sortTransactionsNewestFirst(store.transactions);
        return {
          closing: nextRecord,
          monthlySummaries: computeMonthlyExpenseSummaries(
            sortedTransactions,
            store.monthlyClosings,
            monthKey
          ),
        };
      });

      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to save month-end expense status.' });
    }
  });

  // Download Real Excel Workbook (.xlsx)
  app.get('/api/admin/transactions/export.xlsx', requireAdmin, async (req: Request, res: Response) => {
    const monthParam = typeof req.query.month === 'string' ? sanitizeText(req.query.month, 10) : '';
    if (monthParam && monthParam !== 'all' && !MONTH_KEY_REGEX.test(monthParam)) {
      res.status(400).json({ error: 'Invalid month filter.' });
      return;
    }

    try {
      const store = await withStoreLock(() => readStore());
      const filterMonth = monthParam && monthParam !== 'all' ? monthParam : undefined;
      const sheets = buildTransactionWorkbookSheets(
        store.transactions,
        store.monthlyClosings,
        filterMonth
      );
      const buffer = await writeXlsxFile(sheets).toBuffer();
      const fileSuffix = filterMonth ? filterMonth : 'all-months';
      const safeFile = sanitizeDownloadFilename(`anils-commerce-ledger-${fileSuffix}.xlsx`);

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${safeFile}"`);
      res.send(buffer);
    } catch {
      res.status(500).json({ error: 'Failed to generate Excel workbook.' });
    }
  });

  // Upload Checked Answer Sheet (PDF / JPG / PNG / WEBP)
  app.post('/api/admin/answer-sheets', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const studentName = sanitizeText(body.studentName, 80);
    const course = sanitizeText(body.course, 60);
    const testTitle = sanitizeText(body.testTitle, 100);
    const checkedBy = sanitizeText(body.checkedBy, 80) || 'Dr. B. Hari Prasad Rao';
    const remarks = sanitizeText(body.remarks, 400);
    const originalFileName = sanitizeDownloadFilename(sanitizeText(body.fileName, 120));
    const rawBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
    const score = Number(body.score);
    const maxScore = Number(body.maxScore);
    const monthKeyRaw = sanitizeText(body.monthKey, 10);
    const monthKey = MONTH_KEY_REGEX.test(monthKeyRaw)
      ? monthKeyRaw
      : new Date().toISOString().slice(0, 7);

    if (studentName.length < 2) {
      res.status(400).json({ error: 'Please enter the student name.' });
      return;
    }
    if (!Object.prototype.hasOwnProperty.call(FEE_TABLE, course)) {
      res.status(400).json({ error: 'Please select a valid program track.' });
      return;
    }
    if (testTitle.length < 2) {
      res.status(400).json({ error: 'Please enter the test or paper name.' });
      return;
    }
    if (!Number.isFinite(maxScore) || maxScore <= 0 || maxScore > 1000) {
      res.status(400).json({ error: 'Total marks must be between 1 and 1000.' });
      return;
    }
    if (!Number.isFinite(score) || score < 0 || score > maxScore) {
      res.status(400).json({ error: `Score must be between 0 and ${maxScore}.` });
      return;
    }
    if (!rawBase64) {
      res.status(400).json({ error: 'Please attach the checked answer sheet file (PDF or image).' });
      return;
    }

    const base64Clean = rawBase64.includes(',') ? rawBase64.slice(rawBase64.indexOf(',') + 1) : rawBase64;
    const fileBuf = Buffer.from(base64Clean, 'base64');
    if (fileBuf.length === 0 || fileBuf.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Answer sheet file must be non-empty and under 5 MB.' });
      return;
    }

    const detected = detectAnswerSheetFileType(fileBuf);
    if (!detected) {
      res.status(400).json({ error: 'Only PDF, JPG, PNG, or WEBP answer sheet files are supported.' });
      return;
    }

    const id = crypto.randomUUID();
    const storedFileName = `${id}.${detected.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, storedFileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    try {
      await fs.mkdir(UPLOADS_DIR, { recursive: true });
      await fs.writeFile(targetPath, fileBuf);

      const roundedScore = Math.round(score * 10) / 10;
      const roundedMax = Math.round(maxScore * 10) / 10;
      const percentage = Math.round((roundedScore / roundedMax) * 1000) / 10;

      const result = await withStoreLock(async () => {
        const store = await readStore();
        const existingRefs = new Set(store.answerSheets.map((s) => s.refId));
        const now = new Date().toISOString();
        const created: AnswerSheetRecord = {
          id,
          refId: generateUniqueRef('AS', existingRefs),
          studentName,
          course,
          testTitle,
          monthKey,
          score: roundedScore,
          maxScore: roundedMax,
          percentage,
          checkedBy,
          remarks,
          originalFileName: originalFileName.includes('.')
            ? originalFileName
            : `${originalFileName}.${detected.ext}`,
          storedFileName,
          mimeType: detected.mimeType,
          fileSizeBytes: fileBuf.length,
          checkedAt: now,
          updatedAt: now,
        };
        store.answerSheets.push(created);
        await writeStore(store);
        return {
          answerSheet: toPublicAnswerSheet(created),
          answerSheets: sortAnswerSheetsHighestFirst(store.answerSheets).map(toPublicAnswerSheet),
          monthlyTopperSummaries: computeMonthlyTopperSummaries(store),
        };
      });

      res.status(201).json(result);
    } catch {
      res.status(500).json({ error: 'Failed to save checked answer sheet.' });
    }
  });

  app.patch('/api/admin/answer-sheets/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const score = body.score !== undefined ? Number(body.score) : undefined;
    const maxScore = body.maxScore !== undefined ? Number(body.maxScore) : undefined;
    const remarks = typeof body.remarks === 'string' ? sanitizeText(body.remarks, 400) : undefined;

    try {
      const updated = await withStoreLock(async () => {
        const store = await readStore();
        const sheet = store.answerSheets.find((s) => s.id === id);
        if (!sheet) return { error: 'not_found' as const };

        const nextMax = maxScore !== undefined ? maxScore : sheet.maxScore;
        const nextScore = score !== undefined ? score : sheet.score;

        if (!Number.isFinite(nextMax) || nextMax <= 0 || nextMax > 1000) {
          return { error: 'invalid_max' as const };
        }
        if (!Number.isFinite(nextScore) || nextScore < 0 || nextScore > nextMax) {
          return { error: 'invalid_score' as const };
        }

        sheet.maxScore = Math.round(nextMax * 10) / 10;
        sheet.score = Math.round(nextScore * 10) / 10;
        sheet.percentage = Math.round((sheet.score / sheet.maxScore) * 1000) / 10;
        if (remarks !== undefined) sheet.remarks = remarks;
        sheet.updatedAt = new Date().toISOString();
        await writeStore(store);
        return {
          answerSheet: toPublicAnswerSheet(sheet),
          answerSheets: sortAnswerSheetsHighestFirst(store.answerSheets).map(toPublicAnswerSheet),
        };
      });

      if ('error' in updated) {
        if (updated.error === 'not_found') {
          res.status(404).json({ error: 'Checked answer sheet not found.' });
        } else {
          res.status(400).json({ error: 'Please enter a valid score and total marks.' });
        }
        return;
      }

      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update answer sheet score.' });
    }
  });

  app.delete('/api/admin/answer-sheets/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    try {
      const removed = await withStoreLock(async () => {
        const store = await readStore();
        const target = store.answerSheets.find((s) => s.id === id);
        if (!target) return null;
        store.answerSheets = store.answerSheets.filter((s) => s.id !== id);
        await writeStore(store);
        return target;
      });

      if (!removed) {
        res.status(404).json({ error: 'Checked answer sheet not found.' });
        return;
      }

      const filePath = path.resolve(UPLOADS_DIR, removed.storedFileName);
      if (filePath.startsWith(UPLOADS_DIR + path.sep)) {
        await fs.unlink(filePath).catch(() => undefined);
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete checked answer sheet.' });
    }
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const allowedStatuses: InquiryStatus[] = ['new', 'contacted', 'enrolled', 'closed'];
    const status = typeof body.status === 'string' && allowedStatuses.includes(body.status as InquiryStatus)
      ? (body.status as InquiryStatus)
      : undefined;
    const counselorNotes = typeof body.counselorNotes === 'string' ? sanitizeText(body.counselorNotes, 500) : undefined;

    try {
      const updated = await withStoreLock(async () => {
        const store = await readStore();
        const item = store.inquiries.find((i) => i.id === id);
        if (!item) return null;
        if (status) item.status = status;
        if (counselorNotes !== undefined) item.counselorNotes = counselorNotes;
        item.updatedAt = new Date().toISOString();
        await writeStore(store);
        return item;
      });

      if (!updated) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      res.json({ inquiry: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update inquiry.' });
    }
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    try {
      const removed = await withStoreLock(async () => {
        const store = await readStore();
        const before = store.inquiries.length;
        store.inquiries = store.inquiries.filter((i) => i.id !== id);
        if (store.inquiries.length === before) return false;
        await writeStore(store);
        return true;
      });
      if (!removed) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete inquiry.' });
    }
  });

  app.patch('/api/admin/batches/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const seatsNum = body.seatsLeft !== undefined ? Number(body.seatsLeft) : undefined;
    const startDate = typeof body.startDate === 'string' ? sanitizeText(body.startDate, 40) : undefined;
    const timing = typeof body.timing === 'string' ? sanitizeText(body.timing, 40) : undefined;

    if (seatsNum !== undefined && (!Number.isInteger(seatsNum) || seatsNum < 0 || seatsNum > 200)) {
      res.status(400).json({ error: 'Seats left must be a whole number between 0 and 200.' });
      return;
    }

    try {
      const updated = await withStoreLock(async () => {
        const store = await readStore();
        const batch = store.batches.find((b) => b.id === id);
        if (!batch) return null;
        if (seatsNum !== undefined) batch.seatsLeft = seatsNum;
        if (startDate) batch.startDate = startDate;
        if (timing) batch.timing = timing;
        await writeStore(store);
        return batch;
      });

      if (!updated) {
        res.status(404).json({ error: 'Batch not found.' });
        return;
      }
      res.json({ batch: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update batch.' });
    }
  });

  // Protected Counselor Moderation for Student Feedback
  app.patch('/api/admin/feedback/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const published = typeof body.published === 'boolean' ? body.published : undefined;
    const counselorReply =
      typeof body.counselorReply === 'string' ? sanitizeText(body.counselorReply, 400) : undefined;

    try {
      const updated = await withStoreLock(async () => {
        const store = await readStore();
        const item = store.feedback.find((f) => f.id === id);
        if (!item) return null;
        if (published !== undefined) item.published = published;
        if (counselorReply !== undefined) item.counselorReply = counselorReply;
        item.updatedAt = new Date().toISOString();
        await writeStore(store);
        const allFeedback = sortFeedbackNewestFirst(store.feedback);
        return {
          entry: item,
          allFeedback,
          publicFeedback: allFeedback.filter((f) => f.published !== false).map(toPublicFeedback),
          summary: computeFeedbackSummary(store.feedback),
        };
      });

      if (!updated) {
        res.status(404).json({ error: 'Student feedback entry not found.' });
        return;
      }
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to update student feedback.' });
    }
  });

  app.delete('/api/admin/feedback/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const before = store.feedback.length;
        store.feedback = store.feedback.filter((f) => f.id !== id);
        if (store.feedback.length === before) return null;
        await writeStore(store);
        const allFeedback = sortFeedbackNewestFirst(store.feedback);
        return {
          ok: true,
          allFeedback,
          publicFeedback: allFeedback.filter((f) => f.published !== false).map(toPublicFeedback),
          summary: computeFeedbackSummary(store.feedback),
        };
      });
      if (!result) {
        res.status(404).json({ error: 'Student feedback entry not found.' });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to delete student feedback.' });
    }
  });

  // Protected Counselor Routes for Announcements, Events & Holidays
  app.post('/api/admin/notices', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const categoryRaw = sanitizeText(body.category, 24).toLowerCase();
    const title = sanitizeText(body.title, 140);
    const dateStr = sanitizeText(body.dateStr, 20);
    const details = sanitizeText(body.details, 400);
    const active = body.active !== false;

    if (!ALLOWED_NOTICE_CATEGORIES.includes(categoryRaw as NoticeCategory)) {
      res.status(400).json({ error: 'Please select Announcement, Event, or Holiday.' });
      return;
    }
    if (title.length < 4) {
      res.status(400).json({ error: 'Please enter a notice title (at least 4 characters).' });
      return;
    }
    if (!isValidIsoDate(dateStr)) {
      res.status(400).json({ error: 'Please select a valid notice or holiday date.' });
      return;
    }

    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const existingRefs = new Set(store.notices.map((n) => n.refId));
        const now = new Date().toISOString();
        const created: CampusNoticeRecord = {
          id: crypto.randomUUID(),
          refId: generateUniqueRef('NT', existingRefs),
          category: categoryRaw as NoticeCategory,
          title,
          dateStr,
          details,
          active,
          createdAt: now,
          updatedAt: now,
        };
        store.notices.push(created);
        await writeStore(store);
        const allNotices = sortNoticesChronological(store.notices);
        return {
          notice: created,
          allNotices,
          publicNotices: allNotices.filter((n) => n.active !== false).map(toPublicNotice),
        };
      });
      res.status(201).json(result);
    } catch {
      res.status(500).json({ error: 'Failed to publish notice.' });
    }
  });

  app.patch('/api/admin/notices/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const active = typeof body.active === 'boolean' ? body.active : undefined;
    const title = typeof body.title === 'string' ? sanitizeText(body.title, 140) : undefined;
    const details = typeof body.details === 'string' ? sanitizeText(body.details, 400) : undefined;

    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const target = store.notices.find((n) => n.id === id);
        if (!target) return null;
        if (active !== undefined) target.active = active;
        if (title !== undefined && title.length >= 4) target.title = title;
        if (details !== undefined) target.details = details;
        target.updatedAt = new Date().toISOString();
        await writeStore(store);
        const allNotices = sortNoticesChronological(store.notices);
        return {
          notice: target,
          allNotices,
          publicNotices: allNotices.filter((n) => n.active !== false).map(toPublicNotice),
        };
      });
      if (!result) {
        res.status(404).json({ error: 'Campus notice not found.' });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to update campus notice.' });
    }
  });

  app.delete('/api/admin/notices/:id', requireAdmin, async (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    try {
      const result = await withStoreLock(async () => {
        const store = await readStore();
        const before = store.notices.length;
        store.notices = store.notices.filter((n) => n.id !== id);
        if (store.notices.length === before) return null;
        await writeStore(store);
        const allNotices = sortNoticesChronological(store.notices);
        return {
          ok: true,
          allNotices,
          publicNotices: allNotices.filter((n) => n.active !== false).map(toPublicNotice),
        };
      });
      if (!result) {
        res.status(404).json({ error: 'Campus notice not found.' });
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Failed to delete campus notice.' });
    }
  });

  // Protected No-Code Backup, Restore & Passcode Update Routes
  app.get('/api/admin/backup', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const store = await withStoreLock(() => readStore());
      const uploadedFiles: Record<string, string> = {};
      let bundledBytes = 0;
      const MAX_BACKUP_FILE_BUNDLE_BYTES = 45 * 1024 * 1024;

      for (const sheet of store.answerSheets) {
        if (!sheet.storedFileName || !/^[0-9a-f-]{36}\.(pdf|jpg|png|webp)$/.test(sheet.storedFileName)) {
          continue;
        }
        const resolvedPath = path.resolve(UPLOADS_DIR, sheet.storedFileName);
        if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) continue;
        try {
          const bytes = await fs.readFile(resolvedPath);
          if (bytes.length > 0 && bundledBytes + bytes.length <= MAX_BACKUP_FILE_BUNDLE_BYTES) {
            uploadedFiles[sheet.storedFileName] = bytes.toString('base64');
            bundledBytes += bytes.length;
          }
        } catch {
          // Skip missing upload file gracefully
        }
      }

      const sanitizedPayload = {
        app: 'anils-commerce',
        version: 2,
        exportedAt: new Date().toISOString(),
        data: {
          batches: store.batches,
          inquiries: store.inquiries,
          demos: store.demos,
          answerSheets: store.answerSheets,
          transactions: store.transactions,
          monthlyClosings: store.monthlyClosings,
          monthlyToppers: store.monthlyToppers,
          prizeMonths: store.prizeMonths,
          feedback: store.feedback,
          notices: store.notices,
        },
        uploadedFiles,
      };
      const stamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="anils-commerce-backup-${stamp}.json"`
      );
      res.send(JSON.stringify(sanitizedPayload, null, 2));
    } catch {
      res.status(500).json({ error: 'Could not generate backup file.' });
    }
  });

  app.post('/api/admin/restore', requireAdmin, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const rawData =
      body.data && typeof body.data === 'object' && !Array.isArray(body.data)
        ? (body.data as Partial<StoreData>)
        : null;

    if (!rawData || !Array.isArray(rawData.batches)) {
      res.status(400).json({
        error: 'Please select a valid Anils Commerce backup JSON file.',
      });
      return;
    }

    const safeObjectArray = <T>(arr: unknown): T[] | undefined => {
      if (!Array.isArray(arr)) return undefined;
      return arr.filter((item): item is T => Boolean(item) && typeof item === 'object' && !Array.isArray(item));
    };

    const uploadedFilesRaw =
      body.uploadedFiles && typeof body.uploadedFiles === 'object' && !Array.isArray(body.uploadedFiles)
        ? (body.uploadedFiles as Record<string, unknown>)
        : null;

    try {
      await withStoreLock(async () => {
        const current = await readStore();
        const restored = normalizeStoreData({
          batches: safeObjectArray(rawData.batches),
          inquiries: safeObjectArray(rawData.inquiries),
          demos: safeObjectArray(rawData.demos),
          answerSheets: safeObjectArray(rawData.answerSheets),
          transactions: safeObjectArray(rawData.transactions),
          monthlyClosings: safeObjectArray(rawData.monthlyClosings),
          monthlyToppers: safeObjectArray(rawData.monthlyToppers),
          prizeMonths: safeObjectArray(rawData.prizeMonths),
          feedback: safeObjectArray(rawData.feedback),
          notices: safeObjectArray(rawData.notices),
          adminAuth: current.adminAuth,
        });

        if (uploadedFilesRaw) {
          const referencedNames = new Set(restored.answerSheets.map((s) => s.storedFileName));
          await fs.mkdir(UPLOADS_DIR, { recursive: true });
          for (const [fileName, encoded] of Object.entries(uploadedFilesRaw)) {
            if (
              typeof encoded !== 'string' ||
              !referencedNames.has(fileName) ||
              !/^[0-9a-f-]{36}\.(pdf|jpg|png|webp)$/.test(fileName)
            ) {
              continue;
            }
            const targetPath = path.resolve(UPLOADS_DIR, fileName);
            if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) continue;
            const fileBuf = Buffer.from(encoded, 'base64');
            if (fileBuf.length === 0 || fileBuf.length > MAX_UPLOAD_BYTES) continue;
            if (!detectAnswerSheetFileType(fileBuf)) continue;
            const tmpFile = `${targetPath}.${crypto.randomUUID()}.tmp`;
            await fs.writeFile(tmpFile, fileBuf);
            await fs.rename(tmpFile, targetPath);
          }
        }

        await writeStore(restored);
        await syncTransactionsExcelFile(restored);
      });
      res.json({ ok: true, message: 'Website records restored successfully.' });
    } catch {
      res.status(500).json({ error: 'Failed to restore website backup.' });
    }
  });

  app.post('/api/admin/change-passcode', requireAdmin, async (req: Request, res: Response) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    if (envPasscode) {
      res.status(409).json({
        error:
          'Staff passcode is managed via server secrets (ADMIN_PASSCODE). Update it in your hosting Secrets panel.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const currentPasscode =
      typeof body.currentPasscode === 'string' ? body.currentPasscode.trim() : '';
    const newPasscode =
      typeof body.newPasscode === 'string' ? body.newPasscode.trim() : '';

    if (!currentPasscode || newPasscode.length < 6 || newPasscode.length > 128) {
      res.status(400).json({
        error: 'Enter your current passcode and a new passcode between 6 and 128 characters.',
      });
      return;
    }

    try {
      const changed = await withStoreLock(async () => {
        const store = await readStore();
        if (!store.adminAuth) return 'unclaimed' as const;
        const derived = hashPasscode(currentPasscode, store.adminAuth.salt);
        const storedHash = Buffer.from(store.adminAuth.hash, 'hex');
        if (
          derived.length !== storedHash.length ||
          !crypto.timingSafeEqual(derived, storedHash)
        ) {
          return 'invalid' as const;
        }
        const newSalt = crypto.randomBytes(16).toString('hex');
        const newHash = hashPasscode(newPasscode, newSalt).toString('hex');
        store.adminAuth = {
          salt: newSalt,
          hash: newHash,
          createdAt: new Date().toISOString(),
        };
        await writeStore(store);
        return 'ok' as const;
      });

      if (changed === 'unclaimed') {
        res.status(400).json({ error: 'Staff passcode is not claimed yet.' });
        return;
      }
      if (changed === 'invalid') {
        res.status(400).json({ error: 'Current passcode did not match.' });
        return;
      }

      res.json({ ok: true, token: createAuthToken() });
    } catch {
      res.status(500).json({ error: 'Could not update staff passcode.' });
    }
  });

  // Mount Vite middlewares in dev, or serve built dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Anils Commerce server listening on http://0.0.0.0:${PORT}`);
  });

  let shuttingDown = false;
  const gracefulShutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    httpServer.close(() => {
      withStoreLock(async () => undefined).finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.once('SIGTERM', gracefulShutdown);
  process.once('SIGINT', gracefulShutdown);
}

createServer().catch((err) => {
  console.error('Failed to start Anils Commerce server:', err);
  process.exit(1);
});
