import { FAA_HOLDOVER_PDF_URL } from "@/features/holdover-advisory/data/faa-chart-pages";

const MAX_PDF_BYTES = 15 * 1024 * 1024;
let cachedPdf: ArrayBuffer | null = null;

export async function GET() {
  if (!cachedPdf) {
    let response: Response;
    try {
      response = await fetch(FAA_HOLDOVER_PDF_URL, {
        method: "GET",
        headers: {
          Accept: "application/pdf",
          "User-Agent": "ThriveHoldoverAdvisory/development",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      return Response.json(
        { error: "The FAA holdover publication could not be retrieved." },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return Response.json(
        { error: "The FAA holdover publication could not be retrieved." },
        { status: 502 },
      );
    }

    const declaredLength = Number(response.headers.get("content-length") ?? "0");
    if (declaredLength > MAX_PDF_BYTES) {
      return Response.json(
        { error: "The FAA holdover publication exceeded the allowed size." },
        { status: 502 },
      );
    }

    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_PDF_BYTES) {
      return Response.json(
        { error: "The FAA holdover publication exceeded the allowed size." },
        { status: 502 },
      );
    }

    const header = new TextDecoder().decode(bytes.slice(0, 5));
    if (!header.startsWith("%PDF")) {
      return Response.json(
        { error: "The FAA response was not a PDF publication." },
        { status: 502 },
      );
    }
    cachedPdf = bytes;
  }

  return new Response(cachedPdf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "no-store",
      "Content-Disposition": 'inline; filename="FAA-Holdover-Tables.pdf"',
    },
  });
}
