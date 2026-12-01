import { closeMongo, connectMongo } from './db/mongo.mjs';
import { createApiServer } from './app.mjs';
import { validateConfig } from './config.mjs';

validateConfig();
const connection = await connectMongo();
const server = createApiServer({ connection });
// Scheduled refresh cannot activate changed knowledge before independent review exists.
const port = Number(process.env.PORT || 3000);

server.requestTimeout = 15000;
server.listen(port, '0.0.0.0', () => console.info(`TRAIL API listening on ${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await new Promise((resolve) => server.close(resolve));
    await server.authService.waitForEmailJobs();
    await closeMongo(connection);
    process.exit(0);
  });
}
