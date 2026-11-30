/* AWS Exam Prep – single-page app, no build step, no dependencies. */
(function () {
  'use strict';

  const EXAMS = window.EXAMS;
  const STORAGE = {
    session: 'awsprep.session.v1',
    history: 'awsprep.history.v1',
    missed: 'awsprep.missed.v1',
  };
  const MAX_HISTORY = 30;
  const LOW_TIME_SECONDS = 5 * 60;
  const LETTERS = 'ABCDEFGHIJ';
  // Inline SVG so the icon does not depend on the system having a flag glyph in its fonts.
  const FLAG_ICON =
    '<svg class="flag-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">' +
    '<path d="M3 1v14" stroke="currentColor" stroke-width="1.6" fill="none"/>' +
    '<path d="M3.8 2h9l-2.2 3.2L12.8 8.5h-9z" fill="currentColor"/></svg>';
  const COUNT_WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'];

  const appEl = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');

  // ───────────────────────── State ─────────────────────────
  const ui = {
    view: 'home', // home | setup | exam | review | results
    examCode: null,
    reviewFilter: 'all', // review screen: all | incomplete | flagged
    resultsAttemptId: null,
    resultsFilter: 'all', // results answer list: all | incorrect | flagged
    setup: null,
  };
  let session = loadJSON(STORAGE.session, null);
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
    } catch (e) {
      console.warn('Could not save to localStorage', e);
    }
  }
  const saveSession = () => saveJSON(STORAGE.session, session);
  const getHistory = () => loadJSON(STORAGE.history, []);
  const getMissed = () => loadJSON(STORAGE.missed, {});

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

  function formatClock(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
  }

  function formatDuration(totalSeconds) {
    const s = Math.max(0, Math.round(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h) return `${h} h ${m} min`;
    if (m) return `${m} min`;
    return `${s} s`;
  }

  function formatDate(ms) {
    return new Date(ms).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  function questionById(exam, id) {
    return exam.questions.find((q) => q.id === id) || null;
  }

  /** Resolve a stored item ({id, order}) into displayable options and correct indexes. */
  function resolveItem(exam, item) {
    const q = questionById(exam, item.id);
    if (!q) return null;
    const options = item.order.map((orig) => q.options[orig]);
    const correct = [];
    item.order.forEach((orig, displayIdx) => {
      if (q.answer.includes(orig)) correct.push(displayIdx);
    });
    return { q, options, correct };
  }

  function isCorrect(correct, response) {
    if (!response || response.length !== correct.length) return false;
    return correct.every((c) => response.includes(c));
  }

  /** AWS reports a scaled score from 100 to 1000. This maps percent correct linearly onto that scale. */
  function scaledScore(correctCount, total) {
    if (!total) return 100;
    return Math.round(100 + (900 * correctCount) / total);
  }

  /** Percent correct needed to reach the passing scaled score under the linear mapping. */
  function passPercent(exam) {
    return ((exam.passingScore - 100) / 900) * 100;
  }

  // ───────────────────────── Exam builder ─────────────────────────
  /**
   * Choose `count` questions from the pool, distributed across domains
   * according to the exam guide weighting. If a domain does not have
   * enough questions, the remaining slots go to other domains by weight.
   */
  function pickWeighted(exam, pool, count) {
    const byDomain = {};
    exam.domains.forEach((d) => (byDomain[d.id] = shuffle(pool.filter((q) => q.domain === d.id))));
    const target = Math.min(count, pool.length);

    // Initial allocation by weight (largest remainder method).
    const raw = exam.domains.map((d) => ({ id: d.id, weight: d.weight, exact: (target * d.weight) / 100 }));
    raw.forEach((r) => (r.n = Math.min(Math.floor(r.exact), byDomain[r.id].length)));
    let assigned = raw.reduce((sum, r) => sum + r.n, 0);

    // Fill remaining slots: prefer domains with larger remainder, then larger weight, with spare questions.
    while (assigned < target) {
      const candidates = raw
        .filter((r) => r.n < byDomain[r.id].length)
        .sort((a, b) => b.exact - b.n - (a.exact - a.n) || b.weight - a.weight);
      if (!candidates.length) break;
      candidates[0].n += 1;
      assigned += 1;
    }

    const chosen = [];
    raw.forEach((r) => chosen.push(...byDomain[r.id].slice(0, r.n)));
    return shuffle(chosen);
  }

  function buildSession(exam, config) {
    let pool = exam.questions;
    if (config.source === 'missed') {
      const missedIds = new Set(getMissed()[exam.code] || []);
      pool = pool.filter((q) => missedIds.has(q.id));
    } else if (config.source !== 'all') {
      const domainId = Number(config.source);
      pool = pool.filter((q) => q.domain === domainId);
    }

    const questions =
      config.source === 'all'
        ? pickWeighted(exam, pool, config.count)
        : shuffle(pool).slice(0, Math.min(config.count, pool.length));

    const items = questions.map((q) => ({
      id: q.id,
      order: shuffle(q.options.map((_, i) => i)),
    }));

    const now = Date.now();
    let durationSeconds = null;
    if (config.timed) {
      // Real-exam pace: same seconds per question as the official exam.
      durationSeconds = Math.round((exam.durationMinutes * 60 * items.length) / exam.questionCount);
    }

    return {
      examCode: exam.code,
      mode: config.mode, // 'exam' | 'practice'
      immediateFeedback: config.mode === 'practice' && config.immediateFeedback,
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

  // ───────────────────────── Finishing & scoring ─────────────────────────
  function finishSession(reason) {
    if (!session) return;
    stopTimer();
    const exam = EXAMS[session.examCode];
    const finishedAt = Date.now();

    const domainStats = {};
    exam.domains.forEach((d) => (domainStats[d.id] = { id: d.id, name: d.name, correct: 0, total: 0 }));

    const results = [];
    let correctCount = 0;
    session.items.forEach((item, idx) => {
      const resolved = resolveItem(exam, item);
      if (!resolved) return;
      const response = session.responses[idx] || [];
      const ok = isCorrect(resolved.correct, response);
      if (ok) correctCount += 1;
      domainStats[resolved.q.domain].total += 1;
      if (ok) domainStats[resolved.q.domain].correct += 1;
      results.push({ id: item.id, order: item.order, response, correct: ok, flagged: !!session.flagged[idx] });
    });

    const total = results.length;
    const score = scaledScore(correctCount, total);
    const attempt = {
      id: `${finishedAt}-${Math.random().toString(36).slice(2, 8)}`,
      examCode: exam.code,
      mode: session.mode,
      startedAt: session.startedAt,
      finishedAt,
      elapsedSeconds: Math.round((finishedAt - session.startedAt) / 1000),
      timeLimitSeconds: session.durationSeconds,
      endedBy: reason, // 'submitted' | 'timeout'
      total,
      correctCount,
      score,
      passed: score >= exam.passingScore,
      domainStats: Object.values(domainStats).filter((d) => d.total > 0),
      results,
    };

    const history = getHistory();
    history.unshift(attempt);
    saveJSON(STORAGE.history, history.slice(0, MAX_HISTORY));

    // Track missed questions; a correct answer later removes it from the list.
    const missed = getMissed();
    const set = new Set(missed[exam.code] || []);
    results.forEach((r) => (r.correct ? set.delete(r.id) : set.add(r.id)));
    missed[exam.code] = Array.from(set);
    saveJSON(STORAGE.missed, missed);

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
  function openModal({ title, body, confirmLabel, cancelLabel = 'Cancel', onConfirm }) {
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <h2 id="modal-title">${esc(title)}</h2>
          <div class="modal-body">${body}</div>
          <div class="modal-actions">
            <button class="btn btn-secondary" data-modal="cancel">${esc(cancelLabel)}</button>
            <button class="btn btn-primary" data-modal="confirm">${esc(confirmLabel)}</button>
          </div>
        </div>
      </div>`;
    modalRoot.querySelector('[data-modal="cancel"]').onclick = closeModal;
    modalRoot.querySelector('[data-modal="confirm"]').onclick = () => {
      closeModal();
      onConfirm();
    };
    modalRoot.querySelector('[data-modal="confirm"]').focus();
  }

  function closeModal() {
    modalRoot.innerHTML = '';
  }

  // ───────────────────────── Views ─────────────────────────
  function render() {
    if (ui.view !== 'exam' && ui.view !== 'review') stopTimer();
    switch (ui.view) {
      case 'setup':
        appEl.innerHTML = renderSetup();
        break;
      case 'exam':
        appEl.innerHTML = renderExam();
        startTimerIfNeeded();
        break;
      case 'review':
        appEl.innerHTML = renderReview();
        startTimerIfNeeded();
        break;
      case 'results':
        appEl.innerHTML = renderResults();
        break;
      default:
        appEl.innerHTML = renderHome();
    }
  }

  function startTimerIfNeeded() {
    if (session && session.deadline && !timerHandle) startTimer();
    else tick();
  }

  // ── Home ──
  function renderHome() {
    const history = getHistory();
    const missed = getMissed();

    const resume = session
      ? (() => {
          const exam = EXAMS[session.examCode];
          const answered = Object.keys(session.responses).filter((k) => session.responses[k].length).length;
          const left = remainingSeconds();
          return `
          <section class="card resume">
            <div>
              <h2>Test in progress</h2>
              <p>${esc(exam.code)} · ${session.mode === 'exam' ? 'Exam simulation' : 'Practice'} ·
                ${answered} of ${session.items.length} answered${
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
        const attempts = history.filter((h) => h.examCode === exam.code && h.mode === 'exam');
        const best = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null;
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
            <div><dt>Passing score</dt><dd>${exam.passingScore} / 1000</dd></div>
            <div><dt>Question bank</dt><dd>${exam.questions.length}</dd></div>
          </dl>
          <ul class="domain-list">
            ${exam.domains
              .map((d) => `<li><span>Domain ${d.id}: ${esc(d.name)}</span><span>${d.weight}%</span></li>`)
              .join('')}
          </ul>
          <p class="muted small">
            ${best !== null ? `Best simulation score: <strong>${best}</strong>` : 'No exam simulations taken yet'}
            ${missedCount ? ` · ${missedCount} question${missedCount === 1 ? '' : 's'} to revisit` : ''}
          </p>
          <button class="btn btn-primary btn-block" data-action="open-setup" data-exam="${esc(exam.code)}">Start</button>
        </section>`;
      })
      .join('');

    const historyRows = history.length
      ? `
      <section class="card">
        <div class="section-head">
          <h2>Recent attempts</h2>
          <button class="btn btn-link" data-action="clear-history">Clear history</button>
        </div>
        <div class="table-wrap">
        <table class="history">
          <thead><tr><th>Date</th><th>Exam</th><th>Mode</th><th>Score</th><th>Correct</th><th>Result</th><th></th></tr></thead>
          <tbody>
            ${history
              .slice(0, 10)
              .map(
                (a) => `
              <tr>
                <td>${esc(formatDate(a.finishedAt))}</td>
                <td>${esc(a.examCode)}</td>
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
        <h1>Prepare for your AWS Certification exam</h1>
        <p>Timed exam simulations and practice sets in the same format as the real exams: multiple choice and multiple response questions,
        flag for review, a review screen, a scaled score, and a domain-by-domain breakdown.</p>
      </section>
      ${resume}
      <div class="exam-grid">${cards}</div>
      ${historyRows}
      <p class="disclaimer">These are original practice questions. They are not real exam questions and are not affiliated with or endorsed by AWS.
      The scaled score is an estimate; AWS uses its own scaling model, and the real exam also contains 15 unscored questions.</p>`;
  }

  // ── Setup ──
  function defaultSetup(exam) {
    return {
      mode: 'exam',
      count: 20,
      source: 'all',
      timed: false,
      immediateFeedback: true,
      examCode: exam.code,
    };
  }

  function renderSetup() {
    const exam = EXAMS[ui.examCode];
    const s = ui.setup;
    const missedCount = (getMissed()[exam.code] || []).length;
    const examQ = Math.min(exam.questionCount, exam.questions.length);
    const shortBank = exam.questions.length < exam.questionCount;

    const poolSize =
      s.source === 'all'
        ? exam.questions.length
        : s.source === 'missed'
        ? missedCount
        : exam.questions.filter((q) => q.domain === Number(s.source)).length;

    const countOptions = [10, 20, 30, 65]
      .filter((n) => n < poolSize)
      .concat([poolSize])
      .filter((n, i, arr) => n > 0 && arr.indexOf(n) === i);
    if (!countOptions.includes(s.count)) {
      // Keep the largest available count that does not exceed the previous choice.
      const fitting = countOptions.filter((n) => n <= s.count);
      s.count = fitting.length ? fitting[fitting.length - 1] : countOptions[0] || 0;
    }

    const practiceFields = `
      <fieldset class="field">
        <legend>Questions from</legend>
        <select data-setup="source">
          <option value="all" ${s.source === 'all' ? 'selected' : ''}>All domains (weighted like the real exam)</option>
          ${exam.domains
            .map(
              (d) =>
                `<option value="${d.id}" ${String(s.source) === String(d.id) ? 'selected' : ''}>Domain ${d.id}: ${esc(d.name)}</option>`
            )
            .join('')}
          <option value="missed" ${s.source === 'missed' ? 'selected' : ''} ${missedCount ? '' : 'disabled'}>
            Questions I got wrong (${missedCount})
          </option>
        </select>
      </fieldset>
      <fieldset class="field">
        <legend>Number of questions</legend>
        <div class="chip-row">
          ${countOptions
            .map(
              (n) => `
            <label class="chip ${s.count === n ? 'active' : ''}">
              <input type="radio" name="count" value="${n}" data-setup="count" ${s.count === n ? 'checked' : ''}/>
              ${n === poolSize ? `All (${n})` : n}
            </label>`
            )
            .join('')}
        </div>
      </fieldset>
      <fieldset class="field">
        <legend>Options</legend>
        <label class="check">
          <input type="checkbox" data-setup="immediateFeedback" ${s.immediateFeedback ? 'checked' : ''}/>
          Show the answer and explanation after each question
        </label>
        <label class="check">
          <input type="checkbox" data-setup="timed" ${s.timed ? 'checked' : ''}/>
          Timed, at real exam pace (${Math.round((exam.durationMinutes * 60) / exam.questionCount)} seconds per question)
        </label>
      </fieldset>`;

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
              <span>${examQ} questions · ${Math.round((exam.durationMinutes * examQ) / exam.questionCount)} minutes · weighted by domain.
              No feedback until you end the exam, like test day.</span>
            </label>
            <label class="mode ${s.mode === 'practice' ? 'active' : ''}">
              <input type="radio" name="mode" value="practice" data-setup="mode" ${s.mode === 'practice' ? 'checked' : ''}/>
              <strong>Practice</strong>
              <span>Choose a domain and question count. Optionally see the answer and explanation after each question.</span>
            </label>
          </div>
        </fieldset>

        ${s.mode === 'practice' ? practiceFields : ''}
        ${
          s.mode === 'exam' && shortBank
            ? `<p class="notice">The question bank has ${exam.questions.length} questions, fewer than the real exam's ${exam.questionCount}. The simulation uses all of them, with the time limit scaled to match.</p>`
            : ''
        }

        <div class="exam-rules">
          <h2>On the exam</h2>
          <ul>
            <li><strong>Multiple choice</strong> questions have one correct answer and three incorrect answers.</li>
            <li><strong>Multiple response</strong> questions say how many to choose, for example "(Select TWO.)". You must choose all the correct answers to get credit. There is no partial credit.</li>
            <li>Unanswered questions are scored as incorrect, and there is no penalty for guessing.</li>
            <li>Use <strong>Flag for review</strong> to mark questions you want to come back to. Use the review screen to see all, unanswered, or flagged questions before ending the exam.</li>
          </ul>
        </div>

        <div class="row-actions end">
          <button class="btn btn-secondary" data-action="go-home">Back</button>
          <button class="btn btn-primary" data-action="start-session" ${
            s.mode === 'practice' && !s.count ? 'disabled' : ''
          }>Begin ${s.mode === 'exam' ? 'exam' : 'practice'}</button>
        </div>
      </section>`;
  }

  // ── Exam ──
  function selectWord(n) {
    return COUNT_WORDS[n] || String(n);
  }

  function examHeader(exam) {
    const left = remainingSeconds();
    return `
      <div class="exam-bar">
        <div class="exam-bar-title">
          <strong>${esc(exam.code)}</strong>
          <span class="muted">${session.mode === 'exam' ? 'Exam simulation' : 'Practice'}</span>
        </div>
        ${
          left !== null
            ? `<div class="timer ${left <= LOW_TIME_SECONDS ? 'low' : ''}" aria-label="Time remaining">
                 <span class="timer-label">Time remaining</span> <span id="timer">${formatClock(left)}</span>
               </div>`
            : '<div class="timer untimed"><span class="timer-label">Untimed</span></div>'
        }
      </div>`;
  }

  function renderExam() {
    const exam = EXAMS[session.examCode];
    const idx = session.current;
    const item = session.items[idx];
    const resolved = resolveItem(exam, item);
    const response = session.responses[idx] || [];
    const multi = resolved.correct.length > 1;
    const required = resolved.correct.length;
    const revealed = !!session.revealed[idx];
    const flagged = !!session.flagged[idx];
    const isLast = idx === session.items.length - 1;
    const answeredCount = session.items.filter((_, i) => (session.responses[i] || []).length).length;
    const progress = Math.round((answeredCount / session.items.length) * 100);

    const options = resolved.options
      .map((text, i) => {
        const selected = response.includes(i);
        let stateClass = '';
        if (revealed) {
          if (resolved.correct.includes(i)) stateClass = 'correct';
          else if (selected) stateClass = 'incorrect';
        }
        return `
        <li>
          <label class="option ${selected ? 'selected' : ''} ${stateClass}">
            <input type="${multi ? 'checkbox' : 'radio'}" name="answer" value="${i}"
              data-action="select" ${selected ? 'checked' : ''} ${revealed ? 'disabled' : ''}/>
            <span class="option-letter">${LETTERS[i]}.</span>
            <span class="option-text">${esc(text)}</span>
          </label>
        </li>`;
      })
      .join('');

    const feedback = revealed
      ? (() => {
          const ok = isCorrect(resolved.correct, response);
          return `
          <div class="feedback ${ok ? 'ok' : 'bad'}" role="status">
            <strong>${ok ? 'Correct' : 'Incorrect'}.</strong>
            Correct answer${required > 1 ? 's' : ''}: ${resolved.correct.map((c) => LETTERS[c]).join(', ')}.
            <p>${esc(resolved.q.explanation)}</p>
          </div>`;
        })()
      : '';

    const canCheck = session.immediateFeedback && !revealed;
    const checkReady = response.length === required;

    return `
      ${examHeader(exam)}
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
          ${canCheck ? `<button class="btn btn-accent" data-action="check" ${checkReady ? '' : 'disabled'}>Check answer</button>` : ''}
        </div>
        <div class="footer-right">
          <button class="btn btn-secondary" data-action="open-review">Review all</button>
          ${
            isLast
              ? '<button class="btn btn-primary" data-action="open-review">Finish</button>'
              : '<button class="btn btn-primary" data-action="next">Next</button>'
          }
        </div>
      </div>`;
  }

  // ── Review screen (before ending the exam) ──
  function renderReview() {
    const exam = EXAMS[session.examCode];
    const rows = session.items.map((item, i) => {
      const resolved = resolveItem(exam, item);
      const response = session.responses[i] || [];
      const complete = resolved && response.length === resolved.correct.length;
      return { i, complete, flagged: !!session.flagged[i], resolved };
    });
    const incomplete = rows.filter((r) => !r.complete).length;
    const flaggedCount = rows.filter((r) => r.flagged).length;
    const shown = rows.filter((r) =>
      ui.reviewFilter === 'incomplete' ? !r.complete : ui.reviewFilter === 'flagged' ? r.flagged : true
    );

    const filterBtn = (key, label) =>
      `<button class="btn ${ui.reviewFilter === key ? 'btn-primary' : 'btn-secondary'}" data-action="review-filter" data-filter="${key}">${label}</button>`;

    return `
      ${examHeader(exam)}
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
            ? `<ol class="review-grid">
            ${shown
              .map(
                (r) => `
              <li>
                <button class="review-cell ${r.complete ? 'done' : 'todo'} ${r.flagged ? 'flagged' : ''}" data-action="goto" data-index="${r.i}"
                  title="Question ${r.i + 1}: ${r.complete ? 'answered' : 'incomplete'}${r.flagged ? ', flagged' : ''}">
                  <span class="cell-num">${r.i + 1}</span>
                  <span class="cell-status">${r.flagged ? `${FLAG_ICON} ` : ''}${r.complete ? 'Answered' : 'Incomplete'}</span>
                </button>
              </li>`
              )
              .join('')}
          </ol>`
            : '<p class="muted">No questions match this filter.</p>'
        }
        <div class="row-actions end">
          <button class="btn btn-secondary" data-action="back-to-question">Return to question ${session.current + 1}</button>
          <button class="btn btn-danger" data-action="end-exam">End ${session.mode === 'exam' ? 'exam' : 'practice'}</button>
        </div>
      </section>`;
  }

  // ── Results ──
  function renderResults() {
    const attempt = getHistory().find((a) => a.id === ui.resultsAttemptId);
    if (!attempt) {
      ui.view = 'home';
      return renderHome();
    }
    const exam = EXAMS[attempt.examCode];
    const threshold = passPercent(exam);
    const pct = attempt.total ? Math.round((attempt.correctCount / attempt.total) * 100) : 0;
    const scorePos = ((attempt.score - 100) / 900) * 100;
    const passPos = ((exam.passingScore - 100) / 900) * 100;

    const domainRows = attempt.domainStats
      .map((d) => {
        const p = d.total ? (d.correct / d.total) * 100 : 0;
        const meets = p >= threshold;
        return `
        <tr>
          <td>${esc(d.name)}</td>
          <td>${d.correct}/${d.total}</td>
          <td class="bar-cell"><div class="bar"><div class="${meets ? 'meets' : 'needs'}" style="width:${Math.round(p)}%"></div></div></td>
          <td><span class="pill ${meets ? 'pass' : 'fail'}">${meets ? 'Meets competencies' : 'Needs improvement'}</span></td>
        </tr>`;
      })
      .join('');

    const items = attempt.results
      .map((r, i) => ({ r, i, resolved: resolveItem(exam, r) }))
      .filter((x) => x.resolved)
      .filter((x) =>
        ui.resultsFilter === 'incorrect' ? !x.r.correct : ui.resultsFilter === 'flagged' ? x.r.flagged : true
      );

    const answerList = items
      .map(({ r, i, resolved }) => {
        const domain = exam.domains.find((d) => d.id === resolved.q.domain);
        return `
        <article class="answer-item ${r.correct ? 'ok' : 'bad'}">
          <header>
            <span class="q-number">Question ${i + 1}</span>
            <span class="muted small">Domain ${domain.id}: ${esc(domain.name)}</span>
            ${r.flagged ? `<span class="muted small">${FLAG_ICON} Flagged</span>` : ''}
            <span class="pill ${r.correct ? 'pass' : 'fail'}">${
              r.correct ? 'Correct' : r.response.length ? 'Incorrect' : 'Not answered'
            }</span>
          </header>
          <p class="stem">${esc(resolved.q.question)}</p>
          <ul class="options compact">
            ${resolved.options
              .map((text, k) => {
                const isRight = resolved.correct.includes(k);
                const chosen = r.response.includes(k);
                return `<li class="option static ${isRight ? 'correct' : chosen ? 'incorrect' : ''}">
                  <span class="option-letter">${LETTERS[k]}.</span>
                  <span class="option-text">${esc(text)}</span>
                  ${chosen ? '<span class="tag">Your answer</span>' : ''}
                  ${isRight ? '<span class="tag tag-ok">Correct</span>' : ''}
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
      `<button class="btn ${ui.resultsFilter === key ? 'btn-primary' : 'btn-secondary'}" data-action="results-filter" data-filter="${key}">${label}</button>`;

    return `
      <nav class="crumbs"><a href="#" data-action="go-home">Home</a> › ${esc(exam.code)} › Results</nav>
      <section class="card results-summary">
        <div class="result-head">
          <div>
            <p class="muted small">${esc(exam.name)} (${esc(exam.code)}) · ${
      attempt.mode === 'exam' ? 'Exam simulation' : 'Practice'
    } · ${esc(formatDate(attempt.finishedAt))}</p>
            <h1 class="${attempt.passed ? 'pass-text' : 'fail-text'}">${attempt.passed ? 'PASS' : 'FAIL'}</h1>
            ${attempt.endedBy === 'timeout' ? '<p class="notice">Time ran out. The exam was ended automatically.</p>' : ''}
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
          <div><dt>Correct</dt><dd>${attempt.correctCount} / ${attempt.total} (${pct}%)</dd></div>
          <div><dt>Time used</dt><dd>${formatDuration(attempt.elapsedSeconds)}${
      attempt.timeLimitSeconds ? ` of ${formatDuration(attempt.timeLimitSeconds)}` : ''
    }</dd></div>
          <div><dt>Flagged</dt><dd>${flaggedCount}</dd></div>
        </dl>

        <h2>Performance by domain</h2>
        <div class="table-wrap">
        <table class="domains">
          <thead><tr><th>Domain</th><th>Correct</th><th class="bar-cell">Score</th><th>Assessment</th></tr></thead>
          <tbody>${domainRows}</tbody>
        </table>
        </div>
        <p class="muted small">"Meets competencies" means you answered at least ${Math.ceil(
          threshold
        )}% of that domain's questions correctly, which is the share needed to pass under this app's scoring.</p>

        <div class="row-actions end">
          <button class="btn btn-secondary" data-action="go-home">Home</button>
          ${
            incorrectCount
              ? `<button class="btn btn-secondary" data-action="practice-missed" data-exam="${esc(exam.code)}">Practice questions I got wrong</button>`
              : ''
          }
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
  function goHome() {
    ui.view = 'home';
    render();
    window.scrollTo(0, 0);
  }

  function setResponse(index, checked, multi, required) {
    const current = (session.responses[session.current] || []).slice();
    let next;
    if (!multi) {
      next = [index];
    } else if (checked) {
      next = current.includes(index) ? current : current.concat(index);
      // Like the real exam, you cannot select more options than the question asks for.
      if (next.length > required) {
        next = current;
        flashSelectionLimit(required);
      }
    } else {
      next = current.filter((v) => v !== index);
    }
    session.responses[session.current] = next.sort((a, b) => a - b);
    saveSession();
    render();
  }

  function flashSelectionLimit(required) {
    openModal({
      title: 'Selection limit',
      body: `<p>This question asks you to select ${selectWord(required)}. Clear one of your current choices before you choose another.</p>`,
      confirmLabel: 'OK',
      cancelLabel: 'Close',
      onConfirm: () => {},
    });
  }

  appEl.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = el.dataset.action;

    // Inputs are handled in the change listener.
    if (el.tagName === 'INPUT') return;
    event.preventDefault();

    switch (action) {
      case 'go-home':
        goHome();
        break;
      case 'open-setup': {
        const exam = EXAMS[el.dataset.exam];
        ui.examCode = exam.code;
        ui.setup = defaultSetup(exam);
        ui.view = 'setup';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'practice-missed': {
        const exam = EXAMS[el.dataset.exam];
        ui.examCode = exam.code;
        ui.setup = Object.assign(defaultSetup(exam), { mode: 'practice', source: 'missed', count: 9999 });
        ui.view = 'setup';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'start-session': {
        const startNew = () => {
          const exam = EXAMS[ui.examCode];
          const config =
            ui.setup.mode === 'exam'
              ? { mode: 'exam', source: 'all', count: exam.questionCount, timed: true, immediateFeedback: false }
              : ui.setup;
          session = buildSession(exam, config);
          if (!session.items.length) {
            session = null;
            return;
          }
          saveSession();
          ui.view = 'exam';
          render();
          window.scrollTo(0, 0);
        };
        if (session) {
          openModal({
            title: 'Replace the test in progress?',
            body: '<p>You have a test in progress. Starting a new one discards it.</p>',
            confirmLabel: 'Discard and start',
            onConfirm: startNew,
          });
        } else startNew();
        break;
      }
      case 'resume-session':
        if (session.deadline && remainingSeconds() <= 0) {
          finishSession('timeout');
          break;
        }
        ui.view = 'exam';
        render();
        break;
      case 'discard-session':
        openModal({
          title: 'Discard this test?',
          body: '<p>Your answers in the test in progress will be lost. It will not be saved to your history.</p>',
          confirmLabel: 'Discard',
          onConfirm: () => {
            stopTimer();
            session = null;
            saveSession();
            render();
          },
        });
        break;
      case 'clear-history':
        openModal({
          title: 'Clear history?',
          body: '<p>This deletes all saved attempts and your list of questions to revisit on this device.</p>',
          confirmLabel: 'Clear',
          onConfirm: () => {
            saveJSON(STORAGE.history, null);
            saveJSON(STORAGE.missed, null);
            render();
          },
        });
        break;
      case 'view-attempt':
        ui.resultsAttemptId = el.dataset.id;
        ui.resultsFilter = 'all';
        ui.view = 'results';
        render();
        window.scrollTo(0, 0);
        break;
      case 'results-filter':
        ui.resultsFilter = el.dataset.filter;
        render();
        break;
      case 'prev':
        if (session.current > 0) session.current -= 1;
        saveSession();
        render();
        window.scrollTo(0, 0);
        break;
      case 'next':
        if (session.current < session.items.length - 1) session.current += 1;
        saveSession();
        render();
        window.scrollTo(0, 0);
        break;
      case 'check':
        session.revealed[session.current] = true;
        saveSession();
        render();
        break;
      case 'open-review':
        ui.reviewFilter = 'all';
        ui.view = 'review';
        render();
        window.scrollTo(0, 0);
        break;
      case 'review-filter':
        ui.reviewFilter = el.dataset.filter;
        render();
        break;
      case 'goto':
        session.current = Number(el.dataset.index);
        saveSession();
        ui.view = 'exam';
        render();
        window.scrollTo(0, 0);
        break;
      case 'back-to-question':
        ui.view = 'exam';
        render();
        break;
      case 'end-exam': {
        const exam = EXAMS[session.examCode];
        const incomplete = session.items.filter((item, i) => {
          const r = resolveItem(exam, item);
          return !r || (session.responses[i] || []).length !== r.correct.length;
        }).length;
        const flaggedCount = Object.values(session.flagged).filter(Boolean).length;
        openModal({
          title: `End ${session.mode === 'exam' ? 'exam' : 'practice'}?`,
          body: `<p>After you end, you cannot change your answers.</p>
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

    // Setup form
    if (el.dataset.setup) {
      const key = el.dataset.setup;
      if (key === 'count') ui.setup.count = Number(el.value);
      else if (key === 'mode') ui.setup.mode = el.value;
      else if (key === 'source') ui.setup.source = el.value === 'all' || el.value === 'missed' ? el.value : Number(el.value);
      else if (key === 'timed' || key === 'immediateFeedback') ui.setup[key] = el.checked;
      render();
      return;
    }

    if (!session) return;
    const exam = EXAMS[session.examCode];

    if (el.dataset.action === 'toggle-flag') {
      session.flagged[session.current] = el.checked;
      saveSession();
      render();
      return;
    }

    if (el.dataset.action === 'select') {
      if (session.revealed[session.current]) return;
      const resolved = resolveItem(exam, session.items[session.current]);
      const required = resolved.correct.length;
      setResponse(Number(el.value), el.checked, required > 1, required);
    }
  });

  // Brand link in the top bar lives outside #app.
  document.querySelector('.brand').addEventListener('click', (event) => {
    event.preventDefault();
    if (ui.view === 'exam' || ui.view === 'review') {
      openModal({
        title: 'Leave the test?',
        body: '<p>Your progress is saved. You can resume from the home page. If the test is timed, the clock keeps running.</p>',
        confirmLabel: 'Go to home',
        onConfirm: goHome,
      });
    } else goHome();
  });

  // Keyboard shortcuts during a test: ←/→ to move, F to flag, 1–5 or A–E to select.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modalRoot.innerHTML) {
      closeModal();
      return;
    }
    if (ui.view !== 'exam' || !session || modalRoot.innerHTML) return;
    if (event.target.tagName === 'SELECT' || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'arrowright' && session.current < session.items.length - 1) {
      appEl.querySelector('[data-action="next"]')?.click();
    } else if (key === 'arrowleft' && session.current > 0) {
      appEl.querySelector('[data-action="prev"]')?.click();
    } else if (key === 'f') {
      appEl.querySelector('[data-action="toggle-flag"]')?.click();
    } else {
      const letterIdx = LETTERS.toLowerCase().indexOf(key);
      const numIdx = /^[1-9]$/.test(key) ? Number(key) - 1 : -1;
      const idx = letterIdx >= 0 && letterIdx < 5 ? letterIdx : numIdx;
      const inputs = appEl.querySelectorAll('input[data-action="select"]');
      if (idx >= 0 && idx < inputs.length && !inputs[idx].disabled) inputs[idx].click();
    }
  });

  // If the stored session's timer already expired (e.g., the tab was closed), finish it on load.
  if (session && session.deadline && remainingSeconds() <= 0) {
    finishSession('timeout');
  } else {
    render();
  }
})();
