// Integration tests run Convex functions in memory (convex-test). Outside services are stubbed:
// fetch to n8n answers 202 unless a test says otherwise; Cloudinary is stubbed per test.
import { vi } from "vitest";

vi.stubEnv("SEED_ADMIN_EMAIL", "seed-admin@example.com");
vi.stubEnv("INVITATION_EXPIRY_DAYS", "7");
vi.stubEnv("APP_BASE_URL", "http://localhost:3000");
vi.stubEnv("N8N_WEBHOOK_BASE_URL", "http://n8n.test/webhook");
vi.stubEnv("LENDLOOP_TO_N8N_SECRET", "test-secret-convex-to-n8n");
vi.stubEnv("N8N_TO_LENDLOOP_SECRET", "test-secret-n8n-to-convex");
vi.stubEnv("RETRY_DELAYS_SECONDS", "60,300,900");
vi.stubEnv("ATTEMPT_TIMEOUT_SECONDS", "120");
vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo-cloud");
vi.stubEnv("CLOUDINARY_API_KEY", "key");
vi.stubEnv("CLOUDINARY_API_SECRET", "secret");
vi.stubEnv("CLOUDINARY_UPLOAD_PRESET", "lendloop-signed");
vi.stubEnv("CLOUDINARY_FOLDER", "lendloop-test");
