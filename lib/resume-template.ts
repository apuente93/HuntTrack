import { createHash } from "node:crypto";
import { deflateSync, inflateSync } from "node:zlib";
import { z } from "zod";

export const resumeTemplateSchema = z.object({
  path: z.string().min(1),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  contentObject: z.number().int().positive(),
  bulletX: z.number(),
  topBaseline: z.number(),
  bottomBaseline: z.number(),
  slots: z.array(z.string().nullable()).min(2)
});

type ResumeTemplate = z.infer<typeof resumeTemplateSchema>;

function reorderBullets(content: string, template: ResumeTemplate, rankedIds: string[]) {
  const transform = /\bq\s+0\.75\s+0\s+0\s+-0\.75\s+([\d.]+)\s+([\d.]+)\s+cm\s+BT\b[\s\S]*?\bET\s+Q/g;
  const lines = [...content.matchAll(transform)].flatMap((match) => {
    const matrix = /([\d.]+)\s+([\d.]+)\s+Tm/.exec(match[0]);
    if (!matrix) return [];
    return [{ match, x: Number(match[1]) + 0.75 * Number(matrix[1]), y: Number(match[2]) - 0.75 * Number(matrix[2]) }];
  });
  const marks = lines.filter(({ x, y }) => Math.abs(x - template.bulletX) < 0.02
    && y <= template.topBaseline + 0.02 && y >= template.bottomBaseline - 0.02);
  if (marks.length !== template.slots.length) throw new Error("Template bullet positions did not match.");
  const lastLine = lines.findLast(({ y, x, match }) => match.index >= marks.at(-1)!.match.index
    && x >= template.bulletX && y <= template.bottomBaseline + 0.02 && y >= template.bottomBaseline - 25);
  if (!lastLine) throw new Error("Template bullet ending did not match.");
  const end = lastLine.match.index + lastLine.match[0].length;
  const start = marks[0].match.index;
  const groups = marks.map((mark, index) => {
    const next = marks[index + 1];
    const chunk = content.slice(mark.match.index, next?.match.index ?? end);
    if (chunk.replace(transform, "").trim()) throw new Error("Unexpected drawing commands inside bullet group.");
    return { chunk, y: mark.y, height: next ? mark.y - next.y : 0 };
  });
  // Each group carries the spacing following its last line, including the final bullet.
  const last = groups.at(-1)!;
  last.height = last.y - lastLine.y + 16.42;

  const movable = rankedIds.map((id) => template.slots.indexOf(id)).filter((index) => index !== -1);
  const moveSlots = new Set(movable);
  let choice = 0;
  let nextY = groups[0].y;
  const replacement = groups.map((group, index) => {
    const selected = moveSlots.has(index) ? groups[movable[choice++]] : group;
    const shift = nextY - selected.y;
    nextY -= selected.height;
    return selected.chunk.replace(transform, (text, _x: string, y: string) =>
      text.replace(/(\bq\s+0\.75\s+0\s+0\s+-0\.75\s+[\d.]+\s+)[\d.]+/, (_matched, prefix: string) => prefix + (Number(y) + shift).toFixed(5))
    ).trimEnd();
  }).join("\n");

  return content.slice(0, start) + replacement + content.slice(end);
}

function replacePdfRange(pdf: Buffer, source: string, xrefIndex: number, start: number, end: number, replacement: Buffer) {
  const delta = replacement.length - (end - start);
  const newXref = source.slice(xrefIndex)
    .replace(/^(\d{10})(\s\d{5}\sn\s*)$/gm, (line, offset: string, tail: string) =>
      Number(offset) >= end ? String(Number(offset) + delta).padStart(10, "0") + tail : line)
    .replace(/startxref\s+\d+/, "startxref\n" + (xrefIndex + delta));
  return Buffer.concat([
    pdf.subarray(0, start),
    replacement,
    pdf.subarray(end, xrefIndex),
    Buffer.from(newXref, "latin1")
  ]);
}

function setPdfTitle(pdf: Buffer, title: string) {
  const source = pdf.toString("latin1");
  const xref = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(source)?.[1]);
  const infoId = /\/Info\s+(\d+)\s+0\s+R/.exec(source.slice(xref))?.[1];
  const object = infoId ? source.indexOf("\n" + infoId + " 0 obj\n") : -1;
  const end = object >= 0 ? source.indexOf("endobj", object) : -1;
  if (object < 0 || end < 0 || end >= xref) throw new Error("PDF metadata object not found.");

  const serialized = "<FEFF" + Buffer.from(title, "utf16le").swap16().toString("hex") + ">";
  const info = source.slice(object, end);
  const titleEntry = /(\/Title\s*)(?:\((?:\\.|[^()\\])*\)|<[a-f0-9]+>)/i;
  if (!titleEntry.test(info)) throw new Error("Source résumé title not found.");
  const replacement = info.replace(titleEntry, (_entry, key: string) => key + serialized);
  return replacePdfRange(pdf, source, xref, object, end, Buffer.from(replacement, "latin1"));
}

export function tailorTemplatePdf(pdf: Buffer, template: ResumeTemplate, rankedIds: string[], title: string) {
  if (createHash("sha256").update(pdf).digest("hex") !== template.sha256) {
    throw new Error("The original résumé has changed. Configure a new template before generating.");
  }
  const source = pdf.toString("latin1");
  const xrefIndex = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(source)?.[1]);
  const objectStart = source.indexOf("\n" + template.contentObject + " 0 obj");
  const marker = source.indexOf("stream\n", objectStart);
  const header = source.slice(objectStart, marker);
  const length = Number(/\/Length\s+(\d+)\b/.exec(header)?.[1]);
  const streamStart = marker + "stream\n".length;
  const streamEnd = streamStart + length;
  if (!Number.isSafeInteger(xrefIndex) || !source.startsWith("xref\n", xrefIndex)
    || objectStart < 0 || marker < 0 || !Number.isSafeInteger(length) || length <= 0 || !source.slice(streamEnd).startsWith("\nendstream")) {
    throw new Error("The original PDF does not have the expected stream format.");
  }

  const originalContent = inflateSync(pdf.subarray(streamStart, streamEnd)).toString("latin1");
  const compressed = deflateSync(Buffer.from(reorderBullets(originalContent, template, rankedIds), "latin1"));
  const newHeader = header.replace(/\/Length\s+\d+\b/, "/Length " + compressed.length);
  const replacement = Buffer.concat([Buffer.from(newHeader + "stream\n", "latin1"), compressed]);
  const tailored = replacePdfRange(pdf, source, xrefIndex, objectStart, streamEnd, replacement);
  return setPdfTitle(tailored, title);
}
