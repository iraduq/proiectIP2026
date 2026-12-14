"""Corectează pozele nepotrivite din catalogul deja existent în baza de date."""
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

_UNSPLASH = "https://images.unsplash.com/photo-{}?auto=format&fit=crop&w=900&q=80"

# poză veche (Unsplash) -> ilustrație locală din frontend/public/catalog
OLD_TO_LOCAL = {
    _UNSPLASH.format("1563206767-5b18f218e8de"): "/catalog/brat-robotic.svg",
    _UNSPLASH.format("1581092162384-8987c1d64718"): "/catalog/osciloscop.svg",
    _UNSPLASH.format("1581092160607-ee22621dd758"): "/catalog/imprimanta-3d.svg",
}


async def refresh_catalog_images(db: AsyncSession) -> None:
    for old, new in OLD_TO_LOCAL.items():
        await db.execute(
            text("UPDATE resurse SET imagine_url = :new WHERE imagine_url = :old"),
            {"new": new, "old": old},
        )
