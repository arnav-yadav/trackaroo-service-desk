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
