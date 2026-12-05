type ConfirmedAnswers = ReadonlyMap<string, string>;

const sponsorship = "(?:employment |visa |work visa )?sponsorship";
const location = "(?: (?:in|for employment in) the (?:united states|us))?";
const required = "(?:require|need)";
const combined = new RegExp("^will you now or in the future " + required + " " + sponsorship + location + "$");
const future = new RegExp("^will you " + required + " " + sponsorship + " in the future" + location + "$");
const current = new RegExp("^do you (?:currently )?" + required + " " + sponsorship + location + "$");

export function resolveScreeningQuestion(question: string, confirmed: ConfirmedAnswers): string | null {
  const normalized = question.toLowerCase().replace(/u\.s\.(?:a\.)?/g, "us").replace(/[^a-z0-9 ]/g, " ").replace(/ +/g, " ").trim();
  const get = (key: string) => {
    const value = confirmed.get(key)?.trim().toLowerCase();
    return value === "yes" ? "Yes" : value === "no" ? "No" : null;
  };

  // Without explicit country context, this matcher is only for verified U.S. applications.
  const appliesNow = get("us_sponsorship_now");
  const appliesLater = get("us_sponsorship_future");
  if (combined.test(normalized)) {
    if (appliesNow === null || appliesLater === null) return null;
    return appliesNow === "Yes" || appliesLater === "Yes" ? "Yes" : "No";
  }
  if (future.test(normalized)) return appliesLater;
  if (current.test(normalized)) return appliesNow;
  return null;
}
