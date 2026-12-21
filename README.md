![Build Status](https://github.com/nemasu/puddle-farm/actions/workflows/rust.yml/badge.svg)
![Frontend Status](https://github.com/nemasu/puddle-farm/actions/workflows/frontend.yml/badge.svg)

# Puddle Farm
### About
This project is aimed to become a replacement for [Rating Update](https://github.com/nemasu/rating-update).

It is currently being hosted at [Puddle.farm](https://puddle.farm)

### Requirements
- Rust (cargo)
- Postgres
- Redis
- Node.js
- Steam

### Major Changes from Rating Update
- Rocket 0.5 => Axum
- Sqlite3 => Postgres with Diesel ORM
- Handlebars (the templated frontend) => React
- Tracks official rating.
- Redis for temporary data.


## Getting Started

### Steam
A Steam account that owns GGST needs to be authenticated and the client running.

If you're not using a GUI, use `scripts/startx.sh` to start an Xvfb/x11vnc session and VNC into localhost:0 to log in.

To be able to start on boot, you will need to check "Remember me".

### Backend
#### Postgres
A postgresql server needs to be available, set the DATABASE_URL in your .env file accordingly.

eg. `DATABASE_URL="postgresql://user:password@localhost/puddle_farm"`

#### Redis
A Redis server also needs to be running. Set REDIS_URL:

eg. `REDIS_URL="tcp://localhost:11211"`

#### Diesel
Install diesel_cli, and create the database:
```
cargo install diesel_cli
source .env
diesel --database-url "${DATABASE_URL}" migration run
```

`cargo run` to start the server.

`cargo run pull` polls replays every two minutes, refreshes leaderboards, and
schedules hourly and daily statistics. Run the API and puller from the same
directory so the API can read the session in `token.txt`. Start the Steam desktop
client before starting the puller. To retry a paused session after maintenance,
touch `token.txt`. Remove it to have the puller obtain a new session from Steam.

#### Development database (Docker, optional)

Requires [Docker](https://www.docker.com/) with Compose. If you don't want to
install Postgres/Redis locally, `docker/docker-compose.dev.yml` provides both,
plus a disposable `diesel_cli` container for running migrations (useful on
Windows, where linking `diesel_cli` against `libpq` can be a hassle):

```
docker compose -p puddle-farm-dev -f docker/docker-compose.dev.yml up -d postgres redis
docker compose -p puddle-farm-dev -f docker/docker-compose.dev.yml run --rm diesel migration run
```

Or use `scripts/seed/reset.sh` to do both from scratch (drops any existing
data/volumes first).

To populate the database with dummy data (players, ratings, matches, rankings)
so the frontend has something to render without running `cargo run pull`, see
`scripts/seed/README.md`.

`cargo run hourly` and `cargo run daily` run the corresponding database-only
statistics job once. The daily job refreshes popularity, matchups, rating
distribution, and the 30-day Controls snapshot. `cargo run -- backfill-hourly-players <days>`
repairs historical hourly player counts.

#### Player API

`GET /api/player/{player_id}/{char_id}/history` accepts optional inclusive UTC
dates `from` and `to` in `YYYY-MM-DD` format. Filtering applies before pagination.
An invalid date or reversed range returns HTTP 400.

The player page reads saved avatars and comments from PostgreSQL. Use **Refresh
avatar and comment** to fetch them from GGST. Each player can be refreshed once
every 24 hours, and the previous value is kept if its fetch fails.

To generate a new model.rs:

`diesel_ext -d "Selectable, Insertable, Queryable" > src\models.rs`

Some imports will need to be added to this file again.


### Frontend
To start the front end web server:

```
cd frontend
npm install
npm start
```
---
### Production
Release versions can be built with:

#### Backend:
```
cargo build --release
```

#### Frontend:
```
cd frontend
npm install
npm run build
```

The frontend uses Next.js with a Node.js server. Run `npm run preview` from
`frontend` after building
(default port 3000). SSR reads Rust through `GGST_API_INTERNAL_URL` (default
`http://127.0.0.1:8001`); nginx sends `/api` to Rust and other requests to Next.js.
See `frontend/README.md` for configuration and verification.

There is an nginx configuration example available: `nginx.conf.example`.

### Start on boot
Once it's configured and can run, it is possible to have it start on boot.

Edit the user and paths in the service files, and then copy them:

```
sudo cp systemd/* /etc/systemd/system/
sudo systemctl enable pf-x.service
sudo systemctl enable pf-web.service
sudo systemctl enable pf-pull.service
sudo systemctl enable pf-frontend.service

sudo systemctl enable nginx.service
```

Steam needs to automatically log into a user when it starts for this to work.
