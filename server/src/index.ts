import { createServer } from "http";
import { config as loadEnv } from "dotenv";

import { createApp } from "./server";

loadEnv();

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";

async function bootstrap() {
  const app = await createApp();
  const server = createServer(app);

  server.listen(port, host, () => {
    console.log(`[server] listening on http://${host}:${port}`);
  });
}

void bootstrap();
