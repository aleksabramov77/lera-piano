// Запускает Vite на первом свободном порту начиная с 5000 (не 3000) и не открывает браузер.
// На macOS порт 5000 обычно занят AirPlay, поэтому занятость проверяется и на всех адресах, и на 127.0.0.1.
import { spawn } from 'node:child_process';
import net from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const canListen = (port, host) =>
  new Promise((done) => {
    const srv = net.createServer();
    srv.once('error', () => done(false));
    srv.once('listening', () => srv.close(() => done(true)));
    srv.listen(port, host);
  });
const isFree = async (port) => (await canListen(port, undefined)) && (await canListen(port, '127.0.0.1'));

let port = Number(process.env.PORT) || 5000;
while (!(await isFree(port))) port++;
const vite = resolve(root, 'node_modules/.bin/vite');
const child = spawn(vite, ['--port', String(port), '--strictPort', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 0));
