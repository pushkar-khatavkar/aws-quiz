/* Static API adapter used only by the temporary GitHub Pages demo. */
(function () {
  'use strict';

  window.AWS_EXAM_PREP_DEMO = true;
  const nativeFetch = window.fetch.bind(window);
  const papers = [1, 2, 3, 4, 5, 6];

  function json(data, status) {
    return new Response(JSON.stringify(data), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  window.fetch = async function demoFetch(input, init) {
    const raw = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
    const url = new URL(raw, window.location.href);
    const bankMatch = /\/api\/bank\/(CLF-C02|SAA-C03)$/.exec(url.pathname);

    if (bankMatch) {
      const exam = bankMatch[1];
      const loaded = await Promise.all(
        papers.map(async (paper) => {
          const file = `./questions/${exam}/paper-${String(paper).padStart(2, '0')}.json`;
          const response = await nativeFetch(new URL(file, document.baseURI), { cache: 'no-cache' });
          if (!response.ok) throw new Error(`Could not load ${file} (HTTP ${response.status}).`);
          return response.json();
        })
      );
      return json({
        exam,
        papers: loaded.map((paper) => ({ paper: paper.paper, title: paper.title, questions: paper.questions })),
      });
    }

    if (/\/api\/attempts$/.test(url.pathname) && (!init || !init.method || init.method.toUpperCase() === 'POST')) {
      return json({ demo: true }, 201);
    }

    if (/\/api\//.test(url.pathname)) return json({ error: 'This API is unavailable in the static demo.' }, 404);
    return nativeFetch(input, init);
  };
})();
