import json
import logging
from typing import List, Optional

from datetime import datetime, date

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from services.grammar_items import Grammar_itemsService
from dependencies.auth import get_current_user
from schemas.auth import UserResponse

# Set up logging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/grammar_items", tags=["grammar_items"])


# ---------- Pydantic Schemas ----------
class Grammar_itemsData(BaseModel):
    """Entity data schema (for create/update)"""
    pattern: str
    title: str
    explanation: str
    level: str
    example_sentence: str = None
    example_meaning: str = None
    is_favorite: bool = None
    is_learned: bool = None


class Grammar_itemsUpdateData(BaseModel):
    """Update entity data (partial updates allowed)"""
    pattern: Optional[str] = None
    title: Optional[str] = None
    explanation: Optional[str] = None
    level: Optional[str] = None
    example_sentence: Optional[str] = None
    example_meaning: Optional[str] = None
    is_favorite: Optional[bool] = None
    is_learned: Optional[bool] = None


class Grammar_itemsResponse(BaseModel):
    """Entity response schema"""
    id: int
    pattern: str
    title: str
    explanation: str
    level: str
    example_sentence: Optional[str] = None
    example_meaning: Optional[str] = None
    is_favorite: Optional[bool] = None
    is_learned: Optional[bool] = None
    user_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Grammar_itemsListResponse(BaseModel):
    """List response schema"""
    items: List[Grammar_itemsResponse]
    total: int
    skip: int
    limit: int


class Grammar_itemsBatchCreateRequest(BaseModel):
    """Batch create request"""
    items: List[Grammar_itemsData]


class Grammar_itemsBatchUpdateItem(BaseModel):
    """Batch update item"""
    id: int
    updates: Grammar_itemsUpdateData


class Grammar_itemsBatchUpdateRequest(BaseModel):
    """Batch update request"""
    items: List[Grammar_itemsBatchUpdateItem]


class Grammar_itemsBatchDeleteRequest(BaseModel):
    """Batch delete request"""
    ids: List[int]


# ---------- Routes ----------
@router.get("", response_model=Grammar_itemsListResponse)
async def query_grammar_itemss(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Query grammar_itemss with filtering, sorting, and pagination (user can only see their own records)"""
    logger.debug(f"Querying grammar_itemss: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")
    
    service = Grammar_itemsService(db)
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
            user_id=str(current_user.id),
        )
        logger.debug(f"Found {result['total']} grammar_itemss")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying grammar_itemss: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/all", response_model=Grammar_itemsListResponse)
async def query_grammar_itemss_all(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    # Query grammar_itemss with filtering, sorting, and pagination without user limitation
    logger.debug(f"Querying grammar_itemss: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")

    service = Grammar_itemsService(db)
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
        logger.debug(f"Found {result['total']} grammar_itemss")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying grammar_itemss: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/{id}", response_model=Grammar_itemsResponse)
async def get_grammar_items(
    id: int,
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single grammar_items by ID (user can only see their own records)"""
    logger.debug(f"Fetching grammar_items with id: {id}, fields={fields}")
    
    service = Grammar_itemsService(db)
    try:
        result = await service.get_by_id(id, user_id=str(current_user.id))
        if not result:
            logger.warning(f"Grammar_items with id {id} not found")
            raise HTTPException(status_code=404, detail="Grammar_items not found")
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching grammar_items {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("", response_model=Grammar_itemsResponse, status_code=201)
async def create_grammar_items(
    data: Grammar_itemsData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new grammar_items"""
    logger.debug(f"Creating new grammar_items with data: {data}")
    
    service = Grammar_itemsService(db)
    try:
        result = await service.create(data.model_dump(), user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create grammar_items")
        
        logger.info(f"Grammar_items created successfully with id: {result.id}")
        return result
    except ValueError as e:
        logger.error(f"Validation error creating grammar_items: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error creating grammar_items: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("/batch", response_model=List[Grammar_itemsResponse], status_code=201)
async def create_grammar_itemss_batch(
    request: Grammar_itemsBatchCreateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create multiple grammar_itemss in a single request"""
    logger.debug(f"Batch creating {len(request.items)} grammar_itemss")
    
    service = Grammar_itemsService(db)
    results = []
    
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump(), user_id=str(current_user.id))
            if result:
                results.append(result)
        
        logger.info(f"Batch created {len(results)} grammar_itemss successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch create: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch create failed: {str(e)}")


@router.put("/batch", response_model=List[Grammar_itemsResponse])
async def update_grammar_itemss_batch(
    request: Grammar_itemsBatchUpdateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update multiple grammar_itemss in a single request (requires ownership)"""
    logger.debug(f"Batch updating {len(request.items)} grammar_itemss")
    
    service = Grammar_itemsService(db)
    results = []
    
    try:
        for item in request.items:
            # Only include non-None values for partial updates
            update_dict = {k: v for k, v in item.updates.model_dump().items() if v is not None}
            result = await service.update(item.id, update_dict, user_id=str(current_user.id))
            if result:
                results.append(result)
        
        logger.info(f"Batch updated {len(results)} grammar_itemss successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch update: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch update failed: {str(e)}")


@router.put("/{id}", response_model=Grammar_itemsResponse)
async def update_grammar_items(
    id: int,
    data: Grammar_itemsUpdateData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an existing grammar_items (requires ownership)"""
    logger.debug(f"Updating grammar_items {id} with data: {data}")

    service = Grammar_itemsService(db)
    try:
        # Only include non-None values for partial updates
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict, user_id=str(current_user.id))
        if not result:
            logger.warning(f"Grammar_items with id {id} not found for update")
            raise HTTPException(status_code=404, detail="Grammar_items not found")
        
        logger.info(f"Grammar_items {id} updated successfully")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        logger.error(f"Validation error updating grammar_items {id}: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error updating grammar_items {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.delete("/batch")
async def delete_grammar_itemss_batch(
    request: Grammar_itemsBatchDeleteRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete multiple grammar_itemss by their IDs (requires ownership)"""
    logger.debug(f"Batch deleting {len(request.ids)} grammar_itemss")
    
    service = Grammar_itemsService(db)
    deleted_count = 0
    
    try:
        for item_id in request.ids:
            success = await service.delete(item_id, user_id=str(current_user.id))
            if success:
                deleted_count += 1
        
        logger.info(f"Batch deleted {deleted_count} grammar_itemss successfully")
        return {"message": f"Successfully deleted {deleted_count} grammar_itemss", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch delete: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch delete failed: {str(e)}")


@router.delete("/{id}")
async def delete_grammar_items(
    id: int,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a single grammar_items by ID (requires ownership)"""
    logger.debug(f"Deleting grammar_items with id: {id}")
    
    service = Grammar_itemsService(db)
    try:
        success = await service.delete(id, user_id=str(current_user.id))
        if not success:
            logger.warning(f"Grammar_items with id {id} not found for deletion")
            raise HTTPException(status_code=404, detail="Grammar_items not found")
        
        logger.info(f"Grammar_items {id} deleted successfully")
        return {"message": "Grammar_items deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting grammar_items {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")