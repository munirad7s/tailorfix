# TailorFix: the 1-Tap Local Tailor Fix for Zalando

Prototype for the Innovation Challenge of the FAU course **Implementing Innovation** (WI1, Prof. Möslein, WS 2026/27), Group 2.
Platform: **Zalando**. Secondary interaction: when a customer wants to return a garment because it does not fit,
Zalando offers a subsidised voucher for a **certified local alteration tailor** instead of the return.

> Student prototype. Not affiliated with Zalando SE. Orders and the customer are fictional. Tailors, repair cafés and sewing spaces are real places from OpenStreetMap and their own websites, but none of them is a Zalando partner: free slots, ready dates and prices in the app are simulated.

## Prototype v1 (30.11.2026)

Live: https://tailorfix.adas.team (Cloudflare Workers static assets, custom domain, `noindex`).

A clickable copy of the zalando.de customer account (laptop and phone layout, English with a German switch) with the new **"Make it fit" / "Passend machen"** option next to every return:

1. **Orders / order detail:** each alterable item gets a black "Make it fit" button; Zalando's return stays as a link next to it.
2. **Normal return:** Zalando's real return-reason list. Choosing "Item too big" opens a pop-up that offers the fix instead.
3. **Make it fit:** pick what should change (price estimate per alteration) → **Have it tailored** (map of 30 real tailors in Nürnberg, Fürth, Erlangen, live location, walking route, fastest first) or **Do it yourself** (repair cafés and open workshops, sewing classes, embedded video guides with a step checklist).
4. **Booking:** fitting slot or session, price split (Zalando covers up to €20), QR voucher, calendar file.
5. **Your impact** in the account: CO₂e avoided (animated equivalents), time saved, clothes kept.

URL switches for user tests: `?reset` (fresh demo state), `?nudge=soft` (neutral buttons for an A/B comparison, `?nudge=strong` back), `?lang=de` / `?lang=en`.

Numbers and assumptions (also in `frontend/src/data/`):
- CO₂e per fix **1.2 kg**: avoided return parcel (524 g transport + 32 g handling) plus the avoided re-delivery of another size (866 g + 32 g), minus about 250 g for the alteration. Source: Fraunhofer ISI / Öko-Institut study for bevh (2023). Equivalents: 8 g per phone charge (EPA), 231 g per km by petrol car (UBA), 95 g per cup of coffee (ADEME), about 100 g per minute of hot shower.
- **40 minutes** saved per fix (packing, parcel-shop trip, re-ordering): working assumption.
- **€20** covered by Zalando: business-case working assumption (cost of a return about €11, plus the kept sale).
- Alteration prices from our tailor interviews (shortening trousers from €10–15, jackets about €35), varied per tailor.
- Map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap, walking routes by FOSSGIS OSRM. Font: Zalando Sans (SIL Open Font License). Product and scene photos are AI-generated. Video guides are embedded YouTube videos by their creators.

Build: `cd frontend && pnpm install && pnpm build`; deploy: `npx wrangler deploy` (config in `frontend/wrangler.toml`).

## Why

- Zalando customers return about **50 % of ordered items**; Zalando itself attributes about **a third** of returns to size and fit problems, a 2026 Deloitte survey of German consumers puts fit at roughly two thirds ([docs/02-business-case.md](docs/02-business-case.md)).
- Each return costs the platform money (industry figures: 5 to 20 EUR per returned item) and the sale is lost. Many fit problems ("trousers 3 cm too long", "waist slightly loose") are a 15 to 35 EUR job for a tailor around the corner.
- Zalando already works on the problem from the other side (size advice, body measurement, virtual fitting room) and piloted a repair service in Berlin in 2021 ("Care & Repair", paused). TailorFix targets the moment those tools missed: the return intent itself.

The feature creates a new three-sided transaction between **shoppers**, **brand partners** and **local tailors** on top of Zalando's existing partner platform. Details, assumptions and sources: [docs/01-problem-and-idea.md](docs/01-problem-and-idea.md) and [docs/02-business-case.md](docs/02-business-case.md).

## What is in this repository

