from tortoise import Tortoise
from pathlib import Path
import logging

logger = logging.getLogger(__name__)

async def init_db():
    await Tortoise.init(
        db_url="sqlite://db.sqlite3",
        modules={"models": ["database.models"]},
        _create_db=True,
    )
    await Tortoise.generate_schemas()

async def close_db():
    await Tortoise.close_connections()
    logger.info("SQLite (Tortoise) connections closed")