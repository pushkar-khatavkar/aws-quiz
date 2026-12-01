# AWS Exam Prep

Practice exams for **AWS Certified Cloud Practitioner (CLF-C02)** and **AWS Certified Solutions Architect – Associate (SAA-C03)** in the real exam format. Students enter their name, take tests, and their results go to a **teacher dashboard** that shows which students need classes on which topics.

- 6 full practice exams per certification (65 questions each, 780 questions in total), weighted by domain like the real exam.
- Every question is tagged with the exam guide **task statement** it tests (for example, SAA-C03 3.3 "High-performing databases"), so the dashboard can report weak areas precisely.
- No dependencies. Needs only Node.js 18 or later.

## Run it

```bash
TEACHER_PASSWORD='choose-a-strong-password' node server.js
```

- Students: `http://<host>:3000/`
- Teacher dashboard: `http://<host>:3000/teacher`

| Variable | Default | Purpose |
|---|---|---|
| `TEACHER_PASSWORD` | random, printed at startup | Password for the teacher dashboard |
| `SESSION_SECRET` | random per start | Signs teacher sessions. Set it so teachers stay signed in across restarts |
| `PORT` / `HOST` | `3000` / `0.0.0.0` | Where the server listens |
| `DATA_DIR` | `./data` | Where results are stored (`attempts.json`) |

Put the server behind HTTPS before using it over the internet, for example with an Application Load Balancer, CloudFront, or nginx with a certificate. Back up `DATA_DIR`, because it contains all student results.

## Project layout

```
questions/                 question bank, one file per practice exam
  CLF-C02/paper-01.json … paper-06.json
  SAA-C03/paper-01.json … paper-06.json
shared/exams.js            exam formats, domains, weights, and topics (task statements)
shared/scoring.js          scoring used by both the browser and the server
server.js                  web server, API, and result storage
public/index.html, js/app.js       student app
public/teacher.html, js/teacher.js teacher dashboard
scripts/validate-questions.js      question bank checks
```

## Student app

1. The student enters their full name. It is remembered on that device and can be changed.
2. **Exam simulation**: pick Practice Exam 1–6, or "Mixed" (65 random questions weighted by domain). The test is timed at the real exam length, gives no feedback until the end, and submits itself when time runs out.
3. **Practice**: choose a paper (or all), a domain, a single topic, or "questions I got wrong", and how many questions to answer. You can show the answer and explanation after each question.
4. The real exam's features are included: "(Select TWO.)" questions with no partial credit, flag for review, a review screen (all, incomplete, flagged), and keyboard shortcuts (A–F or 1–6, ←/→, R to flag).
5. Results show an estimated scaled score, pass or fail, scores by domain and by topic (weakest first), and every question with its explanation. Finished attempts snapshot the question text and options so later bank edits do not rewrite a student's history.

The server stores every finished test. If the server can't be reached, the result is queued on the device and sent automatically later.

## Teacher dashboard

Sign in with `TEACHER_PASSWORD`, then choose CLF-C02 or SAA-C03.

- **Topics that need a class**: each exam guide task statement with the student-weighted class average and the names of students below the passing level. Topics are sorted by how many students are struggling.
- **Students**: attempts, latest and best simulation scores, weakest topics, and whether the latest simulation passed.
- **Heat map**: % correct for each student by domain and topic.
- **Student page**: recommended classes, a chart of simulation scores over time, scores by topic, and every attempt with the student's answers.
- **Filters**: all attempts, each student's last 3 attempts, or the last 30 days; simulations only, or simulations plus practice.
- **Export CSV**: one row per attempt with % correct per topic, ready for a spreadsheet. The export uses the active exam, date/attempt, and simulation/practice filters.
- Delete a single attempt, or all data for a student (for example, test entries or misspelled names). Deletion tombstones stop a delayed offline retry from recreating deleted data.

Names are matched without regard to capital letters or extra spaces, so "Priya Sharma" and "priya  sharma" count as one student. A topic needs at least 3 answered questions before that student's result contributes to the class average or "below passing" count, so one unlucky guess does not trigger a recommendation.

## Question bank

Each paper is a JSON file:

```json
{
  "exam": "SAA-C03",
  "paper": 7,
  "title": "Practice Exam 7",
  "questions": [
    {
      "id": "saa-p7-001",
      "domain": 1,
      "topic": "1.2",
      "question": "… Which combination of steps will meet these requirements? (Select TWO.)",
      "options": ["…", "…", "…", "…", "…"],
      "answer": [0, 3],
      "explanation": "Why the correct answers are right and the others are wrong."
    }
  ]
}
```

To add a paper, add `questions/<EXAM>/paper-07.json`, run the validator, and restart the server. Paper files are loaded automatically.

```bash
node scripts/validate-questions.js                      # check the whole bank
node scripts/validate-questions.js questions/SAA-C03/paper-07.json --partial   # while still writing a paper
```

The validator checks the schema, unique ids, topic and domain consistency, and option counts. A single-answer question needs 4 options, a Select TWO question 5, and a Select THREE question 6. A full paper must have exactly 65 questions with the official domain counts (CLF-C02: 16/19/22/8, SAA-C03: 19/17/16/13). The validator also flags near-duplicate questions across papers.

Options are shuffled each time a question is shown, so never write "All of the above" or refer to option letters.

### About the questions

All questions are **original** practice material written in the style of the real exams, with scenario stems, "MOST cost-effective" and "LEAST operational overhead" qualifiers, and plausible distractors. They are **not** exam dumps. Real exam content is covered by the AWS Certification Program Agreement, and AWS can revoke certifications from candidates who use leaked questions.

Each paper was written, then checked separately for technical accuracy against AWS behavior as of November 2026. Questions avoid services closed to new customers (for example AWS Audit Manager, AWS IQ, CloudTrail Lake, Migration Hub, CodeCommit, and the Snow Family), and avoid Support plan tiers, which AWS is restructuring in 2026. AWS changes quickly, so have an instructor review the questions each term.

## Scoring note

AWS reports a scaled score from 100 to 1000 using its own model, and each real exam has 50 scored and 15 unscored questions. This app scores all 65 questions and maps percent correct linearly onto 100–1000, so the passing level is 67% for CLF-C02 and 69% for SAA-C03. Treat the score as an estimate.

## Limits

- Students are identified by the name they type; there are no student passwords. This works for a classroom, but anyone can submit results under any name. For stronger identity, add sign-in (for example, Amazon Cognito) in front of the app.
- Results are stored in one atomic JSON store. Failed disk writes are returned as errors instead of being reported as saved. This is fine for a few hundred students on one Node process. For more students or multiple server instances, move storage to a database such as Amazon DynamoDB or Amazon RDS.

Not affiliated with or endorsed by Amazon Web Services.
