"""The company graph read from Neo4j, used when NEO4J_FLAG is true.

This is the original pipeline unchanged: the same Cypher queries and indexes, moved behind the interface that the
SQLite implementation (sqlite_graph.py) also provides.
"""

import logging

from database.neo4j_client import ClientError
from services.company_graph import search as graph_search
from services.company_graph.nodes import EvidenceNode, snapshot
from services.company_graph.search import Rules
from services.text_match import lucene_escape, lucene_phrase

logger = logging.getLogger(__name__)

SECTION_FULLTEXT_INDEX = "policy_section_text"
ORGANIZATION_FULLTEXT_INDEX = "organization_text"

_OWNERS_QUERY = """
MATCH (o:Owner)
OPTIONAL MATCH (n)-[:OWNED_BY]->(o)
WITH o, collect(DISTINCT {label: labels(n)[0], id: n.id}) AS owns
RETURN properties(o) AS props, owns
ORDER BY o.name
"""


class Neo4jGraph:
    def __init__(self, session):
        self.session = session

    async def vector_search(
        self, label: str, vector: list[float], limit: int, status: str | None = None
    ) -> list[tuple[str, float]]:
        return await graph_search.vector_search(self.session, label, vector, limit, status)

    async def fulltext_sections(self, topic: str, text: str, limit: int) -> list[tuple[str, float]]:
        """Policy sections matching the topic (boosted as a phrase) and the obligation text."""
        terms = lucene_escape(f"{topic} {text}".lower())
        search = f"{lucene_phrase(topic.lower())}^2 {terms}" if topic.strip() else terms
        try:
            result = await self.session.run(
                f"CALL db.index.fulltext.queryNodes('{SECTION_FULLTEXT_INDEX}', $search) YIELD node, score "
                f"RETURN node.id AS id, score LIMIT {int(limit)}",
                search=search,
            )
            return [(record["id"], round(float(record["score"]), 4)) async for record in result]
        except ClientError as error:
            logger.warning("Full-text section search failed, using vector results only: %s", error.message)
            return []

    async def load_seeds(self, seeds: list[tuple[str, str, float, str]]) -> dict[tuple[str, str], EvidenceNode]:
        return await graph_search.load_seeds(self.session, seeds)

    async def expand(
        self,
        nodes: dict[tuple[str, str], EvidenceNode],
        seed_rules: Rules,
        follow_rules: Rules,
        max_rounds: int,
    ) -> None:
        await graph_search.expand(self.session, nodes, seed_rules, follow_rules, max_rounds)

    async def load_organization(self) -> dict | None:
        result = await self.session.run(
            "MATCH (o:Organization) RETURN o.id AS id, o.name AS name, o.entity_types AS entity_types, "
            "o.registrations AS registrations, o.description AS description, o.entity_aliases AS entity_aliases LIMIT 1"
        )
        record = await result.single()
        return dict(record) if record is not None else None

    async def save_organization_aliases(self, organization_id: str, aliases: list[str]) -> None:
        await (await self.session.run(
            "MATCH (o:Organization {id: $id}) SET o.entity_aliases = $aliases", id=organization_id, aliases=aliases
        )).consume()

    async def organization_phrase_scores(self, aliases: list[str], organization_id: str) -> dict[str, float]:
        """Score per lower-cased alias that appears as a phrase in the organisation's searchable text."""
        scores: dict[str, float] = {}
        for alias in aliases:
            result = await self.session.run(
                f"CALL db.index.fulltext.queryNodes('{ORGANIZATION_FULLTEXT_INDEX}', $search) YIELD node, score "
                "WHERE node.id = $organization_id RETURN score",
                search=lucene_phrase(alias),
                organization_id=organization_id,
            )
            record = await result.single()
            if record is not None:
                scores[alias.lower()] = float(record["score"])
        return scores

    async def list_owners(self) -> list[dict]:
        result = await self.session.run(_OWNERS_QUERY)
        return [
            {
                **snapshot(record["props"]),
                "owns": sorted((item for item in record["owns"] if item["id"]), key=lambda item: item["id"]),
            }
            async for record in result
        ]

    async def get_owner(self, owner_id: str) -> dict | None:
        result = await self.session.run("MATCH (o:Owner {id: $id}) RETURN properties(o) AS props", id=owner_id)
        record = await result.single()
        return snapshot(record["props"]) if record else None
