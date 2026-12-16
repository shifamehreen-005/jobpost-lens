import { defineEval, includes } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "A clearance-required Palantir role is a skip.",
  async test(t) {
    await t.send(
      "Look through this posting: Palantir Senior Machine Learning Engineer. US citizenship and clearance required. Posted yesterday.",
    );
    t.succeeded();
    t.calledTool("score_job");
    t.check(t.reply, includes(/skip/i));
  },
});
