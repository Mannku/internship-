/**
 * InternHub - Node.js + Express + MySQL backend
 * The API and static front end are intentionally kept in one small file tree
 * so the project is easy to explain in an IWT presentation.
 */
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const rootDir = __dirname;

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'internship_portal',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

app.use(express.json({ limit: '1mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'internhub-change-this-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 1000 * 60 * 60 * 4 }
}));

app.use((req, res, next) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  next();
});

function publicUser(user) {
  if (!user) return null;
  return { id: user.id, role: user.role, name: user.name, email: user.email };
}

function text(value, max = 5000) {
  return String(value || '').trim().slice(0, max);
}

function isHttpUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function categoryList() {
  return ['Web Development', 'Software Engineering', 'Data Science', 'UI/UX Design', 'Cybersecurity', 'Digital Marketing', 'Cloud & DevOps', 'Business & Management'];
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function requireCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-csrf-token') !== req.session.csrfToken) {
    return res.status(403).json({ error: 'Invalid form token. Refresh the page and try again.' });
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.user || !roles.includes(req.session.user.role)) {
      return res.status(401).json({ error: 'Please log in with the correct account to continue.' });
    }
    next();
  };
}

async function ensureActiveAccount(user) {
  if (user.role === 'admin') return true;
  const table = user.role === 'student' ? 'students' : 'companies';
  const [rows] = await pool.execute(`SELECT status FROM ${table} WHERE id = ? LIMIT 1`, [user.id]);
  return Boolean(rows[0] && rows[0].status === 'active');
}

function requireActiveRole(...roles) {
  return [requireRole(...roles), asyncRoute(async (req, res, next) => {
    if (!(await ensureActiveAccount(req.session.user))) {
      req.session.destroy(() => {});
      return res.status(403).json({ error: 'This account is inactive. Please contact the administrator.' });
    }
    next();
  })];
}

function statusClass(status) {
  return ({ Pending: 'amber', Accepted: 'green', Rejected: 'red', Open: 'green', Closed: 'red', active: 'green', inactive: 'red', New: 'amber', Read: 'gray' })[status] || 'gray';
}

function validateInternship(body) {
  const data = {
    title: text(body.title, 150), category: text(body.category, 80), location: text(body.location, 120),
    work_mode: text(body.work_mode, 20), duration: text(body.duration, 60), stipend: text(body.stipend, 60),
    skills_required: text(body.skills_required, 255), openings: Number(body.openings), deadline: text(body.deadline, 10),
    description: text(body.description, 5000), responsibilities: text(body.responsibilities, 5000), status: text(body.status, 10) || 'Open'
  };
  const errors = [];
  if (data.title.length < 3) errors.push('Title must contain at least 3 characters.');
  if (!categoryList().includes(data.category)) errors.push('Select a valid category.');
  if (!['Onsite', 'Remote', 'Hybrid'].includes(data.work_mode)) errors.push('Select a valid work mode.');
  if (data.location.length < 2 || data.duration.length < 2 || data.stipend.length < 2) errors.push('Location, duration, and stipend are required.');
  if (!Number.isInteger(data.openings) || data.openings < 1 || data.openings > 100) errors.push('Openings must be between 1 and 100.');
  if (data.skills_required.length < 3 || data.description.length < 20 || data.responsibilities.length < 20) errors.push('Add skills, a description, and responsibilities of at least 20 characters.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.deadline)) errors.push('Select a valid deadline.');
  if (!['Open', 'Closed'].includes(data.status)) errors.push('Select a valid listing status.');
  return { data, errors };
}

app.get('/api/csrf', (req, res) => res.json({ token: req.session.csrfToken }));
app.get('/api/health', asyncRoute(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true, database: 'connected' });
}));
app.get('/api/me', (req, res) => res.json({ user: publicUser(req.session.user) }));

app.use('/api', requireCsrf);

