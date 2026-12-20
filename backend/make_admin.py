import sys

from sqlalchemy import select

import app.models  # noqa: F401
from app.database.session import SessionLocal
from app.models.user import User


def main() -> None:
    if len(sys.argv) != 2:
        print("Usage: python make_admin.py user@example.com")
        sys.exit(1)
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == sys.argv[1].lower()))
        if user is None:
            print("No user with that email. Register first.")
            sys.exit(1)
        user.role = "admin"
        db.commit()
        print(f"{user.email} is now an admin.")


if __name__ == "__main__":
    main()