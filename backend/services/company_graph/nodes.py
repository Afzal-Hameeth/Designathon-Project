"""Company graph nodes as captured at retrieval time: a JSON-safe snapshot of their properties, without embeddings."""

from dataclasses import dataclass, field

EXCLUDED_PROPERTIES = {"embedding"}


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


def _jsonable(value):
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    if isinstance(value, (list, tuple)):
        return [_jsonable(item) for item in value]
    return str(value)


def snapshot(props: dict) -> dict:
    return {key: _jsonable(value) for key, value in sorted(props.items()) if key not in EXCLUDED_PROPERTIES}


def title(label: str, props: dict) -> str | None:
    if label == "PolicySection":
        return props.get("breadcrumb") or props.get("title")
    if label == "Policy":
        return props.get("title")
    if label == "Owner":
        return f'{props.get("name")} ({props.get("role")})' if props.get("role") else props.get("name")
    return props.get("name")
