"""Local stdio MCP adapter; no file reads, chat-history access, or writes."""
from typing import Annotated, Literal

from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations
from pydantic import BaseModel, ConfigDict, Field

from planner import plan


class Course(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Annotated[str, Field(min_length=1, max_length=120)]
    exam_date: Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")] | None = None
    open_note: bool = False
    readiness: Literal["unknown", "weak", "passing"] = "unknown"
    chat_focus: Annotated[str, Field(max_length=80)] | None = None
    practice: Annotated[str, Field(max_length=400)] | None = None


class Block(BaseModel):
    course: str
    task: str
    minutes: int
    reason: str


class StudyPlan(BaseModel):
    blocks: list[Block]
    deferred: list[str]
    verify: list[str]
    minutes_unallocated: int


server = FastMCP("StudyOrchestrator")


@server.tool(annotations=ToolAnnotations(
    readOnlyHint=True, destructiveHint=False, idempotentHint=True, openWorldHint=False
))
def make_study_plan(
    local_date: Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")],
    minutes: Annotated[int, Field(ge=0, le=1440, strict=True)],
    courses: Annotated[list[Course], Field(max_length=40)],
) -> StudyPlan:
    """Build one plan from short, user-approved summaries. Don't send chat transcripts.

    Use null for an unconfirmed exam date and unknown for untested readiness.
    Dates are the user's local YYYY-MM-DD. This tool does not retrieve other chats.
    """
    return StudyPlan.model_validate(plan({
        "date": local_date,
        "minutes": minutes,
        "courses": [course.model_dump() for course in courses],
    }))


if __name__ == "__main__":
    server.run(transport="stdio")
