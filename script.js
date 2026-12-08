// =========================================================
// 1. СПІЛЬНА СЕСІЯ КОРИСТУВАЧА (працює на всіх сторінках)
// =========================================================
const DEFAULT_USERS = {
  admin: '1234',
  student: 'todo2026',
};

const USERS = JSON.parse(localStorage.getItem('todo_users')) || {
  ...DEFAULT_USERS,
};

function getCurrentUser() {
  return localStorage.getItem('todo_current_user') || 'Мартинчук Олександра';
}

function updateUserBadge() {
  const userPill = document.querySelector('.user-pill');
  if (userPill) {
    userPill.textContent = `👤 ${getCurrentUser()}`;
  }
}

updateUserBadge();

// =========================================================
// 2. ЛОГІКА АВТОРИЗАЦІЇ ТА РЕЄСТРАЦІЇ (сторінка login.html)
// =========================================================
const authForm = document.getElementById('auth-form');

if (authForm) {
  const loginInput = document.getElementById('user-login');
  const passInput = document.getElementById('user-pass');
  const loginHint = document.getElementById('login-hint');
  const statusMessage = document.getElementById('status-message');
  const authBtn = document.getElementById('auth-btn');
  const authMode = document.getElementById('auth-mode');
  const authTitle = document.getElementById('auth-title');

  authForm.addEventListener('submit', (e) => e.preventDefault());

  function showMessage(text, isError = false) {
    if (!statusMessage) return;
    statusMessage.textContent = text;
    statusMessage.style.color = isError ? '#e11d48' : 'var(--purple, #a855f7)';
  }

  if (loginInput && loginHint) {
    loginInput.addEventListener('blur', () => {
      const value = loginInput.value.trim();

      if (value.length === 0) {
        loginHint.textContent = 'Поле логіну не може бути порожнім.';
        loginHint.style.color = '#e11d48';
      } else if (value.length < 3 || !/^[a-zA-Z0-9_]+$/.test(value)) {
        loginHint.textContent =
          'Логін має містити від 3 символів (латиниця, цифри, _).';
        loginHint.style.color = '#e11d48';
      } else {
        loginHint.textContent = 'Формат логіну коректний ✓';
        loginHint.style.color = 'var(--purple, #a855f7)';
      }
    });
  }

  function handleLogin() {
    const login = loginInput.value.trim();
    const pass = passInput.value;

    if (!login || !pass) {
      showMessage('Будь ласка, заповніть логін і пароль.', true);
      return;
    }

    if (USERS[login] && USERS[login] === pass) {
      localStorage.setItem('todo_current_user', login);
      updateUserBadge();
      showMessage(`Вітаємо, ${login}! Вхід успі успішний ✓`);
    } else {
      showMessage('Невірний логін або пароль. Спробуйте: admin / 1234', true);
    }
  }

  function handleRegister() {
    const login = loginInput.value.trim();
    const pass = passInput.value;

    if (login.length < 3 || !/^[a-zA-Z0-9_]+$/.test(login)) {
      showMessage(
        'Логін має містити від 3 символів (латиниця, цифри, _).',
        true
      );
      return;
    }

    if (pass.length < 4) {
      showMessage('Пароль має містити щонайменше 4 символи.', true);
      return;
    }

    if (USERS[login]) {
      showMessage(`Користувач "${login}" вже існує.`, true);
      return;
    }

    USERS[login] = pass;
    localStorage.setItem('todo_users', JSON.stringify(USERS));
    localStorage.setItem('todo_current_user', login);
    updateUserBadge();
    showMessage(
      `Акаунт "${login}" створено та активовано! Перейдіть на сторінку «Задачі».`
    );
  }

  let currentHandler = handleLogin;
  if (authBtn) {
    authBtn.addEventListener('click', currentHandler);
  }

  const MODE_CONFIG = {
    login: {
      handler: handleLogin,
      title: 'Вхід в акаунт',
      btnText: 'Увійти',
    },
    register: {
      handler: handleRegister,
      title: 'Реєстрація нового акаунту',
      btnText: 'Зареєструватися',
    },
  };

  if (authMode) {
    authMode.addEventListener('change', (event) => {
      const selected = MODE_CONFIG[event.target.value];
      if (!selected) return;

      authBtn.removeEventListener('click', currentHandler);
      currentHandler = selected.handler;
      authBtn.addEventListener('click', currentHandler);

      if (authTitle) authTitle.textContent = selected.title;
      if (authBtn) authBtn.textContent = selected.btnText;
      if (statusMessage) statusMessage.textContent = '';
    });
  }
}

// =========================================================
// 3. ЗАДАЧІ, СТАТУСИ, СОРТУВАННЯ ДЕДЛАЙНІВ І ПАГІНАЦІЯ
// =========================================================
const taskTableBody = document.querySelector('.task-table tbody');
const taskForm = document.querySelector('#new-task-form form');

