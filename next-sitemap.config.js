/** @type {import('next-sitemap').IConfig} */
const siteUrl =
  process.env.SERVER ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const config = {
  siteUrl,
  generateRobotsTxt: true,
  exclude: [
    "/admin*",
    "/user/*",
    "/login",
    "/signup",
    "/auth-failed",
    "/api/*",
  ],
  robotsTxtOptions: {
    policies: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/user", "/login", "/signup", "/auth-failed", "/api"],
      },
    ],
  },
  // Add every product page to the sitemap straight from MongoDB.
  additionalPaths: async () => {
    if (!process.env.DB_URL) return [];

    let client;
    try {
      const { MongoClient } = await import("mongodb");
      client = new MongoClient(process.env.DB_URL);
      await client.connect();
      const db = client.db(process.env.DB_NAME ?? "ecom");
      const products = await db
        .collection("products")
        .find({}, { projection: { slug: 1 } })
        .toArray();

      return products
        .filter((product) => product.slug)
        .map((product) => ({
          loc: `/product/${product.slug}`,
          changefreq: "weekly",
          priority: 0.7,
        }));
    } catch {
      return [];
    } finally {
      await client?.close().catch(() => {});
    }
  },
};

export default config;