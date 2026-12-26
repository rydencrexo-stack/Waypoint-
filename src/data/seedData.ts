// Static reference taxonomies and verified technical assessment question banks ONLY.
// Zero dummy users, businesses, projects, applications, payments, messages, or analytics exist here.

export const HERO_IMAGE = '/src/assets/images/hero_studio_dark_1798275273777.jpg';
export const BUSINESS_WORKSPACE_IMAGE = '/src/assets/images/business_workspace_dark_1798275275705.jpg';

export const POPULAR_COLLEGES = [
  'Indian Institute of Technology Bombay',
  'Indian Institute of Technology Delhi',
  'Indian Institute of Technology Madras',
  'Indian Institute of Technology Bangalore (IISc)',
  'National Institute of Technology Trichy',
  'National Institute of Technology Surathkal',
  'BITS Pilani',
  'Delhi Technological University',
  'Vellore Institute of Technology',
  'SRM Institute of Science and Technology',
  'National Institute of Design Ahmedabad',
  'Srishti Manipal Institute of Art, Design & Technology',
  'St. Xavier’s College Mumbai',
  'Shri Ram College of Commerce (SRCC)',
  'IIM Indore (IPM)',
  'Ashoka University',
  'IIIT Hyderabad',
  'Manipal Institute of Technology',
  'University of Mumbai',
  'Pune Institute of Computer Technology',
  'Stanford University',
  'Massachusetts Institute of Technology',
  'University of California, Berkeley',
  'National University of Singapore',
  'University of Toronto',
  'Imperial College London',
];

export const EDUCATION_LEVELS = [
  'B.Tech / B.E.',
  'B.Sc.',
  'BCA',
  'B.Com.',
  'BBA',
  'BA',
  'B.Des.',
  'Diploma',
  'Other',
];

export const SPECIALISATIONS_BY_DEGREE: Record<string, string[]> = {
  'B.Tech / B.E.': [
    'Computer Science',
    'Information Technology',
    'Artificial Intelligence',
    'Data Science',
    'Electronics',
    'Mechanical Engineering',
    'Other',
  ],
  'B.Sc.': ['Computer Science', 'Data Science', 'Mathematics', 'Physics', 'Economics', 'Other'],
  BCA: ['Computer Applications', 'Cloud & DevOps', 'Web Development', 'Cybersecurity', 'Other'],
  'B.Com.': ['Finance', 'Accounting', 'Taxation', 'Business Analytics', 'Economics', 'Other'],
  BBA: ['Business Administration', 'Marketing', 'Finance', 'Operations', 'Strategy', 'Other'],
  BA: ['Economics', 'Psychology', 'Communications', 'Journalism', 'Public Policy', 'Other'],
  'B.Des.': [
    'Product Design',
    'UI/UX Design',
    'Communication Design',
    'Industrial Design',
    'Motion Graphics',
    'Other',
  ],
  Diploma: ['Computer Engineering', 'Graphic Design', 'Digital Marketing', 'Mechanical', 'Other'],
  Other: [
    'Computer Science',
    'Information Technology',
    'Artificial Intelligence',
    'Data Science',
    'Business Administration',
    'Finance',
    'Marketing',
    'Design',
    'Other',
  ],
};

export const SKILL_CATEGORIES: { category: string; skills: string[] }[] = [
  {
    category: 'Development',
    skills: [
      'Web Development',
      'App Development',
      'Python',
      'Java',
      'C++',
      'JavaScript',
      'React',
      'Backend Development',
    ],
  },
  {
    category: 'Design',
    skills: ['UI/UX Design', 'Graphic Design', 'Video Editing', 'Motion Graphics', '3D Design'],
  },
  {
    category: 'Business',
    skills: ['Marketing', 'Sales', 'Content Writing', 'Research', 'Business Development'],
  },
  {
    category: 'Other',
    skills: ['Photography', 'Data Analysis', 'Finance', 'Communication', 'Other'],
  },
];

export const COUNTRY_CODES = [
  { code: '+91', label: 'IN (+91)' },
  { code: '+1', label: 'US (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+65', label: 'SG (+65)' },
  { code: '+61', label: 'AU (+61)' },
  { code: '+49', label: 'DE (+49)' },
  { code: '+971', label: 'UAE (+971)' },
];

export interface SkillQuestion {
  id: string;
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
}

export interface SkillAssessmentBank {
  skill: string;
  category: 'Development' | 'Design' | 'Data' | 'Business';
  passPercent: number;
  durationMinutes: number;
  description: string;
  questions: SkillQuestion[];
}

