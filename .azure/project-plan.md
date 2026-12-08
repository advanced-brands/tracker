# Project Plan

**Status**: Awaiting Integration
**Created**: 2026-12-04
**Mode**: NEW

---

## 1. Project Overview

**Goal**: Build an owner-authorized recovery portal that gives users a universal recovery ID for devices across Apple, Google/Android, and Microsoft/Windows. The portal verifies ownership without collecting provider credentials, stores device enrollment and recovery status, and directs users to official platform recovery services.

**App Type**: SPA + API

**API Login**: Yes

**Mode**: NEW

**Deployment Plan**: No deployment plan found

---

## 2. Backend - Azure Functions

| Component | Technology |
|-----------|------------|
| **Language** | TypeScript |
| **Runtime** | Node |
| **Framework** | Azure Functions |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |
| **Orchestration** | docker-compose |

The API uses owner-authenticated endpoints for recovery ID issuance, device enrollment, ownership challenges, and status updates. Provider credentials are never accepted or stored. Supported recovery actions are exposed as verified handoffs to official Apple, Google/Android, and Microsoft/Windows services; the application does not implement covert tracking, phone-number geolocation, permission bypass, or unverified provider APIs.

---

## 3. Frontend — Web App

| Component | Technology |
|-----------|------------|
| **Language** | TypeScript |
| **Framework** | React + Vite |
| **Package Manager** | npm |
| **Test Runner** | vitest |
| **Mocking Library** | vi.mock |
| **Test Command** | npm test |

The portal provides a clear recovery workflow, authenticated owner dashboard, and explicit consent for every supported action.

---

## 4. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|-------------|----------------------|-----------------------|----------------|
| Azure Functions | Owner-authorized recovery APIs and recovery-ID issuance | `FUNCTIONS_WORKER_RUNTIME` | `node` | Essential |
| CosmosDB | Store recovery IDs, device enrollments, ownership checks, and recovery status | `COSMOS_CONNECTION_STRING` | `AccountEndpoint=https://localhost:8081/;AccountKey=...` | Essential |
| Blob Storage | Azure Functions runtime storage and device/document artifacts | `STORAGE_CONNECTION_STRING` | `UseDevelopmentStorage=true` | Essential |

---

## 5. Prerequisites

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | recovery-api, recovery-portal | ✅ | v24.19.0 |
| npm | recovery-api, recovery-portal | ✅ | 11.17.0 |
| Git | * | ✅ | git version 2.54.0.windows.1 |
| Azure Functions Core Tools | recovery-api | ❓ | Unknown |
| Azure CLI | * | ❓ | Unknown |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Docker | CosmosDB, Blob Storage | ❓ | Unknown |
| Docker Compose | CosmosDB, Blob Storage | ❓ | Unknown |
| ms-azuretools.vscode-azurefunctions | recovery-api | ❓ | Unknown |
| ms-azuretools.vscode-cosmosdb | CosmosDB | ❓ | Unknown |
| dbaeumer.vscode-eslint | recovery-api, recovery-portal | ❓ | Unknown |

Double-check all ❓ tools before proceeding.

---

## 6. Design System & UI

**Component Library**: Fluent UI v9

**Style Direction**: Calm, trustworthy owner-support console using deep navy surfaces, clear teal actions, and restrained status colors. Keep dense device information scannable while emphasizing consent, identity verification, and official-platform handoffs.

**Typography**: Segoe UI Variable

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#185ABD` | Recovery actions, active navigation, links, and owner confirmation controls |
| `accent` | `#0F766E` | Verified status, platform handoff highlights, and positive guidance |
| `surface` | `#F4F7FB` | Page background and low-emphasis panels |
| `text` | `#172033` | Primary labels, device names, and recovery instructions |
| `muted` | `#64748B` | Captions, timestamps, platform identifiers, and helper text |
| `border` | `#D9E2F0` | Card boundaries, form fields, table dividers, and navigation rules |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Recovery Overview | `/` | Summarize recovery IDs and enrolled devices | header, nav, sidebar, main, kpi, card-list, actions |
| Add a Device | `/devices/new` | Enroll a phone, tablet, or laptop and choose a platform | header, nav, sidebar, main, form, split(a|b), action-bar |
| Device Recovery | `/devices/:deviceId/recovery` | Verify ownership and route to an official recovery action | header, nav, main, two-column(a+b), tabs, action-bar |
| Recovery History | `/history` | Review device status changes and completed owner actions | header, nav, sidebar, main, table, actions |
| Account & Consent | `/account` | Manage sign-in, consent, and recovery preferences | header, nav, sidebar, main, form, action-bar |

