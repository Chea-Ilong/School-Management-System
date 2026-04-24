const BASE_URL = process.env.LOAD_BASE_URL || 'http://127.0.0.1:5000/api';
const CONCURRENCY = Math.max(1, Number(process.env.LOAD_CONCURRENCY || 100));
const DURATION_SEC = Math.max(5, Number(process.env.LOAD_DURATION_SEC || 60));
const THINK_TIME_MS_MIN = Math.max(0, Number(process.env.LOAD_THINK_MIN_MS || 15));
const THINK_TIME_MS_MAX = Math.max(THINK_TIME_MS_MIN, Number(process.env.LOAD_THINK_MAX_MS || 120));
const REQUEST_TIMEOUT_MS = Math.max(1000, Number(process.env.LOAD_REQUEST_TIMEOUT_MS || 8000));
const MAX_FAIL_RATE = Number(process.env.LOAD_MAX_FAIL_RATE || 0.05);
const MAX_P95_MS = Number(process.env.LOAD_MAX_P95_MS || 1200);
const MIN_REQUESTS = Math.max(1, Number(process.env.LOAD_MIN_REQUESTS || 200));
const JSON_OUTPUT = process.env.LOAD_JSON === 'true';

const CREDENTIALS = {
  teacher: {
    email: process.env.LOAD_TEACHER_EMAIL || 'teacher@school.local',
    password: process.env.LOAD_TEACHER_PASSWORD || 'Teacher123!'
  },
  student: {
    email: process.env.LOAD_STUDENT_EMAIL || 'student@school.local',
    password: process.env.LOAD_STUDENT_PASSWORD || 'Student123!'
  },
  admin: {
    email: process.env.LOAD_ADMIN_EMAIL || 'admin@school.local',
    password: process.env.LOAD_ADMIN_PASSWORD || 'Admin123!'
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const choose = (items) => items[Math.floor(Math.random() * items.length)];

const scenarios = [
  { role: 'teacher', method: 'GET', path: '/analytics/attendance-summary', weight: 12 },
  { role: 'teacher', method: 'GET', path: '/analytics/attendance-trends', weight: 10 },
  { role: 'teacher', method: 'GET', path: '/analytics/top-performing-students', weight: 8 },
  { role: 'teacher', method: 'GET', path: '/attendance', weight: 14 },
  { role: 'teacher', method: 'GET', path: '/grades', weight: 10 },
  { role: 'student', method: 'GET', path: '/assignments', weight: 16 },
  { role: 'student', method: 'GET', path: '/quizzes', weight: 10 },
  { role: 'student', method: 'GET', path: '/timetable', weight: 8 },
  { role: 'student', method: 'GET', path: '/notifications', weight: 8 },
  { role: 'student', method: 'GET', path: '/direct-messages', weight: 4 }
];

const expandedScenarios = scenarios.flatMap((scenario) => Array.from({ length: scenario.weight }, () => scenario));

const metrics = {
  start: Date.now(),
  requests: 0,
  ok: 0,
  failed: 0,
  timedOut: 0,
  statusCounts: new Map(),
  endpointLatency: new Map()
};

const record = ({ endpoint, status, latencyMs, ok, timedOut = false }) => {
  metrics.requests += 1;
  if (ok) {
    metrics.ok += 1;
  } else {
    metrics.failed += 1;
  }
  if (timedOut) {
    metrics.timedOut += 1;
  }

  metrics.statusCounts.set(status, (metrics.statusCounts.get(status) || 0) + 1);

  const bucket = metrics.endpointLatency.get(endpoint) || [];
  bucket.push(latencyMs);
  metrics.endpointLatency.set(endpoint, bucket);
};

const percentile = (values, p) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
};

const login = async ({ email, password }) => {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Login failed for ${email} (${response.status}): ${body}`);
  }

  const payload = await response.json();
  const token = payload?.data?.token;
  if (!token) {
    throw new Error(`Login payload missing token for ${email}`);
  }

  return token;
};

const performRequest = async (scenario, tokens) => {
  const started = Date.now();
  const endpoint = `${scenario.method} ${scenario.path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${BASE_URL}${scenario.path}`, {
      method: scenario.method,
      headers: {
        Authorization: `Bearer ${tokens[scenario.role]}`
      },
      signal: controller.signal
    });

    const latency = Date.now() - started;
    record({ endpoint, status: response.status, latencyMs: latency, ok: response.ok });
  } catch (error) {
    const latency = Date.now() - started;
    const timedOut = String(error?.name || '').toLowerCase() === 'aborterror';
    record({ endpoint, status: timedOut ? 'TIMEOUT' : 'ERROR', latencyMs: latency, ok: false, timedOut });
  } finally {
    clearTimeout(timeout);
  }
};

const runWorker = async (workerId, endTime, tokens) => {
  while (Date.now() < endTime) {
    const scenario = choose(expandedScenarios);
    await performRequest(scenario, tokens);

    const jitter = THINK_TIME_MS_MIN + Math.floor(Math.random() * (THINK_TIME_MS_MAX - THINK_TIME_MS_MIN + 1));
    if (jitter > 0) {
      await sleep(jitter);
    }
  }

  return workerId;
};

const printSummary = () => {
  const durationSec = (Date.now() - metrics.start) / 1000;
  const rps = durationSec > 0 ? (metrics.requests / durationSec).toFixed(2) : '0.00';
  const failRate = metrics.requests > 0 ? ((metrics.failed / metrics.requests) * 100).toFixed(2) : '0.00';

  console.log('\n=== Load Test Summary ===');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Concurrency: ${CONCURRENCY}`);
  console.log(`Duration: ${durationSec.toFixed(1)}s`);
  console.log(`Requests: ${metrics.requests}`);
  console.log(`RPS: ${rps}`);
  console.log(`Success: ${metrics.ok}`);
  console.log(`Failed: ${metrics.failed} (${failRate}%)`);
  console.log(`Timeouts: ${metrics.timedOut}`);

  console.log('\nStatus counts:');
  for (const [status, count] of [...metrics.statusCounts.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0])))) {
    console.log(`  ${status}: ${count}`);
  }

  console.log('\nEndpoint latency (ms):');
  for (const [endpoint, values] of metrics.endpointLatency.entries()) {
    if (!values.length) continue;
    const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
    const p95 = percentile(values, 95);
    const p99 = percentile(values, 99);
    const max = Math.max(...values);
    console.log(`  ${endpoint} -> avg=${avg.toFixed(1)} p95=${p95.toFixed(1)} p99=${p99.toFixed(1)} max=${max.toFixed(1)} n=${values.length}`);
  }
};

