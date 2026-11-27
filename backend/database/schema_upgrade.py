"""Adds columns introduced by newer model versions to tables created by older ones.

`Tortoise.generate_schemas` only creates missing tables, so a field added to an existing model would otherwise be
absent from a database created earlier. New columns are added as nullable; rows written before the upgrade read
those fields as None.
"""

import logging

from tortoise import Tortoise

logger = logging.getLogger(__name__)


async def add_missing_columns() -> list[str]:
    connection = Tortoise.get_connection("default")
    added = []
    for model in Tortoise.apps["models"].values():
        table = model._meta.db_table
        existing = {row["name"] for row in await connection.execute_query_dict(f'PRAGMA table_info("{table}")')}
        for field_name, column in model._meta.fields_db_projection.items():
            if column in existing:
                continue
            sql_type = model._meta.fields_map[field_name].get_for_dialect("sqlite", "SQL_TYPE")
            await connection.execute_script(f'ALTER TABLE "{table}" ADD COLUMN "{column}" {sql_type} NULL')
            added.append(f"{table}.{column}")
    if added:
        logger.info("Added %s column(s) to existing tables: %s", len(added), ", ".join(added))
    return added
