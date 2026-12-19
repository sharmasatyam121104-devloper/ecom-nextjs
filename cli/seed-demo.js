import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

import dns from "node:dns";
import bcrypt from "bcrypt";
import { MongoClient } from "mongodb";

const dnsServers = (process.env.DNS_SERVERS ?? "")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);
if (dnsServers.length > 0) dns.setServers(dnsServers);

const DEMO_PRODUCTS = [
  {
    title: "Aura Wireless Headphones",
    description:
      "Over-ear wireless headphones with active noise cancellation, plush memory-foam cushions and up to 30 hours of battery life. Matte black finish with USB-C fast charging.",
    price: 8999,
    discount: 25,
    quantity: 18,
    image: "/products/demo-headphones.jpg",
  },
  {
    title: "Minimal Steel Watch",
    description:
      "A clean everyday watch — stainless steel case, white dial and a soft brown leather strap. Water resistant to 50 metres.",
    price: 5499,
    discount: 15,
    quantity: 12,
    image: "/products/demo-watch.jpg",
  },
  {
    title: "Cloudstep Sneakers",
    description:
      "Low-top leather sneakers with a cushioned midsole and breathable lining — designed for all-day comfort.",
    price: 4499,
    discount: 20,
    quantity: 25,
    image: "/products/demo-sneakers.jpg",
  },
  {
    title: "Trek Leather Backpack",
    description:
      "Full-grain leather backpack with a padded laptop sleeve, brass hardware and a roomy main compartment. Built to age beautifully.",
    price: 6999,
    discount: 10,
    quantity: 9,
    image: "/products/demo-backpack.jpg",
  },
  {
    title: "Noir Sunglasses",
    description:
      "Matte black acetate frames with UV400-protected lenses. A timeless silhouette that pairs with everything.",
    price: 2499,
    discount: 30,
    quantity: 30,
    image: "/products/demo-sunglasses.jpg",
  },
  {
    title: "Ceramic Coffee Mug",
    description:
      "Hand-finished matte ceramic mug in warm sand. Holds 350 ml of your favourite brew — microwave and dishwasher safe.",
    price: 799,
    discount: 0,
    quantity: 40,
    image: "/products/demo-mug.jpg",
  },
  {
    title: "KeyForge Mechanical Keyboard",
    description:
      "Compact 75% mechanical keyboard with white PBT keycaps, an aluminium frame and hot-swappable switches.",
    price: 7499,
    discount: 12,
    quantity: 15,
    image: "/products/demo-keyboard.jpg",
  },
  {
    title: "Indigo Denim Jacket",
    description:
      "Classic trucker jacket in mid-wash denim with a comfortable regular fit, double chest pockets and metal shank buttons.",
    price: 3299,
    discount: 18,
    quantity: 20,
    image: "/products/demo-jacket.jpg",
  },
{
    title: "Orbit Smart Air Fryer",
    description:
      "4.5L digital air fryer with 8 preset modes, rapid-air crisping and a dishwasher-safe basket. Matte black finish with touch controls.",
    price: 8999,
    discount: 15,
    quantity: 20,
    image: "/products/demo-air-fryer.jpg",
  },
  {
    title: "Lumen Electric Kettle",
    description:
      "1.7L brushed stainless-steel kettle with rapid boil, auto shut-off and boil-dry protection. Cool-touch handle and 360° swivel base.",
    price: 2499,
    discount: 20,
    quantity: 35,
    image: "/products/demo-kettle.jpg",
  },
];

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

async function upsertUser(users, { fullname, email, password, role, address }) {
  const existing = await users.findOne({ email });
  if (existing) {
    console.log(`  · ${email} already exists — skipped`);
    return;
  }

  const now = new Date();
  await users.insertOne({
    fullname,
    email,
    password: await bcrypt.hash(password, 12),
    role,
    ...(address ? { address } : {}),
    createdAt: now,
    updatedAt: now,
    __v: 0,
  });
  console.log(`  ✓ ${role} created: ${email} / ${password}`);
}

async function main() {
  const DB_URL = process.env.DB_URL;
  const DB_NAME = process.env.DB_NAME ?? "ecom";

  if (!DB_URL) {
    console.error("DB_URL is not set. Add it to .env.local first.");
    process.exit(1);
  }

  const client = new MongoClient(DB_URL);

  try {
    await client.connect();
    const db = client.db(DB_NAME);
    console.log(`Connected to ${DB_NAME}\n`);

    console.log("Users:");
    await upsertUser(db.collection("users"), {
      fullname: "Demo Customer",
      email: "user@demo.com",
      password: "user123",
      role: "user",
      address: {
        mobile: "9876543210",
        street: "221B Baker Street",
        area: "Koramangala",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560034",
      },
    });
    await upsertUser(db.collection("users"), {
      fullname: "Store Admin",
      email: "admin@demo.com",
      password: "admin123",
      role: "admin",
    });

    console.log("\nProducts:");
    const products = db.collection("products");
    const now = Date.now();

    for (const [index, product] of DEMO_PRODUCTS.entries()) {
      const slug = slugify(product.title);
      const existing = await products.findOne({ slug });
      if (existing) {
        console.log(`  · ${product.title} already exists — skipped`);
        continue;
      }

      const createdAt = new Date(now - index * 1000);
      await products.insertOne({
        ...product,
        slug,
        createdAt,
        updatedAt: createdAt,
        __v: 0,
      });
      console.log(`  ✓ ${product.title}`);
    }

    console.log("\nDone. Log in with either demo account above.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("\nSeed failed:", error.message);
  process.exit(1);
});