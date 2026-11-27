import sys
import os
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote, urlsplit
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from config import settings
from database import close_db, init_db
from database.neo4j_client import close_driver
from repositories import circular_repository
from routers.action_plan_router import router as action_plan_router
from routers.action_router import router as action_router
from routers.assistant_router import router as assistant_router
from routers.audit_router import router as audit_router
from routers.circular_router import router as circular_router
from routers.circular_ws_router import router as circular_ws_router
from routers.finding_router import router as finding_router
from routers.gap_router import router as gap_router
from routers.graph_router import router as graph_router
from routers.owner_router import router as owner_router
from services.assistant.assistant_service import AssistantService
from services.circulars.circular_service import CircularService
from services.circulars.pipeline import CircularPipeline
from services.progress_broker import ProgressBroker
from services.task_registry import TaskRegistry
from utils.embedding_model import get_embedding_model
from utils.llm import get_llm

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    interrupted = await circular_repository.mark_interrupted()
    if interrupted:
        logger.warning("Marked %s circular(s) interrupted by the last shutdown as failed", interrupted)
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    settings.extracted_dir.mkdir(parents=True, exist_ok=True)

    app.state.embedder = get_embedding_model()
    await app.state.embedder.warmup()
    app.state.llm = get_llm()
    if not app.state.llm.available:
        logger.warning("GEMINI_API_KEY is not set; LLM features are disabled")
    logger.info("Embedding model and LLM client (%s) ready", app.state.llm.model)

    app.state.progress_broker = ProgressBroker()
    app.state.tasks = TaskRegistry()
    pipeline = CircularPipeline(app.state.llm, app.state.embedder, app.state.progress_broker.publish)
    app.state.circular_service = CircularService(pipeline, app.state.tasks)
    app.state.assistant_service = AssistantService(app.state.llm, app.state.embedder)
    try:
        yield
    finally:
        await app.state.tasks.shutdown()
        await app.state.llm.aclose()
        await close_driver()
        await close_db()


app = FastAPI(
    title="Backend API",
    description="API for application Backend",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

app.include_router(graph_router)
app.include_router(circular_router)
app.include_router(gap_router)
app.include_router(action_plan_router)
app.include_router(finding_router)
app.include_router(action_router)
app.include_router(owner_router)
app.include_router(audit_router)
app.include_router(assistant_router)
app.include_router(circular_ws_router)


if __name__ == "__main__":
    uvicorn.run(
        app, 
        host="127.0.0.1", 
        port=8000
    )
