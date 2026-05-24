import json
import logging
from typing import List, Optional

from datetime import datetime, date

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from services.study_goals import Study_goalsService
from dependencies.auth import get_current_user
from schemas.auth import UserResponse

# Set up logging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/entities/study_goals", tags=["study_goals"])


# ---------- Pydantic Schemas ----------
class Study_goalsData(BaseModel):
    """Entity data schema (for create/update)"""
    goal_text: str
    is_completed: bool = None
    goal_date: str = None


class Study_goalsUpdateData(BaseModel):
    """Update entity data (partial updates allowed)"""
    goal_text: Optional[str] = None
    is_completed: Optional[bool] = None
    goal_date: Optional[str] = None


class Study_goalsResponse(BaseModel):
    """Entity response schema"""
    id: int
    goal_text: str
    is_completed: Optional[bool] = None
    goal_date: Optional[str] = None
    user_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Study_goalsListResponse(BaseModel):
    """List response schema"""
    items: List[Study_goalsResponse]
    total: int
    skip: int
    limit: int


class Study_goalsBatchCreateRequest(BaseModel):
    """Batch create request"""
    items: List[Study_goalsData]


class Study_goalsBatchUpdateItem(BaseModel):
    """Batch update item"""
    id: int
    updates: Study_goalsUpdateData


class Study_goalsBatchUpdateRequest(BaseModel):
    """Batch update request"""
    items: List[Study_goalsBatchUpdateItem]


class Study_goalsBatchDeleteRequest(BaseModel):
    """Batch delete request"""
    ids: List[int]


# ---------- Routes ----------
@router.get("", response_model=Study_goalsListResponse)
async def query_study_goalss(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Query study_goalss with filtering, sorting, and pagination (user can only see their own records)"""
    logger.debug(f"Querying study_goalss: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")
    
    service = Study_goalsService(db)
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
        logger.debug(f"Found {result['total']} study_goalss")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying study_goalss: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/all", response_model=Study_goalsListResponse)
async def query_study_goalss_all(
    query: str = Query(None, description="Query conditions (JSON string)"),
    sort: str = Query(None, description="Sort field (prefix with '-' for descending)"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=2000, description="Max number of records to return"),
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    db: AsyncSession = Depends(get_db),
):
    # Query study_goalss with filtering, sorting, and pagination without user limitation
    logger.debug(f"Querying study_goalss: query={query}, sort={sort}, skip={skip}, limit={limit}, fields={fields}")

    service = Study_goalsService(db)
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
        logger.debug(f"Found {result['total']} study_goalss")
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error querying study_goalss: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.get("/{id}", response_model=Study_goalsResponse)
async def get_study_goals(
    id: int,
    fields: str = Query(None, description="Comma-separated list of fields to return"),
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a single study_goals by ID (user can only see their own records)"""
    logger.debug(f"Fetching study_goals with id: {id}, fields={fields}")
    
    service = Study_goalsService(db)
    try:
        result = await service.get_by_id(id, user_id=str(current_user.id))
        if not result:
            logger.warning(f"Study_goals with id {id} not found")
            raise HTTPException(status_code=404, detail="Study_goals not found")
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching study_goals {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("", response_model=Study_goalsResponse, status_code=201)
async def create_study_goals(
    data: Study_goalsData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new study_goals"""
    logger.debug(f"Creating new study_goals with data: {data}")
    
    service = Study_goalsService(db)
    try:
        result = await service.create(data.model_dump(), user_id=str(current_user.id))
        if not result:
            raise HTTPException(status_code=400, detail="Failed to create study_goals")
        
        logger.info(f"Study_goals created successfully with id: {result.id}")
        return result
    except ValueError as e:
        logger.error(f"Validation error creating study_goals: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error creating study_goals: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.post("/batch", response_model=List[Study_goalsResponse], status_code=201)
async def create_study_goalss_batch(
    request: Study_goalsBatchCreateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create multiple study_goalss in a single request"""
    logger.debug(f"Batch creating {len(request.items)} study_goalss")
    
    service = Study_goalsService(db)
    results = []
    
    try:
        for item_data in request.items:
            result = await service.create(item_data.model_dump(), user_id=str(current_user.id))
            if result:
                results.append(result)
        
        logger.info(f"Batch created {len(results)} study_goalss successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch create: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch create failed: {str(e)}")


@router.put("/batch", response_model=List[Study_goalsResponse])
async def update_study_goalss_batch(
    request: Study_goalsBatchUpdateRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update multiple study_goalss in a single request (requires ownership)"""
    logger.debug(f"Batch updating {len(request.items)} study_goalss")
    
    service = Study_goalsService(db)
    results = []
    
    try:
        for item in request.items:
            # Only include non-None values for partial updates
            update_dict = {k: v for k, v in item.updates.model_dump().items() if v is not None}
            result = await service.update(item.id, update_dict, user_id=str(current_user.id))
            if result:
                results.append(result)
        
        logger.info(f"Batch updated {len(results)} study_goalss successfully")
        return results
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch update: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch update failed: {str(e)}")


@router.put("/{id}", response_model=Study_goalsResponse)
async def update_study_goals(
    id: int,
    data: Study_goalsUpdateData,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an existing study_goals (requires ownership)"""
    logger.debug(f"Updating study_goals {id} with data: {data}")

    service = Study_goalsService(db)
    try:
        # Only include non-None values for partial updates
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        result = await service.update(id, update_dict, user_id=str(current_user.id))
        if not result:
            logger.warning(f"Study_goals with id {id} not found for update")
            raise HTTPException(status_code=404, detail="Study_goals not found")
        
        logger.info(f"Study_goals {id} updated successfully")
        return result
    except HTTPException:
        raise
    except ValueError as e:
        logger.error(f"Validation error updating study_goals {id}: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error updating study_goals {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@router.delete("/batch")
async def delete_study_goalss_batch(
    request: Study_goalsBatchDeleteRequest,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete multiple study_goalss by their IDs (requires ownership)"""
    logger.debug(f"Batch deleting {len(request.ids)} study_goalss")
    
    service = Study_goalsService(db)
    deleted_count = 0
    
    try:
        for item_id in request.ids:
            success = await service.delete(item_id, user_id=str(current_user.id))
            if success:
                deleted_count += 1
        
        logger.info(f"Batch deleted {deleted_count} study_goalss successfully")
        return {"message": f"Successfully deleted {deleted_count} study_goalss", "deleted_count": deleted_count}
    except Exception as e:
        await db.rollback()
        logger.error(f"Error in batch delete: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Batch delete failed: {str(e)}")


@router.delete("/{id}")
async def delete_study_goals(
    id: int,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a single study_goals by ID (requires ownership)"""
    logger.debug(f"Deleting study_goals with id: {id}")
    
    service = Study_goalsService(db)
    try:
        success = await service.delete(id, user_id=str(current_user.id))
        if not success:
            logger.warning(f"Study_goals with id {id} not found for deletion")
            raise HTTPException(status_code=404, detail="Study_goals not found")
        
        logger.info(f"Study_goals {id} deleted successfully")
        return {"message": "Study_goals deleted successfully", "id": id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting study_goals {id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")