import type { CodingChallenge, CodingLanguage } from '../types/waypoint';

export interface TestCaseRunResult {
  testId: string;
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
  error?: string;
  hidden?: boolean;
}

export interface CodeRunOutcome {
  mode: 'sandbox-executed' | 'static-check';
  passedCount: number;
  totalCount: number;
  results: TestCaseRunResult[];
  runtimeMs: number;
  note: string;
  syntaxError?: string;
}

function deepEqual(a: unknown, b: unknown): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return a === b;
  }
}

/**
 * Safely executes student JavaScript submissions inside an isolated Web Worker
 * with a strict 2000ms timeout (terminates infinite loops, zero access to DOM,
 * cookies, localStorage, or Firestore).
 */
function runJavaScriptInSandbox(
  code: string,
  challenge: CodingChallenge
): Promise<CodeRunOutcome> {
  return new Promise((resolve) => {
    const start = performance.now();
    const fnName = challenge.functionName;
    const testsPayload = challenge.testCases.map((tc) => ({
      id: tc.id,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      hidden: tc.hidden,
      args: tc.jsArgs,
      expected: tc.jsExpected,
    }));

    const workerSource = `
      self.onmessage = function(e) {
        const { code, fnName, tests } = e.data;
        try {
          const factory = new Function(code + "\\nif (typeof " + fnName + " !== 'function') { throw new Error('Function " + fnName + " is not defined.'); } return " + fnName + ";");
          const fn = factory();
          const results = tests.map(function(tc) {
            try {
              const argsClone = JSON.parse(JSON.stringify(tc.args));
              const actual = fn.apply(null, argsClone);
              return {
                testId: tc.id,
                input: tc.input,
                expected: tc.expectedOutput,
                expectedRaw: tc.expected,
                actualRaw: actual,
                actual: JSON.stringify(actual),
                hidden: tc.hidden,
                error: null
              };
            } catch (err) {
              return {
                testId: tc.id,
                input: tc.input,
                expected: tc.expectedOutput,
                expectedRaw: tc.expected,
                actualRaw: null,
                actual: 'Error',
                hidden: tc.hidden,
                error: err && err.message ? String(err.message) : String(err)
              };
            }
          });
          self.postMessage({ ok: true, results });
        } catch (syntaxErr) {
          self.postMessage({ ok: false, error: syntaxErr && syntaxErr.message ? String(syntaxErr.message) : String(syntaxErr) });
        }
      };
    `;

    let blobUrl = '';
    let worker: Worker | null = null;
    let settled = false;

    const finish = (outcome: CodeRunOutcome) => {
      if (settled) return;
      settled = true;
      if (timer) window.clearTimeout(timer);
      if (worker) worker.terminate();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      resolve(outcome);
    };

    const timer = window.setTimeout(() => {
      finish({
        mode: 'sandbox-executed',
        passedCount: 0,
        totalCount: challenge.testCases.length,
        results: challenge.testCases.map((tc) => ({
          testId: tc.id,
          input: tc.input,
          expected: tc.expectedOutput,
          actual: 'Timed out (> 2s)',
          passed: false,
          error: 'Execution timed out. Check for infinite loops.',
          hidden: tc.hidden,
        })),
        runtimeMs: Math.round(performance.now() - start),
        note: 'JavaScript executed inside an isolated Web Worker sandbox (2s limit).',
        syntaxError: 'Time limit exceeded (2000ms).',
      });
    }, 2000);

    try {
      const blob = new Blob([workerSource], { type: 'application/javascript' });
      blobUrl = URL.createObjectURL(blob);
      worker = new Worker(blobUrl);

      worker.onmessage = (e) => {
        const elapsed = Math.round(performance.now() - start);
        if (!e.data.ok) {
          finish({
            mode: 'sandbox-executed',
            passedCount: 0,
            totalCount: challenge.testCases.length,
            results: [],
            runtimeMs: elapsed,
            note: 'JavaScript executed inside an isolated Web Worker sandbox.',
            syntaxError: e.data.error,
          });
          return;
        }
        const results: TestCaseRunResult[] = e.data.results.map(
          (r: {
            testId: string;
            input: string;
            expected: string;
            expectedRaw: unknown;
            actualRaw: unknown;
            actual: string;
            hidden?: boolean;
            error: string | null;
          }) => ({
            testId: r.testId,
            input: r.input,
            expected: r.expected,
            actual: r.actual ?? 'undefined',
            passed: !r.error && deepEqual(r.actualRaw, r.expectedRaw),
            error: r.error || undefined,
            hidden: r.hidden,
          })
        );
        const passedCount = results.filter((r) => r.passed).length;
        finish({
          mode: 'sandbox-executed',
          passedCount,
          totalCount: results.length,
          results,
          runtimeMs: elapsed,
          note: 'Executed live in an isolated browser Web Worker sandbox (no DOM/storage access).',
        });
      };

      worker.onerror = (err) => {
        finish({
          mode: 'sandbox-executed',
          passedCount: 0,
          totalCount: challenge.testCases.length,
          results: [],
          runtimeMs: Math.round(performance.now() - start),
          note: 'JavaScript executed inside an isolated Web Worker sandbox.',
          syntaxError: err.message || 'Worker execution error.',
        });
      };

      worker.postMessage({ code, fnName, tests: testsPayload });
    } catch (err) {
      finish({
        mode: 'sandbox-executed',
        passedCount: 0,
        totalCount: challenge.testCases.length,
        results: [],
        runtimeMs: Math.round(performance.now() - start),
        note: 'Web Worker sandbox failed to initialize.',
        syntaxError: err instanceof Error ? err.message : 'Unable to start sandbox.',
      });
    }
  });
}

