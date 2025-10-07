import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.test", override: true });

process.env.USE_MOCK_LLM = process.env.USE_MOCK_LLM ?? "true";
process.env.USE_MOCK_AZURE = process.env.USE_MOCK_AZURE ?? "true";
process.env.MASTRA_TRACING_ENABLED = process.env.MASTRA_TRACING_ENABLED ?? "false";
