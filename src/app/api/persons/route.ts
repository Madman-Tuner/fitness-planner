import { handleError, ok, parseBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { personSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, personSchema);
    const person = await prisma.person.create({
      data: {
        name: body.name,
      },
    });

    return ok(person, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
