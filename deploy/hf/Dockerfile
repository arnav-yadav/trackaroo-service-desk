# Hugging Face Docker Space: one container runs the agent (public, port 7860) and the starter kit's
# mock tools (internal, 127.0.0.1:8081). Built by deploy/hf/push.sh from a bundle that keeps the
# repo's layout. Secrets (LLM_API_KEY, LLM_FALLBACK2_API_KEY) come from the Space's settings.
FROM python:3.12-slim
RUN useradd -m -u 1000 user
WORKDIR /srv
COPY agent/requirements.txt agent/requirements.txt
COPY mock-tools/requirements.txt mock-tools/requirements.txt
RUN pip install --no-cache-dir -r agent/requirements.txt -r mock-tools/requirements.txt
COPY schema ./schema
COPY mock-tools/app.py mock-tools/app.py
COPY mock-tools/data mock-tools/data
COPY agent/app ./agent/app
COPY agent/web ./agent/web
COPY agent/data ./agent/data
COPY results.json ./results.json
COPY start.sh /srv/start.sh
ENV MOCK_TOOLS_URL=http://127.0.0.1:8081 DESK_DB=/tmp/desk.db PORT=7860 \
    LLM_PROVIDER=gemini LLM_MODEL=gemini-3.5-flash-lite \
    LLM_FALLBACK2_PROVIDER=groq LLM_FALLBACK2_MODEL=openai/gpt-oss-120b
USER user
EXPOSE 7860
CMD ["sh", "/srv/start.sh"]
