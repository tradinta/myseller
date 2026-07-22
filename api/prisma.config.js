const { defineConfig, env } = require("prisma/config");
const dotenv = require("dotenv");
const { resolve } = require("path");

dotenv.config({ path: resolve(__dirname, "../.env"), override: true });
dotenv.config({ path: resolve(__dirname, "../../.env"), override: true });
dotenv.config({ path: resolve(__dirname, "./.env"), override: true });

module.exports = defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
});
