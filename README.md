# Study Orchestrator

One finals plan across courses, without making the student shuttle summaries between chats.

## Studyflow web planner

[Open Studyflow on GitHub Pages](https://wuisabel-gif.github.io/StudyOrchestrator/).
Choose Open study planner, then Add course. No account is needed on GitHub Pages.
The [original ChatGPT-hosted version](https://studyflow-daily-planner.actionintime.chatgpt.site)
still supports ChatGPT sign-in. Plans are stored separately on each site.
Use the same site and browser profile to resume a saved plan.
The How it works animation uses fictional data separate from your plan. Set available minutes with
the pencil, start sessions with Play, and edit practice results by selecting a
course name. The graduation cap opens settings, including Start fresh.

The app in `studyflow/public` uses browser local storage. Anyone sharing
the same browser profile can see saved entries. ChatGPT sign-in selects a separate local plan. There is no cross-device sync.
Daily progress resets at local midnight. Only the studyflow web app belongs in
the public build. Never serve the repository root or include private inputs.

Open `studyflow/public/index.html` to preview the welcome page or
`studyflow/public/planner.html` to preview an empty local planner. Run `node test_web.js`
with Node and Python installed to compare browser scheduling with planner.py.

### Publish the GitHub Pages version

Run `node studyflow/build-pages.mjs` to create and verify the standalone site
in `studyflow/dist/pages/`. Preview only that folder. The static build uses
relative links and omits the hosted identity service.

Run `sh studyflow/publish-pages.sh` from the repository root to update the
public site from the current working files. The script pushes only the
allowlisted web assets to the separate `gh-pages` branch on `origin`.
GitHub Pages publishes the root of that branch. Changes on `main` alone do
not trigger a release. Never include course data in the web assets.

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

## Plan from chats

ChatGPT sign-in uses Sites identity headers and grants no conversation access.
In the planner, choose **Plan from chats**, then enter a course and paste
a transcript with the latest attempt last. Include speaker labels such as
"You said:" and "ChatGPT said:" to distinguish the student's work. For a
longer history, **Have several chats?** provides a course-specific prompt.
Paste that prompt into a relevant ChatGPT conversation, check what ChatGPT
could actually reference, and paste the summary back into Studyflow.

**Suggest a study task** uses local English phrase matching and exercise
templates. It can also use an exercise and focus from the structured summary.
Review the proposed evidence, practice result, exercise and session placement.
Only saving changes the plan. Exam dates and formats remain manual. A failed
attempt can raise priority and a timed pass can shorten an open-note check.
Ambiguous language may be missed or misclassified. Only confirm a failed
start or finish on a representative task or a successful timed check.

Studyflow saves the reviewed fields in the current browser profile, including
the selected evidence. It does not save the full input separately. Clear
sensitive fields or the plan on a shared device. Sign-out does not erase
local storage. No extension, file export or API key is needed.

Existing courses also support searching an optional ChatGPT export locally.
Use **Plan from chats → Search an export instead**, select a ZIP or conversation
JSON files (100 MB per batch) and review the selected text. Legacy Chrome
title matching is separate from chat analysis and is not required.

Run `node test_context.js` and `node test_web.js` for synthetic chat, schedule
and parity tests. Build from studyflow with `node build.mjs && node validate.mjs
&& node test-worker.mjs && node test-finder.mjs`.
