/* InternHub front end: vanilla JavaScript client for the Node.js API. */
const appRoot = document.getElementById('app');
const state = { user: null, csrf: null, flash: null };
const categories = ['Web Development', 'Software Engineering', 'Data Science', 'UI/UX Design', 'Cybersecurity', 'Digital Marketing', 'Cloud & DevOps', 'Business & Management'];
const workModes = ['Onsite', 'Remote', 'Hybrid'];
const demoLogins = {
  student: ['aarav@student.com', 'student123'],
  company: ['hr@techspark.com', 'company123']
};

/* ---------- Small helpers ---------- */

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[char]));
}

function plural(count, one, many = `${one}s`) {
  return `${count} ${Number(count) === 1 ? one : many}`;
}

// The API sends dates as UTC timestamps, so read them in local time. Slicing the text would show the day before.
function toDate(value) {
  if (!value) return null;
  const date = new Date(String(value).length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateText(value, withYear = true) {
  const date = toDate(value);
  return date ? date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(withYear && { year: 'numeric' }) }) : '—';
}

function dateInputValue(value) {
  const date = toDate(value);
  if (!date) return '';
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function money(value) {
  return escapeHtml(String(value || '').replace(/^Rs\.?\s*/i, '₹'));
}

function sentences(value) {
  return String(value || '').split(/(?<=[.!?])\s+(?=[A-Z])|\n+/).map(line => line.trim()).filter(Boolean);
}

const statusLabels = {
  Pending: ['wait', 'Pending'], Accepted: ['good', 'Accepted'], Rejected: ['bad', 'Rejected'],
  Open: ['good', 'Open'], Closed: ['bad', 'Closed'], active: ['good', 'Active'], inactive: ['bad', 'Deactivated'],
  New: ['wait', 'Unread'], Read: ['', 'Read']
};

function status(value) {
  const [tone, label] = statusLabels[value] || ['', value];
  return `<span class="status ${tone}">${escapeHtml(label)}</span>`;
}

function setFlash(type, message) {
  state.flash = { type, message };
}

function routePath() {
  return location.hash.slice(1) || '/';
}

function navigate(path) {
  if (routePath() === path) render();
  else location.hash = path;
}

/* ---------- API ---------- */

async function getCsrf() {
  if (!state.csrf) {
    const response = await fetch('/api/csrf');
    const data = await response.json();
    state.csrf = data.token;
  }
  return state.csrf;
}

async function api(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };
  if (!['GET', 'HEAD'].includes(method)) {
    headers['Content-Type'] = 'application/json';
    headers['x-csrf-token'] = await getCsrf();
  }
  const response = await fetch(url, { ...options, method, headers, body: options.body ? JSON.stringify(options.body) : undefined });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Unable to complete this request.');
  return data;
}

async function loadCurrentUser() {
  const data = await api('/api/me');
  state.user = data.user;
}

/* ---------- Page frame ---------- */

function navLink(href, label, current) {
  return `<a href="#${href}" ${current ? 'aria-current="page"' : ''}>${label}</a>`;
}

function header() {
  const user = state.user; const path = routePath();
  const account = user
    ? `${navLink(`/${user.role}/dashboard`, escapeHtml(user.name), path.startsWith(`/${user.role}`))}<button class="btn btn-plain btn-small" type="button" data-action="logout">Log out</button>`
    : `${navLink('/login/student', 'Log in', path.startsWith('/login'))}<a class="btn btn-small" href="#/register/student">Sign up</a>`;
  return `<header class="site-header"><div class="wrap">
    <a class="brand" href="#/"><img src="/assets/images/logo-mark.svg" alt="">InternHub</a>
    <button class="btn btn-plain btn-small nav-toggle" type="button" data-action="toggle-menu" aria-controls="siteNav" aria-expanded="false">Menu</button>
    <nav class="site-nav" id="siteNav" aria-label="Main">
      <div>${navLink('/internships', 'Internships', path.startsWith('/internships'))}${navLink('/about', 'How it works', path === '/about')}${navLink('/contact', 'Contact', path === '/contact')}</div>
      <div>${account}</div>
    </nav>
  </div></header>`;
}

function footer() {
  return `<footer class="site-footer"><div class="wrap">
    <span>InternHub, an IWT college project</span>
    <nav aria-label="Footer"><a href="#/register/company">Post an internship</a><a href="#/login/company">Company login</a><a href="#/login/admin">Admin</a><a href="#/contact">Contact</a></nav>
  </div></footer>`;
}

function flashHtml() {
  if (!state.flash) return '';
  const { type, message } = state.flash;
  state.flash = null;
  return `<div class="wrap"><div class="notice ${type === 'success' ? 'good' : type === 'info' ? '' : 'bad'}" role="status"><span>${escapeHtml(message)}</span><button class="link-btn" type="button" data-action="dismiss-flash">Close</button></div></div>`;
}

