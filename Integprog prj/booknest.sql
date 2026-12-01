CREATE DATABASE IF NOT EXISTS booknest
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE booknest;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(40) DEFAULT NULL,
  role ENUM('borrower', 'librarian', 'administrator') NOT NULL DEFAULT 'borrower',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  profile_photo_path VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS books (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  book_code VARCHAR(12) NOT NULL,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(200) NOT NULL,
  category VARCHAR(100) NOT NULL,
  subject VARCHAR(100) NOT NULL DEFAULT '',
  isbn VARCHAR(20) DEFAULT NULL,
  cover_url VARCHAR(500) DEFAULT NULL,
  publication_year SMALLINT UNSIGNED NOT NULL,
  copies_total SMALLINT UNSIGNED NOT NULL,
  archived_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_books_code (book_code),
  UNIQUE KEY uq_books_isbn (isbn)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS loans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  book_id INT UNSIGNED NOT NULL,
  borrowed_on DATE NOT NULL,
  due_on DATE NOT NULL,
  returned_on DATE DEFAULT NULL,
  renewals_used SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  seed_key VARCHAR(40) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_loans_seed_key (seed_key),
  KEY ix_loans_active_book (book_id, returned_on),
  KEY ix_loans_user_history (user_id, borrowed_on),
  CONSTRAINT fk_loans_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_loans_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reservations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  book_id INT UNSIGNED NOT NULL,
  status ENUM('pending', 'approved', 'rejected', 'fulfilled', 'cancelled') NOT NULL DEFAULT 'pending',
  requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_at DATETIME DEFAULT NULL,
  decided_by INT UNSIGNED DEFAULT NULL,
  PRIMARY KEY (id),
  KEY ix_reservations_queue (status, requested_at),
  KEY ix_reservations_user (user_id, status),
  CONSTRAINT fk_reservations_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_reservations_book FOREIGN KEY (book_id) REFERENCES books (id) ON DELETE RESTRICT,
  CONSTRAINT fk_reservations_staff FOREIGN KEY (decided_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS library_rules (
  id TINYINT UNSIGNED NOT NULL,
  loan_period_days SMALLINT UNSIGNED NOT NULL,
  max_active_loans SMALLINT UNSIGNED NOT NULL,
  renewal_limit SMALLINT UNSIGNED NOT NULL,
  fine_rate_pesos DECIMAL(8,2) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

INSERT IGNORE INTO library_rules (id, loan_period_days, max_active_loans, renewal_limit, fine_rate_pesos)
VALUES (1, 14, 5, 2, 30.00);

INSERT IGNORE INTO users (full_name, email, password_hash, phone, role)
VALUES (
  'Khen Lim',
  'admin@test.test',
  '$2y$10$EdIo0lqH3s5wHQDBs/zbMe9aMHTs28MYYq9q9hUIFEzbYrsVuutOK',
  '+1 (555) 014-2086',
  'administrator'
);
UPDATE users SET role = 'administrator' WHERE email = 'admin@test.test';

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
  ('bk-gb08', 'The Creative Act: A Way of Being', 'Rick Rubin', 'Creativity', 'Creativity', '9780593652886', 'https://covers.openlibrary.org/b/isbn/9780593652886-L.jpg?default=false', 2023, 3),
  ('bk-gb09', 'To Kill a Mockingbird', 'Harper Lee', 'Classics', 'Classics', '9780061120084', 'https://covers.openlibrary.org/b/isbn/9780061120084-L.jpg?default=false', 2006, 3),
  ('bk-gb10', '1984', 'George Orwell', 'Classics', 'Classics', '9780451524935', 'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg?default=false', 1950, 3),
  ('bk-gb11', 'Fahrenheit 451', 'Ray Bradbury', 'Classics', 'Classics', '9781451673319', 'https://covers.openlibrary.org/b/isbn/9781451673319-L.jpg?default=false', 2012, 3),
  ('bk-gb12', 'The Book Thief', 'Markus Zusak', 'Historical Fiction', 'Historical Fiction', '9780375842207', 'https://covers.openlibrary.org/b/isbn/9780375842207-L.jpg?default=false', 2007, 3),
  ('bk-gb13', 'The Kite Runner', 'Khaled Hosseini', 'Fiction', 'Fiction', '9781594631931', 'https://covers.openlibrary.org/b/isbn/9781594631931-L.jpg?default=false', 2013, 3),
  ('bk-gb14', 'Where the Crawdads Sing', 'Delia Owens', 'Fiction', 'Fiction', '9780735219090', 'https://covers.openlibrary.org/b/isbn/9780735219090-L.jpg?default=false', 2018, 3),
  ('bk-gb15', 'Educated', 'Tara Westover', 'Memoir', 'Memoir', '9780399590504', 'https://covers.openlibrary.org/b/isbn/9780399590504-L.jpg?default=false', 2018, 3),
  ('bk-gb16', 'Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', 'History', 'History', '9780062316097', 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg?default=false', 2015, 3),
  ('bk-gb17', 'Becoming', 'Michelle Obama', 'Memoir', 'Memoir', '9781524763138', 'https://covers.openlibrary.org/b/isbn/9781524763138-L.jpg?default=false', 2018, 3),
  ('bk-gb18', 'The Midnight Library', 'Matt Haig', 'Fiction', 'Fiction', '9780525559474', 'https://covers.openlibrary.org/b/isbn/9780525559474-L.jpg?default=false', 2020, 3),
  ('bk-gb19', 'Dune', 'Frank Herbert', 'Science Fiction', 'Science Fiction', '9780441172719', 'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg?default=false', 1990, 3),
  ('bk-gb20', 'The Hunger Games', 'Suzanne Collins', 'Young Adult', 'Young Adult', '9780439023481', 'https://covers.openlibrary.org/b/isbn/9780439023481-L.jpg?default=false', 2008, 3),
  ('bk-gb21', 'Harry Potter and the Sorcerer''s Stone', 'J.K. Rowling', 'Fantasy', 'Fantasy', '9780590353427', 'https://covers.openlibrary.org/b/isbn/9780590353427-L.jpg?default=false', 1998, 3),
  ('bk-gb22', 'The Fault in Our Stars', 'John Green', 'Young Adult', 'Young Adult', '9780142424179', 'https://covers.openlibrary.org/b/isbn/9780142424179-L.jpg?default=false', 2012, 3),
  ('bk-gb23', 'The Girl on the Train', 'Paula Hawkins', 'Thriller', 'Thriller', '9781594633669', 'https://covers.openlibrary.org/b/isbn/9781594633669-L.jpg?default=false', 2015, 3),
  ('bk-gb24', 'The Silent Patient', 'Alex Michaelides', 'Thriller', 'Thriller', '9781250301697', 'https://covers.openlibrary.org/b/isbn/9781250301697-L.jpg?default=false', 2019, 3),
  ('bk-gb25', 'The Four Agreements', 'Don Miguel Ruiz', 'Personal Growth', 'Personal Growth', '9781878424310', 'https://covers.openlibrary.org/b/isbn/9781878424310-L.jpg?default=false', 1997, 3),
  ('bk-gb26', 'Think and Grow Rich', 'Napoleon Hill', 'Personal Growth', 'Personal Growth', '9781585424337', 'https://covers.openlibrary.org/b/isbn/9781585424337-L.jpg?default=false', 2005, 3),
  ('bk-gb27', 'The Body Keeps the Score', 'Bessel van der Kolk', 'Psychology', 'Psychology', '9780143127741', 'https://covers.openlibrary.org/b/isbn/9780143127741-L.jpg?default=false', 2015, 3),
  ('bk-gb28', 'The Martian', 'Andy Weir', 'Science Fiction', 'Science Fiction', '9780553418026', 'https://covers.openlibrary.org/b/isbn/9780553418026-L.jpg?default=false', 2014, 3);
