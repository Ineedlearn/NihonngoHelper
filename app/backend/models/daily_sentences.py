from core.database import Base
from datetime import datetime
from sqlalchemy import Column, DateTime, Integer, String


class Daily_sentences(Base):
    __tablename__ = "daily_sentences"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True, autoincrement=True, nullable=False)
    japanese = Column(String, nullable=False)
    reading = Column(String, nullable=False)
    chinese = Column(String, nullable=False)
    level = Column(String, nullable=False)
    category = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.now)
    updated_at = Column(DateTime(timezone=True), default=datetime.now, onupdate=datetime.now)