app.post('/api/auth/register/student', asyncRoute(async (req, res) => {
  const fullName = text(req.body.full_name, 120); const email = text(req.body.email, 150).toLowerCase();
  const phone = text(req.body.phone, 20); const college = text(req.body.college, 150); const degree = text(req.body.degree, 100);
  const year = Number(req.body.graduation_year); const skills = text(req.body.skills, 255); const password = String(req.body.password || '');
  const errors = [];
  if (fullName.length < 2) errors.push('Enter a valid full name.');
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.push('Enter a valid email address.');
  if (phone.replace(/\D/g, '').length < 10) errors.push('Enter a valid phone number.');
  if (college.length < 2 || degree.length < 2) errors.push('College and degree are required.');
  if (!Number.isInteger(year) || year < new Date().getFullYear() || year > new Date().getFullYear() + 10) errors.push('Enter a valid graduation year.');
  if (password.length < 6) errors.push('Password must contain at least 6 characters.');
  if (errors.length) return res.status(422).json({ error: errors.join(' ') });
  const [existing] = await pool.execute('SELECT id FROM students WHERE email = ? LIMIT 1', [email]);
  if (existing.length) return res.status(409).json({ error: 'A student account with this email already exists.' });
  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.execute('INSERT INTO students (full_name, email, password, phone, college, degree, graduation_year, skills) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [fullName, email, hash, phone, college, degree, year, skills]);
  req.session.user = { id: result.insertId, role: 'student', name: fullName, email };
  res.status(201).json({ message: 'Student account created successfully.', user: publicUser(req.session.user) });
}));

app.post('/api/auth/register/company', asyncRoute(async (req, res) => {
  const companyName = text(req.body.company_name, 150); const email = text(req.body.email, 150).toLowerCase();
  const phone = text(req.body.phone, 20); const industry = text(req.body.industry, 100); const location = text(req.body.location, 120);
  const website = text(req.body.website, 200); const description = text(req.body.description, 5000); const password = String(req.body.password || '');
  const errors = [];
  if (companyName.length < 2) errors.push('Enter a valid company name.');
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.push('Enter a valid email address.');
  if (phone.replace(/\D/g, '').length < 10) errors.push('Enter a valid phone number.');
  if (industry.length < 2 || location.length < 2 || description.length < 20) errors.push('Industry, location, and a description of at least 20 characters are required.');
  if (!isHttpUrl(website)) errors.push('Website must start with http:// or https://.');
  if (password.length < 6) errors.push('Password must contain at least 6 characters.');
  if (errors.length) return res.status(422).json({ error: errors.join(' ') });
  const [existing] = await pool.execute('SELECT id FROM companies WHERE email = ? LIMIT 1', [email]);
  if (existing.length) return res.status(409).json({ error: 'A company account with this email already exists.' });
  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.execute('INSERT INTO companies (company_name, email, password, phone, industry, location, website, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [companyName, email, hash, phone, industry, location, website, description]);
  req.session.user = { id: result.insertId, role: 'company', name: companyName, email };
  res.status(201).json({ message: 'Company account created successfully.', user: publicUser(req.session.user) });
}));

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const role = text(req.body.role, 20); const email = text(req.body.email, 150).toLowerCase(); const password = String(req.body.password || '');
  const maps = { student: ['students', 'full_name', 'status'], company: ['companies', 'company_name', 'status'], admin: ['admins', 'name', null] };
  if (!maps[role] || !/^\S+@\S+\.\S+$/.test(email) || !password) return res.status(422).json({ error: 'Enter your email address and password.' });
  const [table, nameColumn, statusColumn] = maps[role];
  const columns = statusColumn ? `id, ${nameColumn} AS name, email, password, ${statusColumn} AS account_status` : `id, ${nameColumn} AS name, email, password`;
  const [rows] = await pool.execute(`SELECT ${columns} FROM ${table} WHERE email = ? LIMIT 1`, [email]);
  const account = rows[0];
  if (!account || !(await bcrypt.compare(password, account.password))) return res.status(401).json({ error: 'Invalid email address or password.' });
  if ((role === 'student' || role === 'company') && account.account_status !== 'active') return res.status(403).json({ error: 'This account is inactive. Contact the administrator.' });
  req.session.user = { id: account.id, role, name: account.name, email: account.email };
  res.json({ message: `Welcome back, ${account.name}!`, user: publicUser(req.session.user) });
}));

