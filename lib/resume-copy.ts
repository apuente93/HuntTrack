import { z } from "zod";

export const resumeCopySchema = z.object({
  headline: z.string().min(1),
  specialization: z.string().min(1),
  summary: z.string().min(1),
  bullets: z.array(z.string().min(1)).min(1).max(6)
});

const copyChoiceSchema = z.object({
  evidence: z.array(z.string()).min(1),
  text: z.string().min(1)
});

export const resumeStrategySchema = z.object({
  roleSignals: z.array(z.string()).min(1),
  descriptionSignals: z.array(z.string()).min(1),
  headline: copyChoiceSchema,
  specialization: copyChoiceSchema,
  summary: copyChoiceSchema,
  bullets: z.array(copyChoiceSchema).min(1).max(6)
});

type Strategy = z.infer<typeof resumeStrategySchema>;

export function selectResumeCopy(title: string, description: string, strategies: Strategy[], approved: ReadonlySet<string>) {
  const contains = (text: string, signal: string) => text.toLowerCase().includes(signal.toLowerCase());
  const supports = (claim: Strategy["summary"]) => claim.evidence.every((id) => approved.has(id));
  const matches = strategies
    .filter((strategy) => strategy.roleSignals.some((signal) => contains(title, signal))
      && strategy.descriptionSignals.some((signal) => contains(description, signal))
      && [strategy.headline, strategy.specialization, strategy.summary].every(supports))
    .map((strategy) => ({
      strategy,
      score: strategy.descriptionSignals.filter((signal) => contains(description, signal)).length
    }))
    .sort((a, b) => b.score - a.score);
  const strategy = matches[0]?.strategy;
  if (!strategy) return null;
  const bullets = strategy.bullets.filter(supports).map((bullet) => bullet.text);
  const candidate = resumeCopySchema.safeParse({
    headline: strategy.headline.text, specialization: strategy.specialization.text,
    summary: strategy.summary.text, bullets
  });
  return candidate.success ? candidate.data : null;
}

const genericWords = new Set((
  "years experience excellent looking strong knowledge working work technical technology software engineer engineers engineering " +
  "development developer building built using ability systems teams across platform platforms team skills relevant include including " +
  "products business design developing deliver delivery solutions support company responsible requirements role ability proven customer " +
  "about with that from have will your their through other this what such process maintain related senior staff principal lead " +
  "the and for are was were has had but not one all can our you its any per via into over under when where which than then more most who how"
).split(" "));

