export type Verdict = "apply" | "hold" | "skip" | "check";
export type Priority = "now" | "normal" | "low";

export type ScoreInput = {
  company: string;
  title: string;
  location?: string;
  level?: string;
  yearsMin?: number;
  salaryMin?: number;
  salaryMax?: number;
  currency?: "usd" | "inr" | "gbp" | "unknown";
  sponsorship?: string;
  postedDaysAgo?: number;
  requisition?: string;
  source?: "linkedin" | "portal" | "direct" | "other";
  employment?: "full_time" | "contract" | "part_time" | "intern" | "other";
  notes?: string;
};

export type ScoreResult = {
  verdict: Verdict;
  priority: Priority;
  reasons: string[];
  bannedProject: boolean;
};

const REFERRAL_COMPANIES = ["amazon", "adobe", "uber", "doordash", "tesla"];
const COMPANY_SKIPS = [
  "tiktok",
  "spirit airlines",
  "palantir",
  "valsea",
  "new ivy",
  "anaxee",
  "perplexity",
  "claude corps",
  "durr",
];
const BIG_EMPLOYERS = [
  "american express",
  "amex",
  "apple",
  "google",
  "meta",
  "microsoft",
  "amazon",
  "adobe",
  "salesforce",
  "oracle",
  "nvidia",
  "intel",
  "uber",
  "walmart",
  "goldman",
  "jpmorgan",
  "jp morgan",
  "servicenow",
  "atlassian",
  "mastercard",
  "cisco",
  "ibm",
  "sap",
  "netflix",
  "paypal",
  "visa",
  "morgan stanley",
  "deutsche bank",
  "barclays",
  "hsbc",
  "flipkart",
];
const HOLDS: { company: string; requisition: string; label: string }[] = [
  { company: "amazon", requisition: "10609827", label: "Amazon Robotics Sortation Boston" },
  { company: "uber", requisition: "305519", label: "Uber Delivery Scientist II" },
  { company: "tesla", requisition: "282146", label: "Tesla MLE Battery Manufacturing Optimus Austin" },
];

const SENIOR = /\b(senior|sr\.?|staff|principal|lead|manager|director|head)\b/i;
const DATA_SCIENTIST = /data scientist/i;
const SCIENTIST = /scientist/i;
const RESEARCH = /research/i;
const CONSULTING = /consult/i;
const VLSI = /\bvlsi\b/i;
const CLEARANCE = /clearance|us citizen|u\.s\. citizen|citizenship required|must be a citizen|secret\b/i;
const TARGET = /\b(data scientist|machine learning|ml engineer|mle\b|ai engineer|applied ai|mlops|ml ops)\b/i;
const AI_SIGNAL = /\b(ai|ml|machine learning|llm|genai|generative)\b/i;
const SOFTWARE = /software engineer/i;
const QUANT = /\bquant/i;
const APPLIED_SCIENTIST = /applied scientist/i;
const BANNED = /voice-agent-tester/i;

