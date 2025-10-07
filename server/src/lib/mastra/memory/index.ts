import { Prisma } from "@prisma/client";
import { prisma } from "../../prisma";

type MemoryKey = "preferredLocale" | "lastRubric" | "chronicIssues" | "streaks";

export const mastraMemory = {
  async get(userId: string, key: MemoryKey) {
    const record = await prisma.userMemory.findUnique({
      where: { userId_key: { userId, key } }
    });
    return record ? (record.valueJson as Prisma.JsonValue) : null;
  },

  async set(userId: string, key: MemoryKey, value: Prisma.JsonValue) {
    await prisma.userMemory.upsert({
      where: { userId_key: { userId, key } },
      create: { userId, key, valueJson: value },
      update: { valueJson: value }
    });
  }
};
