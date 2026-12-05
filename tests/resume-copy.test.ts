import { describe, expect, it } from "vitest";
import { composeResumeCopy, selectResumeCopy } from "@/lib/resume-copy";

const claim = (text: string, evidence: string[]) => ({ text, evidence });
const strategy = {
  roleSignals: ["fullstack"], descriptionSignals: ["finance", "React"],
  headline: claim("Senior Full-Stack Engineer", ["title"]),
  specialization: claim("React", ["react"]),
  summary: claim("Builds React interfaces for finance teams.", ["react"]),
  bullets: [claim("Built React interfaces.", ["react"]), claim("Built production Kotlin services.", ["kotlin"])]
};

describe("evidence-backed résumé copy", () => {
  it("chooses a relevant strategy and omits bullets without approved evidence", () => {
    const facts = new Set(["title", "react"]);
    expect(selectResumeCopy("Senior Software Engineer, Fullstack", "Finance platform using React", [strategy], facts))
      .toMatchObject({ headline: strategy.headline.text, bullets: ["Built React interfaces."] });
  });

  it("skips an unrelated strategy or a summary with missing evidence", () => {
    expect(selectResumeCopy("Staff Backend Engineer", "Finance platform using React", [strategy], new Set(["title", "react"]))).toBeNull();
    expect(selectResumeCopy("Senior Fullstack Engineer", "Finance platform", [strategy], new Set(["title"]))).toBeNull();
  });
});

describe("tailoring outside named presets", () => {
  const experience = [
    "Owned a React dashboard backed by Java and Spring APIs.",
    "Improved API performance by 30% overall and up to 60% in critical flows.",
    "Built real-time market data pipelines using TD Ameritrade."
  ];

  it("selects approved evidence for a title with no named preset", () => {
    const draft = composeResumeCopy(
      "Cloud Reliability Specialist", "Build real-time data pipelines and improve API performance.",
      "Senior Software Engineer", experience
    );
    expect(draft?.headline).toBe("SENIOR SOFTWARE ENGINEER");
    expect(draft?.bullets).toContain(experience[2]);
    expect(draft?.summary).toContain("30% overall and up to 60% in critical flows");
    expect(draft?.bullets).not.toContain(experience[0]);
  });

  it("rejects a posting without substantive evidence overlap", () => {
    expect(composeResumeCopy("Senior Optical Engineer", "Calibrate telescopes and test infrared photonics.", "Senior Software Engineer", experience)).toBeNull();
  });
});

it("uses role-specific summary angles without borrowing unsupported skills from the posting", async () => {
  const { fullSummaryOptions } = await import("@/lib/resume-copy");
  const evidence = [
    "Leveraged AI-assisted development workflows.",
    "Built React features with Java/Spring APIs.",
    "Improved API performance by 30%.",
    "Drove 80% code coverage.",
    "Owned end-to-end development.",
    "Built an AI-powered e-commerce platform.",
    "Verified tax returns via TransUnion."
  ];
  const platform = fullSummaryOptions("Lead AI Engineer", "Build an MCP platform", evidence);
  const deployment = fullSummaryOptions("Forward Deployed Engineer", "Own customer integrations", evidence);
  expect(platform).not.toEqual(deployment);
  expect(platform.join(" ")).not.toContain("MCP");
  expect(fullSummaryOptions("Lead AI Engineer", "Build an MCP platform", [])).toEqual([]);
});
