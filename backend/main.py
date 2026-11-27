import sys
import os
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote, urlsplit
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from database import close_db, init_db
from database.neo4j_client import close_driver
from routers.graph_router import router as graph_router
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
    app.state.embedder = get_embedding_model()
    await app.state.embedder.warmup()
    app.state.llm = get_llm()
    if not app.state.llm.available:
        logger.warning("GEMINI_API_KEY is not set; LLM features are disabled")
    logger.info("Embedding model and LLM client (%s) ready", app.state.llm.model)
    try:
        yield
    finally:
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
)

app.include_router(graph_router)


if __name__ == "__main__":
    uvicorn.run(
        app, 
        host="127.0.0.1", 
        port=8000
    )
