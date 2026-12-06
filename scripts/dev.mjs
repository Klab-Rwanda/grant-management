import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const backendDir = path.resolve(rootDir, '..', 'grant-management-bn');
const backendPort = Number(process.env.BACKEND_PORT || 3000);
const emailPort = Number(process.env.EMAIL_SERVER_PORT || 3001);

function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

async function isEmailServerRunning(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/email/status`, {
      signal: AbortSignal.timeout(1000),
    });
    if (!response.ok) return false;
    const status = await response.json();
    return status.serverUp === true;
  } catch {
    return false;
  }
}

async function isBackendServerRunning(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/`, {
      signal: AbortSignal.timeout(1000),
    });
    return response.ok && (await response.text()).includes('GrantManagement API is running');
  } catch {
    return false;
  }
}

if (!Number.isInteger(backendPort) || backendPort < 1 || backendPort > 65535) {
  console.error(`[Backend] Invalid BACKEND_PORT: ${process.env.BACKEND_PORT}`);
  process.exit(1);
}

if (!Number.isInteger(emailPort) || emailPort < 1 || emailPort > 65535) {
  console.error(`[EmailServer] Invalid EMAIL_SERVER_PORT: ${process.env.EMAIL_SERVER_PORT}`);
  process.exit(1);
}

let emailProc = null;
let backendProc = null;
if (await isPortInUse(backendPort)) {
  if (await isBackendServerRunning(backendPort)) {
    console.log(`[Backend] Reusing the existing API on port ${backendPort}`);
  } else {
    console.error(
      `[Backend] Port ${backendPort} is already in use by another service. ` +
      'Set BACKEND_PORT to a free port and restart.'
    );
  }
} else {
  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  backendProc = spawn(npmBin, ['run', 'dev'], {
    cwd: backendDir,
    stdio: 'inherit',
    env: { ...process.env, PORT: String(backendPort) },
    shell: process.platform === 'win32',
  });
  backendProc.on('error', (error) => {
    console.error(`[Backend] Could not start: ${error.message}`);
  });
}

if (await isPortInUse(emailPort)) {
  if (await isEmailServerRunning(emailPort)) {
    console.log(`[EmailServer] Reusing the existing service on port ${emailPort}`);
  } else {
    console.error(
      `[EmailServer] Port ${emailPort} is already in use by another service. ` +
      'Set EMAIL_SERVER_PORT to a free port and restart.'
    );
  }
} else {
  emailProc = spawn(process.execPath, [path.join(__dirname, 'emailServer.mjs')], {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, EMAIL_SERVER_PORT: String(emailPort) },
  });
  emailProc.on('error', (error) => {
    console.error(`[EmailServer] Could not start: ${error.message}`);
  });
}

const viteBin = path.join(rootDir, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite');
const viteProc = spawn(viteBin, [], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

function shutdown(code = 0) {
  if (backendProc && !backendProc.killed) backendProc.kill();
  if (emailProc && !emailProc.killed) emailProc.kill();
  if (!viteProc.killed) viteProc.kill();
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

emailProc?.on('exit', (code) => {
  if (code && code !== 0) console.error(`[EmailServer] exited with code ${code}`);
});

backendProc?.on('exit', (code) => {
  if (code && code !== 0) console.error(`[Backend] exited with code ${code}`);
});

viteProc.on('error', (error) => {
  console.error(`[Vite] Could not start: ${error.message}`);
  shutdown(1);
});
viteProc.on('exit', (code) => {
  shutdown(code ?? 0);
});