function norm(value: string | undefined): string {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function has(haystack: string, needle: string): boolean {
  return haystack.includes(needle);
}

function region(location: string): "us" | "india" | "uk" | "other" | "unknown" {
  const text = norm(location);
  if (text === "") return "unknown";
  if (/\b(india|hyderabad|bengaluru|bangalore|visakhapatnam)\b/.test(text)) return "india";
  if (/\b(uk|united kingdom|london|england)\b/.test(text)) return "uk";
  if (/\b(united states|usa|us|remote)\b/.test(text)) return "us";
  if (/\b(al|ak|az|ar|ca|co|ct|dc|de|fl|ga|hi|ia|id|il|in|ks|ky|la|ma|md|me|mi|mn|mo|ms|mt|nc|nd|ne|nh|nj|nm|nv|ny|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|va|vt|wa|wi|wv|wy)\b/.test(text)) {
    return "us";
  }
  return "other";
}

export function scoreJob(input: ScoreInput): ScoreResult {
  const company = norm(input.company);
  const title = `${input.title} ${input.level ?? ""}`;
  const notes = input.notes ?? "";
  const reasons: string[] = [];
  const bannedProject = BANNED.test(`${input.title}\n${notes}`);
  const state: { verdict: Verdict; priority: Priority } = {
    verdict: "apply",
    priority: "normal",
  };

  const skip = (reason: string) => {
    state.verdict = "skip";
    reasons.push(reason);
  };
  const hold = (reason: string) => {
    if (state.verdict !== "skip") state.verdict = "hold";
    reasons.push(reason);
  };
  const check = (reason: string) => {
    if (state.verdict === "apply") state.verdict = "check";
    reasons.push(reason);
  };

  if (bannedProject) {
    reasons.push("Banned project text is present. Remove it. Do not repeat the name.");
  }

  if (COMPANY_SKIPS.some((name) => has(company, name))) {
    skip("Company is on the do-not-pursue list.");
  }
  if (has(company, "julius baer") && TARGET.test(title) && /\bmle\b|machine learning engineer/i.test(title)) {
    skip("Julius Baer MLE is on the do-not-pursue list.");
  }
  if (has(company, "fifth third") && QUANT.test(title)) {
    skip("Fifth Third Quant is on the do-not-pursue list.");
  }
  if (has(company, "expedia") && APPLIED_SCIENTIST.test(title)) {
    skip("Expedia Applied Scientist is on the do-not-pursue list.");
  }
  if ((has(company, "hpe") || has(company, "hewlett packard")) && input.source === "linkedin") {
    skip("HPE from a LinkedIn sweep is on the do-not-pursue list.");
  }
  if (CLEARANCE.test(`${title} ${notes} ${input.sponsorship ?? ""}`)) {
    skip("Citizenship or clearance is required.");
  }
  if (CONSULTING.test(`${company} ${title}`)) {
    skip("Consulting roles and firms are out.");
  }
  if (VLSI.test(`${company} ${title} ${notes}`)) {
    skip("VLSI is out.");
  }
  if (SENIOR.test(input.title)) {
    skip("Senior, staff, principal, lead, and manager titles are out.");
  }
  if (SCIENTIST.test(title) && !DATA_SCIENTIST.test(title)) {
    skip("Scientist titles are out unless the title is Data Scientist.");
  }
  if (RESEARCH.test(title)) {
    const years = input.yearsMin;
    if (years === undefined) {
      check("Research role with no level. Keep it only if it is entry level, 0 to 1 years.");
    } else if (years > 1) {
      skip("Research roles are out unless they are entry level, 0 to 1 years.");
    }
  }

  const target =
    TARGET.test(title) || (SOFTWARE.test(title) && AI_SIGNAL.test(`${title} ${notes}`));
  if (state.verdict !== "skip" && !target) {
    skip("Title is outside Data Scientist, ML Engineer, AI Engineer, Applied AI, MLOps, and AI software.");
  }

  const matchedHold = HOLDS.find(
    (item) => has(company, item.company) && (input.requisition ?? "").includes(item.requisition),
  );
  if (matchedHold) {
    hold(`Current referral hold: ${matchedHold.label} ${matchedHold.requisition}.`);
  } else if (state.verdict !== "skip" && REFERRAL_COMPANIES.some((name) => has(company, name)) && target) {
    hold("Amazon, Adobe, Uber, DoorDash, and Tesla perfect fits stay on referral. Apply directly only when this is not the best recent fit.");
  }

  const years = input.yearsMin;
  if (state.verdict !== "skip" && years !== undefined && years > 2) {
    check("Asks for more than 2 years. Master's plus 1 year is the good band. Bachelor's plus 3 years is lower priority.");
    state.priority = "low";
  }

  const place = region(input.location ?? "");
  const big = BIG_EMPLOYERS.some((name) => has(company, name));
  if (state.verdict !== "skip" && place === "india" && !big) {
    skip("India is only for big multinationals with high salaries.");
  }
  if (state.verdict !== "skip" && place === "uk" && !big) {
    skip("UK is only for big companies that sponsor.");
  }
  if (state.verdict !== "skip" && place === "uk") {
    const sponsor = norm(input.sponsorship);
    if (sponsor.includes("no sponsor") || sponsor.includes("cannot sponsor")) {
      skip("This UK role does not sponsor.");
    } else if (sponsor === "") {
      check("UK needs an honest sponsorship answer. Confirm the posting sponsors.");
    }
  }
  if (state.verdict !== "skip" && place === "other") {
    skip("Location is outside the US, allowed India employers, and sponsoring UK companies.");
  }
  if (state.verdict !== "skip" && place === "unknown") {
    check("Location is missing. US anywhere is in scope.");
  }

  const currency = input.currency ?? "unknown";
  const lowPay = input.salaryMax ?? input.salaryMin;
  if (state.verdict !== "skip" && currency === "usd" && lowPay !== undefined && lowPay < 90000) {
    skip("US pay is under 90K.");
  }
  if (state.verdict !== "skip" && currency === "usd" && input.salaryMin !== undefined && input.salaryMin >= 120000) {
    reasons.push("Pay is in the 120K to 160K sweet spot or higher.");
  }

  if (input.postedDaysAgo !== undefined) {
    if (input.postedDaysAgo <= 2 && state.verdict !== "skip") {
      if (state.priority !== "low") state.priority = "now";
      reasons.push("Posted in the last 48 hours.");
    } else if (input.postedDaysAgo > 15) {
      state.priority = "low";
      reasons.push("Older than 15 days. Fresher posts come first.");
    }
  }

  if (input.employment === "part_time" && state.verdict === "apply") {
    state.priority = "low";
    reasons.push("Part-time is a side bet only.");
  }
  if (input.employment === "intern" && state.verdict !== "skip") {
    check("Internship is not the paid full-time target. Keep it only as a side bet.");
    state.priority = "low";
  }

  if (reasons.length === 0) {
    reasons.push("Entry DS, ML, or AI role inside the search rules.");
  }

  return {
    verdict: state.verdict,
    priority: state.priority,
    reasons,
    bannedProject,
  };
}