function page(title, content) {
  document.title = title ? `${title} | InternHub` : 'InternHub';
  appRoot.innerHTML = `${header()}<main>${flashHtml()}${content}</main>${footer()}`;
  // On phones the account tabs scroll sideways; keep the current one in view.
  const tabs = appRoot.querySelector('.tabs'); const current = tabs?.querySelector('[aria-current]');
  if (current) tabs.scrollLeft = current.offsetLeft - tabs.offsetLeft - 40;
}

/* ---------- Form pieces ---------- */

let fieldCount = 0;

function field(label, name, { value = '', type = 'text', required = true, hint = '', options = null, area = false, attrs = '' } = {}) {
  const id = `f${fieldCount += 1}`;
  const common = `class="input" id="${id}" name="${name}" ${required ? 'required' : ''} ${attrs}`;
  let control = `<input type="${type}" ${common} value="${escapeHtml(value)}">`;
  if (area) control = `<textarea ${common}>${escapeHtml(value)}</textarea>`;
  if (options) control = `<select ${common}>${options.map(option => { const [key, text] = Array.isArray(option) ? option : [option, option]; return `<option value="${escapeHtml(key)}" ${key === value ? 'selected' : ''}>${escapeHtml(text)}</option>`; }).join('')}</select>`;
  if (type === 'password') control = `<div class="password">${control}<button class="link-btn" type="button" data-action="toggle-password">Show</button></div>`;
  return `<div class="field"><label for="${id}">${label}${required || !hint.startsWith('Optional') ? '' : ' <span>(optional)</span>'}</label>${control}${hint && hint !== 'Optional' ? `<small>${hint.replace(/^Optional\. /, '')}</small>` : ''}</div>`;
}

// Rows are arrays of ready-made cell HTML. Labels are repeated on each cell for the stacked mobile layout.
function table(headings, rows, emptyMessage) {
  if (!rows.length) return `<div class="empty"><p class="soft">${emptyMessage}</p></div>`;
  const cell = (html, index) => `<td data-label="${headings[index]}" ${headings[index] ? '' : 'class="actions-cell"'}>${html}</td>`;
  return `<table><thead><tr>${headings.map(text => `<th scope="col">${text}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell).join('')}</tr>`).join('')}</tbody></table>`;
}

function statusButton(action, id, value, label, danger = false) {
  return `<form data-action="${action}" data-id="${id}"><input type="hidden" name="status" value="${value}"><button class="${danger ? 'link-btn danger' : 'btn btn-plain btn-small'}" type="submit">${label}</button></form>`;
}

/* ---------- Public pages ---------- */

function listing(item) {
  const place = item.work_mode === 'Remote' ? 'Remote' : `${item.location}, ${item.work_mode.toLowerCase()}`;
  return `<article class="listing">
    <div><h3><a href="#/internships/${item.id}">${escapeHtml(item.title)}</a></h3><p>${escapeHtml(item.company_name)}</p><p class="soft small">${escapeHtml(place)} · ${escapeHtml(item.duration.toLowerCase())}</p></div>
    <div class="listing-side"><div class="pay">${money(item.stipend)}</div><p class="soft small">Apply by ${dateText(item.deadline, false)}</p></div>
  </article>`;
}

function byDeadline(a, b) {
  return toDate(a.deadline) - toDate(b.deadline);
}

async function renderHome() {
  const [stats, listings, categoryData] = await Promise.all([api('/api/stats'), api('/api/internships'), api('/api/categories')]);
  const open = listings.internships; const next = [...open].sort(byDeadline)[0];
  const intro = open.length
    ? `${plural(stats.internships, 'internship')} open at ${plural(new Set(open.map(item => item.company_id)).size, 'company', 'companies')}. The next deadline is ${dateText(next.deadline, false)}.`
    : 'Nothing is open right now. New internships show up here as soon as companies post them.';
  const fields = categoryData.categories.map(row => `<li><a href="#/internships?category=${encodeURIComponent(row.category)}">${escapeHtml(row.category)}</a><span class="soft">${row.count}</span></li>`).join('');
  page('', `<section class="search-band"><div class="wrap">
      <h1>Internships you can apply to today</h1><p>${intro}</p>
      <form class="search-line" data-action="home-search"><input name="q" type="search" aria-label="Role, skill or company" placeholder="Role, skill or company"><select name="work_mode" aria-label="Work mode"><option value="">Anywhere</option>${workModes.map(mode => `<option>${mode}</option>`).join('')}</select><button class="btn" type="submit">Search</button></form>
    </div></section>
    <div class="wrap with-side">
      <section><div class="list-head"><h2>Latest</h2><a href="#/internships">See all ${open.length || ''}</a></div>${open.slice(0, 6).map(listing).join('') || '<div class="empty"><p class="soft">No open internships yet.</p></div>'}</section>
      <aside class="side">
        ${fields ? `<section><h2>By field</h2><ul class="field-list">${fields}</ul></section>` : ''}
        ${state.user ? '' : `<section><h2>Applying for the first time?</h2><p>Make an account once, then apply to any listing with a short note and a link to your resume.</p><a class="btn btn-plain" href="#/register/student">Create student account</a></section>
        <section><h2>Hiring interns?</h2><p><a href="#/register/company">Register your company</a> and post a role. Applications arrive in one list.</p></section>`}
      </aside>
    </div>`);
}

