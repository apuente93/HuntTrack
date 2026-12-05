"use server";

import { revalidatePath } from "next/cache";
import { importLinkedInAlerts } from "@/lib/import-linkedin-alerts";
import { maxAlertText } from "@/lib/linkedin-alerts";

export async function pasteLinkedInAlerts(_state: string, form: FormData) {
  const text = form.get("alerts");
  if (typeof text !== "string" || !text.trim() || text.length > maxAlertText) return "Paste alert text or job links first.";

  try {
    const { found, added } = await importLinkedInAlerts(text);
    if (!found) return "No direct LinkedIn job links found. Paste a link from the alert.";
    revalidatePath("/discovery");
    return added + " added to the job review inbox. " + (found - added) + " already saved.";
  } catch {
    return "Could not import alerts. Try a smaller batch.";
  }
}
