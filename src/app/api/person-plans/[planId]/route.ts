import { SessionStatus } from "@prisma/client";

import { fail, handleError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ planId: string }> },
) {
  try {
    const { planId } = await context.params;

    const plan = await prisma.personPlan.findUnique({
      where: { id: planId },
      select: {
        id: true,
        sessions: {
          where: { status: SessionStatus.ACTIVE },
          select: { id: true },
          take: 1,
        },
      },
    });

    if (!plan) {
      return fail("Plan nicht gefunden.", 404);
    }

    if (plan.sessions.length > 0) {
      return fail("Plan kann nicht gelöscht werden, solange ein Training aktiv ist.", 409);
    }

    await prisma.personPlan.delete({
      where: { id: planId },
    });

    return ok({ success: true });
  } catch (error) {
    return handleError(error);
  }
}
