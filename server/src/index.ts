import { loadConfig } from './config.js';
import { createApp } from './app.js';
import { log } from './lib/log.js';

const config = loadConfig();
const { httpServer, close } = createApp(config);

httpServer.listen(config.port, () => {
  log('server listening', { port: config.port, origins: config.clientOrigins, static: config.staticDir ?? null });
});

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    close().finally(() => process.exit(0));
  });
}
