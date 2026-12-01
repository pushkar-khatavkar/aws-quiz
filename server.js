#!/usr/bin/env node
/**
 * AWS Exam Prep server. No dependencies: Node.js 18+ only.
 *
 *   TEACHER_PASSWORD=choose-a-strong-one node server.js
 *
 * Environment variables:
 *   PORT              default 3000
 *   HOST              default 0.0.0.0
 *   TEACHER_PASSWORD  password for the teacher dashboard (a random one is generated and printed if unset)
 *   SESSION_SECRET    secret for signing teacher sessions (random per start if unset; teachers then sign in again after a restart)
 *   DATA_DIR          where attempts are stored, default ./data
 */
'use strict';

const http = require('http');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const { EXAMS, domainTargets } = require('./shared/exams.js');
const SCORING = require('./shared/scoring.js');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const SHARED_DIR = path.join(ROOT, 'shared');
const QUESTIONS_DIR = path.join(ROOT, 'questions');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const ATTEMPTS_FILE = path.join(DATA_DIR, 'attempts.json');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY_BYTES = 512 * 1024;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

let TEACHER_PASSWORD = process.env.TEACHER_PASSWORD || '';
if (!TEACHER_PASSWORD) {
  TEACHER_PASSWORD = crypto.randomBytes(9).toString('base64url');
  console.warn(`\n[warn] TEACHER_PASSWORD is not set. Generated a temporary one for this run: ${TEACHER_PASSWORD}\n`);
}
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// ───────────────────────── Question bank ─────────────────────────
/** bank[examCode] = { papers: [{ paper, title, questions }], byId: Map } */
const bank = {};

function loadBank() {
  for (const code of Object.keys(EXAMS)) bank[code] = { papers: [], byId: new Map() };
  for (const code of fs.readdirSync(QUESTIONS_DIR)) {
    const dir = path.join(QUESTIONS_DIR, code);
    if (!EXAMS[code] || !fs.statSync(dir).isDirectory()) continue;
    const files = fs.readdirSync(dir).filter((f) => /^paper-\d+\.json$/.test(f)).sort();
    for (const file of files) {
      const paper = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      if (paper.exam !== code) throw new Error(`${file}: exam "${paper.exam}" does not match folder ${code}`);
      for (const q of paper.questions) {
        if (bank[code].byId.has(q.id)) throw new Error(`Duplicate question id ${q.id} in ${code}/${file}`);
        bank[code].byId.set(q.id, Object.assign({ paper: paper.paper }, q));
      }
      bank[code].papers.push({ paper: paper.paper, title: paper.title, questions: paper.questions });
    }
    bank[code].papers.sort((a, b) => a.paper - b.paper);
  }
  for (const [code, b] of Object.entries(bank)) {
    console.log(`Loaded ${code}: ${b.papers.length} paper(s), ${b.byId.size} questions`);
  }
}

// Pre-compress each exam's bank once; it does not change while the server runs.
const bankPayload = {};
function buildBankPayloads() {
  for (const [code, b] of Object.entries(bank)) {
    const json = Buffer.from(JSON.stringify({ exam: code, papers: b.papers }));
    bankPayload[code] = { json, gzip: zlib.gzipSync(json) };
  }
}

// ───────────────────────── Attempt store ─────────────────────────
let attempts = [];
let deletedClientIds = new Set();
let studentDeletedBefore = new Map();
let writeChain = Promise.resolve();

function loadAttempts() {
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  if (!fs.existsSync(ATTEMPTS_FILE)) return;

  const stored = JSON.parse(fs.readFileSync(ATTEMPTS_FILE, 'utf8'));
  // v1 stored a bare array. v2 also persists deletion tombstones so an offline
  // browser retry cannot recreate a result that a teacher already deleted.
  if (Array.isArray(stored)) {
    attempts = stored;
  } else if (stored && stored.version === 2 && Array.isArray(stored.attempts)) {
    attempts = stored.attempts;
    deletedClientIds = new Set(Array.isArray(stored.deletedClientIds) ? stored.deletedClientIds : []);
    studentDeletedBefore = new Map(Object.entries(stored.studentDeletedBefore || {}));
  } else {
    throw new Error(`${ATTEMPTS_FILE} does not contain a supported attempt-store format.`);
  }
  console.log(`Loaded ${attempts.length} stored attempt(s) from ${ATTEMPTS_FILE}`);
}

