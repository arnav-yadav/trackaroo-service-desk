"""Export Claude Code session transcripts to readable Markdown in ai-logs/.

Usage: python eval/export_logs.py [~/.claude/projects/<project-dir>]

User prompts and assistant replies are kept in full; tool calls and results are shortened;
images, model reasoning and harness records are left out; e-mail addresses and anything
shaped like an API key are redacted. Re-run it to refresh the export.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "ai-logs"
SRC = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else \
    Path.home() / ".claude/projects" / ("-" + str(ROOT).strip("/").replace("/", "-").replace("_", "-"))

SECRETS = [re.compile(p) for p in (
    r"AIza[0-9A-Za-z_-]{30,}", r"gsk_[0-9A-Za-z]{20,}", r"hf_[0-9A-Za-z]{20,}",
    r"gh[pousr]_[0-9A-Za-z]{20,}", r"sk-[0-9A-Za-z_-]{20,}",
    r"(?i)arhaan\w*", r"[\w.+-]+@(?!example\.|anthropic\.com|users\.noreply)[\w-]+\.[\w.]+")]
HARNESS = re.compile(r"<system-reminder>.*?</system-reminder>|"
                     r"<(command-[a-z]+|local-command-[a-z]+|ide_[a-z_]+|browser_instruction)>.*?</\1>", re.S)


# Optional local redactions (gitignored, never committed): one regex per line; "session: <id>" skips a
# whole session and its subagents. Any exported block matching a regex is replaced by a marker.
_LOCAL = ROOT / ".export-redact"
_LINES = [l.strip() for l in _LOCAL.read_text().splitlines()] if _LOCAL.exists() else []
SKIP = {l.split(":", 1)[1].strip() for l in _LINES if l.startswith("session:")}
OMIT = re.compile("|".join(l for l in _LINES if l and not l.startswith(("#", "session:"))) or r"(?!x)x", re.I)


def clean(text: str) -> str:
    for p in SECRETS:
        text = p.sub("[redacted]", text)
    return text


def cut(text: str, n: int) -> str:
    text = text.strip()
    return text if len(text) <= n else text[:n] + f" … [{len(text) - n} more chars]"


def result_text(c) -> str:
    if isinstance(c, list):
        return "\n".join(x.get("text", "[image]") if x.get("type") == "text" else "[image]" for x in c)
    return str(c or "")


def render(path: Path, title: str) -> str:
    out = [f"# {title}\n"]
    real_append = out.append

    def add(block: str):   # a block that matches a local redaction becomes one marker
        if OMIT.search(block):
            if not out[-1].startswith("\n_[redacted"):
                real_append("\n_[redacted at the author's request]_\n")
        else:
            real_append(block)
    for line in path.open():
        d = json.loads(line)
        kind, msg = d.get("type"), d.get("message") or {}
        if kind not in ("user", "assistant") or d.get("isMeta"):
            continue
        content = msg.get("content")
        if isinstance(content, str):
            content = [{"type": "text", "text": content}]
        for part in content or []:
            t = part.get("type")
            if kind == "user" and t == "text":
                body = HARNESS.sub("", part["text"]).strip()
                if d.get("isCompactSummary"):
                    add(f"\n> _Context was compacted here; the summary is omitted._\n")
                elif body:
                    add(f"\n## User\n\n{clean(body)}\n")
            elif kind == "user" and t == "image":
                out.append("\n_[screenshot omitted]_\n")
            elif kind == "assistant" and t == "text" and part["text"].strip():
                add(f"\n## Claude\n\n{clean(part['text'].strip())}\n")
            elif t == "tool_use":
                args = json.dumps(part.get("input"), ensure_ascii=False)
                add(f"\n- `{part.get('name')}` {clean(cut(args, 300))}")
            elif t == "tool_result":
                res = cut(HARNESS.sub("", result_text(part.get("content"))), 240).replace("\n", " ")
                if res:
                    add(f"\n  - ↳ {clean(res)}")
    return "\n".join(out) + "\n"


def main():
    OUT.mkdir(exist_ok=True)
    (OUT / "subagents").mkdir(exist_ok=True)
    for main_log in sorted(SRC.glob("*.jsonl")):
        sid = main_log.stem
        if sid in SKIP:
            continue
        (OUT / f"session-{sid[:8]}.md").write_text(render(main_log, f"Main session {sid[:8]}"))
        for sub in sorted((SRC / sid / "subagents").glob("*.jsonl")):
            meta = sub.with_suffix(".meta.json")
            desc = json.loads(meta.read_text()).get("description", "") if meta.exists() else ""
            (OUT / "subagents" / f"{sub.stem}.md").write_text(render(sub, f"Subagent: {desc or sub.stem}"))
    print("\n".join(f"{p.relative_to(ROOT)}  {p.stat().st_size // 1024} KB" for p in sorted(OUT.rglob("*.md"))))


if __name__ == "__main__":
    main()
