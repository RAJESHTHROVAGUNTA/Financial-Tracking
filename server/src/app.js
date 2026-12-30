import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errors.js';
import { createApiRouter } from './routes/index.js';

const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));

/** Builds the app without listening on a port, so tests can use it directly. */
export function createApp(options) {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // The chart library positions elements with inline style attributes.
          'style-src': ["'self'", "'unsafe-inline'"],
          // Would force HTTPS for assets and break running the build on plain http://localhost.
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());
  app.use('/api', createApiRouter(options), notFound);

  // After `npm run build`, one server delivers both the API and the React app.
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.use('/assets', notFound); // A missing script must not be answered with index.html.
    app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: clientDist }));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
