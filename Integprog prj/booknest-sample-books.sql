USE booknest;

INSERT IGNORE INTO books
  (book_code, title, author, category, subject, isbn, cover_url, publication_year, copies_total)
VALUES
  ('bk-gb01', 'The Hobbit', 'J.R.R. Tolkien', 'Fantasy', 'Fantasy', '9780547928227', 'https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg?default=false', 2012, 3),
  ('bk-gb02', 'The Great Gatsby', 'F. Scott Fitzgerald', 'Classics', 'Classics', '9780743273565', 'https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg?default=false', 2004, 3),
  ('bk-gb03', 'Pride and Prejudice', 'Jane Austen', 'Classics', 'Classics', '9780141439518', 'https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg?default=false', 2002, 3),
  ('bk-gb04', 'The Little Prince', 'Antoine de Saint-Exupery', 'Fiction', 'Fiction', '9780156012195', 'https://covers.openlibrary.org/b/isbn/9780156012195-L.jpg?default=false', 2000, 3),
  ('bk-gb05', 'The Alchemist', 'Paulo Coelho', 'Fiction', 'Fiction', '9780062315007', 'https://covers.openlibrary.org/b/isbn/9780062315007-L.jpg?default=false', 2014, 3),
  ('bk-gb06', 'Atomic Habits', 'James Clear', 'Personal Growth', 'Personal Growth', '9780735211292', 'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg?default=false', 2018, 3),
  ('bk-gb07', 'The Psychology of Money', 'Morgan Housel', 'Finance', 'Finance', '9780857197689', 'https://covers.openlibrary.org/b/isbn/9780857197689-L.jpg?default=false', 2020, 3),
  ('bk-gb08', 'The Creative Act: A Way of Being', 'Rick Rubin', 'Creativity', 'Creativity', '9780593652886', 'https://covers.openlibrary.org/b/isbn/9780593652886-L.jpg?default=false', 2023, 3);

UPDATE books
SET cover_url = CONCAT('https://covers.openlibrary.org/b/isbn/', isbn, '-L.jpg?default=false')
WHERE book_code IN ('bk-gb01', 'bk-gb02', 'bk-gb03', 'bk-gb04', 'bk-gb05', 'bk-gb06', 'bk-gb07', 'bk-gb08')
  AND cover_url IS NULL;