const sorters = {
  deadline: byDeadline,
  stipend: (a, b) => Number(b.stipend.replace(/\D/g, '')) - Number(a.stipend.replace(/\D/g, ''))
};

async function renderInternships(query = '') {
  const params = new URLSearchParams(query); const get = name => params.get(name) || '';
  const { internships } = await api(`/api/internships${query ? `?${query}` : ''}`);
  if (sorters[get('sort')]) internships.sort(sorters[get('sort')]);
  const filtered = ['q', 'category', 'location', 'work_mode'].some(get);
  page('Internships', `<div class="wrap">
    <div class="page-head"><h1>Internships</h1></div>
    <form class="filters" data-action="filter-internships">
      ${field('Search', 'q', { value: get('q'), type: 'search', required: false, attrs: 'placeholder="Role, skill or company"' })}
      ${field('Field', 'category', { value: get('category'), required: false, options: [['', 'All fields'], ...categories] })}
      ${field('City', 'location', { value: get('location'), required: false })}
      ${field('Work mode', 'work_mode', { value: get('work_mode'), required: false, options: [['', 'Any'], ...workModes] })}
      ${field('Sort by', 'sort', { value: get('sort'), required: false, options: [['', 'Newest'], ['deadline', 'Closing soonest'], ['stipend', 'Highest stipend']] })}
      <button class="btn" type="submit">Search</button>
    </form>
    <div class="list-head"><h2>${plural(internships.length, 'internship')}${filtered ? ' found' : ' open'}</h2>${filtered ? '<a href="#/internships">Clear search</a>' : ''}</div>
    ${internships.map(listing).join('') || '<div class="empty"><h3>Nothing matches that search</h3><p class="soft">Try one word instead of several, or remove the city.</p></div>'}
  </div>`);
}

function applyBox(item, data) {
  const { application } = data;
  if (application) {
    const next = { Pending: `${escapeHtml(item.company_name)} hasn't decided yet.`, Accepted: `${escapeHtml(item.company_name)} accepted you. They have your email and phone number.`, Rejected: 'This one didn\'t work out.' }[application.status];
    return `<h2>You applied on ${dateText(application.applied_at, false)}</h2><p>${status(application.status)}. ${next}</p><a href="#/student/applications">See all your applications</a>`;
  }
  if (!data.canApply) return '<h2>Applications are closed</h2><p>This internship is no longer taking applications.</p><a href="#/internships">See what\'s open</a>';
  if (!state.user) return `<h2>Apply by ${dateText(item.deadline, false)}</h2><p>You need a student account to apply.</p><a class="btn btn-wide" href="#/login/student">Log in to apply</a><p class="auth-foot">New here? <a href="#/register/student">Create an account</a></p>`;
  if (state.user.role !== 'student') return '<h2>Student applications only</h2><p>You\'re logged in with a different kind of account.</p>';
  return `<h2>Apply by ${dateText(item.deadline, false)}</h2><form data-action="apply"><input type="hidden" name="internship_id" value="${item.id}">
    ${field('Why you?', 'cover_note', { area: true, hint: 'A few honest sentences: what you\'ve built or studied, and why this role.', attrs: 'minlength="20"' })}
    ${field('Resume link', 'resume_link', { type: 'url', required: false, hint: 'Optional. Google Drive, LinkedIn or your own site.', attrs: 'placeholder="https://"' })}
    <button class="btn btn-wide" type="submit">Send application</button></form>`;
}

