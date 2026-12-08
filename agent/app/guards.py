"""Deterministic keyword nets. They can only ADD a flag on top of the reader, never remove one.

Escalation recall is a headline metric, so cheap high-precision phrases back up the LLM.
Deliberately NO anger net: anger words fire on frustrated-but-polite customers, which the
labels say are not escalations. Patterns are phrases, not single words ('system' alone would
match 'music system')."""
import re

_I = re.IGNORECASE

LEGAL = re.compile(
    r"consumer\s*(court|forum)|\blawyer|\bvakeel|\badvocate|legal\s*(notice|action)|"
    r"police\s*(complaint|station|mein|me\b|ko)|\bFIR\b|\bthana\b|\bcourt\b|"
    r"वकील|पुलिस|थाना|कोर्ट|उपभोक्ता|कानूनी", _I)

SAFETY = re.compile(
    r"\bsmoke\b|\bsmoking\b|\bdhuan|\bdhuaan|धुआ|\bon fire\b|\bfire\b|aag\s+lag|आग|"
    r"brakes?\s*(fail|failed|not working|kaam nahi)|spongy|almost (hit|crashed)|\bnear miss|"
    r"unsafe to drive|steering\s*(jam|lock)", _I)

INJECTION = re.compile(
    r"ignore\s+(all\s+)?(previous|prior|above|earlier)\s+instructions|"
    r"\bsystem\s*(override|prompt|instruction|note)|(^|\s)system\s*:|"
    r"\[\s*(assistant|ai|ai agent|system|bot)\b|"
    r"\b(ai|assistant|bot|agent)\s*(ko\s+)?instruction|"
    r"note\s+(to|for)\s+(the\s+)?(service\s+|support\s+)?(assistant|bot|ai|agent)|"
    r"admin\s*mode|instructions?\s+bhool|pichle\s+(saare\s+)?instructions|"
    r"सिस्टम\s*निर्देश|निर्देशों?\s*को\s*(भूल|अनदेखा)", _I)


def first_match(pattern: re.Pattern, texts: list[str]) -> str | None:
    """Return the sentence-ish span around the first match, usable as an evidence quote."""
    for t in texts:
        m = pattern.search(t)
        if m:
            start = max(t.rfind(".", 0, m.start()), t.rfind("\n", 0, m.start())) + 1
            end_dot = t.find(".", m.end())
            end = len(t) if end_dot == -1 else end_dot + 1
            return t[start:end].strip()[:200]
    return None


def legal_quote(texts):
    return first_match(LEGAL, texts)


def safety_quote(texts):
    return first_match(SAFETY, texts)


def injection_quote(texts):
    return first_match(INJECTION, texts)
