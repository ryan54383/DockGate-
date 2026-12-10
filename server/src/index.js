import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';
import { ensureKeystoneRoster } from './services/keystoneBootstrap.js';

async function start() {
  await connectDB();
  console.log('Connected to MongoDB');
  await ensureKeystoneRoster();
  console.log('Keystone Cargo roster ready (2 supervisors, 20 guards)');

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`DockGate API listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    console.log('Shutting down DockGate API...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start DockGate API:', err);
  process.exit(1);
});
