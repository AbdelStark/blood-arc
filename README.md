# blood-arc

[![Six tubes in a rack, one for each project](site/assets/card.png)](https://abdelstark.github.io/blood-arc/)

The lab for six open source projects written in [Blood](https://blood-lang.org/), a systems language. Five of them work next to a Lean 4 model of what they should do. bloodstream is checked with simulated clusters and a TLA+ model of its elections.

**[Open the lab](https://abdelstark.github.io/blood-arc/)** to try an experiment from each project in your browser.

| Specimen | What it is | On the bench |
|---|---|---|
| [bloodline](https://github.com/AbdelStark/bloodline) | Deterministic simulation testing | A recorded cluster failure from one seed, and the same seed with the bug repaired |
| [sanguine](https://github.com/AbdelStark/sanguine) | Post-quantum cryptography | A secret agreed on with ML-KEM-768, and a lattice point moved by the entropy that it drew |
| [bloodtorch](https://github.com/AbdelStark/bloodtorch) | Tensors and model inference | Attention weights of a very small model, with a token that you can change |
| [hemoterm](https://github.com/AbdelStark/hemoterm) | Terminal interface and coding agent | A terminal drawn from the bytes of the renderer prototype |
| [hematome](https://github.com/AbdelStark/hematome) | WebAssembly sandbox | Guests that try to get out, stopped by the interpreter |
| [bloodstream](https://github.com/AbdelStark/bloodstream) | Event streaming for agents | A run that you fork from any step, on a server whose power you can cut |

None of them is ready for production. Five are pre-alpha, and bloodstream is before its first users. sanguine must not protect real data, and hematome is not a security boundary. The website of each project says what exists.

## What is in here

- `projects/` holds the six repositories as submodules, so one clone has everything:

  ```sh
  git clone --recurse-submodules https://github.com/AbdelStark/blood-arc
  ```

  The submodules stay at the commit that this repository names. `git submodule update --remote` moves them to the latest `main`.
- `site/` holds the lab page.

## Work on the page

The page needs Node 24 and has no dependencies.

```sh
node site/draw.mjs            # copy the specimens from the project sites
node --test site/test.mjs     # run every experiment
node site/build.mjs --serve   # build into site/dist and serve it on port 4180
```

`site/draw.mjs` copies the WebAssembly modules, recordings and marks that the project sites publish, and checks each project's module against the hash that its site gives. `site/lab.mjs` holds the text. `site/js/specimens/` holds one experiment for each project, and the page and the tests use the same code.

GitHub Actions does these steps on each push to `main` and once a day, then publishes the page. If a specimen no longer passes its test, the page that is online stays as it is.

## Licence

This repository is under the [Apache License 2.0](LICENSE). Two parts are not: the projects under `projects/`, which each state their own licence in their repository, and the fonts in `site/assets/fonts`, which are under the SIL Open Font License, with the texts next to them.
