# AI logs

This project was built in one long Claude Code session (Opus), with subagents for research, review, adversarial testing and blind labelling.

- `session-3ffcad5c.md` is the main session in order. My prompts are kept word for word, along with Claude's replies. Each tool call is shown on one shortened line, with its result also shortened.
- `subagents/` holds one file per subagent. Each file's heading names the subagent's task.

The session ran out of context several times. Each compaction is marked in the log. Those summaries were written by the model, so they are left out.

The export is produced by `python eval/export_logs.py` from the raw `.jsonl` transcripts. The raw files total about 115 MB, and they also hold the model's hidden reasoning and harness records. The export leaves out:
- screenshots;
- model reasoning;
- harness and system records.

E-mail addresses and anything shaped like an API key are redacted. No API key ever appeared in the session; secrets stayed in a gitignored `.env`.

## Where the human steered (search the main log for these)
- **Plan grilled before any code.** Two grilling rounds (a griller and a defender agent) on the plan. Every locked decision was approved one by one, from identity rules to quota arithmetic. Search: "Grilling round".
- **Our own test labels came first.** The 40 unlabelled threads were hand-labelled blind, from a written policy, before the agent ever ran on them. Search: "UNLABELLED_REVIEW".
- **Honest headline.** results.json reports the worse of two runs. When held-out errors were read, that was recorded as contamination instead of hidden. Search: "held-out look 2".
- **"All caps will always mean angry?"** That question kept the caps net off. It was later turned on with evidence (D058), and finally limited to messages the model reads as frustrated.
- **"fir" can mean "phir".** The user pointed out that capitals are unreliable, so everyday words are left to the model's judgement rather than a keyword. Search: "fir se".
- **Rules rejected on evidence.** "Restore a dropped slot" booked wrong dates on our own labels, so it was removed.
- **A fresh test set to stop overfitting.** 30 new threads, written and labelled by two separate agents; the user reviewed the uncertain labels.
- **A plain-language cockpit.** After the task giver's feedback, the cockpit was rebuilt summary-first for non-technical dealers, in three languages.
