import { syncBoard } from "@/lib/board-sync";
import { db } from "@/lib/db";

const starterBoards = [
  { company: "Stripe", provider: "greenhouse", boardKey: "stripe" },
  { company: "Ashby", provider: "ashby", boardKey: "ashby" },
  { company: "Palantir", provider: "lever", boardKey: "palantir" }
];

async function main() {
  if (process.argv.slice(2).includes("--starter-boards")) {
    for (const board of starterBoards) {
      const { provider, boardKey } = board;
      await db.companyBoard.upsert({
        where: { provider_boardKey: { provider, boardKey } },
        create: board,
        update: {}
      });
    }
  }

  const boards = await db.companyBoard.findMany({ orderBy: { company: "asc" } });
  if (boards.length === 0) {
    console.log("No boards are configured. Use --starter-boards or add boards in HuntTrack.");
    return;
  }

  for (const board of boards) {
    await syncBoard(board.id);
    const result = await db.companyBoard.findUniqueOrThrow({
      where: { id: board.id }, select: { lastError: true }
    });
    if (result.lastError) {
      console.error(board.company + ": " + result.lastError);
      process.exitCode = 1;
      continue;
    }
    const count = await db.jobPosting.count({ where: { boardId: board.id, available: true } });
    console.log(board.company + ": " + count + " open postings");
  }
}

main().catch(() => {
  console.error("Discovery failed. Check the local database and try again.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
