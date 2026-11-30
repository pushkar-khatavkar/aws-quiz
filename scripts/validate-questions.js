#!/usr/bin/env node
/**
 * Validate question papers.
 *
 *   node scripts/validate-questions.js                 # every paper under questions/
 *   node scripts/validate-questions.js path/to/paper.json [--partial]
 *
 * --partial skips the "exactly 65 questions with official domain counts" check
 * (useful while a paper is still being written).
 */
const fs = require('fs');
const path = require('path');
const { EXAMS, domainTargets } = require('../shared/exams.js');

const ROOT = path.join(__dirname, '..', 'questions');
const WORDS = { 2: 'TWO', 3: 'THREE', 4: 'FOUR' };
const BANNED = /\b(all of the above|none of the above|both a and b)\b/i;

const args = process.argv.slice(2);
const partial = args.includes('--partial');
const files = args.filter((a) => !a.startsWith('--'));

function listPapers() {
  const out = [];
  for (const exam of fs.readdirSync(ROOT)) {
    const dir = path.join(ROOT, exam);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir)) if (/^paper-\d+\.json$/.test(f)) out.push(path.join(dir, f));
  }
  return out.sort();
}

function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

function words(text) {
  return new Set(normalize(text).split(' ').filter((w) => w.length > 3));
}

function jaccard(a, b) {
  let inter = 0;
  for (const w of a) if (b.has(w)) inter += 1;
  return inter / (a.size + b.size - inter || 1);
}

const targets = files.length ? files : listPapers();
let errors = 0;
let warnings = 0;
const seenIds = new Map();
const stems = [];

// Load every paper for cross-paper duplicate checks, even when validating one file.
const allPapers = listPapers();
const toCheck = new Set(targets.map((t) => path.resolve(t)));

for (const file of new Set([...allPapers, ...targets.map((t) => path.resolve(t))])) {
  const rel = path.relative(process.cwd(), file);
  const checking = toCheck.has(path.resolve(file));
  const err = (m) => {
    if (!checking) return;
    errors += 1;
    console.log(`ERROR  ${rel}: ${m}`);
  };
  const warn = (m) => {
    if (!checking) return;
    warnings += 1;
    console.log(`WARN   ${rel}: ${m}`);
  };

  let paper;
  try {
    paper = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    err(`invalid JSON: ${e.message}`);
    continue;
  }

  const exam = EXAMS[paper.exam];
  if (!exam) {
    err(`unknown exam "${paper.exam}"`);
    continue;
  }
  const dirExam = path.basename(path.dirname(file));
  if (dirExam !== paper.exam) err(`file is in folder ${dirExam} but "exam" is ${paper.exam}`);
  const m = /paper-(\d+)\.json$/.exec(file);
  if (!m || Number(m[1]) !== paper.paper) err(`"paper" (${paper.paper}) does not match the file name`);
  if (!paper.title) err('missing "title"');
  if (!Array.isArray(paper.questions)) {
    err('"questions" must be an array');
    continue;
  }

  const counts = {};
  const topicIds = new Set(exam.topics.map((t) => t.id));
  let multi = 0;

  paper.questions.forEach((q, i) => {
    const where = `${q.id || `#${i + 1}`}`;
    const e = (msg) => err(`${where}: ${msg}`);
    for (const k of ['id', 'domain', 'topic', 'question', 'options', 'answer', 'explanation']) {
      if (q[k] === undefined) e(`missing "${k}"`);
    }
    if (!q.id || !Array.isArray(q.options) || !Array.isArray(q.answer)) return;

    if (seenIds.has(q.id)) e(`duplicate id (also in ${seenIds.get(q.id)})`);
    seenIds.set(q.id, rel);

    if (!exam.domains.some((d) => d.id === q.domain)) e(`unknown domain ${q.domain}`);
    if (!topicIds.has(q.topic)) e(`unknown topic "${q.topic}"`);
    else if (Number(q.topic.split('.')[0]) !== q.domain) e(`topic ${q.topic} is not in domain ${q.domain}`);
    counts[q.domain] = (counts[q.domain] || 0) + 1;

    if (!q.answer.length) e('no answer');
    if (q.answer.some((a) => !Number.isInteger(a) || a < 0 || a >= q.options.length)) e('answer index out of range');
    if (new Set(q.answer).size !== q.answer.length) e('duplicate answer index');
    if (new Set(q.options.map(normalize)).size !== q.options.length) e('duplicate options');
    if (q.options.some((o) => typeof o !== 'string' || !o.trim())) e('empty option');
    if (q.options.some((o) => BANNED.test(o))) e('"all/none of the above" style options do not work with shuffling');

    const n = q.answer.length;
    if (n === 1) {
      if (q.options.length !== 4) e(`single-answer questions need exactly 4 options (has ${q.options.length})`);
      if (/\(Select /.test(q.question)) e('single-answer question says "(Select ...)"');
    } else {
      multi += 1;
      const tag = `(Select ${WORDS[n]}.)`;
      if (!q.question.trim().endsWith(tag)) e(`multiple-response question must end with "${tag}"`);
      if (q.options.length < n + 3) e(`select-${n} questions need at least ${n + 3} options`);
    }
    if (typeof q.explanation === 'string' && q.explanation.length < 80) e('explanation is too short');
    if (typeof q.question === 'string' && q.question.length < 40) e('question stem is too short');

    stems.push({ id: q.id, rel, checking, w: words(q.question), text: q.question });
  });

  if (!partial) {
    const want = domainTargets(exam, exam.questionCount);
    const total = paper.questions.length;
    if (total !== exam.questionCount) err(`has ${total} questions; a full paper needs ${exam.questionCount}`);
    for (const d of exam.domains) {
      if ((counts[d.id] || 0) !== want[d.id])
        err(`domain ${d.id} has ${counts[d.id] || 0} questions; expected ${want[d.id]}`);
    }
    if (multi < 5) warn(`only ${multi} multiple-response questions; aim for 7–13`);
  }

  if (checking) console.log(`OK?    ${rel}: ${paper.questions.length} questions, by domain ${JSON.stringify(counts)}, multi-response ${multi}`);
}

// Near-duplicate stems across the whole bank.
for (let i = 0; i < stems.length; i++) {
  for (let j = i + 1; j < stems.length; j++) {
    const a = stems[i];
    const b = stems[j];
    if (!a.checking && !b.checking) continue;
    const sim = jaccard(a.w, b.w);
    if (sim >= 0.6) {
      warnings += 1;
      console.log(`WARN   possible duplicate (${Math.round(sim * 100)}% similar): ${a.id} [${a.rel}] and ${b.id} [${b.rel}]`);
    }
  }
}

console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
