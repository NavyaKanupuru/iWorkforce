
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from teams import service
from teams.schemas import (
    TeamCreate,
    TeamUpdate,
    TeamResponse,
    TeamManagerAssign
)
from auth.dependencies import require_roles, get_current_user
from teams.schemas import TeamManagementResponse

router = APIRouter(
    prefix="/teams",
    tags=["Teams"]
)


# 1. Get teams based on user role
@router.get("/", response_model=list[TeamResponse])
def get_all_teams(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role == "hr":
        return service.get_all_teams(db)

    if current_user.role == "manager":
        return service.get_manager_team(db, current_user.employee_id)

    raise HTTPException(
        status_code=403,
        detail="You are not allowed to view teams"
    )


# 2. Get team by ID
@router.get("/{team_id}", response_model=TeamResponse)
def get_team_by_id(
    team_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    team = service.get_team_by_id(db, team_id)

    if team is None:
        raise HTTPException(status_code=404, detail="Team not found")

    if current_user.role == "hr":
        return team

    if current_user.role == "manager":
        manager_teams = service.get_manager_team(db, current_user.employee_id)

        if any(t.team_id == team_id for t in manager_teams):
            return team

    raise HTTPException(
        status_code=403,
        detail="You are not allowed to access this team"
    )


# 3. Create a new team - HR only
@router.post("/", response_model=TeamResponse, status_code=201)
def create_team(
    team_data: TeamCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    return service.create_team(db, team_data)


# 4. Update team details - HR only
@router.put("/{team_id}", response_model=TeamResponse)
def update_team(
    team_id: int,
    team_data: TeamUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    team = service.update_team(db, team_id, team_data)

    if team is None:
        raise HTTPException(status_code=404, detail="Team not found")

    return team


# 5. Delete a team - HR only
@router.delete("/{team_id}")
def delete_team(
    team_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    result = service.delete_team(db, team_id)

    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")

    if result is False:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete this team because employees are assigned to it"
        )

    return {"message": "Team deleted successfully"}


# HR Team Management - Get all teams with members and managers
@router.get(
    "/management/details",
    response_model=list[TeamManagementResponse]
)
def get_team_management_details(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    return service.get_team_management_details(db)

# 7. Assign manager to a team - HR only
@router.put("/{team_id}/manager")
def assign_team_manager(
    team_id: int,
    manager_data: TeamManagerAssign,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("hr"))
):
    result = service.assign_team_manager(
        db,
        team_id,
        manager_data.employee_id
    )

    if isinstance(result, dict) and "error" in result:
        raise HTTPException(
            status_code=400,
            detail=result["error"]
        )

    return {
        "message": "Manager assigned successfully",
        "manager": result
    }