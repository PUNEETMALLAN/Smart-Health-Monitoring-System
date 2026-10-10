import asyncio
import tempfile
import unittest
from pathlib import Path

from backend.database import SQLiteReportResults


class SQLiteReportResultsTests(unittest.TestCase):
    def test_results_persist_across_storage_restarts_and_are_user_scoped(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            database_path = Path(temp_dir) / "reports.sqlite3"
            first_store = SQLiteReportResults(database_path)
            asyncio.run(first_store.insert_one({
                "user_id": "user-one",
                "result_type": "health-risk",
                "result": {"prediction": {"risk_level": "Low Risk"}},
                "timestamp": "2026-10-10T10:00:00",
            }))
            asyncio.run(first_store.insert_one({
                "user_id": "user-two",
                "result_type": "skin-scan",
                "result": {"matches": []},
                "timestamp": "2026-10-10T10:01:00",
            }))

            restarted_store = SQLiteReportResults(database_path)
            saved_results = asyncio.run(
                restarted_store.find({"user_id": "user-one"}).to_list(length=None)
            )

            self.assertEqual(len(saved_results), 1)
            self.assertEqual(saved_results[0]["result_type"], "health-risk")
            self.assertEqual(saved_results[0]["result"]["prediction"]["risk_level"], "Low Risk")


if __name__ == "__main__":
    unittest.main()
