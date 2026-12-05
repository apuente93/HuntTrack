import { describe, expect, it } from "vitest";
import { ApplicationStatus, PriorityLevel, WorkType } from "@prisma/client";
import { applicationFormSchema } from "@/lib/validators";

const validPayload = {
  company: "Stripe",
  roleTitle: "Product Manager",
  jobUrl: "https://jobs.stripe.com/pm",
  source: "LinkedIn",
  location: "Remote",
  workType: WorkType.REMOTE,
  salaryNotes: "Target 180k base",
  status: ApplicationStatus.APPLIED,
  priority: PriorityLevel.HIGH,
  dateApplied: "2026-04-10",
  followUpDate: "2026-04-18",
  notes: "Strong fit",
  recruiterContacted: false,
  hiringManagerContacted: false,
  referralAttempted: false,
  recruiterContact: {
    name: "",
    title: "",
    linkedinUrl: "",
    email: "",
    notes: ""
  },
  hiringManagerContact: {
    name: "",
    title: "",
    linkedinUrl: "",
    email: "",
    notes: ""
  },
  referralContact: {
    name: "",
    title: "",
    linkedinUrl: "",
    email: "",
    notes: ""
  }
};

describe("applicationFormSchema", () => {
  it("accepts a valid payload", () => {
    const result = applicationFormSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("rejects missing company", () => {
    const result = applicationFormSchema.safeParse({ ...validPayload, company: "" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid job URL", () => {
    const result = applicationFormSchema.safeParse({ ...validPayload, jobUrl: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid linkedin URL", () => {
    const result = applicationFormSchema.safeParse({
      ...validPayload,
      recruiterContact: {
        ...validPayload.recruiterContact,
        name: "Alex",
        linkedinUrl: "bad-url"
      }
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email", () => {
    const result = applicationFormSchema.safeParse({
      ...validPayload,
      recruiterContact: {
        ...validPayload.recruiterContact,
        name: "Alex",
        email: "bad"
      }
    });
    expect(result.success).toBe(false);
  });
});