function evidenceTokens(text: string) {
  return new Set(
    (text.toLowerCase().match(/[a-z][a-z+#.]{2,}/g) ?? [])
      .map((word) => word.replace(/\.$/, ""))
      .filter((word) => !genericWords.has(word))
  );
}

export function composeResumeCopy(
  title: string,
  description: string,
  actualTitle: string,
  experience: string[]
) {
  const requirements = evidenceTokens(title + " " + description);
  const matches = experience.map((text) => ({
    text,
    overlap: [...evidenceTokens(text)].filter((word) => requirements.has(word))
  })).sort((a, b) => b.overlap.length - a.overlap.length);
  const supported = matches.filter((entry) => entry.overlap.length > 0);
  const overlap = [...new Set(supported.flatMap((entry) => entry.overlap))];
  if (!actualTitle || overlap.length < 2) return null;

  const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
  const sentence = (text: string) => {
    const clean = normalize(text);
    return /[.!?]$/.test(clean) ? clean : clean + ".";
  };
  const strongest = supported.slice(0, 2).map((entry) => sentence(entry.text));
  const focus = overlap.filter((word) => /^(?:react|java|aws|spring|api[s]?|typescript|python|performance|latency|financial|mobile|backend|frontend|data|testing)$/i.test(word));
  const labels = focus.map((word) => /^(?:aws|apis?)$/i.test(word) ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1));
  const summary = strongest.join(" ");
  return resumeCopySchema.parse({
    headline: actualTitle.toUpperCase(),
    specialization: labels.length ? [...new Set(labels)].slice(0, 3).join(" | ") : "Application Development",
    summary: summary.length <= 340 ? summary : strongest[0],
    bullets: supported.slice(0, 5).map(({ text }) => sentence(text))
  });
}

const summaryAngles = [
  {
    signal: /\b(mcp|model context protocol|open.weight models)\b/i,
    requires: [/ai-assisted development/i, /react.*(?:java|spring)/i, /api performance by 30%/i, /80% code coverage/i, /end-to-end development/i],
    text: "Senior software engineer with a background in financial platforms, API performance, and AI-assisted development. At Western Union, I build React experiences and Java/Spring services and own delivery through production. I bring hands-on experience improving reliability in critical flows, strengthening test coverage, and using AI tools to accelerate engineering delivery."
  },
  {
    signal: /\b(treasury|reconciliation|capital orchestration|erp)\b/i,
    requires: [/react.*(?:java|spring)/i, /api performance by 30%/i, /tax return.*transunion/i, /real-time data pipelines/i],
    text: "Senior software engineer building financial applications, APIs, and data integrations. At Western Union, I ship React experiences and Java/Spring services and improve performance across critical customer flows. My prior work integrated third-party data into public-sector tax workflows, and a technical project gave me hands-on experience building real-time market data pipelines."
  },
  {
    signal: /\b(servicenow|public.sector|government applications|mission and business requirements)\b/i,
    requires: [/tax return.*transunion/i, /react.*(?:java|spring)/i, /end-to-end development/i, /80% code coverage/i],
    text: "Senior software engineer delivering enterprise web applications, APIs, and systems integrations. I led delivery of a public-sector tax verification application that integrated TransUnion data, then took ownership of Western Union web and mobile features from design through deployment. My work combines hands-on implementation, production accountability, and disciplined engineering quality."
  },
  {
    signal: /\b(agentic data plane|streaming data|data pipelines)\b/i,
    requires: [/real-time data pipelines/i, /react.*(?:java|spring)/i, /end-to-end development/i, /ai-powered e-commerce/i],
    text: "Senior software engineer with hands-on experience in APIs, data integration, and production delivery. At Western Union, I own full-stack web and mobile work from requirements through deployment. In independent projects, I built real-time market data pipelines and an AI-powered e-commerce product, bringing a practical builder's perspective to integrations and end-to-end delivery."
  },
  {
    signal: /\b(forward deployed|customer deployments|customer integrations)\b/i,
    requires: [/ai-assisted development/i, /react.*(?:java|spring)/i, /end-to-end development/i, /ai-powered e-commerce/i],
    text: "Senior software engineer building customer-facing products and integrations from requirements through production. At Western Union, I deliver React web and mobile features with Java/Spring APIs. My project work includes an AI-powered e-commerce product, complementing experience translating user needs into practical software and using AI-assisted workflows to accelerate delivery."
  },
  {
    signal: /\b(commercial intelligence|application engineering squad|sayari)\b/i,
    requires: [/ai-assisted development/i, /react.*(?:java|spring)/i, /80% code coverage/i, /ai-powered e-commerce/i, /end-to-end development/i],
    text: "Senior software engineer delivering production applications and improving engineering quality. At Western Union, I own web and mobile work end to end, pairing React interfaces with Java/Spring services and disciplined testing. I also built an AI-powered e-commerce product and use AI-assisted development in engineering workflows to shorten delivery cycles."
  },
  {
    signal: /\b(ai|agentic|llm|applied ai|model evaluation|mcp)\b/i,
    requires: [/ai-assisted development/i, /react.*(?:java|spring)/i, /api performance by 30%/i, /80% code coverage/i],
    text: "Senior software engineer building financial software and customer-facing platforms at Western Union. I ship React experiences and Java/Spring services, improve API performance and reliability, and use AI-assisted development to shorten delivery cycles. My work combines end-to-end ownership, disciplined testing, and a practical approach to introducing AI into engineering workflows."
  },
  {
    signal: /\b(finance|financial|fintech|erp|payments?|reconciliation|treasury|capital)\b/i,
    requires: [/react.*(?:java|spring)/i, /api performance by 30%/i, /tax return.*transunion/i],
    text: "Senior software engineer building financial software across customer-facing platforms, backend services, and data integrations. At Western Union, I deliver web and mobile capabilities with React and Java/Spring and improve API performance on critical flows. Earlier work in government tax systems combined enterprise integration, end-to-end product delivery, and measurable outcomes."
  },
  {
    signal: /\b(backend|back-end|distributed|platform|integration|reliability|services?)\b/i,
    requires: [/react.*(?:java|spring)/i, /api performance by 30%/i, /80% code coverage/i, /end-to-end development/i],
    text: "Senior software engineer focused on backend APIs, platform reliability, and full-stack delivery. At Western Union, I own core customer experiences from design through deployment and build Java and Spring services behind React web and mobile features. I improve API latency in critical flows and raise software quality through disciplined testing, coverage, and engineering practices."
  },
  {
    signal: /\b(full[- ]?stack|frontend|front-end|react|web|software engineer)\b/i,
    requires: [/react.*(?:java|spring)/i, /end-to-end development/i, /api performance by 30%/i, /ai-assisted development/i],
    text: "Senior software engineer delivering full-stack customer experiences across web and mobile platforms. At Western Union, I build React interfaces and Java/Spring APIs, own work from requirements through production, and improve performance in critical customer flows. I also apply AI-assisted engineering practices to accelerate delivery while maintaining reliability and code quality."
  }
];

export function fullSummaryOptions(title: string, description: string, evidence: string[]) {
  return summaryAngles
    .filter(angle => angle.signal.test(title + " " + description)
      && angle.requires.every(pattern => evidence.some(fact => pattern.test(fact))))

    .map(angle => angle.text);
}