async function renderDetails(id) {
  const data = await api(`/api/internships/${id}`); const item = data.internship;
  const fact = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  page(item.title, `<div class="wrap"><a class="back" href="#/internships">All internships</a><div class="detail">
    <article>
      <h1>${escapeHtml(item.title)}</h1><p class="company">${escapeHtml(item.company_name)}</p>
      <dl class="facts">${fact('Stipend', money(item.stipend))}${fact('Duration', escapeHtml(item.duration))}${fact('Apply by', dateText(item.deadline))}${fact('City', escapeHtml(item.location))}${fact('Work mode', escapeHtml(item.work_mode))}${fact('Openings', item.openings)}</dl>
      <h2>The internship</h2><p>${escapeHtml(item.description)}</p>
      <h2>What you'll do</h2><ul>${sentences(item.responsibilities).map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
      <h2>Skills they're looking for</h2><p>${escapeHtml(item.skills_required)}</p>
      <h2>About ${escapeHtml(item.company_name)}</h2><p>${escapeHtml(item.company_description)}</p>${item.website ? `<p><a href="${escapeHtml(item.website)}" target="_blank" rel="noreferrer">Company website</a></p>` : ''}
    </article>
    <aside class="apply-box">${applyBox(item, data)}</aside>
  </div></div>`);
}

function renderAbout() {
  page('How it works', `<div class="wrap"><div class="page-head"><h1>How it works</h1></div><div class="prose">
    <h2>If you're a student</h2><p>Browse without an account. When you find something you like, sign up, write a short note about yourself and add a link to your resume. Your applications page shows whether the company has replied.</p>
    <h2>If you're a company</h2><p>Register, then post the role with its stipend, duration and deadline. You'll see every applicant with their college, skills and note, and you can accept or reject them from the same list.</p>
    <h2>About the project</h2><p>InternHub was made for an Internet and Web Technologies course. It uses HTML, CSS and plain JavaScript in the browser, with Node.js, Express and MySQL behind it.</p>
    <p><a href="#/internships">Browse internships</a></p>
  </div></div>`);
}

function renderContact() {
  page('Contact', `<div class="wrap"><div class="page-head"><div><h1>Contact us</h1><p>Something broken, or a question about a listing? Your message goes to the site admin.</p></div></div>
    <form class="form-page" data-action="contact"><div class="pair">${field('Your name', 'name', { value: state.user?.name })}${field('Email', 'email', { type: 'email', value: state.user?.email, hint: 'So we can write back.' })}</div>
    ${field('Subject', 'subject', { attrs: 'minlength="3"' })}${field('Message', 'message', { area: true, attrs: 'minlength="10"' })}<button class="btn" type="submit">Send message</button></form></div>`);
}

/* ---------- Log in and sign up ---------- */

function studentFields(profile = {}, signup = false) {
  return `<div class="pair">${field('Full name', 'full_name', { value: profile.full_name, attrs: 'minlength="2" autocomplete="name"' })}
    ${signup ? field('Email', 'email', { type: 'email', attrs: 'autocomplete="email"' }) : field('Email', 'email', { value: profile.email, required: false, attrs: 'disabled' })}
    ${field('Phone', 'phone', { type: 'tel', value: profile.phone, attrs: 'autocomplete="tel"' })}
    ${field('Graduation year', 'graduation_year', { type: 'number', value: profile.graduation_year, attrs: signup ? `min="${new Date().getFullYear()}" max="${new Date().getFullYear() + 10}"` : '' })}
    ${field('College', 'college', { value: profile.college })}${field('Degree', 'degree', { value: profile.degree, attrs: 'placeholder="B.Tech CSE"' })}</div>
    ${field('Skills', 'skills', { value: profile.skills, required: false, hint: 'Optional. Separate them with commas. Companies see this next to your application.' })}`;
}

function companyFields() {
  return `<div class="pair">${field('Company name', 'company_name')}${field('Work email', 'email', { type: 'email', attrs: 'autocomplete="email"' })}${field('Phone', 'phone', { type: 'tel', attrs: 'autocomplete="tel"' })}${field('Industry', 'industry')}${field('City', 'location')}${field('Website', 'website', { type: 'url', required: false, hint: 'Optional', attrs: 'placeholder="https://"' })}</div>
    ${field('What does the company do?', 'description', { area: true, hint: 'Students see this on every listing you post.', attrs: 'minlength="20"' })}`;
}

