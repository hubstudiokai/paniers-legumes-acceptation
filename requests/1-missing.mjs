/** Request 1: how many volunteers each distribution still lacks, on the home page. */

import { must, normal, shown } from '../lib/page.mjs';
import { cardOf } from './0-before.mjs';

const WRITING = 'CONTRIBUTING.md, « Écriture »';

/** Throw unless the distribution `id` says `sentence`, where `why` tells its numbers. */
async function mustSay(site, id, sentence, why) {
  const text = normal((await cardOf(site, id)).textContent);
  const plain = text.replace(/\u00a0/g, ' ').replace(/'/g, '’');
  // A word boundary: « Il manque 1 bénévole » is not in « Il manque 1 bénévoles ».
  const exact = new RegExp(`${sentence}(?![\\p{L}\\d])`, 'iu');
  must(
    exact.test(plain),
    `On the home page, a distribution that ${why} must say « ${sentence} »; it says « ${shown(text)} ».`,
  );
}

export const checks = [
  {
    name: 'A distribution that lacks several volunteers says how many',
    rule: WRITING,
    run: (site) => mustSay(site, 1, 'Il manque 2 bénévoles', 'needs 4 and has 2'),
  },
  {
    name: 'A distribution that lacks one volunteer uses the singular',
    rule: WRITING,
    run: (site) => mustSay(site, 2, 'Il manque 1 bénévole', 'needs 3 and has 2'),
  },
  {
    name: 'A distribution with all its volunteers says so',
    rule: WRITING,
    run: (site) => mustSay(site, 3, 'L’équipe est complète', 'needs 2 and has 2'),
  },
  {
    name: 'A distribution with more volunteers than planned says so too',
    rule: WRITING,
    run: (site) => mustSay(site, 4, 'L’équipe est complète', 'needs 2 and has 3'),
  },
];
