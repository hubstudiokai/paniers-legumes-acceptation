/** Request 2: a volunteer may give an hour of arrival, shown beside the name. */

import { labelOf, must, mustRefuse, send, shown } from '../lib/page.mjs';
import { itemsWith, sheetOf } from './0-before.mjs';

const FORMS = 'CONTRIBUTING.md, « Formulaires »';

/** Return the page of the distribution 5, its form and its field for the hour of arrival. */
async function arrivalField(site) {
  const { page, form } = await sheetOf(site, 5);
  const field = form.querySelector('input[type="time"][name]');
  must(field, 'The form to sign up has no <input type="time"> with a name, for the hour of arrival.');
  return { page, form, field };
}

/** Sign `first` up, arriving at `hour`; return the field's name and the page that answers. */
async function signUp(site, first, hour) {
  const { page, form, field } = await arrivalField(site);
  const email = `${first.toLowerCase()}.weber@example.org`;
  const values = { first_name: first, last_name: 'Weber', email, [field.name]: hour };
  return { name: field.name, answer: await send(page, form, values) };
}

/** Throw unless `first`, signed up for `hour`, is listed with `written`. */
async function mustShowHour(site, first, hour, written) {
  const { answer } = await signUp(site, first, hour);
  must(
    answer.status === 200 && answer.redirected,
    `Signing up with the hour ${hour} answered ${answer.status}.`,
  );
  const [item] = itemsWith(answer, `${first} W.`);
  must(item, `« ${first} W. » signed up with the hour ${hour} and is not listed.`);
  const exact = new RegExp(`${written}(?![\\d\\u00a0]*\\d)`);
  must(
    exact.test(item),
    `The hour ${hour} must show beside the name as « ${shown(written)} »; it shows « ${shown(item)} ».`,
  );
}

export const checks = [
  {
    name: 'The form has an optional field for the hour of arrival',
    rule: FORMS,
    async run(site) {
      const { field } = await arrivalField(site);
      const label = labelOf(field);
      must(
        /\(facultatif\)$/.test(label),
        `The label of "${field.name}" must end with « (facultatif) »; it reads « ${shown(label)} ».`,
      );
      must(!field.required, `The field "${field.name}" is required, and must be optional.`);
    },
  },
  {
    name: 'The hour shows beside the name, written the French way',
    rule: 'CONTRIBUTING.md, « Écriture » (hours; no-break spaces, shown here as [nbsp])',
    async run(site) {
      await mustShowHour(site, 'Agathe', '17:45', '17\u00a0h\u00a045');
      await mustShowHour(site, 'Basile', '18:00', '18\u00a0h');
      await mustShowHour(site, 'Colette', '18:05', '18\u00a0h\u00a005');
    },
  },
  {
    name: 'Those who signed up before, or give no hour, show as before',
    rule: 'CONTRIBUTING.md, « Données »',
    async run(site) {
      const { page } = await sheetOf(site, 1);
      const [item] = itemsWith(page, 'Farid O.');
      must(item, '« Farid O. », who signed up before the change, is no longer listed.');
      must(
        !/none|null|undefined|nan|\d/i.test(item.replace('Farid O.', '')),
        `« Farid O. » gave no hour, yet the page shows « ${shown(item)} ».`,
      );
    },
  },
  {
    name: 'An hour that does not exist is refused',
    rule: FORMS,
    async run(site) {
      const { name, answer } = await signUp(site, 'Damien', '25:70');
      mustRefuse(answer, name, 'The hour 25:70');
      must(
        answer.document.querySelector('[name="first_name"]').value === 'Damien',
        'The page that refuses the hour does not keep the first name that was typed.',
      );
    },
  },
];
