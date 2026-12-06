import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import apiRouter from './routes/api.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { seedDemoData } from './services/demoSeed.js';
import Conversation from './models/Conversation.js';
import Incident from './models/Incident.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/voiceguard';
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(currentDir, '../../public');

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/conversations/analyze', rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: true, legacyHeaders: false }));
app.use('/api', apiRouter);

// In the container, Express serves the compiled React app and API from one port.
app.use(express.static(staticDir));
app.get('*', (_req, res, next) => {
  if (_req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(staticDir, 'index.html'), (error) => error && next());
});
app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10_000 });
  // Wait for unique/index constraints to exist before accepting writes.
  await Promise.all([Conversation.init(), Incident.init()]);
  console.log('[voiceguard] MongoDB connected and indexes ready');
  if (process.env.SEED_DEMO_DATA === 'true') {
    const result = await seedDemoData();
    if (result.seeded) console.log(`[voiceguard] inserted ${result.count} demo conversations`);
  }
  app.listen(port, '0.0.0.0', () => console.log(`[voiceguard] listening on ${port}`));
}

start().catch((error) => {
  console.error('[voiceguard] startup failed:', error.message);
  process.exit(1);
});
