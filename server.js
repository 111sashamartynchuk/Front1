import express from 'express';
import cors from 'cors';
import crypto from 'crypto';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// 1. АВТОРИЗАЦІЯ (ЛР №5)
const users = {
  admin: '1234',
  student: 'todo2026',
};
const sessions = {};

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const user = token ? sessions[token] : null;
  if (!user) {
    return res.status(401).json({ error: 'Потрібна авторизація.' });
  }
  req.user = user;
  next();
}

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

app.get('/api/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token) delete sessions[token];
  res.json({ message: 'Ви вийшли з акаунту.' });
});

// 2. REST API ЗАДАЧ — CRUD
let nextId = 4;
let tasks = [
  {
    id: 1,
    title: 'Підготувати презентацію проєкту To Do.',
    status: 'progress',
    deadline: '2026-12-09',
    owner: 'admin',
  },
  {
    id: 2,
    title: 'Перевірити REST API (GET, POST, PATCH, DELETE)',
    status: 'planned',
    deadline: '2026-12-09',
    owner: 'admin',
  },
  {
    id: 3,
    title: 'Підключити віджет погоди Open-Meteo',
    status: 'done',
    deadline: '2026-12-08',
    owner: 'student',
  },
];

app.get('/api/tasks', authMiddleware, (req, res) => {
  res.json(tasks);
});

app.post('/api/tasks', authMiddleware, (req, res) => {
  const { title, status = 'planned', deadline = '' } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Назва задачі обов’язкова.' });
  }

  const newTask = {
    id: nextId++,
    title: title.trim(),
    status,
    deadline,
    owner: req.user,
  };

  tasks.unshift(newTask);
  res.status(201).json(newTask);
});

app.patch('/api/tasks/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) return res.status(404).json({ error: 'Задачу не знайдено.' });

  if (req.body.status) task.status = req.body.status;
  if (req.body.title) task.title = req.body.title.trim();
  if (req.body.deadline !== undefined) task.deadline = req.body.deadline;

  res.json(task);
});

app.delete('/api/tasks/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1)
    return res.status(404).json({ error: 'Задачу не знайдено.' });

  tasks.splice(index, 1);
  res.json({ deletedId: id });
});

app.listen(PORT, () => {
  console.log(`To Do API server running on http://localhost:${PORT}`);
});
