# Working in blood-arc

- This repository shows six projects. Change a project in its own repository, never under `projects/`.
- Run `node site/draw.mjs`, `node --test site/test.mjs` and `node site/build.mjs` before you commit.
- `site/js/specimens/` computes and has no DOM. `site/js/lab.mjs` draws.
- Red marks the one live thing. Exactly one element on the page is red. Structure takes the tube colour.
- A figure shows what a module or a recording gave. Never draw a result that was not computed.
- State the limits of a project as clearly as what it does. Facts that change fast stay on its status page.
- Write short plain sentences, without em dashes and en dashes. Project names are lowercase.
- No dependencies, no inline scripts or styles, no requests to other sites.
- To add a project: a tube in `site/lab.mjs`, its colour in `site/assets/lab.css`, an experiment in `site/js/specimens/` with a test, its name in `site/draw.mjs`, `site/js/worker.mjs` and `site/js/lab.mjs`, a submodule, and the count in the text and on `site/assets/card.png`.
