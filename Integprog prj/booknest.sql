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
  ('bk-gb08', 'The Creative Act: A Way of Being', 'Rick Rubin', 'Creativity', 'Creativity', '9780593652886', 'https://covers.openlibrary.org/b/isbn/9780593652886-L.jpg?default=false', 2023, 3);
