import { Request, Response, Router } from "express";

import { asyncHandler } from "../../utils/asyncHandler";
import { levelsService } from "./levels.service";

/** Public: list of study levels (used by course filters and forms). */
const router = Router();

router.get(
  "/",
  asyncHandler(async (_req: Request, res: Response) => {
    const levels = await levelsService.list();
    res.json({ success: true, data: { levels } });
  })
);

export const levelsRoutes = router;