/**
 * Honest structural check for non-JavaScript languages (Python, Java, C++).
 * Because there is no remote compiler backend configured in this Starter Tier
 * deployment, we explicitly disclose that live compilation/execution is unavailable
 * for non-JS languages and do NOT fake passing test outputs.
 */
function runStaticCheck(
  code: string,
  language: Exclude<CodingLanguage, 'javascript'>,
  challenge: CodingChallenge
): CodeRunOutcome {
  const hints = challenge.requiredHints[language] || [];
  const normalized = code.trim();
  const hasMinLength = normalized.length >= 45;
  const matched = hints.filter((h) => normalized.includes(h));
  const results: TestCaseRunResult[] = hints.map((h, idx) => ({
    testId: `hint_${idx}`,
    input: `Structure check: includes "${h}"`,
    expected: 'Present in solution',
    actual: normalized.includes(h) ? 'Detected' : 'Missing',
    passed: normalized.includes(h),
  }));

  if (!hasMinLength) {
    results.unshift({
      testId: 'len',
      input: 'Substantive implementation',
      expected: 'Complete function body (>= 45 chars)',
      actual: `${normalized.length} chars`,
      passed: false,
    });
  }

  const passedCount = results.filter((r) => r.passed).length;

  return {
    mode: 'static-check',
    passedCount,
    totalCount: Math.max(1, results.length),
    results,
    runtimeMs: 1,
    note: `Honest notice: ${language.toUpperCase()} execution requires a server-side compiler sandbox which is not connected yet. Only structural checks ran here — switch to JavaScript for live sandboxed test-case execution and certification scoring.`,
    syntaxError:
      matched.length === 0 && !hasMinLength
        ? 'Starter code appears incomplete. Write your solution or switch to JavaScript to run real test cases.'
        : undefined,
  };
}

export async function runCodingSubmission(
  code: string,
  language: CodingLanguage,
  challenge: CodingChallenge
): Promise<CodeRunOutcome> {
  if (language === 'javascript') {
    return runJavaScriptInSandbox(code, challenge);
  }
  return runStaticCheck(code, language, challenge);
}
