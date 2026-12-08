import { useState, useEffect } from 'react';
import WeatherCard from './WeatherCard';
import './App.css';

const API_URL = '/api';

const STATUS_META = {
  planned: { label: 'Заплановано', next: 'progress' },
  progress: { label: 'У роботі', next: 'done' },
  done: { label: 'Виконано', next: 'planned' },
};

export default function App() {
  const [darkTheme, setDarkTheme] = useState(false);
  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks' | 'stats' | 'weather' | 'about'

  // --- Авторизація (ЛР №5) ---
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // --- Задачі (ЛР №3 + ЛР №6 REST API) ---
  const [tasks, setTasks] = useState([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskStatus, setTaskStatus] = useState('planned');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tasksError, setTasksError] = useState('');

  // --- Погода (ЛР №4 Open-Meteo) ---
  const [cityInput, setCityInput] = useState('Kyiv');
  const [cityTitle, setCityTitle] = useState('Київ, Україна');
  const [coords, setCoords] = useState({ lat: 50.45, lon: 30.52 });
  const [days, setDays] = useState([]);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  function getAuthHeaders() {
    const token = localStorage.getItem('todo_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  // Перевірка збереженої сесії
  useEffect(() => {
    const token = localStorage.getItem('todo_token');
    if (!token) return;

    fetch(`${API_URL}/me`, { headers: getAuthHeaders() })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem('todo_token'));
  }, []);

  // Завантаження задач із REST API після входу
  useEffect(() => {
    if (!user) return;
    fetch(`${API_URL}/tasks`, { headers: getAuthHeaders() })
      .then((res) =>
        res.ok ? res.json() : Promise.reject('Помилка завантаження задач')
      )
      .then((data) => setTasks(data))
      .catch((err) => setTasksError(String(err)));
  }, [user]);

  // Завантаження погоди при відкритті вкладки
  useEffect(() => {
    if (activeTab === 'weather' && days.length === 0) {
      loadForecast(50.45, 30.52, 'Київ, Україна');
    }
  }, [activeTab]);

  // --- Авторизація ---
  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? 'login' : 'register';
      const res = await fetch(`${API_URL}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: login.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Помилка авторизації');

      localStorage.setItem('todo_token', data.token);
      setUser(data.user);
      setLogin('');
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch(`${API_URL}/logout`, {
      method: 'POST',
      headers: getAuthHeaders(),
    }).catch(() => {});
    localStorage.removeItem('todo_token');
    setUser(null);
    setTasks([]);
    setActiveTab('tasks');
  }

  // --- REST API задач (CRUD) ---
  async function handleAddTask(e) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setTasksError('');

    try {
      const res = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: taskTitle.trim(),
          status: taskStatus,
          deadline: taskDeadline,
        }),
      });
      const created = await res.json();
      if (!res.ok) throw new Error(created.error || 'Не вдалося додати задачу');

      setTasks([created, ...tasks]);
      setTaskTitle('');
      setTaskDeadline('');
    } catch (err) {
      setTasksError(err.message);
    }
  }

  async function handleToggleStatus(task) {
    const nextStatus = (STATUS_META[task.status] || STATUS_META.planned).next;
    try {
      const res = await fetch(`${API_URL}/tasks/${task.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.error);

      setTasks(tasks.map((t) => (t.id === task.id ? updated : t)));
    } catch (err) {
      setTasksError(err.message);
    }
  }

  async function handleDeleteTask(id) {
    try {
      const res = await fetch(`${API_URL}/tasks/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Не вдалося видалити задачу');

      setTasks(tasks.filter((t) => t.id !== id));
    } catch (err) {
      setTasksError(err.message);
    }
  }

  // --- Погода ---
  async function getJson(url, timeoutMs = 7000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`Помилка сервера: ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  async function loadForecast(lat, lon, label, timeoutMs = 7000) {
    setWeatherLoading(true);
    setWeatherError('');
    setCoords({ lat, lon });
    setCityTitle(label);

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
      const data = await getJson(url, timeoutMs);
      setDays(
        data.daily.time.map((date, i) => ({
          date,
          maxTemp: data.daily.temperature_2m_max[i],
          minTemp: data.daily.temperature_2m_min[i],
          code: data.daily.weathercode[i],
        }))
      );
    } catch (err) {
      setWeatherError(
        err.name === 'AbortError'
          ? 'Час очікування відповіді вичерпано (таймаут).'
          : err.message
      );
      setDays([]);
    } finally {
      setWeatherLoading(false);
    }
  }

  async function handleCitySearch(e) {
    e.preventDefault();
    const q = cityInput.trim();
    if (!q || weatherLoading) return;
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const geo = await getJson(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          q
        )}&count=1&language=uk`
      );
      if (!geo.results?.length) throw new Error(`Місто "${q}" не знайдено.`);
      const { latitude, longitude, name, country } = geo.results[0];
      await loadForecast(
        latitude,
        longitude,
        country ? `${name}, ${country}` : name
      );
    } catch (err) {
      setWeatherError(err.message);
      setWeatherLoading(false);
    }
  }

  function handleGeo() {
    if (!navigator.geolocation) {
      setWeatherError('Браузер не підтримує Geolocation API.');
      return;
    }
    setWeatherLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setCityInput('');
        loadForecast(lat, lon, `Моя локація (${lat}, ${lon})`);
      },
      () => {
        setWeatherError('Доступ до геолокації відхилено.');
        setWeatherLoading(false);
      }
    );
  }

  // Підрахунки для задач та статистики
  const filteredTasks = tasks.filter((t) => {
    const matchText = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchText && matchStatus;
  });

  const plannedCount = tasks.filter((t) => t.status === 'planned').length;
  const progressCount = tasks.filter((t) => t.status === 'progress').length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const completionPct = tasks.length
    ? Math.round((doneCount / tasks.length) * 100)
    : 0;

  return (
    <div className={darkTheme ? 'wrap dark' : 'wrap'}>
      <header className="top-bar" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div className="logo">
          To Do<span>.</span>
        </div>

        <nav
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          {user && (
            <>
              <button
                type="button"
                className={activeTab === 'tasks' ? 'main-btn' : 'ghost-btn'}
                onClick={() => setActiveTab('tasks')}
              >
                Задачі ({tasks.length})
              </button>
              <button
                type="button"
                className={activeTab === 'stats' ? 'main-btn' : 'ghost-btn'}
                onClick={() => setActiveTab('stats')}
              >
                Статистика
              </button>
              <button
                type="button"
                className={activeTab === 'weather' ? 'main-btn' : 'ghost-btn'}
                onClick={() => setActiveTab('weather')}
              >
                Погода
              </button>
              <button
                type="button"
                className={activeTab === 'about' ? 'main-btn' : 'ghost-btn'}
                onClick={() => setActiveTab('about')}
              >
                Про сервіс
              </button>
            </>
          )}
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setDarkTheme(!darkTheme)}
          >
            {darkTheme ? '☀️ Світла' : '🌙 Темна'}
          </button>
          {user && (
            <button type="button" className="ghost-btn" onClick={handleLogout}>
              Вийти ({user})
            </button>
          )}
        </nav>
      </header>

      <main className="content">
        {!user ? (
          <div className="card" style={{ maxWidth: '480px', margin: '0 auto' }}>
            <h1>{authMode === 'login' ? 'Вхід в акаунт' : 'Реєстрація'}</h1>
            <p className="muted">
              Тестовий акаунт: <strong>admin / 1234</strong>
            </p>
            <div className="search-row">
              <button
                type="button"
                className={authMode === 'login' ? 'main-btn' : 'ghost-btn'}
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
              >
                Увійти
              </button>
              <button
                type="button"
                className={authMode === 'register' ? 'main-btn' : 'ghost-btn'}
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
              >
                Реєстрація
              </button>
            </div>
            <form
              onSubmit={handleAuthSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <input
                type="text"
                placeholder="Логін (від 3 символів)"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                required
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                }}
              />
              <input
                type="password"
                placeholder="Пароль (від 4 символів)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                }}
              />
              {authError && <div className="error-msg">{authError}</div>}
              <button type="submit" className="main-btn" disabled={authLoading}>
                {authLoading
                  ? 'Зачекайте...'
                  : authMode === 'login'
                  ? 'Увійти'
                  : 'Створити акаунт'}
              </button>
            </form>
          </div>
        ) : activeTab === 'tasks' ? (
          <div className="card">
            <h1>Список задач (REST API)</h1>
            <p className="muted">
              Усього: <strong>{tasks.length}</strong> · Виконано:{' '}
              <strong>{doneCount}</strong> · Активні:{' '}
              <strong>{tasks.length - doneCount}</strong>
            </p>

            <form className="search-row" onSubmit={handleAddTask}>
              <input
                type="text"
                placeholder="Нова задача..."
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                required
              />
              <select
                value={taskStatus}
                onChange={(e) => setTaskStatus(e.target.value)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                }}
              >
                <option value="planned">Заплановано</option>
                <option value="progress">У роботі</option>
                <option value="done">Виконано</option>
              </select>
              <input
                type="date"
                value={taskDeadline}
                onChange={(e) => setTaskDeadline(e.target.value)}
                style={{ maxWidth: '170px' }}
              />
              <button type="submit" className="main-btn">
                + Додати
              </button>
            </form>

            <div className="search-row">
              <input
                type="search"
                placeholder="Пошук задач..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text)',
                }}
              >
                <option value="all">Усі статуси</option>
                <option value="planned">Заплановано</option>
                <option value="progress">У роботі</option>
                <option value="done">Виконано</option>
              </select>
            </div>

            {tasksError && <div className="error-msg">{tasksError}</div>}

            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              {filteredTasks.length === 0 ? (
                <p className="muted">Задач не знайдено.</p>
              ) : (
                filteredTasks.map((task) => {
                  const meta = STATUS_META[task.status] || STATUS_META.planned;
                  return (
                    <div
                      key={task.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            textDecoration:
                              task.status === 'done' ? 'line-through' : 'none',
                            opacity: task.status === 'done' ? 0.65 : 1,
                          }}
                        >
                          {task.title}
                        </strong>
                        <div className="day-date" style={{ marginTop: '4px' }}>
                          {task.deadline ? `Дедлайн: ${task.deadline} · ` : ''}
                          Автор: {task.owner}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => handleToggleStatus(task)}
                        >
                          {meta.label}
                        </button>
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => handleDeleteTask(task.id)}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : activeTab === 'stats' ? (
          <div className="card">
            <h1>Статистика продуктивності</h1>
            <p className="muted">Зведення за поточними задачами з REST API</p>

            <div className="days-grid" style={{ marginBottom: '20px' }}>
              <div className="day-card">
                <div className="day-date">Усього задач</div>
                <strong style={{ fontSize: '1.8rem' }}>{tasks.length}</strong>
              </div>
              <div className="day-card">
                <div className="day-date">Заплановано</div>
                <strong style={{ fontSize: '1.8rem' }}>{plannedCount}</strong>
              </div>
              <div className="day-card">
                <div className="day-date">У роботі</div>
                <strong style={{ fontSize: '1.8rem' }}>{progressCount}</strong>
              </div>
              <div className="day-card">
                <div className="day-date">Виконано</div>
                <strong style={{ fontSize: '1.8rem', color: 'var(--purple)' }}>
                  {doneCount}
                </strong>
              </div>
            </div>

            <div style={{ marginBottom: '8px', fontWeight: 600 }}>
              Прогрес виконання: {completionPct}%
            </div>
            <div
              style={{
                height: '14px',
                borderRadius: '999px',
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${completionPct}%`,
                  height: '100%',
                  background:
                    'linear-gradient(135deg, var(--purple), var(--pink))',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        ) : activeTab === 'weather' ? (
          <div className="card">
            <h1>Погода для планування дня</h1>
            <p className="muted">
              Локація: <strong>{cityTitle}</strong>
            </p>
            <form className="search-row" onSubmit={handleCitySearch}>
              <input
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Введіть місто (наприклад, Lviv)..."
                disabled={weatherLoading}
              />
              <button
                type="submit"
                className="main-btn"
                disabled={weatherLoading}
              >
                {weatherLoading ? 'Завантаження...' : 'Показати'}
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={handleGeo}
                disabled={weatherLoading}
              >
                📍 Моя локація
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() =>
                  loadForecast(coords.lat, coords.lon, cityTitle, 1)
                }
                disabled={weatherLoading}
              >
                ⏱️ Тест таймауту
              </button>
            </form>

            {weatherError && (
              <div
                className="error-msg"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <span>{weatherError}</span>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() =>
                    loadForecast(coords.lat, coords.lon, cityTitle)
                  }
                >
                  Повторити
                </button>
              </div>
            )}

            {weatherLoading ? (
              <div className="loading-box">
                Завантаження даних із сервера...
              </div>
            ) : (
              <div className="days-grid">
                {days.map((item) => (
                  <WeatherCard key={item.date} {...item} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="card">
            <h1>Про сервіс To Do.</h1>
            <p className="muted">
              Навчальний full-stack вебдодаток для планування завдань (ЛР №1–6).
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                lineHeight: 1.6,
              }}
            >
              <p>
                <strong>Фронтенд:</strong> React (Vite), адаптивний CSS3 зі
                світлою пастельною та темною темами.
              </p>
              <p>
                <strong>Бекенд:</strong> Node.js + Express із токен-авторизацією
                (<code>/api/login</code>, <code>/api/register</code>) та REST
                API для задач (<code>GET</code>, <code>POST</code>,{' '}
                <code>PATCH</code>, <code>DELETE</code>).
              </p>
              <p>
                <strong>Зовнішні API:</strong> Open-Meteo API + Geolocation API
                із захистом від зависання запитів через{' '}
                <code>AbortController</code>.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
