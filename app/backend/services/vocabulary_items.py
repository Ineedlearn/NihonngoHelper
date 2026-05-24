import logging
from typing import Optional, Dict, Any, List

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from models.vocabulary_items import Vocabulary_items

logger = logging.getLogger(__name__)


# ------------------ Service Layer ------------------
class Vocabulary_itemsService:
    """Service layer for Vocabulary_items operations"""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, data: Dict[str, Any], user_id: Optional[str] = None) -> Optional[Vocabulary_items]:
        """Create a new vocabulary_items"""
        try:
            if user_id:
                data['user_id'] = user_id
            obj = Vocabulary_items(**data)
            self.db.add(obj)
            await self.db.commit()
            await self.db.refresh(obj)
            logger.info(f"Created vocabulary_items with id: {obj.id}")
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error creating vocabulary_items: {str(e)}")
            raise

    async def check_ownership(self, obj_id: int, user_id: str) -> bool:
        """Check if user owns this record"""
        try:
            obj = await self.get_by_id(obj_id, user_id=user_id)
            return obj is not None
        except Exception as e:
            logger.error(f"Error checking ownership for vocabulary_items {obj_id}: {str(e)}")
            return False

    async def get_by_id(self, obj_id: int, user_id: Optional[str] = None) -> Optional[Vocabulary_items]:
        """Get vocabulary_items by ID (user can only see their own records)"""
        try:
            query = select(Vocabulary_items).where(Vocabulary_items.id == obj_id)
            if user_id:
                query = query.where(Vocabulary_items.user_id == user_id)
            result = await self.db.execute(query)
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching vocabulary_items {obj_id}: {str(e)}")
            raise

    async def get_list(
        self, 
        skip: int = 0, 
        limit: int = 20, 
        user_id: Optional[str] = None,
        query_dict: Optional[Dict[str, Any]] = None,
        sort: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Get paginated list of vocabulary_itemss (user can only see their own records)"""
        try:
            query = select(Vocabulary_items)
            count_query = select(func.count(Vocabulary_items.id))
            
            if user_id:
                query = query.where(Vocabulary_items.user_id == user_id)
                count_query = count_query.where(Vocabulary_items.user_id == user_id)
            
            if query_dict:
                for field, value in query_dict.items():
                    if hasattr(Vocabulary_items, field):
                        query = query.where(getattr(Vocabulary_items, field) == value)
                        count_query = count_query.where(getattr(Vocabulary_items, field) == value)
            
            count_result = await self.db.execute(count_query)
            total = count_result.scalar()

            if sort:
                if sort.startswith('-'):
                    field_name = sort[1:]
                    if hasattr(Vocabulary_items, field_name):
                        query = query.order_by(getattr(Vocabulary_items, field_name).desc())
                else:
                    if hasattr(Vocabulary_items, sort):
                        query = query.order_by(getattr(Vocabulary_items, sort))
            else:
                query = query.order_by(Vocabulary_items.id.desc())

            result = await self.db.execute(query.offset(skip).limit(limit))
            items = result.scalars().all()

            return {
                "items": items,
                "total": total,
                "skip": skip,
                "limit": limit,
            }
        except Exception as e:
            logger.error(f"Error fetching vocabulary_items list: {str(e)}")
            raise

    async def update(self, obj_id: int, update_data: Dict[str, Any], user_id: Optional[str] = None) -> Optional[Vocabulary_items]:
        """Update vocabulary_items (requires ownership)"""
        try:
            obj = await self.get_by_id(obj_id, user_id=user_id)
            if not obj:
                logger.warning(f"Vocabulary_items {obj_id} not found for update")
                return None
            for key, value in update_data.items():
                if hasattr(obj, key) and key != 'user_id':
                    setattr(obj, key, value)

            await self.db.commit()
            await self.db.refresh(obj)
            logger.info(f"Updated vocabulary_items {obj_id}")
            return obj
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error updating vocabulary_items {obj_id}: {str(e)}")
            raise

    async def delete(self, obj_id: int, user_id: Optional[str] = None) -> bool:
        """Delete vocabulary_items (requires ownership)"""
        try:
            obj = await self.get_by_id(obj_id, user_id=user_id)
            if not obj:
                logger.warning(f"Vocabulary_items {obj_id} not found for deletion")
                return False
            await self.db.delete(obj)
            await self.db.commit()
            logger.info(f"Deleted vocabulary_items {obj_id}")
            return True
        except Exception as e:
            await self.db.rollback()
            logger.error(f"Error deleting vocabulary_items {obj_id}: {str(e)}")
            raise

    async def get_by_field(self, field_name: str, field_value: Any) -> Optional[Vocabulary_items]:
        """Get vocabulary_items by any field"""
        try:
            if not hasattr(Vocabulary_items, field_name):
                raise ValueError(f"Field {field_name} does not exist on Vocabulary_items")
            result = await self.db.execute(
                select(Vocabulary_items).where(getattr(Vocabulary_items, field_name) == field_value)
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error(f"Error fetching vocabulary_items by {field_name}: {str(e)}")
            raise

    async def list_by_field(
        self, field_name: str, field_value: Any, skip: int = 0, limit: int = 20
    ) -> List[Vocabulary_items]:
        """Get list of vocabulary_itemss filtered by field"""
        try:
            if not hasattr(Vocabulary_items, field_name):
                raise ValueError(f"Field {field_name} does not exist on Vocabulary_items")
            result = await self.db.execute(
                select(Vocabulary_items)
                .where(getattr(Vocabulary_items, field_name) == field_value)
                .offset(skip)
                .limit(limit)
                .order_by(Vocabulary_items.id.desc())
            )
            return result.scalars().all()
        except Exception as e:
            logger.error(f"Error fetching vocabulary_itemss by {field_name}: {str(e)}")
            raise