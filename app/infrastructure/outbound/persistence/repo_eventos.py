from datetime import datetime

from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Mapped, Session, mapped_column

from app.infrastructure.outbound.persistence.repo_sqlite import Base


class EventoWebhookTabla(Base):
    __tablename__ = "eventos_webhook"
    webhook_id: Mapped[str] = mapped_column(primary_key=True)  # el id que manda Pey
    tipo: Mapped[str]
    payload: Mapped[str]
    recibido_en: Mapped[datetime] = mapped_column(server_default=func.now())


class RepoEventos:
    def __init__(self, engine):
        self.engine = engine
        Base.metadata.create_all(engine)

    def registrar(self, webhook_id: str, tipo: str, payload: str) -> bool:
        """True si es nuevo, False si ya lo habíamos recibido (reintento de Pey)."""
        try:
            with Session(self.engine) as s, s.begin():
                s.add(EventoWebhookTabla(webhook_id=webhook_id, tipo=tipo, payload=payload))
            return True
        except IntegrityError:
            return False
