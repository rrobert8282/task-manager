import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

import auth
import models
from database import SessionLocal, get_db
from routers.deps import get_state

router = APIRouter(tags=["store"])


# ── Catalog routes ───────────────────────────────────────────────────────────
@router.get("/store/items")
def get_store_items(item_type: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.StoreItem)
    if item_type:
        query = query.filter(models.StoreItem.item_type == item_type)
    return query.all()


def seed_store():
    """Startup task: populate color schemes, fonts, and backgrounds once."""
    db = SessionLocal()
    try:
        exists = db.query(models.StoreItem).filter(
            models.StoreItem.item_type == models.ItemType.color_scheme
        ).first()
        if exists:
            return
        items = [
            models.StoreItem(name="Default", description="Classic clean look", item_type=models.ItemType.color_scheme, cost=0, css_value='{"--app-accent":"#3b82f6","--column-bg":"#ffffff","--task-bg":"#f9fafb","--text-primary":"#111827","--text-secondary":"#6b7280","--text-muted":"#9ca3af","--border":"#e5e7eb","--form-bg":"#f9fafb","--surface":"#ffffff","--app-bg":"#f3f4f6"}', preview="#3b82f6"),
            models.StoreItem(name="Forest", description="Calm green tones", item_type=models.ItemType.color_scheme, cost=0, css_value='{"--app-accent":"#16a34a","--column-bg":"#dcfce7","--task-bg":"#f0fdf4","--text-primary":"#14532d","--text-secondary":"#166534","--text-muted":"#4ade80","--border":"#86efac","--form-bg":"#dcfce7","--surface":"#dcfce7","--app-bg":"#f0fdf4"}', preview="#16a34a"),
            models.StoreItem(name="Sunset", description="Warm orange and pink", item_type=models.ItemType.color_scheme, cost=50, css_value='{"--app-accent":"#f97316","--column-bg":"#ffedd5","--task-bg":"#fff7ed","--text-primary":"#7c2d12","--text-secondary":"#9a3412","--text-muted":"#fb923c","--border":"#fed7aa","--form-bg":"#ffedd5","--surface":"#ffedd5","--app-bg":"#fff7ed"}', preview="#f97316"),
            models.StoreItem(name="Midnight", description="Dark mode vibes", item_type=models.ItemType.color_scheme, cost=50, css_value='{"--app-accent":"#818cf8","--column-bg":"#1e293b","--task-bg":"#0f172a","--text-primary":"#f1f5f9","--text-secondary":"#94a3b8","--text-muted":"#64748b","--border":"#334155","--form-bg":"#1e293b","--surface":"#1e293b","--app-bg":"#0f172a"}', preview="#818cf8"),
            models.StoreItem(name="Void", description="Deep black with grey accents", item_type=models.ItemType.color_scheme, cost=0, css_value='{"--app-accent":"#60a5fa","--column-bg":"#111827","--task-bg":"#1f2937","--text-primary":"#f9fafb","--text-secondary":"#d1d5db","--text-muted":"#9ca3af","--border":"#374151","--form-bg":"#111827","--surface":"#1f2937","--app-bg":"#000000"}', preview="#60a5fa"),
            models.StoreItem(name="Rose", description="Soft pink palette", item_type=models.ItemType.color_scheme, cost=100, css_value='{"--app-accent":"#e11d48","--column-bg":"#ffe4e6","--task-bg":"#fff1f2","--text-primary":"#881337","--text-secondary":"#9f1239","--text-muted":"#fb7185","--border":"#fecdd3","--form-bg":"#ffe4e6","--surface":"#ffe4e6","--app-bg":"#fff1f2"}', preview="#e11d48"),
            models.StoreItem(name="Default Sans", description="Clean system font", item_type=models.ItemType.font, cost=0, css_value="system-ui, sans-serif", preview="Aa"),
            models.StoreItem(name="Roboto", description="Modern and readable", item_type=models.ItemType.font, cost=0, css_value="'Roboto', sans-serif", preview="Aa"),
            models.StoreItem(name="Playfair", description="Elegant serif", item_type=models.ItemType.font, cost=75, css_value="'Playfair Display', serif", preview="Aa"),
            models.StoreItem(name="Space Mono", description="Techy monospace", item_type=models.ItemType.font, cost=75, css_value="'Space Mono', monospace", preview="Aa"),
            models.StoreItem(name="Pacifico", description="Fun and friendly", item_type=models.ItemType.font, cost=100, css_value="'Pacifico', cursive", preview="Aa"),
            models.StoreItem(name="Clean", description="No background", item_type=models.ItemType.app_bg, cost=0, css_value="none", preview="#ffffff"),
            models.StoreItem(name="Soft Grid", description="Subtle dot grid", item_type=models.ItemType.app_bg, cost=0, css_value="radial-gradient(circle, #e5e7eb 1px, transparent 1px)", preview="#e5e7eb"),
            models.StoreItem(name="Aurora", description="Gradient sky", item_type=models.ItemType.app_bg, cost=150, css_value="linear-gradient(135deg, #667eea 0%, #764ba2 100%)", preview="linear-gradient(135deg,#667eea,#764ba2)"),
            models.StoreItem(name="Ocean", description="Deep blue gradient", item_type=models.ItemType.app_bg, cost=150, css_value="linear-gradient(135deg, #0093E9 0%, #80D0C7 100%)", preview="linear-gradient(135deg,#0093E9,#80D0C7)"),
            models.StoreItem(name="Plain", description="Default column style", item_type=models.ItemType.column_bg, cost=0, css_value="none", preview="#ffffff"),
            models.StoreItem(name="Plain row", description="Default task style", item_type=models.ItemType.task_bg, cost=0, css_value="none", preview="#ffffff"),
        ]
        db.add_all(items)
        db.commit()
    finally:
        db.close()