function renderAuth(role = 'student', register = false) {
  const roles = register ? ['student', 'company'] : ['student', 'company', 'admin'];
  if (!roles.includes(role)) return navigate('/login/student');
  const base = register ? 'register' : 'login'; const names = { student: 'Student', company: 'Company', admin: 'Admin' };
  const passwordRules = `minlength="6" autocomplete="${register ? 'new-password' : 'current-password'}"`;
  const fields = register
    ? `${role === 'student' ? studentFields({}, true) : companyFields()}<div class="pair">${field('Password', 'password', { type: 'password', hint: 'At least 6 characters.', attrs: passwordRules })}${field('Type it again', 'confirm_password', { type: 'password', attrs: passwordRules })}</div>`
    : `${field('Email', 'email', { type: 'email', attrs: 'autocomplete="email"' })}${field('Password', 'password', { type: 'password', attrs: passwordRules })}`;
  page(register ? 'Sign up' : 'Log in', `<div class="wrap"><div class="auth ${register ? 'wide' : ''}">
    <h1>${register ? 'Create an account' : 'Log in'}</h1>
    <nav class="tabs" aria-label="Account type">${roles.map(key => navLink(`/${base}/${key}`, names[key], key === role)).join('')}</nav>
    <form data-action="${register ? `register-${role}` : 'login'}" data-role="${role}">${fields}<button class="btn btn-wide" type="submit">${register ? 'Create account' : 'Log in'}</button></form>
    ${!register && demoLogins[role] ? `<p class="demo">Just looking around? <button class="link-btn" type="button" data-action="use-demo" data-role="${role}">Fill in the demo ${role} login</button></p>` : ''}
    ${role === 'admin' ? '' : `<p class="auth-foot">${register ? `Already have an account? <a href="#/login/${role}">Log in</a>` : `New here? <a href="#/register/${role}">Create an account</a>`}</p>`}
  </div></div>`);
}

/* ---------- Signed-in pages ---------- */

const dashboardLinks = {
  student: [['dashboard', 'Overview'], ['applications', 'Applications'], ['profile', 'Profile']],
  company: [['dashboard', 'Listings'], ['applications', 'Applicants'], ['add', 'Post an internship']],
  admin: [['dashboard', 'Overview'], ['students', 'Students'], ['companies', 'Companies'], ['internships', 'Internships'], ['applications', 'Applications'], ['messages', 'Messages']]
};

function dashboardPage(role, active, title, content, action = '') {
  page(title, `<div class="wrap"><div class="page-head"><h1>${escapeHtml(title)}</h1>${action}</div>
    <nav class="tabs" aria-label="Your account">${dashboardLinks[role].map(([key, label]) => navLink(`/${role}/${key}`, label, key === active)).join('')}</nav>${content}</div>`);
}

function panel(content) {
  return `<section class="panel">${content}</section>`;
}

function roleCell(item, detail) {
  return `<a href="#/internships/${item.internship_id || item.id}">${escapeHtml(item.title)}</a><div class="soft">${escapeHtml(detail)}</div>`;
}

function personCell(name, ...lines) {
  return `<strong>${escapeHtml(name)}</strong>${lines.filter(Boolean).map(line => `<div class="soft">${escapeHtml(line)}</div>`).join('')}`;
}

function studentSummary({ total, pending, accepted }) {
  if (!Number(total)) return 'You haven\'t applied anywhere yet. Pick one listing and start there.';
  const parts = [`You've sent ${plural(total, 'application')}.`];
  if (Number(accepted)) parts.push(`${accepted} accepted.`);
  parts.push(Number(pending) ? `${pending} still waiting for a reply.` : 'Every company has replied.');
  return parts.join(' ');
}

async function renderStudentDashboard() {
  const { stats, recent } = await api('/api/student/dashboard');
  const rows = recent.map(item => [roleCell(item, item.company_name), dateText(item.applied_at), status(item.status)]);
  dashboardPage('student', 'dashboard', `Hi, ${state.user.name.split(' ')[0]}`, `<p class="summary">${studentSummary(stats)}</p>${panel(`<div class="panel-head"><h2>Recent applications</h2>${recent.length ? '<a href="#/student/applications">See all</a>' : ''}</div>${table(['Internship', 'Applied', 'Status'], rows, 'Your applications will be listed here.')}`)}`, '<a class="btn" href="#/internships">Find internships</a>');
}

async function renderStudentApplications() {
  const { applications } = await api('/api/student/applications');
  const rows = applications.map(item => [roleCell(item, `${item.location}, ${item.work_mode.toLowerCase()}`), escapeHtml(item.company_name), dateText(item.applied_at), status(item.status)]);
  dashboardPage('student', 'applications', 'Your applications', panel(table(['Internship', 'Company', 'Applied', 'Status'], rows, 'You haven\'t applied to anything yet. <a href="#/internships">Browse internships</a>')));
}

async function renderStudentProfile() {
  const { profile } = await api('/api/student/profile');
  dashboardPage('student', 'profile', 'Your profile', `<form class="form-page" data-action="student-profile"><p class="soft">Companies see these details when you apply.</p>${studentFields(profile)}<button class="btn" type="submit">Save profile</button></form>`);
}

async function renderCompanyDashboard() {
  const { stats, listings } = await api('/api/company/dashboard');
  const rows = listings.map(item => [roleCell(item, `${item.location}, ${item.work_mode.toLowerCase()}`), dateText(item.deadline), item.application_count, status(item.status), `<a href="#/company/edit/${item.id}">Edit</a>`]);
  const summary = Number(stats.pending) ? `${plural(stats.pending, 'applicant is', 'applicants are')} waiting for your decision. <a href="#/company/applications">Review them</a>` : stats.listings ? 'No one is waiting for a decision.' : 'Post your first internship and applicants will show up here.';
  dashboardPage('company', 'dashboard', state.user.name, `<p class="summary">${summary}</p>${panel(table(['Internship', 'Deadline', 'Applicants', 'Status', ''], rows, 'You haven\'t posted anything yet.'))}`, '<a class="btn" href="#/company/add">Post an internship</a>');
}

