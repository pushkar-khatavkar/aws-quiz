/* AWS Exam Prep – teacher dashboard. */
(function () {
  'use strict';

  const { EXAMS, topicName } = window.EXAM_CONFIG;
  const SCORING = window.SCORING;
  const TOKEN_KEY = 'awsprep.teacher.token';
  const PREFS_KEY = 'awsprep.teacher.prefs';
  const LETTERS = 'ABCDEFGHIJ';
  const MIN_QUESTIONS = 3; // below this many answered questions, a topic result is "not enough data"

  const appEl = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const actionsEl = document.getElementById('teacher-actions');

  let token = sessionStorage.getItem(TOKEN_KEY);
  const prefs = Object.assign({ exam: 'CLF-C02', scope: 'all', include: 'all' }, safeParse(localStorage.getItem(PREFS_KEY)));
  const cache = { attempts: {}, banks: {} };
  let loginError = '';
  let routeGeneration = 0;

  function safeParse(s) {
    try {
      return JSON.parse(s) || {};
    } catch {
      return {};
    }
  }
  const savePrefs = () => localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));

  // ───────────────────────── Helpers ─────────────────────────
  function esc(v) {
    return String(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  const rawPct = (c, t) => (t ? (c / t) * 100 : null);
  const pct = (c, t) => {
    const value = rawPct(c, t);
    return value === null ? null : Math.round(value);
  };
  const formatDate = (ms) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const formatDay = (ms) => new Date(ms).toLocaleDateString(undefined, { dateStyle: 'medium' });
  const keyOf = (name) => name.toLocaleLowerCase('en');

  function paperLabel(a) {
    if (a.paper !== null && a.paper !== undefined) return `Paper ${a.paper}`;
    if (a.mode !== 'practice') return 'Mixed';
    if (a.source === 'missed') return 'Missed questions';
    if (a.source && a.source.startsWith('topic:')) return `Topic ${a.source.slice(6)}`;
    if (a.source && a.source.startsWith('domain:')) return `Domain ${a.source.slice(7)}`;
    return 'Mixed practice';
  }

  /** Color band for a percentage relative to the passing threshold. */
  function band(p, n, threshold) {
    if (p === null || n < MIN_QUESTIONS) return 'na';
    if (p >= threshold) return 'good';
    if (p >= threshold - 15) return 'warn';
    return 'bad';
  }

  // ───────────────────────── API ─────────────────────────
  async function api(path, options = {}) {
    const res = await fetch(path, {
      ...options,
      headers: { ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    if (res.status === 401) {
      signOut('Your session has expired. Sign in again.');
      throw new Error('unauthorized');
    }
    const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) throw new Error((data && data.error) || `Request failed (HTTP ${res.status})`);
    return data;
  }

  async function getAttempts(exam, force) {
    if (!cache.attempts[exam] || force) cache.attempts[exam] = (await api(`/api/teacher/attempts?exam=${encodeURIComponent(exam)}`)).attempts;
    return cache.attempts[exam];
  }

  async function getBank(exam) {
    if (!cache.banks[exam]) {
      const data = await api(`/api/bank/${encodeURIComponent(exam)}`);
      const byId = new Map();
      data.papers.forEach((p) => p.questions.forEach((q) => byId.set(q.id, q)));
      cache.banks[exam] = byId;
    }
    return cache.banks[exam];
  }

  function signOut(message) {
    token = null;
    sessionStorage.removeItem(TOKEN_KEY);
    cache.attempts = {};
    loginError = message || '';
    location.hash = '';
    route();
  }

  // ───────────────────────── Aggregation ─────────────────────────
  function filteredAttempts(all) {
    let list = all.slice();
    if (prefs.include === 'exam') list = list.filter((a) => a.mode === 'exam');
    if (prefs.scope === '30d') {
      const since = Date.now() - 30 * 24 * 3600 * 1000;
      list = list.filter((a) => a.finishedAt >= since);
    }
    list.sort((a, b) => b.finishedAt - a.finishedAt);
    if (prefs.scope === 'last3') {
      const seen = {};
      list = list.filter((a) => (seen[a.studentKey] = (seen[a.studentKey] || 0) + 1) <= 3);
    }
    return list;
  }

  function aggregate(exam, attempts) {
    const students = new Map();
    for (const a of attempts) {
      if (!students.has(a.studentKey)) {
        students.set(a.studentKey, { key: a.studentKey, name: a.studentName, attempts: [], topics: {}, domains: {} });
      }
      const s = students.get(a.studentKey);
      s.attempts.push(a);
      for (const t of a.topicStats) {
        const x = (s.topics[t.id] = s.topics[t.id] || { correct: 0, total: 0 });
        x.correct += t.correct;
        x.total += t.total;
      }
      for (const d of a.domainStats) {
        const x = (s.domains[d.id] = s.domains[d.id] || { correct: 0, total: 0 });
        x.correct += d.correct;
        x.total += d.total;
      }
    }
    for (const s of students.values()) {
      s.attempts.sort((a, b) => b.finishedAt - a.finishedAt);
      s.latest = s.attempts[0];
      const sims = s.attempts.filter((a) => a.mode === 'exam');
      s.latestSim = sims[0] || null;
      s.bestSim = sims.reduce((m, a) => (!m || a.score > m.score ? a : m), null);
      s.avgScore = Math.round(s.attempts.reduce((sum, a) => sum + a.score, 0) / s.attempts.length);
      s.weak = exam.topics
        .map((t) => ({ id: t.id, ...(s.topics[t.id] || { correct: 0, total: 0 }) }))
        .filter((t) => t.total >= MIN_QUESTIONS)
        .map((t) => ({ ...t, raw: rawPct(t.correct, t.total), p: pct(t.correct, t.total) }))
        .filter((t) => t.raw < SCORING.passPercent(exam))
        .sort((a, b) => a.raw - b.raw);
    }
    return Array.from(students.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  function topicNeeds(exam, students) {
    const threshold = SCORING.passPercent(exam);
    return exam.topics
      .map((t) => {
        let total = 0;
        const studentPercentages = [];
        const struggling = [];
        let measured = 0;
        for (const s of students) {
          const x = s.topics[t.id];
          if (!x || !x.total) continue;
          total += x.total;
          const raw = rawPct(x.correct, x.total);
          if (x.total >= MIN_QUESTIONS) {
            studentPercentages.push(raw);
            measured += 1;
            if (raw < threshold) struggling.push({ s, raw, p: Math.round(raw) });
          }
        }
        struggling.sort((a, b) => a.raw - b.raw);
        const raw = studentPercentages.length
          ? studentPercentages.reduce((sum, value) => sum + value, 0) / studentPercentages.length
          : null;
        return { topic: t, raw, p: raw === null ? null : Math.round(raw), total, measured, struggling };
      })
      .sort((a, b) => b.struggling.length - a.struggling.length || (a.raw ?? 101) - (b.raw ?? 101));
  }

  // ───────────────────────── Modal ─────────────────────────
  let modalReturnFocus = null;
  let modalPending = false;
  function closeTeacherModal() {
    if (modalPending) return;
    modalRoot.innerHTML = '';
    if (modalReturnFocus && document.contains(modalReturnFocus)) modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function confirmModal({ title, body, confirmLabel, onConfirm }) {
    modalReturnFocus = document.activeElement;
    modalRoot.innerHTML = `
      <div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-title">
        <h2 id="m-title">${esc(title)}</h2><div class="modal-body">${body}</div>
        <p class="form-error" data-m="error" role="alert"></p>
        <div class="modal-actions">
          <button class="btn btn-secondary" data-m="cancel">Cancel</button>
          <button class="btn btn-danger" data-m="ok">${esc(confirmLabel)}</button>
        </div></div></div>`;
    const cancel = modalRoot.querySelector('[data-m="cancel"]');
    const confirm = modalRoot.querySelector('[data-m="ok"]');
    cancel.onclick = closeTeacherModal;
    confirm.onclick = async () => {
      modalPending = true;
      confirm.disabled = true;
      cancel.disabled = true;
      try {
        await onConfirm();
        modalPending = false;
        closeTeacherModal();
      } catch (e) {
        modalPending = false;
        const error = modalRoot.querySelector('[data-m="error"]');
        if (error) error.textContent = e.message || 'The operation failed.';
        confirm.disabled = false;
        cancel.disabled = false;
        confirm.focus();
      }
    };
    cancel.focus();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalRoot.innerHTML) closeTeacherModal();
  });

  // ───────────────────────── Views ─────────────────────────
  function renderLogin() {
    actionsEl.innerHTML = '';
    appEl.innerHTML = `
      <section class="card narrow">
        <h1>Teacher sign-in</h1>
        <p class="muted">Use the teacher password set on the server (the <code>TEACHER_PASSWORD</code> environment variable).</p>
        <form id="login-form">
          <label class="field-label" for="pw">Password</label>
          <input id="pw" class="text-input" type="password" autocomplete="current-password" required />
          <p class="form-error" role="alert">${esc(loginError)}</p>
          <div class="row-actions end"><button class="btn btn-primary" type="submit">Sign in</button></div>
        </form>
      </section>`;
    document.getElementById('pw').focus();
    document.getElementById('login-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/teacher/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: document.getElementById('pw').value }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Sign-in failed.');
        token = data.token;
        sessionStorage.setItem(TOKEN_KEY, token);
        loginError = '';
        route();
      } catch (err) {
        loginError = err.message;
        renderLogin();
      }
    };
  }

  function controls(exam) {
    const opt = (name, value, label) => `<option value="${value}" ${prefs[name] === value ? 'selected' : ''}>${label}</option>`;
    return `
      <div class="toolbar">
        <div class="tabs" role="tablist">
          ${Object.values(EXAMS)
            .map(
              (e) => `<button role="tab" aria-selected="${e.code === exam.code}" class="tab ${e.code === exam.code ? 'active' : ''}"
                data-act="exam" data-exam="${e.code}">${esc(e.code)}</button>`
            )
            .join('')}
        </div>
        <label class="inline-label">Based on
          <select data-pref="scope">
            ${opt('scope', 'all', 'All attempts')}
            ${opt('scope', 'last3', "Each student's last 3 attempts")}
            ${opt('scope', '30d', 'Last 30 days')}
          </select>
        </label>
        <label class="inline-label">Include
          <select data-pref="include">
            ${opt('include', 'all', 'Exam simulations and practice')}
            ${opt('include', 'exam', 'Exam simulations only')}
          </select>
        </label>
        <div class="toolbar-right">
          <button class="btn btn-secondary" data-act="refresh">Refresh</button>
          <button class="btn btn-secondary" data-act="export">Export CSV</button>
        </div>
      </div>`;
  }

  function heatCell(x, threshold) {
    if (!x || !x.total) return '<td class="heat na" title="No questions answered">–</td>';
    const raw = rawPct(x.correct, x.total);
    const p = Math.round(raw);
    const b = band(raw, x.total, threshold);
    return `<td class="heat ${b}" title="${x.correct}/${x.total} correct${x.total < MIN_QUESTIONS ? ' (not enough data)' : ''}">${p}%</td>`;
  }

  async function renderDashboard(generation) {
    const exam = EXAMS[prefs.exam];
    const threshold = SCORING.passPercent(exam);
    appEl.innerHTML = '<p class="muted center">Loading…</p>';
    const all = await getAttempts(exam.code);
    if (generation !== routeGeneration) return;
    const list = filteredAttempts(all);
    const students = aggregate(exam, list);
    const needs = topicNeeds(exam, students);

    const simStudents = students.filter((s) => s.latestSim);
    const avgLatest = simStudents.length
      ? Math.round(simStudents.reduce((sum, s) => sum + s.latestSim.score, 0) / simStudents.length)
      : null;
    const passing = simStudents.filter((s) => s.latestSim.score >= exam.passingScore).length;

    const empty = !students.length
      ? `<section class="card"><h2>No results yet</h2><p>When students finish a practice test or exam simulation for ${esc(exam.code)},
         their results appear here. Share the student app link with them: <code>${esc(location.origin)}/</code></p></section>`
      : '';

    const needsRows = needs
      .filter((n) => n.measured > 0)
      .map(
        (n) => `
        <tr class="${n.struggling.length ? '' : 'dim'}">
          <td><strong>${esc(n.topic.id)}</strong> ${esc(n.topic.name)}</td>
          <td class="num"><span class="heat-inline ${band(n.raw, n.measured ? MIN_QUESTIONS : 0, threshold)}">${n.p}%</span></td>
          <td class="num">${n.struggling.length} of ${n.measured}</td>
          <td>${
            n.struggling.length
              ? n.struggling
                  .map(
                    ({ s, raw, p }) =>
                      `<a href="#/student/${encodeURIComponent(s.key)}" class="name-chip ${band(raw, MIN_QUESTIONS, threshold)}">${esc(s.name)} <small>${p}%</small></a>`
                  )
                  .join(' ')
              : '<span class="muted small">Nobody below the passing level</span>'
          }</td>
        </tr>`
      )
      .join('');

    const heatHead = exam.topics.map((t) => `<th class="rot" title="${esc(t.name)}"><span>${esc(t.id)}</span></th>`).join('');
    const heatRows = students
      .map(
        (s) => `
        <tr>
          <th class="sticky"><a href="#/student/${encodeURIComponent(s.key)}">${esc(s.name)}</a></th>
          ${exam.domains.map((d) => heatCell(s.domains[d.id], threshold)).join('')}
          ${exam.topics.map((t) => heatCell(s.topics[t.id], threshold)).join('')}
        </tr>`
      )
      .join('');

    const studentRows = students
      .map((s) => {
        const status = !s.latestSim
          ? '<span class="pill">No simulation yet</span>'
          : s.latestSim.score >= exam.passingScore
          ? '<span class="pill pass">Ready (latest simulation passed)</span>'
          : '<span class="pill fail">Not ready yet</span>';
        return `
        <tr>
          <td><a href="#/student/${encodeURIComponent(s.key)}"><strong>${esc(s.name)}</strong></a></td>
          <td class="num">${s.attempts.length}</td>
          <td>${esc(formatDay(s.latest.finishedAt))}</td>
          <td class="num">${s.latestSim ? `${s.latestSim.score} <span class="muted small">${esc(paperLabel(s.latestSim))}</span>` : '–'}</td>
          <td class="num">${s.bestSim ? s.bestSim.score : '–'}</td>
          <td>${
            s.weak.length
              ? s.weak
                  .slice(0, 3)
                  .map((t) => `<span class="topic-chip" title="${esc(topicName(exam, t.id))}">${esc(t.id)} <small>${t.p}%</small></span>`)
                  .join(' ')
              : '<span class="muted small">None below passing level</span>'
          }</td>
          <td>${status}</td>
        </tr>`;
      })
      .join('');

    appEl.innerHTML = `
      ${controls(exam)}
      <div class="stat-grid">
        <div class="stat"><span class="stat-num">${students.length}</span><span class="stat-label">Students</span></div>
        <div class="stat"><span class="stat-num">${list.length}</span><span class="stat-label">Attempts</span></div>
        <div class="stat"><span class="stat-num">${avgLatest ?? '–'}</span><span class="stat-label">Average latest simulation score</span></div>
        <div class="stat"><span class="stat-num">${simStudents.length ? `${passing}/${simStudents.length}` : '–'}</span><span class="stat-label">Passed their latest simulation (${exam.passingScore}+)</span></div>
      </div>
      ${empty}
      ${
        students.length
          ? `
      <section class="card">
        <h2>Topics that need a class</h2>
        <p class="muted small">Exam guide task statements, sorted by how many students are below the passing level (${Math.ceil(threshold)}% correct).
        A student is counted for a topic once they have answered at least ${MIN_QUESTIONS} questions on it.</p>
        <div class="table-wrap"><table class="needs-table">
          <thead><tr><th>Topic</th><th class="num">Class average</th><th class="num">Students below passing</th><th>Who needs help</th></tr></thead>
          <tbody>${needsRows}</tbody>
        </table></div>
      </section>

      <section class="card">
        <h2>Students</h2>
        <div class="table-wrap"><table class="students">
          <thead><tr><th>Name</th><th class="num">Attempts</th><th>Last active</th><th class="num">Latest simulation</th><th class="num">Best simulation</th><th>Weakest topics</th><th>Status</th></tr></thead>
          <tbody>${studentRows}</tbody>
        </table></div>
      </section>

      <section class="card">
        <h2>Heat map: % correct by domain and topic</h2>
        <p class="legend small">
          <span class="heat-inline good">${Math.ceil(threshold)}%+</span> passing level
          <span class="heat-inline warn">${Math.ceil(threshold - 15)}–${Math.ceil(threshold) - 1}%</span> close
          <span class="heat-inline bad">&lt; ${Math.ceil(threshold - 15)}%</span> needs a class
          <span class="heat-inline na">pale</span> fewer than ${MIN_QUESTIONS} questions answered
        </p>
        <div class="table-wrap heat-wrap"><table class="heatmap">
          <thead>
            <tr><th class="sticky"></th><th colspan="${exam.domains.length}" class="group">Domains</th><th colspan="${exam.topics.length}" class="group">Topics (exam guide task statements)</th></tr>
            <tr><th class="sticky">Student</th>${exam.domains.map((d) => `<th class="rot" title="${esc(d.name)}"><span>D${d.id}</span></th>`).join('')}${heatHead}</tr>
          </thead>
          <tbody>${heatRows}</tbody>
        </table></div>
        <details class="topic-key"><summary>Topic key</summary>
          <ul>${exam.topics.map((t) => `<li><strong>${esc(t.id)}</strong> ${esc(t.name)}</li>`).join('')}</ul>
        </details>
      </section>`
          : ''
      }`;
  }

  function sparkline(attempts, exam) {
    const sims = attempts.filter((a) => a.mode === 'exam').slice().reverse();
    if (sims.length < 2) return '';
    const w = 320;
    const h = 80;
    const x = (i) => 10 + (i * (w - 20)) / (sims.length - 1);
    const y = (score) => h - 10 - ((score - 100) / 900) * (h - 20);
    const pts = sims.map((a, i) => `${x(i).toFixed(1)},${y(a.score).toFixed(1)}`).join(' ');
    return `
      <figure class="spark">
        <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Exam simulation scores over time">
          <line x1="0" x2="${w}" y1="${y(exam.passingScore)}" y2="${y(exam.passingScore)}" class="spark-pass"/>
          <polyline points="${pts}" class="spark-line"/>
          ${sims.map((a, i) => `<circle cx="${x(i)}" cy="${y(a.score)}" r="3.5" class="${a.passed ? 'spark-pass-dot' : 'spark-fail-dot'}"><title>${esc(paperLabel(a))}: ${a.score}</title></circle>`).join('')}
        </svg>
        <figcaption class="muted small">Exam simulation scores, oldest to newest. The line marks the passing score (${exam.passingScore}).</figcaption>
      </figure>`;
  }

  async function renderStudent(key, generation) {
    const exam = EXAMS[prefs.exam];
    const threshold = SCORING.passPercent(exam);
    appEl.innerHTML = '<p class="muted center">Loading…</p>';
    const all = await getAttempts(exam.code);
    if (generation !== routeGeneration) return;
    const s = aggregate(exam, filteredAttempts(all)).find((x) => x.key === key);
    const anyExam = all.some((a) => a.studentKey === key);
    if (!s) {
      appEl.innerHTML = `${controls(exam)}<section class="card"><p>No ${esc(exam.code)} attempts for this student match the current filters.
        ${anyExam ? '' : 'Try the other exam tab.'}</p><a href="#/">Back to dashboard</a></section>`;
      return;
    }

    const topicRows = exam.topics
      .map((t) => ({ t, x: s.topics[t.id] || { correct: 0, total: 0 } }))
      .sort((a, b) => (rawPct(a.x.correct, a.x.total) ?? 101) - (rawPct(b.x.correct, b.x.total) ?? 101))
      .map(({ t, x }) => {
        const raw = rawPct(x.correct, x.total);
        const p = raw === null ? null : Math.round(raw);
        const b = band(raw, x.total, threshold);
        const advice = { bad: 'Needs a class', warn: 'Review', good: 'On track', na: x.total ? 'Not enough data' : 'Not attempted' }[b];
        return `<tr>
          <td><strong>${esc(t.id)}</strong> ${esc(t.name)}</td>
          <td class="num">${x.correct}/${x.total}</td>
          <td class="bar-cell"><div class="bar"><div class="${b === 'good' ? 'meets' : b === 'warn' ? 'close' : b === 'bad' ? 'needs' : 'nodata'}" style="width:${p ?? 0}%"></div></div></td>
          <td><span class="heat-inline ${b}">${p === null ? '–' : `${p}%`}</span> ${esc(advice)}</td>
        </tr>`;
      })
      .join('');

    const attemptRows = s.attempts
      .map(
        (a) => `<tr>
        <td>${esc(formatDate(a.finishedAt))}</td>
        <td>${esc(paperLabel(a))}</td>
        <td>${a.mode === 'exam' ? 'Simulation' : 'Practice'}${a.endedBy === 'timeout' ? ' <span class="muted small">(timed out)</span>' : ''}</td>
        <td class="num">${a.score}</td>
        <td class="num">${a.correctCount}/${a.total}</td>
        <td class="num">${Math.round(a.elapsedSeconds / 60)} min</td>
        <td><span class="pill ${a.passed ? 'pass' : 'fail'}">${a.passed ? 'Pass' : 'Fail'}</span></td>
        <td class="row-actions">
          <a class="btn btn-link" href="#/attempt/${a.id}">Answers</a>
          <button class="btn btn-link danger" data-act="delete-attempt" data-id="${a.id}">Delete</button>
        </td>
      </tr>`
      )
      .join('');

    appEl.innerHTML = `
      ${controls(exam)}
      <nav class="crumbs"><a href="#/">Dashboard</a> › ${esc(s.name)}</nav>
      <section class="card">
        <div class="section-head">
          <div>
            <h1>${esc(s.name)}</h1>
            <p class="muted">${esc(exam.code)} · ${s.attempts.length} attempt${s.attempts.length === 1 ? '' : 's'} ·
              latest simulation ${s.latestSim ? `<strong>${s.latestSim.score}</strong>` : 'none'} ·
              best ${s.bestSim ? `<strong>${s.bestSim.score}</strong>` : 'none'} · average score ${s.avgScore}</p>
          </div>
          <button class="btn btn-danger" data-act="delete-student" data-name="${esc(s.name)}">Delete student data</button>
        </div>
        ${
          s.weak.length
            ? `<p class="notice"><strong>Recommended classes:</strong> ${s.weak
                .slice(0, 5)
                .map((t) => `${esc(t.id)} ${esc(topicName(exam, t.id))} (${t.p}%)`)
                .join('; ')}.</p>`
            : '<p class="notice ok">No topics below the passing level with enough data.</p>'
        }
        ${sparkline(s.attempts, exam)}
        <h2>Topics, weakest first</h2>
        <div class="table-wrap"><table class="domains">
          <thead><tr><th>Exam guide task</th><th class="num">Correct</th><th class="bar-cell">Score</th><th>Assessment</th></tr></thead>
          <tbody>${topicRows}</tbody>
        </table></div>
      </section>
      <section class="card">
        <h2>Attempts</h2>
        <div class="table-wrap"><table class="history">
          <thead><tr><th>Finished</th><th>Paper</th><th>Mode</th><th class="num">Score</th><th class="num">Correct</th><th class="num">Time</th><th>Result</th><th></th></tr></thead>
          <tbody>${attemptRows}</tbody>
        </table></div>
      </section>`;
  }

  async function renderAttempt(id, generation) {
    appEl.innerHTML = '<p class="muted center">Loading…</p>';
    const a = await api(`/api/teacher/attempts/${encodeURIComponent(id)}`);
    if (generation !== routeGeneration) return;
    const exam = EXAMS[a.examCode];
    const bank = await getBank(a.examCode);
    if (generation !== routeGeneration) return;
    const items = a.results
      .map((r, i) => {
        const q = r.snapshot || bank.get(r.id);
        if (!q) return '';
        return `
        <article class="answer-item ${r.correct ? 'ok' : 'bad'}">
          <header>
            <span class="q-number">Question ${i + 1}</span>
            <span class="muted small">Topic ${esc(q.topic)}: ${esc(topicName(exam, q.topic))}</span>
            ${r.flagged ? '<span class="muted small">Flagged</span>' : ''}
            <span class="pill ${r.correct ? 'pass' : 'fail'}">${r.correct ? 'Correct' : r.selected.length ? 'Incorrect' : 'Not answered'}</span>
          </header>
          <p class="stem">${esc(q.question)}</p>
          <ul class="options compact">
            ${q.options
              .map((text, k) => {
                const right = q.answer.includes(k);
                const picked = r.selected.includes(k);
                return `<li class="option static ${right ? 'correct' : picked ? 'incorrect' : ''}">
                  <span class="option-letter">${LETTERS[k]}.</span><span class="option-text">${esc(text)}</span>
                  ${picked ? '<span class="tag">Student\'s answer</span>' : ''}${right ? '<span class="tag tag-ok">Correct</span>' : ''}
                </li>`;
              })
              .join('')}
          </ul>
          <div class="explanation"><strong>Explanation:</strong> ${esc(q.explanation)}</div>
        </article>`;
      })
      .join('');

    appEl.innerHTML = `
      <nav class="crumbs"><a href="#/">Dashboard</a> › <a href="#/student/${encodeURIComponent(a.studentKey)}">${esc(a.studentName)}</a> › Attempt</nav>
      <section class="card">
        <h1>${esc(a.studentName)}: ${a.score} <span class="pill ${a.passed ? 'pass' : 'fail'}">${a.passed ? 'Pass' : 'Fail'}</span></h1>
        <p class="muted">${esc(exam.code)} · ${esc(paperLabel(a))} · ${a.mode === 'exam' ? 'Exam simulation' : 'Practice'} ·
          ${esc(formatDate(a.finishedAt))} · ${a.correctCount}/${a.total} correct · ${Math.round(a.elapsedSeconds / 60)} min
          ${a.endedBy === 'timeout' ? '· timed out' : ''}</p>
        <p class="muted small">Options are listed in their original order, which may differ from the shuffled order the student saw.</p>
      </section>
      <section class="card">${items}</section>`;
  }

  // ───────────────────────── Routing & events ─────────────────────────
  async function route() {
    const generation = ++routeGeneration;
    if (!token) return renderLogin();
    actionsEl.innerHTML = '<button class="btn-link light" data-act="signout">Sign out</button>';
    const hash = location.hash.replace(/^#/, '');
    try {
      let m;
      if ((m = /^\/student\/(.+)$/.exec(hash))) await renderStudent(decodeURIComponent(m[1]), generation);
      else if ((m = /^\/attempt\/([0-9a-f-]{36})$/.exec(hash))) await renderAttempt(m[1], generation);
      else await renderDashboard(generation);
    } catch (e) {
      if (generation !== routeGeneration) return;
      if (e.message !== 'unauthorized') {
        appEl.innerHTML = `<section class="card"><h2>Something went wrong</h2><p>${esc(e.message)}</p><a href="#/">Back to dashboard</a></section>`;
      }
    }
    if (generation === routeGeneration) window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.pref) {
      prefs[el.dataset.pref] = el.value;
      savePrefs();
      route();
    }
  });

  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'signout') return signOut();
    if (act === 'exam') {
      prefs.exam = el.dataset.exam;
      savePrefs();
      if (location.hash.startsWith('#/attempt/')) location.hash = '#/';
      return route();
    }
    if (act === 'refresh') {
      cache.attempts = {};
      return route();
    }
    if (act === 'export') {
      try {
        const params = new URLSearchParams({ exam: prefs.exam, scope: prefs.scope, include: prefs.include });
        const res = await fetch(`/api/teacher/export.csv?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) return signOut('Your session has expired. Sign in again.');
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `Export failed (HTTP ${res.status}).`);
        }
        const blob = await res.blob();
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `attempts-${prefs.exam}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      } catch (err) {
        alert(`Export failed: ${err.message}`);
      }
      return;
    }
    if (act === 'delete-attempt') {
      return confirmModal({
        title: 'Delete this attempt?',
        body: '<p>The attempt is removed from the dashboard permanently. The student keeps their own copy on their device.</p>',
        confirmLabel: 'Delete attempt',
        onConfirm: async () => {
          await api(`/api/teacher/attempts/${encodeURIComponent(el.dataset.id)}`, { method: 'DELETE' });
          cache.attempts = {};
          route();
        },
      });
    }
    if (act === 'delete-student') {
      const name = el.dataset.name;
      return confirmModal({
        title: `Delete all data for ${name}?`,
        body: `<p>This permanently deletes every attempt by <strong>${esc(name)}</strong> for all exams. Use this to remove test entries or misspelled names.</p>`,
        confirmLabel: 'Delete student data',
        onConfirm: async () => {
          await api(`/api/teacher/students/${encodeURIComponent(name)}`, { method: 'DELETE' });
          cache.attempts = {};
          location.hash = '#/';
        },
      });
    }
  });

  route();
})();