if (taskTableBody && taskForm) {
  const DEFAULT_TASKS = [
    { id: 1, title: 'Підготувати структуру сайту', status: 'progress', rawDate: '2026-06-18', deadline: '18 чер 2026', owner: 'Мартинчук Олександра' },
    { id: 2, title: 'Узгодити технічне завдання', status: 'planned', rawDate: '2026-06-19', deadline: '19 чер 2026', owner: 'Андрій Бондар' },
    { id: 3, title: 'Зібрати матеріали для сторінок', status: 'progress', rawDate: '2026-06-20', deadline: '20 чер 2026', owner: 'Мартинчук Олександра' },
    { id: 4, title: 'Перевірити адаптивність', status: 'planned', rawDate: '2026-06-22', deadline: '22 чер 2026', owner: 'Марія Шевченко' },
    { id: 5, title: 'Оновити опис сервісу', status: 'done', rawDate: '2026-06-15', deadline: '15 чер 2026', owner: 'Андрій Бондар' },
    { id: 6, title: 'Створити початковий макет', status: 'done', rawDate: '2026-06-14', deadline: '14 чер 2026', owner: 'Мартинчук Олександра' },
    { id: 7, title: 'Налаштувати валідацію форм у JS', status: 'progress', rawDate: '2026-06-24', deadline: '24 чер 2026', owner: 'Мартинчук Олександра' },
    { id: 8, title: 'Протестувати перемикання тем', status: 'done', rawDate: '2026-06-25', deadline: '25 чер 2026', owner: 'Марія Шевченко' },
  ];

  let tasks = JSON.parse(localStorage.getItem('todo_tasks_v2')) || [...DEFAULT_TASKS];
  let searchQuery = '';
  let statusFilter = 'all';
  let sortMode = 'deadline'; // 'deadline' | 'title'
  let activeTab = 'all'; // 'all' | 'mine' | 'done'
  let currentPage = 1;
  const PAGE_SIZE = 5;

  const STATUS_META = {
    planned: { label: 'Заплановано', cls: 'status-planned', next: 'progress' },
    progress: { label: 'У роботі', cls: 'status-progress', next: 'done' },
    done: { label: 'Виконано', cls: 'status-done', next: 'planned' },
  };

  function saveTasks() {
    localStorage.setItem('todo_tasks_v2', JSON.stringify(tasks));
  }

  function formatDateUa(isoDate) {
    if (!isoDate) return 'Без дедлайну';
    const months = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
    const [y, m, d] = isoDate.split('-');
    if (!y || !m || !d) return isoDate;
    return `${Number(d)} ${months[Number(m) - 1]} ${y}`;
  }

  function updateCounters() {
    const currentUser = getCurrentUser();
    const total = tasks.length;
    const mine = tasks.filter((t) => t.owner === currentUser).length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const active = tasks.filter((t) => t.status !== 'done').length;

    // Оновлюємо вкладки
    const tabItems = document.querySelectorAll('.tabs-list li');
    if (tabItems.length >= 3) {
      tabItems[0].innerHTML = `Усі задачі <span>${total}</span>`;
      tabItems[1].innerHTML = `Мої <span>${mine}</span>`;
      tabItems[2].innerHTML = `Завершені <span>${done}</span>`;
    }

    // Оновлюємо верхні KPI-картки
    const kpiValues = document.querySelectorAll('.kpi-grid .kpi-value');
    if (kpiValues.length >= 3) {
      kpiValues[0].textContent = total;
      kpiValues[1].textContent = active;
      kpiValues[2].textContent = done;
    }
  }

  function getProcessedTasks() {
    const currentUser = getCurrentUser();

    const filtered = tasks.filter((t) => {
      const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'mine' && t.owner === currentUser) ||
        (activeTab === 'done' && t.status === 'done');

      return matchesSearch && matchesStatus && matchesTab;
    });

    // Сортування за дедлайном або за назвою
    return filtered.sort((a, b) => {
      if (sortMode === 'title') {
        return a.title.localeCompare(b.title, 'uk');
      }
      const dateA = a.rawDate || '9999-12-31';
      const dateB = b.rawDate || '9999-12-31';
      return dateA.localeCompare(dateB);
    });
  }

  function renderTasks() {
    updateCounters();
    const processed = getProcessedTasks();
    const totalPages = Math.max(1, Math.ceil(processed.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = processed.slice(start, start + PAGE_SIZE);

    if (pageItems.length === 0) {
      taskTableBody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; padding: 20px; opacity: 0.75;">
            За обраними фільтрами задач не знайдено.
          </td>
        </tr>
      `;
    } else {
      taskTableBody.innerHTML = pageItems
        .map((t) => {
          const meta = STATUS_META[t.status] || STATUS_META.planned;
          return `
            <tr>
              <td class="task-title">${t.title}</td>
              <td>
                <button
                  type="button"
                  class="status ${meta.cls}"
                  data-toggle-id="${t.id}"
                  title="Натисніть, щоб змінити статус"
                  style="border: none; cursor: pointer; font: inherit;"
                >
                  ${meta.label}
                </button>
              </td>
              <td>${t.deadline}</td>
              <td>${t.owner}</td>
            </tr>
          `;
        })
        .join('');
    }

    const footerNote = document.querySelector('.table-footer .kpi-note');
    if (footerNote) {
      footerNote.textContent = `Показано ${pageItems.length} із ${processed.length} задач (стор. ${currentPage} з ${totalPages})`;
    }

    const paginationBox = document.querySelector('.pagination');
    if (paginationBox) {
      let buttonsHtml = `<button type="button" class="page-btn" data-page="prev" ${currentPage === 1 ? 'disabled' : ''}>Назад</button>`;
      for (let p = 1; p <= totalPages; p++) {
        buttonsHtml += `<button type="button" class="page-btn ${p === currentPage ? 'active' : ''}" data-page="${p}">${p}</button>`;
      }
      buttonsHtml += `<button type="button" class="page-btn" data-page="next" ${currentPage === totalPages ? 'disabled' : ''}>Далі</button>`;
      paginationBox.innerHTML = buttonsHtml;
    }
  }

  // Клік по статусу в таблиці -> змінює статус задачі по колу
  taskTableBody.addEventListener('click', (e) => {
    const statusBtn = e.target.closest('[data-toggle-id]');
    if (!statusBtn) return;

    const id = Number(statusBtn.dataset.toggleId);
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    const currentMeta = STATUS_META[task.status] || STATUS_META.planned;
    task.status = currentMeta.next;
    saveTasks();
    renderTasks();
  });

  // Додавання нової задачі через форму
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const titleInput = document.getElementById('task-name');
    const statusSelect = document.getElementById('task-status');
    const dateInput = document.getElementById('task-date');

    const title = titleInput ? titleInput.value.trim() : '';
    if (!title) return;

    const rawDate = dateInput ? dateInput.value : '';
    tasks.unshift({
      id: Date.now(),
      title,
      status: statusSelect ? statusSelect.value : 'planned',
      rawDate,
      deadline: formatDateUa(rawDate),
      owner: getCurrentUser(),
    });

    saveTasks();
    currentPage = 1;
    renderTasks();
    taskForm.reset();
  });

  // Пошук
  const searchInput = document.querySelector('.search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      currentPage = 1;
      renderTasks();
    });
  }

  // Обидва селекти у .toolbar-filters: [0] — статус, [1] — сортування за дедлайном/назвою
  const filterSelects = document.querySelectorAll('.toolbar-filters select');
  if (filterSelects[0]) {
    filterSelects[0].addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'У роботі') statusFilter = 'progress';
      else if (val === 'Заплановано') statusFilter = 'planned';
      else if (val === 'Виконано') statusFilter = 'done';
      else statusFilter = 'all';

      currentPage = 1;
      renderTasks();
    });
  }

  if (filterSelects[1]) {
    filterSelects[1].addEventListener('change', (e) => {
      sortMode = e.target.value.includes('назвою') ? 'title' : 'deadline';
      currentPage = 1;
      renderTasks();
    });
  }

  // Перемикання вкладок (Усі задачі / Мої / Завершені)
  const tabsList = document.querySelector('.tabs-list');
  if (tabsList) {
    const tabModes = ['all', 'mine', 'done'];
    const tabItems = tabsList.querySelectorAll('li');
    tabItems.forEach((li, index) => {
      li.style.cursor = 'pointer';
      li.addEventListener('click', () => {
        tabItems.forEach((item) => item.classList.remove('active-tab'));
        li.classList.add('active-tab');
        activeTab = tabModes[index] || 'all';
        currentPage = 1;
        renderTasks();
      });
    });
  }

  // Пагінація
  const paginationBox = document.querySelector('.pagination');
  if (paginationBox) {
    paginationBox.addEventListener('click', (e) => {
      const btn = e.target.closest('.page-btn');
      if (!btn || btn.disabled) return;

      const processed = getProcessedTasks();
      const totalPages = Math.max(1, Math.ceil(processed.length / PAGE_SIZE));
      const target = btn.dataset.page;

      if (target === 'prev' && currentPage > 1) currentPage--;
      else if (target === 'next' && currentPage < totalPages) currentPage++;
      else if (!isNaN(Number(target))) currentPage = Number(target);

      renderTasks();
    });
  }

  renderTasks();
}