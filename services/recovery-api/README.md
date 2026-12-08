# Beacon Recovery API

The API is an Azure Functions v4 Node/TypeScript service. Its documented contract
is served from `GET /api/openapi.json`.

## Local development

From the repository root, start the Cosmos DB Linux emulator and Azurite with
`docker compose -f services/recovery-api/docker-compose.yml up -d`. Then run
`npm run build --workspace @beacon/recovery-api`,
`npm test --workspace @beacon/recovery-api`, and
`npm start --workspace @beacon/recovery-api` (Azure Functions Core Tools required).
`local.settings.json` selects local providers only through the exact
`AZURE_FUNCTIONS_ENVIRONMENT=Development` value; its signing key is generated
ephemerally and is not suitable for production.

## Production configuration

Set `AZURE_FUNCTIONS_ENVIRONMENT` to a non-Development value, provide an HTTPS
`COSMOS_ENDPOINT`, `AZURE_STORAGE_ACCOUNT` (or HTTPS `STORAGE_ACCOUNT_URL`), and
`JWT_SIGNING_KEY` with at least 32 bytes of random material. Configure
`JWT_ISSUER` and `JWT_AUDIENCE` for the deployment. Cosmos and Blob SDK access
uses the Function App managed identity; connection strings are never used by
production providers.

Provision the Cosmos database named by `COSMOS_DATABASE_NAME` with:

- The `COSMOS_RECORDS_CONTAINER` container partitioned by `/ownerId`.
- The `COSMOS_USERS_CONTAINER` container partitioned by `/email`, with a unique
  key on `/email` to prevent duplicate account creation races.

The API groups recovery IDs, devices, history, consent, ownership checks, and
handoffs in the owner-partitioned records container. Each user record contains
only the account profile and a scrypt password hash. Platform handoffs only
return fixed allowlisted official URLs and record an owner-consented handoff;
the API does not collect device location or contact platform recovery APIs.
