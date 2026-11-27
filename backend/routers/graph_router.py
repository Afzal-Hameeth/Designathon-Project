import logging

from fastapi import APIRouter, Depends, HTTPException, Query

from config import settings
from database.models import UserRole
from database.neo4j_client import Neo4jError, ServiceUnavailable
from routers.auth_dependencies import current_user, require_roles
from services.auth.user_seed import sync_owners
from services.company_doc_extractor import ExtractionError, extract_company_graph
from services.graph_file_service import load_graph, load_schema, save_graph
from services.graph_ingestion_service import GraphValidationError, get_graph_summary, ingest_graph

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/graph", tags=["graph"], dependencies=[Depends(current_user)])
admin_only = [Depends(require_roles(UserRole.ADMINISTRATOR))]

GRAPH_UNAVAILABLE = "The company graph store is not reachable right now."


@router.post("/extract", dependencies=admin_only)
async def extract_graph_from_documents():
    for path in (settings.handbook_pdf_path, settings.control_register_path):
        if not path.exists():
            raise HTTPException(status_code=404, detail=f"Source document not found: {path.name}")
    try:
        graph = extract_company_graph(settings.handbook_pdf_path, settings.control_register_path)
    except ExtractionError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    save_graph(graph, settings.extracted_graph_path)
    return {
        "output": settings.extracted_graph_name,
        "source_documents": graph["metadata"]["source_documents"],
        "nodes": len(graph["nodes"]),
        "relationships": len(graph["relationships"]),
    }


@router.post("/ingest", dependencies=admin_only)
async def ingest_extracted_graph(
    reset: bool = Query(False, description="Delete all nodes in the database before ingesting"),
    embed: bool = Query(True, description="Compute embeddings when EMBED_MODEL_PATH is set"),
):
    if not settings.extracted_graph_path.exists():
        raise HTTPException(status_code=404, detail="Extracted graph not found; call POST /api/graph/extract first")

    graph = load_graph(settings.extracted_graph_path)
    schema = load_schema(settings.graph_schema_path)
    try:
        summary = await ingest_graph(graph, schema, reset=reset, embed=embed)
        summary["owners_added"] = await sync_owners(graph)
        return summary
    except GraphValidationError as error:
        raise HTTPException(status_code=422, detail=error.errors) from error
    except ServiceUnavailable as error:
        logger.warning("Graph ingest could not reach Neo4j: %s", error)
        raise HTTPException(status_code=503, detail=GRAPH_UNAVAILABLE) from error
    except Neo4jError as error:
        logger.error("Graph ingest failed in Neo4j: %s", error.message)
        raise HTTPException(status_code=502, detail="The company graph store rejected the update.") from error


@router.get("/summary")
async def graph_summary():
    try:
        return await get_graph_summary()
    except ServiceUnavailable as error:
        logger.warning("Graph summary could not reach Neo4j: %s", error)
        raise HTTPException(status_code=503, detail=GRAPH_UNAVAILABLE) from error