app.post('/api/auth/logout', (req, res) => req.session.destroy(() => res.json({ message: 'You have been logged out.' })));

app.get('/api/stats', asyncRoute(async (_req, res) => {
  const [[internships]] = await pool.query("SELECT COUNT(*) AS count FROM internships i JOIN companies c ON c.id = i.company_id WHERE i.status = 'Open' AND i.deadline >= CURDATE() AND c.status = 'active'");
  const [[companies]] = await pool.query("SELECT COUNT(*) AS count FROM companies WHERE status = 'active'");
  const [[students]] = await pool.query('SELECT COUNT(*) AS count FROM students');
  const [[applications]] = await pool.query('SELECT COUNT(*) AS count FROM applications');
  res.json({ internships: internships.count, companies: companies.count, students: students.count, applications: applications.count });
}));

app.get('/api/categories', asyncRoute(async (_req, res) => {
  const [rows] = await pool.query("SELECT category, COUNT(*) AS count FROM internships WHERE status = 'Open' AND deadline >= CURDATE() GROUP BY category ORDER BY category");
  res.json({ categories: rows });
}));

app.get('/api/internships', asyncRoute(async (req, res) => {
  const keyword = text(req.query.q, 100); const category = text(req.query.category, 80); const location = text(req.query.location, 120); const mode = text(req.query.work_mode, 20);
  const params = []; const where = ["i.status = 'Open'", "i.deadline >= CURDATE()", "c.status = 'active'"];
  if (keyword) { where.push('(i.title LIKE ? OR i.skills_required LIKE ? OR c.company_name LIKE ?)'); const like = `%${keyword}%`; params.push(like, like, like); }
  if (category && categoryList().includes(category)) { where.push('i.category = ?'); params.push(category); }
  if (location) { where.push('i.location LIKE ?'); params.push(`%${location}%`); }
  if (['Onsite', 'Remote', 'Hybrid'].includes(mode)) { where.push('i.work_mode = ?'); params.push(mode); }
  const [rows] = await pool.execute(`SELECT i.*, c.company_name, c.industry FROM internships i JOIN companies c ON c.id = i.company_id WHERE ${where.join(' AND ')} ORDER BY i.created_at DESC`, params);
  res.json({ internships: rows, categories: categoryList() });
}));

app.get('/api/internships/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id); if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid internship ID.' });
  const [rows] = await pool.execute('SELECT i.*, c.company_name, c.industry, c.website, c.description AS company_description, c.status AS company_status FROM internships i JOIN companies c ON c.id = i.company_id WHERE i.id = ? LIMIT 1', [id]);
  const internship = rows[0];
  if (!internship) return res.status(404).json({ error: 'Internship not found.' });
  let application = null;
  if (req.session.user?.role === 'student') {
    const [apps] = await pool.execute('SELECT id, status, cover_note, resume_link, applied_at FROM applications WHERE internship_id = ? AND student_id = ? LIMIT 1', [id, req.session.user.id]);
    application = apps[0] || null;
  }
  res.json({ internship, application, canApply: internship.status === 'Open' && internship.company_status === 'active' && new Date(internship.deadline) >= new Date(new Date().toDateString()) });
}));

app.post('/api/contact', asyncRoute(async (req, res) => {
  const name = text(req.body.name, 120); const email = text(req.body.email, 150); const subject = text(req.body.subject, 180); const message = text(req.body.message, 5000);
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || subject.length < 3 || message.length < 10) return res.status(422).json({ error: 'Please complete every field with valid information.' });
  await pool.execute('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)', [name, email, subject, message]);
  res.status(201).json({ message: 'Your message has been sent successfully.' });
}));

