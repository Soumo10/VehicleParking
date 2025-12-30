# application/routes.py
from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.exceptions import BadRequest, Forbidden
from datetime import timedelta
import os
import traceback # Import traceback for detailed errors
from flask_jwt_extended import get_jwt, get_jwt_identity


from .database import db
from .models import User, Reservation, ParkingLot
from .resources import (
    create_parking_lot, edit_parking_lot, delete_parking_lot,
    reserve_first_available_spot, release_reservation,
    user_usage_by_lot, get_available_lots_summary_cached,
    get_lot_occupancy_stats, get_parking_spot_matrix, get_spot_details
)
from flask import current_app

from .tasks import export_user_history_csv_task

api = Blueprint("api", __name__)

# --------------------------
# Auth
# --------------------------
@api.post("/register")
def register():
    data = request.get_json(force=True)
    username = data.get("username")
    password = data.get("password")
    email = data.get("email")

    if not all([username, password, email]):
        raise BadRequest("Username, password, and email are required")

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already exists"}), 409

    if User.query.filter_by(username=username).first():
        return jsonify({"error": "Username already exists"}), 409

    u = User(username=username, email=email, role="user")
    u.set_password(password) # Hash the password
    db.session.add(u)
    db.session.commit()
    return jsonify({"message": "Registration successful"}), 201


@api.post("/login")
def login():
    data = request.get_json(force=True)
    email = data.get("email")
    password = data.get("password")
    
    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400
    
    u = User.query.filter_by(email=email).first()
    
    if not u or not u.check_password(password):
        return jsonify({"error": "Invalid email or password"}), 401

    # FIXED: Use string identity with additional claims
    token = create_access_token(
        identity=str(u.id),  # Identity must be a string
        additional_claims={"role": u.role},  # Role goes in additional claims
        expires_delta=timedelta(hours=12)
    )
    return jsonify({
        "access_token": token, 
        "role": u.role, 
        "user_id": u.id,
        "username": u.username
    })


# --------------------------
# Admin endpoints
# --------------------------
def _require_admin():
    user_id = get_jwt_identity()  # This will be the user ID as a string
    claims = get_jwt()            # This will contain the role (newer Flask-JWT-Extended)
    
    if not user_id or not claims or claims.get("role") != "admin":
        raise Forbidden("Admin role required")


@api.get("/admin/users")
@jwt_required()
def list_users():
    _require_admin()
    users = User.query.order_by(User.id.asc()).all()
    return jsonify([u.as_dict() for u in users])


@api.post("/admin/parking-lot")
@jwt_required()
def admin_create_lot():
    print("\n--- [DEBUG] '/api/admin/parking-lot' endpoint hit ---") # NEW DEBUG LOG
    _require_admin()
    
    try:
        data = request.get_json(force=True)
        print(f"[DEBUG] Received JSON data: {data}") # NEW DEBUG LOG

        # Check for required fields
        required_fields = ["prime_location_name", "address", "pin_code", "price", "rows", "cols"]
        for field in required_fields:
            if field not in data or data[field] == '' or data[field] is None:
                print(f"[ERROR] Missing or empty required field: {field}") # NEW DEBUG LOG
                return jsonify({"error": f"Missing or empty required field: {field}"}), 400
        
        # Extract and convert data
        prime_location_name = str(data["prime_location_name"]).strip()
        address = str(data["address"]).strip()
        pin_code = str(data["pin_code"]).strip()
        price = float(data["price"])
        rows = int(data["rows"])
        cols = int(data["cols"])
        
        print(f"[DEBUG] Parsed data -> location: {prime_location_name}, price: {price}, rows: {rows}, cols: {cols}") # NEW DEBUG LOG
        
        print("[DEBUG] Calling 'create_parking_lot' resource...") # NEW DEBUG LOG
        lot = create_parking_lot(
            prime_location_name=prime_location_name,
            address=address,
            pin_code=pin_code,
            price=price,
            rows=rows,
            cols=cols
        )
        
        print("[SUCCESS] Parking lot created successfully in database.") # NEW DEBUG LOG
        return jsonify({"message": "Parking lot created successfully", "lot": lot.as_dict(with_spots=True)}), 201
        
    except (ValueError, TypeError) as e:
        print(f"[ERROR] Invalid data type received. Details: {e}") # NEW DEBUG LOG
        return jsonify({"error": f"Invalid data provided. Please check that price, rows, and columns are valid numbers. Details: {str(e)}"}), 400
    except Exception as e:
        print(f"[FATAL ERROR] An unexpected error occurred in admin_create_lot:") # NEW DEBUG LOG
        traceback.print_exc() # This will print the full error to your terminal
        return jsonify({"error": f"An internal server error occurred: {str(e)}"}), 500


