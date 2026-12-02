import { spawn } from 'node:child_process';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const serverProc = spawn(npmCmd, ['--prefix', 'server', 'run', 'dev'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

const clientProc = spawn(npmCmd, ['--prefix', 'client', 'run', 'dev'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

const shutdown = (signal) => {
  if (!serverProc.killed) serverProc.kill(signal);
  if (!clientProc.killed) clientProc.kill(signal);
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

serverProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`Backend dev server exited with code ${code}`);
    if (!clientProc.killed) clientProc.kill('SIGTERM');
    process.exit(code);
  }
});

clientProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`Frontend dev server exited with code ${code}`);
    if (!serverProc.killed) serverProc.kill('SIGTERM');
    process.exit(code);
  }
});