# ── Sprite pack catalog ──────────────────────────────────────────────────────
# Pack definitions: base data used to derive both piece prices and pack price.
SPRITE_PACK_DEFS = {
    "forest": {
        "display_name": "Forest Friends",
        "description": "Woodland creatures for your tasks",
        "base_cost": 110,
    },
    "space": {
        "display_name": "Space Explorer",
        "description": "Cosmic vibes across your workspace",
        "base_cost": 200,
    },
    "ocean": {
        "display_name": "Ocean Depths",
        "description": "Deep sea creatures for deep focus",
        "base_cost": 100,
    },
    "triangle_noise": {
        "display_name": "Triangle Noise",
        "description": "Geometric noise for your tasks",
        "base_cost": 240,
        "ext": "webp",
    },
    "triangle_wire": {
        "display_name": "Triangle Wire",
        "description": "Wireframe geometry for your tasks",
        "base_cost": 180,
        "ext": "webp",
    },
    "console": {
        "display_name": "Console Output",
        "description": "A console output theme for your tasks",
        "base_cost": 330,
        "ext": "webp",
    },
}
SPRITE_PACK_DISCOUNT = 0.8  # 20% off when buying remaining pieces as part of a pack


def sprite_piece_price(base_cost: int) -> int:
    return round(base_cost / 4)


def seed_sprite_packs():
    """Startup task: derive sprite piece + pack StoreItems from SPRITE_PACK_DEFS."""
    db = SessionLocal()
    try:
        existing = set()
        for it in db.query(models.StoreItem).all():
            if it.item_type != models.ItemType.sprite_pack or not it.meta:
                continue
            try:
                existing.add(json.loads(it.meta).get("pack"))
            except (ValueError, TypeError):
                continue

        rows = []
        for pack_key, info in SPRITE_PACK_DEFS.items():
            if pack_key in existing:
                continue

            ext = info.get("ext", "png")
            piece_price = sprite_piece_price(info["base_cost"])
            sprites = {
                "card": f"{pack_key}/card.{ext}",
                "column": f"{pack_key}/column.{ext}",
                "bg_overlay": f"{pack_key}/bg_overlay.{ext}",
                "profile": f"{pack_key}/profile.{ext}",
            }

            for slot, path in sprites.items():
                rows.append(models.StoreItem(
                    name=f"{info['display_name']} - {slot.replace('_', ' ').title()}",
                    description=f"{slot.replace('_', ' ').title()} piece from {info['display_name']}",
                    cost=piece_price,
                    item_type=models.ItemType.sprite_piece,
                    css_value="",
                    meta=json.dumps({"pack": pack_key, "slot": slot, "path": path}),
                ))

            # Pack bundle row — baseline price shown when user owns none of its pieces
            bundle_baseline = round(piece_price * 4 * SPRITE_PACK_DISCOUNT)
            rows.append(models.StoreItem(
                name=info["display_name"],
                description=info["description"],
                cost=bundle_baseline,
                item_type=models.ItemType.sprite_pack,
                css_value="",
                meta=json.dumps({
                    "pack": pack_key,
                    "preview": sprites["profile"],
                    "sprites": sprites,
                }),
            ))

        if rows:
            db.add_all(rows)
            db.commit()
    finally:
        db.close()


def _pack_pieces(db: Session, pack_key: str):
    """All sprite_piece StoreItems belonging to a given pack key."""
    pieces = db.query(models.StoreItem).filter(
        models.StoreItem.item_type == models.ItemType.sprite_piece
    ).all()
    return [p for p in pieces if json.loads(p.meta).get("pack") == pack_key]


def _owned_item_ids(db: Session, user_id: int, item_ids: list[int]) -> set[int]:
    if not item_ids:
        return set()
    rows = db.query(models.Purchase).filter(
        models.Purchase.user_id == user_id,
        models.Purchase.item_id.in_(item_ids)
    ).all()
    return {r.item_id for r in rows}


