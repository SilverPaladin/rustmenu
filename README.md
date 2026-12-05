# RustMenu

RustMenu is a Laravel for Rust + Inertia React application for managing menu screens, collections, columns, and items. It is designed to run on isolated intranet servers at separate locations.

## Production deployment overview

Each location should run its own independent installation and SQLite database. Do not share one SQLite database between multiple running servers.

The intranet server does not need internet access, Node.js, npm, Cargo, or the Rust toolchain at runtime. Build the application on a development machine, then copy the release binary and runtime files to each location's server.

The production server can listen on port 80. Because each location has a separate server, every location can use port 80 independently.

## 1. Build the production release zip

On a development machine with the Rust and Node dependencies installed:

```bash
npm run release
```

This builds the frontend assets and release binary, then creates:

```text
dist/rustmenu-windows-x64.zip
```

The zip contains the release executable, compiled assets, root view template, production environment example, deployment documentation, and empty runtime storage directories. It does not contain your local database, uploaded images, `.env`, source code, `node_modules`, or build caches.

If the production server runs Linux rather than Windows, run the release build on a matching Linux machine or cross-compile for that server's operating system and architecture instead of copying the Windows executable.

## 2. Create the production directory

On each location's server, create a directory such as `C:\rustmenu\` and extract the release zip into it:

```powershell
mkdir C:\rustmenu
Expand-Archive .\rustmenu-windows-x64.zip -DestinationPath C:\rustmenu
```

Copy `.env.production.example` to `.env`:

```powershell
cd C:\rustmenu
copy .env.production.example .env
```

The extracted layout should look like this:

```text
C:\rustmenu\
  rustmenu.exe
  .env
  .env.production.example
  README.md
  public\
    build\
    favicon.ico
  resources\
    views\
      app.html
  storage\
    app\
      public\
        collection-images\
    logs\
```

Notes:

- Do not copy `public/hot`; it is only for local Vite development and is not included in the zip.
- The zip does not include a database or collection images. Those are location-specific runtime data.
- Collection images are files on disk, not rows inside the SQLite database. Always copy `storage/app/public/collection-images` together with the database.

## 3. Configure production

Create or edit `C:\rustmenu\.env` on each server.

Example for location 1:

```env
APP_NAME=RustMenu
APP_ENV=production
APP_DEBUG=false
APP_URL=http://menu-location1.local

SERVER_HOST=0.0.0.0
SERVER_PORT=80

DATABASE_URL=sqlite:storage/app/database.sqlite?mode=rwc

INERTIA_SSR=false
LOG_CHANNEL=stderr
LOG_LEVEL=info

SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=false
SESSION_TABLE=sessions

CACHE_STORE=database
QUEUE_CONNECTION=database

MAIL_MAILER=log
MAIL_FROM_ADDRESS=hello@example.com
MAIL_FROM_NAME="${APP_NAME}"
```

For location 2, use that location's hostname or IP:

```env
APP_URL=http://menu-location2.local
```

If there is no intranet DNS entry, use the server IP instead:

```env
APP_URL=http://192.168.1.50
```

Because port 80 is the default HTTP port, users can then visit:

```text
http://menu-location1.local/
http://menu-location2.local/
```

or:

```text
http://192.168.1.50/
```

Keep `APP_DEBUG=false` in production.

### Application key

`APP_KEY` must be set. Generate one on each server after copying the binary:

```bash
cd C:\rustmenu
rustmenu.exe key:generate
```

Alternatively, copy an existing `APP_KEY` into `.env`. Changing the key invalidates encrypted cookies and sessions, but does not invalidate user password hashes.

## 4. Port 80 requirements on Windows

Port 80 is a privileged/common service port. Before configuring the application, check whether IIS, another web server, or another application is already using it:

```powershell
netstat -ano | findstr :80
```

If IIS or another service is using port 80, stop/reconfigure that service or choose another port.

