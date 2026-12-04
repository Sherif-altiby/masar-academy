import { Request, Response, Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { submitQuizAttemptSchema } from "../lessons/lessons.validation";
import { quizzesService } from "./quizzes.service";

const router = Router();

router.use(requireAuth, requireRole("STUDENT"));

router.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const quiz = await quizzesService.getForTaking(String(req.params.id), req.user!.id);
    res.json({ success: true, data: { quiz } });
  })
);

router.get(
  "/:id/attempts",
  asyncHandler(async (req: Request, res: Response) => {
    const attempts = await quizzesService.myAttempts(req.user!.id, String(req.params.id));
    res.json({ success: true, data: { attempts } });
  })
);

router.post(
  "/:id/attempts",
  validate({ body: submitQuizAttemptSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await quizzesService.submitAttempt(req.user!.id, String(req.params.id), req.body);
    res.json({ success: true, data: result });
  })
);

export const quizzesRoutes = router;
