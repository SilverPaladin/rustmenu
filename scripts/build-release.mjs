import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const executableName = isWindows ? 'rustmenu.exe' : 'rustmenu';
const zipName = isWindows ? 'rustmenu-windows-x64.zip' : `rustmenu-${process.platform}-${process.arch}.zip`;

function run(command, args) {
    const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' });

    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
}

function copyFile(source, destination) {
    mkdirSync(path.dirname(destination), { recursive: true });
    copyFileSync(source, destination);
}

function quotePowerShell(value) {
    return value.replaceAll("'", "''");
}

if (isWindows) {
    run('cmd.exe', ['/d', '/s', '/c', 'npm run build']);
} else {
    run('npm', ['run', 'build']);
}
run('cargo', ['build', '--release']);

const releaseBinary = path.join(root, 'target', 'release', executableName);
if (!existsSync(releaseBinary)) {
    throw new Error(`Release binary was not found at ${releaseBinary}`);
}

const staging = path.join(root, 'target', 'release-package');
rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

copyFile(releaseBinary, path.join(staging, executableName));
cpSync(path.join(root, 'public', 'build'), path.join(staging, 'public', 'build'), { recursive: true });

const favicon = path.join(root, 'public', 'favicon.ico');
if (existsSync(favicon)) copyFile(favicon, path.join(staging, 'public', 'favicon.ico'));

cpSync(path.join(root, 'resources', 'views'), path.join(staging, 'resources', 'views'), { recursive: true });
copyFile(path.join(root, '.env.production.example'), path.join(staging, '.env.production.example'));
copyFile(path.join(root, 'README.md'), path.join(staging, 'README.md'));

mkdirSync(path.join(staging, 'storage', 'app', 'public', 'collection-images'), { recursive: true });
mkdirSync(path.join(staging, 'storage', 'logs'), { recursive: true });
writeFileSync(path.join(staging, 'storage', 'app', 'public', 'collection-images', '.gitkeep'), '');
writeFileSync(path.join(staging, 'storage', 'logs', '.gitkeep'), '');

const dist = path.join(root, 'dist');
const zipPath = path.join(dist, zipName);
mkdirSync(dist, { recursive: true });
rmSync(zipPath, { force: true });

if (isWindows) {
    const command = `Compress-Archive -Path '${quotePowerShell(staging)}\\*' -DestinationPath '${quotePowerShell(zipPath)}' -CompressionLevel Optimal -Force`;
    run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', command]);
} else {
    const result = spawnSync('zip', ['-qr', zipPath, '.'], { cwd: staging, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
}

const size = statSync(zipPath).size / 1024 / 1024;
console.log(`\nCreated ${zipPath} (${size.toFixed(1)} MiB)`);
console.log('Extract it into C:\\rustmenu on the server, configure .env, then run rustmenu.exe migrate --force.');
