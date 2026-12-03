-- Sample data
INSERT INTO books (title, author, isbn, year) VALUES
  ('Clean Code', 'Robert C. Martin', '9780132350884', 2008),
  ('The Pragmatic Programmer', 'Andrew Hunt, David Thomas', '9780201616224', 1999),
  ('Refactoring', 'Martin Fowler', '9780201485677', 1999),
  ('Domain-Driven Design', 'Eric Evans', '9780321125217', 2003),
  ('Designing Data-Intensive Applications', 'Martin Kleppmann', '9781449373320', 2017),
  ('Working Effectively with Legacy Code', 'Michael Feathers', '9780131177055', 2004);

INSERT INTO books (title, author, isbn, year, status, borrower) VALUES
  ('Head First Design Patterns', 'Eric Freeman', '9780596007126', 2004, 'borrowed', 'Priya');
