/**
 * Exam definitions. Format values follow the official AWS exam guides:
 * - questionCount / durationMinutes / passingScore: the real exam's format
 * - domains: content domains and their weighting (% of scored content)
 *
 * Question banks are registered on window.QUESTION_BANK by js/questions/*.js,
 * which must be loaded before this file.
 */
window.EXAMS = {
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
    questions: window.QUESTION_BANK['CLF-C02'] || [],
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
    questions: window.QUESTION_BANK['SAA-C03'] || [],
  },
};