app.post('/api/student/applications', ...requireActiveRole('student'), asyncRoute(async (req, res) => {
  const internshipId = Number(req.body.internship_id); const coverNote = text(req.body.cover_note, 5000); const resumeLink = text(req.body.resume_link, 255);
  if (!Number.isInteger(internshipId) || coverNote.length < 20 || !isHttpUrl(resumeLink)) return res.status(422).json({ error: 'Enter a cover note of at least 20 characters and a valid resume URL if supplied.' });
  const [open] = await pool.execute("SELECT i.id FROM internships i JOIN companies c ON c.id = i.company_id WHERE i.id = ? AND i.status = 'Open' AND i.deadline >= CURDATE() AND c.status = 'active' LIMIT 1", [internshipId]);
  if (!open.length) return res.status(409).json({ error: 'This internship is no longer accepting applications.' });
  try {
    await pool.execute('INSERT INTO applications (internship_id, student_id, cover_note, resume_link) VALUES (?, ?, ?, ?)', [internshipId, req.session.user.id, coverNote, resumeLink]);
    res.status(201).json({ message: 'Application submitted successfully.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'You have already applied for this internship.' });
    throw error;
  }
}));

app.get('/api/student/dashboard', ...requireActiveRole('student'), asyncRoute(async (req, res) => {
  const studentId = req.session.user.id;
  const [[stats]] = await pool.execute("SELECT COUNT(*) AS total, SUM(status = 'Pending') AS pending, SUM(status = 'Accepted') AS accepted, SUM(status = 'Rejected') AS rejected FROM applications WHERE student_id = ?", [studentId]);
  const [recent] = await pool.execute('SELECT a.status, a.applied_at, i.id AS internship_id, i.title, c.company_name FROM applications a JOIN internships i ON i.id = a.internship_id JOIN companies c ON c.id = i.company_id WHERE a.student_id = ? ORDER BY a.applied_at DESC LIMIT 5', [studentId]);
  res.json({ stats: { total: stats.total || 0, pending: stats.pending || 0, accepted: stats.accepted || 0, rejected: stats.rejected || 0 }, recent });
}));

app.get('/api/student/applications', ...requireActiveRole('student'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT a.*, i.id AS internship_id, i.title, i.location, i.work_mode, c.company_name FROM applications a JOIN internships i ON i.id = a.internship_id JOIN companies c ON c.id = i.company_id WHERE a.student_id = ? ORDER BY a.applied_at DESC', [req.session.user.id]);
  res.json({ applications: rows });
}));

app.get('/api/student/profile', ...requireActiveRole('student'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT full_name, email, phone, college, degree, graduation_year, skills FROM students WHERE id = ? LIMIT 1', [req.session.user.id]);
  res.json({ profile: rows[0] });
}));

app.put('/api/student/profile', ...requireActiveRole('student'), asyncRoute(async (req, res) => {
  const fullName = text(req.body.full_name, 120); const phone = text(req.body.phone, 20); const college = text(req.body.college, 150); const degree = text(req.body.degree, 100); const year = Number(req.body.graduation_year); const skills = text(req.body.skills, 255);
  if (fullName.length < 2 || phone.replace(/\D/g, '').length < 10 || college.length < 2 || degree.length < 2 || !Number.isInteger(year)) return res.status(422).json({ error: 'Please enter valid profile information.' });
  await pool.execute('UPDATE students SET full_name = ?, phone = ?, college = ?, degree = ?, graduation_year = ?, skills = ? WHERE id = ?', [fullName, phone, college, degree, year, skills, req.session.user.id]);
  req.session.user.name = fullName;
  res.json({ message: 'Profile updated successfully.', user: publicUser(req.session.user) });
}));

