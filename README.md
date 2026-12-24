# Online Internship Listing and Application Portal

An IWT college project rebuilt with **Node.js, Express, MySQL, HTML, CSS, and vanilla JavaScript**. PHP has been removed completely.

## What It Does

- Students can register, sign in, browse/search internships, apply, update their profile, and track application status.
- Companies can register, sign in, create/edit/delete internship listings, and accept or reject applications.
- Administrators can manage student and company accounts, moderate listings, inspect applications, and read contact messages.
- The responsive interface is rendered by a single vanilla-JavaScript front end; the Node.js server exposes a role-protected JSON API.

## Technology Used

- HTML5, CSS3, vanilla JavaScript
- Node.js + Express
- MySQL
- `mysql2` (prepared database queries), `bcryptjs` (password hashing), and `express-session` (login sessions)

## Project Structure

```text
Internship-Portal/
├── assets/                 # Existing CSS and SVG images
├── public/
│   ├── index.html          # Single-page front-end entry point
│   └── app.js              # UI, form handling, API calls, routes
├── server.js               # Express server and all API routes
├── database.sql            # MySQL schema and sample data
├── sample-data.sql         # Extra dummy data (optional)
├── package.json            # Node dependencies and commands
├── .env.example            # Optional database/server settings
└── README.md
```

## Run Locally

### 1. Start MySQL

Install/run MySQL or MariaDB locally. This project does **not** require PHP, Apache, XAMPP, or MAMP.

### 2. Import the database

Import `database.sql` through MySQL Workbench, phpMyAdmin, or the MySQL terminal:

```bash
mysql -u root -p < database.sql
```

This creates the `internship_portal` database and sample accounts. Re-importing resets its tables and sample data.

For a fuller demo, add the extra dummy data as well (10 students, 7 companies, 14 internships, 24 applications, 5 messages). It only adds rows, so it is safe to run on a database you are already using:

```bash
mysql -u root -p internship_portal < sample-data.sql
```

### 3. Configure connection settings if necessary

By default, the app uses:

```text
Host:     127.0.0.1
Port:     3306
User:     root
Password: (empty)
Database: internship_portal
```

Set environment variables before starting when your MySQL credentials differ:

```bash
export DB_HOST=127.0.0.1
export DB_PORT=3306
export DB_USER=root
export DB_PASSWORD='your-password'
export DB_NAME=internship_portal
export SESSION_SECRET='a-long-random-secret'
```

### 4. Install packages and run

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

For automatic server restarts during development:

```bash
npm run dev
```

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@internportal.com` | `admin123` |
| Student | `aarav@student.com` | `student123` |
| Company | `hr@techspark.com` | `company123` |

## Security Notes

- Passwords use bcrypt hashes through `bcryptjs`.
- Every database query with user input uses `mysql2` parameter placeholders.
- Sessions are HTTP-only and role-protected.
- State-changing API calls require a per-session CSRF token.
- Browser output is HTML-escaped before it is added to the page.

## Important

Node.js replaces PHP, but MySQL is still required because this is a real multi-user portal with persistent data. The application cannot provide secure logins, role-based dashboards, or shared internship data as a static browser-only website.
# internship-
