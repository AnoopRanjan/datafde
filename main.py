"""Application entry point: python main.py"""

import uvicorn

from app.app_factory import create_app
from app.config import HOST, PORT
from app.database import SessionLocal, init_db
from app.seed import seed_all

app = create_app()


def bootstrap_database() -> None:
    """Ensure SQLite database and learning content are initialized before serving."""
    init_db()
    db = SessionLocal()
    try:
        seed_all(db)
    finally:
        db.close()


if __name__ == "__main__":
    bootstrap_database()
    print(f"Data + AI + FDE Learning Academy running at http://{HOST}:{PORT}")
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False)
