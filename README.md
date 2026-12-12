# EventSphere — Event Ticket Booking System

## Live Deployment

- **Live Application:** [EventSphere](https://eventsphere-j8e0.onrender.com/)
- **GitHub Repository:** [Source Code](https://github.com/balajigs08/EventSphere)
- **CI/CD Pipeline:** [GitHub Actions](https://github.com/balajigs08/EventSphere/actions)
- **Application Hosting:** Render
- **Cloud Database:** Neon PostgreSQL
- **Deployment Status:** Successfully deployed and manually verified on 12 December 2026.

The application is hosted on Render's free tier. The initial request after inactivity may take 50 seconds or longer.

Customers can create an account directly from the live application. Administrator credentials are kept private.


EventSphere lets customers discover upcoming events, reserve a quantity of tickets at a quoted price, and manage their bookings. Administrators publish events and manage inventory. This is an original full-stack implementation for the Incubyte Software Craftsperson Apprenticeship kata.

![Desktop discovery showing music, design and sports events](docs/screenshots/explore.png)

## Run locally on Windows in VS Code

Install Git, Node.js **24.x** with npm, PostgreSQL **16 or newer**, and VS Code. Start the PostgreSQL service. The example assumes port 5432. Both delivery formats contain the same commits.

1. Extract the entire ZIP, then open its **EventSphere** folder in VS Code. Alternatively, place the bundle in an empty parent directory and open a PowerShell terminal there.

   ```powershell
   git clone .\Balaji-G-S.bundle EventSphere
   cd EventSphere
   code .
   ```

2. In pgAdmin, connect as your local PostgreSQL user. Create two databases named `eventsphere` and `eventsphere_test`. Alternatively, execute each statement separately in the Query Tool while connected to the `postgres` database.

   ```sql
   CREATE DATABASE eventsphere;
   CREATE DATABASE eventsphere_test;
   ```

3. In the VS Code terminal at the repository root, install the locked packages and make your private environment file.

   ```powershell
   npm ci
   Copy-Item .env.example .env
   node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   ```

   Paste the generated value into `JWT_SECRET` in `.env`. Set the PostgreSQL username, password and port in both URLs. URL-encode special characters in a database password. Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters and at most 72 UTF-8 bytes. Keep these values private. The frontend calls relative `/api` URLs and needs no separate environment file.

4. Generate Prisma Client, type-check the project, build the frontend, migrate the application database and seed six events plus the administrator.

   ```powershell
   npm run build
   npm run db:deploy
   npm run seed
   npm run server
   ```

   Open **http://localhost:4000**. Select **Create account** for a customer. Use your seed credentials to see **Manage events**. Seed dates are relative to the first run. Re-running the seed preserves existing dates, seat counts and administrator passwords.

5. For frontend development, leave the server running and use a second terminal.

   ```powershell
   npm run dev
   ```

   Open the local URL Vite prints, normally **http://localhost:5173**. Its development proxy forwards API requests to port 4000. Restart the API after backend edits. If the API port changes, also update the Vite proxy target.

## Verify the project

```powershell
npm run db:test:deploy
npm test
npm run coverage
npm audit
npm audit --omit=dev
```

Tests use the isolated `TEST_DATABASE_URL`, which must end in `_test`.
They create uniquely named fixtures and clean up their own rows.
PostgreSQL must be running. After coverage finishes, open
`coverage/index.html` to explore individual source lines.

### Verification results — 12 December 2026

| Verification | Result |
|---|---:|
| Purchase policy unit tests | 8 passed |
| Supertest HTTP integration tests using PostgreSQL | 16 passed |
| React Testing Library interaction tests | 6 passed |
| Timezone regression test | 1 passed |
| Total automated tests | **31 passed** |
| Failed tests | **0** |
| Line coverage | **90.63%** |
| Statement coverage | **88.58%** |
| Branch coverage | **81.42%** |
| Function coverage | **87.20%** |
| Full dependency audit | **0 reported vulnerabilities** |
| Production dependency audit | **0 reported vulnerabilities** |
| Production build | Passed |
| Test database migration verification | Passed |

The latest results were generated locally on Windows after
dependency security upgrades and the timezone correction.
Coverage is reported using Vitest and V8.

The tested scope includes backend and frontend application source.
Coverage excludes process startup and React mounting.
Manual browser verification is separate from automated coverage.

### Verification reports

- [Actual terminal output](reports/test-run.txt)
- [JUnit results](reports/junit.xml)
- [Machine-readable coverage](reports/coverage-summary.json)
- [Browsable HTML coverage](reports/coverage/index.html)
- [Full dependency audit](reports/npm-audit.json)
- [Production dependency audit](reports/npm-audit-production.json)
- [Browser smoke test](reports/browser-smoke.txt)

The npm audit results reflect the known dependency advisories
reported at the time of verification and are not a guarantee
that the application is free of all security defects.


## Architecture and decisions

### Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS |
| Backend | Node.js 24, Express 5 |
| Database | PostgreSQL |
| ORM | Prisma 7.10.1 |
| Database driver | pg and Prisma PostgreSQL adapter |
| Validation | Zod 4.6.7 |
| Authentication | JWT and bcryptjs |
| Build tooling | Vite 6.4.6 |
| Testing | Vitest 5.1.2, Supertest, React Testing Library |
| Coverage | V8 |
| CI/CD | GitHub Actions |

### Security and database compatibility

Dependencies were upgraded to address reported npm security
advisories. Prisma was migrated to version 7 with an explicit
PostgreSQL driver adapter and generated client.

The database client configures PostgreSQL sessions to use UTC,
while the frontend presents event and booking timestamps in the
viewer's local timezone. A regression test verifies timezone
handling.

A scoped dependency override pins Effect to version 3.22.1
under @prisma/config. Both full and production npm audits
reported zero vulnerabilities after the upgrades.


| Area | Responsibility |
|---|---|
| `web/src` | React and TypeScript SPA, Tailwind/CSS, discovery, wallet, admin forms and native confirmation dialogs |
| `server/auth.ts`, `server/http.ts` | JWT issuance and verification, bcrypt hashing, database-backed role checks and JSON errors |
| `server/events.ts` | Validated event metadata, case-normalized unique codes, inventory additions and catalogue queries |
| `server/bookings.ts`, `server/inventory.ts`, `server/purchase.ts` | Ticket policy, event row locking, ledger writes and cancellation |
| `prisma/` | Relational model, ordered SQL migrations, foreign keys, numeric constraints and repeatable seed |
| `test/` | Pure policy tests, real HTTP/database integration tests and UI interaction tests |

**The last seat.** A booking transaction locks its event row with parameterized `SELECT … FOR UPDATE`, checks the start time and remaining inventory, then decrements seats and inserts the booking. The lock is held through commit. A simultaneous buyer waits and sees the updated inventory. A failure rolls back both writes. Different events can be booked independently.

**A refund can restore seats once.** Cancellation verifies ownership, locks the event, checks its start time and changes the booking only if its current status is CONFIRMED. Exactly one competing request can make that transition. Its seat increment runs in the same transaction. The clock boundary is inclusive: at the start instant both sales and cancellations close.

**Money has a purchase-time value.** A displayed ₹125.50 is stored as 12,550 paise. The API uses the suffix `Cents` for minor units. All booking arithmetic uses integers. A booking keeps both its unit price and total even if an administrator later changes the event price. The database checks the multiplication. Event inventory and price limits keep all JSON totals within exact JavaScript integer range.

**Deletion preserves tickets.** DELETE timestamps the event and removes it from discovery, new bookings and future admin edits. Existing tickets remain visible, with cancellation available until the event starts. Its unique code stays reserved. PUT edits metadata. The separate add-seats operation prevents stale edit forms from overwriting inventory changed by a buyer.

**Authentication.** Registration always creates a customer. The server normalizes email addresses, hashes passwords using the bcrypt algorithm via bcryptjs, verifies HS256 bearer tokens with an issuer and two-hour expiry, and looks up the current role before allowing protected operations. A signature or role supplied by the browser cannot grant administrator access. The SPA stores the token in tab-scoped session storage. JavaScript running in that origin can read it, so production hosting needs HTTPS and careful script control.

**UI and trade-offs.** Discovery uses original CSS event posters with no remote image or font dependency. The client previews totals and disables unavailable actions. The server decides availability again at commit time. Seed content uses Bengaluru venues, INR and fictional events. Event instants are stored with time zones and shown in the viewer’s local time. The UI renders an upcoming catalogue and admin inventory; payment processing, numbered seat assignment and outbound notifications are outside this kata.

## Application in action

| Booking confirmation dialog | Ticket wallet |
|---|---|
| ![Quantity and price before confirmation](docs/screenshots/checkout.png) | ![Confirmed booking in the ticket wallet](docs/screenshots/wallet.png) |

[Administrator dashboard](docs/screenshots/admin.png) · [Mobile discovery at 390 px](docs/screenshots/mobile.png)

## TDD and craft review

Use `git log --reverse --format=full` to inspect actual test-first commits and their authorship. Early purchase tests used Node’s native TypeScript test runner. They later moved into Vitest so one command runs the full suite. Identity, catalogue, concurrency and UI tests went red before their respective implementations. A later regression test caught hidden filters persisting across navigation. Another exposed ambiguous duplicate-code feedback.

For an interview walkthrough, start with the last-seat race in `test/api.test.ts`. Trace its two simultaneous HTTP requests into the transaction. Explain why a seat count read outside the transaction could allow both buyers through. Then trace the double-cancellation test and the editor price-change test. These three cases explain the row lock, conditional status update and price snapshot.

## My AI Usage

The applicant used ChatGPT in a prior session to analyse the assessment, review the job description and FAQ, choose the stack, plan the architecture and prepare the initial development prompt. The applicant supplied the original planning-session link in `prompts/chatgpt-planning.txt`.

In the development session, the applicant supplied the assessment, requirements, technology choices and submission constraints. ChatGPT working in Codex generated the implementation, tests, interface designs, migrations, CI configuration and documentation. It executed the development commands, examined failing tests, fixed defects, captured screenshots from the running application and packaged the Git history. The Git author identifies the actual execution environment, and every AI-assisted commit carries the ChatGPT co-author trailer.

AI accelerated scaffolding and made it practical to exercise the same scenario at the domain, API and browser levels. Its first deletion policy was too restrictive for an administrator with issued tickets. A failing integration test drove a revised design that withdraws the event from sale and retains the ledger. A clean setup also exposed practical environment issues, including how to invoke the migration CLI. Passing tests and observed browser behavior provided checks on generated code. These are development observations, not a claim that the applicant manually wrote or independently reviewed every line.

Before submission the applicant must review the code, run it locally, add the complete active-session record and include any other AI conversations used. Add personal reflections only if they reflect actual experience. The instructions and links in `prompts/` identify which evidence is present.

## Delivery

[API reference](docs/api.md) · [Deployment and CI](docs/deployment.md) · [Submission checklist](docs/submission.md) · [Acceptance criteria](docs/acceptance.md)
