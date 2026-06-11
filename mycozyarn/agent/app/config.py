import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")


class Settings:
    azure_endpoint: str = os.getenv("AZURE_ENDPOINT", "").rstrip("/")
    azure_api_key: str = os.getenv("AZURE_API_KEY", "")
    azure_deployment: str = os.getenv("AZURE_DEPLOYMENT", "DeepSeek-V3-0324")
    azure_api_version: str = os.getenv("AZURE_API_VERSION", "2024-12-01-preview")

    agent_host: str = os.getenv("AGENT_HOST", "127.0.0.1")
    agent_port: int = int(os.getenv("AGENT_PORT", "8001"))

    laravel_base_url: str = os.getenv("LARAVEL_BASE_URL", "http://127.0.0.1:8000").rstrip("/")
    internal_secret: str = os.getenv("AGENT_INTERNAL_SECRET", "")

    prompts_dir: Path = ROOT / "prompts"
    tools_manifest: Path = ROOT / "tools" / "manifest.json"

    max_tool_rounds: int = int(os.getenv("AGENT_MAX_TOOL_ROUNDS", "5"))
    max_history: int = int(os.getenv("AGENT_MAX_HISTORY", "20"))

    # MySQL direct access for sql_query tool
    db_host: str = os.getenv("DB_HOST", "127.0.0.1")
    db_port: int = int(os.getenv("DB_PORT", "3306"))
    db_name: str = os.getenv("DB_DATABASE", "mycozyarn")
    db_user: str = os.getenv("DB_USERNAME", "root")
    db_password: str = os.getenv("DB_PASSWORD", "")
    db_timeout: int = int(os.getenv("DB_TIMEOUT", "5"))
    sql_max_rows: int = int(os.getenv("SQL_MAX_ROWS", "50"))


settings = Settings()
