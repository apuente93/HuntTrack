const seniority = /\b(?:senior|sr|staff|principal|lead)\b/i;
const engineering = /\b(?:software|full[ -]?stack|back[ -]?end|front[ -]?end|platform|application|api|web)\b/i;
const role = /\b(?:engineer|developer|architect)\b/i;
const exclusions = /\b(?:manager|director|intern|junior|contract|temporary|recruiter|sales|solutions|forward deployed)\b/i;

export function isSeniorEngineeringTitle(title: string) {
  return !exclusions.test(title) && (
    /\b(?:technical lead|software architect)\b/i.test(title) ||
    (seniority.test(title) && engineering.test(title) && role.test(title))
  );
}

export function locationReviewRank(location: string | null) {
  if (!location) return 0;
  if (/\b(?:Boulder|Denver|Broomfield|Louisville, CO|Lafayette, CO|Longmont|Westminster, CO)\b/i.test(location)) return 2;
  if (/\bremote\b/i.test(location)) return 1;
  return 0;
}
