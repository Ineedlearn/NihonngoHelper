from core.database import Base
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, String


class Vocabulary_items(Base):
    __tablename__ = "vocabulary_items"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True, autoincrement=True, nullable=False)
    word = Column(String, nullable=False)
    reading = Column(String, nullable=False)
    meaning = Column(String, nullable=False)
    level = Column(String, nullable=False)
    part_of_speech = Column(String, nullable=True)
    example_sentence = Column(String, nullable=True)
    example_meaning = Column(String, nullable=True)
    is_favorite = Column(Boolean, nullable=True)
    is_learned = Column(Boolean, nullable=True)
    user_id = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.now)
    updated_at = Column(DateTime(timezone=True), default=datetime.now, onupdate=datetime.now)