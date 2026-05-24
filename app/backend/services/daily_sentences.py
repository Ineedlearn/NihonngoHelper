import logging
from typing import Optional, Dict, Any, List

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from models.daily_sentences import Daily_sentences

logger = logging.getLogger(__name__)


# ------------------ Service Layer ------------------
class Daily_sentencesService:
    """Service layer for Daily_sentences operations"""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, data: Dict[str, Any]) -> Optional[Daily_sentences]:
        """Create a new daily_sentences"""
        try:
            obj = Daily_sentences(**data)
            self.db.add(obj)
            await self.db.commit()
            await self.db.refresh(obj)
            logger.info(f"Created daily_sentences with id: {obj.id}")
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error creating daily_sentences: {str(e)}")
            raise

    async def get_by_id(self, obj_id: int) -> Optional[Daily_sentences]:
        """Get daily_sentences by ID"""
        try:
            query = select(Daily_sentences).where(Daily_sentences.id == obj_id)
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching daily_sentences {obj_id}: {str(e)}")
            raise

    async def get_list(
        self, 
        skip: int = 0, 
        limit: int = 20, 
        query_dict: Optional[Dict[str, Any]] = None,
        sort: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Get paginated list of daily_sentencess"""
        try:
            query = select(Daily_sentences)
            count_query = select(func.count(Daily_sentences.id))
            
            if query_dict:
                for field, value in query_dict.items():
                    if hasattr(Daily_sentences, field):
                        query = query.where(getattr(Daily_sentences, field) == value)
                        count_query = count_query.where(getattr(Daily_sentences, field) == value)
            
            count_result = await self.db.execute(count_query)
            total = count_result.scalar()

            if sort:
                if sort.startswith('-'):
                    field_name = sort[1:]
                    if hasattr(Daily_sentences, field_name):
                        query = query.order_by(getattr(Daily_sentences, field_name).desc())
                else:
                    if hasattr(Daily_sentences, sort):
                        query = query.order_by(getattr(Daily_sentences, sort))
            else:
                query = query.order_by(Daily_sentences.id.desc())

            result = await self.db.execute(query.offset(skip).limit(limit))
            items = result.scalars().all()

            return {
                "items": items,
                "total": total,
                "skip": skip,
                "limit": limit,
            }
        except Exception as e:
            logger.error(f"Error fetching daily_sentences list: {str(e)}")
            raise

    async def update(self, obj_id: int, update_data: Dict[str, Any]) -> Optional[Daily_sentences]:
        """Update daily_sentences"""
        try:
            obj = await self.get_by_id(obj_id)
            if not obj:
                logger.warning(f"Daily_sentences {obj_id} not found for update")
                return None
            for key, value in update_data.items():
                if hasattr(obj, key):
                    setattr(obj, key, value)

            await self.db.commit()
            await self.db.refresh(obj)
            logger.info(f"Updated daily_sentences {obj_id}")
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error updating daily_sentences {obj_id}: {str(e)}")
            raise

    async def delete(self, obj_id: int) -> bool:
        """Delete daily_sentences"""
        try:
            obj = await self.get_by_id(obj_id)
            if not obj:
                logger.warning(f"Daily_sentences {obj_id} not found for deletion")
                return False
            await self.db.delete(obj)
            await self.db.commit()
            logger.info(f"Deleted daily_sentences {obj_id}")
            return True
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error deleting daily_sentences {obj_id}: {str(e)}")
            raise

    async def get_by_field(self, field_name: str, field_value: Any) -> Optional[Daily_sentences]:
        """Get daily_sentences by any field"""
        try:
            if not hasattr(Daily_sentences, field_name):
                raise ValueError(f"Field {field_name} does not exist on Daily_sentences")
            result = await self.db.execute(
                select(Daily_sentences).where(getattr(Daily_sentences, field_name) == field_value)
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching daily_sentences by {field_name}: {str(e)}")
            raise

    async def list_by_field(
        self, field_name: str, field_value: Any, skip: int = 0, limit: int = 20
    ) -> List[Daily_sentences]:
        """Get list of daily_sentencess filtered by field"""
        try:
            if not hasattr(Daily_sentences, field_name):
                raise ValueError(f"Field {field_name} does not exist on Daily_sentences")
            result = await self.db.execute(
                select(Daily_sentences)
                .where(getattr(Daily_sentences, field_name) == field_value)
                .offset(skip)
                .limit(limit)
                .order_by(Daily_sentences.id.desc())
            )
            return result.scalars().all()
        except Exception as e:
            logger.error(f"Error fetching daily_sentencess by {field_name}: {str(e)}")
            raise