async function renderCompanyForm(id) {
  const item = id ? (await api(`/api/company/internships/${id}`)).internship : {};
  dashboardPage('company', id ? '' : 'add', id ? 'Edit internship' : 'Post an internship', `<form class="form-page" data-action="internship-form" data-id="${item.id || ''}">
    ${field('Title', 'title', { value: item.title, hint: 'Say what the intern will be, like "Frontend intern".', attrs: 'minlength="3"' })}
    <div class="pair">${field('Field', 'category', { value: item.category, options: categories })}${field('Work mode', 'work_mode', { value: item.work_mode, options: workModes })}
    ${field('City', 'location', { value: item.location })}${field('Duration', 'duration', { value: item.duration, attrs: 'placeholder="3 months"' })}
    ${field('Stipend', 'stipend', { value: item.stipend, attrs: 'placeholder="Rs. 10,000 / month"' })}${field('Number of openings', 'openings', { type: 'number', value: item.openings || 1, attrs: 'min="1" max="100"' })}
    ${field('Apply by', 'deadline', { type: 'date', value: dateInputValue(item.deadline) })}${field('Status', 'status', { value: item.status || 'Open', options: [['Open', 'Open to applications'], ['Closed', 'Closed']] })}</div>
    ${field('About the internship', 'description', { area: true, value: item.description, attrs: 'minlength="20"' })}
    ${field('What the intern will do', 'responsibilities', { area: true, value: item.responsibilities, hint: 'One task per sentence. Each becomes a bullet point.', attrs: 'minlength="20"' })}
    ${field('Skills', 'skills_required', { value: item.skills_required, hint: 'Separate them with commas.', attrs: 'minlength="3"' })}
    <div class="form-foot"><button class="btn" type="submit">${item.id ? 'Save changes' : 'Post internship'}</button>${item.id ? `<button class="link-btn danger" type="button" data-action="delete-listing" data-id="${item.id}">Delete this internship</button>` : ''}</div>
  </form>`);
}

async function renderCompanyApplications() {
  const { applications } = await api('/api/company/applications');
  const rows = applications.map(item => [
    personCell(item.full_name, [item.degree, item.college].filter(Boolean).join(', '), item.email, item.phone),
    `${escapeHtml(item.title)}<div class="soft">Applied ${dateText(item.applied_at, false)}</div>`,
    `<details><summary>Read note</summary><p>${escapeHtml(item.cover_note)}</p>${item.skills ? `<p class="soft">Skills: ${escapeHtml(item.skills)}</p>` : ''}</details>${item.resume_link ? `<a href="${escapeHtml(item.resume_link)}" target="_blank" rel="noreferrer">Open resume</a>` : '<span class="soft">No resume link</span>'}`,
    status(item.status),
    `<div class="actions">${item.status === 'Accepted' ? '' : statusButton('company-decision', item.id, 'Accepted', 'Accept')}${item.status === 'Rejected' ? '' : statusButton('company-decision', item.id, 'Rejected', 'Reject', true)}</div>`
  ]);
  dashboardPage('company', 'applications', 'Applicants', panel(table(['Student', 'Internship', 'Application', 'Status', ''], rows, 'No one has applied yet.')));
}

async function renderAdminDashboard() {
  const { counts } = await api('/api/admin/dashboard');
  const row = (key, label) => [`<a href="#/admin/${key}">${label}</a>`, counts[key === 'messages' ? 'contact_messages' : key]];
  dashboardPage('admin', 'dashboard', 'Admin', panel(table(['On the site', 'Total'], [row('students', 'Students'), row('companies', 'Companies'), row('internships', 'Internships'), row('applications', 'Applications'), row('messages', 'Contact messages')], '')));
}

function accountToggle(action, item) {
  return item.status === 'active' ? statusButton(action, item.id, 'inactive', 'Deactivate', true) : statusButton(action, item.id, 'active', 'Activate');
}

async function renderAdminStudents() {
  const { students } = await api('/api/admin/students');
  const rows = students.map(item => [personCell(item.full_name, item.email, item.phone), `${escapeHtml(item.college) || '—'}<div class="soft">${escapeHtml(item.degree)}</div>`, item.graduation_year, status(item.status), accountToggle('admin-student-status', item)]);
  dashboardPage('admin', 'students', 'Students', panel(table(['Student', 'College', 'Graduates', 'Account', ''], rows, 'No students have signed up yet.')));
}