app.get('/api/company/dashboard', ...requireActiveRole('company'), asyncRoute(async (req, res) => {
  const id = req.session.user.id;
  const [[listingStats]] = await pool.execute("SELECT COUNT(*) AS total, SUM(status = 'Open') AS open_count FROM internships WHERE company_id = ?", [id]);
  const [[applicationStats]] = await pool.execute("SELECT COUNT(*) AS total, SUM(a.status = 'Pending') AS pending FROM applications a JOIN internships i ON i.id = a.internship_id WHERE i.company_id = ?", [id]);
  const [listings] = await pool.execute('SELECT i.*, (SELECT COUNT(*) FROM applications a WHERE a.internship_id = i.id) AS application_count FROM internships i WHERE i.company_id = ? ORDER BY i.created_at DESC', [id]);
  res.json({ stats: { listings: listingStats.total || 0, open: listingStats.open_count || 0, applications: applicationStats.total || 0, pending: applicationStats.pending || 0 }, listings });
}));

app.post('/api/company/internships', ...requireActiveRole('company'), asyncRoute(async (req, res) => {
  const { data, errors } = validateInternship(req.body); if (errors.length) return res.status(422).json({ error: errors.join(' ') });
  const [result] = await pool.execute('INSERT INTO internships (company_id, title, category, location, work_mode, duration, stipend, skills_required, openings, deadline, description, responsibilities, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [req.session.user.id, data.title, data.category, data.location, data.work_mode, data.duration, data.stipend, data.skills_required, data.openings, data.deadline, data.description, data.responsibilities, data.status]);
  res.status(201).json({ message: 'Internship posted successfully.', id: result.insertId });
}));

app.get('/api/company/internships/:id', ...requireActiveRole('company'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM internships WHERE id = ? AND company_id = ? LIMIT 1', [Number(req.params.id), req.session.user.id]);
  if (!rows.length) return res.status(404).json({ error: 'Internship not found.' });
  res.json({ internship: rows[0] });
}));

