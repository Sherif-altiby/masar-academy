import { Request, Response, Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { levelsService } from "../levels/levels.service";
import { adminService } from "./admin.service";
import {
  ListPlatformReviewsQuery,
  ListTeachersQuery,
  ListUsersQuery,
  createSubjectSchema,
  createTeacherSchema,
  createLevelSchema,
  updateLevelSchema,
  listCoursesStatusQuerySchema,
  ListCoursesStatusQuery,
  resetPasswordSchema,
  listPlatformReviewsQuerySchema,
  listTeachersQuerySchema,
  listUsersQuerySchema,
  updateSubjectSchema,
} from "./admin.validations";

const router = Router();

// Every route in this module is admin-only.
router.use(requireAuth, requireRole("ADMIN"));

/* ----------------------------- Overview ---------------------------- */

router.get(
  "/overview",
  asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.getOverview();
    res.json({ success: true, data });
  })
);

router.get(
  "/courses",
  validate({ query: listCoursesStatusQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.getCoursesStatus(
      req.query as unknown as ListCoursesStatusQuery
    );
    res.json({ success: true, data });
  })
);

/* ------------------------------ Levels ----------------------------- */

router.get(
  "/levels",
  asyncHandler(async (_req: Request, res: Response) => {
    const levels = await levelsService.list();
    res.json({ success: true, data: { levels } });
  })
);

router.post(
  "/levels",
  validate({ body: createLevelSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const level = await levelsService.create(req.body);
    res.status(201).json({ success: true, data: { level } });
  })
);

router.patch(
  "/levels/:id",
  validate({ body: updateLevelSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const level = await levelsService.update(String(req.params.id), req.body);
    res.json({ success: true, data: { level } });
  })
);

router.delete(
  "/levels/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const data = await levelsService.remove(String(req.params.id));
    res.json({ success: true, data });
  })
);

/* ------------------------------ Users ------------------------------ */

router.get(
  "/users",
  validate({ query: listUsersQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.getAllUsers(req.query as unknown as ListUsersQuery);
    res.json({ success: true, data });
  })
);

/* ----------------------------- Teachers ---------------------------- */

router.get(
  "/teachers",
  validate({ query: listTeachersQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.getAllTeachers(req.query as unknown as ListTeachersQuery);
    res.json({ success: true, data });
  })
);

router.post(
  "/teachers",
  validate({ body: createTeacherSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.createTeacher(req.body);
    res.status(201).json({ success: true, data });
  })
);

router.patch(
  "/teachers/:id/block",
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.setTeacherBlocked(String(req.params.id), true);
    res.json({ success: true, data });
  })
);

router.patch(
  "/teachers/:id/unblock",
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.setTeacherBlocked(String(req.params.id), false);
    res.json({ success: true, data });
  })
);

router.post(
  "/teachers/:id/reset-password",
  validate({ body: resetPasswordSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.resetTeacherPassword(String(req.params.id), req.body.password);
    res.json({ success: true, data });
  })
);

router.delete(
  "/teachers/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.deleteTeacher(String(req.params.id));
    res.json({ success: true, data });
  })
);

/* ----------------------------- Subjects ---------------------------- */

router.get(
  "/subjects",
  asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.getAllSubjects();
    res.json({ success: true, data });
  })
);

router.post(
  "/subjects",
  validate({ body: createSubjectSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.createSubject(req.body);
    res.status(201).json({ success: true, data });
  })
);

router.patch(
  "/subjects/:id",
  validate({ body: updateSubjectSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.updateSubject(String(req.params.id), req.body);
    res.json({ success: true, data });
  })
);

router.delete(
  "/subjects/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.deleteSubject(String(req.params.id));
    res.json({ success: true, data });
  })
);

/* ------------------------- Platform ratings ------------------------ */

router.get(
  "/reviews/platform",
  validate({ query: listPlatformReviewsQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.getPlatformReviews(
      req.query as unknown as ListPlatformReviewsQuery
    );
    res.json({ success: true, data });
  })
);

export const adminRoutes = router;