@api.get("/admin/parking-lots")
@jwt_required()
def admin_get_lots():
    _require_admin()
    lots = ParkingLot.query.order_by(ParkingLot.id.asc()).all()
    return jsonify([l.as_dict(with_spots=True) for l in lots])


# NEW ENDPOINT: Get parking lot spot matrix
@api.get("/admin/parking-lot/<int:lot_id>/matrix")
@jwt_required()
def admin_get_lot_matrix(lot_id):
    _require_admin()
    try:
        matrix_data = get_parking_spot_matrix(lot_id)
        return jsonify(matrix_data)
    except Exception as e:
        return jsonify({"error": str(e)}), 400


# NEW ENDPOINT: Get spot details
@api.get("/admin/spot/<int:spot_id>/details")
@jwt_required()
def admin_get_spot_details(spot_id):
    _require_admin()
    try:
        spot_details = get_spot_details(spot_id)
        return jsonify(spot_details)
    except Exception as e:
        return jsonify({"error": str(e)}), 400


@api.get("/admin/search")
@jwt_required()
def admin_search():
    _require_admin()
    search_type = request.args.get('type', 'lot')
    query = request.args.get('q', '').strip()

    if not query:
        return jsonify([])

    search_term = f"%{query}%"

    if search_type == 'lot':
        results = ParkingLot.query.filter(
            ParkingLot.prime_location_name.ilike(search_term)
        ).order_by(ParkingLot.id.asc()).all()
        return jsonify([item.as_dict() for item in results])
    
    elif search_type == 'user':
        results = User.query.filter(
            (User.username.ilike(search_term)) | (User.email.ilike(search_term))
        ).order_by(User.id.asc()).all()
        return jsonify([item.as_dict() for item in results])
    
    return jsonify({"error": "Invalid search type"}), 400


@api.get("/admin/analytics")
@jwt_required()
def admin_analytics():
    _require_admin()
    return jsonify(get_lot_occupancy_stats())


@api.put("/admin/parking-lot/<int:lot_id>")
@jwt_required()
def admin_edit_lot(lot_id):
    _require_admin()
    try:
        data = request.get_json(force=True)
        
        # Now allow editing spot count (rows/cols) with proper validation
        lot = edit_parking_lot(lot_id, **data)
        return jsonify({"message": "updated", "lot": lot.as_dict(with_spots=True)})
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@api.delete("/admin/parking-lot/<int:lot_id>")
@jwt_required()
def admin_delete_lot(lot_id):
    _require_admin()
    try:
        delete_parking_lot(lot_id)
        return jsonify({"message": "deleted"})
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


