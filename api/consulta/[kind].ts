import express from 'express';
import { registerQueries } from '../../consultas.js';

const app = express();
app.use(express.json({ limit: '4kb' }));
registerQueries(app);
export default app;
