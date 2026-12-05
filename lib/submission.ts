import { z } from "zod";

export const submissionChannels = {
  EMPLOYER_PORTAL: "Employer portal",
  LINKEDIN: "LinkedIn",
  INDEED: "Indeed",
  EMAIL: "Email",
  REFERRAL: "Referral",
  OTHER: "Other"
} as const;

export const answerList = z.array(z.object({
  question: z.string().trim().min(1).max(2000),
  answer: z.string().trim().min(1).max(4000)
})).max(50);

const submission = z.object({
  confirmed: z.literal("on"),
  channel: z.enum(["EMPLOYER_PORTAL", "LINKEDIN", "INDEED", "EMAIL", "REFERRAL", "OTHER"]),
  destination: z.union([z.literal(""), z.string().max(2000).url().startsWith("https://")]).transform(value => value || null),
  reference: z.string().trim().max(500).transform(value => value || null),
  questionState: z.enum(["UNKNOWN", "NONE"]),
  answers: z.string().max(12000).transform((value, ctx) => {
    const result = answerList.safeParse(value.split(/\r?\n/).filter(line => line.trim()).map(line => {
      const separator = line.indexOf("=>");
      return separator < 0 ? {} : { question: line.slice(0, separator), answer: line.slice(separator + 2) };
    }));
    if (!result.success) {
      ctx.addIssue({ code: "custom", message: "Use one Question => Answer per line." });
      return z.NEVER;
    }
    return result.data;
  })
}).transform(({confirmed: _confirmed, questionState, ...data}) => ({
  ...data, questionState: data.answers.length ? "RECORDED" : questionState
}));

export function parseSubmission(form: FormData) {
  return submission.safeParse({
    confirmed: form.get("confirmSent"),
    channel: form.get("channel"),
    destination: form.get("destination") ?? "",
    reference: form.get("reference") ?? "",
    questionState: form.get("questionState") ?? "UNKNOWN",
    answers: form.get("answers") ?? ""
  });
}