const collectAllLatencies = () => {
  const all = [];
  for (const values of metrics.endpointLatency.values()) {
    all.push(...values);
  }
  return all;
};

const buildSummary = () => {
  const durationSec = (Date.now() - metrics.start) / 1000;
  const failRate = metrics.requests > 0 ? metrics.failed / metrics.requests : 1;
  const allLatencies = collectAllLatencies();
  const p95 = percentile(allLatencies, 95);
  const p99 = percentile(allLatencies, 99);

  return {
    baseUrl: BASE_URL,
    concurrency: CONCURRENCY,
    durationSec,
    requests: metrics.requests,
    success: metrics.ok,
    failed: metrics.failed,
    failRate,
    timedOut: metrics.timedOut,
    p95,
    p99,
    thresholds: {
      maxFailRate: MAX_FAIL_RATE,
      maxP95Ms: MAX_P95_MS,
      minRequests: MIN_REQUESTS
    }
  };
};

const main = async () => {
  console.log(`Starting load test at ${BASE_URL} with concurrency=${CONCURRENCY}, duration=${DURATION_SEC}s`);

  const [teacherToken, studentToken, adminToken] = await Promise.all([
    login(CREDENTIALS.teacher),
    login(CREDENTIALS.student),
    login(CREDENTIALS.admin)
  ]);

  const tokens = {
    teacher: teacherToken,
    student: studentToken,
    admin: adminToken
  };

  const endTime = Date.now() + DURATION_SEC * 1000;
  await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => runWorker(i + 1, endTime, tokens)));

  printSummary();
  const summary = buildSummary();
  const hasEnoughRequests = summary.requests >= MIN_REQUESTS;
  const withinFailRate = summary.failRate <= MAX_FAIL_RATE;
  const withinP95 = summary.p95 <= MAX_P95_MS;

  if (JSON_OUTPUT) {
    console.log('\n=== Load Gate JSON ===');
    console.log(JSON.stringify(summary, null, 2));
  }

  if (!hasEnoughRequests || !withinFailRate || !withinP95) {
    process.exitCode = 1;
    console.error('\nLoad gate failed:', {
      hasEnoughRequests,
      withinFailRate,
      withinP95
    });
    return;
  }

  process.exitCode = 0;
};

main().catch((error) => {
  console.error('Load test failed:', error);
  process.exit(1);
});
