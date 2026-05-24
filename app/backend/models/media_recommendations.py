from core.database import Base
from datetime import datetime
from sqlalchemy import Column, DateTime, Integer, String


class Media_recommendations(Base):
    __tablename__ = "media_recommendations"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True, autoincrement=True, nullable=False)
    title = Column(String, nullable=False)
    title_chinese = Column(String, nullable=True)
    type = Column(String, nullable=False)
    level = Column(String, nullable=False)
    description = Column(String, nullable=False)
    difficulty = Column(String, nullable=True)
    learning_points = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    year = Column(Integer, nullable=True)
    rating = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), default=datetime.now)
    updated_at = Column(DateTime(timezone=True), default=datetime.now, onupdate=datetime.now)