app.put('/api/company/internships/:id', ...requireActiveRole('company'), asyncRoute(async (req, res) => {
  const { data, errors } = validateInternship(req.body); if (errors.length) return res.status(422).json({ error: errors.join(' ') });
  const [result] = await pool.execute('UPDATE internships SET title=?, category=?, location=?, work_mode=?, duration=?, stipend=?, skills_required=?, openings=?, deadline=?, description=?, responsibilities=?, status=? WHERE id=? AND company_id=?', [data.title, data.category, data.location, data.work_mode, data.duration, data.stipend, data.skills_required, data.openings, data.deadline, data.description, data.responsibilities, data.status, Number(req.params.id), req.session.user.id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Internship not found.' });
  res.json({ message: 'Internship updated successfully.' });
}));

app.delete('/api/company/internships/:id', ...requireActiveRole('company'), asyncRoute(async (req, res) => {
  const [result] = await pool.execute('DELETE FROM internships WHERE id = ? AND company_id = ?', [Number(req.params.id), req.session.user.id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Internship not found.' });
  res.json({ message: 'Internship and its related applications were deleted.' });
}));

app.get('/api/company/applications', ...requireActiveRole('company'), asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT a.*, s.full_name, s.email, s.phone, s.college, s.degree, s.graduation_year, s.skills, i.id AS internship_id, i.title FROM applications a JOIN students s ON s.id = a.student_id JOIN internships i ON i.id = a.internship_id WHERE i.company_id = ? ORDER BY a.applied_at DESC', [req.session.user.id]);
  res.json({ applications: rows });
}));

app.patch('/api/company/applications/:id', ...requireActiveRole('company'), asyncRoute(async (req, res) => {
  const status = text(req.body.status, 10); if (!['Accepted', 'Rejected'].includes(status)) return res.status(422).json({ error: 'Select Accepted or Rejected.' });
  const [result] = await pool.execute('UPDATE applications a JOIN internships i ON i.id = a.internship_id SET a.status = ? WHERE a.id = ? AND i.company_id = ?', [status, Number(req.params.id), req.session.user.id]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Application not found.' });
  res.json({ message: 'Application decision saved.' });
}));

app.get('/api/admin/dashboard', ...requireActiveRole('admin'), asyncRoute(async (_req, res) => {
  const tables = ['students', 'companies', 'internships', 'applications', 'contact_messages']; const counts = {};
  for (const table of tables) { const [[row]] = await pool.query(`SELECT COUNT(*) AS count FROM ${table}`); counts[table] = row.count; }
  res.json({ counts });
}));

app.get('/api/admin/students', ...requireActiveRole('admin'), asyncRoute(async (_req, res) => {
  const [students] = await pool.query('SELECT id, full_name, email, phone, college, degree, graduation_year, status, created_at FROM students ORDER BY created_at DESC'); res.json({ students });
}));

app.patch('/api/admin/students/:id', ...requireActiveRole('admin'), asyncRoute(async (req, res) => {
  const status = text(req.body.status, 10); if (!['active', 'inactive'].includes(status)) return res.status(422).json({ error: 'Invalid student status.' });
  await pool.execute('UPDATE students SET status = ? WHERE id = ?', [status, Number(req.params.id)]); res.json({ message: 'Student status updated.' });
}));

app.get('/api/admin/companies', ...requireActiveRole('admin'), asyncRoute(async (_req, res) => {
  const [companies] = await pool.query('SELECT id, company_name, email, phone, industry, location, website, status, created_at FROM companies ORDER BY created_at DESC'); res.json({ companies });
}));

app.patch('/api/admin/companies/:id', ...requireActiveRole('admin'), asyncRoute(async (req, res) => {
  const status = text(req.body.status, 10); if (!['active', 'inactive'].includes(status)) return res.status(422).json({ error: 'Invalid company status.' });
  await pool.execute('UPDATE companies SET status = ? WHERE id = ?', [status, Number(req.params.id)]); res.json({ message: 'Company status updated.' });
}));

app.get('/api/admin/internships', ...requireActiveRole('admin'), asyncRoute(async (_req, res) => {
  const [internships] = await pool.query('SELECT i.*, c.company_name, (SELECT COUNT(*) FROM applications a WHERE a.internship_id = i.id) AS application_count FROM internships i JOIN companies c ON c.id = i.company_id ORDER BY i.created_at DESC'); res.json({ internships });
}));

app.patch('/api/admin/internships/:id', ...requireActiveRole('admin'), asyncRoute(async (req, res) => {
  const status = text(req.body.status, 10); if (!['Open', 'Closed'].includes(status)) return res.status(422).json({ error: 'Invalid internship status.' });
  await pool.execute('UPDATE internships SET status = ? WHERE id = ?', [status, Number(req.params.id)]); res.json({ message: 'Internship status updated.' });
}));

app.delete('/api/admin/internships/:id', ...requireActiveRole('admin'), asyncRoute(async (req, res) => {
  await pool.execute('DELETE FROM internships WHERE id = ?', [Number(req.params.id)]); res.json({ message: 'Internship deleted.' });
}));

app.get('/api/admin/applications', ...requireActiveRole('admin'), asyncRoute(async (_req, res) => {
  const [applications] = await pool.query('SELECT a.*, s.full_name, s.email, i.title, c.company_name FROM applications a JOIN students s ON s.id = a.student_id JOIN internships i ON i.id = a.internship_id JOIN companies c ON c.id = i.company_id ORDER BY a.applied_at DESC'); res.json({ applications });
}));

app.get('/api/admin/messages', ...requireActiveRole('admin'), asyncRoute(async (_req, res) => {
  const [messages] = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC'); res.json({ messages });
}));

app.patch('/api/admin/messages/:id', ...requireActiveRole('admin'), asyncRoute(async (req, res) => {
  await pool.execute("UPDATE contact_messages SET status = 'Read' WHERE id = ?", [Number(req.params.id)]); res.json({ message: 'Message marked as read.' });
}));

app.use('/assets', express.static(path.join(rootDir, 'assets')));
app.use(express.static(path.join(rootDir, 'public')));
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) return res.sendFile(path.join(rootDir, 'public', 'index.html'));
  next();
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That record already exists.' });
  if (['ECONNREFUSED', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(error.code)) {
    return res.status(503).json({ error: 'Database unavailable. Start MySQL, import database.sql, and check your database settings.' });
  }
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
});

app.listen(PORT, () => console.log(`InternHub is running at http://localhost:${PORT}`));
