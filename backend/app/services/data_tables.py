"""Generic helpers to find every table that holds a user's data (used by admin stats and the privacy center)."""
from datetime import datetime, timedelta, timezone

from sqlalchemy import Table, select

from app.database.session import Base

SKIP_TABLES = {"users", "refresh_tokens", "auth_tokens"}


def owner_clause(table: Table, user_id: str):
    """Where-clause selecting the rows of one user, or None if the table is not user data."""
    if table.name in SKIP_TABLES:
        return None
    if "user_id" in table.c:
        return table.c.user_id == user_id
    for fk in table.foreign_keys:
        parent = fk.column.table
        if parent is not table and parent.name not in SKIP_TABLES and "user_id" in parent.c and fk.column.name == "id":
            return fk.parent.in_(select(parent.c.id).where(parent.c.user_id == user_id))
    return None


def owned_tables() -> list[Table]:
    """Tables with user data, parents first."""
    out = []
    for t in Base.metadata.sorted_tables:
        if t.name in SKIP_TABLES:
            continue
        if "user_id" in t.c:
            out.append(t)
            continue
        for fk in t.foreign_keys:
            parent = fk.column.table
            if parent is not t and parent.name not in SKIP_TABLES and "user_id" in parent.c:
                out.append(t)
                break
    return out


def find_table(*needles: str, exact: str | None = None) -> Table | None:
    for t in Base.metadata.sorted_tables:
        if exact and t.name == exact:
            return t
    if exact:
        return None
    for t in Base.metadata.sorted_tables:
        if any(n in t.name for n in needles):
            return t
    return None


def as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def last_days(n: int) -> list[str]:
    today = datetime.now(timezone.utc).date()
    return [(today - timedelta(days=i)).isoformat() for i in range(n - 1, -1, -1)]