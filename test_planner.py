import unittest

from planner import plan


class PlannerTests(unittest.TestCase):
    def run_plan(self, *courses, budget=180):
        return plan(dict(date="2030-05-01", minutes=budget, courses=courses))

    def test_weak_later_exam_beats_open_note_first_exam(self):
        result = self.run_plan(
            dict(name="Security", exam_date="2030-05-02", open_note=True),
            dict(name="Math", exam_date="2030-05-03", readiness="weak"))
        self.assertEqual([x["course"] for x in result["blocks"]], ["Math", "Security"])
        self.assertEqual(result["blocks"][1]["minutes"], 30)

    def test_failed_open_note_check_gets_real_practice(self):
        result = self.run_plan(dict(name="Security", open_note=True, readiness="weak"))
        self.assertEqual(result["blocks"][0]["minutes"], 50)

    def test_omits_past_exams(self):
        self.assertEqual(self.run_plan(dict(name="Done", exam_date="2030-04-30"))["blocks"], [])

    def test_missing_dates_and_short_budget(self):
        result = self.run_plan(dict(name="Math"), budget=20)
        self.assertEqual(result["deferred"], ["Math"])
        self.assertEqual(result["minutes_unallocated"], 20)
        self.assertIn("confirm exam date", result["verify"][0])

    def test_passing_open_note_check_is_short(self):
        result = self.run_plan(dict(name="Security", open_note=True, readiness="passing"))
        self.assertEqual(result["blocks"][0]["minutes"], 15)


if __name__ == "__main__":
    unittest.main()
