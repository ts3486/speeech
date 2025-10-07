import { prisma } from "../lib/prisma";

export const metadataService = {
  async getCategoriesWithTopics() {
    const categories = await prisma.category.findMany({
      include: {
        topics: {
          select: { id: true, text: true, difficulty: true, locale: true }
        }
      },
      orderBy: { name: "asc" }
    });

    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      topics: category.topics
    }));
  },

  async getRubrics() {
    const rubrics = await prisma.rubric.findMany({
      orderBy: [{ id: "asc" }, { version: "desc" }]
    });

    return rubrics.map((rubric) => ({
      id: rubric.id,
      name: rubric.name,
      version: rubric.version,
      json: rubric.json
    }));
  }
};