function storePayload(state) {
  return JSON.stringify({
    version: 2,
    attempts: state.attempts,
    deletedClientIds: Array.from(state.deletedClientIds),
    studentDeletedBefore: Object.fromEntries(state.studentDeletedBefore),
  });
}

/**
 * Serialize a state mutation and its atomic file replacement. Global memory is
 * updated only after the rename succeeds, and failures propagate to the route.
 */
function commitStore(mutator) {
  const operation = writeChain.then(async () => {
    const draft = {
      attempts: attempts.slice(),
      deletedClientIds: new Set(deletedClientIds),
      studentDeletedBefore: new Map(studentDeletedBefore),
    };
    const outcome = mutator(draft);
    const changed = !outcome || outcome.changed !== false;
    const result = outcome && Object.prototype.hasOwnProperty.call(outcome, 'value') ? outcome.value : outcome;
    if (!changed) return result;

    const tmp = `${ATTEMPTS_FILE}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    await fsp.writeFile(tmp, storePayload(draft), { mode: 0o600 });
    await fsp.rename(tmp, ATTEMPTS_FILE);
    attempts = draft.attempts;
    deletedClientIds = draft.deletedClientIds;
    studentDeletedBefore = draft.studentDeletedBefore;
    return result;
  });

  // Keep the queue usable after a failed operation, but return the original
  // rejecting promise so the HTTP handler never reports a failed write as saved.
  writeChain = operation.catch((e) => {
    if (!(e instanceof HttpError)) console.error('[error] failed to save attempts:', e);
  });
  return operation;
}

// ───────────────────────── Validation ─────────────────────────
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function cleanName(value) {
  if (typeof value !== 'string') throw new HttpError(400, 'Student name is required.');
  const name = value.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (name.length < 2 || name.length > 60) throw new HttpError(400, 'Student name must be 2–60 characters.');
  if (!/^[\p{L}\p{M}0-9 .'’\-‐-―]+$/u.test(name)) {
    throw new HttpError(400, 'Student name can contain letters, numbers, spaces, dots, apostrophes, and hyphens.');
  }
  return name;
}

const studentKey = (name) => name.toLocaleLowerCase('en');

function toTimestamp(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
}

function validateAttempt(body) {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Expected a JSON object.');
  const studentName = cleanName(body.student);
  const exam = EXAMS[body.examCode];
  if (!exam) throw new HttpError(400, 'Unknown exam.');
  const mode = body.mode === 'exam' ? 'exam' : body.mode === 'practice' ? 'practice' : null;
  if (!mode) throw new HttpError(400, 'Mode must be "exam" or "practice".');
  const paper = body.paper === null || body.paper === undefined ? null : Number(body.paper);
  if (paper !== null && !bank[exam.code].papers.some((p) => p.paper === paper)) throw new HttpError(400, 'Unknown paper.');
  const clientId = typeof body.clientId === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(body.clientId) ? body.clientId : null;
  if (!clientId) throw new HttpError(400, 'clientId is required.');

  if (!Array.isArray(body.responses) || body.responses.length === 0 || body.responses.length > 200) {
    throw new HttpError(400, 'responses must contain 1–200 items.');
  }
  const byId = bank[exam.code].byId;
  const seen = new Set();
  const responseQuestions = [];
  const responses = body.responses.map((r) => {
    const q = r && byId.get(r.id);
    if (!q) throw new HttpError(400, `Unknown question id: ${String(r && r.id).slice(0, 40)}`);
    if (seen.has(q.id)) throw new HttpError(400, `Duplicate question id: ${q.id}`);
    seen.add(q.id);
    responseQuestions.push(q);
    const selected = Array.isArray(r.selected) ? r.selected : [];
    if (
      selected.length > q.answer.length ||
      selected.some((s) => !Number.isInteger(s) || s < 0 || s >= q.options.length) ||
      new Set(selected).size !== selected.length
    ) {
      throw new HttpError(400, `Invalid answer for question ${q.id}.`);
    }
    return { id: q.id, selected: selected.slice().sort((a, b) => a - b), flagged: r.flagged === true };
  });

  if (mode === 'exam') {
    if (responses.length !== exam.questionCount) {
      throw new HttpError(400, `An exam simulation must contain exactly ${exam.questionCount} questions.`);
    }
    if (paper !== null) {
      const expected = bank[exam.code].papers.find((p) => p.paper === paper).questions;
      if (expected.some((q) => !seen.has(q.id))) {
        throw new HttpError(400, 'The submitted questions do not match the selected practice exam.');
      }
    } else {
      const expected = domainTargets(exam, exam.questionCount);
      const actual = {};
      responseQuestions.forEach((q) => (actual[q.domain] = (actual[q.domain] || 0) + 1));
      if (exam.domains.some((d) => actual[d.id] !== expected[d.id])) {
        throw new HttpError(400, 'A mixed exam must use the official domain weighting.');
      }
    }
  } else if (paper !== null && responseQuestions.some((q) => q.paper !== paper)) {
    throw new HttpError(400, 'Practice responses must belong to the selected paper.');
  }

  const source = typeof body.source === 'string' ? body.source.slice(0, 40) : '';
  if (mode === 'exam') {
    const expectedSource = paper === null ? 'mixed' : `paper:${paper}`;
    if (source !== expectedSource) throw new HttpError(400, 'The exam source does not match the selected paper.');
  } else if (source === 'all' || source === 'missed') {
    // These practice modes can legitimately contain several topics.
  } else if (/^domain:\d+$/.test(source)) {
    const domain = Number(source.slice(7));
    if (!exam.domains.some((d) => d.id === domain) || responseQuestions.some((q) => q.domain !== domain)) {
      throw new HttpError(400, 'Practice responses do not match the selected domain.');
    }
  } else if (/^topic:\d+\.\d+$/.test(source)) {
    const topic = source.slice(6);
    if (!exam.topics.some((t) => t.id === topic) || responseQuestions.some((q) => q.topic !== topic)) {
      throw new HttpError(400, 'Practice responses do not match the selected topic.');
    }
  } else {
    throw new HttpError(400, 'Unknown practice source.');
  }

  const now = Date.now();
  const startedAt = Math.min(toTimestamp(body.startedAt, now), now);
  const requestedFinish = Math.min(toTimestamp(body.finishedAt, now), now + 60 * 1000);
  const endedBy = body.endedBy === 'timeout' ? 'timeout' : 'submitted';
  const expectedLimit = mode === 'exam' ? exam.durationMinutes * 60 : null;
  const requestedLimit = Number(body.timeLimitSeconds);
  const timeLimitSeconds = expectedLimit || (Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.round(requestedLimit) : null);
  // A timeout is recorded at its deadline even if a suspended tab wakes later.
  const deadline = timeLimitSeconds ? startedAt + timeLimitSeconds * 1000 : null;
  if (mode === 'exam' && endedBy === 'submitted' && deadline && requestedFinish > deadline + 2 * 60 * 1000) {
    throw new HttpError(400, 'The submitted exam exceeds the official time limit.');
  }
  const finishedAt =
    endedBy === 'timeout' && deadline
      ? Math.max(startedAt, Math.min(requestedFinish, deadline))
      : Math.max(startedAt, requestedFinish);

  return {
    clientId,
    studentName,
    examCode: exam.code,
    paper,
    mode,
    source,
    startedAt,
    finishedAt,
    timeLimitSeconds,
    endedBy,
    responses,
  };
}

// ───────────────────────── Teacher auth ─────────────────────────
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${mac}`;
}

function verify(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    return payload.role === 'teacher' && payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

function passwordMatches(candidate) {
  // Compare fixed-length digests so the comparison time does not reveal the password length.
  const a = crypto.createHash('sha256').update(String(candidate)).digest();
  const b = crypto.createHash('sha256').update(TEACHER_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

const loginAttempts = new Map(); // ip -> { count, resetAt }
const submissionAttempts = new Map();

function checkRate(bucket, ip, limit, windowMs, message) {
  const now = Date.now();
  const entry = bucket.get(ip);
  if (!entry || entry.resetAt < now) {
    bucket.set(ip, { count: 1, resetAt: now + windowMs });
    return;
  }
  entry.count += 1;
  if (entry.count > limit) throw new HttpError(429, message);
}

function checkLoginRate(ip) {
  checkRate(loginAttempts, ip, 10, 15 * 60 * 1000, 'Too many sign-in attempts. Try again in 15 minutes.');
}

function checkSubmissionRate(ip) {
  // High enough for a large class behind one NAT, low enough to stop an
  // anonymous client from filling the JSON store rapidly.
  checkRate(submissionAttempts, ip, 300, 60 * 60 * 1000, 'Too many result submissions. Try again later.');
}

function requireTeacher(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!verify(token)) throw new HttpError(401, 'Teacher sign-in required.');
}

// ───────────────────────── HTTP helpers ─────────────────────────
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, Object.assign({}, SECURITY_HEADERS, headers));
  res.end(body);
}

function sendJson(res, status, data) {
  send(res, status, JSON.stringify(data), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request body is too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new HttpError(400, 'Invalid JSON.'));
      }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

async function serveStatic(req, res, baseDir, relPath) {
  const filePath = path.resolve(baseDir, '.' + path.posix.normalize('/' + relPath));
  if (!filePath.startsWith(baseDir + path.sep)) throw new HttpError(404, 'Not found.');
  let data;
  try {
    data = await fsp.readFile(filePath);
  } catch {
    throw new HttpError(404, 'Not found.');
  }
  send(res, 200, data, {
    'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
}

function clientIp(req) {
  return req.socket.remoteAddress || 'unknown';
}

function summary(a) {
  const { results, ...rest } = a;
  return rest;
}

function filterTeacherAttempts(list, scope, include) {
  let filtered = list.slice();
  if (include === 'exam') filtered = filtered.filter((a) => a.mode === 'exam');
  if (scope === '30d') {
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    filtered = filtered.filter((a) => a.finishedAt >= since);
  }
  filtered.sort((a, b) => b.finishedAt - a.finishedAt);
  if (scope === 'last3') {
    const seen = new Map();
    filtered = filtered.filter((a) => {
      const count = (seen.get(a.studentKey) || 0) + 1;
      seen.set(a.studentKey, count);
      return count <= 3;
    });
  }
  return filtered;
}

function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formulas (CSV injection) in user-supplied text.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// ───────────────────────── Routes ─────────────────────────
async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  // Public API
  if (p === '/api/papers' && req.method === 'GET') {
    const out = {};
    for (const [code, b] of Object.entries(bank)) {
      out[code] = b.papers.map((x) => ({ paper: x.paper, title: x.title, questionCount: x.questions.length }));
    }
    return sendJson(res, 200, out);
  }

  let m = /^\/api\/bank\/([A-Z0-9-]+)$/.exec(p);
  if (m && req.method === 'GET') {
    const payload = bankPayload[m[1]];
    if (!payload) throw new HttpError(404, 'Unknown exam.');
    const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    return send(res, 200, gzip ? payload.gzip : payload.json, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-cache',
      ...(gzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
    });
  }

  if (p === '/api/attempts' && req.method === 'POST') {
    checkSubmissionRate(clientIp(req));
    const input = validateAttempt(await readJson(req));
    const exam = EXAMS[input.examCode];
    const graded = SCORING.grade(exam, (id) => bank[exam.code].byId.get(id) || null, input.responses);
    graded.results = graded.results.map((result) => {
      const q = bank[exam.code].byId.get(result.id);
      return {
        ...result,
        snapshot: {
          id: q.id,
          domain: q.domain,
          topic: q.topic,
          question: q.question,
          options: q.options.slice(),
          answer: q.answer.slice(),
          explanation: q.explanation,
        },
      };
    });
    const record = {
      id: crypto.randomUUID(),
      clientId: input.clientId,
      studentName: input.studentName,
      studentKey: studentKey(input.studentName),
      examCode: input.examCode,
      paper: input.paper,
      mode: input.mode,
      source: input.source,
      startedAt: input.startedAt,
      finishedAt: input.finishedAt,
      submittedAt: Date.now(),
      elapsedSeconds: Math.round((input.finishedAt - input.startedAt) / 1000),
      timeLimitSeconds: input.timeLimitSeconds,
      endedBy: input.endedBy,
      ...graded,
    };

    const outcome = await commitStore((draft) => {
      const existing = draft.attempts.find((a) => a.clientId === input.clientId);
      if (existing) return { changed: false, value: { status: 200, record: existing } };

      const deletedBefore = Number(draft.studentDeletedBefore.get(record.studentKey) || 0);
      if (draft.deletedClientIds.has(input.clientId) || (deletedBefore && input.finishedAt <= deletedBefore)) {
        return { changed: false, value: { status: 200, ignored: true } };
      }
      draft.attempts.push(record);
      return { changed: true, value: { status: 201, record } };
    });

    if (outcome.ignored) return sendJson(res, 200, { ignored: true });
    return sendJson(res, outcome.status, summary(outcome.record));
  }

  // Teacher API
  if (p === '/api/teacher/login' && req.method === 'POST') {
    checkLoginRate(clientIp(req));
    const body = await readJson(req);
    if (!passwordMatches(body.password || '')) throw new HttpError(401, 'Incorrect password.');
    loginAttempts.delete(clientIp(req));
    const exp = Date.now() + TOKEN_TTL_MS;
    return sendJson(res, 200, { token: sign({ role: 'teacher', exp }), expiresAt: exp });
  }

  if (p.startsWith('/api/teacher/')) {
    requireTeacher(req);

    if (p === '/api/teacher/attempts' && req.method === 'GET') {
      const exam = url.searchParams.get('exam');
      if (exam && !EXAMS[exam]) throw new HttpError(400, 'Unknown exam.');
      const list = attempts.filter((a) => !exam || a.examCode === exam).map(summary);
      return sendJson(res, 200, { attempts: list });
    }

    m = /^\/api\/teacher\/attempts\/([0-9a-f-]{36})$/.exec(p);
    if (m && req.method === 'GET') {
      const a = attempts.find((x) => x.id === m[1]);
      if (!a) throw new HttpError(404, 'Attempt not found.');
      return sendJson(res, 200, a);
    }
    if (m && req.method === 'DELETE') {
      const deleted = await commitStore((draft) => {
        const index = draft.attempts.findIndex((x) => x.id === m[1]);
        if (index < 0) throw new HttpError(404, 'Attempt not found.');
        const [removed] = draft.attempts.splice(index, 1);
        draft.deletedClientIds.add(removed.clientId);
        return 1;
      });
      return sendJson(res, 200, { deleted });
    }

    m = /^\/api\/teacher\/students\/(.+)$/.exec(p);
    if (m && req.method === 'DELETE') {
      const key = studentKey(cleanName(decodeURIComponent(m[1])));
      const deleted = await commitStore((draft) => {
        const before = draft.attempts.length;
        draft.attempts = draft.attempts.filter((x) => x.studentKey !== key);
        const cutoff = Date.now();
        draft.studentDeletedBefore.set(key, Math.max(Number(draft.studentDeletedBefore.get(key) || 0), cutoff));
        return before - draft.attempts.length;
      });
      return sendJson(res, 200, { deleted });
    }

    if (p === '/api/teacher/export.csv' && req.method === 'GET') {
      const exam = url.searchParams.get('exam');
      if (exam && !EXAMS[exam]) throw new HttpError(400, 'Unknown exam.');
      const scope = url.searchParams.get('scope') || 'all';
      const include = url.searchParams.get('include') || 'all';
      if (!['all', '30d', 'last3'].includes(scope) || !['all', 'exam'].includes(include)) {
        throw new HttpError(400, 'Unknown export filter.');
      }
      const list = filterTeacherAttempts(
        attempts.filter((a) => !exam || a.examCode === exam),
        scope,
        include
      );
      const topicIds = exam ? EXAMS[exam].topics.map((t) => t.id) : [];
      const header = ['student', 'exam', 'paper', 'mode', 'source', 'finished_at', 'score', 'passed', 'correct', 'total', 'minutes']
        .concat(topicIds.map((t) => `topic_${t}_pct`));
      const rows = list.map((a) => {
        const topicPct = topicIds.map((t) => {
          const s = a.topicStats.find((x) => x.id === t);
          return s && s.total ? Math.round((s.correct / s.total) * 100) : '';
        });
        return [
          a.studentName, a.examCode, a.paper ?? 'mixed', a.mode, a.source || '', new Date(a.finishedAt).toISOString(),
          a.score, a.passed ? 'yes' : 'no', a.correctCount, a.total, Math.round(a.elapsedSeconds / 60),
        ].concat(topicPct).map(csvCell).join(',');
      });
      return send(res, 200, [header.join(','), ...rows].join('\r\n') + '\r\n', {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="attempts-${exam || 'all'}.csv"`,
        'Cache-Control': 'no-store',
      });
    }

    throw new HttpError(404, 'Not found.');
  }

  if (p.startsWith('/api/')) throw new HttpError(404, 'Not found.');

  // Static files
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed.');
  if (p === '/' || p === '/index.html') return serveStatic(req, res, PUBLIC_DIR, 'index.html');
  if (p === '/teacher' || p === '/teacher/') return serveStatic(req, res, PUBLIC_DIR, 'teacher.html');
  if (p.startsWith('/shared/')) return serveStatic(req, res, SHARED_DIR, p.slice('/shared/'.length));
  return serveStatic(req, res, PUBLIC_DIR, p.slice(1));
}

// ───────────────────────── Start ─────────────────────────
loadBank();
buildBankPayloads();
loadAttempts();

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error('[error]', err);
    if (res.headersSent) return res.end();
    if (req.url.startsWith('/api/')) sendJson(res, status, { error: status === 500 ? 'Server error.' : err.message });
    else send(res, status, status === 404 ? 'Not found' : 'Error', { 'Content-Type': 'text/plain; charset=utf-8' });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`\nAWS Exam Prep running at http://localhost:${PORT}`);
  console.log(`  Students:          http://localhost:${PORT}/`);
  console.log(`  Teacher dashboard: http://localhost:${PORT}/teacher\n`);
});

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nReceived ${signal}; finishing active requests before shutdown…`);

  const force = setTimeout(() => {
    console.error('[error] graceful shutdown timed out');
    process.exit(1);
  }, 15_000);
  force.unref();

  server.close(async (error) => {
    try {
      // No request handlers remain, so this is now the final write-chain value.
      await writeChain;
      clearTimeout(force);
      process.exit(error ? 1 : 0);
    } catch (e) {
      console.error('[error] shutdown failed:', e);
      process.exit(1);
    }
  });
}
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
