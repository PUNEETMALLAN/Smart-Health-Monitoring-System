import os
import json
import sqlite3
import socket
import uuid
from pathlib import Path

try:
    from motor.motor_asyncio import AsyncIOMotorClient
except Exception:
    AsyncIOMotorClient = None


MONGO_DETAILS = os.getenv("MONGO_DETAILS", "mongodb://localhost:27017")


def _mongo_available():
    if MONGO_DETAILS and "://" in MONGO_DETAILS:
        mongodb_target = MONGO_DETAILS.lower()
        if not mongodb_target.startswith("mongodb://localhost") and not mongodb_target.startswith(
            "mongodb://127.0.0.1"
        ):
            return AsyncIOMotorClient is not None

    try:
        with socket.create_connection(("localhost", 27017), timeout=1):
            return True
    except OSError:
        return False


class MemoryCollection:
    def __init__(self, name):
        self.name = name
        self._documents = []

    def _matches(self, doc, query):
        if not query:
            return True
        for key, value in query.items():
            if key == "$set":
                continue
            if key not in doc:
                return False
            if doc[key] != value:
                return False
        return True

    async def find_one(self, query):
        for doc in self._documents:
            if self._matches(doc, query):
                return doc
        return None

    async def insert_one(self, doc):
        doc = dict(doc)
        doc.setdefault("_id", str(uuid.uuid4()))
        self._documents.append(doc)
        return type("InsertResult", (), {"inserted_id": doc["_id"]})()

    async def update_one(self, query, update, upsert=False):
        payload = update.get("$set", {}) if isinstance(update, dict) else {}
        document = await self.find_one(query)
        if document is None:
            if not upsert:
                return type("UpdateResult", (), {"matched_count": 0, "modified_count": 0})()
            new_doc = dict(query)
            new_doc.update(payload)
            self._documents.append(new_doc)
            return type("UpdateResult", (), {"matched_count": 0, "modified_count": 1, "upserted_id": new_doc.get("_id")})()

        for key, value in payload.items():
            document[key] = value
        return type("UpdateResult", (), {"matched_count": 1, "modified_count": 1})()

    async def delete_one(self, query):
        for index, document in enumerate(self._documents):
            if self._matches(document, query):
                del self._documents[index]
                return type("DeleteResult", (), {"deleted_count": 1})()
        return type("DeleteResult", (), {"deleted_count": 0})()

    def find(self, query):
        docs = [doc for doc in self._documents if self._matches(doc, query)]
        return MemoryCursor(docs)


class MemoryCursor:
    def __init__(self, docs):
        self._docs = docs

    async def to_list(self, length=100):
        return self._docs[:length]


class SQLiteReportResults:
    """Persistent report-result storage when the MongoDB service is unavailable."""

    def __init__(self, database_path):
        self.database_path = Path(database_path)
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        with sqlite3.connect(self.database_path) as connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS report_results "
                "(id TEXT PRIMARY KEY, user_id TEXT NOT NULL, timestamp TEXT NOT NULL, document TEXT NOT NULL)"
            )
            connection.execute(
                "CREATE INDEX IF NOT EXISTS report_results_user_timestamp "
                "ON report_results (user_id, timestamp)"
            )

    async def insert_one(self, document):
        saved_document = dict(document)
        saved_document.setdefault("_id", str(uuid.uuid4()))
        serialized = json.dumps(saved_document, ensure_ascii=False)
        with sqlite3.connect(self.database_path, timeout=10) as connection:
            connection.execute(
                "INSERT INTO report_results (id, user_id, timestamp, document) VALUES (?, ?, ?, ?)",
                (
                    saved_document["_id"],
                    saved_document["user_id"],
                    saved_document["timestamp"],
                    serialized,
                ),
            )
        return type("InsertResult", (), {"inserted_id": saved_document["_id"]})()

    def find(self, query):
        user_id = query.get("user_id")
        with sqlite3.connect(self.database_path, timeout=10) as connection:
            rows = connection.execute(
                "SELECT document FROM report_results WHERE user_id = ? ORDER BY timestamp DESC",
                (user_id,),
            ).fetchall()
        return MemoryCursor([json.loads(row[0]) for row in rows])


client = None
user_collection = None
health_logs_collection = None
report_results_collection = None

if AsyncIOMotorClient is not None and _mongo_available():
    try:
        client = AsyncIOMotorClient(MONGO_DETAILS)
        database = client.smart_health_db
        user_collection = database.get_collection("users")
        health_logs_collection = database.get_collection("health_logs")
        report_results_collection = database.get_collection("report_results")
    except Exception:
        client = None

if user_collection is None:
    user_collection = MemoryCollection("users")
if health_logs_collection is None:
    health_logs_collection = MemoryCollection("health_logs")
if report_results_collection is None:
    report_database_path = Path(os.getenv(
        "HEALTH_REPORT_DB_PATH",
        str(Path(__file__).resolve().parent / "data" / "health_reports.sqlite3"),
    ))
    if not report_database_path.is_absolute():
        report_database_path = Path(__file__).resolve().parents[1] / report_database_path
    report_results_collection = SQLiteReportResults(report_database_path)


async def create_user(user_data):
    await user_collection.insert_one(user_data)


async def get_user(user_id):
    return await user_collection.find_one({"_id": user_id})


async def save_health_log(log_data):
    await health_logs_collection.insert_one(log_data)


async def get_health_history(user_id):
    cursor = health_logs_collection.find({"user_id": user_id})
    return await cursor.to_list(length=100)


async def save_report_result(report_data):
    result = await report_results_collection.insert_one(report_data)
    return str(result.inserted_id)


async def get_report_results(user_id):
    cursor = report_results_collection.find({"user_id": user_id})
    return await cursor.to_list(length=None)
