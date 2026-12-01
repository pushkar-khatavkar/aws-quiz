/* AWS Exam Prep – student app. No build step, no dependencies. */
(function () {
  'use strict';

  const { EXAMS, topicName } = window.EXAM_CONFIG;
  const SCORING = window.SCORING;

  const KEY = {
    student: 'awsprep.v2.student',
    session: 'awsprep.v2.session',
    outbox: 'awsprep.v2.outbox', // legacy array, migrated on boot
    outboxItem: (id) => `awsprep.v2.outbox-item.${id}`,
    history: (s) => `awsprep.v2.history.${s}`,
    missed: (s) => `awsprep.v2.missed.${s}`,
  };
  const MAX_HISTORY = 40;
  const LOW_TIME_SECONDS = 5 * 60;
  const LETTERS = 'ABCDEFGHIJ';
  const COUNT_WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];
  const FLAG_ICON =
    '<svg class="flag-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">' +
    '<path d="M3 1v14" stroke="currentColor" stroke-width="1.6" fill="none"/>' +
    '<path d="M3.8 2h9l-2.2 3.2L12.8 8.5h-9z" fill="currentColor"/></svg>';

  const appEl = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const studentBadge = document.getElementById('student-badge');

  // ───────────────────────── State ─────────────────────────
  /** banks[code] = { papers: [{paper,title,questions}], byId: Map } */
  const banks = {};
  const ui = {
    view: 'loading', // loading | error | name | home | setup | exam | review | results
    examCode: null,
    setup: null,
    reviewFilter: 'all',
    resultsAttemptId: null,
    resultsFilter: 'all',
    error: null,
  };
  let student = loadJSON(KEY.student, null); // { name }
  let session = loadJSON(KEY.session, null);
  let timerHandle = null;

  // ───────────────────────── Storage ─────────────────────────
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function saveJSON(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('Could not save to localStorage', e);
      return false;
    }
  }
  const studentKey = () => (student ? student.name.toLocaleLowerCase('en') : '_');
  const saveSession = () => saveJSON(KEY.session, session);
  const getHistory = () => loadJSON(KEY.history(studentKey()), []);
  const getMissed = () => loadJSON(KEY.missed(studentKey()), {});

  // ───────────────────────── Helpers ─────────────────────────
  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function randomId() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function formatClock(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
  }

  function formatDuration(totalSeconds) {
    const s = Math.max(0, Math.round(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h) return `${h} h ${m} min`;
    if (m) return `${m} min`;
    return `${s} s`;
  }

  const formatDate = (ms) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const selectWord = (n) => COUNT_WORDS[n] || String(n);
  const pct = (c, t) => (t ? Math.round((c / t) * 100) : 0);

  function cleanName(value) {
    return String(value || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  }
  function nameError(name) {
    if (name.length < 2 || name.length > 60) return 'Enter 2–60 characters.';
    if (!/^[\p{L}\p{M}0-9 .'’\-‐-―]+$/u.test(name)) return 'Use letters, numbers, spaces, dots, apostrophes, or hyphens.';
    return null;
  }

  function question(code, id) {
    return (banks[code] && banks[code].byId.get(id)) || null;
  }

  function paperTitle(code, paper) {
    if (paper === null || paper === undefined) return 'Mixed';
    const p = banks[code] && banks[code].papers.find((x) => x.paper === paper);
    return p ? p.title : `Paper ${paper}`;
  }

  /** Resolve a stored item ({id, order}) into displayable options and the correct display indexes. */
  function resolveItem(code, item) {
    const q = question(code, item.id);
    if (!q) return null;
    const options = item.order.map((orig) => q.options[orig]);
    const correct = [];
    item.order.forEach((orig, i) => {
      if (q.answer.includes(orig)) correct.push(i);
    });
    return { q, options, correct };
  }

  function resolveResult(code, result) {
    if (!result.snapshot) return resolveItem(code, { id: result.id, order: result.order });
    const q = result.snapshot;
    const order = Array.isArray(result.order) ? result.order : q.options.map((_, i) => i);
    const options = order.map((orig) => q.options[orig]);
    const correct = [];
    order.forEach((orig, i) => {
      if (q.answer.includes(orig)) correct.push(i);
    });
    return { q, options, correct };
  }

  // ───────────────────────── Loading ─────────────────────────
  async function loadBanks() {
    const codes = Object.keys(EXAMS);
    const data = await Promise.all(
      codes.map((code) =>
        fetch(`/api/bank/${encodeURIComponent(code)}`).then((r) => {
          if (!r.ok) throw new Error(`Could not load ${code} questions (HTTP ${r.status}).`);
          return r.json();
        })
      )
    );
    data.forEach((d) => {
      const byId = new Map();
      d.papers.forEach((p) => p.questions.forEach((q) => byId.set(q.id, Object.assign({ paper: p.paper }, q))));
      banks[d.exam] = { papers: d.papers, byId };
    });
  }

  // ───────────────────────── Syncing results to the teacher ─────────────────────────
  const OUTBOX_PREFIX = 'awsprep.v2.outbox-item.';

  function migrateLegacyOutbox() {
    const legacy = loadJSON(KEY.outbox, []);
    if (!Array.isArray(legacy) || !legacy.length) {
      saveJSON(KEY.outbox, null);
      return;
    }

    let copiedAll = true;
    for (const payload of legacy) {
      if (!payload || !payload.clientId) continue;
      const key = KEY.outboxItem(payload.clientId);
      const existing = loadJSON(key, null);
      if (existing && existing.clientId === payload.clientId) continue;
      if (!saveJSON(key, payload)) {
        copiedAll = false;
        continue;
      }
      const copied = loadJSON(key, null);
      if (!copied || copied.clientId !== payload.clientId) copiedAll = false;
    }
    // Retain the legacy array unless every valid item is verifiably present.
    if (copiedAll) saveJSON(KEY.outbox, null);
  }

  function getOutbox() {
    const items = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(OUTBOX_PREFIX)) continue;
        const payload = loadJSON(key, null);
        if (payload && payload.clientId) items.push(payload);
      }
    } catch (e) {
      console.warn('Could not read pending results from localStorage', e);
    }
    return items;
  }

  function queueSync(payload) {
    // One key per result avoids cross-tab read/modify/write races. Duplicate
    // sends are harmless because the server treats clientId as idempotent.
    if (!saveJSON(KEY.outboxItem(payload.clientId), payload)) {
      markSynced(payload.clientId, 'storage-error');
      return Promise.resolve();
    }
    return flushOutbox();
  }

  let flushing = null;
  function flushOutbox() {
    if (!flushing) {
      flushing = sendOutbox().finally(() => {
        flushing = null;
        if (ui.view === 'results' || ui.view === 'home') render();
      });
    }
    return flushing;
  }

  async function sendOutbox() {
    for (const payload of getOutbox()) {
      let res;
      try {
        res = await fetch('/api/attempts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch (e) {
        return; // the server is unreachable; later items would fail too
      }
      if (!res.ok && (res.status === 429 || res.status >= 500 || res.status === 408)) return;
      const responseBody = await res.json().catch(() => ({}));
      if (!res.ok) console.warn('Attempt rejected by server', res.status, responseBody);
      const status = res.ok
        ? responseBody.demo
          ? 'demo'
          : responseBody.ignored
          ? 'ignored'
          : 'synced'
        : 'rejected';
      markSynced(payload.clientId, status);
      saveJSON(KEY.outboxItem(payload.clientId), null);
    }
  }

  function markSynced(clientId, status) {
    // History is per student; the payload knows which student it belongs to.
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('awsprep.v2.history.')) continue;
        const list = loadJSON(k, []);
        const a = list.find((x) => x.id === clientId);
        if (a) {
          a.sync = status;
          saveJSON(k, list);
          return;
        }
      }
    } catch (e) {
      console.warn('Could not update result sync status', e);
    }
  }

  // ───────────────────────── Building a test ─────────────────────────
  /** Choose `count` questions spread across domains by the exam guide weighting. */
  function pickWeighted(exam, pool, count) {
    const byDomain = {};
    exam.domains.forEach((d) => (byDomain[d.id] = shuffle(pool.filter((q) => q.domain === d.id))));
    const target = Math.min(count, pool.length);
    const rows = exam.domains.map((d) => ({ id: d.id, weight: d.weight, exact: (target * d.weight) / 100 }));
    rows.forEach((r) => (r.n = Math.min(Math.floor(r.exact), byDomain[r.id].length)));
    let assigned = rows.reduce((s, r) => s + r.n, 0);
    while (assigned < target) {
      const next = rows
        .filter((r) => r.n < byDomain[r.id].length)
        .sort((a, b) => b.exact - b.n - (a.exact - a.n) || b.weight - a.weight)[0];
      if (!next) break;
      next.n += 1;
      assigned += 1;
    }
    const chosen = [];
    rows.forEach((r) => chosen.push(...byDomain[r.id].slice(0, r.n)));
    return shuffle(chosen);
  }

  /** Questions matching a practice filter. */
  function practicePool(exam, s) {
    let pool = Array.from(banks[exam.code].byId.values());
    if (s.paper !== 'all') pool = pool.filter((q) => q.paper === Number(s.paper));
    if (s.focus === 'missed') {
      const missed = new Set(getMissed()[exam.code] || []);
      pool = pool.filter((q) => missed.has(q.id));
    } else if (s.focus.startsWith('domain:')) {
      pool = pool.filter((q) => q.domain === Number(s.focus.slice(7)));
    } else if (s.focus.startsWith('topic:')) {
      pool = pool.filter((q) => q.topic === s.focus.slice(6));
    }
    return pool;
  }

  function buildSession(exam, s) {
    let questions;
    let paper = null;
    let source;
    let timed;
    let immediateFeedback = false;

    if (s.mode === 'exam') {
      if (s.examPaper === 'mixed') {
        questions = pickWeighted(exam, Array.from(banks[exam.code].byId.values()), exam.questionCount);
        source = 'mixed';
      } else {
        paper = Number(s.examPaper);
        // Real exams present questions in random order, so shuffle the paper too.
        questions = shuffle(banks[exam.code].papers.find((p) => p.paper === paper).questions);
        source = `paper:${paper}`;
      }
      timed = true;
    } else {
      const pool = practicePool(exam, s);
      questions = s.focus === 'all' ? pickWeighted(exam, pool, s.count) : shuffle(pool).slice(0, s.count);
      paper = s.paper === 'all' ? null : Number(s.paper);
      source = s.focus;
      timed = s.timed;
      immediateFeedback = s.immediateFeedback;
    }

    const items = questions.map((q) => ({ id: q.id, order: shuffle(q.options.map((_, i) => i)) }));
    const now = Date.now();
    const durationSeconds = timed ? Math.round((exam.durationMinutes * 60 * items.length) / exam.questionCount) : null;
    return {
      clientId: randomId(),
      student: student.name,
      examCode: exam.code,
      mode: s.mode,
      paper,
      source,
      immediateFeedback,
      items,
      responses: {},
      flagged: {},
      revealed: {},
      current: 0,
      startedAt: now,
      deadline: durationSeconds ? now + durationSeconds * 1000 : null,
      durationSeconds,
    };
  }

  // ───────────────────────── Finishing ─────────────────────────
  function finishSession(reason) {
    if (!session) return;
    stopTimer();
    const exam = EXAMS[session.examCode];
    const now = Date.now();
    const finishedAt =
      reason === 'timeout' && session.deadline
        ? Math.max(session.startedAt, Math.min(now, session.deadline))
        : now;

    // Convert displayed (shuffled) choices back to the original option indexes.
    const responses = session.items.map((item, idx) => ({
      id: item.id,
      selected: (session.responses[idx] || []).map((d) => item.order[d]).sort((a, b) => a - b),
      flagged: !!session.flagged[idx],
    }));
    const graded = SCORING.grade(exam, (id) => question(exam.code, id), responses);
    const orderById = Object.fromEntries(session.items.map((it) => [it.id, it.order]));

    const attempt = Object.assign(
      {
        id: session.clientId,
        student: session.student,
        examCode: exam.code,
        mode: session.mode,
        paper: session.paper,
        source: session.source,
        startedAt: session.startedAt,
        finishedAt,
        elapsedSeconds: Math.round((finishedAt - session.startedAt) / 1000),
        timeLimitSeconds: session.durationSeconds,
        endedBy: reason,
        sync: 'pending',
      },
      graded
    );
    attempt.results = attempt.results.map((r) => {
      const q = question(exam.code, r.id);
      return Object.assign(
        {
          order: orderById[r.id],
          snapshot: q
            ? {
                id: q.id,
                domain: q.domain,
                topic: q.topic,
                question: q.question,
                options: q.options.slice(),
                answer: q.answer.slice(),
                explanation: q.explanation,
              }
            : null,
        },
        r
      );
    });

    const history = getHistory();
    history.unshift(attempt);
    saveJSON(KEY.history(studentKey()), history.slice(0, MAX_HISTORY));

    const missed = getMissed();
    const set = new Set(missed[exam.code] || []);
    attempt.results.forEach((r) => (r.correct ? set.delete(r.id) : set.add(r.id)));
    missed[exam.code] = Array.from(set);
    saveJSON(KEY.missed(studentKey()), missed);

    queueSync({
      clientId: session.clientId,
      student: session.student,
      examCode: exam.code,
      mode: session.mode,
      paper: session.paper,
      source: session.source,
      startedAt: session.startedAt,
      finishedAt,
      timeLimitSeconds: session.durationSeconds,
      endedBy: reason,
      responses,
    });

    session = null;
    saveSession();
    closeModal();
    ui.view = 'results';
    ui.examCode = exam.code;
    ui.resultsAttemptId = attempt.id;
    ui.resultsFilter = 'all';
    render();
    window.scrollTo(0, 0);
  }

  // ───────────────────────── Timer ─────────────────────────
  function remainingSeconds() {
    if (!session || !session.deadline) return null;
    return Math.max(0, Math.round((session.deadline - Date.now()) / 1000));
  }
  function startTimer() {
    stopTimer();
    if (!session || !session.deadline) return;
    timerHandle = setInterval(tick, 1000);
    tick();
  }
  function stopTimer() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = null;
  }
  function tick() {
    const left = remainingSeconds();
    if (left === null) return;
    const el = document.getElementById('timer');
    if (el) {
      el.textContent = formatClock(left);
      el.parentElement.classList.toggle('low', left <= LOW_TIME_SECONDS);
    }
    if (left <= 0) finishSession('timeout');
  }

  // ───────────────────────── Modal ─────────────────────────
  let modalReturnFocus = null;
  function openModal({ title, body, confirmLabel, cancelLabel = 'Cancel', onConfirm, danger = false }) {
    modalReturnFocus = document.activeElement;
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h2 id="modal-title">${esc(title)}</h2>
          <div class="modal-body">${body}</div>
          <div class="modal-actions">
            ${cancelLabel ? `<button class="btn btn-secondary" data-modal="cancel">${esc(cancelLabel)}</button>` : ''}
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-modal="confirm">${esc(confirmLabel)}</button>
          </div>
        </div>
      </div>`;
    const cancel = modalRoot.querySelector('[data-modal="cancel"]');
    if (cancel) cancel.onclick = closeModal;
    const confirm = modalRoot.querySelector('[data-modal="confirm"]');
    confirm.onclick = () => {
      closeModal();
      onConfirm && onConfirm();
    };
    confirm.focus();
  }
  function closeModal() {
    modalRoot.innerHTML = '';
    if (modalReturnFocus && document.contains(modalReturnFocus)) modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  // ───────────────────────── Rendering ─────────────────────────
  function render() {
    studentBadge.innerHTML = student
      ? `<span class="muted-light">Student:</span> <strong>${esc(student.name)}</strong>
         ${ui.view === 'exam' || ui.view === 'review' ? '' : '<button class="btn-link light" data-action="change-name">Change</button>'}`
      : '';
    const timerCanRun = ui.view !== 'loading' && ui.view !== 'error' && session && session.deadline;
    if (!timerCanRun) stopTimer();
    const views = {
      loading: () => '<p class="muted center">Loading questions…</p>',
      error: renderError,
      name: renderName,
      home: renderHome,
      setup: renderSetup,
      exam: renderExam,
      review: renderReview,
      results: renderResults,
    };
    appEl.innerHTML = (views[ui.view] || renderHome)();
    if (timerCanRun) {
      if (!timerHandle) startTimer();
      else tick();
    }
    if (ui.view === 'name') {
      const input = document.getElementById('student-name');
      if (input) input.focus();
    }
  }

  function renderError() {
    return `
      <section class="card">
        <h1>Can't load the question bank</h1>
        <p>${esc(ui.error || 'Unknown error.')}</p>
        <p class="muted">This app needs its server. From the project folder, run <code>node server.js</code> and open the address it prints.</p>
        <button class="btn btn-primary" data-action="retry-load">Try again</button>
      </section>`;
  }

  // ── Name ──
  function renderName() {
    const changing = !!student;
    return `
      <section class="card narrow">
        <h1>${changing ? 'Change student name' : 'Welcome'}</h1>
        <p>Enter your full name. Your teacher uses it to follow your scores and see which topics you need help with.
        Use the same name every time.</p>
        <form id="name-form" novalidate>
          <label class="field-label" for="student-name">Your name</label>
          <input id="student-name" class="text-input" type="text" autocomplete="name" maxlength="60"
            value="${changing ? esc(student.name) : ''}" placeholder="For example: Priya Sharma" required />
          <p class="form-error" id="name-error" role="alert"></p>
          <div class="row-actions end">
            ${changing ? '<button type="button" class="btn btn-secondary" data-action="go-home">Cancel</button>' : ''}
            <button type="submit" class="btn btn-primary">Continue</button>
          </div>
        </form>
      </section>`;
  }

  // ── Home ──
  function renderHome() {
    const history = getHistory();
    const missed = getMissed();
    const outbox = getOutbox();

    const resume =
      session && session.student === student.name
        ? (() => {
            const answered = Object.values(session.responses).filter((r) => r.length).length;
            const left = remainingSeconds();
            return `
            <section class="card resume">
              <div>
                <h2>Test in progress</h2>
                <p>${esc(session.examCode)} · ${esc(paperTitle(session.examCode, session.paper))} ·
                  ${session.mode === 'exam' ? 'Exam simulation' : 'Practice'} · ${answered} of ${session.items.length} answered${
                left !== null ? ` · ${formatClock(left)} remaining` : ''
              }</p>
                ${left !== null ? '<p class="muted small">The clock keeps running while you are away, as in the real exam.</p>' : ''}
              </div>
              <div class="row-actions">
                <button class="btn btn-secondary" data-action="discard-session">Discard</button>
                <button class="btn btn-primary" data-action="resume-session">Resume</button>
              </div>
            </section>`;
          })()
        : '';

    const cards = Object.values(EXAMS)
      .map((exam) => {
        const b = banks[exam.code];
        const sims = history.filter((h) => h.examCode === exam.code && h.mode === 'exam');
        const paperChips = b.papers
          .map((p) => {
            const best = sims.filter((a) => a.paper === p.paper).reduce((m, a) => Math.max(m, a.score), 0);
            return `<li class="paper-chip ${best ? (best >= exam.passingScore ? 'pass' : 'fail') : ''}" title="${esc(p.title)}${
              best ? `: best ${best}` : ': not taken yet'
            }"><span>${p.paper}</span><small>${best || '–'}</small></li>`;
          })
          .join('');
        const missedCount = (missed[exam.code] || []).length;
        return `
        <section class="card exam-card">
          <div class="exam-card-head">
            <span class="badge">${esc(exam.level)}</span>
            <span class="exam-code">${esc(exam.code)}</span>
          </div>
          <h2>${esc(exam.name)}</h2>
          <dl class="facts">
            <div><dt>Questions</dt><dd>${exam.questionCount}</dd></div>
            <div><dt>Time</dt><dd>${exam.durationMinutes} min</dd></div>
            <div><dt>Passing</dt><dd>${exam.passingScore}</dd></div>
            <div><dt>Bank</dt><dd>${b.byId.size}</dd></div>
          </dl>
          <p class="small strong">Practice exams (your best score)</p>
          <ul class="paper-chips">${paperChips}</ul>
          <ul class="domain-list">
            ${exam.domains.map((d) => `<li><span>Domain ${d.id}: ${esc(d.name)}</span><span>${d.weight}%</span></li>`).join('')}
          </ul>
          <p class="muted small">${missedCount ? `${missedCount} question${missedCount === 1 ? '' : 's'} to revisit` : '&nbsp;'}</p>
          <button class="btn btn-primary btn-block" data-action="open-setup" data-exam="${esc(exam.code)}">Start</button>
        </section>`;
      })
      .join('');

    const historyRows = history.length
      ? `
      <section class="card">
        <div class="section-head">
          <h2>Your recent attempts</h2>
          ${outbox.length ? `<span class="pill warn">${outbox.length} not yet sent to your teacher</span>` : ''}
        </div>
        <div class="table-wrap">
        <table class="history">
          <thead><tr><th>Date</th><th>Exam</th><th>Paper</th><th>Mode</th><th>Score</th><th>Correct</th><th>Result</th><th></th></tr></thead>
          <tbody>
            ${history
              .slice(0, 12)
              .map(
                (a) => `
              <tr>
                <td>${esc(formatDate(a.finishedAt))}</td>
                <td>${esc(a.examCode)}</td>
                <td>${esc(paperTitle(a.examCode, a.paper))}</td>
                <td>${a.mode === 'exam' ? 'Simulation' : 'Practice'}</td>
                <td>${a.score}</td>
                <td>${a.correctCount}/${a.total}</td>
                <td><span class="pill ${a.passed ? 'pass' : 'fail'}">${a.passed ? 'Pass' : 'Fail'}</span></td>
                <td><button class="btn btn-link" data-action="view-attempt" data-id="${esc(a.id)}">Review</button></td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
        </div>
      </section>`
      : '';

    return `
      <section class="hero">
        <h1>Hi ${esc(student.name.split(' ')[0])}, ready to practice?</h1>
        <p>Each certification has full-length practice exams in the real exam format: timed, weighted by domain, with
        multiple choice and multiple response questions, flag for review, and a scaled score. Practice mode lets you
        focus on one domain or topic and see explanations as you go.</p>
      </section>
      ${resume}
      <div class="exam-grid">${cards}</div>
      ${historyRows}
      <p class="disclaimer">All questions are original practice material written to match the official exam guides. They are not real
      exam questions and are not affiliated with or endorsed by AWS. The scaled score is an estimate.</p>`;
  }

  // ── Setup ──
  function defaultSetup(exam) {
    return {
      mode: 'exam',
      examPaper: String(banks[exam.code].papers[0].paper),
      paper: 'all',
      focus: 'all',
      count: 20,
      timed: false,
      immediateFeedback: true,
    };
  }

  function renderSetup() {
    const exam = EXAMS[ui.examCode];
    const b = banks[exam.code];
    const s = ui.setup;
    const history = getHistory();
    const missedCount = (getMissed()[exam.code] || []).length;

    const bestFor = (paper) =>
      history
        .filter((a) => a.examCode === exam.code && a.mode === 'exam' && a.paper === paper)
        .reduce((m, a) => Math.max(m, a.score), 0);

    const examFields = `
      <fieldset class="field">
        <legend>Practice exam</legend>
        <div class="chip-row">
          ${b.papers
            .map((p) => {
              const best = bestFor(p.paper);
              const v = String(p.paper);
              return `<label class="chip ${s.examPaper === v ? 'active' : ''}">
                <input type="radio" name="examPaper" value="${v}" data-setup="examPaper" ${s.examPaper === v ? 'checked' : ''}/>
                ${esc(p.title)}${best ? ` <span class="chip-score ${best >= exam.passingScore ? 'pass' : 'fail'}">${best}</span>` : ''}
              </label>`;
            })
            .join('')}
          <label class="chip ${s.examPaper === 'mixed' ? 'active' : ''}">
            <input type="radio" name="examPaper" value="mixed" data-setup="examPaper" ${s.examPaper === 'mixed' ? 'checked' : ''}/>
            Mixed (random from all papers)
          </label>
        </div>
      </fieldset>`;

    const pool = practicePool(exam, s);
    const countOptions = [10, 20, 30, 65]
      .filter((n) => n < pool.length)
      .concat([pool.length])
      .filter((n, i, arr) => n > 0 && arr.indexOf(n) === i);
    if (!countOptions.includes(s.count)) {
      const fitting = countOptions.filter((n) => n <= s.count);
      s.count = fitting.length ? fitting[fitting.length - 1] : countOptions[0] || 0;
    }

    const practiceFields = `
      <div class="two-col">
        <label class="field-label">Questions from
          <select data-setup="paper">
            <option value="all" ${s.paper === 'all' ? 'selected' : ''}>All practice exams</option>
            ${b.papers
              .map((p) => `<option value="${p.paper}" ${s.paper === String(p.paper) ? 'selected' : ''}>${esc(p.title)}</option>`)
              .join('')}
          </select>
        </label>
        <label class="field-label">Focus
          <select data-setup="focus">
            <option value="all" ${s.focus === 'all' ? 'selected' : ''}>All domains (weighted like the real exam)</option>
            <option value="missed" ${s.focus === 'missed' ? 'selected' : ''} ${missedCount ? '' : 'disabled'}>Questions I got wrong (${missedCount})</option>
            ${exam.domains
              .map(
                (d) => `<optgroup label="Domain ${d.id}: ${esc(d.name)}">
                <option value="domain:${d.id}" ${s.focus === `domain:${d.id}` ? 'selected' : ''}>All of domain ${d.id}</option>
                ${exam.topics
                  .filter((t) => t.id.startsWith(`${d.id}.`))
                  .map((t) => `<option value="topic:${t.id}" ${s.focus === `topic:${t.id}` ? 'selected' : ''}>${t.id} ${esc(t.name)}</option>`)
                  .join('')}
              </optgroup>`
              )
              .join('')}
          </select>
        </label>
      </div>
      <fieldset class="field">
        <legend>Number of questions</legend>
        ${
          countOptions.length
            ? `<div class="chip-row">
          ${countOptions
            .map(
              (n) => `<label class="chip ${s.count === n ? 'active' : ''}">
              <input type="radio" name="count" value="${n}" data-setup="count" ${s.count === n ? 'checked' : ''}/>
              ${n === pool.length ? `All (${n})` : n}</label>`
            )
            .join('')}</div>`
            : '<p class="muted">No questions match this choice.</p>'
        }
      </fieldset>
      <fieldset class="field">
        <legend>Options</legend>
        <label class="check"><input type="checkbox" data-setup="immediateFeedback" ${s.immediateFeedback ? 'checked' : ''}/>
          Show the answer and explanation after each question</label>
        <label class="check"><input type="checkbox" data-setup="timed" ${s.timed ? 'checked' : ''}/>
          Timed, at real exam pace (${Math.round((exam.durationMinutes * 60) / exam.questionCount)} seconds per question)</label>
      </fieldset>`;

    const canStart = s.mode === 'exam' || s.count > 0;

    return `
      <nav class="crumbs"><a href="#" data-action="go-home">Home</a> › ${esc(exam.code)}</nav>
      <section class="card setup">
        <h1>${esc(exam.name)} <span class="muted">(${esc(exam.code)})</span></h1>
        <fieldset class="field">
          <legend>Mode</legend>
          <div class="mode-grid">
            <label class="mode ${s.mode === 'exam' ? 'active' : ''}">
              <input type="radio" name="mode" value="exam" data-setup="mode" ${s.mode === 'exam' ? 'checked' : ''}/>
              <strong>Exam simulation</strong>
              <span>${exam.questionCount} questions · ${exam.durationMinutes} minutes · no feedback until you end the exam, like test day.</span>
            </label>
            <label class="mode ${s.mode === 'practice' ? 'active' : ''}">
              <input type="radio" name="mode" value="practice" data-setup="mode" ${s.mode === 'practice' ? 'checked' : ''}/>
              <strong>Practice</strong>
              <span>Pick a paper, domain, or topic. Optionally see the answer and explanation after each question.</span>
            </label>
          </div>
        </fieldset>
        ${s.mode === 'exam' ? examFields : practiceFields}
        <div class="exam-rules">
          <h2>On the exam</h2>
          <ul>
            <li><strong>Multiple choice</strong> questions have one correct answer and three incorrect answers.</li>
            <li><strong>Multiple response</strong> questions say how many to choose, for example "(Select TWO.)". You must choose all the correct answers to get credit. There is no partial credit.</li>
            <li>Unanswered questions are scored as incorrect, and there is no penalty for guessing.</li>
            <li>Use <strong>Flag for review</strong> to mark questions to come back to, then use the review screen before you end the exam.</li>
          </ul>
        </div>
        <div class="row-actions end">
          <button class="btn btn-secondary" data-action="go-home">Back</button>
          <button class="btn btn-primary" data-action="start-session" ${canStart ? '' : 'disabled'}>Begin ${s.mode === 'exam' ? 'exam' : 'practice'}</button>
        </div>
      </section>`;
  }

  // ── Exam ──
  function examHeader() {
    const left = remainingSeconds();
    return `
      <div class="exam-bar">
        <div class="exam-bar-title">
          <strong>${esc(session.examCode)}</strong>
          <span class="muted">${esc(paperTitle(session.examCode, session.paper))} · ${session.mode === 'exam' ? 'Exam simulation' : 'Practice'}</span>
        </div>
        ${
          left !== null
            ? `<div class="timer ${left <= LOW_TIME_SECONDS ? 'low' : ''}"><span class="timer-label">Time remaining</span> <span id="timer">${formatClock(left)}</span></div>`
            : '<div class="timer untimed"><span class="timer-label">Untimed</span></div>'
        }
      </div>`;
  }

  function renderExam() {
    const idx = session.current;
    const resolved = resolveItem(session.examCode, session.items[idx]);
    if (!resolved) return '<section class="card"><p>This question is no longer in the bank.</p></section>';
    const response = session.responses[idx] || [];
    const required = resolved.correct.length;
    const multi = required > 1;
    const revealed = !!session.revealed[idx];
    const flagged = !!session.flagged[idx];
    const isLast = idx === session.items.length - 1;
    const answered = session.items.filter((_, i) => (session.responses[i] || []).length).length;
    const progress = pct(answered, session.items.length);

    const options = resolved.options
      .map((text, i) => {
        const selected = response.includes(i);
        let state = '';
        if (revealed) state = resolved.correct.includes(i) ? 'correct' : selected ? 'incorrect' : '';
        return `
        <li>
          <label class="option ${selected ? 'selected' : ''} ${state}">
            <input type="${multi ? 'checkbox' : 'radio'}" name="answer" value="${i}" data-action="select"
              ${selected ? 'checked' : ''} ${revealed ? 'disabled' : ''}/>
            <span class="option-letter">${LETTERS[i]}.</span>
            <span class="option-text">${esc(text)}</span>
          </label>
        </li>`;
      })
      .join('');

    const feedback = revealed
      ? (() => {
          const ok = SCORING.isCorrect(resolved.correct, response);
          return `
          <div class="feedback ${ok ? 'ok' : 'bad'}" role="status">
            <strong>${ok ? 'Correct' : 'Incorrect'}.</strong>
            Correct answer${required > 1 ? 's' : ''}: ${resolved.correct.map((c) => LETTERS[c]).join(', ')}.
            <span class="muted small">· Topic ${esc(resolved.q.topic)} ${esc(topicName(EXAMS[session.examCode], resolved.q.topic))}</span>
            <p>${esc(resolved.q.explanation)}</p>
          </div>`;
        })()
      : '';

    const canCheck = session.immediateFeedback && !revealed;

    return `
      ${examHeader()}
      <div class="progress" aria-hidden="true"><div style="width:${progress}%"></div></div>
      <section class="card question-card">
        <div class="question-head">
          <span class="q-number">Question ${idx + 1} of ${session.items.length}</span>
          <label class="flag ${flagged ? 'on' : ''}">
            <input type="checkbox" data-action="toggle-flag" ${flagged ? 'checked' : ''}/>
            ${FLAG_ICON} Flag for review
          </label>
        </div>
        <p class="stem">${esc(resolved.q.question.replace(/\s*\(Select [A-Z]+\.\)\s*$/, ''))}${
      multi ? ` <strong class="select-n">(Select ${selectWord(required)}.)</strong>` : ''
    }</p>
        ${multi && !revealed ? `<p class="muted small">${response.length} of ${required} selected</p>` : ''}
        <ul class="options">${options}</ul>
        ${feedback}
      </section>
      <div class="exam-footer">
        <button class="btn btn-secondary" data-action="prev" ${idx === 0 ? 'disabled' : ''}>Previous</button>
        <div class="footer-mid">
          ${canCheck ? `<button class="btn btn-accent" data-action="check" ${response.length === required ? '' : 'disabled'}>Check answer</button>` : ''}
        </div>
        <div class="footer-right">
          <button class="btn btn-secondary" data-action="open-review">Review all</button>
          ${isLast ? '<button class="btn btn-primary" data-action="open-review">Finish</button>' : '<button class="btn btn-primary" data-action="next">Next</button>'}
        </div>
      </div>`;
  }

  // ── Review screen ──
  function renderReview() {
    const rows = session.items.map((item, i) => {
      const r = resolveItem(session.examCode, item);
      const complete = !!r && (session.responses[i] || []).length === r.correct.length;
      return { i, complete, flagged: !!session.flagged[i] };
    });
    const incomplete = rows.filter((r) => !r.complete).length;
    const flaggedCount = rows.filter((r) => r.flagged).length;
    const shown = rows.filter((r) =>
      ui.reviewFilter === 'incomplete' ? !r.complete : ui.reviewFilter === 'flagged' ? r.flagged : true
    );
    const filterBtn = (key, label) =>
      `<button class="btn ${ui.reviewFilter === key ? 'btn-primary' : 'btn-secondary'}" aria-pressed="${ui.reviewFilter === key}" data-action="review-filter" data-filter="${key}">${label}</button>`;

    return `
      ${examHeader()}
      <section class="card review">
        <h1>Review</h1>
        <p>${session.items.length - incomplete} of ${session.items.length} answered · ${incomplete} incomplete · ${flaggedCount} flagged.
        Select a question to go back to it.</p>
        <div class="row-actions">
          ${filterBtn('all', 'Review all')}
          ${filterBtn('incomplete', `Review incomplete (${incomplete})`)}
          ${filterBtn('flagged', `Review flagged (${flaggedCount})`)}
        </div>
        ${
          shown.length
            ? `<ol class="review-grid">${shown
                .map(
                  (r) => `<li><button class="review-cell ${r.complete ? 'done' : 'todo'} ${r.flagged ? 'flagged' : ''}" data-action="goto" data-index="${r.i}">
                  <span class="cell-num">${r.i + 1}</span>
                  <span class="cell-status">${r.flagged ? `${FLAG_ICON} ` : ''}${r.complete ? 'Answered' : 'Incomplete'}</span>
                </button></li>`
                )
                .join('')}</ol>`
            : '<p class="muted">No questions match this filter.</p>'
        }
        <div class="row-actions end">
          <button class="btn btn-secondary" data-action="back-to-question">Return to question ${session.current + 1}</button>
          <button class="btn btn-danger" data-action="end-exam">End ${session.mode === 'exam' ? 'exam' : 'practice'}</button>
        </div>
      </section>`;
  }

  // ── Results ──
  function syncNote(a) {
    if (a.sync === 'synced') return '<span class="pill pass">Sent to your teacher</span>';
    if (a.sync === 'demo') return '<span class="pill pass">Saved in this browser (demo only)</span>';
    if (a.sync === 'ignored') return '<span class="pill warn">Not re-added because your teacher deleted this result</span>';
    if (a.sync === 'storage-error') return '<span class="pill fail">This device could not queue the result. Keep this page open and tell your teacher.</span>';
    if (a.sync === 'rejected') return '<span class="pill fail">Your teacher\'s server did not accept this result</span>';
    return '<span class="pill warn">Not sent to your teacher yet. It will be sent automatically when the connection is back.</span>';
  }

  function renderResults() {
    const attempt = getHistory().find((a) => a.id === ui.resultsAttemptId);
    if (!attempt) {
      ui.view = 'home';
      return renderHome();
    }
    const exam = EXAMS[attempt.examCode];
    const threshold = SCORING.passPercent(exam);
    const scorePos = ((attempt.score - 100) / 900) * 100;
    const passPos = ((exam.passingScore - 100) / 900) * 100;

    const statRow = (label, c, t) => {
      const p = t ? (c / t) * 100 : 0;
      const meets = p >= threshold;
      return `<tr>
        <td>${label}</td><td>${c}/${t}</td>
        <td class="bar-cell"><div class="bar"><div class="${meets ? 'meets' : 'needs'}" style="width:${Math.round(p)}%"></div></div></td>
        <td><span class="pill ${meets ? 'pass' : 'fail'}">${meets ? 'Meets competencies' : 'Needs improvement'}</span></td>
      </tr>`;
    };
    const domainRows = attempt.domainStats
      .map((d) => statRow(esc(`${d.id}. ${exam.domains.find((x) => x.id === d.id).name}`), d.correct, d.total))
      .join('');
    const weakTopics = attempt.topicStats
      .slice()
      .sort((a, b) => a.correct / a.total - b.correct / b.total)
      .map((t) => statRow(`${esc(t.id)} ${esc(topicName(exam, t.id))}`, t.correct, t.total))
      .join('');

    const items = attempt.results
      .map((r, i) => ({ r, i, resolved: resolveResult(exam.code, r) }))
      .filter((x) => x.resolved)
      .filter((x) => (ui.resultsFilter === 'incorrect' ? !x.r.correct : ui.resultsFilter === 'flagged' ? x.r.flagged : true));

    const answerList = items
      .map(({ r, i, resolved }) => {
        const chosen = r.selected.map((orig) => r.order.indexOf(orig));
        return `
        <article class="answer-item ${r.correct ? 'ok' : 'bad'}">
          <header>
            <span class="q-number">Question ${i + 1}</span>
            <span class="muted small">Topic ${esc(resolved.q.topic)}: ${esc(topicName(exam, resolved.q.topic))}</span>
            ${r.flagged ? `<span class="muted small">${FLAG_ICON} Flagged</span>` : ''}
            <span class="pill ${r.correct ? 'pass' : 'fail'}">${r.correct ? 'Correct' : chosen.length ? 'Incorrect' : 'Not answered'}</span>
          </header>
          <p class="stem">${esc(resolved.q.question)}</p>
          <ul class="options compact">
            ${resolved.options
              .map((text, k) => {
                const right = resolved.correct.includes(k);
                const picked = chosen.includes(k);
                return `<li class="option static ${right ? 'correct' : picked ? 'incorrect' : ''}">
                  <span class="option-letter">${LETTERS[k]}.</span><span class="option-text">${esc(text)}</span>
                  ${picked ? '<span class="tag">Your answer</span>' : ''}${right ? '<span class="tag tag-ok">Correct</span>' : ''}
                </li>`;
              })
              .join('')}
          </ul>
          <div class="explanation"><strong>Explanation:</strong> ${esc(resolved.q.explanation)}</div>
        </article>`;
      })
      .join('');

    const incorrectCount = attempt.results.filter((r) => !r.correct).length;
    const flaggedCount = attempt.results.filter((r) => r.flagged).length;
    const filterBtn = (key, label) =>
      `<button class="btn ${ui.resultsFilter === key ? 'btn-primary' : 'btn-secondary'}" aria-pressed="${ui.resultsFilter === key}" data-action="results-filter" data-filter="${key}">${label}</button>`;

    return `
      <nav class="crumbs"><a href="#" data-action="go-home">Home</a> › ${esc(exam.code)} › Results</nav>
      <section class="card results-summary">
        <div class="result-head">
          <div>
            <p class="muted small">${esc(attempt.student)} · ${esc(exam.code)} · ${esc(paperTitle(exam.code, attempt.paper))} ·
              ${attempt.mode === 'exam' ? 'Exam simulation' : 'Practice'} · ${esc(formatDate(attempt.finishedAt))}</p>
            <h1 class="${attempt.passed ? 'pass-text' : 'fail-text'}">${attempt.passed ? 'PASS' : 'FAIL'}</h1>
            ${attempt.endedBy === 'timeout' ? '<p class="notice">Time ran out. The exam was ended automatically.</p>' : ''}
            <p>${syncNote(attempt)}</p>
          </div>
          <div class="score-box">
            <span class="score">${attempt.score}</span>
            <span class="muted small">Estimated scaled score (passing: ${exam.passingScore})</span>
          </div>
        </div>
        <div class="scale" aria-hidden="true">
          <div class="scale-fill ${attempt.passed ? 'meets' : 'needs'}" style="width:${scorePos}%"></div>
          <div class="scale-pass" style="left:${passPos}%"><span>${exam.passingScore}</span></div>
        </div>
        <div class="scale-labels muted small"><span>100</span><span>1000</span></div>
        <dl class="facts">
          <div><dt>Correct</dt><dd>${attempt.correctCount} / ${attempt.total} (${pct(attempt.correctCount, attempt.total)}%)</dd></div>
          <div><dt>Time used</dt><dd>${formatDuration(attempt.elapsedSeconds)}${attempt.timeLimitSeconds ? ` of ${formatDuration(attempt.timeLimitSeconds)}` : ''}</dd></div>
          <div><dt>Flagged</dt><dd>${flaggedCount}</dd></div>
        </dl>

        <h2>Performance by domain</h2>
        <div class="table-wrap"><table class="domains">
          <thead><tr><th>Domain</th><th>Correct</th><th class="bar-cell">Score</th><th>Assessment</th></tr></thead>
          <tbody>${domainRows}</tbody>
        </table></div>

        <h2>Topics, weakest first</h2>
        <div class="table-wrap"><table class="domains">
          <thead><tr><th>Exam guide task</th><th>Correct</th><th class="bar-cell">Score</th><th>Assessment</th></tr></thead>
          <tbody>${weakTopics}</tbody>
        </table></div>
        <p class="muted small">"Meets competencies" means at least ${Math.ceil(threshold)}% correct, the share needed to pass under this app's scoring.
        Topics with only one or two questions in a test are a rough signal.</p>

        <div class="row-actions end">
          <button class="btn btn-secondary" data-action="go-home">Home</button>
          ${incorrectCount ? `<button class="btn btn-secondary" data-action="practice-missed" data-exam="${esc(exam.code)}">Practice questions I got wrong</button>` : ''}
          <button class="btn btn-primary" data-action="open-setup" data-exam="${esc(exam.code)}">New test</button>
        </div>
      </section>

      <section class="card">
        <div class="section-head">
          <h2>Answers and explanations</h2>
          <div class="row-actions">
            ${filterBtn('all', `All (${attempt.results.length})`)}
            ${filterBtn('incorrect', `Incorrect (${incorrectCount})`)}
            ${filterBtn('flagged', `Flagged (${flaggedCount})`)}
          </div>
        </div>
        ${answerList || '<p class="muted">No questions match this filter.</p>'}
      </section>`;
  }

  // ───────────────────────── Actions ─────────────────────────
  function go(view) {
    ui.view = view;
    render();
    window.scrollTo(0, 0);
  }

  function setResponse(index, checked, multi, required) {
    const current = (session.responses[session.current] || []).slice();
    let next;
    if (!multi) next = [index];
    else if (checked) {
      next = current.includes(index) ? current : current.concat(index);
      if (next.length > required) {
        next = current;
        openModal({
          title: 'Selection limit',
          body: `<p>This question asks you to select ${selectWord(required)}. Clear one of your current choices before you choose another.</p>`,
          confirmLabel: 'OK',
          cancelLabel: null,
        });
      }
    } else next = current.filter((v) => v !== index);
    session.responses[session.current] = next.sort((a, b) => a - b);
    saveSession();
    render();
    requestAnimationFrame(() => {
      const input = appEl.querySelectorAll('input[data-action="select"]')[index];
      if (!input) return;
      if (modalRoot.innerHTML) modalReturnFocus = input;
      else input.focus();
    });
  }

  appEl.addEventListener('submit', (event) => {
    if (event.target.id !== 'name-form') return;
    event.preventDefault();
    const name = cleanName(document.getElementById('student-name').value);
    const err = nameError(name);
    if (err) {
      document.getElementById('name-error').textContent = err;
      return;
    }
    student = { name };
    saveJSON(KEY.student, student);
    go('home');
  });

  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled || el.tagName === 'INPUT') return;
    if (!appEl.contains(el) && !studentBadge.contains(el) && !el.classList.contains('brand')) return;
    event.preventDefault();
    const action = el.dataset.action;

    switch (action) {
      case 'go-home':
        if (ui.view === 'exam' || ui.view === 'review') {
          openModal({
            title: 'Leave the test?',
            body: '<p>Your progress is saved, and you can resume from the home page. If the test is timed, the clock keeps running.</p>',
            confirmLabel: 'Go to home',
            onConfirm: () => go('home'),
          });
        } else go(student ? 'home' : 'name');
        break;
      case 'retry-load':
        boot();
        break;
      case 'change-name':
        if (session) {
          openModal({
            title: 'Finish or discard your test first',
            body: '<p>You have a test in progress. Finish it or discard it before you change the student name.</p>',
            confirmLabel: 'OK',
            cancelLabel: null,
          });
        } else go('name');
        break;
      case 'open-setup':
        ui.examCode = el.dataset.exam;
        ui.setup = defaultSetup(EXAMS[ui.examCode]);
        go('setup');
        break;
      case 'practice-missed':
        ui.examCode = el.dataset.exam;
        ui.setup = Object.assign(defaultSetup(EXAMS[ui.examCode]), { mode: 'practice', focus: 'missed', count: 9999 });
        go('setup');
        break;
      case 'start-session': {
        const start = () => {
          session = buildSession(EXAMS[ui.examCode], ui.setup);
          if (!session.items.length) {
            session = null;
            return;
          }
          saveSession();
          go('exam');
        };
        if (session) {
          openModal({
            title: 'Replace the test in progress?',
            body: '<p>Starting a new test discards the one in progress.</p>',
            confirmLabel: 'Discard and start',
            danger: true,
            onConfirm: start,
          });
        } else start();
        break;
      }
      case 'resume-session':
        if (session.deadline && remainingSeconds() <= 0) finishSession('timeout');
        else go('exam');
        break;
      case 'discard-session':
        openModal({
          title: 'Discard this test?',
          body: '<p>Your answers will be lost, and this test will not be sent to your teacher.</p>',
          confirmLabel: 'Discard',
          danger: true,
          onConfirm: () => {
            stopTimer();
            session = null;
            saveSession();
            render();
          },
        });
        break;
      case 'view-attempt':
        ui.resultsAttemptId = el.dataset.id;
        ui.resultsFilter = 'all';
        go('results');
        break;
      case 'results-filter':
        ui.resultsFilter = el.dataset.filter;
        render();
        break;
      case 'prev':
        if (session.current > 0) session.current -= 1;
        saveSession();
        go('exam');
        break;
      case 'next':
        if (session.current < session.items.length - 1) session.current += 1;
        saveSession();
        go('exam');
        break;
      case 'check':
        session.revealed[session.current] = true;
        saveSession();
        render();
        break;
      case 'open-review':
        ui.reviewFilter = 'all';
        go('review');
        break;
      case 'review-filter':
        ui.reviewFilter = el.dataset.filter;
        render();
        break;
      case 'goto':
        session.current = Number(el.dataset.index);
        saveSession();
        go('exam');
        break;
      case 'back-to-question':
        go('exam');
        break;
      case 'end-exam': {
        const incomplete = session.items.filter((item, i) => {
          const r = resolveItem(session.examCode, item);
          return !r || (session.responses[i] || []).length !== r.correct.length;
        }).length;
        const flaggedCount = Object.values(session.flagged).filter(Boolean).length;
        openModal({
          title: `End ${session.mode === 'exam' ? 'exam' : 'practice'}?`,
          body: `<p>After you end, you cannot change your answers. Your result is sent to your teacher.</p>
            ${incomplete ? `<p><strong>${incomplete}</strong> question${incomplete === 1 ? ' is' : 's are'} incomplete and will be scored as incorrect.</p>` : ''}
            ${flaggedCount ? `<p><strong>${flaggedCount}</strong> question${flaggedCount === 1 ? ' is' : 's are'} flagged for review.</p>` : ''}`,
          confirmLabel: 'End and see results',
          onConfirm: () => finishSession('submitted'),
        });
        break;
      }
      default:
        break;
    }
  });

  appEl.addEventListener('change', (event) => {
    const el = event.target;
    if (el.dataset.setup) {
      const key = el.dataset.setup;
      if (key === 'count') ui.setup.count = Number(el.value);
      else if (key === 'timed' || key === 'immediateFeedback') ui.setup[key] = el.checked;
      else ui.setup[key] = el.value;
      render();
      return;
    }
    if (!session) return;
    if (el.dataset.action === 'toggle-flag') {
      session.flagged[session.current] = el.checked;
      saveSession();
      render();
      requestAnimationFrame(() => appEl.querySelector('[data-action="toggle-flag"]')?.focus());
    } else if (el.dataset.action === 'select') {
      if (session.revealed[session.current]) return;
      const r = resolveItem(session.examCode, session.items[session.current]);
      setResponse(Number(el.value), el.checked, r.correct.length > 1, r.correct.length);
    }
  });

  // Keyboard: ←/→ move, R flags for review, A–F or 1–6 select, Esc closes dialogs.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modalRoot.innerHTML) return closeModal();
    if (ui.view !== 'exam' || !session || modalRoot.innerHTML) return;
    if (['SELECT', 'TEXTAREA'].includes(event.target.tagName) || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const click = (sel) => {
      const b = appEl.querySelector(sel);
      if (b && !b.disabled) b.click();
    };
    if (key === 'arrowright') click('[data-action="next"]');
    else if (key === 'arrowleft') click('[data-action="prev"]');
    else if (key === 'r') click('[data-action="toggle-flag"]');
    else {
      const letter = 'abcdef'.indexOf(key);
      const idx = letter >= 0 ? letter : /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
      const inputs = appEl.querySelectorAll('input[data-action="select"]');
      if (idx >= 0 && idx < inputs.length && !inputs[idx].disabled) inputs[idx].click();
    }
  });

  window.addEventListener('online', flushOutbox);
  setInterval(() => {
    if (getOutbox().length) flushOutbox();
  }, 60 * 1000);

  // ───────────────────────── Boot ─────────────────────────
  async function boot() {
    ui.view = 'loading';
    render();
    try {
      await loadBanks();
    } catch (e) {
      ui.error = e.message;
      ui.view = 'error';
      render();
      return;
    }
    migrateLegacyOutbox();
    flushOutbox();
    if (!student) return go('name');
    if (session && session.deadline && remainingSeconds() <= 0) return finishSession('timeout');
    go('home');
  }

  boot();
})();
