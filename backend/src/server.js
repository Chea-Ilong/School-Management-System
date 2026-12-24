
import app from './app.js';
import { env } from './shared/config/env.js';

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend running on http://localhost:${env.port}`);
});
