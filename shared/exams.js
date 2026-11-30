/**
 * Exam formats, domains, and topics. Shared by the browser app, the teacher
 * dashboard, the server, and the question validator.
 *
 * Domains and weights follow the official AWS exam guides. Topics are the exam
 * guide "task statements" (for example 2.3), so a teacher can see exactly which
 * part of the syllabus a student needs help with.
 */
(function (root, factory) {
  const value = factory();
  if (typeof module === 'object' && module.exports) module.exports = value;
  else root.EXAM_CONFIG = value;
})(typeof self !== 'undefined' ? self : this, function () {
  const EXAMS = {
    'CLF-C02': {
      code: 'CLF-C02',
      name: 'AWS Certified Cloud Practitioner',
      level: 'Foundational',
      questionCount: 65,
      durationMinutes: 90,
      passingScore: 700,
      domains: [
        { id: 1, name: 'Cloud Concepts', weight: 24 },
        { id: 2, name: 'Security and Compliance', weight: 30 },
        { id: 3, name: 'Cloud Technology and Services', weight: 34 },
        { id: 4, name: 'Billing, Pricing, and Support', weight: 12 },
      ],
      topics: [
        { id: '1.1', name: 'Benefits of the AWS Cloud' },
        { id: '1.2', name: 'Well-Architected Framework design principles' },
        { id: '1.3', name: 'Migration benefits and strategies (incl. AWS CAF)' },
        { id: '1.4', name: 'Cloud economics' },
        { id: '2.1', name: 'Shared responsibility model' },
        { id: '2.2', name: 'Security, governance, and compliance concepts' },
        { id: '2.3', name: 'Access management (IAM)' },
        { id: '2.4', name: 'Security services and resources' },
        { id: '3.1', name: 'Deploying and operating in the AWS Cloud' },
        { id: '3.2', name: 'Global infrastructure' },
        { id: '3.3', name: 'Compute services' },
        { id: '3.4', name: 'Database services' },
        { id: '3.5', name: 'Network services' },
        { id: '3.6', name: 'Storage services' },
        { id: '3.7', name: 'AI/ML and analytics services' },
        { id: '3.8', name: 'Other services (integration, dev tools, end-user computing, IoT)' },
        { id: '4.1', name: 'Pricing models' },
        { id: '4.2', name: 'Billing, budgets, and cost management' },
        { id: '4.3', name: 'Technical resources and AWS Support options' },
      ],
    },
    'SAA-C03': {
      code: 'SAA-C03',
      name: 'AWS Certified Solutions Architect – Associate',
      level: 'Associate',
      questionCount: 65,
      durationMinutes: 130,
      passingScore: 720,
      domains: [
        { id: 1, name: 'Design Secure Architectures', weight: 30 },
        { id: 2, name: 'Design Resilient Architectures', weight: 26 },
        { id: 3, name: 'Design High-Performing Architectures', weight: 24 },
        { id: 4, name: 'Design Cost-Optimized Architectures', weight: 20 },
      ],
      topics: [
        { id: '1.1', name: 'Secure access to AWS resources' },
        { id: '1.2', name: 'Secure workloads and applications' },
        { id: '1.3', name: 'Data security controls' },
        { id: '2.1', name: 'Scalable and loosely coupled architectures' },
        { id: '2.2', name: 'Highly available and fault-tolerant architectures' },
        { id: '3.1', name: 'High-performing storage' },
        { id: '3.2', name: 'High-performing and elastic compute' },
        { id: '3.3', name: 'High-performing databases' },
        { id: '3.4', name: 'High-performing networking' },
        { id: '3.5', name: 'Data ingestion and transformation' },
        { id: '4.1', name: 'Cost-optimized storage' },
        { id: '4.2', name: 'Cost-optimized compute' },
        { id: '4.3', name: 'Cost-optimized databases' },
        { id: '4.4', name: 'Cost-optimized network architectures' },
      ],
    },
  };

  /** Per-paper domain counts for a 65-question paper (largest-remainder rounding of the weights). */
  function domainTargets(exam, total) {
    const n = total || exam.questionCount;
    const rows = exam.domains.map((d) => ({ id: d.id, exact: (n * d.weight) / 100 }));
    rows.forEach((r) => (r.count = Math.floor(r.exact)));
    let left = n - rows.reduce((s, r) => s + r.count, 0);
    rows
      .slice()
      .sort((a, b) => b.exact - b.count - (a.exact - a.count))
      .forEach((r) => {
        if (left > 0) {
          r.count += 1;
          left -= 1;
        }
      });
    return Object.fromEntries(rows.map((r) => [r.id, r.count]));
  }

  function topicName(exam, topicId) {
    const t = exam.topics.find((x) => x.id === topicId);
    return t ? t.name : topicId;
  }

  return { EXAMS, domainTargets, topicName };
});
