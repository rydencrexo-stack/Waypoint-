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

<<<<<<< HEAD
import type { CodingChallenge, SkillDifficulty } from '../types/waypoint';

=======
>>>>>>> origin/main
export interface SkillQuestion {
  id: string;
  prompt: string;
  code?: string;
<<<<<<< HEAD
  difficulty?: SkillDifficulty;
=======
>>>>>>> origin/main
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

<<<<<<< HEAD
// Real assessment question banks — badges & certificates are granted strictly on passing (>= 75%).
=======
// Real assessment question banks — badges are granted strictly on passing (>= 75%).
>>>>>>> origin/main
export const SKILL_ASSESSMENTS: SkillAssessmentBank[] = [
  {
    skill: 'React',
    category: 'Development',
    passPercent: 75,
<<<<<<< HEAD
    durationMinutes: 10,
    description: 'Hooks, reconciliation, state updates, memoization, routing, and React 19 patterns.',
    questions: [
      {
        id: 'rc-1',
        difficulty: 'Beginner',
=======
    durationMinutes: 6,
    description: 'Hooks, rendering lifecycle, state updates, keys, and performance optimization.',
    questions: [
      {
        id: 'rc-1',
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Intermediate',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Intermediate',
=======
>>>>>>> origin/main
        prompt: 'In `useEffect`, what should a cleanup function do when subscribing to a Firestore `onSnapshot` listener?',
        options: [
          'Clear `localStorage`',
          'Invoke the returned `unsubscribe()` function to prevent duplicate listeners and memory leaks',
          'Call `window.location.reload()`',
          'Delete the Firestore collection',
        ],
        correctIndex: 1,
      },
<<<<<<< HEAD
      {
        id: 'rc-5',
        difficulty: 'Beginner',
        prompt: 'Which hook lets you read a value from the nearest matching Context Provider?',
        options: ['useRef', 'useContext', 'useReducer', 'useId'],
        correctIndex: 1,
      },
      {
        id: 'rc-6',
        difficulty: 'Intermediate',
        prompt: 'Why should state updates based on previous state use the functional updater `setCount(prev => prev + 1)`?',
        options: [
          'Because React may batch multiple state updates, and `prev` always holds the latest queued value',
          'Because direct values cannot be numbers',
          'Because functional updaters skip re-rendering entirely',
          'Because they persist state in sessionStorage automatically',
        ],
        correctIndex: 0,
      },
      {
        id: 'rc-7',
        difficulty: 'Advanced',
        prompt: 'What problem does `useTransition` solve in interactive React dashboards?',
        options: [
          'Replacing CSS media queries',
          'Marking non-urgent state updates as interruptible so urgent typing/clicks stay responsive',
          'Encrypting props sent to child components',
          'Compiling JSX directly on the server',
        ],
        correctIndex: 1,
      },
      {
        id: 'rc-8',
        difficulty: 'Advanced',
        prompt: 'When using `React.memo` on a child component, which mistake most commonly defeats memoization?',
        options: [
          'Passing a primitive string prop',
          'Passing a brand-new inline object or un-memoized callback function on every parent render',
          'Wrapping the root `<App />` in StrictMode',
          'Using Tailwind CSS classes on the child',
        ],
        correctIndex: 1,
      },
      {
        id: 'rc-9',
        difficulty: 'Advanced',
        prompt: 'What distinguishes a controlled form input from an uncontrolled form input in React?',
        options: [
          'Controlled inputs store their current value in React state and update via `onChange`',
          'Uncontrolled inputs cannot be submitted inside a `<form>`',
          'Controlled inputs bypass browser validation completely',
          'Uncontrolled inputs require Redux',
        ],
        correctIndex: 0,
      },
=======
>>>>>>> origin/main
    ],
  },
  {
    skill: 'JavaScript',
    category: 'Development',
    passPercent: 75,
<<<<<<< HEAD
    durationMinutes: 10,
    description: 'Async/await, closures, immutability, prototypes, array methods, and event loop mastery.',
    questions: [
      {
        id: 'js-1',
        difficulty: 'Beginner',
=======
    durationMinutes: 6,
    description: 'Async/await, closures, immutability, array methods, and event loop fundamentals.',
    questions: [
      {
        id: 'js-1',
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
        prompt: 'Which expression creates a shallow copy of array `items` without mutating the original?',
        options: ['items.sort()', 'items.splice(0)', '[...items]', 'items.reverse()'],
=======
        prompt: 'Which expression creates a shallow copy of array `items` without mutating the original?',
        options: [
          'items.sort()',
          'items.splice(0)',
          '[...items]',
          'items.reverse()',
        ],
>>>>>>> origin/main
        correctIndex: 2,
      },
      {
        id: 'js-3',
<<<<<<< HEAD
        difficulty: 'Intermediate',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
        prompt: 'What is the output of `Boolean([])` and `Boolean("")`?',
        options: ['false, false', 'true, false', 'false, true', 'true, true'],
        correctIndex: 1,
      },
      {
        id: 'js-5',
        difficulty: 'Intermediate',
        prompt: 'In the JavaScript event loop, which queue has higher priority after the call stack empties?',
        options: [
          'Macrotask queue (`setTimeout`)',
          'Microtask queue (`Promise.then`, `queueMicrotask`)',
          'Animation frame queue (`requestAnimationFrame`)',
          'Network DNS cache queue',
        ],
        correctIndex: 1,
      },
      {
        id: 'js-6',
        difficulty: 'Intermediate',
        prompt: 'Which Promise combinator settles once ALL promises finish, returning each status as fulfilled or rejected?',
        options: ['Promise.race', 'Promise.any', 'Promise.allSettled', 'Promise.resolve'],
        correctIndex: 2,
      },
      {
        id: 'js-7',
        difficulty: 'Advanced',
        prompt: 'What does `Object.freeze(obj)` prevent?',
        options: [
          'Reassigning or mutating top-level properties of `obj` (shallow immutability)',
          'Deeply freezing all nested child objects automatically',
          'Reading properties from `obj`',
          'Serializing `obj` with `JSON.stringify`',
        ],
        correctIndex: 0,
      },
      {
        id: 'js-8',
        difficulty: 'Advanced',
        prompt: 'Why does `0.1 + 0.2 === 0.3` evaluate to `false` in JavaScript?',
        options: [
          'JavaScript treats `0.3` as a string literal',
          'IEEE 754 binary floating-point cannot represent `0.1` and `0.2` exactly',
          'The `===` operator coerces decimals to integers',
          'Strict mode disables decimal addition',
        ],
        correctIndex: 1,
      },
      {
        id: 'js-9',
        difficulty: 'Advanced',
        prompt: 'What is the key advantage of `WeakMap` over `Map` for caching metadata tied to DOM nodes or objects?',
        options: [
          'Keys in `WeakMap` are weakly referenced so unused objects can be garbage-collected automatically',
          '`WeakMap` supports `.forEach()` iteration faster than `Map`',
          '`WeakMap` accepts primitive numbers as keys',
          '`WeakMap` serializes directly via `JSON.stringify`',
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    skill: 'TypeScript',
    category: 'Development',
    passPercent: 75,
    durationMinutes: 10,
    description: 'Type narrowing, generics, utility types, discriminated unions, and strict null safety.',
    questions: [
      {
        id: 'ts-1',
        difficulty: 'Beginner',
        prompt: 'What is the main difference between `unknown` and `any` in TypeScript?',
        options: [
          '`unknown` forces you to narrow/check the type before performing operations, whereas `any` disables type checking',
          '`any` is only allowed inside interfaces',
          '`unknown` exists at runtime while `any` is erased',
          'They behave identically in strict mode',
        ],
        correctIndex: 0,
      },
      {
        id: 'ts-2',
        difficulty: 'Beginner',
        prompt: 'Which utility type makes all properties of interface `User` optional?',
        options: ['Required<User>', 'Partial<User>', 'Readonly<User>', 'Pick<User, "id">'],
        correctIndex: 1,
      },
      {
        id: 'ts-3',
        difficulty: 'Intermediate',
        prompt: 'What does `Record<string, number>` represent?',
        options: [
          'A tuple containing one string and one number',
          'An object type with string keys and numeric values',
          'A union of string and number primitives',
          'A class extending Array',
        ],
        correctIndex: 1,
      },
      {
        id: 'ts-4',
        difficulty: 'Intermediate',
        prompt: 'When should you use a discriminated union type?',
        options: [
          'When modeling mutually exclusive states (e.g., loading, success with data, error with message) via a shared literal field',
          'When converting CSS files to JS objects',
          'When disabling `strictNullChecks`',
          'When declaring global window variables',
        ],
        correctIndex: 0,
      },
      {
        id: 'ts-5',
        difficulty: 'Intermediate',
        prompt: 'What does `keyof T` produce for `type T = { id: string; score: number }`?',
        options: ['string | number', '"id" | "score"', '[string, number]', 'boolean'],
        correctIndex: 1,
      },
      {
        id: 'ts-6',
        difficulty: 'Advanced',
        prompt: 'What is the purpose of the `never` return type in a `switch` statement default branch?',
        options: [
          'To skip runtime error handling',
          'To guarantee exhaustiveness checking so TypeScript flags any unhandled union variant at compile time',
          'To make the function return `undefined` faster',
          'To infer async promises automatically',
        ],
        correctIndex: 1,
      },
      {
        id: 'ts-7',
        difficulty: 'Advanced',
        prompt: 'What does a custom type predicate `function isUser(x: unknown): x is User` enable?',
        options: [
          'Automatic JSON parsing',
          'Narrowing `x` to `User` inside conditional branches where `isUser(x)` returns `true`',
          'Generating Firestore rules automatically',
          'Runtime schema encryption',
        ],
        correctIndex: 1,
      },
      {
        id: 'ts-8',
        difficulty: 'Advanced',
        prompt: 'What does `Omit<Project, "id" | "createdAt">` evaluate to?',
        options: [
          'A type with only `id` and `createdAt`',
          'A type containing every property of `Project` except `id` and `createdAt`',
          'A readonly array of projects',
          'A union of strings',
=======
        prompt: 'What is the output of `Boolean([])` and `Boolean("")`?',
        options: [
          'false, false',
          'true, false',
          'false, true',
          'true, true',
>>>>>>> origin/main
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    skill: 'Python',
    category: 'Data',
    passPercent: 75,
<<<<<<< HEAD
    durationMinutes: 10,
    description: 'Data structures, comprehensions, mutability, generators, exceptions, and complexity.',
    questions: [
      {
        id: 'py-1',
        difficulty: 'Beginner',
=======
    durationMinutes: 6,
    description: 'Data structures, comprehensions, mutability, exception handling, and complexity.',
    questions: [
      {
        id: 'py-1',
>>>>>>> origin/main
        prompt: 'Which Python data structure gives O(1) average lookup by key?',
        options: ['list', 'tuple', 'dict', 'deque'],
        correctIndex: 2,
      },
      {
        id: 'py-2',
<<<<<<< HEAD
        difficulty: 'Intermediate',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
        prompt: 'What is the recommended way to safely open and close a file in Python?',
        options: [
          'f = open(path) and rely on garbage collection',
          'with open(path, "r") as f:',
          'eval(open(path))',
          'import file; file.load(path)',
        ],
        correctIndex: 1,
      },
<<<<<<< HEAD
      {
        id: 'py-5',
        difficulty: 'Intermediate',
        prompt: 'What is the main advantage of a generator expression `(x*x for x in range(10**7))` over a list comprehension?',
        options: [
          'It computes values lazily one at a time, using O(1) memory instead of allocating the entire list',
          'It supports random indexing like `gen[500]`',
          'It runs automatically across all GPU cores',
          'It converts integers into strings',
        ],
        correctIndex: 0,
      },
      {
        id: 'py-6',
        difficulty: 'Intermediate',
        prompt: 'Which built-in statement differentiates object identity from value equality?',
        options: ['`==` checks identity, `is` checks value', '`is` checks object identity, `==` checks equality', 'Both are identical', '`in` checks object identity'],
        correctIndex: 1,
      },
      {
        id: 'py-7',
        difficulty: 'Advanced',
        prompt: 'What does `@functools.lru_cache` do when applied to a pure recursive function?',
        options: [
          'Persists return values to PostgreSQL',
          'Memoizes recent function results in memory so repeated calls with identical args return immediately',
          'Spawns a new OS process per call',
          'Converts recursion into a generator',
        ],
        correctIndex: 1,
      },
      {
        id: 'py-8',
        difficulty: 'Advanced',
        prompt: 'Why should `set` or `dict` keys in Python be immutable (hashable)?',
        options: [
          'So their hash value stays constant while stored inside the hash table',
          'Because mutable objects cannot be printed',
          'Because Python forbids strings as keys',
          'Because lists only store booleans',
        ],
        correctIndex: 0,
      },
=======
>>>>>>> origin/main
    ],
  },
  {
    skill: 'UI/UX Design',
    category: 'Design',
    passPercent: 75,
<<<<<<< HEAD
    durationMinutes: 8,
    description: 'Accessibility contrast, visual hierarchy, mobile ergonomics, and usability heuristics.',
    questions: [
      {
        id: 'ux-1',
        difficulty: 'Beginner',
=======
    durationMinutes: 5,
    description: 'Accessibility contrast, hierarchy, usability heuristics, and responsive systems.',
    questions: [
      {
        id: 'ux-1',
>>>>>>> origin/main
        prompt: 'What is the minimum WCAG AA contrast ratio recommended for normal body text?',
        options: ['1.8:1', '3.0:1', '4.5:1', '9.0:1'],
        correctIndex: 2,
      },
      {
        id: 'ux-2',
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
        prompt: 'What is the recommended minimum touch target size on mobile interfaces?',
        options: ['16×16px', '24×24px', '44×44px', '88×88px'],
        correctIndex: 2,
      },
      {
        id: 'ux-4',
<<<<<<< HEAD
        difficulty: 'Intermediate',
=======
>>>>>>> origin/main
        prompt: 'Which principle best reduces cognitive load in a complex marketplace form?',
        options: [
          'Progressive disclosure — showing only essential fields per step',
          'Placing all 40 inputs on one horizontal scrolling row',
          'Removing labels to save vertical space',
          'Using identical muted colors for primary and destructive buttons',
        ],
        correctIndex: 0,
      },
<<<<<<< HEAD
      {
        id: 'ux-5',
        difficulty: 'Intermediate',
        prompt: 'What does Fitts’s Law tell UI designers about primary CTA buttons?',
        options: [
          'Smaller buttons improve visual balance and click accuracy',
          'Larger targets positioned closer to the user’s cursor or thumb are faster and easier to acquire',
          'All buttons must use uppercase serif fonts',
          'Colors should always be monochrome grey',
        ],
        correctIndex: 1,
      },
      {
        id: 'ux-6',
        difficulty: 'Intermediate',
        prompt: 'Why should error states never rely solely on color (e.g., turning a border red)?',
        options: [
          'Red CSS variables are slower to paint',
          'Color-blind or screen-reader users need explicit text messages and icons alongside color cues',
          'Mobile browsers strip red borders automatically',
          'Dark mode hides all border properties',
        ],
        correctIndex: 1,
      },
      {
        id: 'ux-7',
        difficulty: 'Advanced',
        prompt: 'What is the primary purpose of `tabular-nums` in financial dashboards and earnings tables?',
        options: [
          'Making every digit the same width so currency columns stay cleanly aligned during live updates',
          'Converting INR values into USD automatically',
          'Increasing font weight on negative numbers',
          'Disabling horizontal scrolling on mobile tables',
        ],
        correctIndex: 0,
      },
      {
        id: 'ux-8',
        difficulty: 'Advanced',
        prompt: 'When designing a multi-role SaaS sidebar, what is the strongest indicator of good information architecture?',
        options: [
          'Putting all 25 links in one alphabetical flat list',
          'Grouping related destinations logically with clear active state and concise scannable labels',
          'Hiding navigation behind three nested hover menus',
          'Using identical icons for every item',
        ],
        correctIndex: 1,
      },
=======
>>>>>>> origin/main
    ],
  },
  {
    skill: 'Data Analysis',
    category: 'Data',
    passPercent: 75,
<<<<<<< HEAD
    durationMinutes: 9,
    description: 'Metrics literacy, SQL aggregations, statistical bias, window functions, and cohorts.',
    questions: [
      {
        id: 'da-1',
        difficulty: 'Beginner',
=======
    durationMinutes: 6,
    description: 'Metrics literacy, SQL aggregations, statistical bias, and cohort interpretation.',
    questions: [
      {
        id: 'da-1',
>>>>>>> origin/main
        prompt: 'When a dataset of project budgets contains extreme outliers, which measure best represents a typical budget?',
        options: ['Arithmetic mean', 'Median', 'Range', 'Maximum'],
        correctIndex: 1,
      },
      {
        id: 'da-2',
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
        prompt: 'In SQL, which clause filters grouped rows AFTER `GROUP BY` aggregation?',
        options: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'],
        correctIndex: 2,
      },
      {
        id: 'da-3',
<<<<<<< HEAD
        difficulty: 'Intermediate',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
        prompt: 'Which metric accurately measures hiring conversion rate?',
        options: [
          '(Total logins / Page views) × 100',
          '(Applications hired / Total applications received) × 100',
          '(Average rating / Total skills) × 100',
          '(Open disputes / Closed projects)',
        ],
        correctIndex: 1,
      },
<<<<<<< HEAD
      {
        id: 'da-5',
        difficulty: 'Intermediate',
        prompt: 'What does a SQL `LEFT JOIN` return when a row in the left table has no match in the right table?',
        options: [
          'Drops the left row completely',
          'Returns the left row with `NULL` values for columns from the right table',
          'Throws a foreign key error',
          'Duplicates the previous row',
        ],
        correctIndex: 1,
      },
      {
        id: 'da-6',
        difficulty: 'Intermediate',
        prompt: 'Why is correlation NOT sufficient to prove causation?',
        options: [
          'Because a third confounding variable or pure coincidence can drive two metrics together',
          'Because Pearson correlation only works on text strings',
          'Because scatter plots cannot show negative trends',
          'Because SQL lacks a math engine',
        ],
        correctIndex: 0,
      },
      {
        id: 'da-7',
        difficulty: 'Advanced',
        prompt: 'What advantage do SQL window functions (`ROW_NUMBER() OVER (...)`) have over `GROUP BY`?',
        options: [
          'They compute rankings or running totals across related rows without collapsing individual rows',
          'They bypass database permissions',
          'They delete duplicate rows automatically',
          'They run exclusively on client browsers',
        ],
        correctIndex: 0,
      },
      {
        id: 'da-8',
        difficulty: 'Advanced',
        prompt: 'When tracking SaaS dashboard growth, why is Net Revenue Retention (NRR) often paired with churn rate?',
        options: [
          'NRR captures expansion from existing customers alongside contraction and churn',
          'NRR measures server latency in milliseconds',
          'Churn only applies to physical retail stores',
          'NRR replaces accounting invoices',
        ],
        correctIndex: 0,
      },
=======
>>>>>>> origin/main
    ],
  },
  {
    skill: 'Marketing',
    category: 'Business',
    passPercent: 75,
<<<<<<< HEAD
    durationMinutes: 8,
    description: 'Funnel conversion, CAC/LTV fundamentals, copywriting, retention cohorts, and SEO.',
    questions: [
      {
        id: 'mk-1',
        difficulty: 'Beginner',
=======
    durationMinutes: 5,
    description: 'Funnel conversion, CAC/LTV fundamentals, copy clarity, and campaign attribution.',
    questions: [
      {
        id: 'mk-1',
>>>>>>> origin/main
        prompt: 'If a campaign spends ₹10,000 and acquires 20 paying customers, what is the CAC?',
        options: ['₹200', '₹500', '₹2,000', '₹10,000'],
        correctIndex: 1,
      },
      {
        id: 'mk-2',
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Beginner',
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
        difficulty: 'Intermediate',
=======
>>>>>>> origin/main
        prompt: 'What does retention cohort analysis track?',
        options: [
          'Total font files downloaded',
          'How groups of users who joined in the same period remain active over subsequent weeks/months',
          'Server CPU spikes during deploys',
          'Only first-day bounce rate',
        ],
        correctIndex: 1,
      },
<<<<<<< HEAD
      {
        id: 'mk-5',
        difficulty: 'Intermediate',
        prompt: 'What healthy rule-of-thumb benchmark is often used for the LTV:CAC ratio in growth businesses?',
        options: ['0.5:1', '1:1', '3:1 or higher', '1:10'],
        correctIndex: 2,
      },
      {
        id: 'mk-6',
        difficulty: 'Intermediate',
        prompt: 'Why are UTM parameters added to campaign URLs?',
        options: [
          'To encrypt user passwords',
          'To attribute traffic source, medium, and campaign accurately in analytics tools',
          'To compress hero images',
          'To bypass HTTPS certificates',
        ],
        correctIndex: 1,
      },
      {
        id: 'mk-7',
        difficulty: 'Advanced',
        prompt: 'What is the main risk of stopping an A/B test early the moment p < 0.05 appears?',
        options: [
          'The "peeking problem" dramatically inflates false-positive rates before reaching planned sample size',
          'Browsers block cookies permanently',
          'Conversion rates automatically double',
          'Images lose alt attributes',
        ],
        correctIndex: 0,
      },
      {
        id: 'mk-8',
        difficulty: 'Advanced',
        prompt: 'In organic SEO, which factor most directly strengthens topical authority?',
        options: [
          'Keyword-stuffing unrelated footer links',
          'Deep, internally linked content that directly solves user search intent with clear metadata',
          'Hiding white text on white backgrounds',
          'Duplicating identical pages across subdomains',
        ],
        correctIndex: 1,
      },
    ],
  },
];

// Practical coding challenges executed live in an isolated Web Worker sandbox for JavaScript
export const CODING_CHALLENGES: CodingChallenge[] = [
  {
    id: 'code-two-sum',
    title: 'Two Sum Indices',
    skill: 'JavaScript',
    category: 'Development',
    difficulty: 'Beginner',
    durationMinutes: 15,
    functionName: 'twoSum',
    description:
      'Given an array of integers `nums` and an integer `target`, return the indices `[i, j]` (with `i < j`) of the two numbers such that they add up to `target`. You may assume each input has exactly one valid pair.',
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      'Return the pair sorted as [smallerIndex, largerIndex].',
    ],
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: 'nums[0] + nums[1] == 2 + 7 == 9.' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]' },
    ],
    starterCode: {
      javascript: `function twoSum(nums, target) {\n  // Use a Map for O(n) lookup\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    // Your code here\n  }\n  return [];\n}`,
      python: `def two_sum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        need = target - n\n        # Your code here\n    return []`,
      java: `import java.util.*;\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> seen = new HashMap<>();\n        // Your code here\n        return new int[]{};\n    }\n}`,
      cpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\nvector<int> twoSum(vector<int>& nums, int target) {\n    unordered_map<int, int> seen;\n    // Your code here\n    return {};\n}`,
    },
    testCases: [
      { id: 'ts1', input: '[2, 7, 11, 15], 9', expectedOutput: '[0,1]', jsArgs: [[2, 7, 11, 15], 9], jsExpected: [0, 1] },
      { id: 'ts2', input: '[3, 2, 4], 6', expectedOutput: '[1,2]', jsArgs: [[3, 2, 4], 6], jsExpected: [1, 2] },
      { id: 'ts3', input: '[3, 3], 6', expectedOutput: '[0,1]', jsArgs: [[3, 3], 6], jsExpected: [0, 1] },
      { id: 'ts4', input: '[-1, -2, -3, -4, -5], -8', expectedOutput: '[2,4]', hidden: true, jsArgs: [[-1, -2, -3, -4, -5], -8], jsExpected: [2, 4] },
    ],
    requiredHints: {
      python: ['def two_sum', 'seen', 'return'],
      java: ['twoSum', 'Map', 'return'],
      cpp: ['twoSum', 'unordered_map', 'return'],
    },
  },
  {
    id: 'code-valid-anagram',
    title: 'Valid Anagram Check',
    skill: 'JavaScript',
    category: 'Development',
    difficulty: 'Beginner',
    durationMinutes: 12,
    functionName: 'isAnagram',
    description:
      'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise. Ignore case differences and whitespace.',
    constraints: [
      '0 <= s.length, t.length <= 5 * 10^4',
      'Compare character frequencies after lowercasing and stripping spaces.',
    ],
    examples: [
      { input: 's = "anagram", t = "nagaram"', output: 'true' },
      { input: 's = "rat", t = "car"', output: 'false' },
    ],
    starterCode: {
      javascript: `function isAnagram(s, t) {\n  // Normalize and compare character counts\n  const clean = (str) => str.toLowerCase().replace(/\\s+/g, '');\n  const a = clean(s);\n  const b = clean(t);\n  // Your code here\n}`,
      python: `def is_anagram(s, t):\n    a = s.lower().replace(" ", "")\n    b = t.lower().replace(" ", "")\n    # Your code here\n    return False`,
      java: `class Solution {\n    public boolean isAnagram(String s, String t) {\n        // Your code here\n        return false;\n    }\n}`,
      cpp: `#include <string>\nusing namespace std;\nbool isAnagram(string s, string t) {\n    // Your code here\n    return false;\n}`,
    },
    testCases: [
      { id: 'va1', input: '"anagram", "nagaram"', expectedOutput: 'true', jsArgs: ['anagram', 'nagaram'], jsExpected: true },
      { id: 'va2', input: '"rat", "car"', expectedOutput: 'false', jsArgs: ['rat', 'car'], jsExpected: false },
      { id: 'va3', input: '"Dormitory", "Dirty room"', expectedOutput: 'true', jsArgs: ['Dormitory', 'Dirty room'], jsExpected: true },
      { id: 'va4', input: '"hello", "helloo"', expectedOutput: 'false', hidden: true, jsArgs: ['hello', 'helloo'], jsExpected: false },
    ],
    requiredHints: {
      python: ['def is_anagram', 'return'],
      java: ['isAnagram', 'return'],
      cpp: ['isAnagram', 'return'],
    },
  },
  {
    id: 'code-milestone-total',
    title: 'Aggregate Project Milestone Earnings',
    skill: 'Data Analysis',
    category: 'Data',
    difficulty: 'Intermediate',
    durationMinutes: 15,
    functionName: 'summarizeEarnings',
    description:
      'Given an array of milestone payment objects `{ project, amount, status }`, return an object mapping each project name to the total INR amount of ONLY its `"completed"` payments. Exclude projects with 0 completed payments.',
    constraints: [
      '0 <= payments.length <= 10^4',
      'Only include entries where status === "completed".',
      'Keys should match `project` exactly.',
    ],
    examples: [
      {
        input: '[{ project: "Alpha", amount: 5000, status: "completed" }, { project: "Alpha", amount: 3000, status: "pending" }]',
        output: '{ "Alpha": 5000 }',
      },
    ],
    starterCode: {
      javascript: `function summarizeEarnings(payments) {\n  const totals = {};\n  for (const p of payments) {\n    // Only sum completed payments\n  }\n  return totals;\n}`,
      python: `def summarize_earnings(payments):\n    totals = {}\n    for p in payments:\n        if p["status"] == "completed":\n            # Your code here\n            pass\n    return totals`,
      java: `import java.util.*;\nclass Solution {\n    public Map<String, Integer> summarizeEarnings(List<Map<String, Object>> payments) {\n        Map<String, Integer> totals = new HashMap<>();\n        // Your code here\n        return totals;\n    }\n}`,
      cpp: `// Implement aggregation for completed payments by project`,
    },
    testCases: [
      {
        id: 'me1',
        input: '[{Alpha,5000,completed},{Alpha,3000,pending},{Beta,2500,completed}]',
        expectedOutput: '{"Alpha":5000,"Beta":2500}',
        jsArgs: [[
          { project: 'Alpha', amount: 5000, status: 'completed' },
          { project: 'Alpha', amount: 3000, status: 'pending' },
          { project: 'Beta', amount: 2500, status: 'completed' },
        ]],
        jsExpected: { Alpha: 5000, Beta: 2500 },
      },
      {
        id: 'me2',
        input: '[{Gamma,1000,awaiting_gateway}]',
        expectedOutput: '{}',
        jsArgs: [[{ project: 'Gamma', amount: 1000, status: 'awaiting_gateway' }]],
        jsExpected: {},
      },
      {
        id: 'me3',
        input: '[{A,400,completed},{A,600,completed}]',
        expectedOutput: '{"A":1000}',
        jsArgs: [[
          { project: 'A', amount: 400, status: 'completed' },
          { project: 'A', amount: 600, status: 'completed' },
        ]],
        jsExpected: { A: 1000 },
      },
      {
        id: 'me4',
        input: '[]',
        expectedOutput: '{}',
        hidden: true,
        jsArgs: [[]],
        jsExpected: {},
      },
    ],
    requiredHints: {
      python: ['def summarize_earnings', 'completed', 'return'],
      java: ['summarizeEarnings', 'completed', 'return'],
      cpp: ['completed'],
    },
  },
  {
    id: 'code-valid-parens',
    title: 'Balanced Brackets Validator',
    skill: 'TypeScript',
    category: 'Development',
    difficulty: 'Intermediate',
    durationMinutes: 15,
    functionName: 'isValidBrackets',
    description:
      'Given a string `s` containing only `(`, `)`, `{`, `}`, `[`, `]`, return `true` if the brackets close in the correct order and every opening bracket matches a closing bracket of the same type.',
    constraints: ['0 <= s.length <= 10^4', 'Use a stack for O(n) time and space.'],
    examples: [
      { input: 's = "({[]})"', output: 'true' },
      { input: 's = "([)]"', output: 'false' },
    ],
    starterCode: {
      javascript: `function isValidBrackets(s) {\n  const stack = [];\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    // Your code here\n  }\n  return stack.length === 0;\n}`,
      python: `def is_valid_brackets(s):\n    stack = []\n    pairs = {')': '(', '}': '{', ']': '['}\n    # Your code here\n    return len(stack) == 0`,
      java: `import java.util.*;\nclass Solution {\n    public boolean isValidBrackets(String s) {\n        Deque<Character> stack = new ArrayDeque<>();\n        // Your code here\n        return stack.isEmpty();\n    }\n}`,
      cpp: `#include <string>\n#include <stack>\nusing namespace std;\nbool isValidBrackets(string s) {\n    stack<char> st;\n    // Your code here\n    return st.empty();\n}`,
    },
    testCases: [
      { id: 'vb1', input: '"({[]})"', expectedOutput: 'true', jsArgs: ['({[]})'], jsExpected: true },
      { id: 'vb2', input: '"([)]"', expectedOutput: 'false', jsArgs: ['([)]'], jsExpected: false },
      { id: 'vb3', input: '"()[]{}"', expectedOutput: 'true', jsArgs: ['()[]{}'], jsExpected: true },
      { id: 'vb4', input: '"((("', expectedOutput: 'false', hidden: true, jsArgs: ['((('], jsExpected: false },
    ],
    requiredHints: {
      python: ['def is_valid_brackets', 'stack', 'return'],
      java: ['isValidBrackets', 'stack', 'return'],
      cpp: ['isValidBrackets', 'stack', 'return'],
    },
  },
  {
    id: 'code-merge-intervals',
    title: 'Merge Overlapping Sprint Windows',
    skill: 'React',
    category: 'Development',
    difficulty: 'Advanced',
    durationMinutes: 20,
    functionName: 'mergeIntervals',
    description:
      'Given an array of project sprint intervals `[start, end]`, merge all overlapping intervals and return the sorted non-overlapping intervals array.',
    constraints: [
      '1 <= intervals.length <= 10^4',
      'Intervals touching at endpoints (e.g., [1,4] and [4,5]) count as overlapping.',
    ],
    examples: [
      { input: '[[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
      { input: '[[1,4],[4,5]]', output: '[[1,5]]' },
    ],
    starterCode: {
      javascript: `function mergeIntervals(intervals) {\n  if (!intervals.length) return [];\n  const sorted = intervals.map(([a, b]) => [a, b]).sort((x, y) => x[0] - y[0]);\n  const merged = [sorted[0]];\n  for (let i = 1; i < sorted.length; i++) {\n    // Your code here\n  }\n  return merged;\n}`,
      python: `def merge_intervals(intervals):\n    if not intervals:\n        return []\n    intervals.sort(key=lambda x: x[0])\n    merged = [intervals[0]]\n    # Your code here\n    return merged`,
      java: `import java.util.*;\nclass Solution {\n    public int[][] mergeIntervals(int[][] intervals) {\n        Arrays.sort(intervals, Comparator.comparingInt(a -> a[0]));\n        // Your code here\n        return intervals;\n    }\n}`,
      cpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\nvector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n    sort(intervals.begin(), intervals.end());\n    // Your code here\n    return {};\n}`,
    },
    testCases: [
      {
        id: 'mi1',
        input: '[[1,3],[2,6],[8,10],[15,18]]',
        expectedOutput: '[[1,6],[8,10],[15,18]]',
        jsArgs: [[[1, 3], [2, 6], [8, 10], [15, 18]]],
        jsExpected: [[1, 6], [8, 10], [15, 18]],
      },
      {
        id: 'mi2',
        input: '[[1,4],[4,5]]',
        expectedOutput: '[[1,5]]',
        jsArgs: [[[1, 4], [4, 5]]],
        jsExpected: [[1, 5]],
      },
      {
        id: 'mi3',
        input: '[[6,8],[1,9],[2,4],[4,7]]',
        expectedOutput: '[[1,9]]',
        hidden: true,
        jsArgs: [[[6, 8], [1, 9], [2, 4], [4, 7]]],
        jsExpected: [[1, 9]],
      },
    ],
    requiredHints: {
      python: ['def merge_intervals', 'sort', 'return'],
      java: ['mergeIntervals', 'sort', 'return'],
      cpp: ['mergeIntervals', 'sort', 'return'],
    },
  },
];
=======
    ],
  },
];
>>>>>>> origin/main