Allow inbound HTTP traffic through Windows Firewall. Run this in an elevated Administrator terminal:

```powershell
netsh advfirewall firewall add rule name="RustMenu HTTP 80" dir=in action=allow protocol=TCP localport=80
```

The RustMenu process may also need to run as an administrator or service account with permission to bind port 80.

## 5. Initialize or restore the database

Each location needs its own database.

### Option A: copy an already-imported database

If the database and images were already imported on the development machine, copy these to the server:

```text
storage/app/database.sqlite
storage/app/public/collection-images/
```

Then run:

```bash
cd C:\rustmenu
rustmenu.exe migrate --force
```

### Option B: import on the location's server

Copy the legacy location-specific SQLite database and legacy `storage/app/public` directory to the server, then run:

```bash
cd C:\rustmenu
rustmenu.exe migrate --force
rustmenu.exe menu:import-legacy "C:\path\to\legacy\database.sqlite" "C:\path\to\legacy\storage\app\public"
```

Repeat this independently on each location's server using that location's own legacy database.

The importer is intended for an empty RustMenu database. It preserves legacy IDs and will refuse to import into a database that already contains menu data.

## 6. Test the server manually

Before configuring a service, start the application manually:

```bash
cd C:\rustmenu
rustmenu.exe
```

From another machine on the intranet, verify:

```text
http://server-name-or-ip/up
http://server-name-or-ip/viewer
http://server-name-or-ip/dashboard
```

`/up` is the application's health-check endpoint.

Stop the manual process with Ctrl+C after verifying it.

## 7. Run RustMenu as a Windows service

Use a process manager so the application starts with the server and restarts after a crash. NSSM is a convenient option and can itself be copied to the offline server.

Example NSSM commands:

```powershell
nssm install RustMenu C:\rustmenu\rustmenu.exe
nssm set RustMenu AppDirectory C:\rustmenu
nssm set RustMenu Start SERVICE_AUTO_START
nssm start RustMenu
```

Useful service commands:

```powershell
nssm status RustMenu
nssm restart RustMenu
nssm stop RustMenu
nssm remove RustMenu confirm
```

The service's working directory must be `C:\rustmenu`; the application expects to find `public`, `resources`, `storage`, and `.env` there.

## 8. Updating the application

On the development machine:

```bash
npm run release
```

Copy the new `dist/rustmenu-windows-x64.zip` to each location's server. On each server:

1. Back up `storage/app/database.sqlite`.
2. Back up `storage/app/public/collection-images/` if it changed locally.
3. Stop the RustMenu service.
4. Extract the release zip to a temporary directory.
5. Replace `rustmenu.exe`, `public/build/`, and `resources/views/` with the new versions from that directory.
6. Run `rustmenu.exe migrate --force`.
7. Start the RustMenu service.
8. Verify `http://server-name-or-ip/up`.

Do not delete or overwrite `storage/` during an upgrade unless you have a verified backup. It contains the live SQLite database and uploaded collection images.

## 9. Email on an isolated intranet

The default configuration writes mail to the log:

```env
MAIL_MAILER=log
```

Normal dashboard operation does not require email verification. However, password-reset and verification emails will not be delivered unless an internal SMTP server or another reachable mail service is configured.

If queued mail or jobs are used, run a queue worker as a second service:

```bash
cd C:\rustmenu
rustmenu.exe queue:work
```

## 10. Multiple locations

The recommended architecture is:

```text
Location 1 server
  C:\rustmenu\
  storage/app/database.sqlite       # location 1 data
  port 80

Location 2 server
  C:\rustmenu\
  storage/app/database.sqlite       # location 2 data
  port 80
```

This keeps each location completely independent. It also allows both servers to use port 80 because they are separate machines with separate IP addresses/hostnames.

Do not copy location 1's database over location 2's database unless you intend to replace location 2's data. Merging two populated legacy databases requires ID remapping and is not performed by the normal import command.
