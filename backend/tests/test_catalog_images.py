from pathlib import Path

from app.db.catalog_images import OLD_TO_LOCAL

ROOT = Path(__file__).resolve().parents[2]


def test_local_catalog_images_exist() -> None:
    for local in OLD_TO_LOCAL.values():
        assert (ROOT / "frontend" / "public" / local.lstrip("/")).is_file(), local


def test_seed_no_longer_uses_wrong_photos() -> None:
    seed = (ROOT / "backend" / "app" / "db" / "seed.py").read_text(encoding="utf-8")
    for old in OLD_TO_LOCAL:
        assert old not in seed
