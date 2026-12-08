import { useState, useEffect } from 'react';
import './App.css';

const API_URL = '/api';

export default function App() {
  const [darkTheme, setDarkTheme] = useState(false);
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Перевірка збереженої сесії при завантаженні сторінки
  useEffect(() => {
    const token = localStorage.getItem('todo_token');
    if (!token) return;

    fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem('todo_token'));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? 'login' : 'register';
      const res = await fetch(`${API_URL}/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: login.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Помилка авторизації');
      }

      localStorage.setItem('todo_token', data.token);
      setUser(data.user);
      setMessage(data.message);
      setLogin('');
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    const token = localStorage.getItem('todo_token');
    if (token) {
      await fetch(`${API_URL}/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
      localStorage.removeItem('todo_token');
    }
    setUser(null);
    setMessage('Ви вийшли з акаунту.');
  }

  return (
    <div className={darkTheme ? 'wrap dark' : 'wrap'}>
      <header className="top-bar">
        <div className="logo">
          To Do<span>.</span>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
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
        </div>
      </header>

      <main className="content" style={{ maxWidth: '520px' }}>
        <div className="card">
          {user ? (
            <div>
              <h1>Вітаємо, {user}!</h1>
              <p className="muted">
                Ви успішно авторизовані через Node.js + Express сервер. Сесія
                збережена за токеном.
              </p>
              {message && (
                <p style={{ color: 'var(--purple)', fontWeight: 600 }}>
                  {message}
                </p>
              )}
              <button
                type="button"
                className="main-btn"
                style={{ marginTop: '16px' }}
                onClick={handleLogout}
              >
                Завершити сесію
              </button>
            </div>
          ) : (
            <div>
              <h1>{mode === 'login' ? 'Вхід в акаунт' : 'Реєстрація'}</h1>
              <p className="muted">
                Тестовий акаунт: <strong>admin / 1234</strong>
              </p>

              <div className="search-row">
                <button
                  type="button"
                  className={mode === 'login' ? 'main-btn' : 'ghost-btn'}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                >
                  Увійти
                </button>
                <button
                  type="button"
                  className={mode === 'register' ? 'main-btn' : 'ghost-btn'}
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                >
                  Реєстрація
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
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
                {error && <div className="error-msg">{error}</div>}
                <button type="submit" className="main-btn" disabled={loading}>
                  {loading
                    ? 'Зачекайте...'
                    : mode === 'login'
                    ? 'Увійти'
                    : 'Створити акаунт'}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
