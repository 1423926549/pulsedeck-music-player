import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import './build-electron.mjs';

const DEV_URL = 'http://localhost:5173';

function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error('Timed out waiting for Vite dev server'));
        } else {
          setTimeout(check, 300);
        }
      });
    };
    check();
  });
}

await waitForServer(DEV_URL);

const electronBin = path.resolve(
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'electron.cmd' : 'electron'
);

const child = spawn(electronBin, ['.'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    VITE_DEV_SERVER_URL: DEV_URL,
  },
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
