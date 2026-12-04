import { prisma } from "../../db";
import { ApiError } from "../../utils/apiError";

export const levelsService = {
  async list() {
    const levels = await prisma.level.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: { _count: { select: { courses: true } } },
    });
    return levels.map((l) => ({
      id: l.id,
      name: l.name,
      order: l.order,
      courseCount: l._count.courses,
      createdAt: l.createdAt,
    }));
  },

  async create(input: { name: string; order?: number }) {
    const exists = await prisma.level.findUnique({ where: { name: input.name } });
    if (exists) throw ApiError.conflict("هذه المرحلة موجودة بالفعل");
    const order =
      input.order ?? ((await prisma.level.aggregate({ _max: { order: true } }))._max.order ?? 0) + 1;
    return prisma.level.create({ data: { name: input.name, order } });
  },

  async update(id: string, input: { name?: string; order?: number }) {
    const level = await prisma.level.findUnique({ where: { id } });
    if (!level) throw ApiError.notFound("المرحلة غير موجودة");
    if (input.name && input.name !== level.name) {
      const taken = await prisma.level.findUnique({ where: { name: input.name } });
      if (taken) throw ApiError.conflict("هذه المرحلة موجودة بالفعل");
    }
    return prisma.level.update({ where: { id }, data: input });
  },

  async remove(id: string) {
    const level = await prisma.level.findUnique({
      where: { id },
      include: { _count: { select: { courses: true } } },
    });
    if (!level) throw ApiError.notFound("المرحلة غير موجودة");
    if (level._count.courses > 0) {
      throw ApiError.conflict("لا يمكن حذف مرحلة مرتبطة بدورات، انقل الدورات لمرحلة أخرى أولاً");
    }
    await prisma.level.delete({ where: { id } });
    return { deleted: true, levelId: id };
  },
};
