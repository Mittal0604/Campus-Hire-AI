export const DEMO_USERS = {
  student: {
    id: 'stu_demo_101',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@campushire.edu',
    role: 'student',
  },
  admin: {
    id: 'adm_demo_001',
    name: 'Dr. Meera Nair (T&P)',
    email: 'placement.cell@campushire.edu',
    role: 'admin',
  },
};

export const INITIAL_JOB_ROLES = [
  {
    id: 'job_01',
    title: 'Software Development Engineer I',
    company: 'Razorpay',
    location: 'Bengaluru (Hybrid)',
    ctc: '14 LPA',
    experienceLevel: 'Fresher / 0-1 yrs',
    description:
      'Build resilient payment APIs and merchant dashboards using Node.js, React, MongoDB/PostgreSQL, and distributed queues.',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'REST APIs', 'MongoDB', 'Data Structures'],
    isActive: true,
    applicantsCount: 64,
    createdAt: '2026-12-16T09:30:00.000Z',
  },
  {
    id: 'job_02',
    title: 'Full Stack MERN Trainee',
    company: 'BrowserStack',
    location: 'Mumbai / Remote',
    ctc: '12 LPA',
    experienceLevel: 'Fresher (2027 Batch)',
    description:
      'Work with product engineering teams to build test observability tools, high-throughput Express services, and Tailwind UIs.',
    requiredSkills: ['React', 'Express', 'MongoDB', 'Tailwind CSS', 'Git', 'TypeScript'],
    isActive: true,
    applicantsCount: 51,
    createdAt: '2026-12-15T14:15:00.000Z',
  },
  {
    id: 'job_03',
    title: 'Backend Engineer — Campus Hire',
    company: 'Zomato',
    location: 'Gurugram',
    ctc: '16 LPA',
    experienceLevel: 'Fresher / MCA & B.Tech',
    description:
      'Design low-latency order tracking services, optimize database indexing, and implement JWT-secured microservices.',
    requiredSkills: ['Node.js', 'SQL', 'MongoDB', 'System Design', 'Redis', 'Docker'],
    isActive: true,
    applicantsCount: 82,
    createdAt: '2026-12-14T11:00:00.000Z',
  },
  {
    id: 'job_04',
    title: 'Systems Engineer — Digital',
    company: 'TCS Digital',
    location: 'Pune / Hyderabad',
    ctc: '7.5 LPA',
    experienceLevel: 'Fresher',
    description:
      'Develop enterprise cloud-native web applications with modern JavaScript, Java/Node APIs, and automated testing.',
    requiredSkills: ['JavaScript', 'HTML/CSS', 'SQL', 'Node.js', 'Problem Solving', 'Git'],
    isActive: true,
    applicantsCount: 145,
    createdAt: '2026-12-13T08:00:00.000Z',
  },
  {
    id: 'job_05',
    title: 'Frontend UI Engineer',
    company: 'Freshworks',
    location: 'Chennai',
    ctc: '11 LPA',
    experienceLevel: 'Fresher / 0-1 yrs',
    description:
      'Craft accessible, responsive SaaS interfaces in React with strict WCAG compliance and clean state management.',
    requiredSkills: ['React', 'Tailwind CSS', 'Accessibility', 'JavaScript', 'REST APIs'],
    isActive: true,
    applicantsCount: 47,
    createdAt: '2026-12-12T16:45:00.000Z',
  },
  {
    id: 'job_06',
    title: 'Associate Cloud & DevOps Engineer',
    company: 'Atlassian',
    location: 'Bengaluru',
    ctc: '18 LPA',
    experienceLevel: 'Fresher',
    description:
      'Automate CI/CD workflows, monitor containerized workloads, and harden production infrastructure.',
    requiredSkills: ['Docker', 'Linux', 'CI/CD', 'AWS', 'Node.js', 'Git'],
    isActive: true,
    applicantsCount: 39,
    createdAt: '2026-12-11T10:20:00.000Z',
  },
  {
    id: 'job_07',
    title: 'Specialist Programmer',
    company: 'Infosys',
    location: 'Mysuru / Bengaluru',
    ctc: '9.5 LPA',
    experienceLevel: 'Fresher',
    description:
      'Build scalable full-stack platforms with clean architecture, database modeling, and agile delivery.',
    requiredSkills: ['Data Structures', 'React', 'Node.js', 'MongoDB', 'SQL'],
    isActive: true,
    applicantsCount: 112,
    createdAt: '2026-12-10T12:10:00.000Z',
  },
  {
    id: 'job_08',
    title: 'Junior QA Automation Engineer',
    company: 'Flipkart',
    location: 'Bengaluru',
    ctc: '10 LPA',
    experienceLevel: 'Fresher',
    description:
      'Write end-to-end API and browser automation suites for checkout and catalog microservices.',
    requiredSkills: ['JavaScript', 'REST APIs', 'Git', 'Testing', 'SQL'],
    isActive: false,
    applicantsCount: 28,
    createdAt: '2026-12-08T09:00:00.000Z',
  },
];

