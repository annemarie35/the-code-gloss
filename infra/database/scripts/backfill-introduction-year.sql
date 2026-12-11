BEGIN;

UPDATE gloses SET introduction_year = 2005 WHERE title = 'Hexagonal architecture' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2003 WHERE title = 'Domain-Driven Design (DDD)' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2000 WHERE title = 'SOLID' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1988 WHERE title = 'Fuzz testing' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1997 WHERE title = 'Tell, Don''t Ask' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2000 WHERE title = 'CAP theorem' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1986 WHERE title = 'Accidental vs essential complexity' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1968 WHERE title = 'Conway''s law' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2004 WHERE title = 'Strangler fig' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1971 WHERE title = 'Mutation testing' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1971 WHERE title = 'Egoless programming' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1991 WHERE title = 'Continuous integration (CI)' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2009 WHERE title = 'DevOps' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1992 WHERE title = 'Technical debt' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1992 WHERE title = 'Refactoring' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1987 WHERE title = 'Law of Demeter' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2011 WHERE title = 'The Twelve-Factor App' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1999 WHERE title = 'DRY (Don''t Repeat Yourself)' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1975 WHERE title = 'Goodhart''s law' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1980 WHERE title = 'Postel''s law' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2001 WHERE title = 'Shift left' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1992 WHERE title = 'Connascence' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1974 WHERE title = 'Coupling' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 1997 WHERE title = 'Big ball of mud' AND introduction_year IS NULL;
UPDATE gloses SET introduction_year = 2004 WHERE title = 'Dependency injection' AND introduction_year IS NULL;

COMMIT;