// Real assessment question banks — badges are granted strictly on passing (>= 75%).
export const SKILL_ASSESSMENTS: SkillAssessmentBank[] = [
  {
    skill: 'React',
    category: 'Development',
    passPercent: 75,
    durationMinutes: 6,
    description: 'Hooks, rendering lifecycle, state updates, keys, and performance optimization.',
    questions: [
      {
        id: 'rc-1',
        prompt: 'Why should React list items have a stable, unique `key` prop instead of using array index when reordering?',
        options: [
          'It allows React to preserve component identity and avoid incorrect DOM/state reuse during reconciliation',
          'Indexes throw a TypeScript compile-time error in React 19',
          'Keys automatically encrypt props between re-renders',
          'Array indexes prevent CSS hover transitions from running',
        ],
        correctIndex: 0,
      },
      {
        id: 'rc-2',
        prompt: 'What happens if you call `useEffect(() => { setCount(count + 1); })` with no dependency array?',
        options: [
          'It runs only once on mount',
          'It triggers an infinite render loop because every state update schedules another effect',
          'React automatically skips the update after 2 renders',
          'It runs only on unmount',
        ],
        correctIndex: 1,
      },
      {
        id: 'rc-3',
        prompt: 'When is `useMemo` genuinely helpful?',
        options: [
          'On every primitive string assignment',
          'To replace `useState` for form inputs',
          'To memoize an expensive derived calculation or preserve object reference identity across renders',
          'To make asynchronous fetch calls synchronous',
        ],
        correctIndex: 2,
      },
      {
        id: 'rc-4',
        prompt: 'In `useEffect`, what should a cleanup function do when subscribing to a Firestore `onSnapshot` listener?',
        options: [
          'Clear `localStorage`',
          'Invoke the returned `unsubscribe()` function to prevent duplicate listeners and memory leaks',
          'Call `window.location.reload()`',
          'Delete the Firestore collection',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    skill: 'JavaScript',
    category: 'Development',
    passPercent: 75,
    durationMinutes: 6,
    description: 'Async/await, closures, immutability, array methods, and event loop fundamentals.',
    questions: [
      {
        id: 'js-1',
        prompt: 'What does `Promise.all([p1, p2])` do if `p2` rejects?',
        options: [
          'Waits forever and hangs',
          'Resolves with `[result1, null]`',
          'Rejects immediately with the rejection reason of `p2`',
          'Retries `p2` automatically three times',
        ],
        correctIndex: 2,
      },
      {
        id: 'js-2',
        prompt: 'Which expression creates a shallow copy of array `items` without mutating the original?',
        options: [
          'items.sort()',
          'items.splice(0)',
          '[...items]',
          'items.reverse()',
        ],
        correctIndex: 2,
      },
      {
        id: 'js-3',
        prompt: 'What is a closure in JavaScript?',
        options: [
          'A function bundled together with references to its lexical surrounding scope',
          'An HTML tag that requires a closing slash',
          'A strict-mode exception when calling `delete`',
          'A syntax for destructuring JSON objects',
        ],
        correctIndex: 0,
      },
      {
        id: 'js-4',
        prompt: 'What is the output of `Boolean([])` and `Boolean("")`?',
        options: [
          'false, false',
          'true, false',
          'false, true',
          'true, true',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    skill: 'Python',
    category: 'Data',
    passPercent: 75,
    durationMinutes: 6,
    description: 'Data structures, comprehensions, mutability, exception handling, and complexity.',
    questions: [
      {
        id: 'py-1',
        prompt: 'Which Python data structure gives O(1) average lookup by key?',
        options: ['list', 'tuple', 'dict', 'deque'],
        correctIndex: 2,
      },
      {
        id: 'py-2',
        prompt: 'Why is `def append_item(x, bucket=[]):` considered a bug-prone anti-pattern?',
        options: [
          'Lists cannot be passed as default values in Python 3',
          'The default mutable list is evaluated once at function definition and shared across calls',
          'It allocates memory outside the GIL',
          'It raises a SyntaxError on return',
        ],
        correctIndex: 1,
      },
      {
        id: 'py-3',
        prompt: 'Which list comprehension returns squares of even numbers from `nums`?',
        options: [
          '[n * n for n in nums if n % 2 == 0]',
          '[n ^ 2 for n in nums if n / 2]',
          'list(nums % 2)',
          '[for n in nums: n**2]',
        ],
        correctIndex: 0,
      },
      {
        id: 'py-4',
        prompt: 'What is the recommended way to safely open and close a file in Python?',
        options: [
          'f = open(path) and rely on garbage collection',
          'with open(path, "r") as f:',
          'eval(open(path))',
          'import file; file.load(path)',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    skill: 'UI/UX Design',
    category: 'Design',
    passPercent: 75,
    durationMinutes: 5,
    description: 'Accessibility contrast, hierarchy, usability heuristics, and responsive systems.',
    questions: [
      {
        id: 'ux-1',
        prompt: 'What is the minimum WCAG AA contrast ratio recommended for normal body text?',
        options: ['1.8:1', '3.0:1', '4.5:1', '9.0:1'],
        correctIndex: 2,
      },
      {
        id: 'ux-2',
        prompt: 'What does an empty state screen communicate best?',
        options: [
          'Fake sample rows disguised as real data',
          'A blank white page',
          'Clear context explaining why there is no content yet and a primary next action',
          'A generic 500 server error modal',
        ],
        correctIndex: 2,
      },
      {
        id: 'ux-3',
        prompt: 'What is the recommended minimum touch target size on mobile interfaces?',
        options: ['16×16px', '24×24px', '44×44px', '88×88px'],
        correctIndex: 2,
      },
      {
        id: 'ux-4',
        prompt: 'Which principle best reduces cognitive load in a complex marketplace form?',
        options: [
          'Progressive disclosure — showing only essential fields per step',
          'Placing all 40 inputs on one horizontal scrolling row',
          'Removing labels to save vertical space',
          'Using identical muted colors for primary and destructive buttons',
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    skill: 'Data Analysis',
    category: 'Data',
    passPercent: 75,
    durationMinutes: 6,
    description: 'Metrics literacy, SQL aggregations, statistical bias, and cohort interpretation.',
    questions: [
      {
        id: 'da-1',
        prompt: 'When a dataset of project budgets contains extreme outliers, which measure best represents a typical budget?',
        options: ['Arithmetic mean', 'Median', 'Range', 'Maximum'],
        correctIndex: 1,
      },
      {
        id: 'da-2',
        prompt: 'In SQL, which clause filters grouped rows AFTER `GROUP BY` aggregation?',
        options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'],
        correctIndex: 2,
      },
      {
        id: 'da-3',
        prompt: 'What is survivorship bias in platform analytics?',
        options: [
          'Drawing conclusions only from active/completed users while ignoring those who dropped off',
          'Sorting rows in descending order',
          'Normalizing timestamps to UTC',
          'Using bar charts instead of pie charts',
        ],
        correctIndex: 0,
      },
      {
        id: 'da-4',
        prompt: 'Which metric accurately measures hiring conversion rate?',
        options: [
          '(Total logins / Page views) × 100',
          '(Applications hired / Total applications received) × 100',
          '(Average rating / Total skills) × 100',
          '(Open disputes / Closed projects)',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    skill: 'Marketing',
    category: 'Business',
    passPercent: 75,
    durationMinutes: 5,
    description: 'Funnel conversion, CAC/LTV fundamentals, copy clarity, and campaign attribution.',
    questions: [
      {
        id: 'mk-1',
        prompt: 'If a campaign spends ₹10,000 and acquires 20 paying customers, what is the CAC?',
        options: ['₹200', '₹500', '₹2,000', '₹10,000'],
        correctIndex: 1,
      },
      {
        id: 'mk-2',
        prompt: 'What is the purpose of A/B testing a landing page?',
        options: [
          'Shipping untested code directly to all traffic',
          'Comparing two variants under split traffic to measure statistically meaningful conversion lift',
          'Replacing customer interviews permanently',
          'Increasing page load times',
        ],
        correctIndex: 1,
      },
      {
        id: 'mk-3',
        prompt: 'Which CTA typically outperforms vague copy like "Submit"?',
        options: [
          'Specific value-driven copy like "Post Your Project"',
          'Click Here Now!!!',
          'OK',
          'Next Page 2',
        ],
        correctIndex: 0,
      },
      {
        id: 'mk-4',
        prompt: 'What does retention cohort analysis track?',
        options: [
          'Total font files downloaded',
          'How groups of users who joined in the same period remain active over subsequent weeks/months',
          'Server CPU spikes during deploys',
          'Only first-day bounce rate',
        ],
        correctIndex: 1,
      },
    ],
  },
];