def _maybe_grant_pack(db: Session, user_id: int, pack_key: str):
    """If the user now owns all pieces of a pack, grant the pack itself for free."""
    pack_item = db.query(models.StoreItem).filter(
        models.StoreItem.item_type == models.ItemType.sprite_pack
    ).all()
    pack_item = next((p for p in pack_item if json.loads(p.meta).get("pack") == pack_key), None)
    if not pack_item:
        return
    already_pack = db.query(models.Purchase).filter(
        models.Purchase.item_id == pack_item.id,
        models.Purchase.user_id == user_id
    ).first()
    if already_pack:
        return
    pieces = _pack_pieces(db, pack_key)
    owned = _owned_item_ids(db, user_id, [p.id for p in pieces])
    if pieces and all(p.id in owned for p in pieces):
        db.add(models.Purchase(item_id=pack_item.id, user_id=user_id))
        db.commit()


# ── Purchase / equip routes ──────────────────────────────────────────────────
@router.post("/store/buy/{item_id}")
def buy_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    item = db.query(models.StoreItem).filter(models.StoreItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    already = db.query(models.Purchase).filter(
        models.Purchase.item_id == item_id,
        models.Purchase.user_id == current_user.id
    ).first()
    if already:
        return {"message": "already owned"}
    state = get_state(current_user.id, db)

    if item.item_type == models.ItemType.sprite_pack:
        meta = json.loads(item.meta)
        pack_key = meta["pack"]
        pieces = _pack_pieces(db, pack_key)
        owned = _owned_item_ids(db, current_user.id, [p.id for p in pieces])
        missing = [p for p in pieces if p.id not in owned]
        raw_sum = sum(p.cost for p in missing)
        effective_cost = round(raw_sum * SPRITE_PACK_DISCOUNT)
        if effective_cost > 0 and state.coins < effective_cost:
            raise HTTPException(status_code=400, detail="Not enough coins")
        state.coins -= effective_cost
        for p in missing:
            db.add(models.Purchase(item_id=p.id, user_id=current_user.id))
        db.add(models.Purchase(item_id=item_id, user_id=current_user.id))
        db.commit()
        return {"message": "purchased", "coins": state.coins, "price_paid": effective_cost}

    if item.cost > 0 and state.coins < item.cost:
        raise HTTPException(status_code=400, detail="Not enough coins")
    state.coins -= item.cost
    db.add(models.Purchase(item_id=item_id, user_id=current_user.id))
    db.commit()

    if item.item_type == models.ItemType.sprite_piece:
        pack_key = json.loads(item.meta)["pack"]
        _maybe_grant_pack(db, current_user.id, pack_key)

    return {"message": "purchased", "coins": state.coins}


@router.get("/store/inventory")
def get_inventory(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    purchases = db.query(models.Purchase).filter(models.Purchase.user_id == current_user.id).all()
    item_ids = [p.item_id for p in purchases]
    return db.query(models.StoreItem).filter(models.StoreItem.id.in_(item_ids)).all()


@router.post("/store/equip/{item_id}")
def equip_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    item = db.query(models.StoreItem).filter(models.StoreItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    owned = db.query(models.Purchase).filter(
        models.Purchase.item_id == item_id,
        models.Purchase.user_id == current_user.id
    ).first()
    if not owned and item.cost > 0:
        raise HTTPException(status_code=403, detail="Item not owned")
    state = get_state(current_user.id, db)
    equipped = json.loads(state.equipped_json)
    equipped[item.item_type.value] = item_id
    state.equipped_json = json.dumps(equipped)
    db.commit()
    return {"message": "equipped", "equipped": equipped}


class EquipSpriteSchema(BaseModel):
    item_id: int  # id of an owned sprite_piece StoreItem


VALID_SLOTS = {"card", "column", "bg_overlay", "profile"}


@router.post("/store/equip-sprite")
def equip_sprite(
    body: EquipSpriteSchema,
    current_user=Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    item = db.query(models.StoreItem).filter(models.StoreItem.id == body.item_id).first()
    if not item or item.item_type != models.ItemType.sprite_piece:
        raise HTTPException(404, "Sprite piece not found")

    purchase = db.query(models.Purchase).filter(
        models.Purchase.user_id == current_user.id,
        models.Purchase.item_id == body.item_id
    ).first()
    if not purchase:
        raise HTTPException(403, "You don't own this sprite piece")

    meta = json.loads(item.meta)
    slot = meta.get("slot")
    sprite_path = meta.get("path")
    if slot not in VALID_SLOTS or not sprite_path:
        raise HTTPException(400, "This piece has invalid slot/path metadata")

    state = get_state(current_user.id, db)
    equipped = json.loads(state.equipped_json) if state.equipped_json else {}
    equipped[f"{slot}_sprite"] = sprite_path
    state.equipped_json = json.dumps(equipped)
    db.commit()

    return {"equipped": equipped}


# ── App state ─────────────────────────────────────────────────────────────────
@router.get("/state")
def get_app_state(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    state = get_state(current_user.id, db)
    return {"coins": state.coins, "equipped": json.loads(state.equipped_json)}
