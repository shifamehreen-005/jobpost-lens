import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

import { scoreJob } from "../lib/score.js";

export default defineTool({
  description:
    "Score one job posting against Shifa's look-through rules. Call this before telling her to apply, hold, or skip. Pass only fields you can see. Do not guess salary, years, date, or sponsorship.",
  effect: "read",
  inputSchema: z.object({
    company: z.string(),
    title: z.string(),
    location: z.string().optional(),
    level: z.string().optional(),
    yearsMin: z.number().optional(),
    salaryMin: z.number().optional(),
    salaryMax: z.number().optional(),
    currency: z.enum(["usd", "inr", "gbp", "unknown"]).optional(),
    sponsorship: z.string().optional(),
    postedDaysAgo: z.number().optional(),
    requisition: z.string().optional(),
    source: z.enum(["linkedin", "portal", "direct", "other"]).optional(),
    employment: z.enum(["full_time", "contract", "part_time", "intern", "other"]).optional(),
    notes: z.string().optional(),
  }),
  execute(input) {
    return scoreJob(input);
  },
});
