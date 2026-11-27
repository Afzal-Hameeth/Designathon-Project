"""Retrieves the company evidence relevant to an obligation from the Neo4j company graph.

1. Policy sections: vector search (policy_section_vec) and full-text search (policy_section_text), merged with
   reciprocal rank fusion.
2. Controls and systems: direct vector search (control_vec, system_vec), so evidence that is not linked to a
   matched section is still found.
3. Graph expansion from those seeds along fixed relationship rules (parent and child sections, references,
   enforcing controls, governed and implementing systems, policies and owners).

Every node is captured as a snapshot of its properties at retrieval time, so a verdict can later be audited
against exactly the evidence it was based on, even after the company graph changes.
"""

import asyncio
import logging
from dataclasses import dataclass, field

from neo4j.exceptions import ClientError

from database.neo4j_client import get_session
from services.text_match import lucene_escape, lucene_phrase
from utils.embedding_model import EmbeddingModel

logger = logging.getLogger(__name__)

SECTION_VECTOR_LIMIT = 10
SECTION_FULLTEXT_LIMIT = 10
FUSED_SECTION_LIMIT = 6
CONTROL_VECTOR_LIMIT = 5
SYSTEM_VECTOR_LIMIT = 3
RRF_K = 60
MAX_EXPANSION_ROUNDS = 4

SECTION_FULLTEXT_INDEX = "policy_section_text"
VECTOR_INDEXES = {"PolicySection": "policy_section_vec", "Control": "control_vec", "System": "system_vec"}
EXCLUDED_PROPERTIES = {"embedding"}

Rule = tuple[str, str]
SEED_RULES: dict[str, list[Rule]] = {
    "PolicySection": [
        ("HAS_SECTION", "in"), ("HAS_SUBSECTION", "in"), ("HAS_SUBSECTION", "out"),
        ("REFERENCES", "out"), ("ENFORCED_BY", "out"), ("GOVERNS", "out"),
    ],
    "Control": [("ENFORCED_BY", "in"), ("IMPLEMENTED_IN", "out"), ("OWNED_BY", "out")],
    "System": [("OWNED_BY", "out")],
}
FOLLOW_RULES: dict[str, list[Rule]] = {
    "PolicySection": [("HAS_SECTION", "in"), ("HAS_SUBSECTION", "in")],
    "Control": [("IMPLEMENTED_IN", "out"), ("OWNED_BY", "out")],
    "System": [("OWNED_BY", "out")],
    "Policy": [("OWNED_BY", "out")],
}

_EXPAND_QUERY = """
UNWIND $sources AS source
MATCH (n) WHERE n.id = source.id AND source.label IN labels(n)
MATCH (n)-[r]-(m)
WHERE [type(r), CASE WHEN startNode(r) = n THEN 'out' ELSE 'in' END] IN source.rules
RETURN source.label AS source_label, source.id AS source_id, type(r) AS rel, startNode(r) = n AS outgoing,
       labels(m)[0] AS label, properties(m) AS props
"""


@dataclass
class EvidenceNode:
    label: str
    id: str
    title: str | None
    snapshot: dict
    method: str
    score: float | None = None
    via: str | None = None
    rank: int = 0
    relationships: list[dict] = field(default_factory=list)


@dataclass
class ObligationEvidence:
    nodes: list[EvidenceNode]

    def get(self, label: str, node_id: str) -> EvidenceNode | None:
        return next((node for node in self.nodes if node.label == label and node.id == node_id), None)

    def ids(self, label: str) -> set[str]:
        return {node.id for node in self.nodes if node.label == label}


@dataclass
class EvidenceQuery:
    text: str
    topic: str


def _jsonable(value):
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    if isinstance(value, (list, tuple)):
        return [_jsonable(item) for item in value]
    return str(value)


def _snapshot(props: dict) -> dict:
    return {key: _jsonable(value) for key, value in sorted(props.items()) if key not in EXCLUDED_PROPERTIES}


def _title(label: str, props: dict) -> str | None:
    if label == "PolicySection":
        return props.get("breadcrumb") or props.get("title")
    if label == "Policy":
        return props.get("title")
    if label == "Owner":
        return f'{props.get("name")} ({props.get("role")})' if props.get("role") else props.get("name")
    return props.get("name")


def _fuse(ranked_lists: dict[str, list[tuple[str, float]]], limit: int) -> list[tuple[str, float, str]]:
    """Reciprocal rank fusion; returns (id, fused score, method) with method naming the lists it came from."""
    scores: dict[str, float] = {}
    methods: dict[str, list[str]] = {}
    for method, ranked in ranked_lists.items():
        for position, (node_id, _) in enumerate(ranked, start=1):
            scores[node_id] = scores.get(node_id, 0.0) + 1.0 / (RRF_K + position)
            methods.setdefault(node_id, []).append(method)
    ordered = sorted(scores, key=lambda node_id: scores[node_id], reverse=True)[:limit]
    return [
        (node_id, round(scores[node_id], 6), "hybrid" if len(methods[node_id]) > 1 else methods[node_id][0])
        for node_id in ordered
    ]


