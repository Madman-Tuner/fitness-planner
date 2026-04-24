# Fitness Planer

Mehrbenutzer-Trainings-App für Tablet und Smartphone.

## Features

- Mehrere Personen im selben System, schneller Profilwechsel ohne Passwort.
- Freie Trainingspläne (z. B. Push/Pull/Legs) pro Person.
- Globale Vorlagen plus persönliche Pläne auf Basis der Vorlagen.
- Pro Übung: Gerät, Einstellung, Gewicht, Wiederholungen, Sätze.
- Flexible Feldsichtbarkeit je Übung (ein-/ausblendbar).
- Aktive Trainingssession mit Satz-Abhaken:
  - jeder Check erhöht den Satz-Zähler
  - bei Ziel-Sätzen wird die Übung automatisch als erledigt markiert
- Während des Trainings können Ist-Werte (Gewicht/Wdh/Sätze) geändert werden.
- Vollständiger Session- und Event-Verlauf in der Datenbank.
- PWA-fähig für Startbildschirm-Nutzung auf dem Tablet.
- Docker Compose inkl. täglichem Datenbank-Backup.

## Tech Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 3
- PostgreSQL
- Prisma ORM

## Schnellstart (lokal)

Voraussetzungen:
- Node.js 20+
- laufendes PostgreSQL

1. Abhängigkeiten installieren

```bash
npm install
```

2. Umgebungsvariablen setzen

```bash
cp .env.example .env
# DATABASE_URL in .env auf deine DB anpassen
```

3. Datenbank-Schema und Seed

```bash
npm run prisma:generate
npm run prisma:push
npm run db:seed
```

4. App starten

```bash
npm run dev
```

Danach unter `http://localhost:3000` öffnen.

## Docker Compose

1. Umgebungsvariablen vorbereiten

```bash
cp .env.example .env
# APP_DOMAIN auf deinen Host setzen, z. B.:
# APP_DOMAIN=192.168.178.50
```

2. Stack starten

```bash
docker compose up -d --build
```

3. Initiales DB-Setup ausführen

```bash
docker compose exec app npm run prisma:push
docker compose exec app npm run db:seed
```

4. App öffnen

- `https://<dein-host>` (HTTPS via Caddy)
- `http://<dein-host>` wird automatisch auf HTTPS umgeleitet

### Raspberry Pi mit bereits laufenden Docker-Containern

Wenn auf dem Pi bereits ein anderer Reverse Proxy oder Webdienst läuft, vermeide Portkollisionen über `.env`.

Beispiel (wenn bereits `8081` und `8443` belegt sind):

```bash
CADDY_HTTP_PORT=8082
CADDY_HTTPS_PORT=8444
APP_DOMAIN=<pi-lan-ip-oder-hostname>
```

Dann starten:

```bash
docker compose up -d
```

Aufruf danach:

- `https://<dein-host>:8444`
- `http://<dein-host>:8082`

### Raspberry Pi ohne Build auf dem Pi (empfohlen)

Wenn der Pi schwach ist, baue das App-Image lokal und lasse den Pi nur ziehen.

1. Lokal einmalig Buildx/ARM64 vorbereiten:

```bash
docker buildx create --name fitness-pi-builder --driver docker-container --use
docker buildx inspect --bootstrap
```

Wenn `linux/arm64` dabei fehlt:

```bash
docker run --privileged --rm tonistiigi/binfmt --install arm64
docker buildx inspect --bootstrap
```

2. Lokal ARM64-Image bauen und pushen:

```bash
./scripts/build-pi-image.sh ghcr.io/<user>/fitness-planner:latest
```

3. Auf dem Pi in `.env` setzen:

```env
APP_IMAGE=ghcr.io/<user>/fitness-planner:latest
APP_DOMAIN=pihole.fritz.box
CADDY_HTTP_PORT=8082
CADDY_HTTPS_PORT=8444
```

4. Auf dem Pi nur pull + start:

```bash
docker compose pull app
docker compose up -d
```

### Vollautomatisch per GitHub Actions (einfachste Nutzung)

