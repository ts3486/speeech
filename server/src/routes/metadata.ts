import { Router } from "express";

import { metadataService } from "../services/metadataService";

export const metadataRouter = Router();

metadataRouter.get("/categories", async (_req, res, next) => {
  try {
    const categories = await metadataService.getCategoriesWithTopics();
    res.json({ categories });
  } catch (error) {
    next(error);
  }
});

metadataRouter.get("/rubrics", async (_req, res, next) => {
  try {
    const rubrics = await metadataService.getRubrics();
    res.json({ rubrics });
  } catch (error) {
    next(error);
  }
});
