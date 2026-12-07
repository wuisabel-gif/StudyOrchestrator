"""End-to-end MCP protocol checks against synthetic data."""
import sys
import unittest
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


class ConnectorTest(unittest.IsolatedAsyncioTestCase):
    async def test_list_and_call_local_tool(self):
        launch = StdioServerParameters(
            command=sys.executable, args=[str(Path(__file__).with_name("study_mcp.py"))]
        )
        async with stdio_client(launch) as (reader, writer):
            async with ClientSession(reader, writer) as session:
                await session.initialize()
                tools = (await session.list_tools()).tools
                self.assertEqual([tool.name for tool in tools], ["make_study_plan"])
                self.assertTrue(tools[0].annotations.readOnlyHint)
                result = await session.call_tool("make_study_plan", {
                    "local_date": "2030-05-01",
                    "minutes": 80,
                    "courses": [
                        {"name": "Security", "exam_date": "2030-05-02", "open_note": True},
                        {"name": "Math", "exam_date": "2030-05-03", "readiness": "weak"},
                        {"name": "Circuits"},
                    ],
                })
                self.assertFalse(result.isError)
                data = result.structuredContent
                self.assertEqual([b["course"] for b in data["blocks"]], ["Math", "Security"])
                self.assertEqual(data["deferred"], ["Circuits"])
                self.assertIn("confirm exam date", data["verify"][0])
                invalid = await session.call_tool("make_study_plan", {
                    "local_date": "2030-05-01", "minutes": 80,
                    "courses": [{"name": "Math", "transcript": "not accepted"}],
                })
                self.assertTrue(invalid.isError)
