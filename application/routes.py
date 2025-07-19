from .database import db 
from .models import User, Role, ParkingLot, ParkingSpot, Reservation, Vehicle
from flask import current_app as app, jsonify, request, render_template, send_from_directory
from flask_security import auth_required, roles_required, roles_accepted, current_user, login_user
from werkzeug.security import check_password_hash, generate_password_hash
from .utils import roles_list
from celery.result import AsyncResult
from .tasks import csv_report, monthly_report, parking_reminder  # Updated imports
from datetime import datetime

@app.route('/', methods=['GET'])
def home():
    return render_template('index.html')

@app.route('/test', methods=['GET'])
def test():
    return render_template('test.html')

@app.route('/api/admin')
@auth_required('token')
@roles_required('admin')
def admin_home():
    return jsonify({
        "message": "admin logged in successfully"
    })

@app.route('/api/home')
@auth_required('token')
@roles_accepted('user', 'admin')
def user_home():
    user = current_user
    return jsonify({
        "username": user.username,
        "email": user.email,
        "full_name": user.full_name,
        "roles": roles_list(user.roles)
    })

@app.route('/api/login', methods=['POST'])
def user_login():
    body = request.get_json()
    email = body['email']
    password = body['password']

    if not email:
        return jsonify({
            "message": "Email is required!"
        }), 400
    
    user = app.security.datastore.find_user(email=email)

    if user:
        if check_password_hash(user.password, password):
            login_user(user)
            return jsonify({
                "id": user.id,
                "username": user.username,
                "full_name": user.full_name,
                "auth-token": user.get_auth_token(),
                "roles": roles_list(current_user.roles)
            })
        else:
            return jsonify({
                "message": "Incorrect Password"
            }), 400
    else:
        return jsonify({
            "message": "User Not Found!"
        }), 404

@app.route('/api/register', methods=['POST'])
def create_user():
    credentials = request.get_json()
    if not app.security.datastore.find_user(email=credentials["email"]):
        app.security.datastore.create_user(
            email=credentials["email"],
            username=credentials["username"],
            full_name=credentials["full_name"],
            password=generate_password_hash(credentials["password"]),
            roles=['user']
        )
        db.session.commit()
        return jsonify({
            "message": "User created successfully"
        }), 201
    
    return jsonify({
        "message": "User already exists!"
    }), 400

@app.route('/api/release/<int:reservation_id>', methods=['POST'])
@auth_required('token')
@roles_required('user')
def release_spot(reservation_id):
    reservation = Reservation.query.filter_by(
        id=reservation_id,
        user_id=current_user.id
    ).first()
    
    if not reservation:
        return jsonify({
            "message": "Reservation not found!"
        }), 404
    
    if reservation.status != 'active':
        return jsonify({
            "message": "Reservation is not active!"
        }), 400
    
    # Update reservation
    reservation.leaving_timestamp = datetime.now()
    reservation.status = 'completed'
    
    # Calculate cost
    parking_lot = reservation.parking_spot.parking_lot
    if reservation.leaving_timestamp:
        duration = reservation.leaving_timestamp - reservation.parking_timestamp
        hours = duration.total_seconds() / 3600
        if hours < 1:
            hours = 1  # Minimum 1 hour charge
        reservation.parking_cost = round(hours * parking_lot.price_per_hour, 2)
    
    # Update spot status
    reservation.parking_spot.status = 'A'
    
    db.session.commit()
    
    return jsonify({
        "message": "Parking spot released successfully!",
        "cost": reservation.parking_cost
    })

@app.route('/api/user/vehicles', methods=['GET'])
@auth_required('token')
@roles_required('user')
def get_user_vehicles():
    vehicles = Vehicle.query.filter_by(user_id=current_user.id).all()
    vehicles_data = []
    
    for vehicle in vehicles:
        vehicles_data.append({
            "id": vehicle.id,
            "license_plate": vehicle.license_plate,
            "vehicle_type": vehicle.vehicle_type,
            "model": vehicle.model,
            "color": vehicle.color
        })
    
    return jsonify({
        "vehicles": vehicles_data
    })

@app.route('/api/export')  # Updated to use correct function name
def export_csv():
    result = csv_report.delay()  # Use csv_report instead of export_user_data_csv
    return jsonify({
        "id": result.id,
        "result": result.result,
    })

@app.route('/api/csv_result/<id>')
def csv_result(id):
    res = AsyncResult(id)
    return send_from_directory('static', res.result)

@app.route('/api/mail')  # Updated to use correct function name
def send_reports():
    res = monthly_report.delay()  # Use monthly_report instead of send_monthly_report
    return {
        "result": res.result
    }

@app.route('/api/reminder/<username>')  # New route for parking reminders
def send_reminder(username):
    res = parking_reminder.delay(username)
    return {
        "result": res.result
    }
