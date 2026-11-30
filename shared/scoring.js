/**
 * Scoring shared by the browser and the server, so a student's results screen
 * and the teacher dashboard always agree.
 *
 * Responses use ORIGINAL option indexes (as stored in the question JSON), not
 * the shuffled order the student saw.
 */
(function (root, factory) {
  const value = factory();
  if (typeof module === 'object' && module.exports) module.exports = value;
  else root.SCORING = value;
})(typeof self !== 'undefined' ? self : this, function () {
  /** All-or-nothing, like the real exam: every correct option and nothing else. */
  function isCorrect(answer, selected) {
    if (!Array.isArray(selected) || selected.length !== answer.length) return false;
    return answer.every((a) => selected.includes(a));
  }

  /**
   * AWS reports a scaled score from 100 to 1000 using its own model. This maps
   * percent correct linearly onto that range, so treat it as an estimate.
   */
  function scaledScore(correct, total) {
    if (!total) return 100;
    return Math.round(100 + (900 * correct) / total);
  }

  /** Percent correct needed to reach the passing scaled score under the linear mapping. */
  function passPercent(exam) {
    return ((exam.passingScore - 100) / 900) * 100;
  }

  /**
   * Grade an attempt.
   * @param exam       exam config from shared/exams.js
   * @param lookup     function(id) -> question or null
   * @param responses  [{ id, selected: number[], flagged?: boolean }]
   */
  function grade(exam, lookup, responses) {
    const domains = {};
    const topics = {};
    exam.domains.forEach((d) => (domains[d.id] = { id: d.id, correct: 0, total: 0 }));
    const results = [];
    let correct = 0;

    responses.forEach((r) => {
      const q = lookup(r.id);
      if (!q) return;
      const selected = Array.isArray(r.selected) ? r.selected : [];
      const ok = isCorrect(q.answer, selected);
      if (ok) correct += 1;
      domains[q.domain].total += 1;
      if (ok) domains[q.domain].correct += 1;
      if (!topics[q.topic]) topics[q.topic] = { id: q.topic, correct: 0, total: 0 };
      topics[q.topic].total += 1;
      if (ok) topics[q.topic].correct += 1;
      results.push({ id: q.id, selected, correct: ok, flagged: !!r.flagged });
    });

    const total = results.length;
    const score = scaledScore(correct, total);
    return {
      total,
      correctCount: correct,
      score,
      passed: score >= exam.passingScore,
      domainStats: Object.values(domains).filter((d) => d.total > 0),
      topicStats: Object.values(topics).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })),
      results,
    };
  }

  return { isCorrect, scaledScore, passPercent, grade };
});
