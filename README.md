# RMU Engine Platform

[![License](https://img.shields.io/badge/license-GPL3.0-green.svg)](https://www.gnu.org/licenses/gpl-3.0.html)
[![Rolemaster](https://img.shields.io/badge/rolemaster-rmu-green.svg)](http://ironcrown.co.uk/unified-rolemaster/)

**RMU Engine** is an online assistant for playing [Rolemaster Unified](http://ironcrown.co.uk/unified-rolemaster/). It is built from independent APIs (NestJS, Node.js) and React micro-frontends (Webpack Module Federation), each in its own `labcabrera/rmu-*` repository.

> [!WARNING]
> **This application is an independent fan project for Rolemaster Unified. It is not affiliated with, endorsed by, or licensed by Iron Crown Enterprises (ICE), the owners of the Rolemaster intellectual property.**
> **All Rolemaster trademarks, game systems, and materials are the property of Iron Crown Enterprises. This software is provided for personal, non-commercial use only. If you enjoy Rolemaster, please support the official publications and content from ICE.**

This repository holds no application code. It describes **how the application is run and deployed**: the local Docker Compose stack, the Keycloak configuration in Terraform, and the project documentation.

## Modules

| Module | Type | Repository |
|---|---|---|
| Platform | Compose stack, gateway, Keycloak, docs | https://github.com/labcabrera/rmu-platform |
| Core API | API | https://github.com/labcabrera/rmu-api-core |
| Strategic API | API | https://github.com/labcabrera/rmu-api-strategic |
| Tactical API | API | https://github.com/labcabrera/rmu-api-tactical |
| Tactical Board API | API | https://github.com/labcabrera/rmu-api-tactical-board |
| Attack Tables API | API | https://github.com/labcabrera/rmu-api-attack-tables |
| Items API | API | https://github.com/labcabrera/rmu-api-items |
| NPC Names API | API | https://github.com/labcabrera/rmu-api-npc-names |
| NPCs API | API | https://github.com/labcabrera/rmu-api-npcs |
| Spells API | API | https://github.com/labcabrera/rmu-api-spells |
| Users API | API | https://github.com/labcabrera/rmu-api-users |
| Media API | API | https://github.com/labcabrera/rmu-api-media |
| Shell | Micro-frontend (host) | https://github.com/labcabrera/rmu-mfe-shell |
| Core | Micro-frontend | https://github.com/labcabrera/rmu-mfe-core |
| Strategic | Micro-frontend | https://github.com/labcabrera/rmu-mfe-strategic |
| Tactical | Micro-frontend | https://github.com/labcabrera/rmu-mfe-tactical |
| Tactical Board | Micro-frontend | https://github.com/labcabrera/rmu-mfe-tactical-board |
| NPCs | Micro-frontend | https://github.com/labcabrera/rmu-mfe-npcs |
| Spells | Micro-frontend | https://github.com/labcabrera/rmu-mfe-spells |
| Items | Micro-frontend | https://github.com/labcabrera/rmu-mfe-items |
| Wiki | Micro-frontend (public) | https://github.com/labcabrera/rmu-mfe-wiki |
| Assets | Static images and locales | https://github.com/labcabrera/rmu-mfe-assets |
| React shared library | Library | https://github.com/labcabrera/rmu-react-shared-lib |

## Architecture

The browser only talks to one origin, the gateway. It serves the micro-frontends, which call the APIs with the user's token. Each API owns its MongoDB database, and the APIs exchange domain events through Kafka. Keycloak handles the login and S3 stores the images users upload.

![RMU system context diagram](docs/diagrams/c4-context.svg)

The diagrams are PlantUML files in [`docs/diagrams`](docs/diagrams/), rendered to SVG with `make diagrams`. More in [Architecture overview](docs/architecture/overview.adoc).

### APIs

![RMU API containers diagram](docs/diagrams/c4-containers-apis.svg)

| API | Port | Database | Calls |
|---|---|---|---|
| [Core](https://github.com/labcabrera/rmu-api-core) | 3001 | `rmu-core` | Users |
| [Strategic](https://github.com/labcabrera/rmu-api-strategic) | 3002 | `rmu-strategic` | Core, Items, Spells, NPCs, Users, Media |
| [Tactical](https://github.com/labcabrera/rmu-api-tactical) | 3003 | `rmu-tactical` | Core, Strategic, Items, NPCs, Attack Tables |
| [Attack Tables](https://github.com/labcabrera/rmu-api-attack-tables) | 3005 | - (tables as files) | - |
| [Items](https://github.com/labcabrera/rmu-api-items) | 3006 | `rmu-items` | Core |
| [NPC Names](https://github.com/labcabrera/rmu-api-npc-names) | 3007 | - | - |
| [NPCs](https://github.com/labcabrera/rmu-api-npcs) | 3008 | `rmu-npcs` | Core |
| [Spells](https://github.com/labcabrera/rmu-api-spells) | 3009 | `rmu-spells` | Core |
| [Users](https://github.com/labcabrera/rmu-api-users) | 3010 | `rmu-users` | Keycloak admin API |
| [Media](https://github.com/labcabrera/rmu-api-media) | 3011 | `rmu-media` | S3 |
| [Tactical Board](https://github.com/labcabrera/rmu-api-tactical-board) | 3013 | `rmu-tactical-board` | Tactical |

- Every API is NestJS on the `rmu-api-core` template, except NPC Names (plain Node.js). Images: `labcabrera/rmu-api-<name>`.
- Through the gateway they are at `http://localhost/api/<name>/v1`; between containers at `http://rmu-api-<name>:<port>/v1`.
- Events go to Kafka topics `internal.<service>.<entity>.<event>.v1`: users, realms, races, games, factions and characters. Who publishes and who consumes each one: [Kafka events](docs/architecture/overview.adoc#_kafka_events).

Details: [Services catalog](docs/architecture/services.adoc) and [Configuration variables](docs/architecture/configuration.adoc).

### Micro-frontends

![RMU frontend containers diagram](docs/diagrams/c4-containers-frontends.svg)

| Module | Route in the shell | Served by the gateway at | Dev port |
|---|---|---|---|
| [Shell](https://github.com/labcabrera/rmu-mfe-shell) (host) | `/` | `/` | 8080 |
| [Core](https://github.com/labcabrera/rmu-mfe-core) | `/core/*` | `/mfe/core/` | 8089 |
| [Strategic](https://github.com/labcabrera/rmu-mfe-strategic) | `/strategic/*` | `/mfe/strategic/` | 8082 |
| [Tactical](https://github.com/labcabrera/rmu-mfe-tactical) | `/tactical/*` | `/mfe/tactical/` | 8083 |
| [Tactical Board](https://github.com/labcabrera/rmu-mfe-tactical-board) | `/tactical-board/*` | `/mfe/tactical-board/` | 8086 |
| [NPCs](https://github.com/labcabrera/rmu-mfe-npcs) | `/npcs/*` | `/mfe/npcs/` | 8084 |
| [Wiki](https://github.com/labcabrera/rmu-mfe-wiki) (public) | `/wiki/*` | `/mfe/wiki/` | 8085 |
| [Spells](https://github.com/labcabrera/rmu-mfe-spells) | `/spells/*` | `/mfe/spells/` | 8087 |
| [Items](https://github.com/labcabrera/rmu-mfe-items) | `/items/*` | `/mfe/items/` | 8088 |
| [Assets](https://github.com/labcabrera/rmu-mfe-assets) (images, locales) | - | `/mfe/assets/` | 4000 |

- Every micro-frontend depends on [`rmu-react-shared-lib`](https://github.com/labcabrera/rmu-react-shared-lib) (components, theme and API clients) as a `link:` dependency, with pnpm.
- No URL is baked into the bundles: each image renders `env-config.js` from the container environment, and the remotes read the shell's.
- [Tactical Board](https://github.com/labcabrera/rmu-mfe-tactical-board) is the optional visual board of a tactical game, opened from the combat dashboard. Its dev server also serves a standalone prototype with simulated data.

Details: [Frontends](docs/architecture/frontends.adoc).

### Authentication

- Keycloak realm `rmu`, served at `/sso` through the gateway, stored in PostgreSQL and provisioned with Terraform.
- Clients: `rmu-client-front` (public, PKCE) for the shell, and `rmu-client` (confidential) for the APIs: token validation and service-to-service calls.
- Every API checks the issuer, the audience `rmu-api` and the `groups` claim. The groups gate the rulebook content: `rmu-admin`, `rmu-user`, `rmu-core-law`, `rmu-spell-law`, `rmu-treasure-law` and `rmu-creature-law-i`.

Details: [Authentication](docs/architecture/auth.adoc).

## Quickstart

Requirements: Docker with Compose 2.20+, GNU Make and Terraform 1.6+.

```bash
cp .env.example .env
make up                 # infrastructure, APIs, MFEs, gateway and tools (COMPOSE_PROFILES in .env)

cp terraform/stacks/keycloak-local/terraform.tfvars.example terraform/stacks/keycloak-local/terraform.tfvars
make keycloak-init      # realm, clients, groups and users in http://localhost:8090/sso
# then open http://localhost
```

### Local endpoints

| Service | Address |
|---|---|
| Application (gateway) | http://localhost |
| Keycloak admin console | http://localhost:8090/sso |
| Mailpit (realm mail) | http://localhost:8025 |
| Kafka UI (`tools` profile) | http://localhost:8091 |
| Grafana (`observability` profile) | http://localhost:3000 |
| MongoDB | `mongodb://admin:admin@localhost:27017/?authSource=admin` |
| Kafka from the host | `localhost:9093` |
| Local S3 | http://localhost:8333 |

### Common make targets

| Target | What it does |
|---|---|
| `make up` / `make down` | Start the profiles in `COMPOSE_PROFILES` / stop everything (volumes are kept) |
| `make up-infra` | Only the infrastructure, to run APIs from source |
| `make up-local [p="rmu-api-tactical rmu-mfe-tactical"]` | Build `:local` images of your checkouts and start the stack with them |
| `make mfe-dev s=<name>` / `make mfe-container s=<name>` | Serve one MFE from its dev server / from its container again |
| `make logs [s=<service>]`, `make ps` | Logs and running services |
| `make mongo-backup` / `make mongo-restore f=<file>` | Dump or restore the local MongoDB |
| `make mongo-migrate-pending [DRY_RUN=1]` | Run the data migrations this database has not recorded |
| `make keycloak-init` | Apply the Keycloak Terraform stack |
| `make diagrams` | Render the PlantUML diagrams to SVG |

`make help` lists every target. See [Local development](docs/local-development.adoc) for profiles and running services from source.

## Repository layout

| Path | Contents |
|---|---|
| `compose.yaml`, `compose/` | Local stack, one file per layer: infrastructure, tools, APIs, MFEs, gateway, observability. `Makefile` drives it (`make help`). |
| `terraform/` | Keycloak provisioning (`modules/keycloak`, `stacks/keycloak-local`). |
| `scripts/` | MongoDB backup, restore and migrations (`scripts/migrations/`), the default Keycloak group of old users and the recalculation of characters. The `make` targets call them. |
| `docs/` | Project documentation (start at [docs/index.adoc](docs/index.adoc)), with the C4 diagrams in `docs/diagrams/`. |

## Documentation

| Area | Document | What you find there |
|---|---|---|
| Architecture | [Overview](docs/architecture/overview.adoc) | Building blocks, calls between APIs, Kafka events. |
| Architecture | [Services catalog](docs/architecture/services.adoc) | Every API, MFE and infrastructure service: port, database, image, compose profile. |
| Architecture | [Frontends](docs/architecture/frontends.adoc) | Module Federation contract, runtime configuration, static images. |
| Architecture | [Configuration variables](docs/architecture/configuration.adoc) | Naming convention of the `RMU_*` variables, the platform `.env`, asset paths. |
| Architecture | [Authentication](docs/architecture/auth.adoc) | Keycloak realm, sessions, clients, token validation, groups. |
| Running | [Local development](docs/local-development.adoc) | Compose profiles, endpoints, gateway routes, running an API or MFE from source, troubleshooting. |
| Operations | [Migrations and release runbook](docs/operations/migrations.adoc) | Migration ledger, every migration and its deploy order, release checklist. |
| Operations | [MongoDB backup and restore](docs/operations/mongo-backup-restore.adoc) | `make mongo-backup` and `make mongo-restore`. |
| Operations | [Keycloak with Terraform](docs/operations/keycloak-terraform.adoc) | Stacks, local realm, Google login. |
| Decisions | [Architecture decision records](docs/adr/) | Rules and design decisions (combat, effects, export format, S3...). |

## License

This project is distributed under the GPL-3.0 license. See [LICENSE](LICENSE) for details.
