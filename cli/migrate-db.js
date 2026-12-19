import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import dns from "node:dns";
import { MongoClient } from "mongodb";

const dnsServers = (process.env.DNS_SERVERS ?? "")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);
if (dnsServers.length > 0) dns.setServers(dnsServers);

// One-time migration: local MongoDB -> the DB_URL target (Atlas).
// Copies every collection as-is, preserving _id values, so product image
// URLs (/api/product/image/<id>) and user/order references stay valid.
// Safe to re-run: documents are upserted by _id.

const SOURCE_URL = "mongodb://127.0.0.1:27017";
const TARGET_URL = process.env.DB_URL;
const DB_NAME = process.env.DB_NAME ?? "ecom";

async function main() {
  if (!TARGET_URL) {
    console.error("DB_URL is not set in .env.local");
    process.exit(1);
  }

  const source = new MongoClient(SOURCE_URL);
  const target = new MongoClient(TARGET_URL);

  try {
    await source.connect();
    await target.connect();
    console.log(`Migrating "${DB_NAME}" from local MongoDB to Atlas...\n`);

    const src = source.db(DB_NAME);
    const dst = target.db(DB_NAME);

    if (process.env.RESET_TARGET === "1") {
      // The Atlas user may not have dropDatabase rights, so clear documents
      // collection by collection instead (indexes are kept).
      const targetNames = (
        await dst.listCollections({}, { nameOnly: true }).toArray()
      )
        .map((c) => c.name)
        .filter((name) => !name.startsWith("system."));

      for (const name of targetNames) {
        await dst.collection(name).deleteMany({});
      }
      console.log(
        `  ! target cleared: ${targetNames.join(", ") || "nothing to clear"}\n`
      );
    }

    const collections = (
      await src.listCollections({}, { nameOnly: true }).toArray()
    )
      .map((c) => c.name)
      .filter((name) => !name.startsWith("system."));

    for (const name of collections) {
      const docs = await src.collection(name).find({}).toArray();
      if (docs.length === 0) {
        console.log(`  · ${name}: empty — skipped`);
        continue;
      }

      const ops = docs.map((doc) => ({
        replaceOne: {
          filter: { _id: doc._id },
          replacement: doc,
          upsert: true,
        },
      }));

      const result = await dst
        .collection(name)
        .bulkWrite(ops, { ordered: false });
      console.log(
        `  ✓ ${name}: ${docs.length} docs (${result.upsertedCount} new, ${result.matchedCount} existing)`
      );
    }

    console.log("\nMigration complete. Target DB is ready.");
  } finally {
    await source.close();
    await target.close();
  }
}

main().catch((error) => {
  console.error("\nMigration failed:", error.message);
  process.exit(1);
});