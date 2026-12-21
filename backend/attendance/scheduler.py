
from apscheduler.schedulers.background import BackgroundScheduler

from database import SessionLocal
from attendance import service as attendance_service


scheduler = BackgroundScheduler()


def automatic_absent_marking():
    db = SessionLocal()

    try:
        attendance_service.mark_absent_employees(db)

    except ValueError as error:
        if str(error) != "absent cutoff time has not been reached":
            print(f"attendance scheduler error: {error}")

    except Exception as error:
        print(f"attendance scheduler error: {error}")

    finally:
        db.close()


def start_scheduler():
    if not scheduler.running:
        scheduler.add_job(
            automatic_absent_marking,
            trigger="interval",
            minutes=1,
            id="automatic_absent_marking",
            replace_existing=True,
            max_instances=1
        )

        scheduler.start()


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()