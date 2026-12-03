import { closeMongo, connectMongo } from './db/mongo.mjs';
import { createApiServer } from './app.mjs';
import { LOCAL_ACCEPTANCE_TARGET, validateConfig } from './config.mjs';
import { pathToFileURL } from 'node:url';

// Starts the validated API; injectable boundaries let tests verify binding without a socket or database.
export async function startServer({ config = process.env, connect = connectMongo, createServer = createApiServer, runtimeProcess = process, logger = console } = {}) {
  validateConfig(config);
  // Do not let later environment changes enable providers, seeding or fallback for this acceptance process.
  const acceptance = config.MONGODB_TARGET === LOCAL_ACCEPTANCE_TARGET.name;
  const runtimeConfig = acceptance ? Object.freeze({ ...config }) : config;
  const connection = await connect({ config: runtimeConfig, logger });
  const server = createServer({ connection, config: runtimeConfig, aiConfig: runtimeConfig, logger });
  const port = Number(runtimeConfig.PORT || 3000);
  const host = acceptance ? LOCAL_ACCEPTANCE_TARGET.apiHost : '0.0.0.0';

  server.requestTimeout = 15000;
  server.listen(port, host, () => logger.info(`TRAIL API listening on ${port}`));

  for (const signal of ['SIGINT', 'SIGTERM']) {
    runtimeProcess.on(signal, async () => {
      await new Promise((resolve) => server.close(resolve));
      await server.authService.waitForEmailJobs();
      await closeMongo(connection);
      runtimeProcess.exit(0);
    });
  }
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await startServer();
