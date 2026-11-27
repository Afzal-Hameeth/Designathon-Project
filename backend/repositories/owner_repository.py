"""Read access to the Owner nodes of the Neo4j company graph."""

from database.neo4j_client import get_session
from services.company_graph.nodes import snapshot

_OWNERS_QUERY = """
MATCH (o:Owner)
OPTIONAL MATCH (n)-[:OWNED_BY]->(o)
WITH o, collect(DISTINCT {label: labels(n)[0], id: n.id}) AS owns
RETURN properties(o) AS props, owns
ORDER BY o.name
"""


def _owner(props: dict, owns: list[dict]) -> dict:
    return {**snapshot(props), "owns": sorted((item for item in owns if item["id"]), key=lambda item: item["id"])}


async def list_owners() -> list[dict]:
    async with get_session() as session:
        result = await session.run(_OWNERS_QUERY)
        return [_owner(record["props"], record["owns"]) async for record in result]


async def get_owner(owner_id: str) -> dict | None:
    async with get_session() as session:
        result = await session.run("MATCH (o:Owner {id: $id}) RETURN properties(o) AS props", id=owner_id)
        record = await result.single()
    return snapshot(record["props"]) if record else None
