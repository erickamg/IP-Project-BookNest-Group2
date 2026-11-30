# BookNest local database setup

## Requirements

- XAMPP Apache and MySQL (MariaDB) running
- PHP with PDO MySQL enabled (included with XAMPP)

## Install

1. Copy the contents of the `Integprog prj` folder into `booknest` under Apache's document root (for this setup, `C:\xamp2\htdocs\booknest\`).
2. Open `http://localhost/phpmyadmin`.
3. For a fresh install, choose **Import**, select `booknest.sql`, and run it. It creates the database, role-aware tables, demo administrator, and 28 sample catalog books with three copies each. It does not add sample loans.
4. If updating the earlier BookNest database, import `booknest-role-upgrade.sql` once instead. It adds roles, reservations, ISBN/subject, renewal, and rules fields, promotes the demo account to administrator, and creates the requested defaults.
5. If updating a database that already has the role-aware schema, import `booknest-profile-upgrade.sql` once to add profile photo storage. Do not import this migration on a fresh install; its column is already in `booknest.sql`.
6. If updating an existing role-aware database, import `booknest-covers-upgrade.sql` once. It adds book cover storage and removes the old seeded demo books and sample loans. Back up the database first. Do not import this migration on a fresh install.
7. After the covers upgrade on an existing database, import `booknest-sample-books.sql` once to add the sample catalog. Do not import it on a fresh install.
8. Members can open `http://localhost/booknest/login.html`, librarians can use `http://localhost/booknest/librarianlogin`, and administrators can use `http://localhost/booknest/adminlogin`. The demo administrator is `admin@test.test` / `admin123`.

Public sign-up always creates a borrower account. Administrators create librarian and administrator accounts from their dashboard and can change roles or deactivate accounts. Borrowers can upload JPEG, PNG, or WebP profile pictures up to 5 MB; uploaded files are stored under `uploads/profile/`. The default library rules are 14 loan days, 5 active loans, 2 renewals, and ₱30 per overdue day.

Administrators can also access the librarian dashboard, catalog, reservations, loans, and borrower-management pages.

The PHP API defaults to MySQL at `127.0.0.1` with database `booknest` and XAMPP's `root`/empty-password credentials. You can override these with `BOOKNEST_DB_HOST`, `BOOKNEST_DB_PORT`, `BOOKNEST_DB_NAME`, `BOOKNEST_DB_USER`, and `BOOKNEST_DB_PASSWORD` environment variables.

Google Books is used on the borrower browse page for external book discovery and on the librarian catalog page to look up and prefill book details. Requests use the Google Books API directly from the browser. A key is optional, but Google's shared keyless quota can be exhausted. For local development, copy `google-books-config.example.js` to `google-books-config.js` in the same folder and add a restricted key there. That local key takes precedence over a server environment key, and the local file is ignored by Git. For a hosted site, set `BOOKNEST_GOOGLE_BOOKS_API_KEY` in the hosting provider's environment settings. Restrict browser keys to the Books API and your site's HTTP referrers. External results are not borrowable until a librarian adds them to the BookNest catalog.

When a librarian selects a Google Books result, its cover is saved with the local catalog record when available. Locally cataloged covers appear in browse, dashboard, and borrowing views. The 28 sample catalog books start with three available copies each and no sample loans. Their sample covers use Open Library's ISBN cover service; additional covers can be added by selecting Google Books results in Catalog Management.

## Sharing with a group

GitHub stores the source code; it does not run PHP or provide the MySQL database. For each member to run BookNest locally, they need XAMPP (Apache and MySQL), the database import/migration steps above, and their own Google Books key if the shared keyless quota is unavailable. The local API-key file and uploaded profile photos are excluded by `.gitignore`.

To let members use the app without installing anything, deploy BookNest once to a PHP host with a MySQL database, set the database and Google Books environment variables there, import the schema/migrations, and share the hosted URL. The hosting account and database must be configured by the project owner; do not commit credentials or API keys to GitHub.

The first role-based release includes borrower requests and renewals; librarian catalog maintenance, reservation decisions, check-outs/check-ins, and borrower lists, each in its own sidebar page; and administrator overview, rule management, staff account creation, and user/role management in separate sidebar pages. Fine amounts are estimates. Payment settlement, notifications, branches/shelves, audit logs, backups, and advanced reports are not included yet.

The browser must load the pages through Apache at `http://localhost/...`; opening the HTML files directly with `file://` will not run PHP or database requests.