Im Repo ist der Workflow [`.github/workflows/build-and-push-pi-image.yml`](.github/workflows/build-and-push-pi-image.yml) hinterlegt.
Bei jedem Push auf `main` wird automatisch ein ARM64-Image nach GHCR gepusht:

- `ghcr.io/<github-user>/fitness-planner:latest`
- `ghcr.io/<github-user>/fitness-planner:<commit-sha>`

Einmalig auf dem Pi in `.env`:

```env
APP_IMAGE=ghcr.io/<github-user>/fitness-planner:latest
```

Danach für Updates nur noch:

```bash
docker compose pull app
docker compose up -d --no-build
```

## Entwicklung lokal, Deployment per Git auf Raspberry Pi

### 1) Einmaliges Setup (lokal)

Falls noch kein Git-Repository existiert:

```bash
git init
git branch -M main
git add .
git commit -m "chore: initial fitness planner setup"
git remote add origin <DEIN_GIT_REMOTE_URL>
git push -u origin main
```

Wenn bereits ein Repository existiert, nur wie gewohnt committen/pushen.

### 2) Einmaliges Setup (Raspberry Pi)

```bash
git clone <DEIN_GIT_REMOTE_URL> fitness-planner
cd fitness-planner
cp .env.example .env
```

`.env` auf dem Pi anpassen (mindestens):

```env
APP_DOMAIN=<PI-IP-ODER-HOSTNAME>
CADDY_HTTP_PORT=8082
CADDY_HTTPS_PORT=8444
POSTGRES_PASSWORD=<STARKES_PASSWORT>
```

Dann initial starten:

```bash
docker compose up -d --build
docker compose exec app npm run db:seed
```

### 3) Update-Workflow (ab dann)

Lokal entwickeln und Änderungen pushen:

```bash
git add .
git commit -m "feat: ..."
git push
```

Auf dem Pi deployen:

```bash
./scripts/pi-update.sh main
```

Das Skript macht:
- `git fetch` + `git pull --ff-only`
- `docker compose up -d --build`
- Ausgabe von `docker compose ps`

### HTTPS auf Tablet (lokales Netzwerk)

Der Stack nutzt lokale Zertifikate (`local_certs`). Dadurch bleibt alles lokal, aber Tablets müssen der Caddy-CA vertrauen.

1. Root-Zertifikat exportieren:

```bash
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./caddy-local-root.crt
```

2. `caddy-local-root.crt` auf das Tablet übertragen und als vertrauenswürdiges Zertifikat installieren.
3. Alternativ direkt aus der App: Config-Modus öffnen und `Zertifikat laden` nutzen (`/api/certs/local-root`).
4. Die App über `https://<APP_DOMAIN>` öffnen und anschließend zum Home-Bildschirm hinzufügen.

## Backup & Restore

- Automatische tägliche Postgres-Backups landen in `./backups`.
- Restore eines Backups:

```bash
./scripts/restore.sh backups/<datei>.sql.gz
```

## Nützliche Skripte

- `npm run prisma:generate`
- `npm run prisma:push`
- `npm run db:seed`
- `npm run db:reset`
- `npm run lint`
- `npm run build`
- `./scripts/pi-update.sh main`
- `./scripts/build-pi-image.sh ghcr.io/<user>/fitness-planner:latest`
- `./scripts/deploy-pi.sh`

## API-Endpunkte (intern)

- `GET /api/bootstrap`
- `POST /api/persons`
- `GET /api/certs/local-root`
- `POST /api/templates`
- `DELETE /api/templates/:templateId`
- `POST /api/person-plans`
- `DELETE /api/person-plans/:planId`
- `POST /api/person-plans/:planId/exercises`
- `PATCH /api/person-plans/:planId/exercises/:exerciseId`
- `DELETE /api/person-plans/:planId/exercises/:exerciseId`
- `POST /api/sessions/start`
- `PATCH /api/sessions/:sessionId/exercises/:exerciseId`
- `POST /api/sessions/:sessionId/exercises/:exerciseId/check`
- `POST /api/sessions/:sessionId/complete`
