import { EXAM_DIFFICULTY_CONFIG, getExamById } from './examCatalog.ts';
import type {
  CodingLanguage,
  ExamCategory,
  ExamGradeResult,
  ExamQuestionPublic,
  ExamQuestionType,
  ExamSpec,
  SkillDifficulty,
} from '../types/waypoint';

export interface InternalExamQuestion extends ExamQuestionPublic {
  correctIndex?: number;
  // For coding questions
  jsTestCases?: { args: unknown[]; expected: unknown; hidden?: boolean; input: string; expectedOutput: string }[];
  requiredTokens?: string[];
  // For SQL questions
  sqlRequiredPatterns?: string[];
  sqlForbiddenPatterns?: string[];
  referenceAnswer?: string;
}

export type ExamAnswerMap = Record<string, number | string>;

/** Deterministic PRNG (Mulberry32) so server can regenerate exact paper from signed seed */
function createRng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface RawMcqTemplate {
  type?: 'mcq' | 'output' | 'debug';
  minLevel?: 0 | 1 | 2;
  prompt: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

// ==================== CURATED CATEGORY QUESTION BANKS ====================

const PROGRAMMING_BANK: RawMcqTemplate[] = [
  {
    prompt: 'Which time complexity describes binary search on a sorted array of length n?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
  },
  {
    prompt: 'Which data structure operates strictly in First-In, First-Out (FIFO) order?',
    options: ['Stack', 'Queue', 'Binary Heap', 'Hash Set'],
    correctIndex: 1,
  },
  {
    type: 'output',
    prompt: 'What is the output when summing elements `[2, 4, 6, 8]` using a loop that stops before index 3?',
    codeSnippet: 'total = 0\nfor i in range(0, 3):\n  total += arr[i]\nprint(total)',
    options: ['12', '20', '6', '14'],
    correctIndex: 0,
  },
  {
    prompt: 'What is the primary benefit of using a Hash Map for key-based lookups?',
    options: ['Guaranteed sorted order', 'Average O(1) lookup time', 'Zero memory overhead', 'No hash collisions ever'],
    correctIndex: 1,
  },
  {
    prompt: 'Why should recursion always define a reachable base case?',
    options: ['To improve CSS paint speed', 'To prevent stack overflow / infinite recursion', 'To convert floats to ints', 'To bypass compiler warnings'],
    correctIndex: 1,
  },
  {
    type: 'output',
    prompt: 'Which boolean value does `(true && false) || !false` evaluate to?',
    options: ['false', 'true', 'undefined', 'null'],
    correctIndex: 1,
  },
  {
    prompt: 'What does immutability help prevent in concurrent and UI applications?',
    options: ['All syntax errors', 'Unintended shared-state mutation bugs and race conditions', 'Garbage collection', 'Network latency'],
    correctIndex: 1,
  },
  {
    prompt: 'What is a pure function?',
    options: [
      'A function with no parameters',
      'A function whose output depends only on its inputs with no side effects',
      'A function written only in lowercase',
      'A function that throws no exceptions even on invalid types',
    ],
    correctIndex: 1,
  },
  {
    type: 'debug',
    minLevel: 1,
    prompt: 'Spot the off-by-one bug in this array iteration:',
    codeSnippet: 'for (let i = 0; i <= items.length; i++) {\n  process(items[i]);\n}',
    options: [
      '`i` should start at 1',
      'Condition `i <= items.length` reads `undefined` at the last iteration; use `i < items.length`',
      '`i++` should be `i += 2`',
      'Arrays cannot be iterated with `for` loops',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'Which sorting algorithm guarantees O(n log n) worst-case time complexity AND stability?',
    options: ['Bubble Sort', 'Quick Sort (naive pivot)', 'Merge Sort', 'Selection Sort'],
    correctIndex: 2,
  },
  {
    minLevel: 1,
    prompt: 'In Big-O notation, what is the simplified complexity of `O(3n^2 + 12n + 50)`?',
    options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(50)'],
    correctIndex: 2,
  },
  {
    type: 'debug',
    minLevel: 1,
    prompt: 'Why might floating-point comparison `if (a + b == 0.3)` fail unexpectedly for `a = 0.1, b = 0.2`?',
    options: [
      'Addition evaluates left to right',
      'Binary IEEE 754 representation introduces tiny rounding error; compare using an epsilon tolerance',
      'Variables named `a` and `b` are reserved',
      'Decimals cannot be stored in memory',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'What does short-circuit evaluation in `user != null && user.isActive` prevent?',
    options: ['Null pointer / TypeError dereference when `user` is null', 'Duplicate network calls', 'Memory leaks in closures', 'Integer overflow'],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'Which SOLID principle states that classes should be open for extension but closed for modification?',
    options: ['Single Responsibility', 'Open/Closed Principle', 'Liskov Substitution', 'Interface Segregation'],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'In production backend services, why is an LRU cache bounded by max capacity critical?',
    options: [
      'Unbounded caches can grow indefinitely and cause Out-Of-Memory (OOM) crashes',
      'Caches only work when sorted alphabetically',
      'LRU caches automatically encrypt disk backups',
      'Bounded caches eliminate all CPU usage',
    ],
    correctIndex: 0,
  },
  {
    type: 'debug',
    minLevel: 2,
    prompt: 'Two goroutines/threads acquire Lock A then Lock B in opposite orders. What concurrency hazard occurs?',
    options: ['Starvation only', 'Deadlock â€” both wait forever for the lock held by the other', 'Buffer overflow', 'Cache coherence boost'],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'When optimizing a slow loop that calls `list.includes(x)` inside another loop over `n` items, what change drops complexity from O(n^2) to O(n)?',
    options: [
      'Convert the lookup list to a Hash Set before the loop',
      'Replace `for` with `while`',
      'Use a smaller variable name',
      'Reverse the array twice',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'What is tail-call optimization (TCO) designed to improve?',
    options: ['Network packet loss', 'Stack frame usage by reusing the current frame for recursive calls in tail position', 'Font rendering clarity', 'Disk I/O throughput'],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'Which authentication vulnerability occurs when comparing HMAC signatures using naive `==` instead of a constant-time comparison?',
    options: ['CSRF', 'Timing side-channel attack', 'Clickjacking', 'DNS spoofing'],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'Why should user-supplied regular expressions be validated or replaced before execution on a server?',
    options: ['To prevent ReDoS (Regular Expression Denial of Service) from catastrophic backtracking', 'Regexes cannot match digits', 'Strings lose UTF-8 encoding', 'Servers forbid `^` anchors'],
    correctIndex: 0,
  },
];

const FRONTEND_BANK: RawMcqTemplate[] = [
  {
    prompt: 'Which HTML element provides semantic landmark navigation for assistive technologies?',
    options: ['<div class="nav">', '<nav>', '<span>', '<section-links>'],
    correctIndex: 1,
  },
  {
    prompt: 'What is the minimum WCAG AA contrast ratio for normal body text?',
    options: ['2.0:1', '3.0:1', '4.5:1', '8.0:1'],
    correctIndex: 2,
  },
  {
    prompt: 'Which CSS layout system is explicitly designed for two-dimensional rows AND columns simultaneously?',
    options: ['CSS Grid', 'Float', 'Inline-block', 'Position sticky'],
    correctIndex: 0,
  },
  {
    prompt: 'Why is `key` required on dynamic list elements in component frameworks?',
    options: [
      'To encrypt props',
      'To let the reconciliation engine accurately track item identity across reorders and removals',
      'To force CSS animations to reload',
      'To register global event listeners',
    ],
    correctIndex: 1,
  },
  {
    type: 'output',
    prompt: 'In CSS specificity, which selector wins when targeting the same `<p>` element?',
    options: ['`p` (element)', '`.copy` (class)', '`#hero p` (ID + element)', '`*` (universal)'],
    correctIndex: 2,
  },
  {
    prompt: 'What does responsive mobile-first CSS typically use for larger viewports?',
    options: ['`max-width` overrides everywhere', 'Progressive `min-width` media queries', 'Fixed pixel widths only', 'Disabling viewport meta tags'],
    correctIndex: 1,
  },
  {
    type: 'debug',
    minLevel: 1,
    prompt: 'Why does calling `setState(count + 1)` three times sequentially inside one click handler only increment by 1?',
    options: [
      'Numbers cannot exceed 1 in UI state',
      'Each call reads the same stale snapshot of `count`; use functional updaters `prev => prev + 1`',
      'Click handlers block re-renders permanently',
      'State only updates inside `useEffect`',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'Which Core Web Vital measures unexpected layout movement while a page loads?',
    options: ['LCP (Largest Contentful Paint)', 'CLS (Cumulative Layout Shift)', 'TTFB', 'FCP'],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'What is the safest way to display untrusted user text inside a web component?',
    options: [
      'Render via `dangerouslySetInnerHTML` / `innerHTML` directly',
      'Use framework text binding/escaping so HTML tags render as harmless text',
      'Concatenate strings into `<script>` tags',
      'Store text inside `document.cookie`',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'Which CSS property promotes smoother 60fps animations without triggering expensive layout reflows?',
    options: ['`top` and `left`', '`width` and `height`', '`transform` and `opacity`', '`margin` and `padding`'],
    correctIndex: 2,
  },
  {
    minLevel: 2,
    prompt: 'When optimizing a heavy dashboard bundle, which technique splits rarely visited routes into separate lazy chunks?',
    options: ['Inlining all libraries in index.html', 'Dynamic `import()` code splitting with Suspense/lazy loading', 'Duplicating vendor files', 'Disabling minification'],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'What happens if a client-side `useEffect` fetches user profile data without cancelling stale requests via `AbortController`?',
    options: [
      'Race conditions can overwrite newer state with an older slow network response',
      'Browser blocks all CSS files',
      'TypeScript refuses to compile',
      'LocalStorage is wiped',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'Which Content Security Policy (CSP) directive directly mitigates unauthorized inline script execution (XSS defense)?',
    options: ['`img-src *`', 'Restricting `script-src` with nonces/hashes and avoiding `unsafe-inline`', '`font-src data:`', '`frame-ancestors *`'],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'What is hydration mismatch in SSR/Next.js applications?',
    options: [
      'When client-rendered initial HTML differs from server-rendered HTML (e.g., using `Date.now()` or `window` during render)',
      'Missing favicon.ico',
      'Low image resolution',
      'Too many Tailwind classes',
    ],
    correctIndex: 0,
  },
];

const BACKEND_BANK: RawMcqTemplate[] = [
  {
    prompt: 'Which HTTP status code indicates a resource was successfully created via POST?',
    options: ['200 OK', '201 Created', '204 No Content', '301 Moved'],
    correctIndex: 1,
  },
  {
    prompt: 'Which HTTP status code correctly distinguishes "unauthenticated" from "forbidden"?',
    options: ['400', '401 Unauthorized', '404 Not Found', '500'],
    correctIndex: 1,
  },
  {
    prompt: 'What does REST idempotency guarantee for a `PUT` or `DELETE` request?',
    options: [
      'The request encrypts payloads with RSA',
      'Repeating the identical request produces the same resulting server state as executing it once',
      'The response is always cached forever',
      'Multiple rows are always inserted',
    ],
    correctIndex: 1,
  },
  {
    prompt: 'Why should secrets like database passwords and JWT signing keys never be hardcoded in source code?',
    options: [
      'They break JSON parsing',
      'Anyone with repository access can extract them; inject via environment variables/secret managers',
      'They slow down HTTP routing',
      'Git refuses to commit strings longer than 20 characters',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'Why is rate limiting essential on login and password-reset API endpoints?',
    options: [
      'To improve CSS transitions',
      'To defend against brute-force credential stuffing and abuse spikes',
      'To compress JSON responses',
      'To skip password hashing',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'Which password storage approach is safe for production backend systems?',
    options: ['Plaintext with base64 encoding', 'Fast unsalted SHA-256', 'Slow salted adaptive hashing (`argon2id` or `bcrypt`)', 'Reversible AES with a shared key'],
    correctIndex: 2,
  },
  {
    type: 'debug',
    minLevel: 1,
    prompt: 'An Express error-handling middleware is never called when `next(err)` fires. What is the most common cause?',
    options: [
      'It only defines 3 arguments `(req, res, next)` instead of 4 arguments `(err, req, res, next)`',
      'It returns JSON instead of XML',
      'It uses `const` instead of `let`',
      'It listens on port 3000',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'What is the purpose of CORS headers on a backend API?',
    options: [
      'Replacing server-side authorization checks',
      'Controlling which browser origins may read cross-origin API responses',
      'Encrypting SQL queries in transit',
      'Compressing static PNG images',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'What vulnerability occurs when a route checks authentication (`isSignedIn`) but forgets to verify ownership of `/api/invoices/:id`?',
    options: ['IDOR / Broken Object Level Authorization (BOLA)', 'Buffer underflow', 'CSS injection', 'ARP poisoning'],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'How do you safely handle Server-Side Request Forgery (SSRF) risks when fetching a user-provided webhook URL?',
    options: [
      'Allow any IP including `127.0.0.1` and `169.254.169.254`',
      'Validate scheme (HTTPS), resolve DNS, and block private/loopback/cloud-metadata IP ranges',
      'Disable TLS verification',
      'Use HTTP GET instead of POST',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'Why should Node.js/single-threaded event loops avoid synchronous CPU-heavy loops inside request handlers?',
    options: [
      'They block all other concurrent client requests until finished; offload to worker threads or job queues',
      'They erase environment variables',
      'They double TCP packet headers',
      'They break HTTPS certificates',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'Which cookie attribute combination best hardens a session cookie against XSS theft and cross-site request forgery?',
    options: [
      'No flags set',
      '`HttpOnly; Secure; SameSite=Lax` (or `Strict`)',
      '`Domain=*; Path=/`',
      '`Max-Age=999999999` only',
    ],
    correctIndex: 1,
  },
];

const DATABASE_BANK: RawMcqTemplate[] = [
  {
    prompt: 'Which SQL clause filters rows BEFORE grouping/aggregation occurs?',
    options: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'],
    correctIndex: 1,
  },
  {
    prompt: 'Which SQL clause filters aggregated groups AFTER `GROUP BY`?',
    options: ['WHERE', 'HAVING', 'SELECT', 'JOIN'],
    correctIndex: 1,
  },
  {
    prompt: 'What does a `LEFT JOIN` return when a row in the left table has no matching row in the right table?',
    options: [
      'Omits the left row completely',
      'Keeps the left row with NULL values for the right table columns',
      'Raises a syntax error',
      'Returns a Cartesian product',
    ],
    correctIndex: 1,
  },
  {
    prompt: 'Which constraint guarantees uniqueness and non-null identity for every row in a relational table?',
    options: ['INDEX', 'PRIMARY KEY', 'DEFAULT', 'COMMENT'],
    correctIndex: 1,
  },
  {
    prompt: 'What does ACID stand for in transactional database systems?',
    options: [
      'Atomicity, Consistency, Isolation, Durability',
      'Access, Caching, Indexing, Deployment',
      'Async, Concurrent, Idempotent, Distributed',
      'Auth, Compression, Integrity, Delivery',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'Which technique directly prevents SQL injection when querying user input?',
    options: [
      'String concatenation with single quotes',
      'Parameterized queries / prepared statements separating SQL code from data',
      'Converting input to uppercase',
      'Hiding the SQL table name in CSS',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'Why should an index NOT be placed blindly on every single column of a write-heavy table?',
    options: [
      'Indexes slow down INSERT/UPDATE/DELETE writes and consume extra storage',
      'Indexes make SELECT queries slower in all cases',
      'Tables only allow 1 index maximum',
      'Indexes disable transactions',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'What is the N+1 query problem when loading parent records and child relations?',
    options: [
      'Executing 1 query for N parents followed by N separate queries for their children instead of a JOIN or batch fetch',
      'Adding 1 extra column to a table',
      'Sorting descending by ID',
      'Using NULL values in foreign keys',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'In PostgreSQL/MySQL query plans (`EXPLAIN ANALYZE`), what usually signals a missing index on a large table filter?',
    options: ['Index Only Scan taking 0.2ms', 'Sequential / Full Table Scan reading millions of rows for a few matches', 'Hash Join on 10 rows', 'Returning 1 row'],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'What advantage do SQL window functions (`RANK() OVER (...)`) provide over `GROUP BY`?',
    options: [
      'Compute analytics across row partitions while preserving every individual row',
      'Automatically drop duplicate tables',
      'Bypass row-level security policies',
      'Eliminate the need for backups',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'Which database access model minimizes blast radius if an application service credential is compromised?',
    options: [
      'Connecting as database `root`/`superuser`',
      'Principle of least privilege â€” dedicated role with only required table/operation grants',
      'Granting public anonymous write access',
      'Disabling TLS between app and DB',
    ],
    correctIndex: 1,
  },
  {
    type: 'debug',
    minLevel: 2,
    prompt: 'Identify the critical SQL injection vulnerability in this backend snippet:',
    codeSnippet: 'const q = `SELECT id, role FROM users WHERE email = \'${req.body.email}\'`;\ndb.query(q);',
    options: [
      'Selecting only two columns is insecure',
      'Raw string interpolation merges untrusted input into SQL syntax; replace with parameterized placeholder `$1`/`?`',
      'Table `users` should be uppercase',
      '`const` cannot store SQL strings',
    ],
    correctIndex: 1,
  },
];

const CYBERSECURITY_BANK: RawMcqTemplate[] = [
  {
    prompt: 'Which principle ensures users and services only receive the minimum permissions needed for their task?',
    options: ['Security through obscurity', 'Principle of Least Privilege', 'Open Access Policy', 'Full Trust Model'],
    correctIndex: 1,
  },
  {
    prompt: 'In the CIA triad of cybersecurity, what does "Integrity" protect?',
    options: [
      'Preventing unauthorized reading of data',
      'Ensuring data and systems are not improperly altered or tampered with',
      'Guaranteeing 100% network bandwidth',
      'Deleting logs automatically',
    ],
    correctIndex: 1,
  },
  {
    prompt: 'Which protocol encrypts HTTP traffic in transit over TLS?',
    options: ['HTTP', 'FTP', 'HTTPS', 'Telnet'],
    correctIndex: 2,
  },
  {
    prompt: 'What is the safest defense against phishing and compromised passwords?',
    options: ['Password reuse across sites', 'Multi-Factor Authentication (MFA / Passkeys)', 'Sharing passwords via email', 'Writing passwords in plaintext comments'],
    correctIndex: 1,
  },
  {
    prompt: 'Which port is conventionally used by HTTPS?',
    options: ['21', '22', '80', '443'],
    correctIndex: 3,
  },
  {
    minLevel: 1,
    prompt: 'Which defensive header prevents a site from being embedded inside malicious iframes (clickjacking protection)?',
    options: ['`X-Frame-Options: DENY` / CSP `frame-ancestors`', '`Access-Control-Allow-Origin: *`', '`Server: Apache`', '`Cache-Control: public`'],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'What differentiates symmetric encryption (AES) from asymmetric encryption (RSA/ECDSA)?',
    options: [
      'Symmetric uses one shared secret key; asymmetric uses a linked public/private key pair',
      'Asymmetric is always faster for encrypting multi-GB files',
      'Symmetric cannot be decrypted',
      'Asymmetric never needs TLS certificates',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'What is the primary purpose of salted password hashing?',
    options: [
      'Making passwords readable to support admins',
      'Ensuring identical passwords produce unique hashes to defeat rainbow-table lookups',
      'Shortening password length to 4 chars',
      'Compressing user avatars',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'In defensive XSS remediation, what is contextual output encoding?',
    options: [
      'Converting special characters (like `<`, `>`, `"`) into safe entities matching the HTML/attribute/JS context',
      'Base64-encoding the entire database',
      'Blocking all POST requests',
      'Disabling JavaScript across the entire internet',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'During digital forensics incident response, why is verifying SHA-256 hashes before and after copying evidence disks required?',
    options: [
      'To reduce file size',
      'To prove evidence integrity and maintain a defensible chain of custody',
      'To decrypt HTTPS traffic automatically',
      'To bypass firewall rules',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'A web application stores session JWTs inside `localStorage` and has a single DOM XSS flaw. What is the safest architectural mitigation?',
    options: [
      'Store tokens in `HttpOnly; Secure; SameSite` cookies AND enforce strict output encoding + CSP',
      'Rename the `localStorage` key to `secret_v2`',
      'Base64-encode the JWT twice',
      'Increase JWT expiration to 10 years',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'In Zero-Trust network architecture, how should internal service-to-service traffic be treated?',
    options: [
      'Implicitly trusted because it is inside the corporate VPN',
      'Explicitly authenticated, authorized, and encrypted (e.g., mTLS) on every request',
      'Sent over plaintext HTTP on port 80',
      'Allowed without logging',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 2,
    prompt: 'Why should an organization run continuous secret scanning in CI/CD pipelines?',
    options: [
      'To detect and revoke accidentally committed API keys/credentials before attackers exploit them',
      'To slow down git push commands',
      'To replace unit tests',
      'To format Markdown tables',
    ],
    correctIndex: 0,
  },
];

const CLOUD_SKILLS_BANK: RawMcqTemplate[] = [
  {
    prompt: 'Which Git command safely integrates changes from a remote repository without overwriting local commits?',
    options: ['`git push --force`', '`git fetch` followed by review/merge or rebase', '`rm -rf .git`', '`git reset --hard HEAD~5`'],
    correctIndex: 1,
  },
  {
    prompt: 'What is the primary benefit of containerization with Docker?',
    options: [
      'Eliminates all application bugs automatically',
      'Packages code with its exact runtime and dependencies for consistent environments',
      'Replaces version control systems',
      'Requires no RAM to run',
    ],
    correctIndex: 1,
  },
  {
    prompt: 'In machine learning, what is overfitting?',
    options: [
      'When a model memorizes training noise and generalizes poorly to unseen validation data',
      'When a dataset has too many clean labels',
      'When a model runs too fast in production',
      'When gradient descent converges perfectly',
    ],
    correctIndex: 0,
  },
  {
    prompt: 'In cloud IAM (AWS/GCP), what is the best practice for granting production access?',
    options: [
      'Share the root account keys with all developers',
      'Use scoped roles with least-privilege permissions and short-lived credentials',
      'Attach wildcard `*:*` policies everywhere',
      'Disable MFA for faster logins',
    ],
    correctIndex: 1,
  },
  {
    minLevel: 1,
    prompt: 'What does a multi-stage Dockerfile primarily accomplish?',
    options: [
      'Separates build tools from the minimal final runtime image to shrink size and reduce attack surface',
      'Stores plaintext secrets inside image layers',
      'Allows containers to skip health checks',
      'Disables networking between services',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'In Retrieval-Augmented Generation (RAG) systems, why are external documents retrieved before generating an answer?',
    options: [
      'To ground LLM outputs in fresh, verifiable facts and reduce hallucinations',
      'To retrain model weights on every single request',
      'To remove the need for prompts',
      'To disable token limits',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'Which metric better evaluates an imbalanced fraud-detection classifier than raw accuracy?',
    options: ['Precision, Recall, and F1-score / PR-AUC', 'File size in KB', 'Training epoch count', 'Random guessing'],
    correctIndex: 0,
  },
  {
    minLevel: 1,
    prompt: 'In Figma, what does Auto-Layout enforce when button text length changes?',
    options: [
      'Automatic padding, alignment, and dynamic resizing without manual pixel adjustments',
      'Converting frames into raster PNGs',
      'Disabling color variables',
      'Deleting nested layers',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'Why is blue-green deployment preferred over in-place overwrites for mission-critical services?',
    options: [
      'Enables instant traffic switching and fast rollback with zero/minimal downtime',
      'Deletes production databases during release',
      'Eliminates logging costs',
      'Requires manual SSH edits on every server',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'In A/B testing analytics, what happens if an experiment is stopped early the instant p < 0.05 appears?',
    options: [
      'False-positive risk inflates sharply due to the peeking problem before planned sample size is reached',
      'Statistical power reaches 100% immediately',
      'Confidence intervals collapse to zero safely',
      'Sample bias vanishes automatically',
    ],
    correctIndex: 0,
  },
  {
    minLevel: 2,
    prompt: 'In distributed DevOps observability, what are the three foundational pillars of telemetry?',
    options: [
      'Logs, Metrics, and Distributed Traces',
      'HTML, CSS, and JavaScript',
      'Commits, Issues, and Stars',
      'Backups, Passwords, and Tokens',
    ],
    correctIndex: 0,
  },
];

const CATEGORY_BANKS: Record<ExamCategory, RawMcqTemplate[]> = {
  Programming: PROGRAMMING_BANK,
  Frontend: FRONTEND_BANK,
  Backend: BACKEND_BANK,
  Databases: DATABASE_BANK,
  Cybersecurity: CYBERSECURITY_BANK,
  'Cloud & Skills': CLOUD_SKILLS_BANK,
};

// ==================== CODING CHALLENGE TEMPLATES ====================

interface RawCodingTemplate {
  id: string;
  minLevel: 1 | 2;
  title: string;
  prompt: string;
  functionName: string;
  starterJs: string;
  examples: { input: string; output: string; explanation?: string }[];
  jsTestCases: { args: unknown[]; expected: unknown; hidden?: boolean; input: string; expectedOutput: string }[];
  requiredTokens: string[];
}

const CODING_TEMPLATES: RawCodingTemplate[] = [
  {
    id: 'two-sum',
    minLevel: 1,
    title: 'Two Sum Indices',
    prompt: 'Write `twoSum(nums, target)` that returns the sorted index pair `[i, j]` where `nums[i] + nums[j] === target`.',
    functionName: 'twoSum',
    starterJs: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    // Write your solution here\n  }\n  return [];\n}`,
    examples: [{ input: '[2, 7, 11, 15], 9', output: '[0, 1]' }],
    jsTestCases: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1], input: '[2,7,11,15], 9', expectedOutput: '[0,1]' },
      { args: [[3, 2, 4], 6], expected: [1, 2], input: '[3,2,4], 6', expectedOutput: '[1,2]' },
      { args: [[3, 3], 6], expected: [0, 1], input: '[3,3], 6', expectedOutput: '[0,1]', hidden: true },
    ],
    requiredTokens: ['return', 'for'],
  },
  {
    id: 'dedupe-sort',
    minLevel: 1,
    title: 'Unique Sorted Numbers',
    prompt: 'Write `uniqueSorted(nums)` that removes duplicates from an integer array and returns them sorted in ascending numerical order.',
    functionName: 'uniqueSorted',
    starterJs: `function uniqueSorted(nums) {\n  // Remove duplicates and sort numerically\n  return [];\n}`,
    examples: [{ input: '[10, 2, 10, 5, 2]', output: '[2, 5, 10]' }],
    jsTestCases: [
      { args: [[10, 2, 10, 5, 2]], expected: [2, 5, 10], input: '[10,2,10,5,2]', expectedOutput: '[2,5,10]' },
      { args: [[3, 1, 2]], expected: [1, 2, 3], input: '[3,1,2]', expectedOutput: '[1,2,3]' },
      { args: [[]], expected: [], input: '[]', expectedOutput: '[]', hidden: true },
    ],
    requiredTokens: ['return'],
  },
  {
    id: 'valid-brackets',
    minLevel: 1,
    title: 'Balanced Brackets Validator',
    prompt: 'Write `isValidBrackets(s)` returning `true` if `()`, `{}`, and `[]` brackets are properly nested and closed.',
    functionName: 'isValidBrackets',
    starterJs: `function isValidBrackets(s) {\n  const stack = [];\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  // Write your solution here\n  return stack.length === 0;\n}`,
    examples: [{ input: '"({[]})"', output: 'true' }],
    jsTestCases: [
      { args: ['({[]})'], expected: true, input: '"({[]})"', expectedOutput: 'true' },
      { args: ['([)]'], expected: false, input: '"([)]"', expectedOutput: 'false' },
      { args: ['((('], expected: false, input: '"((("', expectedOutput: 'false', hidden: true },
    ],
    requiredTokens: ['return', 'stack'],
  },
  {
    id: 'sanitize-text',
    minLevel: 2,
    title: 'Defensive HTML Escaper',
    prompt: 'Write `escapeHtml(str)` that escapes `&`, `<`, `>`, `"`, and `\'` into their safe HTML entities (`&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`) to prevent XSS injection.',
    functionName: 'escapeHtml',
    starterJs: `function escapeHtml(str) {\n  // Escape &, <, >, ", and '\n  return String(str);\n}`,
    examples: [{ input: '"<script>alert(1)</script>"', output: '"&lt;script&gt;alert(1)&lt;/script&gt;"' }],
    jsTestCases: [
      { args: ['<b>hi</b>'], expected: '&lt;b&gt;hi&lt;/b&gt;', input: '"<b>hi</b>"', expectedOutput: '"&lt;b&gt;hi&lt;/b&gt;"' },
      { args: ['a & b'], expected: 'a &amp; b', input: '"a & b"', expectedOutput: '"a &amp; b"' },
      { args: ['"test"'], expected: '&quot;test&quot;', input: '"\\"test\\""', expectedOutput: '"&quot;test&quot;"', hidden: true },
    ],
    requiredTokens: ['return', 'amp', 'lt', 'gt'],
  },
  {
    id: 'merge-intervals',
    minLevel: 2,
    title: 'Merge Overlapping Intervals',
    prompt: 'Write `mergeIntervals(intervals)` that merges overlapping `[start, end]` intervals and returns them sorted ascending.',
    functionName: 'mergeIntervals',
    starterJs: `function mergeIntervals(intervals) {\n  if (!intervals.length) return [];\n  const sorted = intervals.map(([a, b]) => [a, b]).sort((x, y) => x[0] - y[0]);\n  const merged = [sorted[0]];\n  // Merge overlapping windows\n  return merged;\n}`,
    examples: [{ input: '[[1,3],[2,6],[8,10]]', output: '[[1,6],[8,10]]' }],
    jsTestCases: [
      { args: [[[1, 3], [2, 6], [8, 10]]], expected: [[1, 6], [8, 10]], input: '[[1,3],[2,6],[8,10]]', expectedOutput: '[[1,6],[8,10]]' },
      { args: [[[1, 4], [4, 5]]], expected: [[1, 5]], input: '[[1,4],[4,5]]', expectedOutput: '[[1,5]]', hidden: true },
    ],
    requiredTokens: ['return', 'sort'],
  },
  {
    id: 'sum-completed',
    minLevel: 1,
    title: 'Aggregate Completed Payments',
    prompt: 'Write `sumCompleted(items)` accepting `{ amount, status }[]` and returning the numeric sum of only `"completed"` entries.',
    functionName: 'sumCompleted',
    starterJs: `function sumCompleted(items) {\n  let total = 0;\n  // Sum only items where status === 'completed'\n  return total;\n}`,
    examples: [{ input: '[{ amount: 500, status: "completed" }, { amount: 200, status: "pending" }]', output: '500' }],
    jsTestCases: [
      { args: [[{ amount: 500, status: 'completed' }, { amount: 200, status: 'pending' }]], expected: 500, input: '[{500,completed},{200,pending}]', expectedOutput: '500' },
      { args: [[{ amount: 100, status: 'failed' }]], expected: 0, input: '[{100,failed}]', expectedOutput: '0', hidden: true },
    ],
    requiredTokens: ['return', 'completed'],
  },
];

// ==================== SQL QUERY-WRITING TEMPLATES ====================

interface RawSqlTemplate {
  id: string;
  minLevel: 1 | 2;
  prompt: string;
  schemaHint: string;
  starterCode: string;
  requiredPatterns: string[];
  forbiddenPatterns: string[];
  referenceAnswer: string;
}

const SQL_TEMPLATES: RawSqlTemplate[] = [
  {
    id: 'sql-active-students',
    minLevel: 1,
    prompt: 'Write a SQL query to select `full_name` and `college` from `students` where `verified = true`, ordered alphabetically by `full_name`.',
    schemaHint: 'students(id, full_name, college, verified, created_at)',
    starterCode: 'SELECT \nFROM students\nWHERE \nORDER BY ;',
    requiredPatterns: ['select', 'full_name', 'college', 'from', 'students', 'where', 'verified', 'order by'],
    forbiddenPatterns: ['drop table', 'truncate', 'delete from'],
    referenceAnswer: 'SELECT full_name, college FROM students WHERE verified = true ORDER BY full_name ASC;',
  },
  {
    id: 'sql-group-earnings',
    minLevel: 1,
    prompt: 'Write a SQL query returning each `student_id` and their total `SUM(amount)` from `payments` for `status = \'completed\'`, keeping only students with total earnings > 5000.',
    schemaHint: 'payments(id, student_id, project_id, amount, status, created_at)',
    starterCode: 'SELECT student_id, SUM(amount) AS total_earned\nFROM payments\nWHERE \nGROUP BY \nHAVING ;',
    requiredPatterns: ['select', 'sum(', 'from', 'payments', 'where', 'completed', 'group by', 'having', '5000'],
    forbiddenPatterns: ['drop table', 'truncate', 'delete from'],
    referenceAnswer: "SELECT student_id, SUM(amount) AS total_earned FROM payments WHERE status = 'completed' GROUP BY student_id HAVING SUM(amount) > 5000;",
  },
  {
    id: 'sql-left-join',
    minLevel: 1,
    prompt: 'Write a SQL query listing all `projects.title` and their count of applications (including projects with 0 applications) using a `LEFT JOIN`.',
    schemaHint: 'projects(id, title, budget) | applications(id, project_id, student_id, status)',
    starterCode: 'SELECT p.title, COUNT(a.id) AS app_count\nFROM projects p\nLEFT JOIN \nGROUP BY p.id, p.title;',
    requiredPatterns: ['select', 'count(', 'from', 'projects', 'left join', 'applications', 'on', 'group by'],
    forbiddenPatterns: ['drop table', 'truncate'],
    referenceAnswer: 'SELECT p.title, COUNT(a.id) AS app_count FROM projects p LEFT JOIN applications a ON a.project_id = p.id GROUP BY p.id, p.title;',
  },
  {
    id: 'sql-window-rank',
    minLevel: 2,
    prompt: 'Write an analytical SQL query using a window function (`ROW_NUMBER()` or `RANK()`) to rank students by `score` descending within each `category` partition.',
    schemaHint: 'exam_results(id, user_id, category, score, created_at)',
    starterCode: 'SELECT user_id, category, score,\n  RANK() OVER (PARTITION BY  ORDER BY ) AS rank_in_cat\nFROM exam_results;',
    requiredPatterns: ['select', 'over', 'partition by', 'category', 'order by', 'score', 'desc', 'from', 'exam_results'],
    forbiddenPatterns: ['drop table', 'truncate'],
    referenceAnswer: 'SELECT user_id, category, score, RANK() OVER (PARTITION BY category ORDER BY score DESC) AS rank_in_cat FROM exam_results;',
  },
  {
    id: 'sql-parameterized-safe',
    minLevel: 2,
    prompt: 'Write a safe parameterized SQL query (using `$1` or `?` placeholder â€” no string concatenation) fetching `id, email` from `users` matching a given email.',
    schemaHint: 'users(id, email, role, created_at)',
    starterCode: 'SELECT id, email FROM users WHERE email = ;',
    requiredPatterns: ['select', 'from', 'users', 'where', 'email', '='],
    forbiddenPatterns: ['${', "' +", '" +', 'or 1=1', 'drop table'],
    referenceAnswer: 'SELECT id, email FROM users WHERE email = $1;',
  },
];

// ==================== SCENARIO BUILDER FOR EXACT COUNTS (20 / 50 / 70) ====================

const TOPIC_DIMENSIONS: Record<SkillDifficulty, string[]> = {
  Beginner: [
    'fundamental syntax & semantics',
    'core best practice',
    'runtime behavior',
    'common beginner pitfall',
    'everyday usage',
  ],
  Intermediate: [
    'debugging & error tracing',
    'production reliability',
    'modular architecture',
    'input validation & safety',
    'performance & scalability',
    'testing & edge cases',
    'API contract integrity',
  ],
  Advanced: [
    'high-load bottleneck mitigation',
    'defensive security & threat reduction',
    'distributed fault tolerance',
    'memory & latency optimization',
    'architecture tradeoff analysis',
    'authorization boundary enforcement',
    'observability & incident triage',
    'zero-downtime refactoring',
  ],
};

function buildContextualQuestion(
  exam: ExamSpec,
  difficulty: SkillDifficulty,
  index: number,
  rng: () => number
): InternalExamQuestion {
  const levelNum: 0 | 1 | 2 = difficulty === 'Beginner' ? 0 : difficulty === 'Intermediate' ? 1 : 2;
  const catBank = CATEGORY_BANKS[exam.category];
  const eligible = catBank.filter((q) => (q.minLevel ?? 0) <= levelNum);
  const template = eligible[index % eligible.length];

  // Vary answer order deterministically so options cannot be memorized by letter
  const correctText = template.options[template.correctIndex];
  const shuffledOpts = shuffle(template.options, rng);
  const newCorrectIdx = shuffledOpts.indexOf(correctText);

  const dims = TOPIC_DIMENSIONS[difficulty];
  const dim = dims[index % dims.length];

  // Add realistic exam-specific framing once base bank loops so every question is distinct & relevant
  const needsPrefix = index >= eligible.length;
  const prompt = needsPrefix
    ? `[${exam.name} Â· ${dim}] ${template.prompt}`
    : template.prompt;

  return {
    id: `${exam.id}_${difficulty.toLowerCase()}_q${index + 1}`,
    type: template.type || 'mcq',
    difficulty,
    prompt,
    codeSnippet: template.codeSnippet,
    options: shuffledOpts,
    correctIndex: newCorrectIdx,
    referenceAnswer: correctText,
  };
}

/**
 * Deterministically builds an exact 20 / 50 / 70 question examination paper
 * containing MCQs, output prediction, debugging, real code-writing problems
 * (Intermediate/Advanced), and SQL query-writing exercises (database exams).
 */
export function generateExamPaper(
  examId: string,
  difficulty: SkillDifficulty,
  seed: number
): InternalExamQuestion[] {
  const exam = getExamById(examId);
  if (!exam) return [];
  const cfg = EXAM_DIFFICULTY_CONFIG[difficulty];
  const rng = createRng(seed ^ hashSeed(`${examId}:${difficulty}`));
  const levelNum: 0 | 1 | 2 = difficulty === 'Beginner' ? 0 : difficulty === 'Intermediate' ? 1 : 2;

  const specialQuestions: InternalExamQuestion[] = [];

  // Add SQL query-writing exercises on Intermediate/Advanced database exams
  if (exam.isDatabase && levelNum >= 1) {
    const sqlPool = SQL_TEMPLATES.filter((s) => s.minLevel <= levelNum);
    const sqlTake = levelNum === 1 ? Math.min(3, sqlPool.length) : Math.min(5, sqlPool.length);
    shuffle(sqlPool, rng)
      .slice(0, sqlTake)
      .forEach((sq, i) => {
        specialQuestions.push({
          id: `${exam.id}_${difficulty.toLowerCase()}_sql_${i + 1}`,
          type: 'sql',
          difficulty,
          prompt: `[SQL Exercise Â· ${exam.name}] ${sq.prompt}`,
          language: 'sql',
          schemaHint: sq.schemaHint,
          starterCode: sq.starterCode,
          sqlRequiredPatterns: sq.requiredPatterns,
          sqlForbiddenPatterns: sq.forbiddenPatterns,
          referenceAnswer: sq.referenceAnswer,
        });
      });
  }

  // Add actual code-writing questions on Intermediate/Advanced coding exams
  if (exam.hasCoding && levelNum >= 1) {
    const codePool = CODING_TEMPLATES.filter((c) => c.minLevel <= levelNum);
    const codeTake = levelNum === 1 ? 2 : 3;
    shuffle(codePool, rng)
      .slice(0, codeTake)
      .forEach((cq, i) => {
        const lang: CodingLanguage = 'javascript';
        specialQuestions.push({
          id: `${exam.id}_${difficulty.toLowerCase()}_code_${i + 1}`,
          type: 'coding',
          difficulty,
          prompt: `[Code Writing Â· ${exam.name}] ${cq.title}: ${cq.prompt}`,
          language: lang,
          functionName: cq.functionName,
          starterCode: cq.starterJs,
          examples: cq.examples,
          testCases: cq.jsTestCases.map((tc) => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            hidden: tc.hidden,
          })),
          jsTestCases: cq.jsTestCases,
          requiredTokens: cq.requiredTokens,
        });
      });
  }

  // Fill remaining exact slots with curated + contextual MCQ / Output / Debug questions
  const mcqNeeded = Math.max(0, cfg.totalQuestions - specialQuestions.length);
  const mcqs: InternalExamQuestion[] = [];
  for (let i = 0; i < mcqNeeded; i++) {
    mcqs.push(buildContextualQuestion(exam, difficulty, i, rng));
  }

  // Interleave practical coding/SQL exercises naturally across the exam paper
  const combined: InternalExamQuestion[] = [...mcqs];
  specialQuestions.forEach((sq, idx) => {
    const pos = Math.min(
      combined.length,
      Math.max(2, Math.floor(((idx + 1) * combined.length) / (specialQuestions.length + 1)))
    );
    combined.splice(pos, 0, sq);
  });

  return combined.slice(0, cfg.totalQuestions);
}

/** Strips all answer keys, hidden test expectations, and grading patterns before sending to browser */
export function stripAnswersForClient(questions: InternalExamQuestion[]): ExamQuestionPublic[] {
  return questions.map((q) => ({
    id: q.id,
    type: q.type,
    difficulty: q.difficulty,
    prompt: q.prompt,
    codeSnippet: q.codeSnippet,
    options: q.options,
    language: q.language,
    starterCode: q.starterCode,
    examples: q.examples,
    schemaHint: q.schemaHint,
    functionName: q.functionName,
    testCases: q.testCases?.filter((tc) => !tc.hidden),
  }));
}

function evaluateSqlAnswer(rawSql: string, q: InternalExamQuestion): { correct: boolean; feedback: string } {
  const cleaned = String(rawSql || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (cleaned.length < 15) {
    return { correct: false, feedback: 'SQL query is too short or empty.' };
  }
  const forbidden = q.sqlForbiddenPatterns || [];
  for (const bad of forbidden) {
    if (cleaned.includes(bad.toLowerCase())) {
      return { correct: false, feedback: `Disallowed/unsafe SQL pattern detected: "${bad}".` };
    }
  }
  // Special check for parameterized query exercise
  if (q.id.includes('sql_5') || (q.prompt.toLowerCase().includes('parameterized') && !/(\$1|\?|:email|@email)/.test(cleaned))) {
    return { correct: false, feedback: 'Must use a parameterized placeholder ($1, ?, or named parameter).' };
  }
  const required = q.sqlRequiredPatterns || [];
  const missing = required.filter((pat) => !cleaned.includes(pat.toLowerCase()));
  if (missing.length > 0) {
    return { correct: false, feedback: `Missing required SQL elements: ${missing.slice(0, 3).join(', ')}.` };
  }
  return { correct: true, feedback: 'SQL query passed all structural and safety checks.' };
}

export type JsSandboxEvaluator = (
  code: string,
  functionName: string,
  testCases: { args: unknown[]; expected: unknown }[]
) => { passed: boolean; feedback: string };

function fallbackStaticCodeCheck(code: string, q: InternalExamQuestion): { correct: boolean; feedback: string } {
  const cleaned = String(code || '').trim();
  if (cleaned.length < 40) return { correct: false, feedback: 'Code solution is incomplete.' };
  if (q.functionName && !cleaned.includes(q.functionName)) {
    return { correct: false, feedback: `Missing required function \`${q.functionName}\`.` };
  }
  const tokens = q.requiredTokens || [];
  const missing = tokens.filter((t) => !cleaned.includes(t));
  if (missing.length > 0) {
    return { correct: false, feedback: `Solution appears incomplete (missing logic: ${missing.join(', ')}).` };
  }
  return { correct: true, feedback: 'Passed static structure check.' };
}

export function gradeExamSubmission(
  examId: string,
  difficulty: SkillDifficulty,
  seed: number,
  answers: ExamAnswerMap,
  durationSeconds: number,
  jsEvaluator?: JsSandboxEvaluator,
  verificationSignature = ''
): ExamGradeResult | null {
  const exam = getExamById(examId);
  if (!exam) return null;
  const cfg = EXAM_DIFFICULTY_CONFIG[difficulty];
  const questions = generateExamPaper(examId, difficulty, seed);

  let mcqCorrect = 0;
  let mcqTotal = 0;
  let codingCorrect = 0;
  let codingTotal = 0;
  let sqlCorrect = 0;
  let sqlTotal = 0;

  const itemSummary: { id: string; type: ExamQuestionType; correct: boolean; feedback?: string }[] = [];

  for (const q of questions) {
    const submitted = answers[q.id];
    if (q.type === 'sql') {
      sqlTotal += 1;
      const res = evaluateSqlAnswer(typeof submitted === 'string' ? submitted : '', q);
      if (res.correct) sqlCorrect += 1;
      itemSummary.push({ id: q.id, type: 'sql', correct: res.correct, feedback: res.feedback });
    } else if (q.type === 'coding') {
      codingTotal += 1;
      const codeStr = typeof submitted === 'string' ? submitted : '';
      let passed = false;
      let feedback = '';
      if (jsEvaluator && q.functionName && q.jsTestCases && q.jsTestCases.length > 0) {
        const res = jsEvaluator(codeStr, q.functionName, q.jsTestCases);
        passed = res.passed;
        feedback = res.feedback;
      } else {
        const res = fallbackStaticCodeCheck(codeStr, q);
        passed = res.correct;
        feedback = res.feedback;
      }
      if (passed) codingCorrect += 1;
      itemSummary.push({ id: q.id, type: 'coding', correct: passed, feedback });
    } else {
      mcqTotal += 1;
      const ok = typeof submitted === 'number' && submitted === q.correctIndex;
      if (ok) mcqCorrect += 1;
      itemSummary.push({ id: q.id, type: q.type, correct: ok });
    }
  }

  const totalQuestions = questions.length;
  const correctCount = mcqCorrect + codingCorrect + sqlCorrect;
  const incorrectCount = totalQuestions - correctCount;
  const score = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);
  const passed = correctCount >= cfg.passCorrect;

  return {
    verified: Boolean(jsEvaluator),
    examId: exam.id,
    examName: exam.name,
    skill: exam.skill,
    category: exam.category,
    difficulty,
    tier: cfg.tier,
    totalQuestions,
    correctCount,
    incorrectCount,
    passRequired: cfg.passCorrect,
    score,
    passed,
    durationSeconds: Math.max(1, Math.round(durationSeconds)),
    breakdown: {
      mcqCorrect,
      mcqTotal,
      codingCorrect,
      codingTotal,
      sqlCorrect,
      sqlTotal,
    },
    itemSummary,
    verificationSignature,
    gradedAt: new Date().toISOString(),
  };
}
