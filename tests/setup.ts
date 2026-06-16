// Test-only environment. Provides every required config var with safe values
// so buildContainer() succeeds without a live database or network. The pg pool
// is lazy, so no real connection is ever opened during tests.
process.env.NODE_ENV = "test";
process.env.PORT = "3000";
process.env.SERVICE_NAME = "agx-backend-test";
process.env.LOG_LEVEL = "error";
process.env.POSTGRES_HOST = "localhost";
process.env.POSTGRES_PORT = "5432";
process.env.POSTGRES_USER = "test";
process.env.POSTGRES_PASSWORD = "test";
process.env.POSTGRES_DB = "test";
process.env.JWKS_URI = "https://example.com/.well-known/jwks.json";
process.env.JWT_ISSUER = "https://example.com/";
process.env.ORCHESTRATOR_SECURITY_TOKEN = "test-internal-token";
