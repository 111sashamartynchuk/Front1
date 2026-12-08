import { useState, useEffect } from 'react';
import WeatherCard from './WeatherCard';
import './App.css';

export default function App() {
  const [darkTheme, setDarkTheme] = useState(false);
  const [cityInput, setCityInput] = useState('Kyiv');
  const [cityTitle, setCityTitle] = useState('Київ, Україна');
  const [coords, setCoords] = useState({ lat: 50.45, lon: 30.52 });
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function getJson(url, timeoutMs = 7000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`Помилка сервера: ${res.status}`);
      }
      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  async function loadForecast(lat, lon, label, timeoutMs = 7000) {
    setLoading(true);
    setError('');
    setCoords({ lat, lon });
    setCityTitle(label);

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
      const data = await getJson(url, timeoutMs);

      const formattedDays = data.daily.time.map((date, index) => ({
        date,
        maxTemp: data.daily.temperature_2m_max[index],
        minTemp: data.daily.temperature_2m_min[index],
        code: data.daily.weathercode[index],
      }));

      setDays(formattedDays);
    } catch (err) {
      if (err.name === 'AbortError') {
        setError('Час очікування відповіді вичерпано (таймаут).');
      } else {
        setError(err.message || 'Не вдалося отримати дані про погоду.');
      }
      setDays([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    const query = cityInput.trim();
    if (!query || loading) return;

    setLoading(true);
    setError('');

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        query
      )}&count=1&language=uk`;
      const geoData = await getJson(geoUrl);

      if (!geoData.results || geoData.results.length === 0) {
        throw new Error(`Місто "${query}" не знайдено.`);
      }

      const { latitude, longitude, name, country } = geoData.results[0];
      await loadForecast(
        latitude,
        longitude,
        country ? `${name}, ${country}` : name
      );
    } catch (err) {
      setError(err.name === 'AbortError' ? 'Таймаут запиту.' : err.message);
      setLoading(false);
    }
  }

  function handleGeo() {
    if (loading) return;

    if (!navigator.geolocation) {
      setError('Браузер не підтримує Geolocation API.');
      return;
    }

    setLoading(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setCityInput('');
        loadForecast(lat, lon, `Моя локація (${lat}, ${lon})`);
      },
      () => {
        setError('Не вдалося отримати доступ до геолокації.');
        setLoading(false);
      }
    );
  }

  function handleTimeoutDemo() {
    if (loading) return;
    loadForecast(coords.lat, coords.lon, cityTitle, 1);
  }

  useEffect(() => {
    loadForecast(50.45, 30.52, 'Київ, Україна');
  }, []);

  return (
    <div className={darkTheme ? 'wrap dark' : 'wrap'}>
      <header className="top-bar">
        <div className="logo">
          To Do<span>.</span>
        </div>
        <button
          type="button"
          className="ghost-btn"
          onClick={() => setDarkTheme(!darkTheme)}
        >
          {darkTheme ? '☀️ Світла тема' : '🌙 Темна тема'}
        </button>
      </header>

      <main className="content">
        <div className="card">
          <h1>Погода для планування дня</h1>
          <p className="muted">
            Локація: <strong>{cityTitle}</strong>
          </p>

          <form className="search-row" onSubmit={handleSearch}>
            <input
              type="text"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="Введіть місто (наприклад, Lviv)..."
              disabled={loading}
            />
            <button type="submit" className="main-btn" disabled={loading}>
              {loading ? 'Завантаження...' : 'Показати'}
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={handleGeo}
              disabled={loading}
            >
              📍 Моя локація
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={handleTimeoutDemo}
              disabled={loading}
            >
              ⏱️ Тест таймауту
            </button>
          </form>

          {error && (
            <div
              className="error-msg"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span>{error}</span>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => loadForecast(coords.lat, coords.lon, cityTitle)}
              >
                Повторити запит
              </button>
            </div>
          )}

          {loading ? (
            <div className="loading-box">Завантаження даних із сервера...</div>
          ) : (
            <div className="days-grid">
              {days.map((item) => (
                <WeatherCard key={item.date} {...item} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