export const INITIAL_RESUME_SCANS = [
  {
    id: 'scan_01',
    jobRoleId: 'job_01',
    jobTitle: 'Software Development Engineer I',
    company: 'Razorpay',
    fileName: 'Aarav_Sharma_SDE_Resume.pdf',
    heuristicScore: 82,
    matchedSkills: ['JavaScript', 'React', 'Node.js', 'REST APIs', 'MongoDB'],
    missingSkills: ['Data Structures'],
    feedback:
      'Strong MERN project evidence with Express APIs and MongoDB schemas. Add quantifiable latency/throughput metrics and highlight DSA problem-solving achievements.',
    createdAt: '2026-12-17T11:20:00.000Z',
  },
  {
    id: 'scan_02',
    jobRoleId: 'job_03',
    jobTitle: 'Backend Engineer — Campus Hire',
    company: 'Zomato',
    fileName: 'Aarav_Sharma_Backend.pdf',
    heuristicScore: 68,
    matchedSkills: ['Node.js', 'SQL', 'MongoDB', 'System Design'],
    missingSkills: ['Redis', 'Docker'],
    feedback:
      'Solid database fundamentals and Node.js backend projects. Including caching (Redis) or containerization (Docker) experience will strengthen readiness for this JD.',
    createdAt: '2026-12-15T17:05:00.000Z',
  },
  {
    id: 'scan_03',
    jobRoleId: 'job_05',
    jobTitle: 'Frontend UI Engineer',
    company: 'Freshworks',
    fileName: 'Aarav_Sharma_Frontend.pdf',
    heuristicScore: 76,
    matchedSkills: ['React', 'Tailwind CSS', 'JavaScript', 'REST APIs'],
    missingSkills: ['Accessibility'],
    feedback:
      'Good React component architecture and Tailwind styling. Explicitly mention ARIA attributes, keyboard navigation, and WCAG testing in your project bullets.',
    createdAt: '2026-12-13T15:40:00.000Z',
  },
];

export const MOCK_INTERVIEW_QUESTIONS = {
  job_01: [
    'Walk me through how you structure a RESTful Express API with Mongoose validation and centralized error handling.',
    'How do you decide when to embed documents versus reference another collection in MongoDB?',
    'Explain how React re-renders work and how you prevent unnecessary state updates in a searchable, paginated table.',
    'How would you secure an authentication flow using httpOnly cookies and prevent CSRF or XSS token theft?',
    'Describe a challenging bug you fixed in a full-stack project and how you verified the fix.',
  ],
  default: [
    'Introduce your strongest full-stack or backend project and explain the architecture choices you made.',
    'How do you design database schemas and indexes to keep common queries fast as data grows?',
    'Explain how you handle authentication, role-based authorization, and input validation on the server.',
    'How do you manage loading, empty, and error states cleanly in a modern React frontend?',
    'If an API endpoint suddenly slows down in production, what steps do you take to diagnose and resolve it?',
  ],
};

export const INITIAL_BATCH_ANALYTICS = {
  totalStudents: 184,
  totalScans: 412,
  averageHeuristicScore: 74,
  activeJobRoles: 7,
  placedOrInterviewReadyPct: 68,
  topMissingSkills: [
    { skill: 'System Design', missingCount: 98, percentage: 53 },
    { skill: 'Docker', missingCount: 84, percentage: 46 },
    { skill: 'TypeScript', missingCount: 72, percentage: 39 },
    { skill: 'Accessibility (WCAG)', missingCount: 63, percentage: 34 },
    { skill: 'Redis Caching', missingCount: 57, percentage: 31 },
  ],
  readinessBands: [
    { label: 'Ready (80–100%)', count: 64, colorClass: 'bg-emerald-500' },
    { label: 'Developing (60–79%)', count: 81, colorClass: 'bg-indigo-500' },
    { label: 'Needs Support (<60%)', count: 39, colorClass: 'bg-amber-500' },
  ],
};