| Part | Stack | Why this stack |
|---|---|---|
| `api/openapi.yaml` | OpenAPI 3.0, API-first | Zalando RESTful API Guidelines: spec first, snake_case, problem JSON, `X-Flow-ID` ([docs/05-api-design.md](docs/05-api-design.md)) |
| `backend/` | Kotlin, Spring Boot 3.5, JDK 21, Flyway, PostgreSQL | Java/Kotlin and PostgreSQL are ADOPT on the Zalando Tech Radar ([docs/04-zalando-tech-stack.md](docs/04-zalando-tech-stack.md)) |
| `frontend/` | React 19, TypeScript, Vite | TypeScript/React is Zalando's web stack; the mobile apps moved to React Native in 2025 |
| `docker-compose.yml` | Postgres + backend + frontend (nginx) | Docker and Kubernetes are ADOPT at Zalando; compose is the local stand-in |
| `docs/` | Course context, business case, architecture, API design, prototype and interview plan, ADRs | The written part of the challenge |

Architecture overview: [docs/03-architecture.md](docs/03-architecture.md).

## Run it

### Fastest: click-dummy without any backend
```bash
cd frontend
pnpm install
pnpm dev            # http://localhost:5173, prototype v1 runs fully in the browser
```

### Backend with in-memory database (no Docker needed)
```bash
cd backend
./gradlew bootRun --args='--spring.profiles.active=dev'   # JDK 21 required
# API docs: http://localhost:8080/docs   spec: http://localhost:8080/openapi.yaml   H2 console: /h2-console
```
Then start the frontend as above; it detects the backend automatically.

### Everything with PostgreSQL
```bash
docker compose up --build
# frontend http://localhost:8081, backend http://localhost:8080
```

### Tests
```bash
cd backend && ./gradlew test     # unit tests for the eligibility policy and distance math, HTTP flow test on H2
cd frontend && pnpm build        # type check + production build
```

## The flow in 30 seconds

1. **Meine Bestellungen** → "Zurückgeben" on the suit trousers.
2. Reason **Zu lang** → `POST /return-intents` evaluates category, price and reason.
3. **Behalten und vor Ort anpassen lassen. Kostenlos.** Nearby certified tailors sorted by distance, voucher value, CO₂ badge.
4. **Gutschein holen** → `POST /vouchers` → QR code screen.
5. **Schneiderei-Portal** (`/tailor`): the tailor enters the code → `POST /vouchers/{code}/redemptions` → payout triggered.
6. Sneakers or "Gefällt mir nicht" fall back to the standard return.

Every business rule lives in one place: [`EligibilityPolicy.kt`](backend/src/main/kotlin/de/tailorfix/domain/EligibilityPolicy.kt), with the numbers in [`application.yml`](backend/src/main/resources/application.yml) under `tailorfix.economics`. They are working assumptions until the interviews (sessions 3 to 5) replace them.

## Course timeline this repo serves

| Date | Milestone | Repo deliverable |
|---|---|---|
| 22.10.2026 | Session 2, platform essentials | 5-minute Zalando overview (docs/00) |
| 29.10.2026 | Session 3, understanding the customer | interview guides (docs/07), first findings |
| 05.11.2026 | Session 4, business models | business case v1 (docs/02) |
| 12.11.2026 | Session 5, preparing implementation | prototype plan + hypotheses (docs/06) |
| 13.11.2026 12:00 | reflection paper (individual) | — |
| 18.11.2026 | intermediate presentation | demo v0 (this code) |
| 26.11.2026 | Session 7, prototyping | prototype v1 incl. feedback changes |
| 03.12.2026 | Session 8, evaluation and testing | test results in docs/06 |
| 16.12.2026 | final submission, presentations 17./18.12. | launch strategy + business case + evaluated prototype |

Full plan: [docs/00-course-context.md](docs/00-course-context.md). Work is tracked in GitHub issues and milestones.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Short version: branch from `main`, open a pull request, keep `./gradlew test` and `pnpm build` green, document every number you add with a source.

GitHub Actions is configured ([.github/workflows/ci.yml](.github/workflows/ci.yml)) but may be paused on this account; run the checks locally before merging.

## License

MIT, see [LICENSE](LICENSE).
