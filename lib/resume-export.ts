import { createHash } from "node:crypto";
import { link, lstat, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";

export const desktopResumeDirectory = join(homedir(), "Desktop", "Job Search 2026");

export async function exportApplicationResume(
  packet: { applicationId: string; filename: string; sha256: string; pdf: Uint8Array; replaceSha256?: string },
  directory = desktopResumeDirectory
) {
  const { applicationId, filename, sha256, pdf } = packet;
  if (!filename || filename === "." || filename === ".." || basename(filename) !== filename || /[\\\u0000-\u001f\u007f]/.test(filename)) {
    throw new Error("Invalid application résumé filename.");
  }
  if (!/^[a-z\d_-]+$/i.test(applicationId) || createHash("sha256").update(pdf).digest("hex") !== sha256) {
    throw new Error("The application résumé could not be verified.");
  }

  await mkdir(directory, { recursive: true, mode: 0o700 });
  const staging = await mkdtemp(join(directory, ".hunttrack-"));
  const stagedFile = join(staging, "resume.pdf");

  async function publish(path: string) {
    try {
      await link(stagedFile, path);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      return (await lstat(path)).isFile() && Buffer.from(pdf).equals(await readFile(path));
    }
  }

  try {
    await writeFile(stagedFile, pdf, { mode: 0o600 });
    const path = join(directory, filename);
    if (await publish(path)) return path;
    if (packet.replaceSha256 && (await lstat(path)).isFile()
      && createHash("sha256").update(await readFile(path)).digest("hex") === packet.replaceSha256) {
      await rename(stagedFile, path);
      return path;
    }

    const versionDirectory = join(directory, applicationId + "-" + sha256);
    await mkdir(versionDirectory, { recursive: true, mode: 0o700 });
    const versionPath = join(versionDirectory, filename);
    if (await publish(versionPath)) return versionPath;
    throw new Error("A different file already occupies the résumé export path.");
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
