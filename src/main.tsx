import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './index.css';
import * as bootstrap from 'bootstrap';
import type { User } from 'firebase/auth';
import {
  addAuthorizedCounselorInFirestore,
  auth,
  createFeedbackInFirestore,
  deleteCloudInquiryInFirestore,
  generateInquiryRefId,
  listAuthorizedCounselorsFromFirestore,
  listCloudInquiriesFromFirestore,
  listPublishedFeedbackFromFirestore,
  removeAuthorizedCounselorInFirestore,
  saveAdmissionInquiryToFirestore,
  signInCounselorWithGoogle,
  signOutCounselorGoogle,
  subscribeCounselorAuth,
  updateCloudInquiryInFirestore,
  type AuthorizedCounselorRecord,
} from './firebase';

interface CommerceSubject {
  id: string;
  title: string;
  tracks: ('ca' | 'cma' | 'boards' | 'bcom')[];
  trackLabel: string;
  faculty: string;
  weeklyHours: string;
  summary: string;
  topics: string[];
}

interface PathwayLevel {
  level: string;
  duration: string;
  eligibility: string;
  papers: string[];
}

interface BatchSchedule {
  id?: string;
  course: string;
  level: string;
  startDate: string;
  timing: string;
  mode: 'Classroom' | 'Live Online';
  seatsLeft: number;
}

interface AdmissionInquiryRecord {
  id: string;
  refId: string;
  name: string;
  guardianName?: string;
  dob?: string;
  phone: string;
  parentPhone: string;
  email: string;
  address?: string;
  school: string;
  program: string;
  marks10: number;
  marks12: string;
  mode: 'classroom' | 'online';
  preferredTiming?: string;
  includeCrashCourse: boolean;
  quotedFee: number;
  subjectsIncluded?: string[];
  notes: string;
  status: 'new' | 'contacted' | 'enrolled' | 'closed';
  counselorNotes: string;
  createdAt: string;
  source?: string;
  storageSource?: 'server' | 'cloud';
}

interface AnswerSheetItem {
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
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';
  fileSizeBytes: number;
  checkedAt: string;
  fileUrl: string;
}

interface MonthlyTopStudentRankedItem {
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

interface MonthlyTopperSummaryItem {
  monthKey: string;
  monthLabel: string;
  isPrizeMonth: boolean;
  prizeTitle: string;
  prize1: string;
  prize2: string;
  prize3: string;
  distributionNote: string;
  totalParticipants: number;
  topThree: MonthlyTopStudentRankedItem[];
  rankings: MonthlyTopStudentRankedItem[];
}

interface TransactionItem {
  id: string;
  refId: string;
  date: string;
  monthKey: string;
  type: 'income' | 'expense';
  category: string;
  partyName: string;
  course: string;
  paymentMode: string;
  amount: number;
  notes: string;
  createdAt: string;
}

interface MonthlyExpenseSummaryItem {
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

interface StudentFeedbackItem {
  id: string;
  refId: string;
  studentName: string;
  course: string;
  faculty: string;
  category: string;
  rating: number;
  wouldRecommend: boolean;
  message: string;
  published?: boolean;
  counselorReply: string;
  createdAt: string;
}

interface FeedbackSummaryItem {
  totalCount: number;
  averageRating: number;
  recommendPct: number;
}

type NoticeCategoryType = 'announcement' | 'event' | 'holiday';

interface CampusNoticeItem {
  id: string;
  refId: string;
  category: NoticeCategoryType;
  title: string;
  dateStr: string;
  details: string;
  active?: boolean;
  createdAt: string;
}

const TXN_CATEGORIES_BY_TYPE: Record<'income' | 'expense', string[]> = {
  expense: [
    'Faculty Honorarium / Salary',
    'Campus Rent & Maintenance',
    'Electricity & Internet',
    'Printing & Study Material',
    'Mock Test Evaluation',
    'Marketing & Stationery',
    'Other Expense',
  ],
  income: [
    'Tuition Fee',
    'Crash Course Fee',
    'Study Material / Books',
    'Mock Test Series',
    'Other Income',
  ],
};

const SUBJECTS: CommerceSubject[] = [
  {
    id: 'fin-acc',
    title: 'Financial & Corporate Accounting',
    tracks: ['ca', 'cma', 'boards', 'bcom'],
    trackLabel: 'Class XI–XII · B.Com · CA · CMA',
    faculty: 'Dr. B. Hari Prasad Rao',
    weeklyHours: '8 hrs / week',
    summary:
      'Complete progression from Double-Entry fundamentals, Partnership & Company Accounts to Ind AS consolidation, amalgamation, and Schedule III financial reporting.',
    topics: [
      'Journal, Ledger, Trial Balance & Bank Reconciliation',
      'Partnership Admission, Retirement & Dissolution',
      'Issue of Shares, Debentures & Redemption',
      'Company Final Accounts (Schedule III) & Cash Flow',
      'AS & Ind AS Frameworks, Amalgamation & Consolidation',
    ],
  },
  {
    id: 'cost-mgmt',
    title: 'Cost & Management Accounting',
    tracks: ['ca', 'cma', 'bcom'],
    trackLabel: 'CA Inter & Final · CMA Inter & Final · B.Com',
    faculty: 'Mr. Suman Shetty',
    weeklyHours: '6 hrs / week',
    summary:
      'Master material, labour, and overhead absorption alongside marginal costing, standard variances, Activity-Based Costing, and strategic cost control.',
    topics: [
      'Cost Sheet, Job, Batch & Process Costing',
      'Activity-Based Costing & Service Costing',
      'Standard Costing & Variance Analysis',
      'Marginal Costing, CVP & Decision Making',
      'Budgetary Control & Transfer Pricing',
    ],
  },
  {
    id: 'direct-tax',
    title: 'Direct Taxation & International Tax',
    tracks: ['ca', 'cma', 'bcom'],
    trackLabel: 'CA Inter & Final · CMA Inter & Final · B.Com',
    faculty: 'Mr. Suman Shetty',
    weeklyHours: '6 hrs / week',
    summary:
      'Provision-by-provision mastery of the Income-tax Act across Five Heads of Income, deductions, TDS/TCS, corporate MAT, and DTAA cross-border rules.',
    topics: [
      'Residential Status & Scope of Total Income',
      'Salary, House Property, PGBP, Capital Gains & Other Sources',
      'Clubbing, Set-Off & Chapter VI-A Deductions',
      'TDS, TCS, Advance Tax & Return Filing Procedures',
      'Transfer Pricing, DTAA & Non-Resident Taxation',
    ],
  },
  {
    id: 'indirect-tax',
    title: 'Indirect Taxation (GST & Customs)',
    tracks: ['ca', 'cma', 'bcom'],
    trackLabel: 'CA Inter & Final · CMA Inter & Final · B.Com',
    faculty: 'Mr. Suman Shetty',
    weeklyHours: '5 hrs / week',
    summary:
      'Practical command over CGST/SGST/IGST supply rules, Input Tax Credit (ITC), e-invoicing, annual returns, and Customs valuation.',
    topics: [
      'Charge of GST, Time, Place & Value of Supply',
      'Input Tax Credit Eligibility, Blocked Credits & Reversal',
      'Composition Scheme, Registration & Tax Invoice',
      'GSTR Filings, Refunds & Demand Adjudication',
      'Customs Valuation, Baggage & Duty Drawback',
    ],
  },
  {
    id: 'corp-law',
    title: 'Business, Corporate & Economic Laws',
    tracks: ['ca', 'cma', 'bcom'],
    trackLabel: 'CA Foundation–Final · CMA · B.Com',
    faculty: 'Mrs. Roja',
    weeklyHours: '5 hrs / week',
    summary:
      'Case-law backed instruction on Indian Contract Act, Sale of Goods, Companies Act 2013, SEBI regulations, and Insolvency & Bankruptcy Code.',
    topics: [
      'Indian Contract Act 1872 & Sale of Goods Act 1930',
      'Negotiable Instruments & LLP Act 2008',
      'Companies Act 2013: Incorporation, Shares, Directors & Meetings',
      'FEMA, PMLA & Competition Law Essentials',
      'Insolvency & Bankruptcy Code (IBC) Case Studies',
    ],
  },
  {
    id: 'auditing',
    title: 'Auditing, Assurance & Ethics',
    tracks: ['ca', 'cma', 'bcom'],
    trackLabel: 'CA Inter & Final · CMA Final · B.Com',
    faculty: 'Dr. B. Hari Prasad Rao',
    weeklyHours: '4 hrs / week',
    summary:
      'Standards on Auditing (SAs), CARO 2020 reporting, internal control evaluation, company audit, and forensic audit procedures.',
    topics: [
      'Audit Strategy, Risk Assessment & Internal Controls',
      'Vouching, Verification & Audit Sampling (SA 500–580)',
      'Company Audit, CARO 2020 & Audit Reports (SA 700)',
      'Cost Audit & Management Audit (ICMAI Standards)',
      'Professional Ethics & Peer Review Framework',
    ],
  },
  {
    id: 'fm-sfm',
    title: 'Financial Management & SFM',
    tracks: ['ca', 'cma', 'bcom'],
    trackLabel: 'CA Inter & Final · CMA Inter & Final · B.Com',
    faculty: 'Mr. Suman Shetty',
    weeklyHours: '6 hrs / week',
    summary:
      'Quantitative corporate finance covering capital budgeting, cost of capital, portfolio theory, derivatives, forex risk, and business valuation.',
    topics: [
      'Time Value of Money, Capital Budgeting & Risk Analysis',
      'Cost of Capital, Leverage & Dividend Decisions',
      'Working Capital & Receivables Management',
      'Portfolio Theory (CAPM), Mutual Funds & Bond Valuation',
      'Futures, Options, Swaps & International Forex Hedging',
    ],
  },
  {
    id: 'economics',
    title: 'Micro, Macro & Indian Economy',
    tracks: ['ca', 'cma', 'boards', 'bcom'],
    trackLabel: 'Class XI–XII · B.Com · CA Foundation · CMA',
    faculty: 'Mrs. Roja',
    weeklyHours: '5 hrs / week',
    summary:
      'Graphical and analytical mastery of consumer behaviour, market structures, national income accounting, monetary policy, and Indian fiscal reforms.',
    topics: [
      'Demand, Elasticity, Production & Cost Curves',
      'Perfect Competition, Monopoly & Oligopoly Pricing',
      'National Income Accounting & Keynesian Multiplier',
      'Money, Banking, RBI Policy & Inflation Control',
      'Union Budget, Balance of Payments & Trade Policy',
    ],
  },
  {
    id: 'quant-stats',
    title: 'Business Mathematics, Stats & Reasoning',
    tracks: ['ca', 'cma', 'boards', 'bcom'],
    trackLabel: 'CA Foundation · CMA Foundation · B.Com · XI–XII',
    faculty: 'Dr. B. Hari Prasad Rao',
    weeklyHours: '5 hrs / week',
    summary:
      'Speed-focused quantitative training in annuities, permutations, calculus, probability distributions, correlation, and index numbers.',
    topics: [
      'Ratio, Proportion, Indices, Equations & Matrices',
      'Time Value of Money, Annuities & Compounding',
      'Permutations, Combinations & Differential Calculus',
      'Measures of Central Tendency, Dispersion & Probability',
      'Correlation, Regression, Time Series & Logical Reasoning',
    ],
  },
  {
    id: 'business-studies',
    title: 'Business Studies & Strategic Management',
    tracks: ['ca', 'cma', 'boards', 'bcom'],
    trackLabel: 'Class XI–XII · B.Com · CA Inter · CMA Inter',
    faculty: 'Mrs. Roja',
    weeklyHours: '4 hrs / week',
    summary:
      'Structured answer-writing for principles of management, marketing, financial markets, Porter Five Forces, and corporate strategy.',
    topics: [
      'Principles & Functions of Management (Planning to Controlling)',
      'Business Finance, SEBI & Capital Markets',
      'Marketing Mix, Consumer Protection & Entrepreneurship',
      'External Environment Analysis & SWOT / BCG Matrix',
      'Strategy Formulation, Implementation & Control',
    ],
  },
  {
    id: 'omsm',
    title: 'Operations Management & Strategic Mgmt',
    tracks: ['cma'],
    trackLabel: 'CMA Intermediate Paper 9',
    faculty: 'Mr. Suman Shetty',
    weeklyHours: '4 hrs / week',
    summary:
      'Dedicated ICMAI syllabus module covering capacity planning, linear programming, PERT/CPM network scheduling, quality control, and strategy.',
    topics: [
      'Operations Planning, Forecasting & Plant Layout',
      'Linear Programming, Transportation & Assignment Models',
      'Project Management: PERT & CPM Critical Path',
      'Six Sigma, TQM & Preventive Maintenance',
      'Strategic Analysis & Digital Enterprise Strategy',
    ],
  },
  {
    id: 'corp-fin-reporting',
    title: 'Corporate Financial Reporting & Valuation',
    tracks: ['ca', 'cma'],
    trackLabel: 'CA Final Paper 1 · CMA Final Paper 18',
    faculty: 'Dr. B. Hari Prasad Rao',
    weeklyHours: '6 hrs / week',
    summary:
      'Advanced Ind AS accounting standards, business combinations, financial instruments (Ind AS 109), and integrated corporate reporting.',
    topics: [
      'Ind AS 115 Revenue, Ind AS 116 Leases & Ind AS 102',
      'Financial Instruments Recognition & Hedge Accounting',
      'Business Combinations & Consolidated Balance Sheets',
      'Share-Based Payments & Employee Benefits',
      'Integrated Reporting & Sustainability Disclosures',
    ],
  },
];

const PATHWAYS: Record<'ca' | 'cma', PathwayLevel[]> = {
  ca: [
    {
      level: 'CA Foundation',
      duration: '4.5 Months · 400+ Lecture Hours',
      eligibility: 'Class XII Appearing / Passed',
      papers: [
        'Paper 1: Accounting (Descriptive)',
        'Paper 2: Business Laws (Descriptive)',
        'Paper 3: Quantitative Aptitude (MCQ)',
        'Paper 4: Business Economics (MCQ)',
      ],
    },
    {
      level: 'CA Intermediate (Group I & II)',
      duration: '8 Months · 750+ Lecture Hours',
      eligibility: 'CA Foundation / Direct Graduate Entry',
      papers: [
        'Paper 1: Advanced Accounting',
        'Paper 2: Corporate & Other Laws',
        'Paper 3: Taxation (Direct Tax + GST)',
        'Paper 4: Cost & Management Accounting',
        'Paper 5: Auditing & Ethics',
        'Paper 6: Financial Management & Strategic Management',
      ],
    },
    {
      level: 'CA Final (Group I & II)',
      duration: '9 Months · Case-Study Driven',
      eligibility: 'CA Inter Cleared & Articleship',
      papers: [
        'Paper 1: Financial Reporting (Ind AS)',
        'Paper 2: Advanced Financial Management (AFM)',
        'Paper 3: Advanced Auditing, Assurance & Ethics',
        'Paper 4: Direct Tax Laws & International Tax',
        'Paper 5: Indirect Tax Laws (GST & Customs)',
        'Paper 6: Integrated Business Solutions (Multi-Disciplinary)',
      ],
    },
  ],
  cma: [
    {
      level: 'CMA Foundation',
      duration: '4 Months · 340+ Lecture Hours',
      eligibility: 'Class XII Appearing / Passed',
      papers: [
        'Paper 1: Fundamentals of Business Laws & Communication',
        'Paper 2: Fundamentals of Financial & Cost Accounting',
        'Paper 3: Fundamentals of Business Mathematics & Statistics',
        'Paper 4: Fundamentals of Business Economics & Management',
      ],
    },
    {
      level: 'CMA Intermediate (Syllabus 2022)',
      duration: '8 Months · 760+ Lecture Hours',
      eligibility: 'CMA Foundation / Graduate Entry',
      papers: [
        'Paper 5 & 6: Business Laws & Ethics · Financial Accounting',
        'Paper 7 & 8: Direct & Indirect Tax · Cost Accounting',
        'Paper 9 & 10: Operations & Strategic Mgmt · Corp Accounting & Audit',
        'Paper 11 & 12: Financial Mgmt & Data Analytics · Management Accounting',
      ],
    },
    {
      level: 'CMA Final (Syllabus 2022)',
      duration: '9 Months · Strategic & Valuation Focus',
      eligibility: 'CMA Inter Cleared & Practical Training',
      papers: [
        'Paper 13 & 14: Corporate & Economic Laws · Strategic Financial Mgmt',
        'Paper 15 & 16: Direct Tax & Intl Tax · Strategic Cost Management',
        'Paper 17 & 18: Cost & Management Audit · Corporate Financial Reporting',
        'Paper 19 & 20: Indirect Tax Laws & Practice · Strategic Performance & Valuation',
      ],
    },
  ],
};

const BATCHES: BatchSchedule[] = [
  {
    course: 'CA Foundation',
    level: 'May / Sep Attempt',
    startDate: '08 Dec 2026',
    timing: '07:30 AM – 11:30 AM',
    mode: 'Classroom',
    seatsLeft: 14,
  },
  {
    course: 'CA Intermediate (G1 + G2)',
    level: 'Sep / Jan Attempt',
    startDate: '14 Dec 2026',
    timing: '07:00 AM – 01:00 PM',
    mode: 'Classroom',
    seatsLeft: 9,
  },
  {
    course: 'CMA Intermediate (All 8)',
    level: 'June 2027 Attempt',
    startDate: '16 Dec 2026',
    timing: '06:00 PM – 09:00 PM',
    mode: 'Classroom',
    seatsLeft: 18,
  },
  {
    course: 'Class XII Commerce',
    level: '2026–27 Board Batch',
    startDate: '05 Jan 2027',
    timing: '04:00 PM – 06:30 PM',
    mode: 'Classroom',
    seatsLeft: 11,
  },
  {
    course: 'CA Final (FR + AFM + DT)',
    level: 'May 2027 Attempt',
    startDate: '10 Jan 2027',
    timing: '06:45 AM – 09:45 AM',
    mode: 'Classroom',
    seatsLeft: 22,
  },
  {
    course: '+3 Commerce (1st–3rd Yr) / B.Com',
    level: 'University & Hons Exam Prep',
    startDate: '12 Jan 2027',
    timing: '05:00 PM – 07:30 PM',
    mode: 'Classroom',
    seatsLeft: 16,
  },
];

const FEE_TABLE: Record<string, { label: string; classroom: number; online: number; installments: string }> = {
  'ca-foundation': {
    label: 'CA Foundation',
    classroom: 6650,
    online: 6650,
    installments: '2 interest-free installments available · Printed books included',
  },
  'ca-inter': {
    label: 'CA Intermediate',
    classroom: 12250,
    online: 12250,
    installments: '3 interest-free installments available · 16 mock tests included',
  },
  'ca-final': {
    label: 'CA Final',
    classroom: 20000,
    online: 20000,
    installments: '3 interest-free installments available · Amendment modules included',
  },
  'cma-foundation': {
    label: 'CMA Foundation',
    classroom: 6650,
    online: 6650,
    installments: '2 interest-free installments available · Printed books included',
  },
  'cma-inter': {
    label: 'CMA Intermediate',
    classroom: 12250,
    online: 12250,
    installments: '3 interest-free installments available · Practical workbooks included',
  },
  'cma-final': {
    label: 'CMA Final',
    classroom: 20000,
    online: 20000,
    installments: '3 interest-free installments available · Amendment & case modules included',
  },
  'class-11': {
    label: 'Class XI Commerce',
    classroom: 9600,
    online: 9600,
    installments: 'Quarterly fee plan available · Printed workbooks & tests included',
  },
  'class-12': {
    label: 'Class XII Commerce',
    classroom: 9600,
    online: 9600,
    installments: 'Quarterly fee plan available · Board test series included',
  },
  'plus3-1st': {
    label: '+3 1st Year (B.Com Hons)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester I & II fee plan available · Past paper bank included',
  },
  'plus3-2nd': {
    label: '+3 2nd Year (B.Com Hons)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester III & IV fee plan available · Corporate & Tax workbooks included',
  },
  'plus3-3rd': {
    label: '+3 3rd Year (B.Com Hons)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester V & VI fee plan available · GST & FM mock series included',
  },
  'bcom-hons': {
    label: 'B.Com (Hons/Prog)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester-wise payment available · Past paper bank included',
  },
};

interface CourseSubjectDetail {
  name: string;
  faculty: string;
  hours: string;
}

const COURSE_SUBJECTS_MAP: Record<string, CourseSubjectDetail[]> = {
  'Class XI Commerce': [
    { name: 'Financial Accounting (Journal, Ledger, BRS & Final Accounts)', faculty: 'Dr. B. Hari Prasad Rao', hours: '6 hrs/wk' },
    { name: 'Business Studies & Management Principles', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
    { name: 'Microeconomics & Statistics for Economics', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
    { name: 'Business Mathematics / Applied Maths', faculty: 'Dr. B. Hari Prasad Rao', hours: '4 hrs/wk' },
  ],
  'Class XII Commerce': [
    { name: 'Accountancy (Partnership, Company Accounts & Cash Flow)', faculty: 'Dr. B. Hari Prasad Rao', hours: '6 hrs/wk' },
    { name: 'Business Studies (Management, Finance & Marketing)', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
    { name: 'Macroeconomics & Indian Economic Development', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
    { name: 'Costing / Business Mathematics (Board Electives & PYQs)', faculty: 'Mr. Suman Shetty', hours: '4 hrs/wk' },
  ],
  '+3 1st Year (B.Com Hons)': [
    { name: 'Financial Accounting (Ind AS & Departmental/Branch Accounts)', faculty: 'Dr. B. Hari Prasad Rao', hours: '5 hrs/wk' },
    { name: 'Business Law (Contract Act, Sale of Goods & LLP)', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
    { name: 'Business Economics & Quantitative Methods', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
    { name: 'Cost Accounting Fundamentals & Business Organisation', faculty: 'Mr. Suman Shetty', hours: '4 hrs/wk' },
  ],
  '+3 2nd Year (B.Com Hons)': [
    { name: 'Corporate Accounting (Shares, Debentures & Amalgamation)', faculty: 'Dr. B. Hari Prasad Rao', hours: '5 hrs/wk' },
    { name: 'Cost & Management Accounting (Budgets & Variance Analysis)', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Income Tax Law & Practice (Direct Taxation)', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Company Law & Corporate Governance', faculty: 'Mrs. Roja', hours: '3 hrs/wk' },
  ],
  '+3 3rd Year (B.Com Hons)': [
    { name: 'Auditing & Corporate Governance', faculty: 'Dr. B. Hari Prasad Rao', hours: '4 hrs/wk' },
    { name: 'Indirect Tax Laws (GST & Customs Practice)', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Financial Management & Investment Analysis', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Business Statistics, Research & Project Work', faculty: 'Dr. B. Hari Prasad Rao', hours: '4 hrs/wk' },
  ],
  'B.Com (Hons/Prog)': [
    { name: 'Financial & Corporate Accounting', faculty: 'Dr. B. Hari Prasad Rao', hours: '5 hrs/wk' },
    { name: 'Cost & Management Accounting', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Direct & Indirect Taxation (Income Tax & GST)', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Business, Company Law & Auditing', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
  ],
  'CA Foundation': [
    { name: 'Paper 1: Accounting (Descriptive)', faculty: 'Dr. B. Hari Prasad Rao', hours: '6 hrs/wk' },
    { name: 'Paper 2: Business Laws (Descriptive)', faculty: 'Mrs. Roja', hours: '5 hrs/wk' },
    { name: 'Paper 3: Quantitative Aptitude (Maths, Stats & LR - MCQ)', faculty: 'Dr. B. Hari Prasad Rao', hours: '5 hrs/wk' },
    { name: 'Paper 4: Business Economics (MCQ)', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
  ],
  'CA Intermediate': [
    { name: 'Paper 1: Advanced Accounting', faculty: 'Dr. B. Hari Prasad Rao', hours: '6 hrs/wk' },
    { name: 'Paper 2: Corporate & Other Laws', faculty: 'Mrs. Roja', hours: '5 hrs/wk' },
    { name: 'Paper 3: Taxation (Direct Tax + GST)', faculty: 'Mr. Suman Shetty', hours: '6 hrs/wk' },
    { name: 'Paper 4: Cost & Management Accounting', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Paper 5: Auditing & Ethics', faculty: 'Dr. B. Hari Prasad Rao', hours: '4 hrs/wk' },
    { name: 'Paper 6: Financial Mgmt & Strategic Mgmt', faculty: 'Mr. Suman Shetty & Mrs. Roja', hours: '5 hrs/wk' },
  ],
  'CA Final': [
    { name: 'Paper 1: Financial Reporting (Ind AS)', faculty: 'Dr. B. Hari Prasad Rao', hours: '6 hrs/wk' },
    { name: 'Paper 2: Advanced Financial Management (AFM)', faculty: 'Mr. Suman Shetty', hours: '6 hrs/wk' },
    { name: 'Paper 3: Advanced Auditing, Assurance & Ethics', faculty: 'Dr. B. Hari Prasad Rao', hours: '4 hrs/wk' },
    { name: 'Paper 4: Direct Tax Laws & International Taxation', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Paper 5: Indirect Tax Laws (GST & Customs)', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Paper 6: Integrated Business Solutions (Case Studies)', faculty: 'Combined Faculty', hours: '4 hrs/wk' },
  ],
  'CMA Foundation': [
    { name: 'Paper 1: Fundamentals of Business Laws & Communication', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
    { name: 'Paper 2: Fundamentals of Financial & Cost Accounting', faculty: 'Dr. B. Hari Prasad Rao', hours: '6 hrs/wk' },
    { name: 'Paper 3: Fundamentals of Business Maths & Statistics', faculty: 'Dr. B. Hari Prasad Rao', hours: '5 hrs/wk' },
    { name: 'Paper 4: Fundamentals of Business Economics & Mgmt', faculty: 'Mrs. Roja', hours: '4 hrs/wk' },
  ],
  'CMA Intermediate': [
    { name: 'Paper 5 & 6: Business Laws & Ethics · Financial Accounting', faculty: 'Mrs. Roja & Dr. B. Hari', hours: '6 hrs/wk' },
    { name: 'Paper 7 & 8: Direct & Indirect Tax · Cost Accounting', faculty: 'Mr. Suman Shetty', hours: '6 hrs/wk' },
    { name: 'Paper 9 & 10: Operations & Strategic Mgmt · Corp Acc & Audit', faculty: 'Mr. Suman Shetty & Dr. B. Hari', hours: '5 hrs/wk' },
    { name: 'Paper 11 & 12: Financial Mgmt & Data Analytics · Mgmt Acc', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
  ],
  'CMA Final': [
    { name: 'Paper 13 & 14: Corporate Laws · Strategic Financial Mgmt', faculty: 'Mrs. Roja & Mr. Suman Shetty', hours: '5 hrs/wk' },
    { name: 'Paper 15 & 16: Direct & Intl Tax · Strategic Cost Mgmt', faculty: 'Mr. Suman Shetty', hours: '6 hrs/wk' },
    { name: 'Paper 17 & 18: Cost & Mgmt Audit · Corp Financial Reporting', faculty: 'Dr. B. Hari Prasad Rao', hours: '5 hrs/wk' },
    { name: 'Paper 19 & 20: Indirect Tax Practice · Strategic Valuation', faculty: 'Mr. Suman Shetty', hours: '5 hrs/wk' },
  ],
};

function renderCourseSubjectsBox(
  container: HTMLElement | null,
  programLabel: string,
  compact = false
): void {
  if (!container) return;
  container.textContent = '';

  const subjects = programLabel ? COURSE_SUBJECTS_MAP[programLabel] ?? [] : [];

  const header = document.createElement('div');
  header.className = 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-2';
  const title = document.createElement('span');
  title.className = 'fw-bold small';
  title.textContent = programLabel
    ? `Subjects Covered in ${programLabel}`
    : 'Subjects Covered According to Course';
  const badge = document.createElement('span');
  badge.className = 'ac-meta-line ac-tabular';
  badge.textContent =
    subjects.length > 0 ? `${subjects.length} Core Subjects / Papers` : 'Dynamic Syllabus Preview';
  header.append(title, badge);
  container.appendChild(header);

  if (subjects.length === 0) {
    const prompt = document.createElement('div');
    prompt.className = 'small text-secondary';
    prompt.textContent =
      'Select your Target Course above to view all included subjects, lead faculty, and weekly practice hours.';
    container.appendChild(prompt);
    return;
  }

  const grid = document.createElement('div');
  grid.className = compact ? 'd-flex flex-column gap-1' : 'row g-2';

  subjects.forEach((subj, idx) => {
    const col = document.createElement('div');
    col.className = compact ? '' : 'col-md-6';

    const row = document.createElement('div');
    row.className = 'ac-subject-pill-row h-100';

    const top = document.createElement('div');
    top.className = 'small fw-semibold text-dark';
    top.textContent = `${String(idx + 1).padStart(2, '0')}. ${subj.name}`;

    row.appendChild(top);

    if (!compact) {
      const meta = document.createElement('div');
      meta.className = 'ac-meta-line mt-1';
      meta.textContent = `${subj.faculty} · ${subj.hours}`;
      row.appendChild(meta);
    }

    col.appendChild(row);
    grid.appendChild(col);
  });

  container.appendChild(grid);
}

function findFeeEntryByProgramName(programName: string) {
  const normalized = programName.toLowerCase();
  return Object.values(FEE_TABLE).find(
    (item) =>
      item.label.toLowerCase() === normalized ||
      normalized.includes(item.label.toLowerCase()) ||
      item.label.toLowerCase().includes(normalized)
  );
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

const DEFAULT_STUDENT_FEEDBACK: StudentFeedbackItem[] = [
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
  },
];

function computeLocalFeedbackSummary(items: StudentFeedbackItem[]): FeedbackSummaryItem {
  const published = items.filter((item) => item.published !== false);
  const totalCount = published.length;
  if (totalCount === 0) {
    return { totalCount: 0, averageRating: 0, recommendPct: 0 };
  }
  const sum = published.reduce((acc, item) => acc + item.rating, 0);
  const rec = published.filter((item) => item.wouldRecommend).length;
  return {
    totalCount,
    averageRating: Math.round((sum / totalCount) * 10) / 10,
    recommendPct: Math.round((rec / totalCount) * 100),
  };
}

const DEFAULT_CAMPUS_NOTICES: CampusNoticeItem[] = [
  {
    id: 'ntc-2026-1',
    refId: 'NT-26101',
    category: 'announcement',
    title: 'CA Foundation & Class XII Pre-Board Mock Series Registration Open',
    dateStr: '2026-12-18',
    details: 'Collect test schedules and answer booklets at the Gandhi Nagar office desk before 6:00 PM.',
    active: true,
    createdAt: '2026-12-16T09:00:00.000Z',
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
  },
];

function formatNoticeDateShort(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const dt = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function initAnilsCommerceApp(): void {
  // Bootstrap component instances
  const offcanvasEl = document.getElementById('syllabusOffcanvas');
  const toastEl = document.getElementById('acToast');
  const sheetPreviewModalEl = document.getElementById('answerSheetPreviewModal');
  const noticesBoardModalEl = document.getElementById('noticesBoardModal');
  const staffModalDomEl = document.getElementById('staffPortalModal');

  const syllabusOffcanvas = offcanvasEl ? new bootstrap.Offcanvas(offcanvasEl) : null;
  const toastInstance = toastEl ? new bootstrap.Toast(toastEl, { delay: 4000 }) : null;
  const sheetPreviewModal = sheetPreviewModalEl ? new bootstrap.Modal(sheetPreviewModalEl) : null;
  const noticesBoardModal = noticesBoardModalEl ? new bootstrap.Modal(noticesBoardModalEl) : null;
  const staffPortalModal = staffModalDomEl ? new bootstrap.Modal(staffModalDomEl) : null;

  const showToast = (message: string) => {
    const msgEl = document.getElementById('acToastMessage');
    if (msgEl && toastInstance) {
      msgEl.textContent = message;
      toastInstance.show();
    }
  };

  // 1. Subject Directory Filtering & Search
  let activeTrack: 'all' | 'ca' | 'cma' | 'boards' | 'bcom' = 'all';
  let searchQuery = '';

  const subjectsGrid = document.getElementById('subjectsGrid');
  const subjectsEmptyState = document.getElementById('subjectsEmptyState');
  const subjectCountReadout = document.getElementById('subjectCountReadout');
  const subjectSearchInput = document.getElementById('subjectSearchInput') as HTMLInputElement | null;
  const resetSubjectFiltersBtn = document.getElementById('resetSubjectFiltersBtn');

  const openSyllabusDrawer = (subject: CommerceSubject) => {
    const titleEl = document.getElementById('syllabusOffcanvasLabel');
    const metaEl = document.getElementById('syllabusOffcanvasMeta');
    const descEl = document.getElementById('syllabusOffcanvasDesc');
    const facEl = document.getElementById('syllabusOffcanvasFaculty');
    const hoursEl = document.getElementById('syllabusOffcanvasHours');
    const topicsEl = document.getElementById('syllabusOffcanvasTopics');
    const enrollBtn = document.getElementById('syllabusEnrollBtn');

    if (titleEl) titleEl.textContent = subject.title;
    if (metaEl) metaEl.textContent = subject.trackLabel;
    if (descEl) descEl.textContent = subject.summary;
    if (facEl) facEl.textContent = subject.faculty;
    if (hoursEl) hoursEl.textContent = subject.weeklyHours;

    if (topicsEl) {
      topicsEl.innerHTML = '';
      subject.topics.forEach((topic, idx) => {
        const li = document.createElement('li');
        li.className = 'list-group-item px-0 py-2 bg-transparent border-bottom small';
        li.textContent = `0${idx + 1}. ${topic}`;
        topicsEl.appendChild(li);
      });
    }

    if (enrollBtn) {
      enrollBtn.onclick = () => {
        syllabusOffcanvas?.hide();
        const inquiryProgram = document.getElementById('inquiryProgram') as HTMLSelectElement | null;
        if (inquiryProgram) {
          if (subject.tracks.includes('ca')) {
            inquiryProgram.value = 'CA Intermediate';
          } else if (subject.tracks.includes('cma')) {
            inquiryProgram.value = 'CMA Intermediate';
          } else if (subject.tracks.includes('bcom')) {
            inquiryProgram.value = 'B.Com (Hons/Prog)';
          } else if (subject.tracks.includes('boards')) {
            inquiryProgram.value = 'Class XII Commerce';
          }
          updateInquiryFeeAndMarks();
        }
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
        showToast(`Loaded ${subject.title} track into the admission form.`);
      };
    }

    syllabusOffcanvas?.show();
  };

  const renderSubjects = () => {
    if (!subjectsGrid) return;

    const filtered = SUBJECTS.filter((subj) => {
      const matchesTrack = activeTrack === 'all' || subj.tracks.includes(activeTrack);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        subj.title.toLowerCase().includes(q) ||
        subj.summary.toLowerCase().includes(q) ||
        subj.trackLabel.toLowerCase().includes(q) ||
        subj.topics.some((t) => t.toLowerCase().includes(q));
      return matchesTrack && matchesSearch;
    });

    if (subjectCountReadout) {
      subjectCountReadout.textContent = `Showing ${filtered.length} of ${SUBJECTS.length} subjects`;
    }

    subjectsGrid.innerHTML = '';

    if (filtered.length === 0) {
      subjectsEmptyState?.classList.remove('d-none');
      return;
    }

    subjectsEmptyState?.classList.add('d-none');

    filtered.forEach((subj, idx) => {
      const col = document.createElement('div');
      col.className = `col-md-6 col-lg-4 ac-card-animate ac-stagger-${Math.min(idx, 8)}`;

      const card = document.createElement('article');
      card.className = 'ac-subject-card p-4 h-100 d-flex flex-column justify-content-between';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `View syllabus for ${subj.title}`);

      const indexNum = String(idx + 1).padStart(2, '0');

      card.innerHTML = `
        <div>
          <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
            <span class="ac-meta-line">${subj.trackLabel}</span>
            <span class="ac-subject-index">${indexNum}</span>
          </div>
          <h3 class="ac-card-title mb-2">${subj.title}</h3>
          <p class="ac-muted-copy small mb-3">${subj.summary}</p>
        </div>
        <div class="d-flex align-items-center justify-content-between pt-3 border-top small">
          <span class="text-secondary fw-medium">${subj.faculty} <span aria-hidden="true">·</span> <span class="ac-tabular">${subj.weeklyHours}</span></span>
          <span class="ac-explore-link text-nowrap">Syllabus <i class="bi bi-arrow-right ms-1 ac-explore-arrow"></i></span>
        </div>
      `;

      card.addEventListener('click', () => openSyllabusDrawer(subj));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSyllabusDrawer(subj);
        }
      });

      col.appendChild(card);
      subjectsGrid.appendChild(col);
    });
  };

  document.querySelectorAll<HTMLButtonElement>('[data-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-track]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeTrack = (btn.dataset.track as typeof activeTrack) || 'all';
      renderSubjects();
    });
  });

  subjectSearchInput?.addEventListener('input', (e) => {
    searchQuery = (e.target as HTMLInputElement).value;
    renderSubjects();
  });

  resetSubjectFiltersBtn?.addEventListener('click', () => {
    activeTrack = 'all';
    searchQuery = '';
    if (subjectSearchInput) subjectSearchInput.value = '';
    document.querySelectorAll('[data-track]').forEach((b) => b.classList.remove('active'));
    document.querySelector('[data-track="all"]')?.classList.add('active');
    renderSubjects();
  });

  // 2. CA & CMA Pathway Switcher
  const pathwayContent = document.getElementById('pathwayContent');
  const renderPathway = (track: 'ca' | 'cma') => {
    if (!pathwayContent) return;
    pathwayContent.innerHTML = '';

    PATHWAYS[track].forEach((stage, idx) => {
      const col = document.createElement('div');
      col.className = `col-12 ac-card-animate ac-stagger-${Math.min(idx * 2, 8)}`;

      const card = document.createElement('div');
      card.className = 'ac-surface-card p-4';

      const papersHtml = stage.papers
        .map(
          (p) =>
            `<div class="col-md-6"><div class="py-1 small text-dark"><i class="bi bi-check2 ac-check-gold me-2"></i>${p}</div></div>`
        )
        .join('');

      card.innerHTML = `
        <div class="d-flex flex-wrap align-items-baseline justify-content-between gap-2 mb-3 pb-2 border-bottom">
          <div>
            <span class="ac-meta-line">Stage 0${idx + 1} · ${stage.eligibility}</span>
            <h3 class="h5 fw-bold mt-1 mb-0">${stage.level}</h3>
          </div>
          <span class="ac-tabular small fw-semibold text-secondary">${stage.duration}</span>
        </div>
        <div class="row g-2">${papersHtml}</div>
      `;
      col.appendChild(card);
      pathwayContent.appendChild(col);
    });
  };

  document.querySelectorAll<HTMLButtonElement>('[data-pathway]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-pathway]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const pathway = (btn.dataset.pathway as 'ca' | 'cma') || 'ca';
      renderPathway(pathway);
    });
  });

  // 3. Batch Schedule Table & Filter (hydrated from backend catalog when available)
  let activeBatchMode: 'all' | 'Classroom' | 'Live Online' = 'all';
  let liveBatches: BatchSchedule[] = [...BATCHES];
  const batchesTableBody = document.getElementById('batchesTableBody');

  const renderBatches = () => {
    if (!batchesTableBody) return;
    batchesTableBody.innerHTML = '';

    const filtered = liveBatches.filter(
      (b) => activeBatchMode === 'all' || b.mode === activeBatchMode
    );

    filtered.forEach((batch, idx) => {
      const tr = document.createElement('tr');
      tr.className = `ac-card-animate ac-stagger-${Math.min(idx, 8)}`;

      const tdCourse = document.createElement('td');
      const divCourse = document.createElement('div');
      divCourse.className = 'fw-semibold';
      divCourse.textContent = batch.course;
      const divMeta = document.createElement('div');
      divMeta.className = 'ac-meta-line';
      divMeta.textContent = `${batch.level} · `;
      const spanSeats = document.createElement('span');
      spanSeats.className = 'ac-tabular';
      spanSeats.textContent = `${batch.seatsLeft} seats left`;
      divMeta.appendChild(spanSeats);
      tdCourse.append(divCourse, divMeta);

      const tdDate = document.createElement('td');
      tdDate.className = 'ac-tabular text-nowrap';
      tdDate.textContent = batch.startDate;

      const tdTiming = document.createElement('td');
      tdTiming.className = 'ac-tabular text-nowrap';
      tdTiming.textContent = batch.timing;

      const tdMode = document.createElement('td');
      tdMode.className = 'text-nowrap';
      tdMode.textContent = batch.mode;

      const tdAction = document.createElement('td');
      tdAction.className = 'text-end';
      const reserveBtn = document.createElement('button');
      reserveBtn.type = 'button';
      reserveBtn.className = 'btn btn-sm ac-btn-outline text-nowrap ac-reserve-btn';
      reserveBtn.textContent = 'Apply';
      reserveBtn.addEventListener('click', () => {
        const inquiryProgram = document.getElementById('inquiryProgram') as HTMLSelectElement | null;
        const inquiryMode = document.getElementById('inquiryMode') as HTMLSelectElement | null;
        if (inquiryProgram) {
          const courseLower = batch.course.toLowerCase();
          const match = Array.from(inquiryProgram.options).find(
            (opt) => opt.value && courseLower.includes(opt.value.toLowerCase())
          );
          if (match) {
            inquiryProgram.value = match.value;
          } else if (courseLower.includes('+3') || courseLower.includes('b.com')) {
            inquiryProgram.value = 'B.Com (Hons/Prog)';
          }
        }
        if (inquiryMode) {
          inquiryMode.value = batch.mode === 'Live Online' ? 'online' : 'classroom';
        }
        updateInquiryFeeAndMarks();
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
        showToast(`Loaded ${batch.course} into the admission form.`);
      });
      tdAction.appendChild(reserveBtn);

      tr.append(tdCourse, tdDate, tdTiming, tdMode, tdAction);
      batchesTableBody.appendChild(tr);
    });
  };

  const syncCatalogFromServer = async () => {
    try {
      const res = await fetch('api/catalog');
      if (!res.ok) return;
      const data = (await res.json()) as { batches?: BatchSchedule[] };
      if (Array.isArray(data.batches) && data.batches.length > 0) {
        liveBatches = data.batches;
        renderBatches();
      }
    } catch {
      // Static-only fallback already rendered
    }
  };

  document.querySelectorAll<HTMLButtonElement>('[data-batch-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-batch-mode]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeBatchMode = (btn.dataset.batchMode as typeof activeBatchMode) || 'all';
      renderBatches();
    });
  });

