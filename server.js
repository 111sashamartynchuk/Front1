import express from 'express';
import cors from 'cors';
import crypto from 'crypto';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Тимчасова база користувачів та активних сесій (токенів)
const users = {
  admin: '1234',
  student: 'todo2026',
};
const sessions = {}; // { token: username }

// Реєстрація
app.post('/api/register', (req, res) => {
  const { login, password } = req.body;

  if (!login || !password || login.length < 3 || password.length < 4) {
    return res.status(400).json({
      error: 'Логін має бути від 3 символів, а пароль — від 4.',
    });
  }

  if (users[login]) {
    return res.status(409).json({ error: `Користувач "${login}" вже існує.` });
  }

  users[login] = password;
  const token = crypto.randomBytes(16).toString('hex');
  sessions[token] = login;

  res.status(201).json({ user: login, token, message: 'Реєстрація успішна!' });
});

// Вхід
app.post('/api/login', (req, res) => {
  const { login, password } = req.body;

  if (!users[login] || users[login] !== password) {
    return res.status(401).json({
      error: 'Невірний логін або пароль. Спробуйте: admin / 1234',
    });
  }

  const token = crypto.randomBytes(16).toString('hex');
  sessions[token] = login;

  res.json({ user: login, token, message: 'Вхід успішний!' });
});

// Перевірка поточної сесії
app.get('/api/me', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = token ? sessions[token] : null;

  if (!user) {
    return res.status(401).json({ error: 'Сесія недійсна або завершена.' });
  }

  res.json({ user });
});

// Вихід
app.post('/api/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token) delete sessions[token];
  res.json({ message: 'Ви вийшли з акаунту.' });
});

app.listen(PORT, () => {
  console.log(`Auth server running on http://localhost:${PORT}`);
});