import { db } from "@/lib/db";
import { boardInput, fetchPostings } from "@/lib/discovery";

export async function syncBoard(id: string) {
  const board = await db.companyBoard.findUnique({ where: { id } });
  if (!board) return;
  const startedAt = new Date();
  await db.companyBoard.update({ where: { id }, data: { lastAttemptAt: startedAt } });

  try {
    const postings = await fetchPostings(boardInput.parse(board));
    await db.$transaction(async (tx) => {
      const current = await tx.companyBoard.findUniqueOrThrow({ where: { id } });
      if (current.lastAttemptAt?.getTime() !== startedAt.getTime()) return;
      await tx.jobPosting.updateMany({ where: { boardId: id, available: true }, data: { available: false } });
      for (const posting of postings) {
        await tx.jobPosting.upsert({
          where: { boardId_externalId: { boardId: id, externalId: posting.externalId } },
          create: { ...posting, boardId: id, lastSeenAt: startedAt },
          update: { ...posting, lastSeenAt: startedAt, available: true }
        });
      }
      await tx.companyBoard.update({
        where: { id }, data: { lastSuccessAt: new Date(), lastError: null }
      });
    });
  } catch (error) {
    const message = error instanceof Error && /^Board returned HTTP \d{3}$/.test(error.message)
      ? error.message
      : "Could not read this board. Check the identifier or try again.";
    await db.companyBoard.updateMany({
      where: { id, lastAttemptAt: startedAt }, data: { lastError: message }
    });
  }
}
