from core.database import Base
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String


class Grammar_items(Base):
    __tablename__ = "grammar_items"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True, autoincrement=True, nullable=False)
    pattern = Column(String, nullable=False)
    title = Column(String, nullable=False)
    explanation = Column(String, nullable=False)
    level = Column(String, nullable=False)
    example_sentence = Column(String, nullable=True)
    example_meaning = Column(String, nullable=True)
    is_favorite = Column(Boolean, nullable=True)
    is_learned = Column(Boolean, nullable=True)
    user_id = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.now)
    updated_at = Column(DateTime(timezone=True), default=datetime.now, onupdate=datetime.now)