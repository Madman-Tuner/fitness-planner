import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const json = await request.json();
  return schema.parse(json);
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleError(error: unknown) {
  if (error instanceof ZodError) {
    return fail(error.issues[0]?.message ?? "Validation failed", 422);
  }

  if (error instanceof Error) {
    return fail(error.message, 400);
  }

  return fail("Unexpected error", 500);
}
