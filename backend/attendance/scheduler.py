
from apscheduler.schedulers.background import BackgroundScheduler

from database import SessionLocal

from attendance import service as attendance_service
from leaves import service as leave_service
from wfh import service as wfh_service
from comp_off import service as comp_off_service


# Use Indian Standard Time
scheduler = BackgroundScheduler(timezone="Asia/Kolkata")


# --------------------------------------------------
# 1. Automatic absent marking
# --------------------------------------------------

def automatic_absent_marking():

    db = SessionLocal()

    try:
        attendance_service.mark_absent_employees(db)

    except ValueError as error:

        if str(error) != "absent cutoff time has not been reached":
            print(f"Attendance scheduler error: {error}")

    except Exception as error:
        print(f"Attendance scheduler error: {error}")

    finally:
        db.close()


# --------------------------------------------------
# 2. Expire unreviewed Leave, WFH and Comp Off
# --------------------------------------------------

def expire_unreviewed_requests():

    db = SessionLocal()

    try:

        # Expire Leave requests
        try:
            count = leave_service.expire_pending_leave_requests(db)

            if count:
                print(f"Expired {count} unreviewed Leave requests")

        except Exception as error:
            db.rollback()
            print(f"Leave expiry scheduler error: {error}")

        # Expire WFH requests
        try:
            count = wfh_service.expire_pending_wfh_requests(db)

            if count:
                print(f"Expired {count} unreviewed WFH requests")

        except Exception as error:
            db.rollback()
            print(f"WFH expiry scheduler error: {error}")

        # Expire Comp Off requests
        try:
            count = comp_off_service.expire_pending_comp_off_requests(db)

            if count:
                print(f"Expired {count} unreviewed Comp Off requests")

        except Exception as error:
            db.rollback()
            print(f"Comp Off expiry scheduler error: {error}")

    finally:
        db.close()


# --------------------------------------------------
# 3. Start scheduler
# --------------------------------------------------

def start_scheduler():

    if not scheduler.running:

        # Automatic absent marking every minute
        scheduler.add_job(
            automatic_absent_marking,
            trigger="interval",
            minutes=1,
            id="automatic_absent_marking",
            replace_existing=True,
            max_instances=1
        )

        # Expire requests every day at 12:00 AM IST
        scheduler.add_job(
            expire_unreviewed_requests,
            trigger="cron",
            hour=0,
            minute=0,
            timezone="Asia/Kolkata",
            id="expire_unreviewed_requests",
            replace_existing=True,
            max_instances=1,
            misfire_grace_time=3600
        )

        scheduler.start()

        print("Attendance and request expiry schedulers started successfully")


# --------------------------------------------------
# 4. Stop scheduler
# --------------------------------------------------

def stop_scheduler():

    if scheduler.running:
        scheduler.shutdown()

        print("Schedulers stopped successfully")