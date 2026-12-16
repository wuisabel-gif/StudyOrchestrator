"""Local finals scheduler. Python 3.10+, no dependencies or network."""
import argparse
from datetime import date
import json
from pathlib import Path


def plan(config):
    today = date.fromisoformat(config["date"])
    budget = config["minutes"]
    if type(budget) is not int or not 0 <= budget <= 1440:
        raise ValueError("minutes must be an integer from 0 to 1440")
    remaining = budget
    queue, unresolved = [], []
    for course in config["courses"]:
        name = course["name"]
        exam = course.get("exam_date")
        if not exam:
            unresolved.append(name + ": confirm exam date; practice only, no date-based priority")
        days = (date.fromisoformat(exam) - today).days if exam else None
        if days is not None and days < 0:
            continue
        confidence = course.get("readiness", "unknown")
        if confidence not in {"unknown", "weak", "passing"}:
            raise ValueError("readiness must be unknown, weak, or passing")
        if course.get("open_note") and confidence != "weak":
            title = "Index notes and attempt two timed questions" if confidence == "unknown" else "Quick timed lookup check"
            if course.get("chat_focus"):
                title += " · " + course["chat_focus"]
            minutes = 30 if confidence == "unknown" else 15
            priority = 2 if days is not None and days <= 2 else 0
            reason = "open-note check; add practice only if the check reveals gaps"
        else:
            title = course.get("practice") or "Attempt one timed problem and review errors"
            minutes = 50
            priority = (3 if confidence == "weak" else 1) + (max(0, 5 - days) if days is not None else 0)
            reason = "practice before the exam" if days is not None else "exam date unconfirmed"
        queue.append((priority, days if days is not None else 10**6, name, title, minutes, reason))

    blocks, deferred = [], []
    for _, _, name, title, minutes, reason in sorted(queue, key=lambda row: (-row[0], row[1], row[2])):
        if remaining < minutes:
            deferred.append(name)
            continue
        blocks.append(dict(course=name, task=title, minutes=minutes, reason=reason))
        remaining -= minutes
    return dict(blocks=blocks, deferred=deferred, verify=unresolved, minutes_unallocated=remaining)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path)
    args = parser.parse_args()
    try:
        result = plan(json.loads(args.config.read_text(encoding="utf-8")))
    except (OSError, KeyError, TypeError, ValueError) as exc:
        parser.exit(2, f"Invalid plan input: {exc}\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