  // 4. Course Fee Estimator + Subjects Sync
  const CLASS_12_CRASH_COURSE_FEE = 2000;
  const calcCourseSelect = document.getElementById('calcCourseSelect') as HTMLSelectElement | null;
  const calcModeSelect = document.getElementById('calcModeSelect') as HTMLSelectElement | null;
  const calcCrashCourseGroup = document.getElementById('calcCrashCourseGroup');
  const calcCrashCourseCheck = document.getElementById('calcCrashCourseCheck') as HTMLInputElement | null;
  const calcCrashCourseRow = document.getElementById('calcCrashCourseRow');
  const calcSubjectsPreview = document.getElementById('calcSubjectsPreview');
  const calcBaseFee = document.getElementById('calcBaseFee');
  const calcFinalFee = document.getElementById('calcFinalFee');
  const calcInstallmentNote = document.getElementById('calcInstallmentNote');
  const applyCalculatedFeeBtn = document.getElementById('applyCalculatedFeeBtn');

  const updateFeeCalculator = () => {
    if (!calcCourseSelect || !calcModeSelect) return;
    const isClass12 = calcCourseSelect.value === 'class-12';
    const entry = FEE_TABLE[calcCourseSelect.value] ?? FEE_TABLE['ca-foundation'];
    const isOnline = calcModeSelect.value === 'online';
    const baseTuition = isOnline ? entry.online : entry.classroom;
    const includeCrashCourse = isClass12 && Boolean(calcCrashCourseCheck?.checked);
    const totalTuition = baseTuition + (includeCrashCourse ? CLASS_12_CRASH_COURSE_FEE : 0);

    calcCrashCourseGroup?.classList.toggle('d-none', !isClass12);
    calcCrashCourseRow?.classList.toggle('d-none', !includeCrashCourse);
    renderCourseSubjectsBox(calcSubjectsPreview, entry.label, true);

    if (calcBaseFee) calcBaseFee.textContent = formatINR(baseTuition);
    if (calcFinalFee) {
      calcFinalFee.textContent = formatINR(totalTuition);
      calcFinalFee.classList.remove('ac-fee-updated');
      void calcFinalFee.offsetWidth;
      calcFinalFee.classList.add('ac-fee-updated');
    }
    if (calcInstallmentNote) {
      calcInstallmentNote.textContent = includeCrashCourse
        ? 'Includes Class XII Crash Course (all revision & PYQs) · Board test series included'
        : entry.installments;
    }
  };

  calcCourseSelect?.addEventListener('change', updateFeeCalculator);
  calcModeSelect?.addEventListener('change', updateFeeCalculator);
  calcCrashCourseCheck?.addEventListener('change', updateFeeCalculator);

  applyCalculatedFeeBtn?.addEventListener('click', () => {
    if (!calcCourseSelect || !calcModeSelect) return;
    const entry = FEE_TABLE[calcCourseSelect.value];
    const isClass12 = calcCourseSelect.value === 'class-12';
    const includeCrash = isClass12 && Boolean(calcCrashCourseCheck?.checked);
    const inquiryProgram = document.getElementById('inquiryProgram') as HTMLSelectElement | null;
    const inquiryMode = document.getElementById('inquiryMode') as HTMLSelectElement | null;
    const inquiryCrashCheck = document.getElementById('inquiryCrashCourseCheck') as HTMLInputElement | null;
    const inquiryNotes = document.getElementById('inquiryNotes') as HTMLTextAreaElement | null;

    if (inquiryProgram && entry) {
      const exactMatch = Array.from(inquiryProgram.options).find((o) => o.value === entry.label);
      if (exactMatch) inquiryProgram.value = exactMatch.value;
    }

    if (inquiryMode) {
      inquiryMode.value = calcModeSelect.value;
    }

    if (inquiryCrashCheck && isClass12) {
      inquiryCrashCheck.checked = includeCrash;
    }

    if (inquiryNotes && calcFinalFee) {
      const modeText = calcModeSelect.value === 'online' ? 'Live Online' : 'Offline Classroom';
      const crashNote = includeCrash ? ' (including +₹2,000 Crash Course: all revision & PYQs)' : '';
      inquiryNotes.value = `Applying for ${entry.label} via ${modeText}. Course fee: ${calcFinalFee.textContent}${crashNote}.`;
    }

    updateInquiryFeeAndMarks();
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    showToast(`Loaded ${entry.label} subjects and fee estimate into the application form.`);
  });

  // 5. Student Admission Application Form: Dynamic Subjects, Live Fee Structure & Submission
  const contactInquiryForm = document.getElementById('contactInquiryForm') as HTMLFormElement | null;
  const inquiryAlert = document.getElementById('inquiryConfirmationAlert');
  const inquiryAlertText = document.getElementById('inquiryConfirmationText');
  const inquiryProgramEl = document.getElementById('inquiryProgram') as HTMLSelectElement | null;
  const inquiryModeEl = document.getElementById('inquiryMode') as HTMLSelectElement | null;
  const inquiryMarks12El = document.getElementById('inquiryMarks12') as HTMLInputElement | null;
  const inquiryMarks12Group = document.getElementById('inquiryMarks12Group');
  const inquiryCrashCourseGroup = document.getElementById('inquiryCrashCourseGroup');
  const inquiryCrashCourseCheck = document.getElementById('inquiryCrashCourseCheck') as HTMLInputElement | null;
  const inquirySubjectsPreview = document.getElementById('inquirySubjectsPreview');
  const inquiryFeePreview = document.getElementById('inquiryFeePreview');
  const feeDirectoryRows = document.querySelectorAll<HTMLTableRowElement>('[data-pick-program]');

