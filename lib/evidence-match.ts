const skills = [
  ["Java", /\bjava\b/i],
  ["React", /\breact(?:js)?\b/i],
  ["Spring", /\bspring(?: boot)?\b/i],
  ["AWS", /\baws\b/i],
  ["APIs", /\bapis?\b/i],
  ["Financial systems", /\b(?:financial|payments?|fintech)\b/i],
  ["TypeScript", /\btypescript\b/i],
  ["Python", /\bpython\b/i],
  ["Kotlin", /\bkotlin\b/i],
  ["Kubernetes", /\bkubernetes\b/i],
  ["Go", /\b(?:golang|[Gg]o (?:services|development|experience))\b/]
] as const;

export function matchEvidence(description: string, evidence: string[]) {
  return skills.flatMap(([skill, pattern]) => {
    if (!pattern.test(description)) return [];
    return [{ skill, evidence: evidence.find((wording) => pattern.test(wording)) ?? null }];
  });
}
