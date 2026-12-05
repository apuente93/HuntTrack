"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { syncBoard } from "@/lib/board-sync";
import { boardInput } from "@/lib/discovery";

export async function addBoard(form: FormData) {
  const parsed = boardInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) throw new Error("Enter a company, provider, and valid board identifier.");
  const { company, provider, boardKey } = parsed.data;
  await db.companyBoard.upsert({
    where: { provider_boardKey: { provider, boardKey } },
    create: parsed.data,
    update: { company }
  });
  revalidatePath("/discovery/employers");
}

export async function refreshBoard(id: string) {
  await syncBoard(id);
  revalidatePath("/discovery/employers");
}
