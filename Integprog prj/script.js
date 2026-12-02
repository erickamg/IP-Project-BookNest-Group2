document.addEventListener('DOMContentLoaded', async () => {
  const html = document.documentElement;
  const themeToggle = document.querySelector('.theme-toggle');
  const apiUrl = 'api.php';
  let googleBooksApiKey = typeof window.BOOKNEST_GOOGLE_BOOKS_API_KEY === 'string'
    ? window.BOOKNEST_GOOGLE_BOOKS_API_KEY.trim()
    : '';
  const roleHomes = {
    borrower: 'index.html',
    librarian: 'librarian.html',
    administrator: 'administrator.html',
  };
  const pageName = window.location.pathname.split('/').pop();
  const adminLoginPage = pageName === 'adminlogin' || pageName === 'admin-login.html';
  const librarianLoginPage = pageName === 'librarianlogin' || pageName === 'librarian-login.html';
  const requiredLoginRole = adminLoginPage ? 'administrator' : librarianLoginPage ? 'librarian' : null;
  const loginDestination = pageName.startsWith('administrator')
    ? 'adminlogin'
    : pageName.startsWith('librarian') ? 'librarianlogin' : 'login.html';
  let logoutDestination = loginDestination;

  const applyTheme = (theme) => {
    html.setAttribute('data-theme', theme);
    localStorage.setItem('booknest-theme', theme);
    if (themeToggle) {
      themeToggle.textContent = theme === 'dark' ? '☀' : '☾';
      themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
      themeToggle.title = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#181816' : '#f7f7f5');
  };

  applyTheme(localStorage.getItem('booknest-theme') || 'light');
  themeToggle?.addEventListener('click', () => {
    applyTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  const skipLink = document.createElement('a');
  skipLink.className = 'skip-link';
  skipLink.href = '#main-content';
  skipLink.textContent = 'Skip to main content';
  document.body.prepend(skipLink);

  const main = document.querySelector('main');
  if (main) main.id = 'main-content';

  const liveRegion = document.createElement('p');
  liveRegion.className = 'sr-only';
  liveRegion.setAttribute('role', 'status');
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.id = 'dynamic-status';
  document.body.append(liveRegion);

  document.querySelectorAll('.nav a.active').forEach((link) => {
    link.setAttribute('aria-current', 'page');
  });

  const sidebar = document.querySelector('.sidebar');
  const logoRow = document.querySelector('.logo-row');
  if (sidebar && logoRow) {
    const mobileToggle = document.createElement('button');
    mobileToggle.type = 'button';
    mobileToggle.className = 'mobile-nav-toggle';
    mobileToggle.textContent = 'Menu';
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileToggle.setAttribute('aria-controls', 'primary-navigation');
    logoRow.append(mobileToggle);

    const primaryNav = document.querySelector('.sidebar .nav:not(.nav-small)');
    if (primaryNav) primaryNav.id = 'primary-navigation';
    mobileToggle.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('nav-open');
      mobileToggle.setAttribute('aria-expanded', String(isOpen));
      mobileToggle.textContent = isOpen ? 'Close' : 'Menu';
    });
  }

  const request = async (action, options = {}) => {
    const headers = { ...(options.headers || {}) };
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const response = await fetch(`${apiUrl}?action=${encodeURIComponent(action)}`, {
      credentials: 'same-origin',
      ...options,
      headers,
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error || 'The request could not be completed.');
      error.status = response.status;
      throw error;
    }
    return result;
  };

  const goToRoleHome = (role) => {
    window.location.replace(roleHomes[role] || 'login.html');
  };

  const loginPage = requiredLoginRole !== null || pageName === 'login.html';
  if (loginPage) {
    let initialLoginMessage = '';
    try {
      const data = await request('data');
      if (!requiredLoginRole || data.role === requiredLoginRole) {
        goToRoleHome(data.role);
        return;
      }
      initialLoginMessage = `This signed-in account does not have ${requiredLoginRole} access.`;
    } catch (error) {
      if (error.status !== 401) {
        initialLoginMessage = error.message;
      }
    }

    const form = document.querySelector('#login-form');
    const signupForm = document.querySelector('#signup-form');
    const emailInput = document.querySelector('#login-email');
    const passwordInput = document.querySelector('#login-password');
    const errorMessage = document.querySelector('#login-error');
    const signupError = document.querySelector('#signup-error');
    const toggleAuthMode = document.querySelector('#toggle-auth-mode');
    const switchPrompt = document.querySelector('#login-switch-prompt');
    const heading = document.querySelector('#login-heading');
    const intro = document.querySelector('#login-intro');
    const demoAccess = document.querySelector('#demo-access');
    toggleAuthMode?.setAttribute('aria-expanded', 'false');
    toggleAuthMode?.setAttribute('aria-controls', 'login-form signup-form');
    if (initialLoginMessage) {
      errorMessage.textContent = initialLoginMessage;
      errorMessage.hidden = false;
    }

    toggleAuthMode?.addEventListener('click', () => {
      const showingSignup = signupForm.hidden;
      signupForm.hidden = !showingSignup;
      form.hidden = showingSignup;
      demoAccess.hidden = showingSignup;
      toggleAuthMode.setAttribute('aria-expanded', String(showingSignup));
      heading.setAttribute('tabindex', '-1');
      heading.textContent = showingSignup ? 'Create your account' : 'Welcome to BookNest';
      intro.textContent = showingSignup
        ? 'Create an account to start borrowing books.'
        : 'Sign in to manage your reading and borrowing.';
      switchPrompt.textContent = showingSignup ? 'Already have an account?' : 'New to BookNest?';
      toggleAuthMode.textContent = showingSignup ? 'Sign in' : 'Create an account';
      errorMessage.hidden = true;
      signupError.hidden = true;
      heading.focus();
    });

    form?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      errorMessage.hidden = true;
      try {
        const action = adminLoginPage ? 'admin-login' : librarianLoginPage ? 'librarian-login' : 'login';
        const result = await request(action, {
          method: 'POST',
          body: JSON.stringify({
              email: emailInput.value.trim(),
              password: passwordInput.value,
            }),
          });
        goToRoleHome(result.role);
      } catch (error) {
        errorMessage.textContent = error.message;
        errorMessage.hidden = false;
      } finally {
        submit.disabled = false;
      }
    });

    signupForm?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const nameInput = document.querySelector('#signup-name');
      const signupEmail = document.querySelector('#signup-email');
      const signupPassword = document.querySelector('#signup-password');
      const confirmPassword = document.querySelector('#signup-confirm-password');
      const submit = signupForm.querySelector('[type="submit"]');
      signupError.hidden = true;
      if (signupPassword.value !== confirmPassword.value) {
        signupError.textContent = 'The passwords do not match.';
        signupError.hidden = false;
        confirmPassword.focus();
        return;
      }

      submit.disabled = true;
      try {
        const result = await request('signup', {
          method: 'POST',
          body: JSON.stringify({
            name: nameInput.value.trim(),
            email: signupEmail.value.trim(),
            password: signupPassword.value,
          }),
        });
        goToRoleHome(result.role);
      } catch (error) {
        signupError.textContent = error.message;
        signupError.hidden = false;
      } finally {
        submit.disabled = false;
      }
    });
    return;
  }

  document.querySelectorAll('[data-logout]').forEach((link) => {
    link.addEventListener('click', async (event) => {
      event.preventDefault();
      try {
        await request('logout', { method: 'POST', body: '{}' });
        window.location.assign(logoutDestination);
      } catch (error) {
        showPageError(error.message);
      }
    });
  });

  document.querySelectorAll('.nav a').forEach((link) => {
    link.addEventListener('click', () => {
      if (link.hasAttribute('data-logout')) return;
      document.querySelectorAll('.nav a').forEach((item) => item.classList.remove('active'));
      link.classList.add('active');
    });
  });
  function showPageError(message) {
    let notice = document.querySelector('#page-error');
    if (!notice) {
      notice = document.createElement('p');
      notice.id = 'page-error';
      notice.className = 'form-notice';
      notice.setAttribute('role', 'alert');
      document.querySelector('.content')?.prepend(notice);
    }
    if (notice) {
      notice.textContent = message;
      notice.hidden = false;
    }
  }

  function setNotice(element, message, isError = false) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('notice-error', isError);
    element.hidden = false;
    const liveRegion = document.querySelector('#dynamic-status');
    if (liveRegion) liveRegion.textContent = message;
  }

  let data;
  try {
    data = await request('data');
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      window.location.replace(loginDestination);
      return;
    }
    showPageError(error.message);
    return;
  }
  logoutDestination = data.role === 'administrator'
    ? 'admin-login.html'
    : data.role === 'librarian' ? 'librarian-login.html' : 'login.html';
  if (!googleBooksApiKey && typeof data.googleBooksApiKey === 'string') {
    googleBooksApiKey = data.googleBooksApiKey.trim();
  }

  const borrowerPages = ['index.html', '', 'browse.html', 'my-books.html', 'history.html', 'profile.html', 'change-password.html'];
  const librarianPages = [
    'librarian.html',
    'librarian-catalog.html',
    'librarian-reservations.html',
    'librarian-loans.html',
    'librarian-borrowers.html',
  ];
  const administratorPages = [
    'administrator.html',
    'administrator-rules.html',
    'administrator-staff.html',
    'administrator-users.html',
  ];
  if (data.role === 'administrator' && librarianPages.includes(pageName)) {
    const navigation = document.querySelector('.nav[aria-label="Librarian navigation"]');
    if (navigation) {
      const administratorLink = document.createElement('a');
      administratorLink.href = 'administrator.html';
      administratorLink.textContent = 'Administrator dashboard';
      navigation.prepend(administratorLink);
    }
  }
  if ((borrowerPages.includes(pageName) && data.role !== 'borrower')
      || (librarianPages.includes(pageName) && !['librarian', 'administrator'].includes(data.role))
      || (administratorPages.includes(pageName) && data.role !== 'administrator')) {
    goToRoleHome(data.role);
    return;
  }

  const dateOffset = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  };
  const prettyDate = (isoDate) => new Date(`${isoDate}T12:00:00`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const daysUntil = (isoDate) => {
    const due = new Date(`${isoDate}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((due - today) / 86400000);
  };
  const money = (amount) => `₱${Number(amount || 0).toFixed(2)}`;
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
  const findBook = (bookId, books = data.books) => books.find((book) => book.id === bookId);
  const searchGoogleBooks = async (query, signal) => {
    const url = new URL('https://www.googleapis.com/books/v1/volumes');
    url.searchParams.set('q', query.slice(0, 200));
    url.searchParams.set('maxResults', '10');
    url.searchParams.set('printType', 'books');
    if (googleBooksApiKey) url.searchParams.set('key', googleBooksApiKey);
    const response = await fetch(url, { signal });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || 'Google Books could not complete the search.');
    }
    return Array.isArray(result.items) ? result.items : [];
  };
  const safeGoogleBooksUrl = (value) => {
    if (typeof value !== 'string') return '';
    try {
      const url = new URL(value);
      if (url.protocol === 'http:' && url.hostname === 'books.google.com') {
        url.protocol = 'https:';
      }
      return url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  };
  const googleBookInfo = (item) => item?.volumeInfo || {};
  const googleBookIsbn = (info) => {
    const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
    const preferred = identifiers.find((identifier) => identifier.type === 'ISBN_13')
      || identifiers.find((identifier) => identifier.type === 'ISBN_10');
    return preferred?.identifier || '';
  };
  const googleBookCatalogDetails = (item) => {
    const info = googleBookInfo(item);
    const category = String(Array.isArray(info.categories) && info.categories.length
      ? info.categories[0]
      : 'Uncategorized').slice(0, 100);
    const yearMatch = /^\d{4}/.exec(info.publishedDate || '');
    const publishedYear = yearMatch ? Number(yearMatch[0]) : 0;
    const title = String(info.title || 'Untitled').trim().slice(0, 200) || 'Untitled';
    const author = String(Array.isArray(info.authors) && info.authors.length
      ? info.authors.join(', ')
      : 'Author not listed').trim().slice(0, 200) || 'Author not listed';
    return {
      volumeId: item.id,
      title,
      author,
      subject: category,
      category,
      isbn: String(googleBookIsbn(info)).slice(0, 20),
      coverUrl: safeGoogleBooksUrl(info.imageLinks?.thumbnail),
      year: publishedYear >= 1000 && publishedYear <= new Date().getFullYear() + 1
        ? publishedYear
        : new Date().getFullYear(),
    };
  };

  const bookInfoMarkup = (book) => {
    const coverUrl = safeGoogleBooksUrl(book.coverUrl);
    return `
      <div class="book-info">
        ${coverMarkup(book.title, coverUrl, 'minicover')}
        <div><div class="book-title" title="${escapeHtml(book.title)}">${escapeHtml(book.title)}</div><div class="book-author">${escapeHtml(book.author)}</div></div>
      </div>`;
  };

  const coverPlaceholderMarkup = (title, size) => {
    const label = String(title || 'Untitled').trim() || 'Untitled';
    const initials = label.split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join('').toUpperCase() || 'B';
    const miniClass = size === 'minicover' ? ' cover-placeholder-mini' : '';
    return `
      <div class="${size} cover-placeholder${miniClass}" role="img" aria-label="Cover unavailable for ${escapeHtml(label)}">
        <span class="cover-placeholder-mark" aria-hidden="true">${escapeHtml(initials)}</span>
        <span class="cover-placeholder-title">${escapeHtml(label)}</span>
      </div>`;
  };

  function coverMarkup(title, coverUrl, size) {
    if (!coverUrl) return coverPlaceholderMarkup(title, size);
    const imageClass = size === 'catalog-cover' ? ' google-book-cover' : '';
    return `<img class="${size}${imageClass}" data-cover-fallback data-cover-title="${escapeHtml(title)}" data-cover-size="${size}" src="${escapeHtml(coverUrl)}" alt="Cover of ${escapeHtml(title)}" loading="lazy">`;
  }

  document.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-cover-fallback')) return;
    const template = document.createElement('template');
    template.innerHTML = coverPlaceholderMarkup(image.dataset.coverTitle, image.dataset.coverSize);
    const placeholder = template.content.firstElementChild;
    if (placeholder) image.replaceWith(placeholder);
  }, true);

  const renderCatalog = (grid, books) => {
    if (!grid) return;
    grid.replaceChildren();
    if (!books.length) {
      grid.innerHTML = '<div class="catalog-empty" role="status">No books match those filters. Try another search.</div>';
      return;
    }
    books.forEach((book) => {
      const card = document.createElement('article');
      card.className = 'catalog-card';
      const alreadyBorrowed = data.borrowed.some((loan) => loan.bookId === book.id);
      const activeRequest = data.reservations.find((reservation) => reservation.book_code === book.id);
      const disabled = alreadyBorrowed || Boolean(activeRequest);
      const buttonText = alreadyBorrowed ? 'On loan' : activeRequest ? `Request ${activeRequest.status}` : 'Request book';
      card.innerHTML = `
        ${coverMarkup(book.title, safeGoogleBooksUrl(book.coverUrl), 'catalog-cover')}
        <h3>${escapeHtml(book.title)}</h3>
        <div class="author">${escapeHtml(book.author)}</div>
        <div class="meta-row"><span>Subject</span><span class="label">${escapeHtml(book.subject || book.category)}</span></div>
        <div class="meta-row"><span>ISBN</span><span class="label">${escapeHtml(book.isbn || 'Not listed')}</span></div>
        <div class="meta-row"><span>Available</span><span class="label">${book.available} / ${book.total}</span></div>
        <button class="btn primary" type="button" data-request="${escapeHtml(book.id)}" ${disabled ? 'disabled' : ''}>${buttonText}</button>`;
      grid.append(card);
    });
  };

  const normalizeIsbn = (value) => String(value || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  const isbn10To13 = (isbn10) => {
    if (!/^\d{9}[\dX]$/.test(isbn10)) return '';
    const base = `978${isbn10.slice(0, 9)}`;
    const sum = [...base].reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 3 : 1), 0);
    return `${base}${(10 - (sum % 10)) % 10}`;
  };
  const normalizeText = (value) => String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  // Finds the BookNest catalog book that matches a Google Books result (by ISBN, or by title and author).
  const findCatalogMatch = (info, books) => {
    const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
    const isbns = new Set();
    identifiers.forEach((identifier) => {
      const isbn = normalizeIsbn(identifier.identifier);
      if (isbn.length === 13) isbns.add(isbn);
      if (isbn.length === 10) {
        isbns.add(isbn);
        const converted = isbn10To13(isbn);
        if (converted) isbns.add(converted);
      }
    });
    const byIsbn = books.find((book) => book.isbn && isbns.has(normalizeIsbn(book.isbn)));
    if (byIsbn) return byIsbn;

    const titles = [info.title, `${info.title || ''} ${info.subtitle || ''}`].map(normalizeText).filter(Boolean);
    const authors = normalizeText((info.authors || []).join(' '));
    if (!titles.length || !authors) return null;
    return books.find((book) => {
      const lastName = normalizeText(book.author).split(' ').pop();
      return titles.includes(normalizeText(book.title)) && lastName && authors.includes(lastName);
    }) || null;
  };

  const renderGoogleBooks = (grid, items, selectable = false, catalogBooks = [], googleMatches = {}) => {
    if (!grid) return;
    grid.replaceChildren();
    items.forEach((item, index) => {
      const info = googleBookInfo(item);
      const title = info.title || 'Untitled';
      const authors = Array.isArray(info.authors) && info.authors.length
        ? info.authors.join(', ')
        : 'Author not listed';
      const category = Array.isArray(info.categories) && info.categories.length
        ? info.categories[0]
        : 'Uncategorized';
      const year = /^\d{4}/.exec(info.publishedDate || '')?.[0] || 'Not listed';
      const coverUrl = safeGoogleBooksUrl(info.imageLinks?.thumbnail);
      const infoUrl = safeGoogleBooksUrl(info.infoLink);
      const importedBook = catalogBooks.find((book) => book.id === googleMatches[item.id]);
      const match = selectable ? null : importedBook || findCatalogMatch(info, catalogBooks);
      const viewLink = infoUrl
        ? `<a class="btn" href="${escapeHtml(infoUrl)}" target="_blank" rel="noopener noreferrer">View on Google Books</a>`
        : '';
      let actionMarkup;
      if (selectable) {
        actionMarkup = `<button class="btn primary" type="button" data-google-book-select="${index}">Use these details</button>`;
      } else if (match) {
        const alreadyBorrowed = data.borrowed.some((loan) => loan.bookId === match.id);
        const activeRequest = data.reservations.find((reservation) => reservation.book_code === match.id);
        const disabled = alreadyBorrowed || Boolean(activeRequest);
        const buttonText = alreadyBorrowed ? 'On loan' : activeRequest ? `Request ${activeRequest.status}` : 'Request book';
        actionMarkup = `
        <div class="meta-row"><span>BookNest catalog</span><span class="label">${match.available} / ${match.total} available</span></div>
        <button class="btn primary" type="button" data-request="${escapeHtml(match.id)}" ${disabled ? 'disabled' : ''}>${buttonText}</button>`;
      } else {
        actionMarkup = `
        <div class="meta-row"><span>BookNest catalog</span><span class="label">Not in library</span></div>
        ${viewLink}`;
      }
      const card = document.createElement('article');
      card.className = 'catalog-card google-book-card';
      card.innerHTML = `
        ${coverMarkup(title, coverUrl, 'catalog-cover')}
        <h3>${escapeHtml(title)}</h3>
        <div class="author">${escapeHtml(authors)}</div>
        <div class="meta-row"><span>Category</span><span class="label">${escapeHtml(category)}</span></div>
        <div class="meta-row"><span>Published</span><span class="label">${escapeHtml(year)}</span></div>
        <div class="meta-row"><span>ISBN</span><span class="label">${escapeHtml(googleBookIsbn(info) || 'Not listed')}</span></div>
        ${actionMarkup}`;
      grid.append(card);
    });
  };

  const renderBorrowed = (list) => {
    if (!list) return;
    list.replaceChildren();
    data.borrowed.forEach((record) => {
      const book = findBook(record.bookId);
      if (!book) return;
      const remaining = daysUntil(record.dueOn);
      const state = remaining < 0 ? 'Overdue' : remaining <= 3 ? 'Due soon' : 'On track';
      const tone = remaining < 0 ? 'danger' : remaining <= 3 ? 'warning' : 'success';
      const canRenew = record.renewalsUsed < data.rules.renewalLimit && remaining >= 0;
      const row = document.createElement('div');
      row.className = 'role-row';
      row.innerHTML = `
        ${bookInfoMarkup(book)}
        <div><span class="pill ${tone}">${state}</span><div class="role-row-meta">Due ${prettyDate(record.dueOn)}</div></div>
        <div class="role-row-meta">Renewals ${record.renewalsUsed} / ${data.rules.renewalLimit}</div>
        <div class="role-row-meta">Estimated fine ${money(record.fineAmount)}</div>
        <div class="role-actions"><button class="btn primary" type="button" data-renew="${record.loanId}" ${canRenew ? '' : 'disabled'}>Renew</button></div>`;
      list.append(row);
    });
    if (!list.children.length) {
      list.innerHTML = '<div class="role-empty">No active loans. Browse the catalog to request a book.</div>';
    }
  };

  const renderActivity = (list, records) => {
    if (!list) return;
    list.replaceChildren();
    records.forEach((record) => {
      const book = findBook(record.bookId);
      if (!book) return;
      const row = document.createElement('div');
      row.className = 'role-row';
      const isReturned = Boolean(record.returnedOn);
      row.innerHTML = `
        ${bookInfoMarkup(book)}
        <div class="role-row-meta">Borrowed ${prettyDate(record.borrowedOn)}</div>
        <div class="role-row-meta">${isReturned ? `Returned ${prettyDate(record.returnedOn)}` : `Due ${prettyDate(record.dueOn)}`}</div>
        <div><span class="pill ${record.status === 'Late' ? 'warning' : 'success'}">${escapeHtml(record.status || 'On loan')}</span></div>
        <div class="role-row-meta">${record.fineAmount && Number(record.fineAmount) > 0 ? `Estimated fine ${money(record.fineAmount)}` : ''}</div>`;
      list.append(row);
    });
    if (!list.children.length) {
      list.innerHTML = '<div class="role-empty">No borrowing history to show yet.</div>';
    }
  };

  const setStats = (overview) => {
    document.querySelectorAll('[data-stat]').forEach((element) => {
      const key = element.dataset.stat;
      if (!(key in overview)) return;
      const target = Number(overview[key]) || 0;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        element.textContent = target;
        return;
      }
      const box = element.closest('.stat-box');
      if (box) box.dataset.inView = 'true';
      let current = 0;
      const duration = 420;
      const startedAt = performance.now();
      const animate = (now) => {
        const progress = Math.min((now - startedAt) / duration, 1);
        current = Math.round(target * (1 - Math.pow(1 - progress, 3)));
        element.textContent = current;
        if (progress < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    });
  };

  const renderActiveLoans = (loans, list) => {
    if (!list) return;
    list.replaceChildren();
    loans.forEach((loan) => {
      const row = document.createElement('div');
      row.className = 'role-row';
      const lateDays = Number(loan.late_days);
      row.innerHTML = `
        <div class="role-row-main">
          <div class="role-row-title">${escapeHtml(loan.title)}</div>
          <div class="role-row-meta">${escapeHtml(loan.full_name)} · ${escapeHtml(loan.email)}</div>
        </div>
        <div class="role-row-meta">Due ${prettyDate(loan.due_on)}${lateDays ? ` · ${lateDays} days overdue · Fine estimate ${money(lateDays * data.rules.fineRatePesos)}` : ''}</div>
        <div class="role-actions"><button class="btn primary" type="button" data-return-loan="${loan.id}">Return book</button></div>`;
      list.append(row);
    });
    if (!loans.length) list.innerHTML = '<div class="role-empty">There are no active loans.</div>';
  };

  const returnLoan = async (loanId, status, refreshLoans) => {
    if (!window.confirm('Mark this book as returned?')) return;
    try {
      await request('return', {
        method: 'POST',
        body: JSON.stringify({ loanId }),
      });
      await refreshLoans();
      setNotice(status, 'Book marked as returned.');
    } catch (error) {
      setNotice(status, error.message, true);
    }
  };

  if (pageName === 'index.html' || pageName === '') {
    const heading = document.querySelector('.dashboard-wrap h1');
    if (heading) heading.textContent = `Welcome back, ${data.profile.name.split(' ')[0]}`;
    const dueSoon = data.borrowed.filter((loan) => {
      const remaining = daysUntil(loan.dueOn);
      return remaining >= 0 && remaining <= 3;
    }).length;
    const overdue = data.borrowed.filter((loan) => daysUntil(loan.dueOn) < 0).length;
    const dashboardCounts = {
      Borrowed: data.borrowed.length,
      'Due soon': dueSoon,
      Overdue: overdue,
      'Fine estimate (₱)': money(data.fineTotal),
    };
    document.querySelectorAll('.stat-box').forEach((box) => {
      const label = box.querySelector('.label')?.textContent.trim();
      const value = box.querySelector('.value');
      if (label in dashboardCounts && value) value.textContent = dashboardCounts[label];
    });
    const strip = document.querySelector('.book-strip');
    if (strip) {
      strip.replaceChildren();
      data.borrowed.slice(0, 4).forEach((record) => {
        const book = findBook(record.bookId);
        if (!book) return;
        const tile = document.createElement('div');
        tile.className = 'book-tile';
        tile.innerHTML = `${coverMarkup(book.title, safeGoogleBooksUrl(book.coverUrl), 'cover')}<div class="meta"><span class="tag">Due in ${Math.max(0, daysUntil(record.dueOn))} days</span><div class="borrowed-title">${escapeHtml(book.title)}</div><div>${escapeHtml(book.author)}</div></div>`;
        strip.append(tile);
      });
      if (!data.borrowed.length) {
        strip.innerHTML = '<div class="catalog-empty">No current loans. Browse books and request a title to get started.</div>';
      }
    }
    renderCatalog(document.querySelector('.catalog-grid'), data.books.slice(0, 4));
  }

  if (pageName === 'browse.html') {
    renderCatalog(document.querySelector('.catalog-grid'), data.books);
    const recent = [...data.borrowed.map((record) => ({ ...record, status: 'On loan' })), ...data.history]
      .sort((left, right) => right.borrowedOn.localeCompare(left.borrowedOn))
      .slice(0, 5);
    renderActivity(document.querySelector('.borrowed-list'), recent);
  }

  if (pageName === 'my-books.html') {
    renderBorrowed(document.querySelector('.borrowed-list'));
    const requestList = document.querySelector('#my-reservations');
    if (requestList) {
      requestList.replaceChildren();
      data.reservations.forEach((reservation) => {
        const row = document.createElement('div');
        row.className = 'role-row';
        row.innerHTML = `
          <div class="role-row-main">
            <div class="role-row-title">${escapeHtml(reservation.title)}</div>
            <div class="role-row-meta">Requested ${prettyDate(reservation.requested_at.slice(0, 10))}</div>
          </div>
          <span class="pill ${reservation.status === 'approved' ? 'success' : 'warning'}">${escapeHtml(reservation.status)}</span>`;
        requestList.append(row);
      });
      if (!requestList.children.length) {
        requestList.innerHTML = '<div class="role-empty">No active book requests.</div>';
      }
    }
    const filterPills = document.querySelectorAll('.greeting-row .filters .pill');
    if (filterPills[0]) filterPills[0].textContent = `All (${data.borrowed.length})`;
    if (filterPills[1]) {
      const dueSoon = data.borrowed.filter((record) => {
        const remaining = daysUntil(record.dueOn);
        return remaining >= 0 && remaining <= 3;
      }).length;
      filterPills[1].textContent = `Due soon (${dueSoon})`;
    }
    document.querySelectorAll('[data-loan-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        const dueSoonOnly = button.dataset.loanFilter === 'due-soon';
        document.querySelectorAll('[data-loan-filter]').forEach((filter) => {
          const active = filter === button;
          filter.classList.toggle('active', active);
          filter.setAttribute('aria-pressed', String(active));
        });
        document.querySelectorAll('.borrowed-list .role-row').forEach((row) => {
          const dueText = row.querySelector('.pill')?.textContent;
          row.hidden = dueSoonOnly && dueText !== 'Due soon';
        });
      });
    });
  }

  if (pageName === 'history.html') {
    renderActivity(document.querySelector('.borrowed-list'), data.history);
  }

  if (pageName === 'profile.html') {
    const nameField = document.querySelector('#profile-name');
    const emailField = document.querySelector('#profile-email');
    const phoneField = document.querySelector('#profile-phone');
    const photoInput = document.querySelector('#profile-photo-input');
    const photoRemove = document.querySelector('#profile-photo-remove');
    const roleLabels = {
      borrower: 'Borrower account',
      librarian: 'Librarian account',
      administrator: 'Administrator account',
    };
    const renderProfile = () => {
      document.querySelector('#profile-display-name').textContent = data.profile.name;
      document.querySelector('#profile-display-email').textContent = data.profile.email;
      document.querySelector('#profile-account-type').textContent = roleLabels[data.role] || 'Library account';
      const initials = data.profile.name.trim().split(/\s+/).slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase()).join('') || 'B';
      document.querySelector('#profile-initials').textContent = initials;
      const image = document.querySelector('#profile-avatar-image');
      image.hidden = !data.profile.photoUrl;
      if (data.profile.photoUrl) image.src = data.profile.photoUrl;
      photoRemove.hidden = !data.profile.photoUrl;
    };
    const setProfileFields = () => {
      nameField.value = data.profile.name;
      emailField.value = data.profile.email;
      phoneField.value = data.profile.phone || '';
    };
    setProfileFields();
    renderProfile();
    if (new URLSearchParams(window.location.search).get('password') === 'changed') {
      setNotice(document.querySelector('#profile-notice'), 'Your password has been changed.');
    }
    document.querySelector('#profile-form')?.addEventListener('reset', () => {
      window.setTimeout(() => {
        setProfileFields();
      });
    });
    document.querySelector('#profile-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const notice = document.querySelector('#profile-notice');
      try {
        const result = await request('profile', {
          method: 'PUT',
          body: JSON.stringify({
            name: nameField.value.trim(),
            email: emailField.value.trim(),
            phone: phoneField.value.trim(),
          }),
        });
        data.profile = result.profile;
        setProfileFields();
        renderProfile();
        setNotice(notice, 'Your profile has been updated.');
      } catch (error) {
        setNotice(notice, error.message, true);
      }
    });

    photoInput?.addEventListener('change', async () => {
      const file = photoInput.files[0];
      if (!file) return;
      const notice = document.querySelector('#profile-photo-notice');
      const formData = new FormData();
      formData.append('photo', file);
      photoInput.disabled = true;
      try {
        const result = await request('profile-photo', { method: 'POST', body: formData });
        data.profile.photoUrl = result.photoUrl;
        renderProfile();
        setNotice(notice, 'Your profile picture has been updated.');
      } catch (error) {
        setNotice(notice, error.message, true);
      } finally {
        photoInput.disabled = false;
        photoInput.value = '';
      }
    });

    photoRemove?.addEventListener('click', async () => {
      photoRemove.disabled = true;
      try {
        await request('profile-photo', { method: 'DELETE' });
        data.profile.photoUrl = '';
        renderProfile();
        setNotice(document.querySelector('#profile-photo-notice'), 'Your profile picture has been removed.');
      } catch (error) {
        setNotice(document.querySelector('#profile-photo-notice'), error.message, true);
      } finally {
        photoRemove.disabled = false;
      }
    });
  }

  if (pageName === 'change-password.html') {
    const form = document.querySelector('#change-password-form');
    form?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const currentPassword = document.querySelector('#current-password');
      const newPassword = document.querySelector('#new-password');
      const confirmPassword = document.querySelector('#confirm-password');
      const notice = document.querySelector('#password-notice');
      if (newPassword.value !== confirmPassword.value) {
        setNotice(notice, 'The new passwords do not match.', true);
        confirmPassword.focus();
        return;
      }
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      try {
        await request('change-password', {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: currentPassword.value,
            newPassword: newPassword.value,
          }),
        });
        window.location.assign('profile.html?password=changed');
      } catch (error) {
        setNotice(notice, error.message, true);
      } finally {
        submit.disabled = false;
      }
    });
  }

  if (librarianPages.includes(pageName)) {
    const loadLibrarianData = async () => {
      const staffData = await request('librarian-data');
      setStats(staffData.overview);
      renderLibrarianCatalog(staffData.books);
      renderLibrarianReservations(staffData.reservations);
      renderActiveLoans(staffData.loans, document.querySelector('#librarian-loans'));
      renderMembers(staffData.members);
      return staffData;
    };

    const renderLibrarianCatalog = (books) => {
      const list = document.querySelector('#librarian-catalog');
      if (!list) return;
      list.replaceChildren();
      books.forEach((book) => {
        const row = document.createElement('div');
        row.className = 'role-row';
        row.innerHTML = `
          <div class="role-row-main">
            <div class="role-row-title">${escapeHtml(book.title)} ${book.archived ? '<span class="pill">Archived</span>' : ''}</div>
            <div class="role-row-meta">${escapeHtml(book.author)} · ${escapeHtml(book.subject)} · ISBN ${escapeHtml(book.isbn || 'not listed')}</div>
            <div class="role-row-meta">${book.available} available of ${book.total} copies</div>
          </div>
          <div class="role-actions">
            ${book.archived ? '' : `<button class="btn" type="button" data-edit-book="${escapeHtml(book.id)}">Edit</button><button class="btn" type="button" data-archive-book="${escapeHtml(book.id)}">Archive</button>`}
          </div>`;
        list.append(row);
      });
      if (!books.length) list.innerHTML = '<div class="role-empty">No catalog records.</div>';
    };

    const renderLibrarianReservations = (reservations) => {
      const list = document.querySelector('#librarian-reservations');
      if (!list) return;
      list.replaceChildren();
      reservations.forEach((reservation) => {
        const row = document.createElement('div');
        row.className = 'role-row';
        row.innerHTML = `
          <div class="role-row-main">
            <div class="role-row-title">${escapeHtml(reservation.title)}</div>
            <div class="role-row-meta">${escapeHtml(reservation.full_name)} · ${escapeHtml(reservation.email)} · ${prettyDate(reservation.requested_at.slice(0, 10))}</div>
          </div>
          <div class="role-actions">
            <span class="pill ${reservation.status === 'approved' ? 'success' : 'warning'}">${escapeHtml(reservation.status)}</span>
            ${reservation.status === 'pending' ? `<button class="btn primary" type="button" data-reservation="${reservation.id}" data-decision="approved">Approve</button><button class="btn" type="button" data-reservation="${reservation.id}" data-decision="rejected">Reject</button>` : ''}
            ${reservation.status === 'approved' ? `<button class="btn primary" type="button" data-issue="${reservation.id}">Issue book</button>` : ''}
          </div>`;
        list.append(row);
      });
      if (!reservations.length) list.innerHTML = '<div class="role-empty">No pending or approved reservation requests.</div>';
    };

    const renderMembers = (members) => {
      const list = document.querySelector('#librarian-members');
      if (!list) return;
      list.replaceChildren();
      members.forEach((member) => {
        const row = document.createElement('div');
        row.className = 'role-row';
        row.innerHTML = `
          <div class="role-row-main">
            <div class="role-row-title">${escapeHtml(member.full_name)}</div>
            <div class="role-row-meta">${escapeHtml(member.email)}</div>
          </div>
          <span class="pill ${Number(member.is_active) ? 'success' : 'danger'}">${Number(member.is_active) ? 'Active' : 'Inactive'}</span>`;
        list.append(row);
      });
      if (!members.length) list.innerHTML = '<div class="role-empty">No borrower accounts yet.</div>';
    };

    const form = document.querySelector('#book-form');
    const notice = document.querySelector('#book-form-notice');
    const yearInput = document.querySelector('#book-year');
    const googleLookupForm = document.querySelector('#google-book-lookup');
    const googleLookupStatus = document.querySelector('#google-book-lookup-status');
    const googleLookupResults = document.querySelector('#google-book-lookup-results');
    const coverUrlInput = document.querySelector('#book-cover-url');
    const coverPreview = document.querySelector('#book-cover-preview');
    const coverEmpty = document.querySelector('#book-cover-empty');
    let googleLookupItems = [];
    let googleLookupController;
    let googleLookupSequence = 0;
    const setBookCover = (value) => {
      const coverUrl = safeGoogleBooksUrl(value);
      coverUrlInput.value = coverUrl;
      if (coverUrl) {
        coverPreview.src = coverUrl;
      } else {
        coverPreview.removeAttribute('src');
      }
      coverPreview.alt = coverUrl
        ? `Cover of ${document.querySelector('#book-title').value || 'book'}`
        : '';
      coverPreview.hidden = !coverUrl;
      coverEmpty.hidden = Boolean(coverUrl);
    };
    if (yearInput) yearInput.value = new Date().getFullYear();
    if (form) {
      form.addEventListener('reset', () => {
        window.setTimeout(() => {
          document.querySelector('#book-id').value = '';
          form.querySelector('[type="submit"]').textContent = 'Save book';
          setBookCover('');
          if (notice) notice.hidden = true;
        });
      });
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const bookId = document.querySelector('#book-id').value;
        const body = {
          id: bookId,
          title: document.querySelector('#book-title').value.trim(),
          author: document.querySelector('#book-author').value.trim(),
          subject: document.querySelector('#book-subject').value.trim(),
          category: document.querySelector('#book-category').value.trim(),
          isbn: document.querySelector('#book-isbn').value.trim(),
          coverUrl: coverUrlInput.value,
          year: Number(document.querySelector('#book-year').value),
          total: Number(document.querySelector('#book-total').value),
        };
        try {
          await request('catalog-save', {
            method: bookId ? 'PUT' : 'POST',
            body: JSON.stringify(body),
          });
          form.reset();
          await loadLibrarianData();
          setNotice(notice, 'Catalog record saved.');
        } catch (error) {
          setNotice(notice, error.message, true);
        }
      });
    }

    googleLookupForm?.addEventListener('input', () => {
      googleLookupSequence += 1;
      googleLookupController?.abort();
      googleLookupItems = [];
      googleLookupResults.replaceChildren();
      googleLookupStatus.hidden = true;
    });
    googleLookupForm?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const query = document.querySelector('#google-book-query').value.trim();
      const submit = googleLookupForm.querySelector('[type="submit"]');
      if (query.length < 2) {
        setNotice(googleLookupStatus, 'Enter at least 2 characters to search Google Books.', true);
        return;
      }

      submit.disabled = true;
      googleLookupController?.abort();
      googleLookupController = new AbortController();
      const sequence = ++googleLookupSequence;
      googleLookupResults.replaceChildren();
      setNotice(googleLookupStatus, 'Searching Google Books...');
      try {
        const items = await searchGoogleBooks(query, googleLookupController.signal);
        if (sequence !== googleLookupSequence) return;
        googleLookupItems = items;
        renderGoogleBooks(googleLookupResults, googleLookupItems, true);
        setNotice(
          googleLookupStatus,
          googleLookupItems.length
            ? 'Choose a result to copy its details into the catalog form.'
            : 'No Google Books results found.'
        );
      } catch (error) {
        if (error.name === 'AbortError' || sequence !== googleLookupSequence) return;
        googleLookupItems = [];
        setNotice(googleLookupStatus, `Google Books search failed: ${error.message}`, true);
      } finally {
        submit.disabled = false;
      }
    });
    googleLookupResults?.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest('[data-google-book-select]');
      if (!button || !form) return;
      const index = Number(button.dataset.googleBookSelect);
      const item = Number.isInteger(index) ? googleLookupItems[index] : null;
      if (!item) return;

      const info = googleBookInfo(item);
      const category = Array.isArray(info.categories) && info.categories.length
        ? info.categories[0]
        : '';
      const yearMatch = /^\d{4}/.exec(info.publishedDate || '');
      const year = yearMatch ? Number(yearMatch[0]) : 0;
      document.querySelector('#book-title').value = (info.title || '').slice(0, 200);
      document.querySelector('#book-author').value = (
        Array.isArray(info.authors) && info.authors.length ? info.authors.join(', ') : ''
      ).slice(0, 200);
      document.querySelector('#book-subject').value = (category || 'General').slice(0, 100);
      document.querySelector('#book-category').value = (category || 'General').slice(0, 100);
      document.querySelector('#book-isbn').value = googleBookIsbn(info).slice(0, 20);
      setBookCover(info.imageLinks?.thumbnail || '');
      yearInput.value = year >= 1000 && year <= 2100 ? String(year) : '';
      setNotice(googleLookupStatus, 'Details copied. Verify them and set the total copies before saving.');
      document.querySelector('#book-title').focus();
    });

    let staffData;
    try {
      staffData = await loadLibrarianData();
    } catch (error) {
      showPageError(error.message);
      return;
    }

    const sendRemindersButton = document.querySelector('#send-reminders');
    const reminderStatus = document.querySelector('#reminder-status');
    const returnStatus = document.querySelector('#return-status');
    sendRemindersButton?.addEventListener('click', async () => {
      sendRemindersButton.disabled = true;
      const originalLabel = sendRemindersButton.textContent;
      sendRemindersButton.textContent = 'Sending reminders...';
      try {
        const result = await request('send-reminders', {
          method: 'POST',
          body: '{}',
        });
        const sent = Number(result.sent) || 0;
        const failed = Number(result.failed) || 0;
        if (failed > 0) {
          setNotice(
            reminderStatus,
            sent > 0
              ? `Sent ${sent} email reminder${sent === 1 ? '' : 's'}; ${failed} failed.`
              : `No email reminders were sent; ${failed} failed.`,
            true
          );
        } else if (sent > 0) {
          setNotice(reminderStatus, `Successfully sent ${sent} email reminder${sent === 1 ? '' : 's'}.`);
        } else {
          setNotice(reminderStatus, 'No reminders were sent. There are no active loans due within the next two days.');
        }
      } catch (error) {
        setNotice(reminderStatus, error.message, true);
      } finally {
        sendRemindersButton.disabled = false;
        sendRemindersButton.textContent = originalLabel;
      }
    });

    document.addEventListener('click', async (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const editButton = target.closest('[data-edit-book]');
      if (editButton) {
        const book = findBook(editButton.dataset.editBook, staffData.books);
        if (!book) return;
        document.querySelector('#book-id').value = book.id;
        document.querySelector('#book-title').value = book.title;
        document.querySelector('#book-author').value = book.author;
        document.querySelector('#book-subject').value = book.subject;
        document.querySelector('#book-category').value = book.category;
        document.querySelector('#book-isbn').value = book.isbn;
        setBookCover(book.coverUrl);
        document.querySelector('#book-year').value = book.year;
        document.querySelector('#book-total').value = book.total;
        form.querySelector('[type="submit"]').textContent = 'Update book';
        form.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const archiveButton = target.closest('[data-archive-book]');
      if (archiveButton && window.confirm('Archive this book from the borrower catalog?')) {
        try {
          await request('catalog-archive', {
            method: 'POST',
            body: JSON.stringify({ bookId: archiveButton.dataset.archiveBook }),
          });
          staffData = await loadLibrarianData();
        } catch (error) {
          showPageError(error.message);
        }
        return;
      }
      const decisionButton = target.closest('[data-reservation]');
      if (decisionButton) {
        try {
          await request('reservation-decision', {
            method: 'POST',
            body: JSON.stringify({
              reservationId: Number(decisionButton.dataset.reservation),
              decision: decisionButton.dataset.decision,
            }),
          });
          staffData = await loadLibrarianData();
        } catch (error) {
          showPageError(error.message);
        }
        return;
      }
      const issueButton = target.closest('[data-issue]');
      if (issueButton) {
        try {
          await request('issue', {
            method: 'POST',
            body: JSON.stringify({ reservationId: Number(issueButton.dataset.issue) }),
          });
          staffData = await loadLibrarianData();
        } catch (error) {
          showPageError(error.message);
        }
        return;
      }
      const returnButton = target.closest('[data-return-loan]');
      if (returnButton) {
        await returnLoan(
          Number(returnButton.dataset.returnLoan),
          returnStatus,
          async () => {
            staffData = await loadLibrarianData();
          }
        );
      }
    });
  }

  if (administratorPages.includes(pageName)) {
    const renderAdminUsers = (users) => {
      const list = document.querySelector('#administrator-users');
      if (!list) return;
      list.replaceChildren();
      users.forEach((user) => {
        const row = document.createElement('div');
        row.className = 'role-row';
        row.dataset.userId = user.id;
        row.innerHTML = `
          <div class="role-row-main">
            <div class="role-row-title">${escapeHtml(user.full_name)}</div>
            <div class="role-row-meta">${escapeHtml(user.email)} · Joined ${prettyDate(user.created_at.slice(0, 10))}</div>
          </div>
          <div class="role-user-controls">
            <select aria-label="Role for ${escapeHtml(user.email)}" data-user-role>
              <option value="borrower" ${user.role === 'borrower' ? 'selected' : ''}>Borrower</option>
              <option value="librarian" ${user.role === 'librarian' ? 'selected' : ''}>Librarian</option>
              <option value="administrator" ${user.role === 'administrator' ? 'selected' : ''}>Administrator</option>
            </select>
            <select aria-label="Status for ${escapeHtml(user.email)}" data-user-status>
              <option value="active" ${Number(user.is_active) ? 'selected' : ''}>Active</option>
              <option value="inactive" ${Number(user.is_active) ? '' : 'selected'}>Inactive</option>
            </select>
            <button class="btn" type="button" data-save-user>Save</button>
          </div>`;
        list.append(row);
      });
      if (!users.length) list.innerHTML = '<div class="role-empty">No user accounts.</div>';
    };

    const loadAdminData = async () => {
      const adminData = await request('admin-data');
      setStats(adminData.overview);
      const estimatedFines = document.querySelector('#estimated-fines');
      if (estimatedFines) estimatedFines.textContent = money(adminData.estimatedFinesPesos);
      const loanPeriod = document.querySelector('#rule-loan-period');
      if (loanPeriod) loanPeriod.value = adminData.rules.loanPeriodDays;
      const maxLoans = document.querySelector('#rule-max-loans');
      if (maxLoans) maxLoans.value = adminData.rules.maxActiveLoans;
      const renewalLimit = document.querySelector('#rule-renewal-limit');
      if (renewalLimit) renewalLimit.value = adminData.rules.renewalLimit;
      const fineRate = document.querySelector('#rule-fine-rate');
      if (fineRate) fineRate.value = adminData.rules.fineRatePesos;
      renderAdminUsers(adminData.users);
      return adminData;
    };

    try {
      await loadAdminData();
    } catch (error) {
      showPageError(error.message);
      return;
    }

    if (pageName === 'administrator.html') {
      const loansList = document.querySelector('#administrator-loans');
      const returnStatus = document.querySelector('#admin-return-status');
      const loadAdminLoans = async () => {
        const staffData = await request('librarian-data');
        renderActiveLoans(staffData.loans, loansList);
      };
      try {
        await loadAdminLoans();
      } catch (error) {
        showPageError(error.message);
        return;
      }
      loansList?.addEventListener('click', async (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const returnButton = target.closest('[data-return-loan]');
        if (!returnButton) return;
        await returnLoan(
          Number(returnButton.dataset.returnLoan),
          returnStatus,
          async () => {
            await loadAdminData();
            await loadAdminLoans();
          }
        );
      });
    }

    document.querySelector('#rules-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const notice = document.querySelector('#rules-notice');
      try {
        await request('rules', {
          method: 'PUT',
          body: JSON.stringify({
            loanPeriodDays: Number(document.querySelector('#rule-loan-period').value),
            maxActiveLoans: Number(document.querySelector('#rule-max-loans').value),
            renewalLimit: Number(document.querySelector('#rule-renewal-limit').value),
            fineRatePesos: Number(document.querySelector('#rule-fine-rate').value),
          }),
        });
        setNotice(notice, 'Library rules saved.');
      } catch (error) {
        setNotice(notice, error.message, true);
      }
    });

    document.querySelector('#staff-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const notice = document.querySelector('#staff-notice');
      try {
        await request('staff-create', {
          method: 'POST',
          body: JSON.stringify({
            name: document.querySelector('#staff-name').value.trim(),
            email: document.querySelector('#staff-email').value.trim(),
            password: document.querySelector('#staff-password').value,
            role: document.querySelector('#staff-role').value,
          }),
        });
        form.reset();
        await loadAdminData();
        setNotice(notice, 'Staff account created.');
      } catch (error) {
        setNotice(notice, error.message, true);
      }
    });

    document.addEventListener('click', async (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const saveButton = target.closest('[data-save-user]');
      if (!saveButton) return;
      const row = saveButton.closest('[data-user-id]');
      try {
        await request('user-update', {
          method: 'PUT',
          body: JSON.stringify({
            userId: Number(row.dataset.userId),
            role: row.querySelector('[data-user-role]').value,
            isActive: row.querySelector('[data-user-status]').value === 'active',
          }),
        });
        await loadAdminData();
        showPageError('User account updated.');
        document.querySelector('#page-error').classList.remove('notice-error');
      } catch (error) {
        showPageError(error.message);
        document.querySelector('#page-error')?.classList.add('notice-error');
      }
    });
  }

  if (pageName === 'my-books.html') {
    document.addEventListener('click', async (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const renewButton = target.closest('[data-renew]');
      if (!renewButton) return;
      try {
        await request('renew', {
          method: 'POST',
          body: JSON.stringify({ loanId: Number(renewButton.dataset.renew) }),
        });
        window.location.reload();
      } catch (error) {
        showPageError(error.message);
      }
    });
  }

  if (pageName === 'index.html' || pageName === '' || pageName === 'browse.html') {
    document.addEventListener('click', async (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const requestButton = target.closest('[data-request]');
      if (requestButton) {
        try {
          await request('request', {
            method: 'POST',
            body: JSON.stringify({ bookId: requestButton.dataset.request }),
          });
          window.location.assign('my-books.html');
        } catch (error) {
          showPageError(error.message);
        }
        return;
      }
      if (target.closest('.dashboard-wrap .greeting-row .btn.primary')) {
        window.location.assign('browse.html');
      }
    });
  }

  document.querySelectorAll('.search-bar:not(.google-lookup)').forEach((bar) => {
    const input = bar.querySelector('.search-box');
    const catalogGrid = document.querySelector('.catalog-grid');
    if (!input || !catalogGrid) return;
    input.value = '';
    input.placeholder = 'Search title, author, subject, or ISBN';
    const filterBooks = () => {
      const query = input.value.trim().toLowerCase();
      const selectedCategory = document.querySelector('#category-filter')?.value || '';
      const selectedYear = Number(document.querySelector('#year-filter')?.value || 0);
      const matches = data.books.filter((book) => {
        const searchable = `${book.title} ${book.author} ${book.subject} ${book.category} ${book.isbn}`.toLowerCase();
        return searchable.includes(query)
          && (!selectedCategory || book.category === selectedCategory)
          && (!selectedYear || book.year >= selectedYear);
      });
      renderCatalog(catalogGrid, pageName === 'index.html' ? matches.slice(0, 4) : matches);
      const liveRegion = document.querySelector('#dynamic-status');
      if (liveRegion) liveRegion.textContent = `${matches.length} book${matches.length === 1 ? '' : 's'} found.`;
    };
    const googleSection = document.querySelector('#google-books-section');
    const googleStatus = document.querySelector('#google-books-status');
    const googleResults = document.querySelector('#google-books-results');
    const googleSearchButton = document.querySelector('#google-books-search');
    const hasGoogleBooksSearch = Boolean(googleSection && googleStatus && googleResults);
    let googleSearchController;
    let googleSearchSequence = 0;
    const runGoogleBooksSearch = async (value) => {
      if (!hasGoogleBooksSearch) return;
      const query = value.trim();
      if (query.length < 2) {
        googleSearchSequence += 1;
        googleSearchController?.abort();
        googleResults.replaceChildren();
        googleSection.hidden = !query;
        if (query) {
          setNotice(googleStatus, 'Enter at least 2 characters to search Google Books.');
        } else {
          googleStatus.hidden = true;
        }
        return;
      }

      googleSearchController?.abort();
      googleSearchController = new AbortController();
      const sequence = ++googleSearchSequence;
      googleSection.hidden = false;
      googleResults.replaceChildren();
      setNotice(googleStatus, 'Searching Google Books...');
      if (googleSearchButton) googleSearchButton.disabled = true;
      try {
        const items = await searchGoogleBooks(query, googleSearchController.signal);
        if (sequence !== googleSearchSequence) return;
        const catalog = items.length
          ? await request('catalog-import-google', {
            method: 'POST',
            body: JSON.stringify({ books: items.map(googleBookCatalogDetails) }),
            signal: googleSearchController.signal,
          })
          : { books: data.books, matches: {} };
        if (sequence !== googleSearchSequence) return;
        data.books = catalog.books;
        filterBooks();
        renderGoogleBooks(googleResults, items, false, data.books, catalog.matches);
        setNotice(
          googleStatus,
          items.length
            ? 'Google Books results are now in the BookNest catalog. New titles start with one copy; a librarian must approve each request.'
            : 'No Google Books results found.'
        );
      } catch (error) {
        if (error.name === 'AbortError' || sequence !== googleSearchSequence) return;
        googleResults.replaceChildren();
        setNotice(googleStatus, `Google Books search or catalog import failed: ${error.message}`, true);
      } finally {
        if (googleSearchButton) googleSearchButton.disabled = false;
      }
    };
    input.addEventListener('input', () => {
      filterBooks();
      if (!hasGoogleBooksSearch) return;
      const query = input.value.trim();
      googleSearchSequence += 1;
      googleSearchController?.abort();
      googleResults.replaceChildren();
      googleSection.hidden = !query;
      if (!query) {
        googleStatus.hidden = true;
      } else if (query.length < 2) {
        setNotice(googleStatus, 'Enter at least 2 characters to search Google Books.');
      } else {
        setNotice(googleStatus, 'Click Search Google Books to search external listings.');
      }
    });
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      bar.requestSubmit();
    });
    bar.addEventListener('submit', (event) => {
      event.preventDefault();
      filterBooks();
      if (hasGoogleBooksSearch) runGoogleBooksSearch(input.value);
    });
    bar.querySelectorAll('select').forEach((select) => select.addEventListener('change', filterBooks));
  });
});