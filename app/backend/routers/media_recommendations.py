import json
import logging
from typing import List, Optional

from datetime import datetime, date

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from services.media_recommendations import Media_recommendationsService

# Set up logging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/media_recommendations", tags=["media_recommendations"])


# ---------- Pydantic Schemas ----------
class Media_recommendationsData(BaseModel):
    """Entity data schema (for create/update)"""
    title: str
    title_chinese: str = None
    type: str
    level: str
    description: str
    difficulty: str = None
    learning_points: str = None
    image_url: str = None
    year: int = None
    rating: str = None


class Media_recommendationsUpdateData(BaseModel):
    """Update entity data (partial updates allowed)"""
    title: Optional[str] = None
    title_chinese: Optional[str] = None
    type: Optional[str] = None
    level: Optional[str] = None
    description: Optional[str] = None
    difficulty: Optional[str] = None
    learning_points: Optional[str] = None
    image_url: Optional[str] = None
    year: Optional[int] = None
    rating: Optional[str] = None


class Media_recommendationsResponse(BaseModel):
    """Entity response schema"""
    id: int
    title: str
    title_chinese: Optional[str] = None
    type: str
    level: str
    description: str
    difficulty: Optional[str] = None
    learning_points: Optional[str] = None
    image_url: Optional[str] = None
    year: Optional[int] = None
    rating: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Media_recommendationsListResponse(BaseModel):
    """List response schema"""
    items: List[Media_recommendationsResponse]
    total: int
    skip: int
    limit: int


class Media_recommendationsBatchCreateRequest(BaseModel):
    """Batch create request"""
    items: List[Media_recommendationsData]


class Media_recommendationsBatchUpdateItem(BaseModel):
    """Batch update item"""
    id: int
    updates: Media_recommendationsUpdateData


class Media_recommendationsBatchUpdateRequest(BaseModel):
    """Batch update request"""
    items: List[Media_recommendationsBatchUpdateItem]


class Media_recommendationsBatchDeleteRequest(BaseModel):
    """Batch delete request"""
    ids: List[int]


