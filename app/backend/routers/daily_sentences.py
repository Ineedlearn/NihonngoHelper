import json
import logging
from typing import List, Optional

from datetime import datetime, date

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from services.daily_sentences import Daily_sentencesService

# Set up logging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/daily_sentences", tags=["daily_sentences"])


# ---------- Pydantic Schemas ----------
class Daily_sentencesData(BaseModel):
    """Entity data schema (for create/update)"""
    japanese: str
    reading: str
    chinese: str
    level: str
    category: str = None


class Daily_sentencesUpdateData(BaseModel):
    """Update entity data (partial updates allowed)"""
    japanese: Optional[str] = None
    reading: Optional[str] = None
    chinese: Optional[str] = None
    level: Optional[str] = None
    category: Optional[str] = None


class Daily_sentencesResponse(BaseModel):
    """Entity response schema"""
    id: int
    japanese: str
    reading: str
    chinese: str
    level: str
    category: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Daily_sentencesListResponse(BaseModel):
    """List response schema"""
    items: List[Daily_sentencesResponse]
    total: int
    skip: int
    limit: int


class Daily_sentencesBatchCreateRequest(BaseModel):
    """Batch create request"""
    items: List[Daily_sentencesData]


class Daily_sentencesBatchUpdateItem(BaseModel):
    """Batch update item"""
    id: int
    updates: Daily_sentencesUpdateData


class Daily_sentencesBatchUpdateRequest(BaseModel):
    """Batch update request"""
    items: List[Daily_sentencesBatchUpdateItem]


class Daily_sentencesBatchDeleteRequest(BaseModel):
    """Batch delete request"""
    ids: List[int]


# ---------- Routes ----------
@router.get("", response_model=Daily_sentencesListResponse)
async def query_daily_sentencess(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    """Query daily_sentencess with filtering, sorting, and pagination"""
    logger.debug(f"Querying daily_sentencess: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")
    
    service = Daily_sentencesService(db)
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
        logger.debug(f"Found {result['total']} daily_sentencess")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying daily_sentencess: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/all", response_model=Daily_sentencesListResponse)
async def query_daily_sentencess_all(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    # Query daily_sentencess with filtering, sorting, and pagination without user limitation
    logger.debug(f"Querying daily_sentencess: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")

    service = Daily_sentencesService(db)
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
        logger.debug(f"Found {result['total']} daily_sentencess")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying daily_sentencess: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/{id}", response_model=Daily_sentencesResponse)
async def get_daily_sentences(
    id: int,
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    """Get a single daily_sentences by ID"""
    logger.debug(f"Fetching daily_sentences with id: {id}, fields={fields}")
    
    service = Daily_sentencesService(db)
    try:
        result = await service.get_by_id(id)
        if not result:
            logger.warning(f"Daily_sentences with id {id} not found")
            raise HTTPException(status_code=404, detail="Daily_sentences not found")
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching daily_sentences {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("", response_model=Daily_sentencesResponse, status_code=201)
async def create_daily_sentences(
    data: Daily_sentencesData,
    db: AsyncSession = Depends(get_db),
):
    """Create a new daily_sentences"""
    logger.debug(f"Creating new daily_sentences with data: {data}")
    
    service = Daily_sentencesService(db)
    try:
        result = await service.create(data.model_dump())
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create daily_sentences")
        
        logger.info(f"Daily_sentences created successfully with id: {result.id}")
        return result
    except ValueError as e:
        logger.error(f"Validation error creating daily_sentences: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error creating daily_sentences: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("/batch", response_model=List[Daily_sentencesResponse], status_code=201)
async def create_daily_sentencess_batch(
    request: Daily_sentencesBatchCreateRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create multiple daily_sentencess in a single request"""
    logger.debug(f"Batch creating {len(request.items)} daily_sentencess")
    
    service = Daily_sentencesService(db)
    results = []
    
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump())
            if result:
                results.append(result)
        
        logger.info(f"Batch created {len(results)} daily_sentencess successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch create: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch create failed: {str(e)}")


@router.put("/batch", response_model=List[Daily_sentencesResponse])
async def update_daily_sentencess_batch(
    request: Daily_sentencesBatchUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    """Update multiple daily_sentencess in a single request"""
    logger.debug(f"Batch updating {len(request.items)} daily_sentencess")
    
    service = Daily_sentencesService(db)
    results = []
    
    try:
        for item in request.items:
            # Only include non-None values for partial updates
            update_dict = {k: v for k, v in item.updates.model_dump().items() if v is not None}
            result = await service.update(item.id, update_dict)
            if result:
                results.append(result)
        
        logger.info(f"Batch updated {len(results)} daily_sentencess successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch update: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch update failed: {str(e)}")


@router.put("/{id}", response_model=Daily_sentencesResponse)
async def update_daily_sentences(
    id: int,
    data: Daily_sentencesUpdateData,
    db: AsyncSession = Depends(get_db),
):
    """Update an existing daily_sentences"""
    logger.debug(f"Updating daily_sentences {id} with data: {data}")

    service = Daily_sentencesService(db)
    try:
        # Only include non-None values for partial updates
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict)
        if not result:
            logger.warning(f"Daily_sentences with id {id} not found for update")
            raise HTTPException(status_code=404, detail="Daily_sentences not found")
        
        logger.info(f"Daily_sentences {id} updated successfully")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        logger.error(f"Validation error updating daily_sentences {id}: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error updating daily_sentences {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.delete("/batch")
async def delete_daily_sentencess_batch(
    request: Daily_sentencesBatchDeleteRequest,
    db: AsyncSession = Depends(get_db),
):
    """Delete multiple daily_sentencess by their IDs"""
    logger.debug(f"Batch deleting {len(request.ids)} daily_sentencess")
    
    service = Daily_sentencesService(db)
    deleted_count = 0
    
    try:
        for item_id in request.ids:
            success = await service.delete(item_id)
            if success:
                deleted_count += 1
        
        logger.info(f"Batch deleted {deleted_count} daily_sentencess successfully")
        return {"message": f"Successfully deleted {deleted_count} daily_sentencess", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch delete: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch delete failed: {str(e)}")


@router.delete("/{id}")
async def delete_daily_sentences(
    id: int,
    db: AsyncSession = Depends(get_db),
):
    """Delete a single daily_sentences by ID"""
    logger.debug(f"Deleting daily_sentences with id: {id}")
    
    service = Daily_sentencesService(db)
    try:
        success = await service.delete(id)
        if not success:
            logger.warning(f"Daily_sentences with id {id} not found for deletion")
            raise HTTPException(status_code=404, detail="Daily_sentences not found")
        
        logger.info(f"Daily_sentences {id} deleted successfully")
        return {"message": "Daily_sentences deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting daily_sentences {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")