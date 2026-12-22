-- Invented data, in the tables of the starting commit (migration 0001).
INSERT INTO distributions (id, day, place, needed) OVERRIDING SYSTEM VALUE VALUES
  (1, '2027-03-04', 'Halle du Canal', 4),
  (2, '2027-03-11', 'Halle du Canal', 3),
  (3, '2027-03-18', 'Cour de l’école', 2),
  (4, '2027-04-01', 'Halle du Canal', 2),
  (5, '2027-04-08', 'Cour de l’école', 3);
SELECT setval(pg_get_serial_sequence('distributions', 'id'), 5);

-- Distribution 1 lacks two volunteers, 2 lacks one, 3 has its two, 4 has one too many, 5 has none.
INSERT INTO signups (distribution_id, first_name, last_name, email) VALUES
  (1, 'Farid', 'Ouazzani', 'farid.ouazzani@example.org'),
  (1, 'Élodie', 'Quesnel', 'elodie.quesnel@example.org'),
  (2, 'Élodie', 'Quesnel', 'elodie.quesnel@example.org'),
  (2, 'Denis', 'Pruvost', 'denis.pruvost@example.org'),
  (3, 'Élodie', 'Quesnel', 'elodie.quesnel@example.org'),
  (3, 'Karim', 'Benslimane', 'karim.benslimane@example.org'),
  (4, 'Karim', 'Bertholet', 'karim.bertholet@example.org'),
  (4, 'Denis', 'Pruvost', 'denis.pruvost@example.org'),
  (4, 'zélie', 'Thibaudeau', 'zelie.thibaudeau@example.org');
