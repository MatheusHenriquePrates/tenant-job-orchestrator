/**
 * Seed an extra user into the database.
 *
 *   pnpm seed:user owner@example.com "Some Person" platform_admin tenant-slug
 *
 * Password is read from STDIN (or prompted). Bcrypt cost 10.
 */

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import readline from "node:readline";

import { db, schema } from "../src/lib/db";
import type { UserRole } from "../src/lib/schema";

function usage(): never {
  console.error(
    "Usage: pnpm seed:user <email> <name> <role> [tenant-slug]\n" +
      "  role: platform_admin | platform_operator | tenant_admin | tenant_operator",
  );
  process.exit(1);
}

async function readPassword(): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
  return new Promise((resolve) => rl.question("Password: ", (p) => {
    rl.close();
    resolve(p);
  }));
}

async function main() {
  const [email, name, roleArg, tenantSlug] = process.argv.slice(2);
  if (!email || !name || !roleArg) usage();

  const validRoles: UserRole[] = ["platform_admin", "platform_operator", "tenant_admin", "tenant_operator"];
  if (!validRoles.includes(roleArg as UserRole)) usage();
  const role = roleArg as UserRole;

  const password = await readPassword();
  if (!password) {
    console.error("password is required");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [user] = await db
    .insert(schema.users)
    .values({ email, name, role, passwordHash })
    .returning({ id: schema.users.id });

  if (tenantSlug) {
    const [tenant] = await db
      .select()
      .from(schema.tenants)
      .where(eq(schema.tenants.slug, tenantSlug))
      .limit(1);
    if (!tenant) {
      console.error(`tenant slug "${tenantSlug}" not found`);
      process.exit(1);
    }
    await db.insert(schema.userTenants).values({ userId: user.id, tenantId: tenant.id });
  }

  console.log(`created user ${user.id} email=${email} role=${role}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
