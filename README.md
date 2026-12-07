# Study Orchestrator

One finals plan across courses, without making the student shuttle summaries between chats.

## Run the local demo

    python3 planner.py example.json
    python3 -m unittest -v test_planner

The sample data is fictional. The planner respects a daily minute budget, skips past exams, and marks missing dates explicitly. Weak courses can outrank an earlier open-note exam. A 30-minute open-note readiness check stays capped unless it exposes a real gap.

## Use it with a coding agent

Open this folder as a project and ask: “Review the local course sources, then give me one study plan for today.” The workflow in AGENTS.md describes how to review each course, reconcile conflicting dates, and run the planner. Put only the approved course files in private/; do not commit them. Use a fresh review after you provide practice results rather than asking each course chat to re-plan separately.

The command-line planner runs locally without API calls. The agent-assisted review requires a coding agent with access to the chosen inputs; a hosted agent may process inputs remotely. Only provide files you are comfortable sharing with that provider. There is no automatic import from ChatGPT or Claude, no background monitoring, and no GitHub upload. A future integration should read only explicitly authorized exports.

## Local MCP connector prototype

MCP is a standard way for chat and coding apps to call a tool. This adapter
exposes one tool, make_study_plan, on standard input/output for a local MCP
client such as Claude Desktop or a coding agent. Launch from this directory:

    uv run --with 'mcp==1.30.0' python study_mcp.py

For a desktop client, use the absolute path to uv as the command, and pass
run, --with, mcp==1.30.0, python, and the absolute path to study_mcp.py as
separate arguments. The first run may download dependencies. The tool itself
does not open a network connection, read files, retain summaries, or upload
anything. A client and its model provider may still process the data supplied
in its chat. Give it minimum necessary course summaries, not transcripts.

    uv run --with 'mcp==1.30.0' python -m unittest -v

A connector doesn't grant access to existing ChatGPT or Claude history. It can
act on data the current chat supplies or on a separately authorized source.
For a cross-product version, use an authenticated shared service for explicitly
selected course summaries, with per-user access and revocation. Confirm each
client's custom connector support before deploying it. This prototype does not
host a remote service, enable a desktop client, or sync any accounts.
