import express from 'express';
import { requireAuth } from './middleware/requireAuth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './routes/auth.js';
import { groupsRouter } from './routes/groups.js';
import { usersRouter } from './routes/users.js';

// Express 5 passes errors thrown in async handlers to errorHandler by itself,
// so the routes don't need try/catch.
export const app = express();

// Order matters here. A request goes through these from top to bottom.
app.use(express.json());
app.use('/auth', authRouter);
// requireAuth runs first, so nobody gets past this point without logging in.
app.use('/users', requireAuth, usersRouter);
app.use('/groups', requireAuth, groupsRouter);
// We only reach these two if no route above matched, or if something threw an error.
app.use(notFound);
app.use(errorHandler);
