from flask_restful import Api, Resource, reqparse 
from .models import *
from flask_security import auth_required, roles_required, roles_accepted, current_user
from .utils import roles_list
from .database import db
from datetime import datetime

api = Api()

# Parking Lot Parser
parking_lot_parser = reqparse.RequestParser()
parking_lot_parser.add_argument('prime_location_name', required=True)
parking_lot_parser.add_argument('address', required=True)
parking_lot_parser.add_argument('pin_code', required=True)
parking_lot_parser.add_argument('price_per_hour', type=float, required=True)
parking_lot_parser.add_argument('number_of_spots', type=int, required=True)

# Reservation Parser
reservation_parser = reqparse.RequestParser()
reservation_parser.add_argument('lot_id', type=int, required=True)

# Vehicle Parser
vehicle_parser = reqparse.RequestParser()
vehicle_parser.add_argument('license_plate', required=True)
vehicle_parser.add_argument('vehicle_type', default='4-wheeler')
vehicle_parser.add_argument('model')
vehicle_parser.add_argument('color')

class ParkingLotAPI(Resource):
    @auth_required('token')
    @roles_accepted('user', 'admin')
    def get(self):
        parking_lots = ParkingLot.query.all()
        lots_data = []
        
        for lot in parking_lots:
            lots_data.append({
                "id": lot.id,
                "prime_location_name": lot.prime_location_name,
                "address": lot.address,
                "pin_code": lot.pin_code,
                "price_per_hour": lot.price_per_hour,
                "number_of_spots": lot.number_of_spots,
                "available_spots": lot.available_spots
            })
        
        if lots_data:
            return lots_data
        
        return {
            "message": "No parking lots found" 
        }, 404
    
    @auth_required('token')
    @roles_required('admin')
    def post(self):
        args = parking_lot_parser.parse_args()
        
        try:
            parking_lot = ParkingLot(
                prime_location_name=args['prime_location_name'],
                address=args['address'],
                pin_code=args['pin_code'],
                price_per_hour=args['price_per_hour'],
                number_of_spots=args['number_of_spots']
            )
            
            db.session.add(parking_lot)
            db.session.flush()
            
            # Create parking spots
            for i in range(1, parking_lot.number_of_spots + 1):
                spot = ParkingSpot(
                    lot_id=parking_lot.id,
                    spot_number=f"SPOT-{i:03d}",
                    status='A'
                )
                db.session.add(spot)
            
            db.session.commit()
            
            return {
                "message": "Parking lot created successfully!"
            }
            
        except Exception as e:
            db.session.rollback()
            return {
                "message": f"Error creating parking lot: {str(e)}"
            }, 400

    @auth_required('token')
    @roles_required('admin')
    def put(self, lot_id):
        args = parking_lot_parser.parse_args()
        parking_lot = ParkingLot.query.get(lot_id)
        
        if not parking_lot:
            return {
                "message": "Parking lot not found!"
            }, 404
        
        parking_lot.prime_location_name = args['prime_location_name']
        parking_lot.address = args['address']
        parking_lot.pin_code = args['pin_code']
        parking_lot.price_per_hour = args['price_per_hour']
        parking_lot.number_of_spots = args['number_of_spots']
        
        db.session.commit()
        
        return {
            "message": "Parking lot updated successfully!"
        }
    
    @auth_required('token')
    @roles_required('admin')
    def delete(self, lot_id):
        parking_lot = ParkingLot.query.get(lot_id)
        
        if parking_lot:
            # Check if all spots are available
            occupied_spots = ParkingSpot.query.filter_by(lot_id=lot_id, status='O').count()
            if occupied_spots > 0:
                return {
                    "message": "Cannot delete parking lot. Some spots are occupied."
                }, 400
            
            db.session.delete(parking_lot)
            db.session.commit()
            return {
                "message": "Parking lot deleted successfully!"
            }
        else:
            return {
                "message": "Parking lot not found!"
            }, 404

class ReservationAPI(Resource):
    @auth_required('token')
    @roles_accepted('user', 'admin')
    def get(self):
        reservations = []
        reservations_data = []
        
        if "admin" in roles_list(current_user.roles):
            reservations = Reservation.query.all()
        else:
            reservations = Reservation.query.filter_by(user_id=current_user.id).all()
        
        for reservation in reservations:
            reservations_data.append({
                "id": reservation.id,
                "user_id": reservation.user_id,
                "spot_id": reservation.spot_id,
                "parking_timestamp": reservation.parking_timestamp.isoformat(),
                "leaving_timestamp": reservation.leaving_timestamp.isoformat() if reservation.leaving_timestamp else None,
                "parking_cost": reservation.parking_cost,
                "status": reservation.status,
                "user": reservation.user.username
            })
        
        if reservations_data:
            return reservations_data
        
        return {
            "message": "No reservations found"
        }, 404
    
    @auth_required('token')
    @roles_required('user')
    def post(self):
        args = reservation_parser.parse_args()
        
        try:
            # Find first available spot
            available_spot = ParkingSpot.query.filter_by(
                lot_id=args['lot_id'],
                status='A'
            ).first()
            
            if not available_spot:
                return {
                    "message": "No available spots in this parking lot"
                }, 400
            
            # Create reservation
            reservation = Reservation(
                user_id=current_user.id,
                spot_id=available_spot.id,
                parking_timestamp=datetime.now(),
                status='active'
            )
            
            # Update spot status
            available_spot.status = 'O'
            
            db.session.add(reservation)
            db.session.commit()
            
            return {
                "message": "Parking spot reserved successfully!"
            }
            
        except Exception as e:
            db.session.rollback()
            return {
                "message": f"Error creating reservation: {str(e)}"
            }, 400

# Register API endpoints
api.add_resource(ParkingLotAPI, '/api/parking-lots', 
                                '/api/parking-lots/create', 
                                '/api/parking-lots/update/<int:lot_id>', 
                                '/api/parking-lots/delete/<int:lot_id>')

api.add_resource(ReservationAPI, '/api/reservations', 
                                '/api/reservations/create')