### Sample Content

Recovery Overview — device:
| Device | Platform | Recovery ID | Status |
| Beth's iPhone 15 | Apple | RCV-APPLE-82K4 | Verified |
| Family iPad Air | Apple | RCV-APPLE-61M9 | Verification pending |
| Surface Laptop 5 | Microsoft/Windows | RCV-MSOFT-44P2 | Recovery ready |
| Pixel 9 Pro | Google/Android | RCV-GOOGLE-73T8 | Verified |

Add a Device — form: Device nickname: "Travel laptop" · Platform: Microsoft/Windows · Device type: Laptop · Serial or account reference: Optional non-public identifier

Device Recovery — record: Surface Laptop 5 · Microsoft/Windows · RCV-MSOFT-44P2 · Ownership method: Official Microsoft account recovery · Status: Ready for official handoff

Recovery History — action:
| Date | Device | Action | Result |
| 2026-12-04 | Beth's iPhone 15 | Ownership verification | Completed |
| 2026-12-02 | Surface Laptop 5 | Official Microsoft recovery handoff | Redirected |
| 2026-11-29 | Pixel 9 Pro | Ownership verification | Completed |

Account & Consent — sign-in: Authenticated Microsoft account · recovery notifications: Enabled · credential collection: Never · location permissions: Not requested

---

## 7. Project Structure

```
project-root/
├── .azure/
│   └── project-plan.md
├── .env.example
├── .gitignore
├── package.json
├── services/
│   ├── recovery-api/
│   │   ├── host.json
│   │   ├── local.settings.json
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── functions/
│   │       ├── services/
│   │       │   ├── interfaces/
│   │       │   ├── config.ts
│   │       │   └── registry.ts
│   │       ├── errors/
│   │       └── middleware/
│   ├── recovery-portal/
│   │   ├── package.json
│   │   ├── vite.config.ts
│   │   └── src/
│   │       ├── api/
│   │       ├── components/
│   │       ├── pages/
│   │       └── hooks/
│   └── shared/
│       ├── package.json
│       ├── types/
│       └── schemas/
```

---

## 8. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|--------------|---------------|-------------|
| 1 | GET | `/api/health` | Health check | — | `{ status, services }` | 200, 503 |
| 2 | POST | `/api/recovery-ids` | Issue a universal recovery ID | `{ ownerId }` | `{ recoveryId, status }` | 201, 422, 401 |
| 3 | GET | `/api/devices` | List owner devices | — | `{ devices }` | 200, 401 |
| 4 | POST | `/api/devices` | Enroll a device | `{ nickname, platform, deviceType, reference? }` | `{ device, recoveryId }` | 201, 422, 401 |
| 5 | POST | `/api/devices/{deviceId}/ownership-checks` | Start an official ownership verification flow | `{ method }` | `{ checkId, status, officialServiceUrl }` | 200, 422, 403, 404 |
| 6 | POST | `/api/devices/{deviceId}/handoffs` | Record an official recovery-service handoff | `{ platformAction }` | `{ handoffId, status, officialServiceUrl }` | 201, 422, 403, 404 |
| 7 | GET | `/api/devices/{deviceId}/history` | Read owner-visible recovery history | — | `{ events }` | 200, 401, 404 |
| 8 | PATCH | `/api/account/consent` | Update recovery consent preferences | `{ recoveryNotifications, locationRequests }` | `{ consent }` | 200, 422, 401 |

All errors use:
```json
{ "error": { "code": "NOT_FOUND", "message": "Resource was not found", "details": null } }
```

---

## 9. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create the migrations
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification
