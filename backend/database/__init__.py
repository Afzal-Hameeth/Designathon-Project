import logging

from tortoise import Tortoise

from config import settings

logger = logging.getLogger(__name__)


async def init_db():
    await Tortoise.init(
        db_url=f"sqlite://{settings.sqlite_path.as_posix()}",
        modules={"models": ["database.models"]},
        _create_db=True,
        _enable_global_fallback=True,
    )
    await Tortoise.generate_schemas()


async def close_db():
    await Tortoise.close_connections()
    logger.info("SQLite (Tortoise) connections closed")
