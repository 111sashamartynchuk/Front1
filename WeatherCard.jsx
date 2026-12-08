const WEATHER_DESCRIPTIONS = {
  0: { text: 'Ясно', icon: '☀️' },
  1: { text: 'Переважно ясно', icon: '🌤️' },
  2: { text: 'Мінлива хмарність', icon: '⛅' },
  3: { text: 'Хмарно', icon: '☁️' },
  45: { text: 'Туман', icon: '🌫️' },
  51: { text: 'Мряка', icon: '🌦️' },
  61: { text: 'Дощ', icon: '🌧️' },
  71: { text: 'Сніг', icon: '❄️' },
  95: { text: 'Гроза', icon: '⛈️' },
};

export default function WeatherCard({ date, maxTemp, minTemp, code }) {
  const weather = WEATHER_DESCRIPTIONS[code] || { text: 'Змінна погода', icon: '🌡️' };

  const shortDate = new Date(date).toLocaleDateString('uk-UA', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="day-card">
      <div className="day-date">{shortDate}</div>
      <div className="day-icon">{weather.icon}</div>
      <div className="day-temps">
        <strong>{Math.round(maxTemp)}°</strong>
        <span>{Math.round(minTemp)}°</span>
      </div>
      <div className="day-text">{weather.text}</div>
    </div>
  );
}