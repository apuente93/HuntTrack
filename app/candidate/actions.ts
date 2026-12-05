"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";

export async function reviewFact(id: string, form: FormData) {
  const action = z.enum(["approve", "revoke"]).parse(form.get("review"));
  const review = action === "approve"
    ? { approvedAt: new Date(), approvedWording: z.string().trim().min(1).max(2000).parse(form.get("wording")) }
    : { approvedAt: null, approvedWording: null };
  await db.candidateFact.update({ where: { id }, data: review });
  revalidatePath("/candidate");
}
