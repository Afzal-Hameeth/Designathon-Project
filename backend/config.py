import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    neo4j_uri: str = os.getenv("NEO4J_URI", "bolt://localhost:7687")
    neo4j_user: str = os.getenv("NEO4J_USER", "neo4j")
    neo4j_password: str = os.getenv("NEO4J_PASSWORD", "")
    neo4j_database: str = os.getenv("NEO4J_DATABASE", "regulatory-monitor")
    embed_model_path: str = str((BASE_DIR / (os.getenv("EMBED_MODEL_PATH") or "../Embedding_model")).resolve())

    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_model: str = os.getenv("GEMINI_MODEL") or "gemini-2.5-flash"
    gemini_temperature: float = float(os.getenv("GEMINI_TEMPERATURE") or 0.2)

    documents_dir: Path = BASE_DIR / "documents"
    data_dir: Path = BASE_DIR / "data"
    schemas_dir: Path = BASE_DIR / "schemas"

    handbook_pdf_name: str = "Arthveda_Securities_Policy_Handbook.pdf"
    control_register_name: str = "Arthveda_Control_Register.xlsx"
    extracted_graph_name: str = "arthveda_org_graph.extracted.json"
    graph_schema_name: str = "graph_schema.json"

    @property
    def handbook_pdf_path(self) -> Path:
        return self.documents_dir / self.handbook_pdf_name

    @property
    def control_register_path(self) -> Path:
        return self.documents_dir / self.control_register_name

    @property
    def extracted_graph_path(self) -> Path:
        return self.data_dir / self.extracted_graph_name

    @property
    def graph_schema_path(self) -> Path:
        return self.schemas_dir / self.graph_schema_name


settings = Settings()
