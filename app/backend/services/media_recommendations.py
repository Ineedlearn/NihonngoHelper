import logging
from typing import Optional, Dict, Any, List

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from models.media_recommendations import Media_recommendations

logger = logging.getLogger(__name__)


# ------------------ Service Layer ------------------
class Media_recommendationsService:
    """Service layer for Media_recommendations operations"""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, data: Dict[str, Any]) -> Optional[Media_recommendations]:
        """Create a new media_recommendations"""
        try:
            obj = Media_recommendations(**data)
            self.db.add(obj)
            await self.db.commit()
            await self.db.refresh(obj)
            logger.info(f"Created media_recommendations with id: {obj.id}")
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error creating media_recommendations: {str(e)}")
            raise

    async def get_by_id(self, obj_id: int) -> Optional[Media_recommendations]:
        """Get media_recommendations by ID"""
        try:
            query = select(Media_recommendations).where(Media_recommendations.id == obj_id)
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching media_recommendations {obj_id}: {str(e)}")
            raise

    async def get_list(
        self, 
        skip: int = 0, 
        limit: int = 20, 
        query_dict: Optional[Dict[str, Any]] = None,
        sort: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Get paginated list of media_recommendationss"""
        try:
            query = select(Media_recommendations)
            count_query = select(func.count(Media_recommendations.id))
            
            if query_dict:
                for field, value in query_dict.items():
                    if hasattr(Media_recommendations, field):
                        query = query.where(getattr(Media_recommendations, field) == value)
                        count_query = count_query.where(getattr(Media_recommendations, field) == value)
            
            count_result = await self.db.execute(count_query)
            total = count_result.scalar()

            if sort:
                if sort.startswith('-'):
                    field_name = sort[1:]
                    if hasattr(Media_recommendations, field_name):
                        query = query.order_by(getattr(Media_recommendations, field_name).desc())
                else:
                    if hasattr(Media_recommendations, sort):
                        query = query.order_by(getattr(Media_recommendations, sort))
            else:
                query = query.order_by(Media_recommendations.id.desc())

            result = await self.db.execute(query.offset(skip).limit(limit))
            items = result.scalars().all()

            return {
                "items": items,
                "total": total,
                "skip": skip,
                "limit": limit,
            }
        except Exception as e:
            logger.error(f"Error fetching media_recommendations list: {str(e)}")
            raise

    async def update(self, obj_id: int, update_data: Dict[str, Any]) -> Optional[Media_recommendations]:
        """Update media_recommendations"""
        try:
            obj = await self.get_by_id(obj_id)
            if not obj:
                logger.warning(f"Media_recommendations {obj_id} not found for update")
                return None
            for key, value in update_data.items():
                if hasattr(obj, key):
                    setattr(obj, key, value)

            await self.db.commit()
            await self.db.refresh(obj)
            logger.info(f"Updated media_recommendations {obj_id}")
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error updating media_recommendations {obj_id}: {str(e)}")
            raise

    async def delete(self, obj_id: int) -> bool:
        """Delete media_recommendations"""
        try:
            obj = await self.get_by_id(obj_id)
            if not obj:
                logger.warning(f"Media_recommendations {obj_id} not found for deletion")
                return False
            await self.db.delete(obj)
            await self.db.commit()
            logger.info(f"Deleted media_recommendations {obj_id}")
            return True
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error deleting media_recommendations {obj_id}: {str(e)}")
            raise

    async def get_by_field(self, field_name: str, field_value: Any) -> Optional[Media_recommendations]:
        """Get media_recommendations by any field"""
        try:
            if not hasattr(Media_recommendations, field_name):
                raise ValueError(f"Field {field_name} does not exist on Media_recommendations")
            result = await self.db.execute(
                select(Media_recommendations).where(getattr(Media_recommendations, field_name) == field_value)
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching media_recommendations by {field_name}: {str(e)}")
            raise

    async def list_by_field(
        self, field_name: str, field_value: Any, skip: int = 0, limit: int = 20
    ) -> List[Media_recommendations]:
        """Get list of media_recommendationss filtered by field"""
        try:
            if not hasattr(Media_recommendations, field_name):
                raise ValueError(f"Field {field_name} does not exist on Media_recommendations")
            result = await self.db.execute(
                select(Media_recommendations)
                .where(getattr(Media_recommendations, field_name) == field_value)
                .offset(skip)
                .limit(limit)
                .order_by(Media_recommendations.id.desc())
            )
            return result.scalars().all()
        except Exception as e:
            logger.error(f"Error fetching media_recommendationss by {field_name}: {str(e)}")
            raise