  const updateInquiryFeeAndMarks = () => {
    const program = inquiryProgramEl?.value || '';
    const isSchoolLevel = program === 'Class XI Commerce' || program === 'Class XII Commerce';
    const isClass12 = program === 'Class XII Commerce';
    const isCaOrCma = program.startsWith('CA ') || program.startsWith('CMA ');
    const isPlus3Upper = program === '+3 2nd Year (B.Com Hons)' || program === '+3 3rd Year (B.Com Hons)';

    feeDirectoryRows.forEach((row) => {
      row.classList.toggle('is-selected', Boolean(program) && row.dataset.pickProgram === program);
    });

    if (inquiryMarks12Group && inquiryMarks12El) {
      if (isSchoolLevel) {
        inquiryMarks12Group.classList.add('d-none');
        inquiryMarks12El.required = false;
        inquiryMarks12El.value = '';
      } else {
        inquiryMarks12Group.classList.remove('d-none');
        inquiryMarks12El.required = isCaOrCma || isPlus3Upper;
      }
    }

    inquiryCrashCourseGroup?.classList.toggle('d-none', !isClass12);
    renderCourseSubjectsBox(inquirySubjectsPreview, program, false);

    if (!inquiryFeePreview) return;

    const feeEntry = program ? findFeeEntryByProgramName(program) : undefined;
    if (!feeEntry) {
      inquiryFeePreview.innerHTML = `
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <span class="fw-bold small">Course Fees Structure Summary</span>
          <span class="ac-meta-line">Select a course above for exact tuition fees</span>
        </div>
        <div class="row g-2 small">
          <div class="col-sm-6 d-flex justify-content-between border-bottom py-1">
            <span class="text-secondary">Class XI / XII Commerce</span>
            <span class="ac-tabular fw-semibold">₹9,600 (+₹2k Crash)</span>
          </div>
          <div class="col-sm-6 d-flex justify-content-between border-bottom py-1">
            <span class="text-secondary">+3 (1st / 2nd / 3rd Yr) &amp; B.Com</span>
            <span class="ac-tabular fw-semibold">₹12,000</span>
          </div>
          <div class="col-sm-6 d-flex justify-content-between py-1">
            <span class="text-secondary">CA (Found. / Inter / Final)</span>
            <span class="ac-tabular fw-semibold">₹6,650 / ₹12,250 / ₹20,000</span>
          </div>
          <div class="col-sm-6 d-flex justify-content-between py-1">
            <span class="text-secondary">CMA (Found. / Inter / Final)</span>
            <span class="ac-tabular fw-semibold">₹6,650 / ₹12,250 / ₹20,000</span>
          </div>
        </div>
      `;
      return;
    }

    const mode = inquiryModeEl?.value === 'online' ? 'online' : 'classroom';
    const baseFee = mode === 'online' ? feeEntry.online : feeEntry.classroom;
    const includeCrashCourse = isClass12 && Boolean(inquiryCrashCourseCheck?.checked);
    const totalFee = baseFee + (includeCrashCourse ? CLASS_12_CRASH_COURSE_FEE : 0);

    const crashRowHtml = isClass12
      ? `
      <div class="d-flex justify-content-between py-1 small">
        <span class="text-secondary">${includeCrashCourse ? 'Crash Course (Includes all revision & PYQs)' : 'Optional Crash Course (All revision & PYQs)'}</span>
        <span class="ac-tabular fw-medium">${includeCrashCourse ? '+ ₹2,000' : 'Not added'}</span>
      </div>`
      : '';

    inquiryFeePreview.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 pb-2 border-bottom">
        <span class="fw-bold small">${feeEntry.label} — Fees Structure</span>
        <span class="ac-meta-line">Regular Tuition: <strong class="ac-tabular">${formatINR(baseFee)}</strong></span>
      </div>
      ${crashRowHtml}
      <div class="d-flex justify-content-between pt-1">
        <span class="fw-bold small">Selected Mode Total (${mode === 'online' ? 'Live Online' : 'Offline Classroom'})</span>
        <span class="ac-tabular fw-bold ac-net-fee">${formatINR(totalFee)}</span>
      </div>
      <div class="ac-meta-line mt-1">${includeCrashCourse ? 'Includes all syllabus revision & PYQs · Board test series included' : feeEntry.installments}</div>
    `;
  };

  feeDirectoryRows.forEach((row) => {
    const pickCourse = () => {
      const target = row.dataset.pickProgram;
      if (!target || !inquiryProgramEl) return;
      inquiryProgramEl.value = target;
      updateInquiryFeeAndMarks();
      showToast(`Selected ${target} — subjects and fees updated.`);
    };
    row.addEventListener('click', pickCourse);
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickCourse();
      }
    });
  });

  inquiryProgramEl?.addEventListener('change', updateInquiryFeeAndMarks);
  inquiryModeEl?.addEventListener('change', updateInquiryFeeAndMarks);
  inquiryCrashCourseCheck?.addEventListener('change', updateInquiryFeeAndMarks);

  contactInquiryForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    updateInquiryFeeAndMarks();
    if (!contactInquiryForm.checkValidity()) {
      contactInquiryForm.classList.add('was-validated');
      return;
    }

    const name = (document.getElementById('inquiryName') as HTMLInputElement).value.trim();
    const guardianName = (document.getElementById('inquiryGuardianName') as HTMLInputElement).value.trim();
    const dob = (document.getElementById('inquiryDob') as HTMLInputElement).value.trim();
    const phone = (document.getElementById('inquiryPhone') as HTMLInputElement).value.trim();
    const parentPhone = (document.getElementById('inquiryParentPhone') as HTMLInputElement).value.trim();
    const email = (document.getElementById('inquiryEmail') as HTMLInputElement).value.trim();
    const address = (document.getElementById('inquiryAddress') as HTMLInputElement).value.trim();
    const school = (document.getElementById('inquirySchool') as HTMLInputElement).value.trim();
    const marks10 = (document.getElementById('inquiryMarks10') as HTMLInputElement).value.trim();
    const marks12 = (document.getElementById('inquiryMarks12') as HTMLInputElement).value.trim();
    const program = inquiryProgramEl?.value || '';
    const mode = inquiryModeEl?.value === 'online' ? 'online' : 'classroom';
    const preferredTiming = (document.getElementById('inquiryBatchTiming') as HTMLSelectElement | null)?.value || '';
    const includeCrashCourse = program === 'Class XII Commerce' && Boolean(inquiryCrashCourseCheck?.checked);
    const notes = (document.getElementById('inquiryNotes') as HTMLTextAreaElement | null)?.value.trim() || '';
    const submitBtn = contactInquiryForm.querySelector('button[type="submit"]') as HTMLButtonElement | null;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting Application...';
    }

    const marksSummary = marks12 ? `10th: ${marks10}%, 12th: ${marks12}` : `10th: ${marks10}%`;

    const inquiryAlertTitle = document.getElementById('inquiryConfirmationTitle');
    const inquiryAlertIcon = document.getElementById('inquiryConfirmationIcon');
    const inquiryWhatsappLink = document.getElementById('inquiryWhatsappFallbackLink') as HTMLAnchorElement | null;

    const feeEntry = Object.values(FEE_TABLE).find((f) => f.label === program);
    const computedQuotedFee = (feeEntry?.classroom ?? 0) + (includeCrashCourse ? CLASS_12_CRASH_COURSE_FEE : 0);
    const subjectsIncluded = (COURSE_SUBJECTS_MAP[program] ?? []).map((s) => s.name);

    const showSuccessConfirmation = (refId: string, quotedFee: number) => {
      const quotedFeeText = quotedFee ? ` Course Fee: ${formatINR(quotedFee)}.` : '';
      if (inquiryAlert && inquiryAlertText) {
        inquiryAlert.classList.remove('alert-warning', 'd-none');
        inquiryAlert.classList.add('alert-success');
        if (inquiryAlertIcon) inquiryAlertIcon.className = 'bi bi-check-circle-fill mt-1';
        if (inquiryAlertTitle) inquiryAlertTitle.textContent = 'Admission Application Submitted';
        inquiryAlertText.textContent = `Thank you, ${name} (C/o ${guardianName}, ${school} · ${marksSummary}). Your admission application for ${program} (${preferredTiming}) is saved under reference ${refId}.${quotedFeeText} Our senior faculty will contact you and your parent (${parentPhone}) during counseling hours.`;
        inquiryWhatsappLink?.classList.add('d-none');
      }
      contactInquiryForm.reset();
      contactInquiryForm.classList.remove('was-validated');
      updateInquiryFeeAndMarks();
      showToast(`Admission application ${refId} saved.`);
    };

    const showWhatsappFallback = (refId: string, reason: string) => {
      const waMessage = [
        `Anils Commerce Admission Application (${refId})`,
        `Student: ${name}`,
        `Guardian: ${guardianName}`,
        `Student Mobile: ${phone}`,
        `Parent Mobile: ${parentPhone}`,
        `Email: ${email}`,
        `School/College: ${school}`,
        `Marks: ${marksSummary}`,
        `Program: ${program}`,
        `Batch: ${preferredTiming}`,
        notes ? `Notes: ${notes}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      if (inquiryAlert && inquiryAlertText) {
        inquiryAlert.classList.remove('alert-success', 'd-none');
        inquiryAlert.classList.add('alert-warning');
        if (inquiryAlertIcon) inquiryAlertIcon.className = 'bi bi-exclamation-triangle-fill mt-1';
        if (inquiryAlertTitle) inquiryAlertTitle.textContent = 'Could Not Reach Cloud Database';
        inquiryAlertText.textContent = `${reason} Please send this application directly via WhatsApp below so our admissions desk receives it immediately.`;
        if (inquiryWhatsappLink) {
          inquiryWhatsappLink.href = `https://wa.me/917894397412?text=${encodeURIComponent(waMessage)}`;
          inquiryWhatsappLink.classList.remove('d-none');
        }
      }
    };

    const cloudPayload = {
      name,
      guardianName,
      dob,
      phone,
      parentPhone,
      email,
      address,
      school,
      program,
      marks10: Number(marks10),
      marks12,
      mode: 'classroom' as const,
      preferredTiming,
      includeCrashCourse,
      quotedFee: computedQuotedFee,
      subjectsIncluded,
      notes,
    };

    try {
      let serverRes: Response | null = null;
      try {
        serverRes = await fetch('/api/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cloudPayload),
        });
      } catch {
        serverRes = null;
      }