# ---------- Routes ----------
@router.get("", response_model=Media_recommendationsListResponse)
async def query_media_recommendationss(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    """Query media_recommendationss with filtering, sorting, and pagination"""
    logger.debug(f"Querying media_recommendationss: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")
    
    service = Media_recommendationsService(db)
    try:
        # Parse query JSON if provided
        query_dict = None
        if query:
            try:
                query_dict = json.loads(query)
            except json.JSONDecodeError:
                raise HTTPException(status_code=400, detail="Invalid query JSON format")
        
        result = await service.get_list(
            skip=skip, 
            limit=limit,
            query_dict=query_dict,
            sort=sort,
        )
        logger.debug(f"Found {result['total']} media_recommendationss")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying media_recommendationss: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/all", response_model=Media_recommendationsListResponse)
async def query_media_recommendationss_all(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    # Query media_recommendationss with filtering, sorting, and pagination without user limitation
    logger.debug(f"Querying media_recommendationss: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")

    service = Media_recommendationsService(db)
    try:
        # Parse query JSON if provided
        query_dict = None
        if query:
            try:
                query_dict = json.loads(query)
            except json.JSONDecodeError:
                raise HTTPException(status_code=400, detail="Invalid query JSON format")

        result = await service.get_list(
            skip=skip,
            limit=limit,
            query_dict=query_dict,
            sort=sort
        )
        logger.debug(f"Found {result['total']} media_recommendationss")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying media_recommendationss: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/{id}", response_model=Media_recommendationsResponse)
async def get_media_recommendations(
    id: int,
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    """Get a single media_recommendations by ID"""
    logger.debug(f"Fetching media_recommendations with id: {id}, fields={fields}")
    
    service = Media_recommendationsService(db)
    try:
        result = await service.get_by_id(id)
        if not result:
            logger.warning(f"Media_recommendations with id {id} not found")
            raise HTTPException(status_code=404, detail="Media_recommendations not found")
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching media_recommendations {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("", response_model=Media_recommendationsResponse, status_code=201)
async def create_media_recommendations(
    data: Media_recommendationsData,
    db: AsyncSession = Depends(get_db),
):
    """Create a new media_recommendations"""
    logger.debug(f"Creating new media_recommendations with data: {data}")
    
    service = Media_recommendationsService(db)
    try:
        result = await service.create(data.model_dump())
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create media_recommendations")
        
        logger.info(f"Media_recommendations created successfully with id: {result.id}")
        return result
    except ValueError as e:
        logger.error(f"Validation error creating media_recommendations: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error creating media_recommendations: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("/batch", response_model=List[Media_recommendationsResponse], status_code=201)
async def create_media_recommendationss_batch(
    request: Media_recommendationsBatchCreateRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create multiple media_recommendationss in a single request"""
    logger.debug(f"Batch creating {len(request.items)} media_recommendationss")
    
    service = Media_recommendationsService(db)
    results = []
    
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump())
            if result:
                results.append(result)
        
        logger.info(f"Batch created {len(results)} media_recommendationss successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch create: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch create failed: {str(e)}")


@router.put("/batch", response_model=List[Media_recommendationsResponse])
async def update_media_recommendationss_batch(
    request: Media_recommendationsBatchUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    """Update multiple media_recommendationss in a single request"""
    logger.debug(f"Batch updating {len(request.items)} media_recommendationss")
    
    service = Media_recommendationsService(db)
    results = []
    
    try:
        for item in request.items:
            # Only include non-None values for partial updates
            update_dict = {k: v for k, v in item.updates.model_dump().items() if v is not None}
            result = await service.update(item.id, update_dict)
            if result:
                results.append(result)
        
        logger.info(f"Batch updated {len(results)} media_recommendationss successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch update: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch update failed: {str(e)}")


@router.put("/{id}", response_model=Media_recommendationsResponse)
async def update_media_recommendations(
    id: int,
    data: Media_recommendationsUpdateData,
    db: AsyncSession = Depends(get_db),
):
    """Update an existing media_recommendations"""
    logger.debug(f"Updating media_recommendations {id} with data: {data}")

    service = Media_recommendationsService(db)
    try:
        # Only include non-None values for partial updates
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict)
        if not result:
            logger.warning(f"Media_recommendations with id {id} not found for update")
            raise HTTPException(status_code=404, detail="Media_recommendations not found")
        
        logger.info(f"Media_recommendations {id} updated successfully")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        logger.error(f"Validation error updating media_recommendations {id}: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error updating media_recommendations {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.delete("/batch")
async def delete_media_recommendationss_batch(
    request: Media_recommendationsBatchDeleteRequest,
    db: AsyncSession = Depends(get_db),
):
    """Delete multiple media_recommendationss by their IDs"""
    logger.debug(f"Batch deleting {len(request.ids)} media_recommendationss")
    
    service = Media_recommendationsService(db)
    deleted_count = 0
    
    try:
        for item_id in request.ids:
            success = await service.delete(item_id)
            if success:
                deleted_count += 1
        
        logger.info(f"Batch deleted {deleted_count} media_recommendationss successfully")
        return {"message": f"Successfully deleted {deleted_count} media_recommendationss", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch delete: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch delete failed: {str(e)}")


@router.delete("/{id}")
async def delete_media_recommendations(
    id: int,
    db: AsyncSession = Depends(get_db),
):
    """Delete a single media_recommendations by ID"""
    logger.debug(f"Deleting media_recommendations with id: {id}")
    
    service = Media_recommendationsService(db)
    try:
        success = await service.delete(id)
        if not success:
            logger.warning(f"Media_recommendations with id {id} not found for deletion")
            raise HTTPException(status_code=404, detail="Media_recommendations not found")
        
        logger.info(f"Media_recommendations {id} deleted successfully")
        return {"message": "Media_recommendations deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting media_recommendations {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")