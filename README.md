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
├── database.js             # MySQL connection, login sessions, setup for a live site
├── start.js, start.command # One-step start on your own computer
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

Or let the start script ask for your MySQL password, set up the database and open the site: double-click `start.command` on a Mac, or run `node start.js`.

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@internportal.com` | `admin123` |
| Student | `aarav@student.com` | `student123` |
| Company | `hr@techspark.com` | `company123` |

These only work on your own computer. A live site locks them.

## Security Notes

- Passwords use bcrypt hashes through `bcryptjs`.
- Every database query with user input uses `mysql2` parameter placeholders.
- Sessions are HTTP-only and role-protected.
- State-changing API calls require a per-session CSRF token.
- Browser output is HTML-escaped before it is added to the page.
- Sessions are stored in MySQL, so a server restart does not log anyone out.
- Eight failed logins to one account lock that account out for 15 minutes from that address. Sign-ups and contact messages are limited too.
- On a live site, cookies are only sent over HTTPS and the demo accounts are locked.

## Put It Online (Railway)

1. Push the project to GitHub.
2. On [railway.com](https://railway.com), create a project and add a **MySQL** database.
3. In the same project, add a service from this GitHub repository.
4. Open that service's **Variables** and add:

| Name | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MYSQL_URL` | `${{MySQL.MYSQL_URL}}` (use your database service's name if it is not `MySQL`) |
| `SESSION_SECRET` | A random text of 32 or more characters, for example from `openssl rand -hex 32` |
| `ADMIN_EMAIL` | The email you want to log in with as admin |
| `ADMIN_PASSWORD` | A new password of 12 or more characters |
| `SAMPLE_DATA` | `true` to fill an empty site with the made-up listings. Leave it out for an empty site. |

5. Deploy, then generate a public domain in the service's networking settings.

The first start creates the tables and the admin login. Later starts keep all data. **Do not import `database.sql` into the live database: it deletes everything first.**

To change the admin password, change `ADMIN_PASSWORD` and redeploy. With another host whose database is reached over the internet, set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` and `DB_NAME` instead of `MYSQL_URL`. The connection then uses TLS; put the provider's CA certificate in `DB_SSL_CA` if it needs one.

## Important

Node.js replaces PHP, but MySQL is still required because this is a real multi-user portal with persistent data. The application cannot provide secure logins, role-based dashboards, or shared internship data as a static browser-only website.
# internship-
