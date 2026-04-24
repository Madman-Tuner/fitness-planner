import { fail, handleError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ templateId: string }> },
) {
  try {
    const { templateId } = await context.params;

    const template = await prisma.planTemplate.findUnique({
      where: { id: templateId },
      select: { id: true },
    });

    if (!template) {
      return fail("Vorlage nicht gefunden.", 404);
    }

    await prisma.planTemplate.delete({
      where: { id: templateId },
    });

    return ok({ success: true });
  } catch (error) {
    return handleError(error);
  }
}
