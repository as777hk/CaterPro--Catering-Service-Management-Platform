import "dotenv/config";
import { app } from "./app.js";
import { env } from "./config/env.js";

// Vercel's Express runtime uses this default export as the request handler.
export default app;

// Local development keeps a regular Express listener.
if (!process.env.VERCEL) {
  const server = app.listen(env.PORT, () => {
    console.log(`CaterPro API listening on port ${env.PORT}`);
  });
  async function shutdown() {
    server.close(async () => {
      const { mongoClient } = await import("./config/database.js");
      await mongoClient.close();
      process.exit(0);
    });
  }
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