async function renderAdminCompanies() {
  const { companies } = await api('/api/admin/companies');
  const rows = companies.map(item => [personCell(item.company_name, item.email, item.phone), `${escapeHtml(item.industry)}<div class="soft">${escapeHtml(item.location)}</div>`, status(item.status), accountToggle('admin-company-status', item)]);
  dashboardPage('admin', 'companies', 'Companies', panel(table(['Company', 'Industry', 'Account', ''], rows, 'No companies have registered yet.')));
}

async function renderAdminInternships() {
  const { internships } = await api('/api/admin/internships');
  const rows = internships.map(item => [roleCell(item, item.company_name), dateText(item.deadline), item.application_count, status(item.status),
    `<div class="actions">${item.status === 'Open' ? statusButton('admin-internship-status', item.id, 'Closed', 'Close') : statusButton('admin-internship-status', item.id, 'Open', 'Reopen')}<button class="link-btn danger" type="button" data-action="admin-delete-internship" data-id="${item.id}">Delete</button></div>`]);
  dashboardPage('admin', 'internships', 'Internships', panel(table(['Internship', 'Deadline', 'Applicants', 'Status', ''], rows, 'No internships have been posted yet.')));
}

async function renderAdminApplications() {
  const { applications } = await api('/api/admin/applications');
  const rows = applications.map(item => [personCell(item.full_name, item.email), roleCell(item, item.company_name), dateText(item.applied_at), status(item.status)]);
  dashboardPage('admin', 'applications', 'Applications', panel(table(['Student', 'Internship', 'Applied', 'Status'], rows, 'No applications yet.')));
}

async function renderAdminMessages() {
  const { messages } = await api('/api/admin/messages');
  const rows = messages.map(item => [personCell(item.name, item.email), `<details><summary>${escapeHtml(item.subject)}</summary><p>${escapeHtml(item.message)}</p></details>`, dateText(item.created_at), status(item.status), item.status === 'New' ? `<button class="btn btn-plain btn-small" type="button" data-action="mark-message-read" data-id="${item.id}">Mark as read</button>` : '']);
  dashboardPage('admin', 'messages', 'Messages', panel(table(['From', 'Message', 'Received', 'Status', ''], rows, 'No messages.')));
}

/* ---------- Router ---------- */

const routes = {
  student: { dashboard: renderStudentDashboard, applications: renderStudentApplications, profile: renderStudentProfile },
  company: { dashboard: renderCompanyDashboard, add: () => renderCompanyForm(), edit: renderCompanyForm, applications: renderCompanyApplications },
  admin: { dashboard: renderAdminDashboard, students: renderAdminStudents, companies: renderAdminCompanies, internships: renderAdminInternships, applications: renderAdminApplications, messages: renderAdminMessages }
};

async function render() {
  try {
    await loadCurrentUser();
    const [path, query = ''] = routePath().split('?'); const [area, view, id] = path.split('/').filter(Boolean);
    if (!area) return await renderHome();
    if (area === 'internships') return await (view ? renderDetails(view) : renderInternships(query));
    if (area === 'about') return renderAbout();
    if (area === 'contact') return renderContact();
    if (area === 'login' || area === 'register') return renderAuth(view, area === 'register');
    if (!routes[area]) return navigate('/');
    if (!state.user) { setFlash('info', 'Log in to see that page.'); return navigate(`/login/${area}`); }
    if (area !== state.user.role) { setFlash('error', 'Your account can\'t open that page.'); return navigate(`/${state.user.role}/dashboard`); }
    const show = routes[area][view || 'dashboard'];
    if (!show) return navigate(`/${area}/dashboard`);
    await show(id);
  } catch (error) {
    page('Problem', `<div class="wrap"><div class="page-head"><h1>This page didn't load</h1></div><div class="prose"><p>${escapeHtml(error.message)}</p><p><button class="btn" type="button" data-action="retry">Try again</button></p></div></div>`);
  }
}

/* ---------- Events ---------- */

// Errors appear inside the form, so nothing the person typed is lost.
function showFormError(form, message) {
  form.querySelector('.form-error')?.remove();
  form.insertAdjacentHTML('afterbegin', `<p class="form-error" role="alert">${escapeHtml(message)}</p>`);
  form.querySelector('.form-error').scrollIntoView({ block: 'center' });
}

async function runAction(request, success, next) {
  try { await request(); setFlash('success', success); } catch (error) { setFlash('error', error.message); render(); return; }
  if (next) navigate(next); else render();
}

