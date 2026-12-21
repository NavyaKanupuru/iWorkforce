
from sqlalchemy.orm import Session

from teams.teams import Team
from teams.schemas import TeamCreate, TeamUpdate


# 1. Get all teams
def get_all_teams(db: Session):
    return db.query(Team).all()


# 2. Get team by ID
def get_team_by_id(db: Session, team_id: int):
    return db.query(Team).filter(
        Team.team_id == team_id
    ).first()


# 3. Create a new team
def create_team(db: Session, team_data: TeamCreate):

    new_team = Team(
        team_name=team_data.team_name,
        description=team_data.description
    )

    db.add(new_team)
    db.commit()
    db.refresh(new_team)

    return new_team


# 4. Update team details
def update_team(
    db: Session,
    team_id: int,
    team_data: TeamUpdate
):
    team = get_team_by_id(db, team_id)

    if team is None:
        return None

    update_data = team_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(team, field, value)

    db.commit()
    db.refresh(team)

    return team


# 5. Delete a team
def delete_team(db: Session, team_id: int):

    team = get_team_by_id(db, team_id)

    if team is None:
        return None

    if team.employees:
        return False

    db.delete(team)
    db.commit()

    return True


def get_manager_team(db: Session, manager_id: int):
    from employees.employees import Employee

    manager = db.query(Employee).filter(
        Employee.employee_id == manager_id
    ).first()

    if manager is None or manager.team_id is None:
        return []

    return db.query(Team).filter(
        Team.team_id == manager.team_id
    ).all()


def get_team_management_details(db: Session):
    from employees.employees import Employee

    teams = db.query(Team).all()

    result = []

    for team in teams:
        employees = db.query(Employee).filter(
            Employee.team_id == team.team_id
        ).all()

        manager = next(
            (
                employee for employee in employees
                if employee.role == "manager"
            ),
            None
        )

        result.append({
            "team_id": team.team_id,
            "team_name": team.team_name,
            "description": team.description,
            "employee_count": len(employees),
            "manager": manager,
            "members": employees
        })

    return result


def assign_team_manager(
    db: Session,
    team_id: int,
    employee_id: int
):
    from employees.employees import Employee

    team = get_team_by_id(db, team_id)

    if team is None:
        return {"error": "Team not found"}

    manager = db.query(Employee).filter(
        Employee.employee_id == employee_id
    ).first()

    if manager is None:
        return {"error": "Manager not found"}

    if manager.role != "manager":
        return {"error": "Selected employee is not a manager"}

    if not manager.is_active:
        return {"error": "Selected manager is inactive"}

    if manager.team_id is not None and manager.team_id != team_id:
        return {"error": "Manager is already assigned to another team"}

    # Remove the previous manager from this team
    previous_manager = db.query(Employee).filter(
        Employee.team_id == team_id,
        Employee.role == "manager",
        Employee.employee_id != employee_id
    ).first()

    if previous_manager:
        previous_manager.team_id = None

    # Assign the selected manager
    manager.team_id = team_id

    db.commit()
    db.refresh(manager)

    return manager