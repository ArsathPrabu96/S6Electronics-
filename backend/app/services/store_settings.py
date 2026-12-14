from sqlalchemy.orm import Session

from app.models import StoreSetting

DEFAULTS: dict[str, dict] = {
    "store": {
        "name": "SYN6 Electronics",
        "tagline": "Powering Ideas. Building Innovation.",
        "email": "support@syn6electronics.example",
        "phone": "+91 00000 00000",
        "address": "Business address to be added, India",
        "gstin": "",
    },
    "shipping": {"flat_rate": 59, "free_above": 999},
    "tax": {"gst_percent": 18, "prices_include_gst": True},
}


def get_setting(db: Session, key: str) -> dict:
    row = db.get(StoreSetting, key)
    return {**DEFAULTS.get(key, {}), **(row.value if row else {})}


def put_setting(db: Session, key: str, value: dict) -> dict:
    row = db.get(StoreSetting, key)
    merged = {**get_setting(db, key), **value}
    if row:
        row.value = merged
    else:
        db.add(StoreSetting(key=key, value=merged))
    return merged
