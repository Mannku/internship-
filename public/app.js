/* InternHub front end: vanilla JavaScript client for the Node.js API. */
const appRoot = document.getElementById('app');
const state = { user: null, csrf: null, flash: null, demo: false };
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

/* ---------- Icons ---------- */

// Line icons on a 24px grid, drawn with the text colour.
const iconPaths = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  cap: '<path d="M12 5l10 5-10 5L2 10z"/><path d="M6 12.5V17c3 2.6 9 2.6 12 0v-4.5M22 10v5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  file: '<path d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>',
  users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19c.8-3.500 3.300-5 6.500-5s5.700 1.500 6.500 5M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.600c1.900.7 3 2.100 3.500 4.400"/>',
  building: '<path d="M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M15 9h3a1 1 0 0 1 1 1v11M3 21h18M8.500 7.500h3M8.500 11.500h3M8.500 15.500h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  pin: '<path d="M12 21c4.500-4.600 7-8 7-11a7 7 0 0 0-14 0c0 3 2.500 6.400 7 11z"/><circle cx="12" cy="10" r="2.500"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
  timer: '<path d="M7 3h10M7 21h10M8 3v3.500c0 2.500 4 3.500 4 5.500s-4 3-4 5.500V21M16 3v3.500c0 2.500-4 3.500-4 5.500s4 3 4 5.500V21"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
  wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v3M4 7v10a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5a1 1 0 0 1-1-1z"/><path d="M16 13.500h.1"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>',
  login: '<path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M10 12h10M16.500 8.500L20 12l-3.500 3.500"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>'
};

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name]}</svg>`;
}

// One picture per field. d, m and l are the dark, middle and light tones set by the field's CSS class.
const fieldArt = {
  'Web Development': ['web', '<rect class="d" x="6" y="12" width="48" height="38" rx="6"/><path class="l" d="M10 24h40v18a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z"/><circle class="x" cx="13" cy="18" r="2"/><circle class="m" cx="20" cy="18" r="2"/><path class="line" d="M24 30l-6 5 6 5M36 30l6 5-6 5M32 28l-4 14"/>'],
  'Software Engineering': ['software', '<rect class="m" x="14" y="8" width="42" height="32" rx="6"/><rect class="d" x="6" y="18" width="44" height="34" rx="6"/><path class="line pale" d="M14 28l6 6-6 6"/><rect class="x" x="25" y="38" width="15" height="4" rx="2"/>'],
  'Data Science': ['data', '<rect class="l" x="6" y="8" width="50" height="46" rx="7"/><rect class="m" x="14" y="32" width="8" height="15" rx="2"/><rect class="d" x="27" y="24" width="8" height="23" rx="2"/><rect class="m" x="40" y="17" width="8" height="30" rx="2"/><circle class="x" cx="44" cy="13" r="5"/>'],
  'UI/UX Design': ['design', '<rect class="l" x="6" y="8" width="34" height="34" rx="7"/><circle class="m" cx="23" cy="25" r="9"/><path class="d" d="M24 52l4-13 20-20 9 9-20 20z"/><path class="x" d="M24 52l4-13 9 9z"/>'],
  Cybersecurity: ['cyber', '<path class="d" d="M31 5l21 8v15c0 14-9 23-21 28C19 51 10 42 10 28V13z"/><path class="m" d="M31 5l21 8v15c0 14-9 23-21 28z"/><circle class="x" cx="31" cy="26" r="6"/><path class="x" d="M28.500 29h5l2 12h-9z"/>'],
  'Digital Marketing': ['marketing', '<path class="m" d="M16 36h9l4 16h-9z"/><path class="d" d="M44 10v36L24 38H12a6 6 0 0 1-6-6v-8a6 6 0 0 1 6-6h12z"/><path class="l" d="M44 10a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5z"/><path class="line spark" d="M54 20l5-3M55 28h5M54 36l5 3"/>'],
  'Cloud & DevOps': ['cloud', '<path class="m" d="M20 44a12 12 0 0 1-1-24 16 16 0 0 1 30-1 12.500 12.500 0 0 1-1 25z"/><path class="d" d="M14 48a9 9 0 0 1 0-18 13 13 0 0 1 24-3 10.500 10.500 0 0 1 1 21z"/><path class="line pale" d="M27 45V34M22 38l5-5 5 5"/>'],
  'Business & Management': ['business', '<path class="line dark" d="M23 18v-5a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4v5"/><rect class="d" x="6" y="17" width="51" height="36" rx="7"/><path class="m" d="M6 24a7 7 0 0 1 7-7h37a7 7 0 0 1 7 7v7L31 38 6 31z"/><rect class="x" x="26" y="32" width="11" height="10" rx="3"/>']
};

function fieldPicture(category) {
  const [, art] = fieldArt[category] || fieldArt['Business & Management'];
  return `<svg class="art" viewBox="0 0 62 60" aria-hidden="true">${art}</svg>`;
}

function fieldClass(category) {
  return `field-${(fieldArt[category] || fieldArt['Business & Management'])[0]}`;
}

// Companies have no uploaded logo, so each gets its initials on a colour that never changes.
function companyMark(name) {
  const letters = String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const tone = [...String(name)].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6;
  return `<span class="mark mark-${tone}" aria-hidden="true">${escapeHtml(letters)}</span>`;
}

function daysLeft(value) {
  const date = toDate(value); if (!date) return '';
  const days = Math.round((new Date(date.toDateString()) - new Date(new Date().toDateString())) / 86400000);
  if (days < 0) return 'Closed';
  return days === 0 ? 'Last day to apply' : `${plural(days, 'day')} left`;
}

function placeText(item) {
  return item.work_mode === 'Remote' ? 'Remote' : `${item.location}, ${item.work_mode.toLowerCase()}`;
}

function chips(value, limit = Infinity) {
  const skills = String(value || '').split(',').map(skill => skill.trim()).filter(Boolean); const extra = skills.length - limit;
  return `<ul class="chips">${skills.slice(0, limit).map(skill => `<li>${escapeHtml(skill)}</li>`).join('')}${extra > 0 ? `<li>+${extra}<span class="sr-only"> more skills</span></li>` : ''}</ul>`;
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
  state.demo = data.demo; // false on a live site, where the demo accounts are locked
}

/* ---------- Page frame ---------- */

function navLink(href, label, current, iconName = '') {
  return `<a href="#${href}" ${current ? 'aria-current="page"' : ''}>${iconName ? icon(iconName) : ''}${label}</a>`;
}

function sidebar() {
  const user = state.user; const path = routePath().split('?')[0];
  const canPost = !user || user.role === 'company';
  const account = user ? `<p class="nav-title">Your account</p>${dashboardLinks[user.role].map(([key, label, iconName]) => navLink(`/${user.role}/${key}`, label, path === `/${user.role}/${key}`, iconName)).join('')}` : '';
  const promos = user ? '' : `<div class="promos">
      <a class="promo" href="#/register/company"><strong>Post an internship</strong><span>Register your company and get applicants in one list.</span></a>
      <a class="promo promo-violet" href="#/register/student"><strong>Create a student account</strong><span>Sign up once, then apply to any listing.</span></a>
    </div>`;
  return `<aside class="sidebar" id="siteNav">
    <a class="brand" href="#/"><img src="/assets/images/logo-mark.svg" alt="">InternHub</a>
    ${canPost ? `<a class="post-btn" href="#${user ? '/company/add' : '/register/company'}">${icon('plus')}Post</a>` : ''}
    <nav aria-label="Main">
      ${navLink('/', 'Home', path === '/', 'home')}${navLink('/internships', 'Internships', path.startsWith('/internships'), 'cap')}${navLink('/about', 'How it works', path === '/about', 'info')}${navLink('/contact', 'Contact', path === '/contact', 'mail')}
      ${account}
    </nav>${promos}
  </aside><button class="backdrop" type="button" data-action="toggle-menu" aria-label="Close menu" tabindex="-1"></button>`;
}

function topbar(title) {
  const user = state.user; const [path, query = ''] = routePath().split('?');
  const search = path === '/internships' ? new URLSearchParams(query).get('q') || '' : '';
  const account = user
    ? `<a class="who" href="#/${user.role}/dashboard" title="Your dashboard"><span class="avatar" aria-hidden="true">${escapeHtml(user.name[0].toUpperCase())}</span><span class="who-name">${escapeHtml(user.name)}</span></a><button class="btn btn-plain btn-small" type="button" data-action="logout">Log out</button>`
    : `<a class="btn btn-soft btn-small for-companies" href="#/login/company">${icon('building')}For companies</a><a class="btn btn-small" href="#/login/student">${icon('login')}Log in</a>`;
  return `<header class="topbar">
    <button class="icon-btn nav-toggle" type="button" data-action="toggle-menu" aria-controls="siteNav" aria-expanded="false" aria-label="Menu">${icon('menu')}</button>
    <a class="brand brand-small" href="#/"><img src="/assets/images/logo-mark.svg" alt="">InternHub</a>
    ${title ? `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/" aria-label="Home">${icon('home')}</a><span aria-hidden="true">/</span><span class="crumb">${escapeHtml(title)}</span></nav>` : ''}
    <form class="top-search" data-action="search" role="search">${icon('search')}<input name="q" type="search" value="${escapeHtml(search)}" aria-label="Search internships by role, skill or company" placeholder="Search role, skill or company"></form>
    <div class="top-account">${account}</div>
  </header>`;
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
  appRoot.innerHTML = `<div class="shell" id="shell">${sidebar()}<div class="stage">${topbar(title)}<main>${flashHtml()}${content}</main>${footer()}</div></div>`;
  // On phones these rows scroll sideways; keep the current item in view.
  const tabs = appRoot.querySelector('.tabs, .pills'); const current = tabs?.querySelector('[aria-current]');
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
  return `<div class="table-card"><table><thead><tr>${headings.map(text => `<th scope="col">${text}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function statusButton(action, id, value, label, danger = false) {
  return `<form data-action="${action}" data-id="${id}"><input type="hidden" name="status" value="${value}"><button class="${danger ? 'link-btn danger' : 'btn btn-plain btn-small'}" type="submit">${label}</button></form>`;
}

/* ---------- Public pages ---------- */

function listing(item) {
  return `<article class="listing">
    <div class="listing-top"><div><h3><a href="#/internships/${item.id}">${escapeHtml(item.title)}</a></h3><p>${escapeHtml(item.company_name)}</p></div>${companyMark(item.company_name)}</div>
    <ul class="meta"><li>${icon('clock')}${escapeHtml(item.duration)}</li><li>${icon('users')}${plural(item.openings, 'opening')}</li><li>${icon('pin')}${escapeHtml(placeText(item))}</li></ul>
    <div class="listing-mid">${chips(item.skills_required, 2)}<span class="pay">${money(item.stipend)}</span></div>
    <div class="listing-foot"><span>Posted ${dateText(item.created_at)}</span><span>${icon('timer')}${daysLeft(item.deadline)}</span></div>
  </article>`;
}

function poster(item) {
  return `<article class="poster ${fieldClass(item.category)}">
    <div class="poster-art"><span class="poster-company">${companyMark(item.company_name)}${escapeHtml(item.company_name)}</span>${fieldPicture(item.category)}<span class="poster-pay">${money(item.stipend)}</span></div>
    <ul class="chips"><li>${escapeHtml(item.work_mode)}</li><li>${daysLeft(item.deadline)}</li></ul>
    <h3><a href="#/internships/${item.id}">${escapeHtml(item.title)}</a></h3>
  </article>`;
}

function closingSoon(items) {
  return `<aside class="side-panel"><h2>Closing soon</h2><ul>${[...items].sort(byDeadline).slice(0, 6).map(item => `<li>${companyMark(item.company_name)}<div><a href="#/internships/${item.id}">${escapeHtml(item.title)}</a><span>${daysLeft(item.deadline)}</span></div></li>`).join('')}</ul></aside>`;
}

function byDeadline(a, b) {
  return toDate(a.deadline) - toDate(b.deadline);
}

async function renderHome() {
  const [stats, listings, categoryData] = await Promise.all([api('/api/stats'), api('/api/internships'), api('/api/categories')]);
  const open = listings.internships; const companies = [...new Set(open.map(item => item.company_name))];
  const intro = open.length
    ? `${plural(stats.internships, 'internship')} open at ${plural(companies.length, 'company', 'companies')} right now.`
    : 'Nothing is open right now. New internships show up here as soon as companies post them.';
  const tiles = categoryData.categories.map(row => `<li><a class="tile ${fieldClass(row.category)}" href="#/internships?category=${encodeURIComponent(row.category)}"><strong>${escapeHtml(row.category)}</strong><span>${row.count} open</span>${fieldPicture(row.category)}</a></li>`).join('');
  page('', `<div class="wrap">
    <div class="home-head"><h1>Find Your <span>Internship!</span></h1><p>${intro}</p></div>
    ${tiles ? `<ul class="tiles">${tiles}</ul>` : ''}
    ${open.length ? `<section class="block"><div class="block-head"><h2>Closing soon</h2><a href="#/internships?sort=deadline">See all by deadline</a></div><div class="posters">${[...open].sort(byDeadline).slice(0, 4).map(poster).join('')}</div></section>` : ''}
    <section class="block"><div class="block-head"><h2>Latest internships</h2><a href="#/internships">See all ${open.length || ''}</a></div>${open.length ? `<div class="cards">${open.slice(0, 6).map(listing).join('')}</div>` : '<div class="empty"><p class="soft">No open internships yet.</p></div>'}</section>
    ${companies.length ? `<section class="block hiring"><h2>Companies hiring now</h2><ul>${companies.slice(0, 10).map(name => `<li><a href="#/internships?q=${encodeURIComponent(name)}">${companyMark(name)}${escapeHtml(name)}</a></li>`).join('')}</ul></section>` : ''}
    ${state.user ? '' : `<section class="block invites">
      <div class="invite"><h2>Applying for the first time?</h2><p>Make an account once, then apply to any listing with a short note and a link to your resume.</p><a class="btn" href="#/register/student">Create student account</a></div>
      <div class="invite invite-violet"><h2>Hiring interns?</h2><p>Register your company and post a role. Applications arrive in one list.</p><a class="btn" href="#/register/company">Register your company</a></div>
    </section>`}
  </div>`);
}

const sorters = {
  deadline: byDeadline,
  stipend: (a, b) => Number(b.stipend.replace(/\D/g, '')) - Number(a.stipend.replace(/\D/g, ''))
};

async function renderInternships(query = '') {
  const params = new URLSearchParams(query); const get = name => params.get(name) || '';
  const filtered = ['q', 'category', 'location', 'work_mode'].some(get);
  const all = (await api('/api/internships')).internships;
  const internships = filtered ? (await api(`/api/internships?${query}`)).internships : [...all];
  if (sorters[get('sort')]) internships.sort(sorters[get('sort')]);
  const cities = [...new Set([...all.map(item => item.location), get('location')].filter(Boolean))].sort();
  const categoryLink = category => {
    const next = new URLSearchParams(query); if (category) next.set('category', category); else next.delete('category');
    return `/internships${String(next) ? `?${next}` : ''}`;
  };
  const pill = (label, name, options) => `<label class="pill-select ${get(name) ? 'on' : ''}"><span class="sr-only">${label}</span><select name="${name}">${options.map(([key, text]) => `<option value="${escapeHtml(key)}" ${key === get(name) ? 'selected' : ''}>${escapeHtml(text)}</option>`).join('')}</select></label>`;
  const same = values => values.map(value => [value, value]);
  page('Internships', `<div class="wrap">
    <div class="page-head"><div><h1>${plural(internships.length, get('category') ? `${escapeHtml(get('category'))} internship` : 'internship')}${get('q') ? ` for “${escapeHtml(get('q'))}”` : ''}</h1><p>Every listing shows its stipend, duration and deadline.</p></div></div>
    <nav class="pills" aria-label="Field">${navLink(categoryLink(''), 'All fields', !get('category'))}${categories.map(category => navLink(escapeHtml(categoryLink(category)), `<span class="pill-art ${fieldClass(category)}">${fieldPicture(category)}</span>${escapeHtml(category)}`, get('category') === category)).join('')}</nav>
    <div class="browse"><div>
      <form class="filters" data-action="filter-internships"><input type="hidden" name="q" value="${escapeHtml(get('q'))}"><input type="hidden" name="category" value="${escapeHtml(get('category'))}">
        ${pill('Work mode', 'work_mode', [['', 'Work mode'], ...same(workModes)])}${pill('City', 'location', [['', 'City'], ...same(cities)])}${pill('Sort by', 'sort', [['', 'Newest first'], ['deadline', 'Closing soonest'], ['stipend', 'Highest stipend']])}
        ${filtered ? '<a href="#/internships">Clear all</a>' : ''}
      </form>
      <div class="cards cards-one">${internships.map(listing).join('') || '<div class="empty"><h3>Nothing matches that search</h3><p class="soft">Try one word instead of several, or clear a filter.</p></div>'}</div>
    </div>${all.length ? closingSoon(all) : ''}</div>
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
  const fact = (iconName, label, value) => `<div>${icon(iconName)}<dt>${label}</dt><dd>${value}</dd></div>`;
  page(item.title, `<div class="wrap"><div class="detail">
    <article>
      <header class="detail-head ${fieldClass(item.category)}"><div class="cover">${fieldPicture(item.category)}</div>
        <div class="detail-title">${companyMark(item.company_name)}<div><h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(item.company_name)}</p></div></div>
        <ul class="meta"><li>${icon('pin')}${escapeHtml(placeText(item))}</li><li>${icon('calendar')}Posted ${dateText(item.created_at)}</li><li>${icon('timer')}${daysLeft(item.deadline)}</li></ul>
      </header>
      <dl class="facts">${fact('wallet', 'Stipend', money(item.stipend))}${fact('clock', 'Duration', escapeHtml(item.duration))}${fact('calendar', 'Apply by', dateText(item.deadline))}${fact('pin', 'City', escapeHtml(item.location))}${fact('laptop', 'Work mode', escapeHtml(item.work_mode))}${fact('users', 'Openings', item.openings)}</dl>
      <section><h2>The internship</h2><p>${escapeHtml(item.description)}</p></section>
      <section><h2>What you'll do</h2><ul class="tasks">${sentences(item.responsibilities).map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul></section>
      <section><h2>Skills they're looking for</h2>${chips(item.skills_required)}</section>
      <section><h2>About ${escapeHtml(item.company_name)}</h2><p>${escapeHtml(item.company_description)}</p>${item.website ? `<p><a href="${escapeHtml(item.website)}" target="_blank" rel="noreferrer">Company website</a></p>` : ''}</section>
    </article>
    <aside class="apply-box">${applyBox(item, data)}</aside>
  </div></div>`);
}

function renderAbout() {
  page('How it works', `<div class="wrap"><div class="page-head"><h1>How it works</h1></div><div class="prose card">
    <h2>If you're a student</h2><p>Browse without an account. When you find something you like, sign up, write a short note about yourself and add a link to your resume. Your applications page shows whether the company has replied.</p>
    <h2>If you're a company</h2><p>Register, then post the role with its stipend, duration and deadline. You'll see every applicant with their college, skills and note, and you can accept or reject them from the same list.</p>
    <h2>About the project</h2><p>InternHub was made for an Internet and Web Technologies course. It uses HTML, CSS and plain JavaScript in the browser, with Node.js, Express and MySQL behind it.</p>
    <p><a href="#/internships">Browse internships</a></p>
  </div></div>`);
}

function renderContact() {
  page('Contact', `<div class="wrap"><div class="page-head"><div><h1>Contact us</h1><p>Something broken, or a question about a listing? Your message goes to the site admin.</p></div></div>
    <form class="form-page card" data-action="contact"><div class="pair">${field('Your name', 'name', { value: state.user?.name })}${field('Email', 'email', { type: 'email', value: state.user?.email, hint: 'So we can write back.' })}</div>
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
    <div class="auth-side"><h2>${{ student: 'Apply with one short note', company: 'Every applicant in one list', admin: 'Site administration' }[role]}</h2><p>${{ student: 'Add your resume link once per application and see when the company replies.', company: 'Post a role, read each student\'s note, then accept or reject.', admin: 'Manage accounts, listings and messages.' }[role]}</p><img src="/assets/images/hero-illustration.svg" alt=""></div>
    <div class="auth-main"><h1>${register ? 'Create an account' : 'Log in'}</h1>
    <nav class="tabs segmented" aria-label="Account type">${roles.map(key => navLink(`/${base}/${key}`, names[key], key === role)).join('')}</nav>
    <form data-action="${register ? `register-${role}` : 'login'}" data-role="${role}">${fields}<button class="btn btn-wide" type="submit">${register ? 'Create account' : 'Log in'}</button></form>
    ${!register && state.demo && demoLogins[role] ? `<p class="demo">Just looking around? <button class="link-btn" type="button" data-action="use-demo" data-role="${role}">Fill in the demo ${role} login</button></p>` : ''}
    ${role === 'admin' ? '' : `<p class="auth-foot">${register ? `Already have an account? <a href="#/login/${role}">Log in</a>` : `New here? <a href="#/register/${role}">Create an account</a>`}</p>`}
  </div></div></div>`);
}

/* ---------- Signed-in pages ---------- */

const dashboardLinks = {
  student: [['dashboard', 'Overview', 'grid'], ['applications', 'Applications', 'file'], ['profile', 'Profile', 'user']],
  company: [['dashboard', 'Listings', 'grid'], ['applications', 'Applicants', 'users'], ['add', 'Post an internship', 'plus']],
  admin: [['dashboard', 'Overview', 'grid'], ['students', 'Students', 'user'], ['companies', 'Companies', 'building'], ['internships', 'All listings', 'cap'], ['applications', 'Applications', 'file'], ['messages', 'Messages', 'mail']]
};

// The sidebar holds these links on wide screens; the tabs replace it on phones and tablets.
function dashboardPage(role, active, title, content, action = '') {
  page(title, `<div class="wrap"><div class="page-head"><h1>${escapeHtml(title)}</h1>${action}</div>
    <nav class="tabs account-tabs" aria-label="Your account">${dashboardLinks[role].map(([key, label]) => navLink(`/${role}/${key}`, label, key === active)).join('')}</nav>${content}</div>`);
}

function statTiles(items) {
  return `<ul class="stats">${items.map(([label, value, tone = '', href = '']) => `<li class="${tone}">${href ? `<a href="#${href}">${label}</a>` : `<span>${label}</span>`}<strong>${value}</strong></li>`).join('')}</ul>`;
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
  dashboardPage('student', 'dashboard', `Hi, ${state.user.name.split(' ')[0]}`, `<p class="summary">${studentSummary(stats)}</p>${statTiles([['Applications sent', stats.total], ['Waiting for a reply', stats.pending, 'wait'], ['Accepted', stats.accepted, 'good'], ['Rejected', stats.rejected, 'bad']])}${panel(`<div class="panel-head"><h2>Recent applications</h2>${recent.length ? '<a href="#/student/applications">See all</a>' : ''}</div>${table(['Internship', 'Applied', 'Status'], rows, 'Your applications will be listed here.')}`)}`, '<a class="btn" href="#/internships">Find internships</a>');
}

async function renderStudentApplications() {
  const { applications } = await api('/api/student/applications');
  const rows = applications.map(item => [roleCell(item, `${item.location}, ${item.work_mode.toLowerCase()}`), escapeHtml(item.company_name), dateText(item.applied_at), status(item.status)]);
  dashboardPage('student', 'applications', 'Your applications', panel(table(['Internship', 'Company', 'Applied', 'Status'], rows, 'You haven\'t applied to anything yet. <a href="#/internships">Browse internships</a>')));
}

async function renderStudentProfile() {
  const { profile } = await api('/api/student/profile');
  dashboardPage('student', 'profile', 'Your profile', `<form class="form-page card" data-action="student-profile"><p class="soft">Companies see these details when you apply.</p>${studentFields(profile)}<button class="btn" type="submit">Save profile</button></form>`);
}

async function renderCompanyDashboard() {
  const { stats, listings } = await api('/api/company/dashboard');
  const rows = listings.map(item => [roleCell(item, `${item.location}, ${item.work_mode.toLowerCase()}`), dateText(item.deadline), item.application_count, status(item.status), `<a href="#/company/edit/${item.id}">Edit</a>`]);
  const summary = Number(stats.pending) ? `${plural(stats.pending, 'applicant is', 'applicants are')} waiting for your decision. <a href="#/company/applications">Review them</a>` : stats.listings ? 'No one is waiting for a decision.' : 'Post your first internship and applicants will show up here.';
  dashboardPage('company', 'dashboard', state.user.name, `<p class="summary">${summary}</p>${statTiles([['Listings', stats.listings], ['Open now', stats.open, 'good'], ['Applicants', stats.applications], ['Waiting for a decision', stats.pending, 'wait']])}${panel(table(['Internship', 'Deadline', 'Applicants', 'Status', ''], rows, 'You haven\'t posted anything yet.'))}`, '<a class="btn" href="#/company/add">Post an internship</a>');
}

async function renderCompanyForm(id) {
  const item = id ? (await api(`/api/company/internships/${id}`)).internship : {};
  dashboardPage('company', id ? '' : 'add', id ? 'Edit internship' : 'Post an internship', `<form class="form-page card" data-action="internship-form" data-id="${item.id || ''}">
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
  const tile = (key, label) => [label, counts[key === 'messages' ? 'contact_messages' : key], '', `/admin/${key}`];
  dashboardPage('admin', 'dashboard', 'Admin', statTiles([tile('students', 'Students'), tile('companies', 'Companies'), tile('internships', 'Internships'), tile('applications', 'Applications'), tile('messages', 'Contact messages')]));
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
  dashboardPage('admin', 'internships', 'All listings', panel(table(['Internship', 'Deadline', 'Applicants', 'Status', ''], rows, 'No internships have been posted yet.')));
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

// The sidebar is a drawer on small screens.
function toggleMenu(open = !document.getElementById('shell').classList.contains('menu-open')) {
  const toggle = document.querySelector('.nav-toggle');
  document.getElementById('shell').classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  if (open) document.querySelector('#siteNav nav a').focus(); else toggle.focus();
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.querySelector('.menu-open')) toggleMenu(false);
});

// Filters apply as soon as one changes. The page is redrawn, so put focus back on the same filter.
let refocus = '';
document.addEventListener('change', event => {
  const form = event.target.closest('form[data-action="filter-internships"]'); if (!form) return;
  refocus = event.target.name;
  form.requestSubmit();
});

document.addEventListener('click', async event => {
  if (event.target.closest('.menu-open #siteNav a')) toggleMenu(false);
  const target = event.target.closest('[data-action]'); if (!target || target.tagName === 'FORM') return;
  const { action, id } = target.dataset;
  if (action === 'dismiss-flash') target.closest('.notice').remove();
  if (action === 'retry') render();
  if (action === 'toggle-menu') toggleMenu();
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
  if (action === 'search' || action === 'filter-internships') {
    // A new search on the listings page keeps the filters already chosen there.
    const [path, current = ''] = routePath().split('?');
    const kept = action === 'search' && path === '/internships' ? Object.fromEntries(new URLSearchParams(current)) : {};
    const query = new URLSearchParams(Object.entries({ ...kept, ...data }).filter(([, value]) => value)).toString();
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

window.addEventListener('hashchange', async () => {
  await render();
  if (refocus) document.querySelector(`.filters [name="${refocus}"]`)?.focus({ preventScroll: true });
  else window.scrollTo(0, 0);
  refocus = '';
});
render();
