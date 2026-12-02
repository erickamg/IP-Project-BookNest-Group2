# BookNest

BookNest is a PHP and MySQL library app for browsing books, managing loans and reservations, and administering library accounts.

## Requirements

- Windows with XAMPP (Apache and MySQL/MariaDB)
- Git, if cloning the project
- An internet connection for Google Books search and external book cover images

## Quick setup with XAMPP

### 1. Get the project

The latest group version is on the `test` branch:

```powershell
git clone --branch test https://github.com/erickamg/IP-Project-BookNest-Group2.git
```

### 2. Copy the app into Apache

Start **Apache** and **MySQL** in the XAMPP Control Panel. From the repository root, copy the contents of `Integprog prj` into a `booknest` folder under your XAMPP `htdocs` directory. This PowerShell command also copies the hidden `.htaccess` file needed for the staff login URLs:

```powershell
$source = Join-Path (Get-Location) 'Integprog prj'
$destination = 'C:\xampp\htdocs\booknest'
New-Item -ItemType Directory -Path $destination -Force | Out-Null
Get-ChildItem -LiteralPath $source -Force | Copy-Item -Destination $destination -Recurse -Force
```

If XAMPP is installed somewhere else, replace `C:\xampp\htdocs` with its actual `htdocs` path (for example, `C:\xamp2\htdocs`).

### 3. Create the database

1. Open [http://localhost/phpmyadmin](http://localhost/phpmyadmin).
2. Select **Import** and choose `booknest.sql` from `htdocs\booknest`.
3. Run the import. It creates the `booknest` database, tables, demo administrator, and 28 sample books with three copies each.

For an existing database, do **not** import `booknest.sql` over it. Back it up first, then apply only the migrations it needs:

- An earlier database without roles: import `booknest-role-upgrade.sql`.
- A role-aware database without profile-photo support: import `booknest-profile-upgrade.sql`.
- A role-aware database without cover support: import `booknest-covers-upgrade.sql`.
- After the covers upgrade, import `booknest-sample-books.sql` if the sample catalog is missing.

These SQL files are in `Integprog prj`. If several upgrades are needed, run them in the order listed.

### 4. Configure Google Books (optional)

The app can run without a Google Books key, but the shared keyless quota may be exhausted. To configure a local key, run this in PowerShell:

```powershell
Set-Location 'C:\xampp\htdocs\booknest'
notepad google-books-config.js
```

Add this line with your restricted API key:

```js
window.BOOKNEST_GOOGLE_BOOKS_API_KEY = 'YOUR_RESTRICTED_API_KEY';
```

Enable the **Books API** and restrict the key to your website referrers, such as `http://localhost/*` (and `http://127.0.0.1/*` if you use that address). The local config file is ignored by Git; **do not commit or share it**.

### 5. Configure email reminders (optional)

Due-date reminders use the Brevo email API. In the app folder, copy the example configuration and edit it:

```powershell
Set-Location 'C:\xampp\htdocs\booknest'
Copy-Item email-config.example.php email-config.php
notepad email-config.php
```

Set `api_key` to your Brevo API key and `sender_email` to an address verified with Brevo. Keep `email-config.php` private; it is ignored by Git. For hosting, you can instead set `BOOKNEST_EMAIL_API_KEY`, `BOOKNEST_EMAIL_SENDER`, and optionally `BOOKNEST_EMAIL_SENDER_NAME` as environment variables. PHP cURL must be enabled.

Librarians and administrators can use **Active loans and returns → Send due-date reminders**. It emails borrowers with active loans that are overdue or due within the next two days. The page reports how many messages were sent or failed. No email is sent when there are no eligible active loans.

### 6. Open BookNest

Use the Apache URL, not a `file://` URL:

- Members: [http://localhost/booknest/login.html](http://localhost/booknest/login.html)
- Librarians: [http://localhost/booknest/librarianlogin](http://localhost/booknest/librarianlogin)
- Administrators: [http://localhost/booknest/adminlogin](http://localhost/booknest/adminlogin)

The demo administrator is `admin@test.test` / `admin123`. This public demo password is for local testing only; change it before hosting the app for real users. Create librarian accounts from the administrator's **Create staff account** page. Public sign-up creates borrower accounts only. Administrators can also use the librarian tools from the administrator sidebar.

On the borrower dashboard, search filters the local catalog and shows up to four matches; press **Enter** or click **Search** to submit it. On **Browse Books**, search checks the local catalog and Google Books using either **Enter** or the **Search** button. Google Books results are added to the BookNest catalog with one copy each; existing catalog records are reused when their ISBN matches. Borrowers can request those titles, and a librarian must approve each request before checkout.

Librarians can record returned books from **Active loans and returns**. Administrators can do the same from the active-loans panel on the administrator dashboard or from the librarian tools. The app confirms the return and refreshes the active-loan list.

Books without an available cover image display a placeholder using the book's initials and title. The same fallback appears if an external cover image fails to load.

## Troubleshooting

- **404 page:** Confirm Apache is running and that the app files are directly inside `htdocs\booknest`. The staff routes use `.htaccess`; make sure Apache allows overrides and has `mod_rewrite` enabled.
- **Database connection error:** Confirm MySQL is running and the SQL import completed in the same XAMPP installation used by Apache. The default connection is `127.0.0.1`, database `booknest`, user `root`, blank password. Set `BOOKNEST_DB_HOST`, `BOOKNEST_DB_PORT`, `BOOKNEST_DB_NAME`, `BOOKNEST_DB_USER`, or `BOOKNEST_DB_PASSWORD` to override it.
- **DCISM database configuration:** Create a `.env` file beside `api.php` with the `BOOKNEST_DB_*` settings. The API loads it when the server has not already set those variables, and `.htaccess` blocks direct web access to the file. Keep `.env` out of source control and never share its password.
- **Google Books quota error:** Check that `google-books-config.js` exists beside the served app's `browse.html`, contains a key, and that the key's Google Cloud project has the Books API enabled and available quota.
- **Email reminder setup or delivery error:** Confirm `email-config.php` contains a Brevo API key and verified sender address, or that the email environment variables are set. Check the PHP error log for provider failures.
- **Covers do not load:** Sample covers come from Open Library and require an internet connection. If a cover is missing or unavailable, BookNest displays a title-based placeholder instead.

GitHub stores the source code; it does not run the PHP app or provide its database. Each person running a local clone needs XAMPP and their own database setup. To avoid local setup for the group, deploy BookNest to a PHP host with a MySQL database and share the hosted URL.
