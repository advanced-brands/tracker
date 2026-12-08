# Integration Handoff

## Backend
- Project: `services/recovery-api/` (Azure Functions v4, Node 24, TypeScript)
- Start: `npm start --workspace @beacon/recovery-api` (`func start`, port `7071`)
- Build: `npm run build --workspace @beacon/recovery-api`
- Tests: `npm test --workspace @beacon/recovery-api`
- Health: `GET /api/health`
- OpenAPI: `GET /api/openapi.json`
- Auth: registration/login/logout/current-user at `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`; login uses an HttpOnly `beacon_session` cookie. Production requires `JWT_SIGNING_KEY`, `JWT_ISSUER`, `JWT_AUDIENCE`.

## Frontend
- Project: `services/recovery-portal/`
- Dev: `npm --prefix services/recovery-portal run dev` (Vite, port `5173`, host/iframe enabled)
- Build: `npm --prefix services/recovery-portal run build`
- Tests: `npm test --workspace @beacon/recovery-portal`
- API seam to swap: `src/api/index.ts` (`mockClient` → live client)
- Replace/delete mock assets: `src/api/mockClient.ts`, `src/mocks/data.ts`, `src/api/previewState.ts`, `src/components/DevStateSwitcher.tsx`, `src/types/domain.ts` (move required contracts to shared types). Update `src/hooks/useApiResource.ts`, auth hooks, and mock-oriented tests that import the preview-state module.
- Use same-origin `/api` proxy to Functions `http://localhost:7071`; send cookies with credentialed requests. No provider credentials or location data in requests.
- Auth UI files: `src/hooks/useAuth.tsx`, `src/pages/LoginPage.tsx`, `src/pages/CreateAccountPage.tsx`; first-load identity is mock-only and must become cookie-session lookup.

## API route inventory
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/recovery-ids`
- `GET /api/devices`
- `POST /api/devices`
- `POST /api/devices/{deviceId}/ownership-checks`
- `POST /api/devices/{deviceId}/handoffs`
- `GET /api/devices/{deviceId}/history`
- `GET /api/account/consent`
- `PATCH /api/account/consent`

`ApiClient` has UI-derived methods without dedicated routes (`getDevice`, `getOverview`, `listHistory`, `listPlatforms`). Implement these by composing owner-scoped routes and static platform metadata; no extra provider APIs. Map UI `official-account-recovery` to API `account-recovery`; handoff body must include `consent: true` and a fixed action enum.

## Persistence / shared contracts
- Database: Cosmos DB (`COSMOS_ENDPOINT`, `COSMOS_DATABASE_NAME`, `COSMOS_RECORDS_CONTAINER`, `COSMOS_USERS_CONTAINER`); local emulator selected only for exact `AZURE_FUNCTIONS_ENVIRONMENT=Development` using `COSMOS_CONNECTION_STRING`.
- Blob Storage: Azurite only in Development (`STORAGE_CONNECTION_STRING`); production managed identity + HTTPS `STORAGE_ACCOUNT_URL` / `AZURE_STORAGE_ACCOUNT`.
- Cosmos containers: owner-partitioned records (`/ownerId`); users partitioned by `/email`, unique email. Local containers auto-initialize in `src/services/cosmosDatabaseService.ts`.
- Migration tool/directory: none (Cosmos document containers; no SQL migration framework). Production container provisioning is documented in `services/recovery-api/README.md`.
- **NO seed data**. Do not add demo accounts, devices, or recovery records to persistent storage.
- Shared types/schemas: `services/shared/` package `@beacon/shared`; frontend can import compiled shared exports. API includes shared sources in its compiled `dist/` via relative imports.

## Safety and service classification
- Essential: Azure Functions API, Cosmos DB, Blob Storage.
- Only owner-authenticated records and consented fixed-URL handoffs to official Apple/Google/Microsoft recovery services.
- No covert tracking, phone-number geolocation, permission bypass, provider credential collection, location permission requests, or unverified provider APIs.

## Local verification note
- `npm run build`, `npm test`, API lint/format checks, and `npm audit` passed after scaffold.
- Docker and Azure Functions Core Tools were not available for local emulator/runtime smoke testing.
