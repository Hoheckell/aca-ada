// PM2 process definition for production.
// cwd points at the "current" symlink; Node resolves it on each (re)start,
// so `pm2 reload acacada` always runs the newest release.
const APP_DIR = '/var/www/acacada.gygaweb.com.br';

module.exports = {
  apps: [
    {
      name: 'acacada',
      cwd: `${APP_DIR}/current`,
      script: 'server.ts',
      interpreter: 'node',
      exec_mode: 'fork',
      instances: 1,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
