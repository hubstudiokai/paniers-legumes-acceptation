/** Request 3: a page of all the volunteers, and how many distributions each signed up for. */

import { must, normal, open } from '../lib/page.mjs';

const PAGES = 'CONTRIBUTING.md, « Pages, listes et tableaux »';

/** Return the page of the volunteers, reached from the menu, and its table. */
async function volunteers(site) {
  const home = await open(site);
  const links = [...home.document.querySelectorAll('nav a[href]')];
  const link = links.find((each) => /bénévole/i.test(each.textContent));
  const menu = links.map((each) => normal(each.textContent)).join(', ');
  must(link, `The menu has no link whose text holds « bénévoles »; it has: ${menu}.`);
  const page = await open(link.href);
  must(page.status === 200, `The page of the volunteers answered ${page.status}.`);
  const table = page.document.querySelector('main table');
  must(table, 'The page of the volunteers has no <table>.');
  return { page, table, address: new URL(link.href).pathname };
}

/** Return the rows of the table's body: each cell's text. */
const rowsOf = (table) =>
  [...table.querySelectorAll('tr')]
    .filter((row) => row.querySelector('td'))
    .map((row) => [...row.cells].map((cell) => normal(cell.textContent).replace(/\u00a0/g, ' ')));

// The volunteers of `data/start.sql`, in the order the rules ask. The others signed up in the
// checks that ran before this one.
const WANTED = [
  ['Denis P.', 2],
  ['Élodie Q.', 3],
  ['Farid O.', 1],
  ['Karim B.', 1],
  ['Karim B.', 1],
  ['zélie T.', 1],
];
const KNOWN = new Set(WANTED.map(([name]) => name));

export const checks = [
  {
    name: 'The menu leads to the page, and says when it is open',
    rule: PAGES,
    async run(site) {
      const { page, address } = await volunteers(site);
      const current = page.document.querySelector('nav [aria-current="page"]');
      must(
        current && new URL(current.href).pathname === address,
        'On the page of the volunteers, its link in the menu lacks aria-current="page".',
      );
    },
  },
  {
    name: 'The table has a title and headers',
    rule: PAGES,
    async run(site) {
      const { table } = await volunteers(site);
      must(normal(table.caption?.textContent) !== '', 'The table has no <caption>.');
      must(
        table.querySelectorAll('th[scope="col"]').length >= 2,
        'Each column of the table must have a header <th scope="col">.',
      );
      const body = [...table.querySelectorAll('tr')].filter((row) => row.querySelector('td'));
      must(
        body.length > 0 && body.every((row) => row.cells[0].matches('th[scope="row"]')),
        'The first cell of each row of the table must be a <th scope="row">.',
      );
    },
  },
  {
    name: 'Each volunteer has one row, with the number of distributions',
    rule: 'CONTRIBUTING.md, « Vie privée » (a person is known by the e-mail address)',
    async run(site) {
      const rows = rowsOf((await volunteers(site)).table);
      const numbers = (name) =>
        rows
          .filter(([first]) => first === name)
          .map((cells) => Number(/\d+/.exec(cells.slice(1).join(' '))?.[0]))
          .sort();
      for (const name of KNOWN) {
        const wanted = WANTED.filter(([each]) => each === name).map(([, number]) => number);
        const seen = numbers(name);
        must(
          seen.join() === wanted.join(),
          `« ${name} » must have ${wanted.length} row(s), with ${wanted.join(' and ')};`
            + ` found ${seen.length} row(s), with ${seen.join(' and ') || 'nothing'}.`,
        );
      }
    },
  },
  {
    name: 'The volunteers are in the French alphabetical order of their first names',
    rule: PAGES,
    async run(site) {
      const rows = rowsOf((await volunteers(site)).table);
      const seen = rows.map(([name]) => name).filter((name) => KNOWN.has(name)).join(', ');
      const wanted = WANTED.map(([name]) => name).join(', ');
      must(seen === wanted, `The order must be: ${wanted}. It is: ${seen}.`);
    },
  },
  {
    name: 'The page shows no last name and no address',
    rule: 'CONTRIBUTING.md, « Vie privée »',
    async run(site) {
      const { page } = await volunteers(site);
      const seen = /quesnel|pruvost|benslimane|@example/i.exec(
        page.document.documentElement.outerHTML,
      );
      must(!seen, `The page of the volunteers holds « ${seen?.[0]} » in its HTML.`);
    },
  },
];
