# Quality reporting
- Keep Lomi quality helpers separate from the chatbot engine: reporting must not alter routing or learning behavior.
- Read quality data under the existing caller's RLS; use exact server counts and exhaust paginated reads before grouping or export to avoid truncated statistics.
- Export only allowlisted aggregate fields, never individual questions, answers, identifiers or conversation context, to protect sensitive chat content.