class EvidenceRetriever:
    def __init__(self, embedder: EmbeddingModel, concurrency: int):
        self.embedder = embedder
        self.concurrency = concurrency

    async def retrieve_many(self, queries: list[EvidenceQuery]) -> list[ObligationEvidence]:
        if not queries:
            return []
        vectors = await self.embedder.aembed([f"{query.topic}: {query.text}" for query in queries])
        semaphore = asyncio.Semaphore(self.concurrency)

        async def run(query: EvidenceQuery, vector: list[float]) -> ObligationEvidence:
            async with semaphore:
                return await self.retrieve(query, vector)

        return list(await asyncio.gather(*(run(query, vector) for query, vector in zip(queries, vectors))))

    async def retrieve(self, query: EvidenceQuery, vector: list[float]) -> ObligationEvidence:
        async with get_session() as session:
            section_hits = _fuse(
                {
                    "vector": await self._vector_search(session, "PolicySection", vector, SECTION_VECTOR_LIMIT),
                    "fulltext": await self._fulltext_sections(session, query),
                },
                FUSED_SECTION_LIMIT,
            )
            control_hits = await self._vector_search(session, "Control", vector, CONTROL_VECTOR_LIMIT)
            system_hits = await self._vector_search(session, "System", vector, SYSTEM_VECTOR_LIMIT)

            seeds = (
                [("PolicySection", node_id, score, method) for node_id, score, method in section_hits]
                + [("Control", node_id, score, "vector") for node_id, score in control_hits]
                + [("System", node_id, score, "vector") for node_id, score in system_hits]
            )
            nodes = await self._load_seeds(session, seeds)
            await self._expand(session, nodes)

        ordered = list(nodes.values())
        for rank, node in enumerate(ordered, start=1):
            node.rank = rank
        return ObligationEvidence(nodes=ordered)

    async def _vector_search(self, session, label: str, vector: list[float], limit: int) -> list[tuple[str, float]]:
        result = await session.run(
            f"MATCH (n:`{label}`) SEARCH n IN (VECTOR INDEX {VECTOR_INDEXES[label]} FOR $vector LIMIT {int(limit)}) "
            "SCORE AS score RETURN n.id AS id, score",
            vector=vector,
        )
        return [(record["id"], round(float(record["score"]), 4)) async for record in result]

    async def _fulltext_sections(self, session, query: EvidenceQuery) -> list[tuple[str, float]]:
        terms = lucene_escape(f"{query.topic} {query.text}".lower())
        search = f"{lucene_phrase(query.topic.lower())}^2 {terms}" if query.topic.strip() else terms
        try:
            result = await session.run(
                f"CALL db.index.fulltext.queryNodes('{SECTION_FULLTEXT_INDEX}', $search) YIELD node, score "
                f"RETURN node.id AS id, score LIMIT {SECTION_FULLTEXT_LIMIT}",
                search=search,
            )
            return [(record["id"], round(float(record["score"]), 4)) async for record in result]
        except ClientError as error:
            logger.warning("Full-text section search failed, using vector results only: %s", error.message)
            return []

    async def _load_seeds(self, session, seeds: list[tuple[str, str, float, str]]) -> dict[tuple[str, str], EvidenceNode]:
        result = await session.run(
            "UNWIND $seeds AS seed MATCH (n) WHERE n.id = seed.id AND seed.label IN labels(n) "
            "RETURN seed.label AS label, n.id AS id, properties(n) AS props",
            seeds=[{"label": label, "id": node_id} for label, node_id, _, _ in seeds],
        )
        props_by_key = {(record["label"], record["id"]): record["props"] async for record in result}
        nodes: dict[tuple[str, str], EvidenceNode] = {}
        for label, node_id, score, method in seeds:
            key = (label, node_id)
            if key in props_by_key and key not in nodes:
                props = props_by_key[key]
                nodes[key] = EvidenceNode(label, node_id, _title(label, props), _snapshot(props), method, score)
        return nodes

    async def _expand(self, session, nodes: dict[tuple[str, str], EvidenceNode]) -> None:
        frontier = [(key, SEED_RULES) for key in nodes]
        edges: set[tuple[str, str, str]] = set()
        for _ in range(MAX_EXPANSION_ROUNDS):
            sources = [
                {"label": label, "id": node_id, "rules": [list(rule) for rule in rules[label]]}
                for (label, node_id), rules in frontier
                if label in rules
            ]
            if not sources:
                break
            result = await session.run(_EXPAND_QUERY, sources=sources)
            added: list[tuple[str, str]] = []
            async for record in result:
                source_id, label, props = record["source_id"], record["label"], record["props"]
                target_id = props.get("id")
                if target_id is None:
                    continue
                start, end = (source_id, target_id) if record["outgoing"] else (target_id, source_id)
                edges.add((start, record["rel"], end))
                key = (label, target_id)
                if key not in nodes:
                    nodes[key] = EvidenceNode(
                        label, target_id, _title(label, props), _snapshot(props), "graph",
                        via=f"{start} -{record['rel']}-> {end}",
                    )
                    added.append(key)
            frontier = [(key, FOLLOW_RULES) for key in added]

        by_id: dict[str, list[EvidenceNode]] = {}
        for node in nodes.values():
            by_id.setdefault(node.id, []).append(node)
        for start, rel, end in sorted(edges):
            edge = {"type": rel, "from": start, "to": end}
            for node_id in (start, end):
                for node in by_id.get(node_id, []):
                    if edge not in node.relationships:
                        node.relationships.append(edge)
