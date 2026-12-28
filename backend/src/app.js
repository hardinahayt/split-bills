import express from 'express';
import { requireAuth } from './middleware/requireAuth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { groupsRouter } from './routes/groups.js';
import { usersRouter } from './routes/users.js';

// Express 5 passes errors thrown in async handlers to errorHandler by itself,
// so the routes don't need try/catch.
export const app = express();

app.use(express.json());
app.use('/auth', authRouter);
app.use('/users', requireAuth, usersRouter);
app.use('/groups', requireAuth, groupsRouter);
app.use(notFound);
app.use(errorHandler);
