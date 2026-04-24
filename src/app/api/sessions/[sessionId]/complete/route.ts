import { SessionStatus } from "@prisma/client";

import { fail, handleError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  try {
    const { sessionId } = await context.params;

    const existing = await prisma.workoutSession.findUnique({
      where: { id: sessionId },
    });

    if (!existing) {
      return fail("Session not found", 404);
    }

    if (existing.status === SessionStatus.COMPLETED) {
      return ok(existing);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const session = await tx.workoutSession.update({
        where: { id: sessionId },
        data: {
          status: SessionStatus.COMPLETED,
          endedAt: new Date(),
        },
      });

      await tx.workoutEventLog.create({
        data: {
          sessionId,
          type: "session_completed",
        },
      });

      return session;
    });

    return ok(updated);
  } catch (error) {
    return handleError(error);
  }
}
