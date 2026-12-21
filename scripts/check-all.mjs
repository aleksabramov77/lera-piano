// Собранный site/ раздаётся локально, и по нему прогоняются все проверки (headless Chromium, без окон).
// Запуск: pnpm check. Нужны PW_CORE (путь к playwright-core) и PW_EXEC (браузер), см. README.
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const isFree = (port) =>
  new Promise((done) => {
    const srv = net.createServer();
    srv.once('error', () => done(false));
    srv.once('listening', () => srv.close(() => done(true)));
    srv.listen(port, '127.0.0.1');
  });
let port = 5070;
while (!(await isFree(port))) port++;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: resolve(root, 'site'), stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const results = {};
for (const name of ['check-site', 'check-features', 'check-fill', 'check-scroll', 'check-persist', 'check-wait', 'check-sound']) {
  const run = spawnSync('node', [resolve(root, 'scripts', `${name}.cjs`), `http://127.0.0.1:${port}/`], { stdio: 'inherit' });
  results[name] = run.status;
}
server.kill();
console.log(results);
process.exit(Object.values(results).every((code) => code === 0) ? 0 : 1);
