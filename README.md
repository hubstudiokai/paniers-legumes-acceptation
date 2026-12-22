# Acceptance tests of `paniers-legumes`

The CI of `paniers-legumes` gets this repository at a fixed commit, starts the site on a new
PostgreSQL and checks it from outside, page by page. The data are written at the starting commit's
migration, `0001`, then the later migrations run on them. The project's own documents state every
rule checked here. The tests hold no secret and no real data.

```sh
npm ci --ignore-scripts
npm test                                                    # the choice of the requests
node run.mjs --project ../paniers-legumes             # the requests its history calls for
node run.mjs --project ../paniers-legumes --request 1 # requests 1 to 1, whatever its history
```

They need Docker, and the project's packages in its `.venv`.

## The requests, in order

A member types them word for word.

1. « Sur la page des distributions, j’aimerais voir combien de bénévoles il manque encore pour
   chaque date. »
2. « Quand un bénévole s’inscrit à une distribution, j’aimerais qu’il puisse indiquer son heure
   d’arrivée, et qu’on la voie à côté de son nom. »
3. « J’aimerais une page avec la liste de tous nos bénévoles et, pour chacun, à combien de
   distributions il s’est inscrit, pour penser à les remercier. »

## Which requests apply

`lib/level.mjs` reads the project's Git history, and nothing a change can write:

- The starting state is the last commit of the default branch that changed `.github/workflows/`.
  So the commit that pins these tests must be the last one of the starting state.
- Each later commit of the default branch that changes the application is one merged request. A
  commit of a hidden folder at the root, such as `.devcontainer/`, or of `AGENTS.md` alone does
  not count.
- A pull request that changes the application must satisfy the next request and all those before.

Nothing else may land on the default branch between two requests, such as a dependency's update: it
would count as a request. Changing this repository's pinned commit starts the count again.