document.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]'); if (!target || target.tagName === 'FORM') return;
  const { action, id } = target.dataset;
  if (action === 'dismiss-flash') target.closest('.notice').remove();
  if (action === 'retry') render();
  if (action === 'toggle-menu') target.setAttribute('aria-expanded', String(document.getElementById('siteNav').classList.toggle('open')));
  if (action === 'toggle-password') {
    const input = target.closest('.password').querySelector('input'); const hidden = input.type === 'password';
    input.type = hidden ? 'text' : 'password'; target.textContent = hidden ? 'Hide' : 'Show';
  }
  if (action === 'use-demo') {
    const form = document.querySelector('form[data-action="login"]'); const [email, password] = demoLogins[target.dataset.role];
    form.elements.email.value = email; form.elements.password.value = password; form.querySelector('[type="submit"]').focus();
  }
  if (action === 'logout') await runAction(async () => { await api('/api/auth/logout', { method: 'POST' }); state.user = null; state.csrf = null; }, 'You\'re logged out.', '/');
  if (action === 'mark-message-read') await runAction(() => api(`/api/admin/messages/${id}`, { method: 'PATCH', body: {} }), 'Marked as read.');
  if (action === 'delete-listing' && confirm('Delete this internship and everyone\'s applications to it? This can\'t be undone.')) await runAction(() => api(`/api/company/internships/${id}`, { method: 'DELETE' }), 'Internship deleted.', '/company/dashboard');
  if (action === 'admin-delete-internship' && confirm('Delete this internship and everyone\'s applications to it? This can\'t be undone.')) await runAction(() => api(`/api/admin/internships/${id}`, { method: 'DELETE' }), 'Internship deleted.');
});

// Each handler sends the form and returns where to go next (nothing means stay on this page).
const formActions = {
  async login(data, form) {
    const result = await api('/api/auth/login', { method: 'POST', body: { ...data, role: form.dataset.role } });
    state.user = result.user;
    return { next: `/${result.user.role}/dashboard` };
  },
  'register-student': data => registerAccount('student', data),
  'register-company': data => registerAccount('company', data),
  async apply(data) { await api('/api/student/applications', { method: 'POST', body: data }); return { message: 'Application sent.', next: '/student/applications' }; },
  async contact(data) { await api('/api/contact', { method: 'POST', body: data }); return { message: 'Message sent. Thanks for writing.' }; },
  async 'student-profile'(data) { await api('/api/student/profile', { method: 'PUT', body: data }); return { message: 'Profile saved.' }; },
  async 'internship-form'(data, form) {
    const { id } = form.dataset;
    await api(id ? `/api/company/internships/${id}` : '/api/company/internships', { method: id ? 'PUT' : 'POST', body: data });
    return { message: id ? 'Changes saved.' : 'Internship posted.', next: '/company/dashboard' };
  },
  async 'company-decision'(data, form) { await api(`/api/company/applications/${form.dataset.id}`, { method: 'PATCH', body: data }); return { message: `Application ${data.status.toLowerCase()}.` }; },
  async 'admin-company-status'(data, form) { await api(`/api/admin/companies/${form.dataset.id}`, { method: 'PATCH', body: data }); return { message: data.status === 'active' ? 'Company activated.' : 'Company deactivated.' }; },
  async 'admin-student-status'(data, form) { await api(`/api/admin/students/${form.dataset.id}`, { method: 'PATCH', body: data }); return { message: data.status === 'active' ? 'Student activated.' : 'Student deactivated.' }; },
  async 'admin-internship-status'(data, form) { await api(`/api/admin/internships/${form.dataset.id}`, { method: 'PATCH', body: data }); return { message: data.status === 'Open' ? 'Internship reopened.' : 'Internship closed.' }; }
};

async function registerAccount(role, { confirm_password: confirmation, ...data }) {
  if (data.password !== confirmation) throw new Error('The two passwords don\'t match.');
  const result = await api(`/api/auth/register/${role}`, { method: 'POST', body: data });
  state.user = result.user;
  return { message: 'Your account is ready.', next: `/${role}/dashboard` };
}

document.addEventListener('submit', async event => {
  const form = event.target; const { action } = form.dataset; if (!action) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  if (action === 'home-search' || action === 'filter-internships') {
    const query = new URLSearchParams(Object.entries(data).filter(([, value]) => value)).toString();
    navigate(`/internships${query ? `?${query}` : ''}`);
    return;
  }
  const button = form.querySelector('[type="submit"]'); button.disabled = true;
  try {
    const { message, next } = await formActions[action](data, form);
    if (message) setFlash('success', message);
    if (next) navigate(next); else { await render(); window.scrollTo(0, 0); }
  } catch (error) {
    button.disabled = false;
    if (form.querySelector('.field')) showFormError(form, error.message);
    else { setFlash('error', error.message); render(); }
  }
});

window.addEventListener('hashchange', async () => { await render(); window.scrollTo(0, 0); });
render();
