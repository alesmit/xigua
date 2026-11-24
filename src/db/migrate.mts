// Applies the SQL migrations in ./drizzle. Run with `pnpm db:migrate`.
// Uses drizzle-orm only, so it works in production where dev dependencies
// (drizzle-kit) may be absent.
import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const client = postgres(process.env.DATABASE_URL!, { max: 1 });
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
await client.end();
console.log("Migrations applied.");
