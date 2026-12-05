import { db } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const packet = await db.applicationResume.findUnique({
    where: { applicationId: id },
    select: { pdf: true, filename: true }
  });
  if (!packet) return new Response("No résumé attached.", { status: 404 });
  const filename = packet.filename.replace(/[^a-zA-Z0-9._ -]/g, "_");
  const encodedFilename = encodeURIComponent(packet.filename).replace(/['()*]/g, (char) => "%" + char.charCodeAt(0).toString(16));
  return new Response(new Uint8Array(packet.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="' + filename + '"; filename*=UTF-8' + "''" + encodedFilename,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