# --------------------------
# User endpoints
# --------------------------
@api.get("/user/parking-lots")
@jwt_required()
def user_list_lots():
    try:
        lots_data = get_available_lots_summary_cached()
        print(f"[DEBUG] Returning {len(lots_data)} lots to user")
        for lot in lots_data:
            print(f"[DEBUG] Lot: {lot.get('prime_location_name')} - Available: {lot.get('available')}")
        return jsonify(lots_data)
    except Exception as e:
        print(f"[ERROR] Error in user_list_lots: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@api.post("/user/reserve/<int:lot_id>")
@jwt_required()
def user_reserve(lot_id):
    # --- FIX START ---
    user_id_str = get_jwt_identity() # This gives you the user ID as a string
    try:
        res = reserve_first_available_spot(user_id=int(user_id_str), lot_id=lot_id)
    # --- FIX END ---
        return jsonify({"message": f"Reserved spot {res.spot_name}", "reservation": res.as_dict()})
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@api.post("/user/release/<int:reservation_id>")
@jwt_required()
def user_release(reservation_id):
    print(f"\n--- [DEBUG] Release endpoint hit for reservation_id: {reservation_id} ---")
    
    # --- FIX START ---
    user_id_str = get_jwt_identity() # This gives you the user ID as a string
    print(f"[DEBUG] User ID from token: {user_id_str}")
    
    try:
        res = Reservation.query.get(reservation_id)
        
        if not res:
            print(f"[ERROR] Reservation {reservation_id} not found")
            return jsonify({"error": "Reservation not found."}), 404
        
        print(f"[DEBUG] Found reservation: user_id={res.user_id}, lot_id={res.lot_id}")
        
        if res.user_id != int(user_id_str):
            print(f"[ERROR] Authorization failed: {res.user_id} != {int(user_id_str)}")
            return jsonify({"error": "You are not authorized to release this reservation."}), 403
        
        print("[DEBUG] Calling release_reservation...")
        released_res = release_reservation(reservation_id)
        print("[SUCCESS] Reservation released successfully")
        
        return jsonify({"message": "Spot released successfully", "reservation": released_res.as_dict()})
        
    except ValueError as e:
        print(f"[ERROR] ValueError in release: {e}")
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        print(f"[FATAL ERROR] Unexpected error in release:")
        traceback.print_exc()
        return jsonify({"error": f"An internal server error occurred: {str(e)}"}), 500
    # --- FIX END ---


@api.get("/user/history")
@jwt_required()
def user_history():
    # --- FIX START ---
    user_id_str = get_jwt_identity()
    rows = Reservation.query.filter_by(user_id=int(user_id_str)).order_by(Reservation.id.desc()).all()
    # --- FIX END ---
    return jsonify([r.as_dict() for r in rows])


@api.get("/user/analytics")
@jwt_required()
def user_analytics():
    # --- FIX START ---
    user_id_str = get_jwt_identity()
    return jsonify(user_usage_by_lot(int(user_id_str)))
    # --- FIX END ---

@api.put("/user/profile")
@jwt_required()
def update_user_profile():
    """
    Update user profile (username and/or password).
    This will reflect in the admin dashboard as well.
    """
    user_id_str = get_jwt_identity()
    user = User.query.get(int(user_id_str))
    
    if not user:
        return jsonify({"error": "User not found"}), 404
    
    data = request.get_json(force=True)
    
    # Update username if provided
    if 'username' in data and data['username'].strip():
        new_username = data['username'].strip()
        
        # Check if username is already taken by another user
        existing_user = User.query.filter_by(username=new_username).first()
        if existing_user and existing_user.id != user.id:
            return jsonify({"error": "Username already taken"}), 409
        
        user.username = new_username
    
    # Update password if provided
    if 'password' in data and data['password'].strip():
        user.set_password(data['password'])
    
    try:
        db.session.commit()
        
        return jsonify({
            "message": "Profile updated successfully",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        print(f"[ERROR] Failed to update profile: {e}")
        return jsonify({"error": "Failed to update profile"}), 500


@api.get("/user/profile")
@jwt_required()
def get_user_profile():
    """
    Get current user's profile information.
    """
    user_id_str = get_jwt_identity()
    user = User.query.get(int(user_id_str))
    
    if not user:
        return jsonify({"error": "User not found"}), 404
    
    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat() if user.created_at else None
    }), 200


# --------------------------
# Async jobs (Celery)
# --------------------------
@api.post("/jobs/export-csv")
@jwt_required()
def trigger_export_csv():
    # --- FIX START ---
    user_id_str = get_jwt_identity()
    task = export_user_history_csv_task.delay(int(user_id_str))
    # --- FIX END ---
    return jsonify({"task_id": task.id})


@api.get("/jobs/status/<task_id>")
@jwt_required()
def job_status(task_id):
    celery = current_app.extensions.get("celery")
    if celery is None:
        return jsonify({"error": "celery not initialized"}), 500

    ar = celery.AsyncResult(task_id)
    result = None
    if ar.ready() and ar.successful():
        result = ar.result

        # If this is a CSV export result, only return it to the owner
        try:
            user_id_str = get_jwt_identity()
            if isinstance(result, dict) and "user_id" in result:
                if int(user_id_str) != int(result["user_id"]):
                    result = {"error": "not authorized"}
        except Exception:
            pass

    return jsonify({"id": task_id, "state": ar.state, "ready": ar.ready(), "result": result})


@api.get("/jobs/download/<task_id>")
@jwt_required()
def job_download(task_id):
    celery = current_app.extensions.get("celery")
    if celery is None:
        return jsonify({"error": "celery not initialized"}), 500

    ar = celery.AsyncResult(task_id)
    if not ar.ready() or not ar.successful() or not ar.result:
        return jsonify({"error": "not ready"}), 400

    # Secure: only task owner can download
    user_id_str = get_jwt_identity()
    result = ar.result
    if not isinstance(result, dict) or "path" not in result or "user_id" not in result:
        return jsonify({"error": "invalid export result"}), 400
    if int(user_id_str) != int(result["user_id"]):
        return jsonify({"error": "not authorized"}), 403

    path = result["path"]
    if not os.path.exists(path):
        return jsonify({"error": "file missing"}), 404
    return send_file(path, as_attachment=True)

@api.get("/debug/token")
@jwt_required()
def debug_token():
    try:
        ident = get_jwt_identity()
        return jsonify({
            "status": "Token valid",
            "identity": ident,
            "role": ident.get("role") if ident else None
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 422