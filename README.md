# Study Orchestrator

One finals plan across courses, without making the student shuttle summaries between chats.

## Run the local demo

    python3 planner.py example.json
    python3 -m unittest -v

The sample data is fictional. The planner respects a daily minute budget, skips past exams, and marks missing dates explicitly. Weak courses can outrank an earlier open-note exam. A 30-minute open-note readiness check stays capped unless it exposes a real gap.

## Use it with a coding agent

Open this folder as a project and ask: “Review the local course sources, then give me one study plan for today.” The workflow in AGENTS.md describes how to review each course, reconcile conflicting dates, and run the planner. Put only the approved course files in private/; do not commit them. Use a fresh review after you provide practice results rather than asking each course chat to re-plan separately.

The command-line planner runs locally without API calls. The agent-assisted review requires a coding agent with access to the chosen inputs; a hosted agent may process inputs remotely. Only provide files you are comfortable sharing with that provider. There is no automatic import from ChatGPT or Claude, no background monitoring, and no GitHub upload. A future integration should read only explicitly authorized exports.
