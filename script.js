// ---------- Course data ----------
const COURSES = [
    { id: 1, title: 'HTML & CSS Basics', level: 'Beginner', emoji: '🌐', instructor: 'Riya Sharma',
      desc: 'Build your first web pages with clean HTML structure and modern CSS styling.',
      lessons: [
        ['How the web works', 10, 'Browsers, servers and what happens when you open a page.'],
        ['HTML page structure', 15, 'Tags, headings, paragraphs, lists and links.'],
        ['Styling with CSS', 20, 'Selectors, colors, fonts and the box model.'],
        ['Layout with Flexbox', 20, 'Align and space items in rows and columns.']
      ] },
    { id: 2, title: 'JavaScript Fundamentals', level: 'Beginner', emoji: '⚡', instructor: 'Aman Verma',
      desc: 'Learn variables, functions, loops and how to make pages interactive.',
      lessons: [
        ['Variables and data types', 15, 'let, const, strings, numbers and booleans.'],
        ['Functions and conditions', 20, 'Reusable code and decision making.'],
        ['Arrays and loops', 20, 'Work with lists of data.'],
        ['The DOM and events', 25, 'Change the page when users click and type.']
      ] },
    { id: 3, title: 'Responsive Web Design', level: 'Intermediate', emoji: '📱', instructor: 'Neha Patil',
      desc: 'Make websites look great on phones, tablets and desktops.',
      lessons: [
        ['Mobile-first thinking', 10, 'Why you design for small screens first.'],
        ['Media queries', 20, 'Change layouts at different screen widths.'],
        ['CSS Grid', 25, 'Two-dimensional layouts made simple.'],
        ['Testing on devices', 10, 'Use browser dev tools to test every size.']
      ] },
    { id: 4, title: 'Working with APIs', level: 'Intermediate', emoji: '🔌', instructor: 'Kunal Joshi',
      desc: 'Fetch live data from the internet and show it on your page.',
      lessons: [
        ['What is an API?', 10, 'Requests, responses and endpoints.'],
        ['fetch() and promises', 20, 'Get data with async and await.'],
        ['Handling JSON', 15, 'Read and display data from a response.'],
        ['Errors and loading states', 15, 'Keep the user informed when things go wrong.']
      ] },
    { id: 5, title: 'Git & GitHub', level: 'Beginner', emoji: '🐙', instructor: 'Sneha Kulkarni',
      desc: 'Save your work, track changes and publish projects online.',
      lessons: [
        ['Why version control?', 10, 'Never lose your work again.'],
        ['Commit and push', 15, 'Save snapshots and upload them to GitHub.'],
        ['Branches and merging', 20, 'Work on features safely.'],
        ['Deploy with GitHub Pages', 15, 'Put your website live for free.']
      ] },
    { id: 6, title: 'Build a Full Project', level: 'Advanced', emoji: '🚀', instructor: 'Rohit Deshmukh',
      desc: 'Plan, build, test and deploy a complete web application.',
      lessons: [
        ['Plan the app', 15, 'Features, pages and data.'],
        ['Structure the code', 20, 'Organize files and functions.'],
        ['Add local storage', 20, 'Save user data in the browser.'],
        ['Test and deploy', 25, 'Fix bugs and publish your work.']
      ] }
  ];
  
  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const course = (id) => COURSES.find((c) => c.id === Number(id));
  const totalMin = (c) => c.lessons.reduce((a, l) => a + l[1], 0);
  
  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
  
  let users = load('gh_users', {});       // { email: { name, email, hash } }
  let userData = load('gh_data', {});     // { email: { enrolled: [ids], done: { courseId: [lessonIdx] } } }
  let session = load('gh_session', null); // logged-in email or null
  let pendingHash = null;                 // where to go after login
  
  // ---------- Toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }
  
  // ---------- Password hashing ----------
  async function hashPw(pw) {
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pw));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch {}
    let h = 0;
    for (const ch of pw) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return 'f' + h;
  }
  
  // ---------- User data helpers ----------
  function me() { return session ? users[session] : null; }
  function myData() {
    if (!session) return null;
    if (!userData[session]) userData[session] = { enrolled: [], done: {} };
    return userData[session];
  }
  function isEnrolled(id) { const d = myData(); return !!d && d.enrolled.includes(Number(id)); }
  function doneList(id) { const d = myData(); return (d && d.done[id]) || []; }
  function percent(c) { return Math.round((doneList(c.id).length / c.lessons.length) * 100); }
  
  // ---------- Navbar ----------
  function renderNav(view) {
    const nav = $('nav');
    const cls = (v) => (view === v ? 'active' : '');
    if (session && me()) {
      nav.innerHTML =
        '<a href="#home" class="' + cls('home') + '">Courses</a>' +
        '<a href="#dashboard" class="' + cls('dashboard') + '">My Dashboard</a>' +
        '<span class="hello">Hi, ' + esc(me().name.split(' ')[0]) + '</span>' +
        '<button id="logoutBtn" type="button">Log out</button>';
      $('logoutBtn').addEventListener('click', logout);
    } else {
      nav.innerHTML =
        '<a href="#home" class="' + cls('home') + '">Courses</a>' +
        '<a href="#login" class="' + cls('login') + '">Log in</a>' +
        '<a href="#signup" class="pill">Sign up</a>';
    }
  }
  
  // ---------- Router ----------
  const VIEWS = ['home', 'course', 'dashboard', 'login', 'signup'];
  function route() {
    const parts = location.hash.replace('#', '').split('/');
    let view = VIEWS.includes(parts[0]) ? parts[0] : 'home';
  
    // Guard: dashboard needs login
    if (view === 'dashboard' && !session) {
      pendingHash = '#dashboard';
      toast('Please log in to see your dashboard.');
      location.hash = '#login';
      return;
    }
    // Logged-in users do not need login/signup pages
    if ((view === 'login' || view === 'signup') && session) {
      location.hash = '#dashboard';
      return;
    }
  
    VIEWS.forEach((v) => { $('view-' + v).hidden = v !== view; });
    renderNav(view);
    if (view === 'home') renderCourses();
    if (view === 'course') renderCourse(parts[1]);
    if (view === 'dashboard') renderDashboard();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  
  // ---------- HOME: catalog ----------
  function renderCourses() {
    const q = $('searchInput').value.trim().toLowerCase();
    const lvl = $('levelSelect').value;
    const list = COURSES.filter((c) =>
      (lvl === 'all' || c.level === lvl) &&
      (c.title.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q))
    );
    const grid = $('courseGrid');
    if (list.length === 0) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1">No courses match your search.</div>';
      return;
    }
    grid.innerHTML = list.map((c) => {
      const enrolled = isEnrolled(c.id);
      const pct = percent(c);
      return `
        <article class="course">
          <div class="c-img" aria-hidden="true">${c.emoji}</div>
          <div class="c-body">
            <span class="tag">${c.level}</span>
            <h3 class="c-title">${esc(c.title)}</h3>
            <p class="muted small">${esc(c.desc)}</p>
            <p class="muted small">${c.lessons.length} lessons · ${totalMin(c)} min · ${esc(c.instructor)}</p>
            <div class="c-bottom">
              ${enrolled ? `<div class="bar" aria-label="Progress"><i style="width:${pct}%"></i></div><p class="small muted">${pct}% complete</p>` : ''}
              <a class="btn" href="#course/${c.id}">${enrolled ? 'Continue' : 'View course'}</a>
            </div>
          </div>
        </article>`;
    }).join('');
  }
  $('searchInput').addEventListener('input', renderCourses);
  $('levelSelect').addEventListener('change', renderCourses);
  
  // ---------- COURSE DETAIL ----------
  function renderCourse(id) {
    const c = course(id);
    const el = $('view-course');
    if (!c) {
      el.innerHTML = '<div class="empty">Course not found. <a class="link" href="#home">Back to courses</a></div>';
      return;
    }
    const enrolled = isEnrolled(c.id);
    const done = doneList(c.id);
    const pct = percent(c);
  
    el.innerHTML = `
      <a class="back" href="#home">← All courses</a>
      <div class="detail-head">
        <div class="big" aria-hidden="true">${c.emoji}</div>
        <div>
          <span class="tag">${c.level}</span>
          <h2>${esc(c.title)}</h2>
          <p class="muted">${esc(c.desc)}</p>
          <p class="muted small">By ${esc(c.instructor)} · ${c.lessons.length} lessons · ${totalMin(c)} min</p>
          ${enrolled ? `<div class="bar"><i style="width:${pct}%"></i></div><p class="small"><strong>${pct}%</strong> complete (${done.length}/${c.lessons.length} lessons)</p>` : ''}
        </div>
        <div>
          ${enrolled
            ? '<span class="tag">✓ Enrolled</span>'
            : `<button class="btn btn-teal" data-enroll="${c.id}">Enroll now (free)</button>`}
        </div>
      </div>
      <h3>Lessons</h3>
      <ul class="lessons">
        ${c.lessons.map((l, i) => {
          const isDone = done.includes(i);
          return `
          <li class="lesson ${isDone ? 'done' : ''}">
            <span class="l-num">${isDone ? '✓' : i + 1}</span>
            <div>
              <div class="l-title">${esc(l[0])}</div>
              <div class="muted small">${l[1]} min · ${esc(l[2])}</div>
            </div>
            ${enrolled
              ? `<label class="check"><input type="checkbox" data-lesson="${i}" ${isDone ? 'checked' : ''}> ${isDone ? 'Completed' : 'Mark complete'}</label>`
              : '<span class="lock">🔒 Enroll to unlock</span>'}
          </li>`;
        }).join('')}
      </ul>`;
  }
  
  $('view-course').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-enroll]');
    if (btn) enroll(btn.dataset.enroll);
  });
  $('view-course').addEventListener('change', (e) => {
    const box = e.target.closest('[data-lesson]');
    if (!box) return;
    const id = Number(location.hash.split('/')[1]);
    toggleLesson(id, Number(box.dataset.lesson));
  });
  
  // ---------- Enrollment + progress ----------
  function enroll(id) {
    if (!session) {
      pendingHash = '#course/' + id;
      toast('Please log in or sign up to enroll.');
      location.hash = '#login';
      return;
    }
    const d = myData();
    const n = Number(id);
    if (!d.enrolled.includes(n)) {
      d.enrolled.push(n);
      save('gh_data', userData);
      toast('Enrolled in ' + course(n).title + '!');
    }
    renderCourse(n);
  }
  
  function toggleLesson(id, idx) {
    const d = myData();
    const list = d.done[id] || [];
    const pos = list.indexOf(idx);
    if (pos === -1) list.push(idx); else list.splice(pos, 1);
    d.done[id] = list;
    save('gh_data', userData);
    renderCourse(id);
    if (percent(course(id)) === 100 && pos === -1) toast('🎉 Course completed. Great job!');
  }
  
  function unenroll(id) {
    if (!confirm('Unenroll from this course? Your progress will be removed.')) return;
    const d = myData();
    d.enrolled = d.enrolled.filter((x) => x !== Number(id));
    delete d.done[id];
    save('gh_data', userData);
    renderDashboard();
    toast('You have unenrolled.');
  }
  
  // ---------- DASHBOARD ----------
  function renderDashboard() {
    const d = myData();
    const el = $('view-dashboard');
    const enrolled = d.enrolled.map(course).filter(Boolean);
    const lessonsDone = enrolled.reduce((a, c) => a + doneList(c.id).length, 0);
    const completed = enrolled.filter((c) => percent(c) === 100).length;
  
    el.innerHTML = `
      <h2>Welcome, ${esc(me().name)} 👋</h2>
      <p class="muted">Here is your learning progress.</p>
      <div class="stats">
        <div class="stat"><strong>${enrolled.length}</strong>Courses enrolled</div>
        <div class="stat"><strong>${lessonsDone}</strong>Lessons completed</div>
        <div class="stat"><strong>${completed}</strong>Courses finished</div>
      </div>
      <h3>My courses</h3>
      <div class="my-list">
        ${enrolled.length === 0
          ? '<div class="empty">You have not enrolled in any course yet. <a class="link" href="#home">Browse courses</a></div>'
          : enrolled.map((c) => {
              const pct = percent(c);
              return `
              <div class="my-course">
                <div class="big" aria-hidden="true">${c.emoji}</div>
                <div>
                  <strong>${esc(c.title)}</strong>${pct === 100 ? '<span class="badge-done">Completed</span>' : ''}
                  <div class="bar"><i style="width:${pct}%"></i></div>
                  <span class="muted small">${doneList(c.id).length}/${c.lessons.length} lessons · ${pct}%</span>
                </div>
                <div class="actions">
                  <a class="btn" href="#course/${c.id}">${pct === 100 ? 'Review' : 'Continue'}</a>
                  <button class="btn btn-outline" data-unenroll="${c.id}">Unenroll</button>
                </div>
              </div>`;
            }).join('')}
      </div>`;
  }
  $('view-dashboard').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-unenroll]');
    if (btn) unenroll(btn.dataset.unenroll);
  });
  
  // ---------- AUTH: sign up, log in, log out ----------
  const setErr = (id, msg) => { $(id).textContent = msg; return !msg; };
  const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  
  function afterLogin() {
    const go = pendingHash || '#dashboard';
    pendingHash = null;
    location.hash = go;
    if (location.hash === go) route();
  }
  
  $('signupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('sName').value.trim();
    const email = $('sEmail').value.trim().toLowerCase();
    const pass = $('sPass').value;
    const pass2 = $('sPass2').value;
  
    const a = setErr('sNameErr', name.length < 2 ? 'Please enter your name.' : '');
    const b = setErr('sEmailErr', !emailOk(email) ? 'Enter a valid email address.' : users[email] ? 'This email is already registered.' : '');
    const c = setErr('sPassErr', pass.length < 6 ? 'Password must be at least 6 characters.' : '');
    const d = setErr('sPass2Err', pass2 !== pass ? 'Passwords do not match.' : '');
    if (!(a && b && c && d)) return;
  
    users[email] = { name, email, hash: await hashPw(pass) };
    save('gh_users', users);
    session = email;
    save('gh_session', session);
    $('signupForm').reset();
    toast('Account created. Welcome, ' + name + '!');
    afterLogin();
  });
  
  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('lEmail').value.trim().toLowerCase();
    const pass = $('lPass').value;
  
    const a = setErr('lEmailErr', !emailOk(email) ? 'Enter a valid email address.' : '');
    const b = setErr('lPassErr', pass.length === 0 ? 'Please enter your password.' : '');
    if (!(a && b)) return;
  
    const user = users[email];
    if (!user) { setErr('lEmailErr', 'No account found with this email.'); return; }
    if ((await hashPw(pass)) !== user.hash) { setErr('lPassErr', 'Incorrect password.'); return; }
  
    session = email;
    save('gh_session', session);
    $('loginForm').reset();
    toast('Logged in. Welcome back, ' + user.name + '!');
    afterLogin();
  });
  
  function logout() {
    session = null;
    save('gh_session', null);
    toast('You have been logged out.');
    location.hash = '#home';
    route();
  }
  
  // ---------- Start ----------
  if (session && !users[session]) { session = null; save('gh_session', null); }
  $('year').textContent = new Date().getFullYear();
  route();