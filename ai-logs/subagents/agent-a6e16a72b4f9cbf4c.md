# Subagent: Fetch Groq limits and models


## User

Fetch these pages and report exact facts, quoting the relevant table rows or sentences verbatim:
1. https://console.groq.com/docs/rate-limits : the rate-limit table (RPM, RPD, TPM, TPD) for EVERY model listed. Say which plan the table describes (free or developer) and quote that sentence. Also quote what it says about the x-ratelimit headers and 429 responses, including retry-after.
2. https://console.groq.com/docs/models : the full list of production and preview model IDs, and any deprecation notes. Are llama-3.3-70b-versatile, llama-3.1-8b-instant, openai/gpt-oss-120b, openai/gpt-oss-20b, qwen/qwen3-32b and meta-llama/llama-4-scout-17b-16e-instruct listed?
3. https://console.groq.com/docs/structured-outputs : which models support strict json_schema and which support json_object.
4. https://console.groq.com/docs/reasoning : can reasoning be disabled for gpt-oss (reasoning_effort values) and for qwen models?
Report facts only, with URLs, and mark anything you could not read.


- `WebFetch` {"url": "https://console.groq.com/docs/rate-limits", "prompt": "List the full rate-limit table: every model row with RPM, RPD, TPM, TPD values, and state which plan (free or developer) the table describes, quoting the sentence that says so. Quote verbatim any sentences about x-ratelimit headers, 429 … [30 more chars]

- `WebFetch` {"url": "https://console.groq.com/docs/models", "prompt": "List every production and preview model ID exactly as written. Quote any deprecation notes verbatim. Say explicitly whether each of these is listed: llama-3.3-70b-versatile, llama-3.1-8b-instant, openai/gpt-oss-120b, openai/gpt-oss-20b, qwen … [56 more chars]

- `WebFetch` {"url": "https://console.groq.com/docs/structured-outputs", "prompt": "Which models support strict json_schema mode and which support json_object mode? Quote the exact sentences or table rows stating this."}

- `WebFetch` {"url": "https://console.groq.com/docs/reasoning", "prompt": "Can reasoning be disabled for openai gpt-oss models, and what reasoning_effort values are listed for them? Can reasoning be disabled for qwen models (e.g., reasoning_effort none or similar parameter)? Quote the exact sentences and paramet … [12 more chars]

  - ↳ Fetched https://console.groq.com/docs/rate-limits from a non-preapproved source (HTTP 200 OK, text/html, 10018 characters). <fetched-web-content> Rate Limits - GroqDocs  [![Groq](/groq-logo.svg)](/home)  [Docs](/docs/overview)[Login](/home) … [9947 more chars]

  - ↳ Fetched https://console.groq.com/docs/models from a non-preapproved source (HTTP 200 OK, text/html, 11291 characters). <fetched-web-content> Supported Models - GroqDocs  [![Groq](/groq-logo.svg)](/home)  [Docs](/docs/overview)[Login](/home) … [11215 more chars]

  - ↳ Fetched https://console.groq.com/docs/reasoning from a non-preapproved source (HTTP 200 OK, text/html, 34807 characters). <fetched-web-content> Reasoning - GroqDocs  [![Groq](/groq-logo.svg)](/home)  [Docs](/docs/overview)[Login](/home)  [P … [34734 more chars]

  - ↳ Fetched https://console.groq.com/docs/structured-outputs from a non-preapproved source (HTTP 200 OK, text/html, 75330 characters, truncated to the first 39943, then a model-extracted summary of the rest). <fetched-web-content> Structured Ou … [40574 more chars]

## Claude

## 1. Rate limits: https://console.groq.com/docs/rate-limits

**Plan:** The page has "Free Plan Limits" and "Developer Plan Limits" tabs, but only one table was rendered. It describes the Developer plan, per this sentence: "Note that the limits shown below are the base limits for the Developer plan, and higher limits are available for select workloads and enterprise use cases." The page also says: "The following is a high level summary and there may be exceptions to these limits." I could not read a free-plan table.

**Table rows (MODEL ID: RPM / RPD / TPM / TPD / ASH / ASD):**
- canopylabs/orpheus-arabic-saudi: 10 / 100 / 1.2K / 3.6K / - / -
- canopylabs/orpheus-v1-english: 10 / 100 / 1.2K / 3.6K / - / -
- meta-llama/llama-prompt-guard-2-22m: 30 / 14.4K / 15K / 500K / - / -
- meta-llama/llama-prompt-guard-2-86m: 30 / 14.4K / 15K / 500K / - / -
- openai/gpt-oss-120b: 30 / 1K / 8K / 200K / - / -
- openai/gpt-oss-20b: 30 / 1K / 8K / 200K / - / -
- openai/gpt-oss-safeguard-20b: 3 / 1K / 2K / 200K / - / -
- qwen/qwen3.8-27b: 30 / 1K / 8K / 200K / - / -
- whisper-large-v3: 20 / 2K / - / - / 7.2K / 28.8K
- whisper-large-v3-turbo: 20 / 2K / - / - / 7.2K / 28.8K

**Not in this table:** llama-3.3-70b-versatile, llama-3.1-8b-instant, qwen/qwen3-32b, meta-llama/llama-4-scout-17b-16e-instruct.

**Headers and 429s (verbatim):**
- "When you exceed rate limits, our API returns a `429 Too Many Requests` HTTP status code."
- retry-after row: "retry-after | 2 | In seconds"
- "**Note**: `retry-after` is only set if you hit the rate limit and status code 429 is returned. The other headers are always included."
- "x-ratelimit-limit-requests | 14400 | Always refers to Requests Per Day (RPD)"
- "x-ratelimit-limit-tokens | 18000 | Always refers to Tokens Per Minute (TPM)"
- Also "x-ratelimit-remaining-requests", "x-ratelimit-remaining-tokens", "x-ratelimit-reset-requests", and "x-ratelimit-reset-tokens" are documented, with the same RPD/TPM notes. The table values are marked "illustrative."

## 2. Models: https://console.groq.com/docs/models

**Production models:**
- llama-3.1-8b-instant (Enterprise, ContactSales)
- llama-3.3-70b-versatile (Enterprise, ContactSales)
- openai/gpt-oss-120b ("250K TPM1K RPM" in the developer column)
- openai/gpt-oss-20b ("250K TPM1K RPM")
- whisper-large-v3 ("200K ASH300 RPM")
- whisper-large-v3-turbo ("400K ASH400 RPM")

**Preview models:**
- canopylabs/orpheus-arabic-saudi
- canopylabs/orpheus-v1-english
- meta-llama/llama-prompt-guard-2-22m
- meta-llama/llama-prompt-guard-2-86m
- meta-models/muse-spark-open (Enterprise)
- minimaxai/minimax-m2.7 (Enterprise)
- openai/gpt-oss-safeguard-20b
- qwen/qwen3.8-27b ("250K TPM1K RPM")

**Your list:**
- llama-3.3-70b-versatile: listed (production)
- llama-3.1-8b-instant: listed (production)
- openai/gpt-oss-120b: listed (production)
- openai/gpt-oss-20b: listed (production)
- qwen/qwen3-32b: **not listed**. The page lists qwen/qwen3.8-27b instead.
- meta-llama/llama-4-scout-17b-16e-instruct: **not listed**.

**Deprecation notes (verbatim):**
- Production: "Production models are intended for use in your production environments."
- Preview: "Preview models are intended for evaluation purposes only and should not be used in production environments as they may be discontinued at short notice."
- The "Deprecated Models" heading is present, but its contents did not render, so I could not read any deprecated-model entries.

**Inconsistency:** The models page lists openai/gpt-oss-120b at "250K TPM1K RPM". The rate-limits page lists it at RPM 30, RPD 1K, TPM 8K, TPD 200K. The rate-limits page calls its numbers base limits, so check your account's limits page.

## 3. Structured outputs: https://console.groq.com/docs/structured-outputs

The fetch was truncated at 39,943 of 75,330 characters. The rest is known only from a model-extracted summary, which I mark below.

**Strict mode (`strict: true`), verbatim from the page:** "The following models support `strict: true`, which uses constrained decoding to guarantee schema-compliant output:"
- openai/gpt-oss-20b
- openai/gpt-oss-120b
- qwen/qwen3.8-27b
- meta-models/muse-spark-open

**Best-effort (`strict: false`), verbatim:** "The following models support Structured Outputs with `strict: false` (default), which attempts schema compliance but may occasionally error:"
- openai/gpt-oss-20b
- openai/gpt-oss-120b
- openai/gpt-oss-safeguard-20b
- qwen/qwen3.8-27b
- meta-models/muse-spark-open

**JSON object mode, verbatim:** "For all other models, you can use JSON Object Mode to get a valid JSON object, though it may not match your schema." The page does not list JSON object mode models by name.

**Conflict:** The page's comparison table (verbatim) says strict mode "Model support" is "Limited (GPT-OSS 20B, 120B)". That contradicts the strict list above, which also includes qwen/qwen3.8-27b and meta-models/muse-spark-open.

**Unverified (from the summary, not verbatim):** The summary says the truncated part has a table row for JSON Object Mode with "All models." I could not confirm that text.

## 4. Reasoning: https://console.groq.com/docs/reasoning

**gpt-oss (openai/gpt-oss-20b, openai/gpt-oss-120b):**
- Supported `reasoning_effort` values, verbatim: "This is only supported by GPT-OSS 20B and GPT-OSS 120B." The table lists only `low`, `medium`, `high`.
- No `none` value is listed for gpt-oss.
- The page's parameter table says: "`none` and `default` are only supported by Qwen 3.8 27B."
- The only other control is `include_reasoning`. Its `false` option "Excludes reasoning from the response." This hides reasoning in the response. It does not disable reasoning, and the page does not say it does.
- **Answer:** Based on this page, reasoning cannot be disabled for gpt-oss through `reasoning_effort`.

**Qwen (qwen/qwen3.8-27b, the only Qwen model on this page):**
- `none`: "Disable reasoning. The model will not use any reasoning tokens."
- `default`: "Use the default behavior. On Groq, Qwen 3.8 27B does not return reasoning tokens at this setting."
- `low`, `medium`, `high`: enable reasoning at those levels.
- **Answer:** Yes, `reasoning_effort: "none"` disables reasoning for qwen/qwen3.8-27b. This page does not cover qwen/qwen3-32b.

**Other:** meta-models/muse-spark-open "always reasons, so `none` is not supported," with `low`, `medium`, `high`, and `xhigh` (default `xhigh`).

**Sources read (all final URLs, no redirects):**
- https://console.groq.com/docs/rate-limits
- https://console.groq.com/docs/models
- https://console.groq.com/docs/structured-outputs (truncated; the remainder is summary only)
- https://console.groq.com/docs/reasoning

