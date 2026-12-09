---
trigger: always_on
---

- Follow docs/chatbot/NEXORA_CHATBOT_SPEC.md for all Nexora Chatbot work.
- Find the relevant existing files yourself and edit them directly. Keep changes minimal and
  surgical. Do not refactor or touch logic that already works.
- Never invent table, column, SP, or file names. Use only what exists in the database and code.
  If something cannot be found, ask me.
- The LLM never writes SQL in the main path. All data comes from parameterised queries or existing SPs.
- Keep API keys and DB credentials in .env only. Never write them into code, docs, or logs.
- Every number returned by the chatbot must match the ERP's own report for the same inputs.
- Finish only the phase I ask for, then stop and give a short list of the files you created or
  changed, with one line each.
