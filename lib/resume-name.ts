const filenamePart = (value: string) =>
  value.normalize("NFC").replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, 80).trim();

export function resumeDocumentTitle(name: string, company: string) {
  return [filenamePart(name), filenamePart(company), "Resume"].filter(Boolean).join(" ");
}
