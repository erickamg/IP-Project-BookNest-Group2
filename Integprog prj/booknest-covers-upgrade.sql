USE booknest;

ALTER TABLE books
  ADD COLUMN cover_url VARCHAR(500) DEFAULT NULL AFTER isbn;

DELETE FROM loans
WHERE seed_key LIKE 'demo-%';

DELETE FROM books
WHERE book_code IN ('bk-01', 'bk-02', 'bk-03', 'bk-04', 'bk-05', 'bk-06', 'bk-07', 'bk-08');
