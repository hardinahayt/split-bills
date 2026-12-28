import { app } from './app.js';
import { config } from './config.js';

// Starts the server. app.js is separate so the tests can use the app on their own port.
app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API running on http://localhost:${config.port}`);
});
