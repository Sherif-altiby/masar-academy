import { Request, Response, Router } from "express";

import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { adminService } from "./admin.service";
import {
  ListPlatformReviewsQuery,
  ListTeachersQuery,
  ListUsersQuery,
  createSubjectSchema,
  createTeacherSchema,
  listPlatformReviewsQuerySchema,
  listTeachersQuerySchema,
  listUsersQuerySchema,
  updateSubjectSchema,
} from "./admin.validations";

const router = Router();

// Every route in this module is admin-only.
router.use(requireAuth, requireRole("ADMIN"));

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