import { readFile } from "node:fs/promises";

import { fail } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_CERT_PATH = "/caddy-data/caddy/pki/authorities/local/root.crt";

export async function GET() {
  const certificatePath = process.env.CADDY_ROOT_CERT_PATH || DEFAULT_CERT_PATH;

  try {
    const certificate = await readFile(certificatePath);

    return new Response(certificate, {
      status: 200,
      headers: {
        "Content-Type": "application/x-x509-ca-cert",
        "Content-Disposition": 'attachment; filename="caddy-local-root.crt"',
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error) {
      const code = String((error as { code?: string }).code);
      if (code === "ENOENT" || code === "EACCES") {
        return fail("TLS-Root-Zertifikat nicht gefunden. Prüfe Caddy und CADDY_ROOT_CERT_PATH.", 404);
      }
    }

    return fail("Zertifikat konnte nicht bereitgestellt werden.", 500);
  }
}
