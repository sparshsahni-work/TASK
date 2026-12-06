import 'dotenv/config';
import mongoose from 'mongoose';
import { seedDemoData } from '../services/demoSeed.js';

const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/voiceguard';
try {
  await mongoose.connect(uri);
  const result = await seedDemoData();
  console.log(JSON.stringify(result));
} catch (error) {
  console.error('Demo seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
