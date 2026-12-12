# Deployment and CI/CD

## Single-origin deployment with Render and Neon

The Express server serves both the API and the compiled Vite bundle. This keeps browser requests on one origin and allows one deployment to cover both tiers.

1. Create a Neon PostgreSQL database. Copy its **direct** connection string, including its TLS settings. Keep it in the host's secret settings. The direct connection works for both Prisma migrations and this single service. Size connection pools before scaling replicas. [Neon connection guide](https://neon.com/docs/connect/connect-from-any-app)
2. Connect the project repository to a Render Node web service. Select the repository root. Configure Node 24.x. Set `DATABASE_URL` and a random `JWT_SECRET` of at least 32 bytes. Provide seed administrator values only when running the seed. Use the port supplied by Render. [Render Express deployment](https://render.com/docs/deploy-node-express-app)
3. Build with `npm ci --include=dev && npm run build`. Run migrations as a release step with `npm run db:deploy`. If a separate release step is unavailable on your plan, use `npm run db:deploy && npm run server` as the start command for a single instance. Otherwise use `npm run server`. The server currently executes TypeScript using tsx.
Both tsx and the Prisma CLI are installed as development
dependencies, so this deployment configuration must retain
them in the deployed environment.

Use `npm ci --include=dev` during installation and do not
prune development dependencies before running the migration,
seed or server commands. A production-only installation
requires a separate compiled-server deployment configuration.

4. For initial seed data, run `node --import tsx prisma/seed.ts` once in the deployed environment with the intended database and admin variables. This command reads host variables directly. Verify the owner of the administrator address first. Repeat seeding keeps existing administrator credentials.
5. Open the HTTPS site. Register a customer, search for an event, book one ticket and confirm it appears in the wallet. Cancel and check that availability is restored. Sign in separately as the administrator and exercise event management.

## Optional separate Vercel frontend

Retain Render for the API and Neon for the database. Configure Vercel with the repository root, install command `npm ci --include=dev`, build command `npm exec vite -- build --config web/vite.config.ts`, and output directory `dist`. Proxy API requests to your HTTPS Render origin with a Vercel rewrite. Replace the example hostname below with the real service hostname. Keep database URLs, JWT secrets and seed credentials on the server only. [Vercel rewrites](https://vercel.com/docs/rewrites)

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://YOUR-SERVICE.onrender.com/api/:path*"
    }
  ]
}
```

Save this as `vercel.json` at the repository root if you choose split hosting. The SPA uses in-app navigation at the root URL.

## GitHub Actions

The `Verify EventSphere` workflow installs locked packages, builds the app, applies migrations to a PostgreSQL 16 service and runs the suite with V8 coverage. It uploads the JUnit and HTML coverage artifacts. Pushes and pull requests trigger verification.

For optional continuous delivery, add the Render deploy-hook URL as a GitHub production environment secret named `RENDER_DEPLOY_HOOK`. Restrict the environment to authorized deployers and disable duplicate host-side automatic deployment if you want verification to gate releases. Run the workflow manually on main and select the deploy input. A successful verification job permits the deployment request. Check the deployment result and application URL in Render.

### Hosted CI/CD verification — 12 December 2026

- GitHub Actions verification completed successfully.
- All 31 automated tests passed.
- Production build and PostgreSQL migrations passed.
- JUnit test results and HTML coverage artifacts were generated.
- Production environment configured with deployment restricted to the main branch.
- Render deployment hook configured as an encrypted GitHub environment secret.
- Manually triggered GitHub Actions workflow completed both verification and deployment jobs successfully.
- Render redeployment completed successfully in 1 minute and 11 seconds.
- PostgreSQL data persisted across redeployment.

### Test coverage

| Metric | Coverage |
|---|---:|
| Statements | 88.58% |
| Branches | 81.42% |
| Functions | 87.20% |
| Lines | 90.63% |

### Production verification

- Customer authentication and event discovery verified.
- Name, category, price, date and venue filters verified.
- Ticket booking and cancellation verified.
- Seat inventory reduction and restoration verified.
- Administrator event creation, editing, inventory addition and deletion verified.
- Existing booking history persisted after redeployment.
- All six original events remained available in the catalogue.

### Deployment links

- [Live application](https://eventsphere-j8e0.onrender.com/)
- [GitHub repository](https://github.com/balajigs08/EventSphere)
- [Successful CI/CD workflow](https://github.com/balajigs08/EventSphere/actions/runs/48978402570)

The application runs on Render with Neon PostgreSQL. The free hosting instance may experience cold-start delays after inactivity.

A non-blocking Node.js 20 deprecation warning was reported for GitHub Actions dependencies. Both workflow jobs completed successfully.

### Latest local verification — 12 December 2026

- Prisma Client 7.10.1 generation succeeded.
- TypeScript type checking succeeded.
- Vite production build succeeded.
- Test database migration verification succeeded.
- All 31 automated tests passed.
- Full and production npm audits reported zero vulnerabilities.
- GitHub Actions database environment configuration was updated
  for Prisma 7.

The latest changes have been verified locally on Windows.