      if (serverRes && serverRes.ok) {
        const data = (await serverRes.json()) as {
          inquiry?: { refId: string; quotedFee: number };
        };
        const refId = data.inquiry?.refId || generateInquiryRefId();
        const quotedFee = data.inquiry?.quotedFee ?? computedQuotedFee;
        void saveAdmissionInquiryToFirestore({ ...cloudPayload, refId, quotedFee }).catch(() => undefined);
        showSuccessConfirmation(refId, quotedFee);
      } else if (!serverRes || serverRes.status === 404 || serverRes.status === 405) {
        try {
          const saved = await saveAdmissionInquiryToFirestore({
            ...cloudPayload,
            refId: generateInquiryRefId(),
          });
          showSuccessConfirmation(saved.refId, computedQuotedFee);
        } catch {
          showWhatsappFallback(
            generateInquiryRefId(),
            'Unable to save to the cloud database right now (you may be offline).'
          );
          showToast('Unable to save online—please send via WhatsApp.');
        }
      } else {
        const errData = (await serverRes.json().catch(() => ({}))) as { error?: string };
        showToast(errData.error || 'Could not submit application. Please verify all fields.');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Admission Application';
      }
    }
  });

  // 8. Counselor & Admissions Portal (Express Passcode + Firebase Cloud Google Auth)
  let staffToken: string | null = null;
  let cloudUser: User | null = auth.currentUser;
  let isExpressBackendOnline = true;
  let activeStaffTab:
    | 'inquiries'
    | 'access'
    | 'answer-sheets'
    | 'toppers'
    | 'batches'
    | 'finance'
    | 'feedback'
    | 'notices'
    | 'maintenance' = 'inquiries';

  const staffModalEl = document.getElementById('staffPortalModal');
  const staffStaticNotice = document.getElementById('staffPortalStaticNotice');
  const staffSetupSection = document.getElementById('staffSetupSection');
  const staffLoginSection = document.getElementById('staffLoginSection');
  const staffDashboardSection = document.getElementById('staffDashboardSection');
  const staffRefreshBtn = document.getElementById('staffRefreshBtn');
  const staffSignOutBtn = document.getElementById('staffSignOutBtn');
  const staffSetupForm = document.getElementById('staffSetupForm') as HTMLFormElement | null;
  const staffSetupPasscode = document.getElementById('staffSetupPasscode') as HTMLInputElement | null;
  const staffSetupError = document.getElementById('staffSetupError');
  const staffLoginForm = document.getElementById('staffLoginForm') as HTMLFormElement | null;
  const staffLoginPasscode = document.getElementById('staffLoginPasscode') as HTMLInputElement | null;
  const staffLoginError = document.getElementById('staffLoginError');
  const staffGoogleLoginBtn = document.getElementById('staffGoogleLoginBtn') as HTMLButtonElement | null;
  const staffGoogleLoginError = document.getElementById('staffGoogleLoginError');
  const staffPasscodeLoginWrap = document.getElementById('staffPasscodeLoginWrap');
  const staffInquiriesPane = document.getElementById('staffInquiriesPane');
  const staffAccessPane = document.getElementById('staffAccessPane');
  const staffAnswerSheetsPane = document.getElementById('staffAnswerSheetsPane');
  const staffToppersPane = document.getElementById('staffToppersPane');
  const staffBatchesPane = document.getElementById('staffBatchesPane');
  const staffFeedbackPane = document.getElementById('staffFeedbackPane');
  const staffNoticesPane = document.getElementById('staffNoticesPane');
  const staffMaintenancePane = document.getElementById('staffMaintenancePane');
  const staffFinancePane = document.getElementById('staffFinancePane');

  subscribeCounselorAuth((user) => {
    cloudUser = user;
  });

  const showStaffView = (view: 'static' | 'setup' | 'login' | 'dashboard') => {
    const isStaticMode = view === 'static';
    staffStaticNotice?.classList.toggle('d-none', !isStaticMode);
    staffSetupSection?.classList.toggle('d-none', view !== 'setup');
    staffLoginSection?.classList.toggle('d-none', view !== 'login' && !isStaticMode);
    staffPasscodeLoginWrap?.classList.toggle('d-none', isStaticMode || !isExpressBackendOnline);
    staffDashboardSection?.classList.toggle('d-none', view !== 'dashboard');
    staffRefreshBtn?.classList.toggle('d-none', view !== 'dashboard');
    staffSignOutBtn?.classList.toggle('d-none', view !== 'dashboard');

    const hasExpressSession = Boolean(staffToken);
    document.querySelectorAll<HTMLButtonElement>('[data-staff-tab]').forEach((btn) => {
      const t = btn.dataset.staffTab || '';
      const serverOnly = t !== 'inquiries' && t !== 'access';
      btn.classList.toggle('d-none', serverOnly && !hasExpressSession);
    });
  };

  const setActiveStaffTab = (
    tab:
      | 'inquiries'
      | 'access'
      | 'answer-sheets'
      | 'toppers'
      | 'batches'
      | 'finance'
      | 'feedback'
      | 'notices'
      | 'maintenance'
  ) => {
    activeStaffTab = tab;
    document.querySelectorAll<HTMLButtonElement>('[data-staff-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.staffTab === tab);
    });
    staffInquiriesPane?.classList.toggle('d-none', tab !== 'inquiries');
    staffAccessPane?.classList.toggle('d-none', tab !== 'access');
    staffAnswerSheetsPane?.classList.toggle('d-none', tab !== 'answer-sheets');
    staffToppersPane?.classList.toggle('d-none', tab !== 'toppers');
    staffBatchesPane?.classList.toggle('d-none', tab !== 'batches');
    staffFeedbackPane?.classList.toggle('d-none', tab !== 'feedback');
    staffNoticesPane?.classList.toggle('d-none', tab !== 'notices');
    staffMaintenancePane?.classList.toggle('d-none', tab !== 'maintenance');
    staffFinancePane?.classList.toggle('d-none', tab !== 'finance');
  };

  document.querySelectorAll<HTMLButtonElement>('[data-staff-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = (btn.dataset.staffTab as typeof activeStaffTab) || 'inquiries';
      setActiveStaffTab(tab);
      if (tab === 'access') {
        renderStaffAccessPane();
      }
    });
  });

  // 8b. Evaluated Answer Sheets Scoreboard (Highest to Lowest) & Preview Modal
  let allAnswerSheets: AnswerSheetItem[] = [];
  let activeSheetTrack: 'all' | 'ca' | 'cma' | 'boards' | 'bcom' = 'all';
  let sheetSearchQuery = '';

  const evaluatedSheetsList = document.getElementById('evaluatedSheetsList');
  const evaluatedSheetsEmpty = document.getElementById('evaluatedSheetsEmpty');
  const answerSheetSearchInput = document.getElementById('answerSheetSearchInput') as HTMLInputElement | null;
  const openAnswerSheetUploadBtn = document.getElementById('openAnswerSheetUploadBtn');
  const emptyUploadSheetBtn = document.getElementById('emptyUploadSheetBtn');

  const isSafeSheetFileUrl = (url: string): boolean =>
    /^api\/answer-sheets\/[a-zA-Z0-9_-]+\/file$/.test(url);

  let reopenStaffModalAfterPreview = false;

  sheetPreviewModalEl?.addEventListener('hidden.bs.modal', () => {
    const viewportEl = document.getElementById('previewSheetViewport');
    if (viewportEl) viewportEl.textContent = '';
    if (reopenStaffModalAfterPreview) {
      reopenStaffModalAfterPreview = false;
      staffPortalModal?.show();
    }
  });

  const openAnswerSheetPreview = (sheet: AnswerSheetItem) => {
    if (!isSafeSheetFileUrl(sheet.fileUrl)) return;
    const titleEl = document.getElementById('previewSheetLabel');
    const metaEl = document.getElementById('previewSheetMeta');
    const badgeEl = document.getElementById('previewSheetScoreBadge');
    const remarksEl = document.getElementById('previewSheetRemarks');
    const downloadEl = document.getElementById('previewSheetDownloadLink') as HTMLAnchorElement | null;
    const viewportEl = document.getElementById('previewSheetViewport');

    if (titleEl) titleEl.textContent = `${sheet.studentName} — ${sheet.testTitle}`;
    if (metaEl) {
      metaEl.textContent = `${sheet.refId} · ${sheet.course} · Checked by ${sheet.checkedBy}`;
    }
    if (badgeEl) {
      badgeEl.textContent = `Score: ${sheet.score} / ${sheet.maxScore} (${sheet.percentage.toFixed(1)}%)`;
    }
    if (remarksEl) {
      remarksEl.textContent = sheet.remarks ? `Faculty Remarks: ${sheet.remarks}` : 'Evaluated script attached below.';
    }
    if (downloadEl) {
      downloadEl.href = sheet.fileUrl;
      downloadEl.download = sheet.originalFileName || 'checked-answer-sheet';
    }
    if (viewportEl) {
      viewportEl.textContent = '';
      if (sheet.mimeType === 'application/pdf') {
        const frame = document.createElement('iframe');
        frame.className = 'ac-sheet-preview-frame';
        frame.src = sheet.fileUrl;
        frame.title = `Checked answer sheet PDF for ${sheet.studentName}`;
        viewportEl.appendChild(frame);
      } else {
        const img = document.createElement('img');
        img.className = 'ac-sheet-preview-img';
        img.src = sheet.fileUrl;
        img.alt = `Checked answer sheet for ${sheet.studentName}`;
        viewportEl.appendChild(img);
      }
    }

    if (staffModalDomEl?.classList.contains('show')) {
      reopenStaffModalAfterPreview = true;
      staffModalDomEl.addEventListener(
        'hidden.bs.modal',
        () => {
          sheetPreviewModal?.show();
        },
        { once: true }
      );
      staffPortalModal?.hide();
    } else {
      sheetPreviewModal?.show();
    }
  };

  const matchesSheetTrack = (course: string, track: typeof activeSheetTrack): boolean => {
    if (track === 'all') return true;
    if (track === 'ca') return course.startsWith('CA ');
    if (track === 'cma') return course.startsWith('CMA ');
    if (track === 'boards') return course.startsWith('Class XI') || course.startsWith('Class XII');
    return course.startsWith('B.Com') || course.startsWith('+3 ');
  };

  const renderEvaluatedAnswerSheets = () => {
    if (!evaluatedSheetsList || !evaluatedSheetsEmpty) return;

    const q = sheetSearchQuery.trim().toLowerCase();
    const sortedFiltered = [...allAnswerSheets]
      .sort((a, b) => {
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        if (b.score !== a.score) return b.score - a.score;
        return new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime();
      })
      .filter((sheet) => {
        if (!matchesSheetTrack(sheet.course, activeSheetTrack)) return false;
        if (!q) return true;
        return (
          sheet.studentName.toLowerCase().includes(q) ||
          sheet.testTitle.toLowerCase().includes(q) ||
          sheet.course.toLowerCase().includes(q) ||
          sheet.checkedBy.toLowerCase().includes(q)
        );
      });

    evaluatedSheetsList.textContent = '';
    if (sortedFiltered.length === 0) {
      evaluatedSheetsEmpty.classList.remove('d-none');
      return;
    }

    evaluatedSheetsEmpty.classList.add('d-none');

    sortedFiltered.forEach((sheet, idx) => {
      const row = document.createElement('article');
      row.className = `ac-score-row p-3 p-md-4 ac-card-animate ac-stagger-${Math.min(idx, 8)}`;

      const topFlex = document.createElement('div');
      topFlex.className = 'row g-3 align-items-center';

      const rankCol = document.createElement('div');
      rankCol.className = 'col-auto d-flex align-items-center';
      const rankBadge = document.createElement('div');
      rankBadge.className = 'ac-score-rank';
      rankBadge.textContent = `#${String(idx + 1).padStart(2, '0')}`;
      rankCol.appendChild(rankBadge);

      const infoCol = document.createElement('div');
      infoCol.className = 'col-md';
      const nameDiv = document.createElement('div');
      nameDiv.className = 'fw-bold text-white';
      nameDiv.textContent = sheet.studentName;
      const metaDiv = document.createElement('div');
      metaDiv.className = 'ac-meta-light';
      metaDiv.textContent = `${sheet.course} · ${sheet.testTitle} · Checked by ${sheet.checkedBy}`;
      infoCol.append(nameDiv, metaDiv);
      if (sheet.remarks) {
        const remarksDiv = document.createElement('div');
        remarksDiv.className = 'small ac-light-muted mt-1';
        remarksDiv.textContent = sheet.remarks;
        infoCol.appendChild(remarksDiv);
      }

      const scoreCol = document.createElement('div');
      scoreCol.className = 'col-md-4';
      const scoreHeader = document.createElement('div');
      scoreHeader.className = 'd-flex justify-content-between align-items-baseline mb-1';
      const scoreVal = document.createElement('span');
      scoreVal.className = 'fw-bold text-white ac-tabular';
      scoreVal.textContent = `${sheet.score} / ${sheet.maxScore}`;
      const pctVal = document.createElement('span');
      pctVal.className = 'ac-kicker ac-kicker-light ac-tabular';
      pctVal.textContent = `${sheet.percentage.toFixed(1)}%`;
      scoreHeader.append(scoreVal, pctVal);

      const meter = document.createElement('progress');
      meter.className = 'ac-score-meter';
      meter.max = 100;
      meter.value = Math.min(100, Math.max(0, sheet.percentage));
      meter.setAttribute('aria-label', `${sheet.studentName} score ${sheet.percentage}%`);
      scoreCol.append(scoreHeader, meter);

      const actionCol = document.createElement('div');
      actionCol.className = 'col-md-auto d-flex justify-content-md-end';
      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn btn-sm ac-btn-gold text-nowrap';
      viewBtn.textContent = sheet.mimeType === 'application/pdf' ? 'View Checked PDF' : 'View Checked Sheet';
      viewBtn.addEventListener('click', () => openAnswerSheetPreview(sheet));
      actionCol.appendChild(viewBtn);

      topFlex.append(rankCol, infoCol, scoreCol, actionCol);
      row.appendChild(topFlex);
      evaluatedSheetsList.appendChild(row);
    });
  };

  const syncAnswerSheetsFromServer = async () => {
    try {
      const res = await fetch('api/answer-sheets');
      if (!res.ok) return;
      const data = (await res.json()) as { answerSheets?: AnswerSheetItem[] };
      if (Array.isArray(data.answerSheets)) {
        allAnswerSheets = data.answerSheets;
        renderEvaluatedAnswerSheets();
      }
    } catch {
      renderEvaluatedAnswerSheets();
    }
  };

  document.querySelectorAll<HTMLButtonElement>('[data-sheet-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sheet-track]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeSheetTrack = (btn.dataset.sheetTrack as typeof activeSheetTrack) || 'all';
      renderEvaluatedAnswerSheets();
    });
  });

  answerSheetSearchInput?.addEventListener('input', (e) => {
    sheetSearchQuery = (e.target as HTMLInputElement).value;
    renderEvaluatedAnswerSheets();
  });

  const openStaffPortalOnAnswerSheets = () => {
    setActiveStaffTab('answer-sheets');
    staffPortalModal?.show();
  };

  openAnswerSheetUploadBtn?.addEventListener('click', openStaffPortalOnAnswerSheets);
  emptyUploadSheetBtn?.addEventListener('click', openStaffPortalOnAnswerSheets);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const headers = new Headers(options.headers);
    if (staffToken) {
      headers.set('Authorization', `Bearer ${staffToken}`);
    }
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401 && staffToken) {
      staffToken = null;
      showStaffView('login');
      showToast('Your staff session expired. Please sign in again.');
    }
    return res;
  };

  const renderEmptyPortalMessage = (container: HTMLElement, text: string) => {
    container.textContent = '';
    const box = document.createElement('div');
    box.className = 'ac-empty-box p-4 text-center text-secondary small';
    box.textContent = text;
    container.appendChild(box);
  };

  const downloadInquiriesCsv = (rows: AdmissionInquiryRecord[]) => {
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replaceAll('"', '""')}"`;
    const headers = [
      'Ref ID',
      'Date',
      'Student Name',
      'Father/Guardian',
      'DOB',
      'Student Mobile',
      'Parent Mobile',
      'Email',
      'Address',
      'School/College',
      'Program',
      '10th %',
      '12th Marks',
      'Batch Slot',
      'Quoted Fee (INR)',
      'Status',
      'Counselor Notes',
      'Student Notes',
      'Source',
    ];
    const lines = [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) =>
        [
          r.refId,
          new Date(r.createdAt).toLocaleString('en-IN'),
          r.name,
          r.guardianName || '',
          r.dob || '',
          r.phone,
          r.parentPhone,
          r.email,
          r.address || '',
          r.school,
          r.program,
          r.marks10,
          r.marks12 || '',
          r.preferredTiming || '',
          r.quotedFee,
          r.status,
          r.counselorNotes || '',
          r.notes || '',
          r.source || (r.storageSource === 'cloud' ? 'cloud' : 'server'),
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anils-commerce-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderStaffAccessPane = () => {
    if (!staffAccessPane) return;
    staffAccessPane.textContent = '';

    const accessCard = document.createElement('div');
    accessCard.className = 'ac-calc-summary p-3 p-md-4';

    const accessTop = document.createElement('div');
    accessTop.className = 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-3';
    const titleWrap = document.createElement('div');
    const kicker = document.createElement('div');
    kicker.className = 'ac-kicker mb-0';
    kicker.textContent = 'Google Cloud Admissions Access';
    const accessTitle = document.createElement('h5');
    accessTitle.className = 'h6 fw-bold mb-0';
    accessTitle.textContent = 'Authorized Counselor Google Emails';
    titleWrap.append(kicker, accessTitle);

    const ownerBadge = document.createElement('span');
    ownerBadge.className = 'ac-meta-line';
    ownerBadge.textContent = 'Primary Owner: samantaray.akhilesh@gmail.com';
    accessTop.append(titleWrap, ownerBadge);
    accessCard.appendChild(accessTop);

    if (!cloudUser) {
      const desc = document.createElement('p');
      desc.className = 'small text-secondary mb-3';
      desc.textContent =
        'You signed in with the local staff passcode. Sign in with your authorized Google account to add or remove counselor Gmail IDs who can view admission applications on GitHub Pages.';

      const errorNote = document.createElement('div');
      errorNote.className = 'alert alert-danger py-2 px-3 small d-none mb-3';

      const googleConnectBtn = document.createElement('button');
      googleConnectBtn.type = 'button';
      googleConnectBtn.className = 'btn btn-sm ac-btn-primary text-nowrap';
      googleConnectBtn.textContent = 'Sign In with Google to Manage Staff Emails';
      googleConnectBtn.addEventListener('click', async () => {
        errorNote.classList.add('d-none');
        googleConnectBtn.disabled = true;
        googleConnectBtn.textContent = 'Connecting Google...';
        try {
          cloudUser = await signInCounselorWithGoogle();
          await loadStaffDashboard();
          setActiveStaffTab('access');
          renderStaffAccessPane();
          showToast('Signed in with Google. You can now add counselor emails.');
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          errorNote.textContent = msg.includes('unauthorized-domain')
            ? `Add ${window.location.hostname} under Firebase Console -> Authentication -> Settings -> Authorized domains to enable Google sign-in on this URL.`
            : 'Google sign-in was cancelled or blocked. Please try again.';
          errorNote.classList.remove('d-none');
          googleConnectBtn.disabled = false;
          googleConnectBtn.textContent = 'Sign In with Google to Manage Staff Emails';
        }
      });

      accessCard.append(desc, errorNote, googleConnectBtn);
      staffAccessPane.appendChild(accessCard);
      return;
    }

    const signedInNote = document.createElement('p');
    signedInNote.className = 'small text-secondary mb-3';
    signedInNote.textContent = `Signed in as ${cloudUser.email || 'Google user'}. Add Gmail / Google Workspace addresses below so those counselors can sign in to the Counselor Portal and manage admission applications.`;
    accessCard.appendChild(signedInNote);

    const addForm = document.createElement('form');
    addForm.className = 'row g-2 align-items-center mb-3';

    const emailCol = document.createElement('div');
    emailCol.className = 'col-sm-5';
    const emailInput = document.createElement('input');
    emailInput.type = 'email';
    emailInput.required = true;
    emailInput.maxLength = 120;
    emailInput.className = 'form-control form-control-sm shadow-none';
    emailInput.placeholder = 'Enter counselor Gmail (e.g. staff@gmail.com)';
    emailCol.appendChild(emailInput);

    const labelCol = document.createElement('div');
    labelCol.className = 'col-sm-4';
    const labelInput = document.createElement('input');
    labelInput.type = 'text';
    labelInput.maxLength = 80;
    labelInput.className = 'form-control form-control-sm shadow-none';
    labelInput.placeholder = 'Staff name / role (optional)';
    labelCol.appendChild(labelInput);

    const btnCol = document.createElement('div');
    btnCol.className = 'col-sm-3';
    const addBtn = document.createElement('button');
    addBtn.type = 'submit';
    addBtn.className = 'btn btn-sm ac-btn-primary w-100 text-nowrap';
    addBtn.textContent = 'Allow Email';
    btnCol.appendChild(addBtn);

    addForm.append(emailCol, labelCol, btnCol);

    const accessListWrap = document.createElement('div');
    accessListWrap.className = 'd-flex flex-wrap gap-2 mt-2';
    const loadingHint = document.createElement('span');
    loadingHint.className = 'ac-meta-line';
    loadingHint.textContent = 'Loading authorized counselor emails...';
    accessListWrap.appendChild(loadingHint);

    const renderAccessChips = (items: AuthorizedCounselorRecord[]) => {
      accessListWrap.textContent = '';
      if (items.length === 0) {
        const hint = document.createElement('span');
        hint.className = 'ac-meta-line';
        hint.textContent = 'No additional counselor emails added yet.';
        accessListWrap.appendChild(hint);
        return;
      }
      items.forEach((item) => {
        const chip = document.createElement('div');
        chip.className = 'ac-surface-card px-2 py-1 d-inline-flex align-items-center gap-2 small';
        const txt = document.createElement('span');
        txt.textContent = item.label ? `${item.email} (${item.label})` : item.email;
        chip.appendChild(txt);
        if (item.email !== 'samantaray.akhilesh@gmail.com') {
          const rmBtn = document.createElement('button');
          rmBtn.type = 'button';
          rmBtn.className = 'btn btn-sm btn-link text-danger p-0 text-decoration-none';
          rmBtn.title = `Remove ${item.email}`;
          rmBtn.textContent = 'Remove';
          rmBtn.addEventListener('click', async () => {
            rmBtn.disabled = true;
            try {
              await removeAuthorizedCounselorInFirestore(item.email);
              const refreshed = await listAuthorizedCounselorsFromFirestore();
              renderAccessChips(refreshed);
              showToast(`Removed ${item.email} from counselor access.`);
            } catch {
              showToast('Could not remove email right now.');
              rmBtn.disabled = false;
            }
          });
          chip.appendChild(rmBtn);
        }
        accessListWrap.appendChild(chip);
      });
    };

    addForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailVal = emailInput.value.trim().toLowerCase();
      if (!emailVal) return;
      addBtn.disabled = true;
      addBtn.textContent = 'Adding...';
      try {
        await addAuthorizedCounselorInFirestore(emailVal, labelInput.value.trim());
        emailInput.value = '';
        labelInput.value = '';
        const refreshed = await listAuthorizedCounselorsFromFirestore();
        renderAccessChips(refreshed);
        showToast(`Allowed ${emailVal} to sign into Counselor Portal.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not add counselor email.';
        showToast(msg);
      } finally {
        addBtn.disabled = false;
        addBtn.textContent = 'Allow Email';
      }
    });

    accessCard.append(addForm, accessListWrap);
    staffAccessPane.appendChild(accessCard);

    void listAuthorizedCounselorsFromFirestore()
      .then(renderAccessChips)
      .catch(() => {
        accessListWrap.textContent = '';
        const errHint = document.createElement('span');
        errHint.className = 'small text-danger';
        errHint.textContent = 'Could not load authorized emails. Ensure your Google account has counselor access.';
        accessListWrap.appendChild(errHint);
      });
  };

  const renderStaffInquiries = (inquiries: AdmissionInquiryRecord[]) => {
    if (!staffInquiriesPane) return;
    staffInquiriesPane.textContent = '';

    const toolbar = document.createElement('div');
    toolbar.className = 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-3';

    const countInfo = document.createElement('div');
    countInfo.className = 'small text-secondary';
    countInfo.textContent = cloudUser
      ? `${inquiries.length} application${inquiries.length === 1 ? '' : 's'} · Cloud sync active (${cloudUser.email || 'Google'})`
      : `${inquiries.length} application${inquiries.length === 1 ? '' : 's'} on local server`;

    const toolbarActions = document.createElement('div');
    toolbarActions.className = 'd-flex flex-wrap align-items-center gap-2';

    if (!cloudUser) {
      const syncGoogleBtn = document.createElement('button');
      syncGoogleBtn.type = 'button';
      syncGoogleBtn.className = 'btn btn-sm ac-btn-outline text-nowrap';
      syncGoogleBtn.textContent = 'Connect Google to Sync GitHub Pages Forms';
      syncGoogleBtn.addEventListener('click', async () => {
        syncGoogleBtn.disabled = true;
        try {
          await signInCounselorWithGoogle();
          await loadStaffDashboard();
          showToast('Connected Google Cloud Admissions.');
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
          showToast(msg);
        } finally {
          syncGoogleBtn.disabled = false;
        }
      });
      toolbarActions.appendChild(syncGoogleBtn);
    }

    if (inquiries.length > 0) {
      const exportCsvBtn = document.createElement('button');
      exportCsvBtn.type = 'button';
      exportCsvBtn.className = 'btn btn-sm ac-btn-outline text-nowrap';
      exportCsvBtn.textContent = 'Download Applications (.csv)';
      exportCsvBtn.addEventListener('click', () => downloadInquiriesCsv(inquiries));
      toolbarActions.appendChild(exportCsvBtn);
    }

    toolbar.append(countInfo, toolbarActions);
    staffInquiriesPane.appendChild(toolbar);

    if (inquiries.length === 0) {
      const box = document.createElement('div');
      box.className = 'ac-empty-box p-4 text-center text-secondary small';
      box.textContent = 'No admission inquiries recorded yet.';
      staffInquiriesPane.appendChild(box);
      return;
    }

    const list = document.createElement('div');
    list.className = 'd-flex flex-column gap-3';

    inquiries.forEach((inq) => {
      const card = document.createElement('div');
      card.className = 'ac-surface-card p-3';

      const topRow = document.createElement('div');
      topRow.className = 'd-flex flex-wrap justify-content-between align-items-start gap-2 pb-2 mb-2 border-bottom';

      const titleBlock = document.createElement('div');
      const refSpan = document.createElement('span');
      refSpan.className = 'ac-subject-index me-2';
      refSpan.textContent = inq.refId;
      const nameStrong = document.createElement('strong');
      nameStrong.textContent = inq.name;
      const progLine = document.createElement('div');
      progLine.className = 'ac-meta-line mt-1';
      const modeLabel = inq.mode === 'online' ? 'Live Online' : 'Offline Classroom';
      const crashLabel = inq.includeCrashCourse ? ' + Crash Course' : '';
      const originLabel = inq.storageSource === 'cloud' ? ` · Cloud (${inq.source || 'web'})` : '';
      progLine.textContent = `${inq.program}${crashLabel} · ${modeLabel} · Fee: ${formatINR(inq.quotedFee)}${originLabel}`;
      titleBlock.append(refSpan, nameStrong, progLine);

      const dateSpan = document.createElement('span');
      dateSpan.className = 'ac-meta-line ac-tabular';
      dateSpan.textContent = new Date(inq.createdAt).toLocaleString('en-IN');

      topRow.append(titleBlock, dateSpan);

      const detailsGrid = document.createElement('div');
      detailsGrid.className = 'row g-2 small text-secondary mb-3';

      const colContact = document.createElement('div');
      colContact.className = 'col-md-6';
      const guardianLine = inq.guardianName ? `C/o ${inq.guardianName} · ` : '';
      colContact.textContent = `${guardianLine}Student: ${inq.phone} · Parent: ${inq.parentPhone} · ${inq.email}`;

      const colAcademic = document.createElement('div');
      colAcademic.className = 'col-md-6';
      const marksText = inq.marks12 ? `10th: ${inq.marks10}%, 12th: ${inq.marks12}` : `10th: ${inq.marks10}%`;
      const dobPart = inq.dob ? ` · DOB: ${inq.dob}` : '';
      colAcademic.textContent = `${inq.school} · ${marksText}${dobPart}`;

      detailsGrid.append(colContact, colAcademic);

      if (inq.address || inq.preferredTiming) {
        const colLogistics = document.createElement('div');
        colLogistics.className = 'col-12';
        const parts = [
          inq.address ? `Address: ${inq.address}` : '',
          inq.preferredTiming ? `Batch: ${inq.preferredTiming}` : '',
        ].filter(Boolean);
        colLogistics.textContent = parts.join(' · ');
        detailsGrid.appendChild(colLogistics);
      }

      if (Array.isArray(inq.subjectsIncluded) && inq.subjectsIncluded.length > 0) {
        const colSubjects = document.createElement('div');
        colSubjects.className = 'col-12 text-dark';
        colSubjects.textContent = `Subjects: ${inq.subjectsIncluded.join(' | ')}`;
        detailsGrid.appendChild(colSubjects);
      }

      if (inq.notes) {
        const colNotes = document.createElement('div');
        colNotes.className = 'col-12 text-dark';
        colNotes.textContent = `Student note: ${inq.notes}`;
        detailsGrid.appendChild(colNotes);
      }

      const controlsRow = document.createElement('div');
      controlsRow.className = 'd-flex flex-wrap align-items-center gap-2';

      const statusSelect = document.createElement('select');
      statusSelect.className = 'form-select form-select-sm shadow-none w-auto';
      (['new', 'contacted', 'enrolled', 'closed'] as const).forEach((st) => {
        const opt = document.createElement('option');
        opt.value = st;
        opt.textContent = st.charAt(0).toUpperCase() + st.slice(1);
        if (inq.status === st) opt.selected = true;
        statusSelect.appendChild(opt);
      });

      const remarksInput = document.createElement('input');
      remarksInput.type = 'text';
      remarksInput.className = 'form-control form-control-sm shadow-none flex-grow-1';
      remarksInput.placeholder = 'Counselor follow-up note...';
      remarksInput.value = inq.counselorNotes || '';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-sm ac-btn-primary text-nowrap';
      saveBtn.textContent = 'Save';
      saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true;
        try {
          if (inq.storageSource === 'cloud') {
            await updateCloudInquiryInFirestore(inq.id, {
              status: statusSelect.value as AdmissionInquiryRecord['status'],
              counselorNotes: remarksInput.value,
            });
            showToast(`Updated ${inq.refId} in Cloud.`);
            await loadStaffDashboard();
          } else {
            const res = await authFetch(`api/admin/inquiries/${encodeURIComponent(inq.id)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: statusSelect.value, counselorNotes: remarksInput.value }),
            });
            if (res.ok) {
              showToast(`Updated ${inq.refId}.`);
              await loadStaffDashboard();
            } else if (res.status === 401) {
              staffToken = null;
              showStaffView('login');
            }
          }
        } catch {
          showToast('Could not update inquiry right now.');
        } finally {
          saveBtn.disabled = false;
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-outline-danger text-nowrap';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        delBtn.disabled = true;
        try {
          if (inq.storageSource === 'cloud') {
            await deleteCloudInquiryInFirestore(inq.id);
            showToast(`Removed ${inq.refId} from Cloud.`);
            await loadStaffDashboard();
          } else {
            const res = await authFetch(`api/admin/inquiries/${encodeURIComponent(inq.id)}`, {
              method: 'DELETE',
            });
            if (res.ok) {
              showToast(`Removed ${inq.refId}.`);
              await loadStaffDashboard();
            } else if (res.status === 401) {
              staffToken = null;
              showStaffView('login');
            } else {
              showToast('Could not delete inquiry right now.');
            }
          }
        } catch {
          showToast('Could not delete inquiry right now.');
        } finally {
          delBtn.disabled = false;
        }
      });

      controlsRow.append(statusSelect, remarksInput, saveBtn, delBtn);
      card.append(topRow, detailsGrid, controlsRow);
      list.appendChild(card);
    });

    staffInquiriesPane.appendChild(list);
  };

  const renderStaffBatches = (batches: BatchSchedule[]) => {
    if (!staffBatchesPane) return;
    staffBatchesPane.textContent = '';

    const list = document.createElement('div');
    list.className = 'd-flex flex-column gap-2';

    batches.forEach((batch) => {
      if (!batch.id) return;
      const batchId = batch.id;
      const row = document.createElement('div');
      row.className = 'ac-surface-card p-3 d-flex flex-wrap align-items-center justify-content-between gap-2';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'fw-semibold small';
      title.textContent = `${batch.course} (${batch.mode})`;
      const meta = document.createElement('div');
      meta.className = 'ac-meta-line';
      meta.textContent = `${batch.level} · ${batch.startDate} · ${batch.timing}`;
      info.append(title, meta);

      const controls = document.createElement('div');
      controls.className = 'd-flex align-items-center gap-2';

      const seatsLabel = document.createElement('label');
      seatsLabel.className = 'small text-secondary mb-0';
      seatsLabel.textContent = 'Seats left:';

      const seatsInput = document.createElement('input');
      seatsInput.type = 'number';
      seatsInput.min = '0';
      seatsInput.max = '200';
      seatsInput.className = 'form-control form-control-sm shadow-none ac-tabular ac-seats-input';
      seatsInput.value = String(batch.seatsLeft);

      const updateBtn = document.createElement('button');
      updateBtn.type = 'button';
      updateBtn.className = 'btn btn-sm ac-btn-primary text-nowrap';
      updateBtn.textContent = 'Update';
      updateBtn.addEventListener('click', async () => {
        updateBtn.disabled = true;
        try {
          const res = await authFetch(`api/admin/batches/${encodeURIComponent(batchId)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ seatsLeft: Number(seatsInput.value) }),
          });
          if (res.ok) {
            showToast(`Updated seats for ${batch.course}.`);
            await Promise.all([loadStaffDashboard(), syncCatalogFromServer()]);
          } else if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
          }
        } finally {
          updateBtn.disabled = false;
        }
      });

      controls.append(seatsLabel, seatsInput, updateBtn);
      row.append(info, controls);
      list.appendChild(row);
    });

    staffBatchesPane.appendChild(list);
  };

  const staffAnswerSheetsList = document.getElementById('staffAnswerSheetsList');
  const staffSheetsCountLabel = document.getElementById('staffSheetsCountLabel');
  const staffAnswerSheetForm = document.getElementById('staffAnswerSheetForm') as HTMLFormElement | null;
  const sheetUploadError = document.getElementById('sheetUploadError');

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Could not read file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsDataURL(file);
    });

  const renderStaffAnswerSheets = (sheets: AnswerSheetItem[]) => {
    if (staffSheetsCountLabel) {
      staffSheetsCountLabel.textContent = `${sheets.length} script${sheets.length === 1 ? '' : 's'}`;
    }
    if (!staffAnswerSheetsList) return;
    if (sheets.length === 0) {
      renderEmptyPortalMessage(staffAnswerSheetsList, 'No checked answer sheets uploaded yet.');
      return;
    }

    const sorted = [...sheets].sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      if (b.score !== a.score) return b.score - a.score;
      return new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime();
    });

    staffAnswerSheetsList.textContent = '';
    const list = document.createElement('div');
    list.className = 'd-flex flex-column gap-2';

    sorted.forEach((sheet, idx) => {
      const card = document.createElement('div');
      card.className = 'ac-surface-card p-3';

      const topRow = document.createElement('div');
      topRow.className = 'd-flex flex-wrap justify-content-between align-items-start gap-2 pb-2 mb-2 border-bottom';

      const info = document.createElement('div');
      const rankSpan = document.createElement('span');
      rankSpan.className = 'ac-subject-index me-2';
      rankSpan.textContent = `#${String(idx + 1).padStart(2, '0')} · ${sheet.refId}`;
      const nameStrong = document.createElement('strong');
      nameStrong.textContent = sheet.studentName;
      const meta = document.createElement('div');
      meta.className = 'ac-meta-line mt-1';
      meta.textContent = `${sheet.course} · ${sheet.testTitle} · Checked by ${sheet.checkedBy} · ${sheet.percentage.toFixed(1)}%`;
      info.append(rankSpan, nameStrong, meta);

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn btn-sm ac-btn-outline text-nowrap';
      viewBtn.textContent = 'View Sheet';
      viewBtn.addEventListener('click', () => openAnswerSheetPreview(sheet));

      topRow.append(info, viewBtn);

      const controls = document.createElement('div');
      controls.className = 'd-flex flex-wrap align-items-center gap-2';

      const scoreInput = document.createElement('input');
      scoreInput.type = 'number';
      scoreInput.min = '0';
      scoreInput.max = '1000';
      scoreInput.step = '0.5';
      scoreInput.className = 'form-control form-control-sm shadow-none ac-tabular ac-score-input';
      scoreInput.value = String(sheet.score);
      scoreInput.setAttribute('aria-label', `Score for ${sheet.studentName}`);

      const slashSpan = document.createElement('span');
      slashSpan.className = 'small text-secondary';
      slashSpan.textContent = '/';

      const maxInput = document.createElement('input');
      maxInput.type = 'number';
      maxInput.min = '1';
      maxInput.max = '1000';
      maxInput.step = '1';
      maxInput.className = 'form-control form-control-sm shadow-none ac-tabular ac-score-input';
      maxInput.value = String(sheet.maxScore);
      maxInput.setAttribute('aria-label', `Total marks for ${sheet.studentName}`);

      const remarksInput = document.createElement('input');
      remarksInput.type = 'text';
      remarksInput.className = 'form-control form-control-sm shadow-none flex-grow-1';
      remarksInput.placeholder = 'Evaluation remarks...';
      remarksInput.value = sheet.remarks || '';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-sm ac-btn-primary text-nowrap';
      saveBtn.textContent = 'Update Score';
      saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true;
        try {
          const res = await authFetch(`api/admin/answer-sheets/${encodeURIComponent(sheet.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              score: Number(scoreInput.value),
              maxScore: Number(maxInput.value),
              remarks: remarksInput.value,
            }),
          });
          if (res.ok) {
            showToast(`Updated score for ${sheet.studentName}.`);
            await Promise.all([
              loadStaffDashboard(),
              syncAnswerSheetsFromServer(),
              syncMonthlyToppersFromServer(),
            ]);
          } else if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
          } else {
            const err = (await res.json().catch(() => ({}))) as { error?: string };
            showToast(err.error || 'Could not update score.');
          }
        } finally {
          saveBtn.disabled = false;
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-outline-danger text-nowrap';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        delBtn.disabled = true;
        try {
          const res = await authFetch(`api/admin/answer-sheets/${encodeURIComponent(sheet.id)}`, {
            method: 'DELETE',
          });
          if (res.ok) {
            showToast(`Removed ${sheet.refId}.`);
            await Promise.all([
              loadStaffDashboard(),
              syncAnswerSheetsFromServer(),
              syncMonthlyToppersFromServer(),
            ]);
          } else if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
          } else {
            showToast('Could not delete checked answer sheet.');
          }
        } catch {
          showToast('Network error while deleting checked answer sheet.');
        } finally {
          delBtn.disabled = false;
        }
      });

      controls.append(scoreInput, slashSpan, maxInput, remarksInput, saveBtn, delBtn);
      card.append(topRow, controls);
      list.appendChild(card);
    });

    staffAnswerSheetsList.appendChild(list);
  };

  staffAnswerSheetForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sheetUploadError) sheetUploadError.classList.add('d-none');

    if (!staffAnswerSheetForm.checkValidity()) {
      staffAnswerSheetForm.classList.add('was-validated');
      return;
    }

    const fileInput = document.getElementById('sheetFileInput') as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file) {
      if (sheetUploadError) {
        sheetUploadError.textContent = 'Please choose a checked answer sheet file (PDF, JPG, PNG, or WEBP).';
        sheetUploadError.classList.remove('d-none');
      }
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      if (sheetUploadError) {
        sheetUploadError.textContent = 'File size must be under 5 MB.';
        sheetUploadError.classList.remove('d-none');
      }
      return;
    }

    const submitBtn = document.getElementById('sheetUploadSubmitBtn') as HTMLButtonElement | null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Uploading...';
    }

    const sheetMonthInputEl = document.getElementById('sheetMonthInput') as HTMLInputElement | null;
    if (sheetMonthInputEl && !sheetMonthInputEl.value) {
      sheetMonthInputEl.value = new Date().toISOString().slice(0, 7);
    }

    try {
      const fileBase64 = await readFileAsDataUrl(file);
      const studentName = (document.getElementById('sheetStudentName') as HTMLInputElement).value.trim();
      const course = (document.getElementById('sheetCourse') as HTMLSelectElement).value;
      const testTitle = (document.getElementById('sheetTestTitle') as HTMLInputElement).value.trim();
      const score = Number((document.getElementById('sheetScore') as HTMLInputElement).value);
      const maxScore = Number((document.getElementById('sheetMaxScore') as HTMLInputElement).value);
      const checkedBy = (document.getElementById('sheetCheckedBy') as HTMLSelectElement).value;
      const monthKey = sheetMonthInputEl?.value || new Date().toISOString().slice(0, 7);
      const remarks = (document.getElementById('sheetRemarks') as HTMLInputElement).value.trim();

      const res = await authFetch('api/admin/answer-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName,
          course,
          testTitle,
          monthKey,
          score,
          maxScore,
          checkedBy,
          remarks,
          fileName: file.name,
          fileBase64,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        answerSheets?: AnswerSheetItem[];
        monthlyTopperSummaries?: MonthlyTopperSummaryItem[];
        error?: string;
      };

      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }

      if (!res.ok) {
        if (sheetUploadError) {
          sheetUploadError.textContent = data.error || 'Upload failed. Please verify the fields and file format.';
          sheetUploadError.classList.remove('d-none');
        }
        return;
      }

      staffAnswerSheetForm.reset();
      (document.getElementById('sheetMaxScore') as HTMLInputElement).value = '100';
      if (sheetMonthInputEl) sheetMonthInputEl.value = monthKey;
      staffAnswerSheetForm.classList.remove('was-validated');

      if (Array.isArray(data.answerSheets)) {
        allAnswerSheets = data.answerSheets;
        renderEvaluatedAnswerSheets();
        renderStaffAnswerSheets(data.answerSheets);
      } else {
        await Promise.all([loadStaffDashboard(), syncAnswerSheetsFromServer()]);
      }
      if (Array.isArray(data.monthlyTopperSummaries)) {
        allMonthlyTopperSummaries = data.monthlyTopperSummaries;
        renderMonthlyToppersSection();
        renderStaffToppersPane();
      } else {
        void syncMonthlyToppersFromServer();
      }
      showToast(`Checked answer sheet uploaded for ${studentName}.`);
    } catch {
      if (sheetUploadError) {
        sheetUploadError.textContent = 'Could not upload checked answer sheet.';
        sheetUploadError.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Upload & Publish Score';
      }
    }
  });

  // 8b-2. Every Month's Top Students & Prize Month (Top 3)
  const todayIso = new Date().toISOString().slice(0, 10);
  const sheetMonthInputInit = document.getElementById('sheetMonthInput') as HTMLInputElement | null;
  if (sheetMonthInputInit && !sheetMonthInputInit.value) {
    sheetMonthInputInit.value = todayIso.slice(0, 7);
  }

  const formatMonthName = (monthKey: string): string => {
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
    const [yr, mo] = monthKey.split('-').map(Number);
    return new Date(Date.UTC(yr, mo - 1, 1)).toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  };

  const DEFAULT_PUBLIC_MONTHLY_SUMMARIES: MonthlyTopperSummaryItem[] = [
    {
      monthKey: '2026-12',
      monthLabel: 'December 2026',
      isPrizeMonth: true,
      prizeTitle: 'December 2026 Merit Prize Month',
      prize1: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
      prize2: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
      prize3: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
      distributionNote: 'Monthly Top 3 Prizes awarded at Gandhi Nagar Campus assembly',
      totalParticipants: 4,
      topThree: [
        {
          id: 'mt-2026-12-1',
          refId: 'MT-26121',
          rank: 1,
          studentName: 'Riya Panda',
          course: 'CA Intermediate',
          testTitle: 'December Grand Accounts & Audit Mock',
          score: 97,
          maxScore: 100,
          percentage: 97.0,
          remarks: 'Full marks in Ind AS consolidation and crisp working notes.',
          source: 'merit',
          prizeAward: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
          checkedAt: '2026-12-14T10:00:00.000Z',
        },
        {
          id: 'mt-2026-12-2',
          refId: 'MT-26122',
          rank: 2,
          studentName: 'Subham Sahoo',
          course: 'Class XII Commerce',
          testTitle: 'December Pre-Board Accountancy Test',
          score: 95,
          maxScore: 100,
          percentage: 95.0,
          remarks: 'Zero calculation errors in Cash Flow Statement and Partnership.',
          source: 'merit',
          prizeAward: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
          checkedAt: '2026-12-14T10:05:00.000Z',
        },
        {
          id: 'mt-2026-12-3',
          refId: 'MT-26123',
          rank: 3,
          studentName: 'Ankita Patro',
          course: '+3 1st Year (B.Com Hons)',
          testTitle: 'December Financial Accounting & Law Evaluation',
          score: 93,
          maxScore: 100,
          percentage: 93.0,
          remarks: 'Strong statutory case citations and balanced final accounts.',
          source: 'merit',
          prizeAward: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
          checkedAt: '2026-12-14T10:10:00.000Z',
        },
      ],
      rankings: [
        {
          id: 'mt-2026-12-1',
          refId: 'MT-26121',
          rank: 1,
          studentName: 'Riya Panda',
          course: 'CA Intermediate',
          testTitle: 'December Grand Accounts & Audit Mock',
          score: 97,
          maxScore: 100,
          percentage: 97.0,
          remarks: 'Full marks in Ind AS consolidation and crisp working notes.',
          source: 'merit',
          prizeAward: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
          checkedAt: '2026-12-14T10:00:00.000Z',
        },
        {
          id: 'mt-2026-12-2',
          refId: 'MT-26122',
          rank: 2,
          studentName: 'Subham Sahoo',
          course: 'Class XII Commerce',
          testTitle: 'December Pre-Board Accountancy Test',
          score: 95,
          maxScore: 100,
          percentage: 95.0,
          remarks: 'Zero calculation errors in Cash Flow Statement and Partnership.',
          source: 'merit',
          prizeAward: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
          checkedAt: '2026-12-14T10:05:00.000Z',
        },
        {
          id: 'mt-2026-12-3',
          refId: 'MT-26123',
          rank: 3,
          studentName: 'Ankita Patro',
          course: '+3 1st Year (B.Com Hons)',
          testTitle: 'December Financial Accounting & Law Evaluation',
          score: 93,
          maxScore: 100,
          percentage: 93.0,
          remarks: 'Strong statutory case citations and balanced final accounts.',
          source: 'merit',
          prizeAward: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
          checkedAt: '2026-12-14T10:10:00.000Z',
        },
        {
          id: 'mt-2026-12-4',
          refId: 'MT-26124',
          rank: 4,
          studentName: 'Debashis Behera',
          course: 'CMA Intermediate',
          testTitle: 'December Cost & Direct Tax Evaluation',
          score: 90,
          maxScore: 100,
          percentage: 90.0,
          remarks: 'Accurate standard variance and marginal costing workings.',
          source: 'merit',
          prizeAward: '',
          checkedAt: '2026-12-14T10:15:00.000Z',
        },
      ],
    },
    {
      monthKey: '2026-11',
      monthLabel: 'November 2026',
      isPrizeMonth: true,
      prizeTitle: 'November 2026 Prize Month',
      prize1: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
      prize2: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
      prize3: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
      distributionNote: 'Prizes distributed on 30 Nov 2026 after monthly evaluation',
      totalParticipants: 3,
      topThree: [
        {
          id: 'mt-2026-11-1',
          refId: 'MT-26111',
          rank: 1,
          studentName: 'Priyanka Dash',
          course: 'CA Foundation',
          testTitle: 'November Full Syllabus Evaluation Test',
          score: 96,
          maxScore: 100,
          percentage: 96.0,
          remarks: 'Topped Quantitative Aptitude and Descriptive Accounting.',
          source: 'merit',
          prizeAward: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
          checkedAt: '2026-11-28T10:00:00.000Z',
        },
        {
          id: 'mt-2026-11-2',
          refId: 'MT-26112',
          rank: 2,
          studentName: 'Swayam Patnaik',
          course: '+3 2nd Year (B.Com Hons)',
          testTitle: 'November Corporate & Income Tax Test',
          score: 94,
          maxScore: 100,
          percentage: 94.0,
          remarks: 'Excellent step-by-step PGBP and share forfeiture schedules.',
          source: 'merit',
          prizeAward: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
          checkedAt: '2026-11-28T10:05:00.000Z',
        },
        {
          id: 'mt-2026-11-3',
          refId: 'MT-26113',
          rank: 3,
          studentName: 'Niharika Sahu',
          course: 'Class XI Commerce',
          testTitle: 'November Journal, Ledger & BRS Assessment',
          score: 91.5,
          maxScore: 100,
          percentage: 91.5,
          remarks: 'Clean presentation in Bank Reconciliation and Trial Balance.',
          source: 'merit',
          prizeAward: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
          checkedAt: '2026-11-28T10:10:00.000Z',
        },
      ],
      rankings: [
        {
          id: 'mt-2026-11-1',
          refId: 'MT-26111',
          rank: 1,
          studentName: 'Priyanka Dash',
          course: 'CA Foundation',
          testTitle: 'November Full Syllabus Evaluation Test',
          score: 96,
          maxScore: 100,
          percentage: 96.0,
          remarks: 'Topped Quantitative Aptitude and Descriptive Accounting.',
          source: 'merit',
          prizeAward: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
          checkedAt: '2026-11-28T10:00:00.000Z',
        },
        {
          id: 'mt-2026-11-2',
          refId: 'MT-26112',
          rank: 2,
          studentName: 'Swayam Patnaik',
          course: '+3 2nd Year (B.Com Hons)',
          testTitle: 'November Corporate & Income Tax Test',
          score: 94,
          maxScore: 100,
          percentage: 94.0,
          remarks: 'Excellent step-by-step PGBP and share forfeiture schedules.',
          source: 'merit',
          prizeAward: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
          checkedAt: '2026-11-28T10:05:00.000Z',
        },
        {
          id: 'mt-2026-11-3',
          refId: 'MT-26113',
          rank: 3,
          studentName: 'Niharika Sahu',
          course: 'Class XI Commerce',
          testTitle: 'November Journal, Ledger & BRS Assessment',
          score: 91.5,
          maxScore: 100,
          percentage: 91.5,
          remarks: 'Clean presentation in Bank Reconciliation and Trial Balance.',
          source: 'merit',
          prizeAward: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
          checkedAt: '2026-11-28T10:10:00.000Z',
        },
      ],
    },
  ];

  let allMonthlyTopperSummaries: MonthlyTopperSummaryItem[] = [...DEFAULT_PUBLIC_MONTHLY_SUMMARIES];
  let selectedPublicTopperMonth = todayIso.slice(0, 7);
  let selectedStaffTopperMonth = todayIso.slice(0, 7);

  const publicTopperMonthPicker = document.getElementById('publicTopperMonthPicker') as HTMLInputElement | null;
  const openMonthlyToppersPortalBtn = document.getElementById('openMonthlyToppersPortalBtn');
  const staffTopperMonthInput = document.getElementById('staffTopperMonthInput') as HTMLInputElement | null;
  const staffPrizeMonthForm = document.getElementById('staffPrizeMonthForm') as HTMLFormElement | null;
  const staffMonthlyTopperForm = document.getElementById('staffMonthlyTopperForm') as HTMLFormElement | null;
  const prizeMonthActiveCheck = document.getElementById('prizeMonthActiveCheck') as HTMLInputElement | null;
  const prizeTitleInput = document.getElementById('prizeTitleInput') as HTMLInputElement | null;
  const prize1Input = document.getElementById('prize1Input') as HTMLInputElement | null;
  const prize2Input = document.getElementById('prize2Input') as HTMLInputElement | null;
  const prize3Input = document.getElementById('prize3Input') as HTMLInputElement | null;
  const prizeNoteInput = document.getElementById('prizeNoteInput') as HTMLInputElement | null;
  const topperFormError = document.getElementById('topperFormError');

  const getMonthSummaryOrEmpty = (monthKey: string): MonthlyTopperSummaryItem => {
    const existing = allMonthlyTopperSummaries.find((m) => m.monthKey === monthKey);
    if (existing) return existing;
    const label = formatMonthName(monthKey);
    return {
      monthKey,
      monthLabel: label,
      isPrizeMonth: true,
      prizeTitle: `${label} Prize Month`,
      prize1: '1st Prize · Gold Merit Trophy + ₹1,500 Fee Scholarship',
      prize2: '2nd Prize · Silver Merit Medal + ₹1,000 Book Grant',
      prize3: '3rd Prize · Bronze Merit Medal + ₹500 Study Voucher',
      distributionNote: 'Monthly Top 3 Prizes awarded at Gandhi Nagar Campus assembly',
      totalParticipants: 0,
      topThree: [],
      rankings: [],
    };
  };

  const renderMonthlyToppersSection = () => {
    if (
      allMonthlyTopperSummaries.length > 0 &&
      !allMonthlyTopperSummaries.some((m) => m.monthKey === selectedPublicTopperMonth) &&
      !publicTopperMonthPicker?.dataset.userSelected
    ) {
      selectedPublicTopperMonth = allMonthlyTopperSummaries[0].monthKey;
    }

    if (publicTopperMonthPicker) {
      publicTopperMonthPicker.value = selectedPublicTopperMonth;
    }

    const active = getMonthSummaryOrEmpty(selectedPublicTopperMonth);
    const subtitleEl = document.getElementById('monthlyPrizeSubtitle');
    const noteEl = document.getElementById('monthlyPrizeNoteReadout');
    const activeTitleEl = document.getElementById('monthlyTopperActiveTitle');
    const countEl = document.getElementById('monthlyTopperCountReadout');
    const tabsEl = document.getElementById('monthlyTopperMonthTabs');
    const podiumEl = document.getElementById('monthlyPrizePodium');
    const tableBody = document.getElementById('monthlyRankingsTableBody');
    const archiveGrid = document.getElementById('allPrizeMonthsGrid');

    if (subtitleEl) {
      subtitleEl.textContent = active.isPrizeMonth
        ? `${active.prizeTitle} — Top 3 highest-scoring students receive monthly academic prizes.`
        : `${active.monthLabel} Merit Rankings — Top scoring students across courses.`;
    }
    if (noteEl) {
      noteEl.textContent = active.isPrizeMonth ? active.distributionNote : 'Standard evaluation month';
    }
    if (activeTitleEl) {
      activeTitleEl.textContent = active.isPrizeMonth
        ? `${active.monthLabel} · Top 3 Prize Winners`
        : `${active.monthLabel} · Top 3 Merit Performers`;
    }
    if (countEl) {
      countEl.textContent = `${active.totalParticipants} ranked student${
        active.totalParticipants === 1 ? '' : 's'
      }`;
    }

    if (tabsEl) {
      tabsEl.textContent = '';
      allMonthlyTopperSummaries.slice(0, 6).forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ac-tab-btn text-nowrap ${
          m.monthKey === selectedPublicTopperMonth ? 'active' : ''
        }`;
        btn.textContent = m.monthLabel;
        btn.addEventListener('click', () => {
          selectedPublicTopperMonth = m.monthKey;
          if (publicTopperMonthPicker) publicTopperMonthPicker.dataset.userSelected = '1';
          renderMonthlyToppersSection();
        });
        tabsEl.appendChild(btn);
      });
    }

    if (podiumEl) {
      podiumEl.textContent = '';
      const slotLabels = [
        { rank: 1, title: '1st Prize · Topper', prizeFallback: active.prize1, tierClass: 'ac-podium-rank-1', medalClass: 'ac-podium-medal-1' },
        { rank: 2, title: '2nd Prize · Runner-Up', prizeFallback: active.prize2, tierClass: 'ac-podium-rank-2', medalClass: 'ac-podium-medal-2' },
        { rank: 3, title: '3rd Prize · Merit Winner', prizeFallback: active.prize3, tierClass: 'ac-podium-rank-3', medalClass: 'ac-podium-medal-3' },
      ];

      slotLabels.forEach((slot, idx) => {
        const winner = active.topThree[idx];
        const col = document.createElement('div');
        col.className = `col-md-4 ac-card-animate ac-stagger-${idx * 2}`;

        const card = document.createElement('article');
        card.className = `ac-podium-card ${slot.tierClass} p-4 h-100 d-flex flex-column justify-content-between`;

        const top = document.createElement('div');
        const headRow = document.createElement('div');
        headRow.className = 'd-flex align-items-center justify-content-between gap-2 mb-2';

        const rankText = document.createElement('span');
        rankText.className = `fw-bold small ${slot.medalClass}`;
        const trophyIcon = document.createElement('i');
        trophyIcon.className = slot.rank === 1 ? 'bi bi-trophy-fill me-1' : 'bi bi-award-fill me-1';
        rankText.append(trophyIcon, document.createTextNode(slot.title));

        const rankNum = document.createElement('span');
        rankNum.className = `ac-tabular fw-bold ${slot.medalClass}`;
        rankNum.textContent = `#0${slot.rank}`;

        headRow.append(rankText, rankNum);
        top.appendChild(headRow);

        if (winner) {
          const nameEl = document.createElement('h5');
          nameEl.className = 'h5 text-white fw-bold mb-1';
          nameEl.textContent = winner.studentName;

          const metaEl = document.createElement('div');
          metaEl.className = 'ac-meta-light mb-3';
          metaEl.textContent = `${winner.course} · ${winner.testTitle}`;

          const scoreRow = document.createElement('div');
          scoreRow.className = 'd-flex justify-content-between align-items-baseline mb-1';
          const scoreTxt = document.createElement('span');
          scoreTxt.className = 'fw-bold text-white ac-tabular';
          scoreTxt.textContent = `${winner.score} / ${winner.maxScore}`;
          const pctTxt = document.createElement('span');
          pctTxt.className = 'ac-kicker ac-kicker-light ac-tabular';
          pctTxt.textContent = `${winner.percentage.toFixed(1)}%`;
          scoreRow.append(scoreTxt, pctTxt);

          const meter = document.createElement('progress');
          meter.className = 'ac-score-meter mb-3';
          meter.max = 100;
          meter.value = Math.min(100, Math.max(0, winner.percentage));

          top.append(nameEl, metaEl, scoreRow, meter);

          if (winner.remarks) {
            const rem = document.createElement('p');
            rem.className = 'small ac-light-muted mb-3';
            rem.textContent = winner.remarks;
            top.appendChild(rem);
          }

          const footer = document.createElement('div');
          footer.className = 'pt-2 border-top border-secondary-subtle ac-prize-award-line';
          footer.textContent = active.isPrizeMonth
            ? winner.prizeAward || slot.prizeFallback
            : 'Merit Certificate Winner';
          card.append(top, footer);
        } else {
          const emptyName = document.createElement('div');
          emptyName.className = 'fw-semibold text-white mb-1';
          emptyName.textContent = 'Slot Open for Evaluation';
          const emptyDesc = document.createElement('p');
          emptyDesc.className = 'small ac-light-muted mb-3';
          emptyDesc.textContent = `Upload checked answer sheets or record scores for ${active.monthLabel} to fill Rank #${slot.rank}.`;
          top.append(emptyName, emptyDesc);

          const footer = document.createElement('div');
          footer.className = 'pt-2 border-top border-secondary-subtle ac-meta-light';
          footer.textContent = active.isPrizeMonth ? slot.prizeFallback : 'Open merit slot';
          card.append(top, footer);
        }

        col.appendChild(card);
        podiumEl.appendChild(col);
      });
    }

    if (tableBody) {
      tableBody.textContent = '';
      if (active.rankings.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 6;
        td.className = 'text-center ac-light-muted py-4';
        td.textContent = `No monthly scores recorded for ${active.monthLabel} yet. Add student scores or upload checked answer sheets from the Counselor Portal.`;
        tr.appendChild(td);
        tableBody.appendChild(tr);
      } else {
        active.rankings.forEach((item) => {
          const tr = document.createElement('tr');

          const tdRank = document.createElement('td');
          tdRank.className = 'ac-tabular fw-bold text-white';
          tdRank.textContent = `#${String(item.rank).padStart(2, '0')}`;

          const tdStudent = document.createElement('td');
          const stName = document.createElement('div');
          stName.className = 'fw-semibold text-white';
          stName.textContent = item.studentName;
          tdStudent.appendChild(stName);
          if (item.remarks) {
            const stRem = document.createElement('div');
            stRem.className = 'ac-meta-light';
            stRem.textContent = item.remarks;
            tdStudent.appendChild(stRem);
          }

          const tdCourse = document.createElement('td');
          tdCourse.className = 'small ac-light-muted';
          tdCourse.textContent = item.course;

          const tdTest = document.createElement('td');
          tdTest.className = 'small ac-light-muted';
          tdTest.textContent = item.source === 'sheet' ? `${item.testTitle} · Sheet Verified` : item.testTitle;

          const tdScore = document.createElement('td');
          tdScore.className = 'text-end ac-tabular fw-bold text-white text-nowrap';
          tdScore.textContent = `${item.score}/${item.maxScore} (${item.percentage.toFixed(1)}%)`;

          const tdPrize = document.createElement('td');
          tdPrize.className = item.prizeAward ? 'ac-prize-award-line' : 'ac-meta-light';
          tdPrize.textContent = item.prizeAward || 'Merit Roll';

          tr.append(tdRank, tdStudent, tdCourse, tdTest, tdScore, tdPrize);
          tableBody.appendChild(tr);
        });
      }
    }

    if (archiveGrid) {
      archiveGrid.textContent = '';
      allMonthlyTopperSummaries.forEach((m) => {
        const col = document.createElement('div');
        col.className = 'col-md-6 col-lg-4';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ac-month-archive-card p-3 ${
          m.monthKey === selectedPublicTopperMonth ? 'active' : ''
        }`;
        btn.addEventListener('click', () => {
          selectedPublicTopperMonth = m.monthKey;
          if (publicTopperMonthPicker) publicTopperMonthPicker.dataset.userSelected = '1';
          renderMonthlyToppersSection();
        });

        const top = document.createElement('div');
        top.className = 'd-flex justify-content-between align-items-baseline gap-2 mb-2 pb-2 border-bottom border-secondary-subtle';
        const mTitle = document.createElement('span');
        mTitle.className = 'fw-bold small text-white';
        mTitle.textContent = m.monthLabel;
        const mType = document.createElement('span');
        mType.className = 'ac-kicker ac-kicker-light ac-tabular';
        mType.textContent = m.isPrizeMonth ? 'Prize Month' : `${m.totalParticipants} Toppers`;
        top.append(mTitle, mType);

        btn.appendChild(top);

        if (m.topThree.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'small ac-light-muted';
          empty.textContent = 'No winners recorded yet';
          btn.appendChild(empty);
        } else {
          const list = document.createElement('div');
          list.className = 'd-flex flex-column gap-1';
          m.topThree.forEach((w) => {
            const line = document.createElement('div');
            line.className = 'd-flex justify-content-between align-items-baseline gap-2 small';
            const left = document.createElement('span');
            left.className = 'ac-light-muted text-truncate';
            left.textContent = `${w.rank}. ${w.studentName} (${w.course})`;
            const right = document.createElement('span');
            right.className = 'ac-tabular fw-semibold text-white flex-shrink-0';
            right.textContent = `${w.percentage.toFixed(1)}%`;
            line.append(left, right);
            list.appendChild(line);
          });
          btn.appendChild(list);
        }

        col.appendChild(btn);
        archiveGrid.appendChild(col);
      });
    }
  };

  const renderStaffToppersPane = () => {
    if (staffTopperMonthInput && !staffTopperMonthInput.value) {
      staffTopperMonthInput.value = selectedStaffTopperMonth;
    }

    const active = getMonthSummaryOrEmpty(selectedStaffTopperMonth);
    if (prizeMonthActiveCheck) prizeMonthActiveCheck.checked = active.isPrizeMonth;
    if (prizeTitleInput) prizeTitleInput.value = active.prizeTitle;
    if (prize1Input) prize1Input.value = active.prize1;
    if (prize2Input) prize2Input.value = active.prize2;
    if (prize3Input) prize3Input.value = active.prize3;
    if (prizeNoteInput) prizeNoteInput.value = active.distributionNote;

    const headingEl = document.getElementById('staffTopperMonthHeading');
    const countEl = document.getElementById('staffTopperCountLabel');
    const listEl = document.getElementById('staffMonthlyToppersList');

    if (headingEl) {
      headingEl.textContent = `${active.monthLabel} — Top Students & Top 3 Prize Winners`;
    }
    if (countEl) {
      countEl.textContent = `${active.rankings.length} student${
        active.rankings.length === 1 ? '' : 's'
      }`;
    }

    if (!listEl) return;
    if (active.rankings.length === 0) {
      renderEmptyPortalMessage(
        listEl,
        `No students recorded for ${active.monthLabel} yet. Add scores above or upload a checked answer sheet for this month.`
      );
      return;
    }

    listEl.textContent = '';
    const stack = document.createElement('div');
    stack.className = 'd-flex flex-column gap-2';

    active.rankings.forEach((item) => {
      const row = document.createElement('div');
      row.className =
        'ac-calc-summary p-3 d-flex flex-wrap justify-content-between align-items-center gap-2';

      const left = document.createElement('div');
      const titleLine = document.createElement('div');
      titleLine.className = 'd-flex flex-wrap align-items-center gap-2';

      const rankSpan = document.createElement('span');
      rankSpan.className = 'ac-subject-index';
      rankSpan.textContent = `#${String(item.rank).padStart(2, '0')} · ${item.refId}`;

      const nameStrong = document.createElement('strong');
      nameStrong.className = 'small';
      nameStrong.textContent = item.studentName;

      const courseSpan = document.createElement('span');
      courseSpan.className = 'ac-meta-line';
      courseSpan.textContent = `${item.course} · ${item.testTitle}`;

      titleLine.append(rankSpan, nameStrong, courseSpan);

      const subLine = document.createElement('div');
      subLine.className = 'ac-meta-line mt-1';
      const sourceText = item.source === 'sheet' ? 'From Checked Answer Sheet' : 'Manual Merit Entry';
      const prizeText = item.prizeAward ? ` · ${item.prizeAward}` : '';
      subLine.textContent = `${sourceText}${prizeText}`;

      left.append(titleLine, subLine);

      const right = document.createElement('div');
      right.className = 'd-flex align-items-center gap-2';

      const scoreSpan = document.createElement('span');
      scoreSpan.className = 'ac-tabular fw-bold small';
      scoreSpan.textContent = `${item.score}/${item.maxScore} (${item.percentage.toFixed(1)}%)`;
      right.appendChild(scoreSpan);

      if (item.source === 'merit') {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm btn-outline-danger text-nowrap';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
          delBtn.disabled = true;
          try {
            const res = await authFetch(
              `api/admin/monthly-toppers/${encodeURIComponent(item.id)}`,
              { method: 'DELETE' }
            );
            if (res.status === 401) {
              staffToken = null;
              showStaffView('login');
              return;
            }
            if (res.ok) {
              const payload = (await res.json()) as { months?: MonthlyTopperSummaryItem[] };
              if (Array.isArray(payload.months)) {
                allMonthlyTopperSummaries = payload.months;
              }
              renderMonthlyToppersSection();
              renderStaffToppersPane();
              showToast(`Removed ${item.studentName} from ${active.monthLabel}.`);
            } else {
              showToast('Could not remove monthly topper entry.');
            }
          } catch {
            showToast('Network error while removing monthly topper.');
          } finally {
            delBtn.disabled = false;
          }
        });
        right.appendChild(delBtn);
      }

      row.append(left, right);
      stack.appendChild(row);
    });

    listEl.appendChild(stack);
  };

  const syncMonthlyToppersFromServer = async () => {
    try {
      const res = await fetch('api/monthly-toppers');
      if (!res.ok) return;
      const data = (await res.json()) as { months?: MonthlyTopperSummaryItem[] };
      if (Array.isArray(data.months) && data.months.length > 0) {
        allMonthlyTopperSummaries = data.months;
        renderMonthlyToppersSection();
        renderStaffToppersPane();
      }
    } catch {
      renderMonthlyToppersSection();
    }
  };

  publicTopperMonthPicker?.addEventListener('change', () => {
    if (/^\d{4}-\d{2}$/.test(publicTopperMonthPicker.value)) {
      publicTopperMonthPicker.dataset.userSelected = '1';
      selectedPublicTopperMonth = publicTopperMonthPicker.value;
      renderMonthlyToppersSection();
    }
  });

  openMonthlyToppersPortalBtn?.addEventListener('click', () => {
    selectedStaffTopperMonth = selectedPublicTopperMonth;
    if (staffTopperMonthInput) staffTopperMonthInput.value = selectedStaffTopperMonth;
    setActiveStaffTab('toppers');
    staffPortalModal?.show();
  });

  staffTopperMonthInput?.addEventListener('change', () => {
    if (/^\d{4}-\d{2}$/.test(staffTopperMonthInput.value)) {
      selectedStaffTopperMonth = staffTopperMonthInput.value;
      renderStaffToppersPane();
    }
  });

  staffPrizeMonthForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('savePrizeMonthBtn') as HTMLButtonElement | null;
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';
    }
    try {
      const res = await authFetch('api/admin/prize-months', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthKey: selectedStaffTopperMonth,
          isPrizeMonth: Boolean(prizeMonthActiveCheck?.checked),
          prizeTitle: prizeTitleInput?.value.trim() || '',
          prize1: prize1Input?.value.trim() || '',
          prize2: prize2Input?.value.trim() || '',
          prize3: prize3Input?.value.trim() || '',
          distributionNote: prizeNoteInput?.value.trim() || '',
        }),
      });
      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { months?: MonthlyTopperSummaryItem[] };
        if (Array.isArray(data.months)) {
          allMonthlyTopperSummaries = data.months;
        }
        selectedPublicTopperMonth = selectedStaffTopperMonth;
        renderMonthlyToppersSection();
        renderStaffToppersPane();
        showToast(`Saved Prize Month configuration for ${formatMonthName(selectedStaffTopperMonth)}.`);
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || 'Could not save prize month configuration.');
      }
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Prize Month Configuration';
      }
    }
  });

  staffMonthlyTopperForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (topperFormError) topperFormError.classList.add('d-none');

    if (!staffMonthlyTopperForm.checkValidity()) {
      staffMonthlyTopperForm.classList.add('was-validated');
      return;
    }

    const submitBtn = document.getElementById('topperSubmitBtn') as HTMLButtonElement | null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }

    try {
      const studentName = (document.getElementById('topperStudentName') as HTMLInputElement).value.trim();
      const course = (document.getElementById('topperCourse') as HTMLSelectElement).value;
      const testTitle = (document.getElementById('topperTestTitle') as HTMLInputElement).value.trim();
      const score = Number((document.getElementById('topperScore') as HTMLInputElement).value);
      const maxScore = Number((document.getElementById('topperMaxScore') as HTMLInputElement).value);
      const remarks = (document.getElementById('topperRemarks') as HTMLInputElement).value.trim();

      const res = await authFetch('api/admin/monthly-toppers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthKey: selectedStaffTopperMonth,
          studentName,
          course,
          testTitle,
          score,
          maxScore,
          remarks,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        months?: MonthlyTopperSummaryItem[];
        error?: string;
      };

      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }

      if (!res.ok) {
        if (topperFormError) {
          topperFormError.textContent = data.error || 'Could not record monthly top student.';
          topperFormError.classList.remove('d-none');
        }
        return;
      }

      staffMonthlyTopperForm.reset();
      (document.getElementById('topperMaxScore') as HTMLInputElement).value = '100';
      staffMonthlyTopperForm.classList.remove('was-validated');

      if (Array.isArray(data.months)) {
        allMonthlyTopperSummaries = data.months;
      }
      selectedPublicTopperMonth = selectedStaffTopperMonth;
      renderMonthlyToppersSection();
      renderStaffToppersPane();
      showToast(`Added ${studentName} to ${formatMonthName(selectedStaffTopperMonth)} top students.`);
    } catch {
      if (topperFormError) {
        topperFormError.textContent = 'Network error while saving monthly student.';
        topperFormError.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Add Student & Update Top 3';
      }
    }
  });

  // 8b-3. Student Feedback Wall, Star Rating Form & Counselor Moderation
  let allPublicFeedback: StudentFeedbackItem[] = [...DEFAULT_STUDENT_FEEDBACK];
  let feedbackSummary: FeedbackSummaryItem = computeLocalFeedbackSummary(DEFAULT_STUDENT_FEEDBACK);
  let activeFeedbackTrack: 'all' | 'ca-cma' | 'boards' | 'bcom' = 'all';

  const studentFeedbackList = document.getElementById('studentFeedbackList');
  const feedbackAvgRatingEl = document.getElementById('feedbackAvgRating');
  const feedbackCountReadoutEl = document.getElementById('feedbackCountReadout');
  const feedbackRecommendReadoutEl = document.getElementById('feedbackRecommendReadout');
  const feedbackFilterLabelEl = document.getElementById('feedbackFilterLabel');
  const studentFeedbackForm = document.getElementById('studentFeedbackForm') as HTMLFormElement | null;
  const feedbackRatingValueInput = document.getElementById('feedbackRatingValue') as HTMLInputElement | null;
  const feedbackRatingCaption = document.getElementById('feedbackRatingCaption');
  const feedbackSubmitBtn = document.getElementById('feedbackSubmitBtn') as HTMLButtonElement | null;
  const feedbackConfirmationAlert = document.getElementById('feedbackConfirmationAlert');
  const feedbackConfirmationText = document.getElementById('feedbackConfirmationText');

  const RATING_LABELS: Record<number, string> = {
    1: '1 / 5 · Needs Attention',
    2: '2 / 5 · Fair',
    3: '3 / 5 · Good',
    4: '4 / 5 · Very Good',
    5: '5 / 5 · Excellent',
  };

  const setFeedbackStarRating = (rating: number) => {
    const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
    if (feedbackRatingValueInput) {
      feedbackRatingValueInput.value = String(safeRating);
    }
    if (feedbackRatingCaption) {
      feedbackRatingCaption.textContent = RATING_LABELS[safeRating] || '5 / 5 · Excellent';
    }
    document.querySelectorAll<HTMLButtonElement>('#feedbackStarGroup .ac-star-btn').forEach((btn) => {
      const val = Number(btn.dataset.starValue || '0');
      btn.classList.toggle('is-active', val <= safeRating);
      btn.setAttribute('aria-pressed', val === safeRating ? 'true' : 'false');
    });
  };

  document.querySelectorAll<HTMLButtonElement>('#feedbackStarGroup .ac-star-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.dataset.starValue || '5');
      setFeedbackStarRating(val);
    });
  });

  const matchesFeedbackTrack = (course: string, track: typeof activeFeedbackTrack): boolean => {
    if (track === 'all') return true;
    if (track === 'ca-cma') return course.startsWith('CA ') || course.startsWith('CMA ');
    if (track === 'boards') return course.includes('Class XI') || course.includes('Class XII');
    return course.startsWith('+3 ') || course.includes('B.Com');
  };

  const createStarIconsNode = (rating: number): HTMLElement => {
    const wrap = document.createElement('span');
    wrap.className = 'ac-feedback-stars d-inline-flex align-items-center gap-1';
    wrap.setAttribute('aria-label', `${rating} out of 5 stars`);
    for (let i = 1; i <= 5; i++) {
      const icon = document.createElement('i');
      icon.className = i <= rating ? 'bi bi-star-fill' : 'bi bi-star text-secondary opacity-50';
      icon.setAttribute('aria-hidden', 'true');
      wrap.appendChild(icon);
    }
    return wrap;
  };

  const renderPublicFeedbackWall = () => {
    if (feedbackAvgRatingEl) {
      feedbackAvgRatingEl.textContent =
        feedbackSummary.totalCount > 0 ? `${feedbackSummary.averageRating.toFixed(1)} / 5` : '—';
    }
    if (feedbackCountReadoutEl) {
      feedbackCountReadoutEl.textContent = String(feedbackSummary.totalCount);
    }
    if (feedbackRecommendReadoutEl) {
      feedbackRecommendReadoutEl.textContent =
        feedbackSummary.totalCount > 0 ? `${feedbackSummary.recommendPct}%` : '—';
    }

    const filtered = allPublicFeedback.filter((item) =>
      matchesFeedbackTrack(item.course, activeFeedbackTrack)
    );

    if (feedbackFilterLabelEl) {
      feedbackFilterLabelEl.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? 'review' : 'reviews'}`;
    }

    if (!studentFeedbackList) return;
    studentFeedbackList.textContent = '';

    if (filtered.length === 0) {
      const emptyBox = document.createElement('div');
      emptyBox.className = 'ac-surface-card p-4 text-center';
      const msg = document.createElement('div');
      msg.className = 'small text-secondary';
      msg.textContent =
        'No reviews under this course filter yet. Be the first student in this track to share your feedback.';
      emptyBox.appendChild(msg);
      studentFeedbackList.appendChild(emptyBox);
      return;
    }

    filtered.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = `ac-feedback-card p-4 ac-card-animate ac-stagger-${Math.min(idx, 8)}`;

      const topRow = document.createElement('div');
      topRow.className = 'd-flex flex-wrap justify-content-between align-items-start gap-2 mb-2';

      const identity = document.createElement('div');
      const nameEl = document.createElement('div');
      nameEl.className = 'fw-bold';
      nameEl.textContent = item.studentName;

      const metaEl = document.createElement('div');
      metaEl.className = 'ac-meta-line';
      const dateStr = new Date(item.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      metaEl.textContent = `${item.course} · ${item.faculty} · ${dateStr}`;
      identity.append(nameEl, metaEl);

      const ratingRight = document.createElement('div');
      ratingRight.className = 'text-end';
      const starsNode = createStarIconsNode(item.rating);
      const focusMeta = document.createElement('div');
      focusMeta.className = 'ac-meta-line mt-1';
      focusMeta.textContent = item.category;
      ratingRight.append(starsNode, focusMeta);

      topRow.append(identity, ratingRight);

      const quoteEl = document.createElement('p');
      quoteEl.className = 'mb-2 small text-dark';
      quoteEl.textContent = `“${item.message}”`;

      const footMeta = document.createElement('div');
      footMeta.className = 'ac-meta-line d-flex flex-wrap align-items-center justify-content-between gap-2';
      const refSpan = document.createElement('span');
      refSpan.className = 'ac-tabular';
      refSpan.textContent = `Verified Entry · ${item.refId}`;
      const recSpan = document.createElement('span');
      recSpan.textContent = item.wouldRecommend ? 'Recommends Anils Commerce' : 'Constructive Review';
      footMeta.append(refSpan, recSpan);

      card.append(topRow, quoteEl, footMeta);

      if (item.counselorReply) {
        const replyBox = document.createElement('div');
        replyBox.className = 'ac-feedback-reply mt-3';
        const replyLabel = document.createElement('div');
        replyLabel.className = 'ac-meta-line fw-semibold mb-1';
        replyLabel.textContent = 'Faculty & Counselor Response';
        const replyText = document.createElement('div');
        replyText.textContent = item.counselorReply;
        replyBox.append(replyLabel, replyText);
        card.appendChild(replyBox);
      }

      studentFeedbackList.appendChild(card);
    });
  };

  const syncFeedbackFromServer = async () => {
    try {
      const res = await fetch('/api/feedback');
      if (res.ok) {
        const data = (await res.json()) as {
          feedback?: StudentFeedbackItem[];
          summary?: FeedbackSummaryItem;
        };
        if (Array.isArray(data.feedback)) {
          allPublicFeedback = data.feedback;
          feedbackSummary = data.summary ?? computeLocalFeedbackSummary(data.feedback);
          renderPublicFeedbackWall();
          return;
        }
      }
    } catch {
      // Fallback to Firestore below
    }

    try {
      const cloudItems = await listPublishedFeedbackFromFirestore();
      if (cloudItems.length > 0) {
        const existingRefs = new Set(cloudItems.map((c) => c.refId));
        const merged = [...cloudItems, ...DEFAULT_STUDENT_FEEDBACK.filter((d) => !existingRefs.has(d.refId))];
        allPublicFeedback = merged;
        feedbackSummary = computeLocalFeedbackSummary(merged);
      }
    } catch {
      // Keep default wall if offline
    }
    renderPublicFeedbackWall();
  };

  document.querySelectorAll<HTMLButtonElement>('[data-feedback-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-feedback-track]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeFeedbackTrack = (btn.dataset.feedbackTrack as typeof activeFeedbackTrack) || 'all';
      renderPublicFeedbackWall();
    });
  });

  studentFeedbackForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!studentFeedbackForm.checkValidity()) {
      studentFeedbackForm.classList.add('was-validated');
      return;
    }

    const studentName = (document.getElementById('feedbackStudentName') as HTMLInputElement).value.trim();
    const course = (document.getElementById('feedbackCourse') as HTMLSelectElement).value;
    const faculty = (document.getElementById('feedbackFaculty') as HTMLSelectElement).value;
    const category = (document.getElementById('feedbackCategory') as HTMLSelectElement).value;
    const rating = Number(feedbackRatingValueInput?.value || '5');
    const message = (document.getElementById('feedbackMessage') as HTMLTextAreaElement).value.trim();
    const wouldRecommend = Boolean(
      (document.getElementById('feedbackRecommendCheck') as HTMLInputElement | null)?.checked
    );

    if (feedbackSubmitBtn) {
      feedbackSubmitBtn.disabled = true;
      feedbackSubmitBtn.textContent = 'Publishing Feedback...';
    }

    try {
      let res: Response | null = null;
      try {
        res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentName,
            course,
            faculty,
            category,
            rating,
            wouldRecommend,
            message,
          }),
        });
      } catch {
        res = null;
      }

      if (!res || res.status === 404 || res.status === 405) {
        const cloudEntry = await createFeedbackInFirestore({
          studentName,
          course,
          faculty,
          category,
          rating,
          wouldRecommend,
          message,
        });
        allPublicFeedback = [cloudEntry, ...allPublicFeedback];
        feedbackSummary = computeLocalFeedbackSummary(allPublicFeedback);
        activeFeedbackTrack = 'all';
        document.querySelectorAll('[data-feedback-track]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-feedback-track') === 'all');
        });
        renderPublicFeedbackWall();

        if (feedbackConfirmationAlert && feedbackConfirmationText) {
          feedbackConfirmationText.textContent = `Reference ${cloudEntry.refId}: Thank you, ${cloudEntry.studentName}. Your ${cloudEntry.rating}-star feedback for ${cloudEntry.course} has been saved.`;
          feedbackConfirmationAlert.classList.remove('d-none');
        }

        studentFeedbackForm.reset();
        setFeedbackStarRating(5);
        studentFeedbackForm.classList.remove('was-validated');
        showToast('Thank you! Your student feedback has been saved.');
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        entry?: StudentFeedbackItem;
        feedback?: StudentFeedbackItem[];
        summary?: FeedbackSummaryItem;
        error?: string;
      };

      if (!res.ok || !data.entry) {
        showToast(data.error || 'Could not publish feedback. Please check your entries.');
        return;
      }

      if (Array.isArray(data.feedback)) {
        allPublicFeedback = data.feedback;
      }
      if (data.summary) {
        feedbackSummary = data.summary;
      }
      activeFeedbackTrack = 'all';
      document.querySelectorAll('[data-feedback-track]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-feedback-track') === 'all');
      });
      renderPublicFeedbackWall();

      if (feedbackConfirmationAlert && feedbackConfirmationText) {
        feedbackConfirmationText.textContent = `Reference ${data.entry.refId}: Thank you, ${data.entry.studentName}. Your ${data.entry.rating}-star feedback for ${data.entry.course} has been recorded.`;
        feedbackConfirmationAlert.classList.remove('d-none');
      }

      studentFeedbackForm.reset();
      setFeedbackStarRating(5);
      studentFeedbackForm.classList.remove('was-validated');
      showToast('Thank you! Your student feedback is live.');
    } catch {
      showToast('Unable to submit feedback right now. Please try again.');
    } finally {
      if (feedbackSubmitBtn) {
        feedbackSubmitBtn.disabled = false;
        feedbackSubmitBtn.textContent = 'Submit Student Feedback';
      }
    }
  });

  const renderStaffFeedback = (items: StudentFeedbackItem[]) => {
    if (!staffFeedbackPane) return;
    staffFeedbackPane.textContent = '';

    const header = document.createElement('div');
    header.className = 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-3';
    const titleWrap = document.createElement('div');
    const kicker = document.createElement('div');
    kicker.className = 'ac-kicker mb-0';
    kicker.textContent = 'Student Feedback Moderation';
    const title = document.createElement('h5');
    title.className = 'h6 fw-bold mb-0';
    title.textContent = 'Review Student Feedback & Post Faculty Replies';
    titleWrap.append(kicker, title);

    const countLabel = document.createElement('span');
    countLabel.className = 'ac-meta-line ac-tabular';
    countLabel.textContent = `${items.length} ${items.length === 1 ? 'submission' : 'submissions'}`;
    header.append(titleWrap, countLabel);
    staffFeedbackPane.appendChild(header);

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'small text-secondary mb-0';
      empty.textContent = 'No student feedback submissions yet.';
      staffFeedbackPane.appendChild(empty);
      return;
    }

    const list = document.createElement('div');
    list.className = 'd-flex flex-column gap-3';

    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'ac-surface-card p-3';

      const top = document.createElement('div');
      top.className = 'd-flex flex-wrap justify-content-between align-items-start gap-2 mb-2';

      const left = document.createElement('div');
      const nameRow = document.createElement('div');
      nameRow.className = 'fw-bold small';
      nameRow.textContent = `${item.studentName} · ${item.refId}`;
      const metaRow = document.createElement('div');
      metaRow.className = 'ac-meta-line';
      metaRow.textContent = `${item.course} · ${item.faculty} · ${item.category} · ${
        item.published !== false ? 'Published on Wall' : 'Hidden from Wall'
      }`;
      left.append(nameRow, metaRow);

      const right = document.createElement('div');
      right.className = 'd-flex align-items-center gap-2';
      const starSummary = document.createElement('span');
      starSummary.className = 'ac-meta-line fw-bold ac-tabular';
      starSummary.textContent = `${item.rating} / 5 ★`;
      right.appendChild(starSummary);

      top.append(left, right);

      const msgEl = document.createElement('p');
      msgEl.className = 'small mb-3';
      msgEl.textContent = item.message;

      const replyGroup = document.createElement('div');
      replyGroup.className = 'row g-2 align-items-end';

      const replyCol = document.createElement('div');
      replyCol.className = 'col-md-7';
      const replyLabel = document.createElement('label');
      replyLabel.className = 'form-label ac-meta-line mb-1';
      replyLabel.textContent = 'Counselor / Faculty Reply (Shown Publicly)';
      const replyInput = document.createElement('input');
      replyInput.type = 'text';
      replyInput.maxLength = 400;
      replyInput.className = 'form-control form-control-sm shadow-none';
      replyInput.placeholder = 'Write a short faculty response...';
      replyInput.value = item.counselorReply || '';
      replyCol.append(replyLabel, replyInput);

      const actionsCol = document.createElement('div');
      actionsCol.className = 'col-md-5 d-flex flex-wrap justify-content-md-end gap-2';

      const saveReplyBtn = document.createElement('button');
      saveReplyBtn.type = 'button';
      saveReplyBtn.className = 'btn btn-sm ac-btn-primary text-nowrap';
      saveReplyBtn.textContent = 'Save Reply';
      saveReplyBtn.addEventListener('click', async () => {
        saveReplyBtn.disabled = true;
        try {
          const res = await authFetch(`api/admin/feedback/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ counselorReply: replyInput.value.trim() }),
          });
          if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
            return;
          }
          if (res.ok) {
            const payload = (await res.json()) as {
              allFeedback?: StudentFeedbackItem[];
              publicFeedback?: StudentFeedbackItem[];
              summary?: FeedbackSummaryItem;
            };
            if (Array.isArray(payload.publicFeedback)) {
              allPublicFeedback = payload.publicFeedback;
            }
            if (payload.summary) {
              feedbackSummary = payload.summary;
            }
            renderPublicFeedbackWall();
            renderStaffFeedback(payload.allFeedback ?? items);
            showToast(`Saved reply on ${item.refId}.`);
          }
        } finally {
          saveReplyBtn.disabled = false;
        }
      });

      const toggleVisBtn = document.createElement('button');
      toggleVisBtn.type = 'button';
      toggleVisBtn.className = 'btn btn-sm ac-btn-outline text-nowrap';
      toggleVisBtn.textContent = item.published !== false ? 'Hide' : 'Publish';
      toggleVisBtn.addEventListener('click', async () => {
        toggleVisBtn.disabled = true;
        try {
          const nextPublished = item.published === false;
          const res = await authFetch(`api/admin/feedback/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ published: nextPublished }),
          });
          if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
            return;
          }
          if (res.ok) {
            const payload = (await res.json()) as {
              allFeedback?: StudentFeedbackItem[];
              publicFeedback?: StudentFeedbackItem[];
              summary?: FeedbackSummaryItem;
            };
            if (Array.isArray(payload.publicFeedback)) {
              allPublicFeedback = payload.publicFeedback;
            }
            if (payload.summary) {
              feedbackSummary = payload.summary;
            }
            renderPublicFeedbackWall();
            renderStaffFeedback(payload.allFeedback ?? items);
            showToast(nextPublished ? `${item.refId} is now published.` : `${item.refId} hidden from public wall.`);
          }
        } finally {
          toggleVisBtn.disabled = false;
        }
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-sm btn-outline-danger text-nowrap';
      deleteBtn.textContent = 'Delete';
      deleteBtn.addEventListener('click', async () => {
        deleteBtn.disabled = true;
        try {
          const res = await authFetch(`api/admin/feedback/${encodeURIComponent(item.id)}`, {
            method: 'DELETE',
          });
          if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
            return;
          }
          if (res.ok) {
            const payload = (await res.json()) as {
              allFeedback?: StudentFeedbackItem[];
              publicFeedback?: StudentFeedbackItem[];
              summary?: FeedbackSummaryItem;
            };
            if (Array.isArray(payload.publicFeedback)) {
              allPublicFeedback = payload.publicFeedback;
            }
            if (payload.summary) {
              feedbackSummary = payload.summary;
            }
            renderPublicFeedbackWall();
            renderStaffFeedback(payload.allFeedback ?? []);
            showToast(`Removed feedback ${item.refId}.`);
          }
        } finally {
          deleteBtn.disabled = false;
        }
      });

      actionsCol.append(saveReplyBtn, toggleVisBtn, deleteBtn);
      replyGroup.append(replyCol, actionsCol);

      card.append(top, msgEl, replyGroup);
      list.appendChild(card);
    });

    staffFeedbackPane.appendChild(list);
  };

  // 8b-4. Announcements, Events & Holidays Ticker Bar, Calendar Modal & Staff Notice Desk
  let allPublicNotices: CampusNoticeItem[] = [...DEFAULT_CAMPUS_NOTICES];
  let activeNoticeFilter: 'all' | NoticeCategoryType = 'all';

  const noticeMarqueeTrack = document.getElementById('noticeMarqueeTrack');
  const noticesCountChip = document.getElementById('noticesCountChip');
  const noticesModalList = document.getElementById('noticesModalList');
  const noticesModalCountLabel = document.getElementById('noticesModalCountLabel');
  const openNoticesManageBtn = document.getElementById('openNoticesManageBtn');
  const staffNoticeForm = document.getElementById('staffNoticeForm') as HTMLFormElement | null;
  const noticeDateInput = document.getElementById('noticeDateInput') as HTMLInputElement | null;
  const noticeFormError = document.getElementById('noticeFormError');
  const staffNoticesList = document.getElementById('staffNoticesList');
  const staffNoticesCountLabel = document.getElementById('staffNoticesCountLabel');

  if (noticeDateInput && !noticeDateInput.value) {
    noticeDateInput.value = todayIso;
  }

  const NOTICE_CATEGORY_LABEL: Record<NoticeCategoryType, string> = {
    announcement: 'Announcement',
    event: 'Event',
    holiday: 'Holiday',
  };

  const setNoticeFilter = (filter: 'all' | NoticeCategoryType) => {
    activeNoticeFilter = filter;
    document.querySelectorAll<HTMLButtonElement>('[data-notice-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.noticeFilter === filter);
    });
    renderNoticesModal();
  };

  const renderNoticesModal = () => {
    if (!noticesModalList) return;
    noticesModalList.textContent = '';

    const filtered = allPublicNotices.filter(
      (item) => activeNoticeFilter === 'all' || item.category === activeNoticeFilter
    );

    if (noticesModalCountLabel) {
      noticesModalCountLabel.textContent = `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}`;
    }

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'ac-surface-card p-4 text-center small text-secondary';
      empty.textContent = 'No announcements, events, or holidays listed under this filter right now.';
      noticesModalList.appendChild(empty);
      return;
    }

    filtered.forEach((item) => {
      const card = document.createElement('div');
      const cardToneClass =
        item.category === 'holiday'
          ? 'ac-notice-card-holiday'
          : item.category === 'event'
            ? 'ac-notice-card-event'
            : '';
      card.className = `ac-notice-card ${cardToneClass} p-3 p-md-4`;

      const top = document.createElement('div');
      top.className = 'd-flex flex-wrap justify-content-between align-items-center gap-2 mb-2';

      const tag = document.createElement('span');
      const lightTagClass =
        item.category === 'holiday'
          ? 'ac-notice-tag-light-holiday'
          : item.category === 'event'
            ? 'ac-notice-tag-light-event'
            : 'ac-notice-tag-light-announcement';
      tag.className = `ac-notice-tag ${lightTagClass}`;
      tag.textContent = NOTICE_CATEGORY_LABEL[item.category];

      const dateEl = document.createElement('span');
      dateEl.className = 'ac-meta-line ac-tabular fw-semibold';
      dateEl.textContent = `${formatNoticeDateShort(item.dateStr)} · ${item.refId}`;

      top.append(tag, dateEl);

      const title = document.createElement('h4');
      title.className = 'h6 fw-bold mb-1';
      title.textContent = item.title;

      card.append(top, title);

      if (item.details) {
        const desc = document.createElement('p');
        desc.className = 'small text-secondary mb-0';
        desc.textContent = item.details;
        card.appendChild(desc);
      }

      noticesModalList.appendChild(card);
    });
  };

  const renderNoticeTicker = () => {
    if (noticesCountChip) {
      noticesCountChip.textContent = `(${allPublicNotices.length})`;
    }
    if (noticeMarqueeTrack) {
      noticeMarqueeTrack.textContent = '';

      const itemsToRender =
        allPublicNotices.length > 0
          ? allPublicNotices
          : [
              {
                id: 'fallback-empty',
                refId: 'NT-000',
                category: 'announcement' as NoticeCategoryType,
                title: 'Regular Commerce Batches Running as Scheduled · Check Calendar for Updates',
                dateStr: todayIso,
                details: '',
                createdAt: todayIso,
              },
            ];

      const buildGroup = (isDuplicate: boolean): HTMLElement => {
        const group = document.createElement('div');
        group.className = 'ac-marquee-group';
        if (isDuplicate) {
          group.setAttribute('aria-hidden', 'true');
        }

        itemsToRender.forEach((notice) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ac-notice-ticker-btn';
          if (isDuplicate) {
            btn.tabIndex = -1;
          }
          btn.addEventListener('click', () => {
            setNoticeFilter(notice.category);
            noticesBoardModal?.show();
          });

          const tag = document.createElement('span');
          const darkTagClass =
            notice.category === 'holiday'
              ? 'ac-notice-tag-holiday'
              : notice.category === 'event'
                ? 'ac-notice-tag-event'
                : 'ac-notice-tag-announcement';
          tag.className = `ac-notice-tag ${darkTagClass}`;
          tag.textContent = NOTICE_CATEGORY_LABEL[notice.category];

          const dateSpan = document.createElement('span');
          dateSpan.className = 'ac-notice-date ac-tabular';
          dateSpan.textContent = formatNoticeDateShort(notice.dateStr);

          const titleSpan = document.createElement('span');
          titleSpan.textContent = notice.title;

          btn.append(tag, dateSpan, titleSpan);

          const dot = document.createElement('i');
          dot.className = 'bi bi-diamond-fill ac-marquee-dot';
          dot.setAttribute('aria-hidden', 'true');

          group.append(btn, dot);
        });

        return group;
      };

      noticeMarqueeTrack.append(buildGroup(false), buildGroup(true));
    }

    renderNoticesModal();
  };

  document.querySelectorAll<HTMLButtonElement>('[data-notice-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextFilter = (btn.dataset.noticeFilter as typeof activeNoticeFilter) || 'all';
      setNoticeFilter(nextFilter);
    });
  });

  openNoticesManageBtn?.addEventListener('click', () => {
    setActiveStaffTab('notices');
    if (noticesBoardModalEl?.classList.contains('show')) {
      noticesBoardModalEl.addEventListener(
        'hidden.bs.modal',
        () => {
          staffPortalModal?.show();
        },
        { once: true }
      );
      noticesBoardModal?.hide();
    } else {
      staffPortalModal?.show();
    }
  });

  const syncNoticesFromServer = async () => {
    try {
      const res = await fetch('api/notices');
      if (!res.ok) return;
      const data = (await res.json()) as { notices?: CampusNoticeItem[] };
      if (Array.isArray(data.notices)) {
        allPublicNotices = data.notices;
        renderNoticeTicker();
      }
    } catch {
      renderNoticeTicker();
    }
  };

  const renderStaffNotices = (items: CampusNoticeItem[]) => {
    if (staffNoticesCountLabel) {
      staffNoticesCountLabel.textContent = `${items.length} ${items.length === 1 ? 'notice' : 'notices'}`;
    }
    if (!staffNoticesList) return;
    staffNoticesList.textContent = '';

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'small text-secondary mb-0';
      empty.textContent = 'No announcements, events, or holidays recorded yet.';
      staffNoticesList.appendChild(empty);
      return;
    }

    const stack = document.createElement('div');
    stack.className = 'd-flex flex-column gap-2';

    items.forEach((item) => {
      const row = document.createElement('div');
      row.className =
        'ac-surface-card p-3 d-flex flex-wrap justify-content-between align-items-start gap-3';

      const info = document.createElement('div');
      info.className = 'flex-grow-1';

      const metaLine = document.createElement('div');
      metaLine.className = 'd-flex flex-wrap align-items-center gap-2 mb-1';
      const tag = document.createElement('span');
      const lightTagClass =
        item.category === 'holiday'
          ? 'ac-notice-tag-light-holiday'
          : item.category === 'event'
            ? 'ac-notice-tag-light-event'
            : 'ac-notice-tag-light-announcement';
      tag.className = `ac-notice-tag ${lightTagClass}`;
      tag.textContent = NOTICE_CATEGORY_LABEL[item.category];

      const metaText = document.createElement('span');
      metaText.className = 'ac-meta-line ac-tabular';
      metaText.textContent = `${formatNoticeDateShort(item.dateStr)} · ${item.refId} · ${
        item.active !== false ? 'Showing on Ticker' : 'Hidden'
      }`;
      metaLine.append(tag, metaText);

      const title = document.createElement('div');
      title.className = 'fw-bold small';
      title.textContent = item.title;

      info.append(metaLine, title);
      if (item.details) {
        const details = document.createElement('div');
        details.className = 'small text-secondary mt-1';
        details.textContent = item.details;
        info.appendChild(details);
      }

      const actions = document.createElement('div');
      actions.className = 'd-flex flex-wrap align-items-center gap-2';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'btn btn-sm ac-btn-outline text-nowrap';
      toggleBtn.textContent = item.active !== false ? 'Hide' : 'Show on Bar';
      toggleBtn.addEventListener('click', async () => {
        toggleBtn.disabled = true;
        try {
          const nextActive = item.active === false;
          const res = await authFetch(`api/admin/notices/${encodeURIComponent(item.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ active: nextActive }),
          });
          if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
            return;
          }
          if (res.ok) {
            const payload = (await res.json()) as {
              allNotices?: CampusNoticeItem[];
              publicNotices?: CampusNoticeItem[];
            };
            if (Array.isArray(payload.publicNotices)) {
              allPublicNotices = payload.publicNotices;
            }
            renderNoticeTicker();
            renderStaffNotices(payload.allNotices ?? items);
            showToast(nextActive ? `Published ${item.refId} to ticker.` : `Hidden ${item.refId}.`);
          }
        } finally {
          toggleBtn.disabled = false;
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-outline-danger text-nowrap';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        delBtn.disabled = true;
        try {
          const res = await authFetch(`api/admin/notices/${encodeURIComponent(item.id)}`, {
            method: 'DELETE',
          });
          if (res.status === 401) {
            staffToken = null;
            showStaffView('login');
            return;
          }
          if (res.ok) {
            const payload = (await res.json()) as {
              allNotices?: CampusNoticeItem[];
              publicNotices?: CampusNoticeItem[];
            };
            if (Array.isArray(payload.publicNotices)) {
              allPublicNotices = payload.publicNotices;
            }
            renderNoticeTicker();
            renderStaffNotices(payload.allNotices ?? []);
            showToast(`Removed notice ${item.refId}.`);
          }
        } finally {
          delBtn.disabled = false;
        }
      });

      actions.append(toggleBtn, delBtn);
      row.append(info, actions);
      stack.appendChild(row);
    });

    staffNoticesList.appendChild(stack);
  };

  staffNoticeForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (noticeFormError) noticeFormError.classList.add('d-none');

    if (!staffNoticeForm.checkValidity()) {
      staffNoticeForm.classList.add('was-validated');
      return;
    }

    const submitBtn = document.getElementById('noticeSubmitBtn') as HTMLButtonElement | null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Publishing...';
    }

    try {
      const category = (document.getElementById('noticeCategorySelect') as HTMLSelectElement).value;
      const dateStr = (document.getElementById('noticeDateInput') as HTMLInputElement).value;
      const title = (document.getElementById('noticeTitleInput') as HTMLInputElement).value.trim();
      const details = (document.getElementById('noticeDetailsInput') as HTMLInputElement).value.trim();

      const res = await authFetch('api/admin/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, dateStr, title, details }),
      });

      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }

      const payload = (await res.json().catch(() => ({}))) as {
        allNotices?: CampusNoticeItem[];
        publicNotices?: CampusNoticeItem[];
        error?: string;
      };

      if (!res.ok) {
        if (noticeFormError) {
          noticeFormError.textContent = payload.error || 'Could not publish notice.';
          noticeFormError.classList.remove('d-none');
        }
        return;
      }

      if (Array.isArray(payload.publicNotices)) {
        allPublicNotices = payload.publicNotices;
      }
      renderNoticeTicker();
      renderStaffNotices(payload.allNotices ?? []);

      staffNoticeForm.reset();
      if (noticeDateInput) noticeDateInput.value = todayIso;
      staffNoticeForm.classList.remove('was-validated');
      showToast('Published notice to the live announcement bar.');
    } catch {
      if (noticeFormError) {
        noticeFormError.textContent = 'Network error while saving notice.';
        noticeFormError.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Publish to Ticker';
      }
    }
  });

  // 8b-5. No-Code Backup Download, Restore & Passcode Update
  const downloadSiteBackupBtn = document.getElementById('downloadSiteBackupBtn') as HTMLButtonElement | null;
  const staffRestoreBackupForm = document.getElementById('staffRestoreBackupForm') as HTMLFormElement | null;
  const restoreBackupFileInput = document.getElementById('restoreBackupFileInput') as HTMLInputElement | null;
  const restoreBackupError = document.getElementById('restoreBackupError');
  const restoreBackupBtn = document.getElementById('restoreBackupBtn') as HTMLButtonElement | null;
  const staffChangePasscodeForm = document.getElementById('staffChangePasscodeForm') as HTMLFormElement | null;
  const currentPasscodeInput = document.getElementById('currentPasscodeInput') as HTMLInputElement | null;
  const newPasscodeInput = document.getElementById('newPasscodeInput') as HTMLInputElement | null;
  const changePasscodeMessage = document.getElementById('changePasscodeMessage');
  const changePasscodeBtn = document.getElementById('changePasscodeBtn') as HTMLButtonElement | null;

  downloadSiteBackupBtn?.addEventListener('click', async () => {
    if (!staffToken) return;
    downloadSiteBackupBtn.disabled = true;
    try {
      const res = await authFetch('api/admin/backup');
      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }
      if (!res.ok) {
        showToast('Could not prepare site backup.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `anils-commerce-backup-${todayIso}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Downloaded complete website backup.');
    } finally {
      downloadSiteBackupBtn.disabled = false;
    }
  });

  staffRestoreBackupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (restoreBackupError) restoreBackupError.classList.add('d-none');

    const file = restoreBackupFileInput?.files?.[0];
    if (!file) {
      if (restoreBackupError) {
        restoreBackupError.textContent = 'Please select a backup .json file first.';
        restoreBackupError.classList.remove('d-none');
      }
      return;
    }

    if (file.size > 60 * 1024 * 1024) {
      if (restoreBackupError) {
        restoreBackupError.textContent = 'Backup file is too large (max 60 MB).';
        restoreBackupError.classList.remove('d-none');
      }
      return;
    }

    if (restoreBackupBtn) {
      restoreBackupBtn.disabled = true;
      restoreBackupBtn.textContent = 'Restoring...';
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const res = await authFetch('api/admin/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        if (restoreBackupError) {
          restoreBackupError.textContent = data.error || 'Could not restore backup file.';
          restoreBackupError.classList.remove('d-none');
        }
        return;
      }

      staffRestoreBackupForm.reset();
      await Promise.all([
        loadStaffDashboard(),
        syncNoticesFromServer(),
        syncCatalogFromServer(),
        syncAnswerSheetsFromServer(),
        syncMonthlyToppersFromServer(),
        syncFeedbackFromServer(),
      ]);
      showToast('Website records restored from backup file.');
    } catch {
      if (restoreBackupError) {
        restoreBackupError.textContent = 'Invalid JSON backup file.';
        restoreBackupError.classList.remove('d-none');
      }
    } finally {
      if (restoreBackupBtn) {
        restoreBackupBtn.disabled = false;
        restoreBackupBtn.textContent = 'Restore Selected Backup';
      }
    }
  });

  staffChangePasscodeForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (changePasscodeMessage) {
      changePasscodeMessage.className = 'small d-none';
      changePasscodeMessage.textContent = '';
    }

    const currentPasscode = currentPasscodeInput?.value.trim() || '';
    const newPasscode = newPasscodeInput?.value.trim() || '';
    if (!currentPasscode || newPasscode.length < 6) {
      if (changePasscodeMessage) {
        changePasscodeMessage.className = 'small text-danger';
        changePasscodeMessage.textContent =
          'Enter your current passcode and a new passcode of at least 6 characters.';
      }
      return;
    }

    if (changePasscodeBtn) {
      changePasscodeBtn.disabled = true;
      changePasscodeBtn.textContent = 'Updating...';
    }

    try {
      const res = await authFetch('api/admin/change-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPasscode, newPasscode }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok) {
        if (changePasscodeMessage) {
          changePasscodeMessage.className = 'small text-danger';
          changePasscodeMessage.textContent = data.error || 'Could not update passcode.';
        }
        return;
      }

      if (data.token) {
        staffToken = data.token;
      }
      staffChangePasscodeForm.reset();
      if (changePasscodeMessage) {
        changePasscodeMessage.className = 'small text-success fw-medium';
        changePasscodeMessage.textContent = 'Staff passcode updated securely.';
      }
      showToast('Updated Counselor Portal passcode.');
    } catch {
      if (changePasscodeMessage) {
        changePasscodeMessage.className = 'small text-danger';
        changePasscodeMessage.textContent = 'Network error while updating passcode. Please try again.';
      }
    } finally {
      if (changePasscodeBtn) {
        changePasscodeBtn.disabled = false;
        changePasscodeBtn.textContent = 'Update Staff Passcode';
      }
    }
  });

  // 8c. Excel Transactions Ledger & Month-End Expense Tracking
  let allTransactions: TransactionItem[] = [];
  let allMonthlySummaries: MonthlyExpenseSummaryItem[] = [];
  let selectedFinanceMonth = todayIso.slice(0, 7);

  const financeMonthInput = document.getElementById('financeMonthInput') as HTMLInputElement | null;
  const exportMonthExcelBtn = document.getElementById('exportMonthExcelBtn');
  const exportAllExcelBtn = document.getElementById('exportAllExcelBtn');
  const staffTransactionForm = document.getElementById('staffTransactionForm') as HTMLFormElement | null;
  const txnTypeSelect = document.getElementById('txnTypeSelect') as HTMLSelectElement | null;
  const txnDateInput = document.getElementById('txnDateInput') as HTMLInputElement | null;
  const txnCategorySelect = document.getElementById('txnCategorySelect') as HTMLSelectElement | null;
  const txnFormError = document.getElementById('txnFormError');
  const txnFilterScope = document.getElementById('txnFilterScope') as HTMLSelectElement | null;
  const txnFilterType = document.getElementById('txnFilterType') as HTMLSelectElement | null;
  const staffMonthClosingForm = document.getElementById('staffMonthClosingForm') as HTMLFormElement | null;
  const monthClosingRemarksInput = document.getElementById('monthClosingRemarks') as HTMLTextAreaElement | null;
  const closeMonthBtn = document.getElementById('closeMonthBtn') as HTMLButtonElement | null;
  const reopenMonthBtn = document.getElementById('reopenMonthBtn') as HTMLButtonElement | null;

  if (financeMonthInput && !financeMonthInput.value) {
    financeMonthInput.value = selectedFinanceMonth;
  }
  if (txnDateInput && !txnDateInput.value) {
    txnDateInput.value = todayIso;
  }

  const populateTxnCategories = () => {
    if (!txnTypeSelect || !txnCategorySelect) return;
    const type = txnTypeSelect.value === 'income' ? 'income' : 'expense';
    const categories = TXN_CATEGORIES_BY_TYPE[type];
    txnCategorySelect.textContent = '';
    categories.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      txnCategorySelect.appendChild(opt);
    });
  };
  populateTxnCategories();
  txnTypeSelect?.addEventListener('change', populateTxnCategories);

  const downloadExcelWorkbook = async (monthFilter: string | 'all') => {
    if (!staffToken) return;
    const query = monthFilter === 'all' ? 'all' : monthFilter;
    try {
      const res = await authFetch(
        `api/admin/transactions/export.xlsx?month=${encodeURIComponent(query)}`
      );
      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }
      if (!res.ok) {
        showToast('Could not generate Excel file.');
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `anils-commerce-ledger-${query}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      showToast(`Exported Excel sheet (${query}).`);
    } catch {
      showToast('Failed to download Excel workbook.');
    }
  };

  exportMonthExcelBtn?.addEventListener('click', () => {
    void downloadExcelWorkbook(selectedFinanceMonth);
  });

  exportAllExcelBtn?.addEventListener('click', () => {
    void downloadExcelWorkbook('all');
  });

  const renderFinanceDashboard = () => {
    const summary = allMonthlySummaries.find((m) => m.monthKey === selectedFinanceMonth) ?? {
      monthKey: selectedFinanceMonth,
      monthLabel: formatMonthName(selectedFinanceMonth),
      totalIncome: 0,
      totalExpenses: 0,
      netBalance: 0,
      expenseRatioPct: 0,
      transactionCount: 0,
      incomeCount: 0,
      expenseCount: 0,
      topExpenseCategory: 'None recorded',
      expenseBreakdown: [],
      status: 'open' as const,
      remarks: '',
      closedAt: '',
    };

    const incomeEl = document.getElementById('financeMonthIncome');
    const expenseEl = document.getElementById('financeMonthExpense');
    const netEl = document.getElementById('financeMonthNet');
    const statusEl = document.getElementById('financeMonthStatus');
    const ratioEl = document.getElementById('financeMonthRatio');
    const breakdownMonthLabel = document.getElementById('financeBreakdownMonthLabel');
    const breakdownBox = document.getElementById('financeCategoryBreakdown');
    const closingMeta = document.getElementById('monthClosingMeta');
    const historyBody = document.getElementById('monthlyExpenseHistoryBody');
    const txnListEl = document.getElementById('staffTransactionsList');

    if (incomeEl) incomeEl.textContent = formatINR(summary.totalIncome);
    if (expenseEl) expenseEl.textContent = formatINR(summary.totalExpenses);
    if (netEl) {
      netEl.textContent = `${summary.netBalance < 0 ? '-' : ''}${formatINR(Math.abs(summary.netBalance))}`;
      netEl.classList.toggle('ac-txn-income', summary.netBalance >= 0);
      netEl.classList.toggle('ac-txn-expense', summary.netBalance < 0);
    }
    if (statusEl) {
      statusEl.textContent = '';
      const chip = document.createElement('span');
      chip.className = summary.status === 'closed' ? 'ac-status-chip-closed' : 'ac-status-chip-open';
      chip.textContent = summary.status === 'closed' ? 'Closed & Reconciled' : 'Open (In Progress)';
      statusEl.appendChild(chip);
    }
    if (ratioEl) {
      ratioEl.textContent = `${summary.expenseRatioPct.toFixed(1)}% expense ratio · ${summary.transactionCount} entries`;
    }
    if (breakdownMonthLabel) {
      breakdownMonthLabel.textContent = summary.monthLabel;
    }

    if (monthClosingRemarksInput) {
      monthClosingRemarksInput.value = summary.remarks || '';
    }
    if (closeMonthBtn) {
      closeMonthBtn.textContent =
        summary.status === 'closed' ? 'Update Closed Month Notes' : 'Close Month-End Expenses';
    }
    reopenMonthBtn?.classList.toggle('d-none', summary.status !== 'closed');
    if (closingMeta) {
      closingMeta.textContent = summary.closedAt
        ? `Last reconciled on ${new Date(summary.closedAt).toLocaleString('en-IN')}`
        : 'Not closed yet · Review monthly expenses at month-end and click Close.';
    }

    // Category Breakdown Bars
    if (breakdownBox) {
      breakdownBox.textContent = '';
      if (summary.expenseBreakdown.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'small text-secondary py-2';
        empty.textContent = `No expenses recorded for ${summary.monthLabel} yet.`;
        breakdownBox.appendChild(empty);
      } else {
        summary.expenseBreakdown.forEach((item) => {
          const wrap = document.createElement('div');
          const top = document.createElement('div');
          top.className = 'd-flex justify-content-between align-items-baseline small mb-1';
          const catSpan = document.createElement('span');
          catSpan.className = 'fw-medium text-dark';
          catSpan.textContent = `${item.category} (${item.count})`;
          const amtSpan = document.createElement('span');
          amtSpan.className = 'ac-tabular fw-semibold';
          amtSpan.textContent = `${formatINR(item.amount)} (${item.sharePct.toFixed(1)}%)`;
          top.append(catSpan, amtSpan);

          const meter = document.createElement('progress');
          meter.className = 'ac-expense-meter';
          meter.max = 100;
          meter.value = Math.min(100, Math.max(0, item.sharePct));
          wrap.append(top, meter);
          breakdownBox.appendChild(wrap);
        });
      }
    }

    // Month-by-Month Expense History Table
    if (historyBody) {
      historyBody.textContent = '';
      const rowsToRender =
        allMonthlySummaries.length > 0 ? allMonthlySummaries : [summary];

      rowsToRender.forEach((m) => {
        const tr = document.createElement('tr');
        if (m.monthKey === selectedFinanceMonth) {
          tr.className = 'table-active';
        }

        const tdMonth = document.createElement('td');
        const monthBtn = document.createElement('button');
        monthBtn.type = 'button';
        monthBtn.className = 'btn btn-link btn-sm p-0 fw-semibold text-decoration-none text-start';
        monthBtn.textContent = m.monthLabel;
        monthBtn.addEventListener('click', () => {
          selectedFinanceMonth = m.monthKey;
          if (financeMonthInput) financeMonthInput.value = m.monthKey;
          renderFinanceDashboard();
        });
        tdMonth.appendChild(monthBtn);

        const tdInc = document.createElement('td');
        tdInc.className = 'text-end ac-tabular ac-txn-income fw-medium';
        tdInc.textContent = formatINR(m.totalIncome);

        const tdExp = document.createElement('td');
        tdExp.className = 'text-end ac-tabular ac-txn-expense fw-medium';
        tdExp.textContent = formatINR(m.totalExpenses);

        const tdNet = document.createElement('td');
        tdNet.className = 'text-end ac-tabular fw-bold';
        tdNet.textContent = `${m.netBalance < 0 ? '-' : ''}${formatINR(Math.abs(m.netBalance))}`;

        const tdTop = document.createElement('td');
        tdTop.className = 'small text-secondary';
        tdTop.textContent = m.topExpenseCategory;

        const tdStat = document.createElement('td');
        const chip = document.createElement('span');
        chip.className = m.status === 'closed' ? 'ac-status-chip-closed' : 'ac-status-chip-open';
        chip.textContent = m.status === 'closed' ? 'Closed' : 'Open';
        tdStat.appendChild(chip);

        const tdExcel = document.createElement('td');
        tdExcel.className = 'text-end';
        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'btn btn-sm ac-btn-outline text-nowrap';
        dlBtn.textContent = '.xlsx';
        dlBtn.addEventListener('click', () => void downloadExcelWorkbook(m.monthKey));
        tdExcel.appendChild(dlBtn);

        tr.append(tdMonth, tdInc, tdExp, tdNet, tdTop, tdStat, tdExcel);
        historyBody.appendChild(tr);
      });
    }

    // Recorded Transactions List
    if (txnListEl) {
      const scope = txnFilterScope?.value === 'all' ? 'all' : 'month';
      const typeFilter = txnFilterType?.value || 'all';
      const filtered = allTransactions.filter((t) => {
        if (scope === 'month' && t.monthKey !== selectedFinanceMonth) return false;
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        return true;
      });

      if (filtered.length === 0) {
        renderEmptyPortalMessage(
          txnListEl,
          scope === 'month'
            ? `No transactions recorded in Excel for ${summary.monthLabel}.`
            : 'No transactions recorded yet.'
        );
        return;
      }

      txnListEl.textContent = '';
      const stack = document.createElement('div');
      stack.className = 'd-flex flex-column gap-2';

      filtered.forEach((txn) => {
        const row = document.createElement('div');
        row.className =
          'ac-calc-summary p-3 d-flex flex-wrap justify-content-between align-items-center gap-2';

        const left = document.createElement('div');
        const titleLine = document.createElement('div');
        titleLine.className = 'd-flex flex-wrap align-items-center gap-2';
        const refSpan = document.createElement('span');
        refSpan.className = 'ac-subject-index';
        refSpan.textContent = `${txn.refId} · ${txn.date}`;
        const partyStrong = document.createElement('strong');
        partyStrong.className = 'small';
        partyStrong.textContent = txn.partyName;
        const catSpan = document.createElement('span');
        catSpan.className = 'ac-meta-line';
        catSpan.textContent = `(${txn.category})`;
        titleLine.append(refSpan, partyStrong, catSpan);

        const metaLine = document.createElement('div');
        metaLine.className = 'ac-meta-line mt-1';
        const notesPart = txn.notes ? ` · ${txn.notes}` : '';
        metaLine.textContent = `${txn.course} · ${txn.paymentMode}${notesPart}`;
        left.append(titleLine, metaLine);

        const right = document.createElement('div');
        right.className = 'd-flex align-items-center gap-3';
        const amtSpan = document.createElement('span');
        amtSpan.className = `ac-tabular fw-bold ${
          txn.type === 'income' ? 'ac-txn-income' : 'ac-txn-expense'
        }`;
        amtSpan.textContent = `${txn.type === 'income' ? '+' : '-'}${formatINR(txn.amount)}`;

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm btn-outline-danger text-nowrap';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', async () => {
          delBtn.disabled = true;
          try {
            const res = await authFetch(`api/admin/transactions/${encodeURIComponent(txn.id)}`, {
              method: 'DELETE',
            });
            if (res.status === 401) {
              staffToken = null;
              showStaffView('login');
              return;
            }
            if (res.ok) {
              const payload = (await res.json()) as {
                transactions?: TransactionItem[];
                monthlySummaries?: MonthlyExpenseSummaryItem[];
              };
              allTransactions = payload.transactions ?? [];
              allMonthlySummaries = payload.monthlySummaries ?? [];
              renderFinanceDashboard();
              showToast(`Removed ${txn.refId} from Excel ledger.`);
            } else {
              showToast('Could not delete transaction.');
            }
          } catch {
            showToast('Network error while deleting transaction.');
          } finally {
            delBtn.disabled = false;
          }
        });

        right.append(amtSpan, delBtn);
        row.append(left, right);
        stack.appendChild(row);
      });

      txnListEl.appendChild(stack);
    }
  };

  financeMonthInput?.addEventListener('change', () => {
    if (/^\d{4}-\d{2}$/.test(financeMonthInput.value)) {
      selectedFinanceMonth = financeMonthInput.value;
      renderFinanceDashboard();
    }
  });
  txnFilterScope?.addEventListener('change', renderFinanceDashboard);
  txnFilterType?.addEventListener('change', renderFinanceDashboard);

  staffTransactionForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (txnFormError) txnFormError.classList.add('d-none');

    if (!staffTransactionForm.checkValidity()) {
      staffTransactionForm.classList.add('was-validated');
      return;
    }

    const type = (txnTypeSelect?.value === 'income' ? 'income' : 'expense') as 'income' | 'expense';
    const date = txnDateInput?.value || todayIso;
    const category = txnCategorySelect?.value || '';
    const amount = Number((document.getElementById('txnAmountInput') as HTMLInputElement).value);
    const partyName = (document.getElementById('txnPartyInput') as HTMLInputElement).value.trim();
    const course = (document.getElementById('txnCourseSelect') as HTMLSelectElement).value;
    const paymentMode = (document.getElementById('txnPaymentModeSelect') as HTMLSelectElement).value;
    const notes = (document.getElementById('txnNotesInput') as HTMLInputElement).value.trim();
    const submitBtn = document.getElementById('txnSubmitBtn') as HTMLButtonElement | null;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }

    try {
      const res = await authFetch('api/admin/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          date,
          category,
          partyName,
          course,
          paymentMode,
          amount,
          notes,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        transaction?: TransactionItem;
        transactions?: TransactionItem[];
        monthlySummaries?: MonthlyExpenseSummaryItem[];
        error?: string;
      };

      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }

      if (!res.ok) {
        if (txnFormError) {
          txnFormError.textContent = data.error || 'Could not record transaction.';
          txnFormError.classList.remove('d-none');
        }
        return;
      }

      allTransactions = data.transactions ?? [];
      allMonthlySummaries = data.monthlySummaries ?? [];
      selectedFinanceMonth = date.slice(0, 7);
      if (financeMonthInput) financeMonthInput.value = selectedFinanceMonth;

      staffTransactionForm.reset();
      if (txnTypeSelect) txnTypeSelect.value = type;
      populateTxnCategories();
      if (txnDateInput) txnDateInput.value = date;
      staffTransactionForm.classList.remove('was-validated');
      renderFinanceDashboard();
      showToast(
        `Recorded ${data.transaction?.refId || 'transaction'} (${formatINR(amount)}) to Excel sheet.`
      );
    } catch {
      if (txnFormError) {
        txnFormError.textContent = 'Network error while saving transaction.';
        txnFormError.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Record to Excel';
      }
    }
  });

  const saveMonthClosingStatus = async (status: 'open' | 'closed') => {
    const remarks = monthClosingRemarksInput?.value.trim() || '';
    if (closeMonthBtn) closeMonthBtn.disabled = true;
    if (reopenMonthBtn) reopenMonthBtn.disabled = true;
    try {
      const res = await authFetch('api/admin/monthly-closings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthKey: selectedFinanceMonth,
          status,
          remarks,
        }),
      });
      if (res.status === 401) {
        staffToken = null;
        showStaffView('login');
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as {
          monthlySummaries?: MonthlyExpenseSummaryItem[];
        };
        allMonthlySummaries = data.monthlySummaries ?? [];
        renderFinanceDashboard();
        showToast(
          status === 'closed'
            ? `Closed & tracked month-end expenses for ${formatMonthName(selectedFinanceMonth)}.`
            : `Reopened ${formatMonthName(selectedFinanceMonth)}.`
        );
      } else {
        showToast('Could not update month-end closing status.');
      }
    } catch {
      showToast('Network error while updating month-end status.');
    } finally {
      if (closeMonthBtn) closeMonthBtn.disabled = false;
      if (reopenMonthBtn) reopenMonthBtn.disabled = false;
    }
  };

  staffMonthClosingForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    void saveMonthClosingStatus('closed');
  });

  reopenMonthBtn?.addEventListener('click', () => {
    void saveMonthClosingStatus('open');
  });

  const loadStaffDashboard = async () => {
    const totalEl = document.getElementById('staffStatTotalInquiries');
    const newEl = document.getElementById('staffStatNewInquiries');
    const sheetsEl = document.getElementById('staffStatAnswerSheets');
    const feedbackStatEl = document.getElementById('staffStatTotalFeedback');

    let serverInquiries: AdmissionInquiryRecord[] = [];
    let cloudInquiries: AdmissionInquiryRecord[] = [];

    if (staffToken) {
      const res = await authFetch('api/admin/submissions');
      if (res.status === 401) {
        staffToken = null;
        if (!cloudUser) {
          showStaffView('login');
          return;
        }
      } else if (res.ok) {
        const data = (await res.json()) as {
          inquiries: AdmissionInquiryRecord[];
          batches: BatchSchedule[];
          answerSheets?: AnswerSheetItem[];
          transactions?: TransactionItem[];
          monthlySummaries?: MonthlyExpenseSummaryItem[];
          monthlyTopperSummaries?: MonthlyTopperSummaryItem[];
          feedback?: StudentFeedbackItem[];
          notices?: CampusNoticeItem[];
          stats: {
            totalInquiries: number;
            newInquiries: number;
            enrolledInquiries: number;
            totalAnswerSheets?: number;
            totalTransactions?: number;
            totalFeedback?: number;
            totalNotices?: number;
          };
        };

        serverInquiries = (data.inquiries ?? []).map((inq) => ({
          ...inq,
          storageSource: 'server' as const,
        }));

        if (sheetsEl) sheetsEl.textContent = String(data.stats.totalAnswerSheets ?? data.answerSheets?.length ?? 0);
        if (feedbackStatEl) feedbackStatEl.textContent = String(data.stats.totalFeedback ?? data.feedback?.length ?? 0);

        allTransactions = data.transactions ?? [];
        allMonthlySummaries = data.monthlySummaries ?? [];
        if (Array.isArray(data.monthlyTopperSummaries) && data.monthlyTopperSummaries.length > 0) {
          allMonthlyTopperSummaries = data.monthlyTopperSummaries;
        }

        renderStaffAnswerSheets(data.answerSheets ?? []);
        renderStaffToppersPane();
        renderStaffBatches(data.batches);
        renderStaffFeedback(data.feedback ?? []);
        renderStaffNotices(data.notices ?? []);
        renderFinanceDashboard();
        renderMonthlyToppersSection();
      }
    }

    if (cloudUser) {
      try {
        cloudInquiries = await listCloudInquiriesFromFirestore();
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
          const deniedEmail = cloudUser.email || 'this account';
          await signOutCounselorGoogle().catch(() => undefined);
          cloudUser = null;
          if (staffGoogleLoginError) {
            staffGoogleLoginError.textContent = `Access denied for ${deniedEmail}. Please sign in with samantaray.akhilesh@gmail.com.`;
            staffGoogleLoginError.classList.remove('d-none');
          }
          if (!staffToken) {
            showStaffView(isExpressBackendOnline ? 'login' : 'static');
            return;
          }
        }
      }
    }

    if (!staffToken && !cloudUser) {
      showStaffView(isExpressBackendOnline ? 'login' : 'static');
      return;
    }

    const serverRefSet = new Set(serverInquiries.map((s) => s.refId));
    const mergedInquiries = [
      ...serverInquiries,
      ...cloudInquiries.filter((c) => !serverRefSet.has(c.refId)),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (totalEl) totalEl.textContent = String(mergedInquiries.length);
    if (newEl) newEl.textContent = String(mergedInquiries.filter((i) => i.status === 'new').length);

    if (!staffToken && activeStaffTab !== 'inquiries' && activeStaffTab !== 'access') {
      setActiveStaffTab('inquiries');
    }
    if (!staffToken) {
      if (sheetsEl) sheetsEl.textContent = String(allAnswerSheets.length);
      if (feedbackStatEl) feedbackStatEl.textContent = String(allPublicFeedback.length);
    }

    renderStaffInquiries(mergedInquiries);
    renderStaffAccessPane();
    showStaffView('dashboard');
  };

  staffModalEl?.addEventListener('show.bs.modal', async () => {
    staffSetupError?.classList.add('d-none');
    staffLoginError?.classList.add('d-none');
    staffGoogleLoginError?.classList.add('d-none');

    try {
      const res = await fetch('/api/admin/auth-status');
      if (res.ok) {
        isExpressBackendOnline = true;
        const data = (await res.json()) as { configured?: boolean };
        if (staffToken || cloudUser) {
          await loadStaffDashboard();
          return;
        }
        showStaffView(data.configured ? 'login' : 'setup');
        return;
      }
      isExpressBackendOnline = false;
    } catch {
      isExpressBackendOnline = false;
    }

    if (cloudUser) {
      await loadStaffDashboard();
      return;
    }
    showStaffView('static');
  });

  staffGoogleLoginBtn?.addEventListener('click', async () => {
    if (staffGoogleLoginError) staffGoogleLoginError.classList.add('d-none');
    staffGoogleLoginBtn.disabled = true;
    const prevHtml = staffGoogleLoginBtn.innerHTML;
    staffGoogleLoginBtn.textContent = 'Signing in with Google...';
    try {
      cloudUser = await signInCounselorWithGoogle();
      await loadStaffDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (staffGoogleLoginError) {
        staffGoogleLoginError.textContent = msg.includes('unauthorized-domain')
          ? `Add ${window.location.hostname} under Firebase Console -> Authentication -> Settings -> Authorized domains to enable Google sign-in on this URL.`
          : 'Google sign-in was cancelled or blocked. Please try again.';
        staffGoogleLoginError.classList.remove('d-none');
      }
    } finally {
      staffGoogleLoginBtn.disabled = false;
      staffGoogleLoginBtn.innerHTML = prevHtml;
    }
  });

  staffSetupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const passcode = staffSetupPasscode?.value.trim() || '';
    if (staffSetupError) staffSetupError.classList.add('d-none');

    const submitBtn = staffSetupForm.querySelector('button[type="submit"]') as HTMLButtonElement | null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving Passcode...';
    }

    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        if (staffSetupError) {
          staffSetupError.textContent = data.error || 'Could not save passcode.';
          staffSetupError.classList.remove('d-none');
        }
        return;
      }
      staffToken = data.token;
      if (staffSetupPasscode) staffSetupPasscode.value = '';
      showToast('Counselor passcode configured.');
      await loadStaffDashboard();
    } catch {
      if (staffSetupError) {
        staffSetupError.textContent = 'Unable to reach server right now. Please try again.';
        staffSetupError.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Passcode & Open Portal';
      }
    }
  });

  staffLoginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const passcode = staffLoginPasscode?.value.trim() || '';
    if (staffLoginError) staffLoginError.classList.add('d-none');

    const submitBtn = staffLoginForm.querySelector('button[type="submit"]') as HTMLButtonElement | null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing In...';
    }

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        if (staffLoginError) {
          staffLoginError.textContent = data.error || 'Invalid passcode.';
          staffLoginError.classList.remove('d-none');
        }
        return;
      }
      staffToken = data.token;
      if (staffLoginPasscode) staffLoginPasscode.value = '';
      await loadStaffDashboard();
    } catch {
      if (staffLoginError) {
        staffLoginError.textContent = 'Unable to reach server right now. Please try again.';
        staffLoginError.classList.remove('d-none');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In with Passcode';
      }
    }
  });

  staffRefreshBtn?.addEventListener('click', () => {
    void loadStaffDashboard();
  });

  staffSignOutBtn?.addEventListener('click', async () => {
    staffToken = null;
    if (cloudUser) {
      await signOutCounselorGoogle().catch(() => undefined);
      cloudUser = null;
    }
    showStaffView(isExpressBackendOnline ? 'login' : 'static');
    showToast('Signed out of Counselor Portal.');
  });

  // 9. Collapse mobile navbar on any anchor/CTA link click
  const navbarCollapse = document.getElementById('navbarContent');
  if (navbarCollapse) {
    const bsCollapse = bootstrap.Collapse.getOrCreateInstance(navbarCollapse, { toggle: false });
    navbarCollapse.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        if (window.innerWidth < 992) {
          bsCollapse.hide();
        }
      });
    });
  }

  // 10. Scroll Progress, Navbar Elevation, Scroll Reveals & Count-Up Metrics
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headerEl = document.querySelector<HTMLElement>('.ac-navbar');
  const scrollProgressEl = document.getElementById('acScrollProgress');

  let scrollTicking = false;
  const syncScrollEffects = () => {
    scrollTicking = false;
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    headerEl?.classList.toggle('is-scrolled', scrollTop > 14);
    if (scrollProgressEl) {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      scrollProgressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(syncScrollEffects);
      }
    },
    { passive: true }
  );
  syncScrollEffects();

  const revealNodes = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealNodes.forEach((el) => el.classList.add('is-revealed'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          const delayMs = Number(target.dataset.revealDelay || '0');
          if (delayMs > 0) {
            window.setTimeout(() => target.classList.add('is-revealed'), delayMs);
          } else {
            target.classList.add('is-revealed');
          }
          revealObserver.unobserve(target);
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 40px 0px' }
    );
    revealNodes.forEach((el) => revealObserver.observe(el));
  }

  const countNodes = document.querySelectorAll<HTMLElement>('[data-count-target]');
  const animateCountValue = (el: HTMLElement) => {
    const targetVal = Number(el.dataset.countTarget);
    if (!Number.isFinite(targetVal)) return;
    const decimals = Number(el.dataset.countDecimals || '0');
    const prefix = el.dataset.countPrefix || '';
    const suffix = el.dataset.countSuffix || '';
    const padLength = Number(el.dataset.countPad || '0');
    const duration = 1100;
    const startTime = performance.now();

    const formatNumber = (val: number) => {
      const fixed = decimals > 0 ? val.toFixed(decimals) : String(Math.round(val));
      const padded = padLength > 0 && decimals === 0 ? fixed.padStart(padLength, '0') : fixed;
      return `${prefix}${padded}${suffix}`;
    };

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatNumber(targetVal * eased);
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = formatNumber(targetVal);
      }
    };

    window.requestAnimationFrame(tick);
  };

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          animateCountValue(el);
          countObserver.unobserve(el);
        });
      },
      { threshold: 0.35 }
    );
    countNodes.forEach((el) => countObserver.observe(el));
  }

  // Keep footer copyright year automatically up to date for long-term use
  const footerYearEl = document.getElementById('footerCopyrightYear');
  if (footerYearEl) {
    const currentYear = new Date().getFullYear();
    footerYearEl.textContent = currentYear > 2026 ? `2026–${currentYear}` : '2026';
  }

  // Initial Renders & Live Backend Sync
  renderNoticeTicker();
  renderSubjects();
  renderPathway('ca');
  renderBatches();
  renderEvaluatedAnswerSheets();
  renderMonthlyToppersSection();
  renderPublicFeedbackWall();
  updateFeeCalculator();
  updateInquiryFeeAndMarks();
  void syncNoticesFromServer();
  void syncCatalogFromServer();
  void syncAnswerSheetsFromServer();
  void syncMonthlyToppersFromServer();
  void syncFeedbackFromServer();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAnilsCommerceApp);
} else {
  initAnilsCommerceApp();
}
