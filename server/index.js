import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;

const messagesPath = path.join(__dirname, 'data', 'messages.json');
const clientDistPath = path.resolve(__dirname, '..', 'client', 'dist');

app.get('/api/messages', (_req, res) => {
  try {
    const raw = fs.readFileSync(messagesPath, 'utf8');
    const messages = JSON.parse(raw);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load messages' });
  }
});

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
