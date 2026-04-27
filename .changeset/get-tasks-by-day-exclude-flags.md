---
"mcp-sunsama": minor
---

Add `excludeNotes` and `excludeSubtasks` boolean flags to `get-tasks-by-day`.

Both default to `false`, preserving existing behavior. When set to `true`, the corresponding field is omitted from each task in the response. This is useful for keeping LLM context small — recurring tasks with detailed HTML notes can otherwise contribute thousands of tokens per call when fetching multiple days.
