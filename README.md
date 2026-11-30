# AWS Exam Prep

Practice tests for **AWS Certified Cloud Practitioner (CLF-C02)** and **AWS Certified Solutions Architect – Associate (SAA-C03)**, in the same format as the real exams.

No build step and no dependencies. Open `index.html` in a browser, or serve the folder with any static file server (for example `python3 -m http.server`). It can be hosted on S3, CloudFront, Amplify Hosting, or GitHub Pages as plain static files.

## Exam format

| | CLF-C02 | SAA-C03 |
|---|---|---|
| Questions | 65 | 65 |
| Time | 90 min | 130 min |
| Passing score | 700 / 1000 | 720 / 1000 |
| Domains | Cloud Concepts 24%, Security and Compliance 30%, Cloud Technology and Services 34%, Billing, Pricing, and Support 12% | Secure 30%, Resilient 26%, High-Performing 24%, Cost-Optimized 20% |

## Features

- **Exam simulation**: 65 questions picked by domain weighting, real time limit, no feedback until the end, and auto-submit when time runs out.
- **Practice mode**: filter by domain or by questions you got wrong, choose how many questions, see the answer and explanation after each question, optional timer at real exam pace.
- Multiple choice (1 of 4) and multiple response ("Select TWO.", no partial credit) questions. You cannot select more options than the question asks for.
- Flag for review, plus a review screen with *Review all / incomplete / flagged* filters, like the real exam.
- Results: estimated scaled score (100–1000), pass/fail, "Meets competencies / Needs improvement" per domain, and every question with its explanation.
- Progress, history, and missed questions are saved in `localStorage`. You can resume a test after closing the tab; the clock keeps running, as in the real exam.
- Keyboard: `A`–`E` or `1`–`5` to choose an answer, `←`/`→` to move between questions, `F` to flag, `Esc` to close dialogs.

## Project layout

```
index.html                 page shell
css/styles.css             styles
js/questions/clf-c02.js    CLF-C02 question bank (70 questions)
js/questions/saa-c03.js    SAA-C03 question bank (66 questions)
js/exams.js                exam formats and domain weights
js/app.js                  app logic: exam builder, timer, scoring, views
```

## Adding questions

Add an object to the bank in `js/questions/<exam>.js`:

```js
{
  id: 'saa-021',                 // unique
  domain: 1,                     // domain id from js/exams.js
  question: 'Which ... ? (Select TWO.)',
  options: ['...', '...', '...', '...', '...'],
  answer: [0, 3],                // indexes into options; 2+ entries = multiple response
  explanation: 'Why the right answers are right and the others are wrong.',
}
```

Conventions: single-answer questions have 4 options. Multiple-response questions have 5 or more options and end with `(Select TWO.)` or `(Select THREE.)`. Option order is shuffled on every attempt, so don't write options such as "All of the above".

## Scoring note

AWS converts raw results to a 100–1000 scaled score with its own model, and each real exam has 50 scored and 15 unscored questions. This app scores all questions and maps percent correct linearly onto 100–1000. Read the score as an estimate.

## Disclaimer

All questions are original practice material written to match the exam guides. They are not real exam questions, and this project is not affiliated with or endorsed by Amazon Web Services.
