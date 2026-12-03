import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './index.css';
import * as bootstrap from 'bootstrap';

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
  course: string;
  level: string;
  startDate: string;
  timing: string;
  mode: 'Classroom' | 'Live Online';
  seatsLeft: number;
}

const SUBJECTS: CommerceSubject[] = [
  {
    id: 'fin-acc',
    title: 'Financial & Corporate Accounting',
    tracks: ['ca', 'cma', 'boards', 'bcom'],
    trackLabel: 'Class XI–XII · B.Com · CA · CMA',
    faculty: 'Dr. B. Harish Prasad Rao',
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
    faculty: 'Dr. B. Harish Prasad Rao',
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
    faculty: 'Dr. B. Harish Prasad Rao',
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
    faculty: 'Dr. B. Harish Prasad Rao',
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
    mode: 'Live Online',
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
    mode: 'Live Online',
    seatsLeft: 22,
  },
  {
    course: 'B.Com (Hons) Sem Pack',
    level: 'University Exam Prep',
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
  'bcom-hons': {
    label: 'B.Com (Hons/Prog)',
    classroom: 12000,
    online: 12000,
    installments: 'Semester-wise payment available · Past paper bank included',
  },
};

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

function initAnilsCommerceApp(): void {
  // Bootstrap component instances
  const offcanvasEl = document.getElementById('syllabusOffcanvas');
  const modalEl = document.getElementById('demoBookingModal');
  const toastEl = document.getElementById('acToast');

  const syllabusOffcanvas = offcanvasEl ? new bootstrap.Offcanvas(offcanvasEl) : null;
  const demoModal = modalEl ? new bootstrap.Modal(modalEl) : null;
  const toastInstance = toastEl ? new bootstrap.Toast(toastEl, { delay: 4000 }) : null;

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
        const modalSelect = document.getElementById('modalCourseSelect') as HTMLSelectElement | null;
        if (modalSelect && subject.tracks.includes('ca')) {
          modalSelect.value = 'CA Intermediate';
        } else if (modalSelect && subject.tracks.includes('cma')) {
          modalSelect.value = 'CMA Intermediate';
        }
        demoModal?.show();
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
      col.className = 'col-md-6 col-lg-4';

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
      col.className = 'col-12';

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

  // 3. Batch Schedule Table & Filter
  let activeBatchMode: 'all' | 'Classroom' | 'Live Online' = 'all';
  const batchesTableBody = document.getElementById('batchesTableBody');

  const renderBatches = () => {
    if (!batchesTableBody) return;
    batchesTableBody.innerHTML = '';

    const filtered = BATCHES.filter(
      (b) => activeBatchMode === 'all' || b.mode === activeBatchMode
    );

    filtered.forEach((batch) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <div class="fw-semibold">${batch.course}</div>
          <div class="ac-meta-line">${batch.level} · <span class="ac-tabular">${batch.seatsLeft} seats left</span></div>
        </td>
        <td class="ac-tabular text-nowrap">${batch.startDate}</td>
        <td class="ac-tabular text-nowrap">${batch.timing}</td>
        <td class="text-nowrap">${batch.mode}</td>
        <td class="text-end">
          <button type="button" class="btn btn-sm ac-btn-outline text-nowrap ac-reserve-btn">
            Reserve
          </button>
        </td>
      `;

      const reserveBtn = tr.querySelector('.ac-reserve-btn');
      reserveBtn?.addEventListener('click', () => {
        const modalSelect = document.getElementById('modalCourseSelect') as HTMLSelectElement | null;
        const modalMode = document.getElementById('modalModeSelect') as HTMLSelectElement | null;
        if (modalSelect) {
          const match = Array.from(modalSelect.options).find((opt) =>
            batch.course.includes(opt.value)
          );
          if (match) modalSelect.value = match.value;
        }
        if (modalMode) {
          modalMode.value = batch.mode === 'Classroom' ? 'Offline Classroom' : 'Live Interactive Online';
        }
        demoModal?.show();
      });

      batchesTableBody.appendChild(tr);
    });
  };

  document.querySelectorAll<HTMLButtonElement>('[data-batch-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-batch-mode]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeBatchMode = (btn.dataset.batchMode as typeof activeBatchMode) || 'all';
      renderBatches();
    });
  });

  // 4. Course Fee Estimator
  const CLASS_12_CRASH_COURSE_FEE = 2000;
  const calcCourseSelect = document.getElementById('calcCourseSelect') as HTMLSelectElement | null;
  const calcModeSelect = document.getElementById('calcModeSelect') as HTMLSelectElement | null;
  const calcCrashCourseGroup = document.getElementById('calcCrashCourseGroup');
  const calcCrashCourseCheck = document.getElementById('calcCrashCourseCheck') as HTMLInputElement | null;
  const calcCrashCourseRow = document.getElementById('calcCrashCourseRow');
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

    if (calcBaseFee) calcBaseFee.textContent = formatINR(baseTuition);
    if (calcFinalFee) calcFinalFee.textContent = formatINR(totalTuition);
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
      const match = Array.from(inquiryProgram.options).find((o) =>
        o.value.includes(entry.label)
      );
      if (match) inquiryProgram.value = match.value;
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
      inquiryNotes.value = `Interested in ${entry.label} via ${modeText}. Course fee: ${calcFinalFee.textContent}${crashNote}.`;
    }

    updateInquiryFeeAndMarks();
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    showToast(`Applied ${entry.label} fee details to the admission inquiry form.`);
  });

  // 5. Modal Preselect Handler
  modalEl?.addEventListener('show.bs.modal', (event) => {
    const trigger = (event as unknown as { relatedTarget?: HTMLElement }).relatedTarget;
    const preselect = trigger?.getAttribute('data-preselect-course');
    const modalSelect = document.getElementById('modalCourseSelect') as HTMLSelectElement | null;
    if (preselect && modalSelect) {
      modalSelect.value = preselect;
    }
  });

  // 6. Demo Modal Form Validation & Submission
  const demoModalForm = document.getElementById('demoModalForm') as HTMLFormElement | null;
  demoModalForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!demoModalForm.checkValidity()) {
      demoModalForm.classList.add('was-validated');
      return;
    }

    const nameInput = document.getElementById('modalStudentName') as HTMLInputElement | null;
    const courseInput = document.getElementById('modalCourseSelect') as HTMLSelectElement | null;
    const name = nameInput?.value.trim() || 'Student';
    const course = courseInput?.value || 'Commerce';

    demoModal?.hide();
    demoModalForm.reset();
    demoModalForm.classList.remove('was-validated');
    showToast(`Demo seat reserved for ${name} (${course}). Counselor will confirm timing via WhatsApp.`);
  });

  // 7. Contact Inquiry Form: Dynamic 12th Marks, Live Fee Structure & Validation
  const contactInquiryForm = document.getElementById('contactInquiryForm') as HTMLFormElement | null;
  const inquiryAlert = document.getElementById('inquiryConfirmationAlert');
  const inquiryAlertText = document.getElementById('inquiryConfirmationText');
  const inquiryProgramEl = document.getElementById('inquiryProgram') as HTMLSelectElement | null;
  const inquiryModeEl = document.getElementById('inquiryMode') as HTMLSelectElement | null;
  const inquiryMarks10El = document.getElementById('inquiryMarks10') as HTMLInputElement | null;
  const inquiryMarks12El = document.getElementById('inquiryMarks12') as HTMLInputElement | null;
  const inquiryMarks12Group = document.getElementById('inquiryMarks12Group');
  const inquiryCrashCourseGroup = document.getElementById('inquiryCrashCourseGroup');
  const inquiryCrashCourseCheck = document.getElementById('inquiryCrashCourseCheck') as HTMLInputElement | null;
  const inquiryFeePreview = document.getElementById('inquiryFeePreview');

  const updateInquiryFeeAndMarks = () => {
    const program = inquiryProgramEl?.value || '';
    const isSchoolLevel = program === 'Class XI Commerce' || program === 'Class XII Commerce';
    const isClass12 = program === 'Class XII Commerce';
    const isCaOrCma = program.startsWith('CA ') || program.startsWith('CMA ');

    if (inquiryMarks12Group && inquiryMarks12El) {
      if (isSchoolLevel) {
        inquiryMarks12Group.classList.add('d-none');
        inquiryMarks12El.required = false;
        inquiryMarks12El.value = '';
      } else {
        inquiryMarks12Group.classList.remove('d-none');
        inquiryMarks12El.required = isCaOrCma;
      }
    }

    inquiryCrashCourseGroup?.classList.toggle('d-none', !isClass12);

    if (!inquiryFeePreview) return;

    const feeEntry = program ? findFeeEntryByProgramName(program) : undefined;
    if (!feeEntry) {
      inquiryFeePreview.innerHTML = `
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <span class="fw-bold small">Course Fees Structure Overview</span>
          <span class="ac-meta-line">Select a Target Program above for exact tuition fees</span>
        </div>
        <div class="row g-2 small">
          <div class="col-sm-6 d-flex justify-content-between border-bottom py-1">
            <span class="text-secondary">Class XI Commerce</span>
            <span class="ac-tabular fw-semibold">₹9,600</span>
          </div>
          <div class="col-sm-6 d-flex justify-content-between border-bottom py-1">
            <span class="text-secondary">Class XII (+₹2,000 Crash Course)</span>
            <span class="ac-tabular fw-semibold">₹9,600 / ₹11,600</span>
          </div>
          <div class="col-sm-6 d-flex justify-content-between py-1">
            <span class="text-secondary">CA (Found. / Inter / Final)</span>
            <span class="ac-tabular fw-semibold">₹6,650 – ₹20,000</span>
          </div>
          <div class="col-sm-6 d-flex justify-content-between py-1">
            <span class="text-secondary">CMA (Found. / Inter / Final)</span>
            <span class="ac-tabular fw-semibold">₹6,650 – ₹20,000</span>
          </div>
        </div>
        <div class="ac-meta-line mt-2">Class XII Crash Course (₹2,000 extra) includes all revision &amp; PYQs · B.Com (Hons): ₹12,000</div>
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

  inquiryProgramEl?.addEventListener('change', updateInquiryFeeAndMarks);
  inquiryModeEl?.addEventListener('change', updateInquiryFeeAndMarks);
  inquiryCrashCourseCheck?.addEventListener('change', updateInquiryFeeAndMarks);

  contactInquiryForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    updateInquiryFeeAndMarks();
    if (!contactInquiryForm.checkValidity()) {
      contactInquiryForm.classList.add('was-validated');
      return;
    }

    const name = (document.getElementById('inquiryName') as HTMLInputElement).value.trim();
    const school = (document.getElementById('inquirySchool') as HTMLInputElement).value.trim();
    const parentPhone = (document.getElementById('inquiryParentPhone') as HTMLInputElement).value.trim();
    const marks10 = (document.getElementById('inquiryMarks10') as HTMLInputElement).value.trim();
    const marks12 = (document.getElementById('inquiryMarks12') as HTMLInputElement).value.trim();
    const program = inquiryProgramEl?.value || '';
    const refId = `AC-${Math.floor(10000 + Math.random() * 90000)}`;

    const marksSummary = marks12 ? `10th: ${marks10}%, 12th: ${marks12}` : `10th: ${marks10}%`;

    if (inquiryAlert && inquiryAlertText) {
      inquiryAlertText.textContent = `Thank you, ${name} (${school} · ${marksSummary}). Your inquiry for ${program} is logged under reference ${refId}. Our counselor will reach out to you and your parent (${parentPhone}) during counseling hours.`;
      inquiryAlert.classList.remove('d-none');
    }

    contactInquiryForm.reset();
    contactInquiryForm.classList.remove('was-validated');
    updateInquiryFeeAndMarks();
    showToast(`Admission inquiry ${refId} submitted.`);
  });

  // 8. Collapse mobile navbar on link click
  const navbarCollapse = document.getElementById('navbarContent');
  if (navbarCollapse) {
    const bsCollapse = bootstrap.Collapse.getOrCreateInstance(navbarCollapse, { toggle: false });
    navbarCollapse.querySelectorAll('a.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        if (window.innerWidth < 992) {
          bsCollapse.hide();
        }
      });
    });
  }

  // Initial Renders
  renderSubjects();
  renderPathway('ca');
  renderBatches();
  updateFeeCalculator();
  updateInquiryFeeAndMarks();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAnilsCommerceApp);
} else {
  initAnilsCommerceApp();
}
