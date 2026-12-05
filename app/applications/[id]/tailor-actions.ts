"use server";

import { revalidatePath } from "next/cache";
import { generateTailoredResume } from "@/lib/tailored-resume";

export async function tailorApplication(id: string, _state: string, _formData: FormData) {
  try {
    const result = await generateTailoredResume(id);
    revalidatePath("/applications/" + id);
    return result;
  } catch {
    return "Could not tailor the résumé. Try again.";
  }
}
