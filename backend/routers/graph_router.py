from fastapi import APIRouter, HTTPException, Query
from neo4j.exceptions import Neo4jError, ServiceUnavailable

from config import settings
from services.company_doc_extractor import ExtractionError, extract_company_graph
from services.graph_file_service import load_graph, load_schema, save_graph
from services.graph_ingestion_service import GraphValidationError, get_graph_summary, ingest_graph

router = APIRouter(prefix="/api/graph", tags=["graph"])


@router.post("/extract")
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


@router.post("/ingest")
async def ingest_extracted_graph(
    reset: bool = Query(False, description="Delete all nodes in the database before ingesting"),
    embed: bool = Query(True, description="Compute embeddings when EMBED_MODEL_PATH is set"),
):
    if not settings.extracted_graph_path.exists():
        raise HTTPException(status_code=404, detail="Extracted graph not found; call POST /api/graph/extract first")

    graph = load_graph(settings.extracted_graph_path)
    schema = load_schema(settings.graph_schema_path)
    try:
        return await ingest_graph(graph, schema, reset=reset, embed=embed)
    except GraphValidationError as error:
        raise HTTPException(status_code=422, detail=error.errors) from error
    except ServiceUnavailable as error:
        raise HTTPException(status_code=503, detail=f"Neo4j is not reachable: {error}") from error
    except Neo4jError as error:
        raise HTTPException(status_code=502, detail=f"Neo4j error: {error.message}") from error


@router.get("/summary")
async def graph_summary():
    try:
        return await get_graph_summary()
    except ServiceUnavailable as error:
        raise HTTPException(status_code=503, detail=f"Neo4j is not reachable: {error}") from error
