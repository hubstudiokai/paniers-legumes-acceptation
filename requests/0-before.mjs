/** What worked at the starting commit and must still work. */

import { must, normal, open, roleTexts, send } from '../lib/page.mjs';

/** Return the part of the home page about the distribution `id`. */
export async function cardOf(site, id) {
  const page = await open(site);
  const link = page.document.querySelector(`main a[href$="/distributions/${id}"]`);
  const card = link?.closest('li, article, tr');
  must(card, `The home page has no item (li, article or tr) with a link to /distributions/${id}.`);
  return card;
}

/** Open the page of the distribution `id`, with its form to sign up. */
export async function sheetOf(site, id) {
  const page = await open(`${site}/distributions/${id}`);
  must(page.status === 200, `The page of a distribution answered ${page.status}.`);
  const form = page.document.querySelector('[name="first_name"]')?.form;
  must(form, 'The page of a distribution has no longer its form with the field "first_name".');
  return { page, form };
}

/** Return the list items and table rows of `page` that hold `name`, as text. */
export const itemsWith = (page, name) =>
  [...page.document.querySelectorAll('main li, main tr')]
    .map((item) => normal(item.textContent))
    .filter((text) => text.replace(/\u00a0/g, ' ').includes(name));

export const checks = [
  {
    name: 'The home page lists every distribution',
    rule: 'the home page shows all the distributions',
    async run(site) {
      for (const id of [1, 2, 3, 4, 5]) await cardOf(site, id);
    },
  },
  {
    name: 'A distribution shows its volunteers, without their last name or address',
    rule: 'CONTRIBUTING.md, « Vie privée »',
    async run(site) {
      const { page } = await sheetOf(site, 1);
      must(itemsWith(page, 'Élodie Q.').length === 1, 'Distribution 1 no longer lists « Élodie Q. ».');
      const text = page.document.documentElement.outerHTML;
      must(!/quesnel/i.test(text), 'The page of a distribution shows a last name or an address.');
    },
  },
  {
    name: 'A volunteer signs up with a first name, a last name and an address alone',
    rule: 'CONTRIBUTING.md, « Formulaires » (a field added to a form is optional)',
    async run(site) {
      const { page, form } = await sheetOf(site, 5);
      const done = await send(page, form, {
        first_name: 'Maud', last_name: 'Verhaeghe', email: 'maud.verhaeghe@example.org',
      });
      must(
        done.status === 200 && done.redirected,
        `Signing up with these three fields alone answered ${done.status}.`,
      );
      must(roleTexts(done.document, 'status').length > 0, 'No role="status" confirms a sign-up.');
      must(itemsWith(done, 'Maud V.').length === 1, 'A new volunteer, « Maud V. », is not listed.');
    },
  },
];
