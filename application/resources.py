# application/resources.py
"""
Business logic layer for parking management system.
Contains functions for creating/managing parking lots, reservations, and analytics.
"""
from datetime import datetime, timezone
from collections import defaultdict
from sqlalchemy import func

from .database import db, redis_client
from .models import User, ParkingLot, ParkingSpot, Reservation
import json

# --------------------------
# Parking Lot Management
# --------------------------

def create_parking_lot(prime_location_name, address, pin_code, price, rows, cols):
    """
    Create a new parking lot with specified dimensions.
    Automatically creates parking spots in row x column format (1A, 1B, 2A, etc.)
    """
    number_of_spots = rows * cols
    
    # Create the parking lot
    lot = ParkingLot(
        prime_location_name=prime_location_name,
        address=address,
        pin_code=pin_code,
        price=price,
        rows=rows,
        cols=cols,
        number_of_spots=number_of_spots
    )
    db.session.add(lot)
    db.session.flush()  # Get the lot ID
    
    # Create parking spots with naming convention: Row(number) + Column(letter)
    spots = []
    for row in range(1, rows + 1):
        for col in range(cols):
            col_letter = chr(ord('A') + col)  # A, B, C, D...
            spot_name = f"{row}{col_letter}"
            
            spot = ParkingSpot(
                lot_id=lot.id,
                name=spot_name,
                status="A"  # Available
            )
            spots.append(spot)
    
    db.session.add_all(spots)
    db.session.commit()
    
    # Clear cache
    _clear_lots_cache()
    
    return lot

def edit_parking_lot(lot_id, **kwargs):
    """
    Edit parking lot details. Now allows changing rows/cols and regenerates spots.
    """
    lot = ParkingLot.query.get_or_404(lot_id)
    
    # Check if dimensions are being changed
    rows_changed = 'rows' in kwargs and kwargs['rows'] != lot.rows
    cols_changed = 'cols' in kwargs and kwargs['cols'] != lot.cols
    
    if rows_changed or cols_changed:
        # Check if any spots are currently occupied
        occupied_spots = ParkingSpot.query.filter_by(lot_id=lot_id, status="O").count()
        if occupied_spots > 0:
            raise ValueError(f"Cannot change parking lot dimensions: {occupied_spots} spots are currently occupied")
        
        # Check for active reservations
        active_reservations = Reservation.query.filter_by(lot_id=lot_id, leaving_timestamp=None).count()
        if active_reservations > 0:
            raise ValueError(f"Cannot change parking lot dimensions: {active_reservations} active reservations exist")
        
        # Delete all existing spots
        ParkingSpot.query.filter_by(lot_id=lot_id).delete()
        
        # Update lot dimensions
        new_rows = kwargs.get('rows', lot.rows)
        new_cols = kwargs.get('cols', lot.cols)
        
        # Create new spots
        spots = []
        for row in range(1, new_rows + 1):
            for col in range(new_cols):
                col_letter = chr(ord('A') + col)
                spot_name = f"{row}{col_letter}"
                
                spot = ParkingSpot(
                    lot_id=lot.id,
                    name=spot_name,
                    status="A"
                )
                spots.append(spot)
        
        db.session.add_all(spots)
        
        # Update lot info
        lot.rows = new_rows
        lot.cols = new_cols
        lot.number_of_spots = new_rows * new_cols
    
    # Update other allowed fields
    allowed_fields = ['prime_location_name', 'address', 'pin_code', 'price', 'rows', 'cols']
    for field in allowed_fields:
        if field in kwargs and kwargs[field] is not None:
            setattr(lot, field, kwargs[field])
    
    db.session.commit()
    _clear_lots_cache()
    
    return lot

def delete_parking_lot(lot_id):
    """
    Delete a parking lot only if all spots are empty.
    """
    lot = ParkingLot.query.get_or_404(lot_id)
    
    # Check if any spots are occupied
    occupied_spots = ParkingSpot.query.filter_by(lot_id=lot_id, status="O").count()
    if occupied_spots > 0:
        raise ValueError(f"Cannot delete lot: {occupied_spots} spots are still occupied")
    
    # Check for active reservations
    active_reservations = Reservation.query.filter_by(lot_id=lot_id, leaving_timestamp=None).count()
    if active_reservations > 0:
        raise ValueError(f"Cannot delete lot: {active_reservations} active reservations exist")
    
    db.session.delete(lot)
    db.session.commit()
    _clear_lots_cache()

# --------------------------
# Reservation Management
# --------------------------

def reserve_first_available_spot(user_id, lot_id):
    """
    Reserve the first available spot in the specified lot.
    Updates spot status and creates reservation record.
    """
    lot = ParkingLot.query.get_or_404(lot_id)
    
    # Find first available spot
    available_spot = ParkingSpot.query.filter_by(
        lot_id=lot_id, 
        status="A"
    ).order_by(ParkingSpot.name).first()
    
    if not available_spot:
        raise ValueError("No available spots in this parking lot")
    
    # Check if user already has an active reservation in this lot
    existing_reservation = Reservation.query.filter_by(
        user_id=user_id,
        lot_id=lot_id,
        leaving_timestamp=None
    ).first()
    
    if existing_reservation:
        raise ValueError("You already have an active reservation in this lot")
    
    # Update spot status
    available_spot.status = "O"  # Occupied
    
    # Create reservation with timezone-aware datetime
    reservation = Reservation(
        user_id=user_id,
        lot_id=lot_id,
        spot_id=available_spot.id,
        spot_name=available_spot.name,
        parking_timestamp=datetime.now(timezone.utc)
    )
    
    db.session.add(reservation)
    db.session.commit()
    
    # Clear cache
    _clear_lots_cache()
    
    return reservation

def release_reservation(reservation_id):
    """
    Release a parking spot by updating reservation and spot status.
    Calculates parking cost based on duration.
    """
    reservation = Reservation.query.get_or_404(reservation_id)
    
    if reservation.leaving_timestamp:
        raise ValueError("This reservation has already been released")
    
    # Update reservation with timezone-aware datetime
    leaving_time = datetime.now(timezone.utc)
    reservation.leaving_timestamp = leaving_time
    
    # Calculate parking cost - ensure both datetimes are timezone-aware
    parking_time = reservation.parking_timestamp
    if parking_time.tzinfo is None:
        # If parking_timestamp is naive, make it UTC
        parking_time = parking_time.replace(tzinfo=timezone.utc)
    
    duration_hours = (leaving_time - parking_time).total_seconds() / 3600
    lot = ParkingLot.query.get(reservation.lot_id)
    reservation.parking_cost = max(1.0, duration_hours) * lot.price  # Minimum 1 hour charge
    
    # Update spot status
    spot = ParkingSpot.query.get(reservation.spot_id)
    spot.status = "A"  # Available
    
    db.session.commit()
    
    # Clear cache
    _clear_lots_cache()
    
    return reservation

# --------------------------
# Analytics & Reporting
# --------------------------

def get_available_lots_summary_cached():
    """
    Get summary of all parking lots with availability info (cached).
    Returns data structure that matches the frontend expectations.
    """
    cache_key = "lots_summary"
    cached_data = redis_client.get(cache_key)
    
    if cached_data:
        try:
            return json.loads(cached_data)
        except:
            pass
    
    # Fetch fresh data
    lots = ParkingLot.query.all()
    summary = []
    
    for lot in lots:
        total_spots = lot.number_of_spots
        occupied_spots = ParkingSpot.query.filter_by(lot_id=lot.id, status="O").count()
        available_spots = total_spots - occupied_spots
        
        summary.append({
            "id": lot.id,
            "prime_location_name": lot.prime_location_name,
            "address": lot.address,
            "pin_code": lot.pin_code,
            "price": lot.price,
            "total_spots": total_spots,
            "available": available_spots,
            "occupied": occupied_spots
        })
    
    # Cache for 30 seconds
    redis_client.setex(cache_key, 30, json.dumps(summary))
    return summary

def get_lot_occupancy_stats():
    """
    Get occupancy statistics for admin analytics.
    """
    lots = ParkingLot.query.all()
    labels = []
    occupied = []
    available = []
    
    for lot in lots:
        labels.append(lot.prime_location_name)
        total_spots = lot.number_of_spots
        occupied_spots = ParkingSpot.query.filter_by(lot_id=lot.id, status="O").count()
        
        occupied.append(occupied_spots)
        available.append(total_spots - occupied_spots)
    
    return {
        "labels": labels,
        "occupied": occupied,
        "available": available
    }

def user_usage_by_lot(user_id):
    """
    Get user's parking usage statistics by lot.
    """
    # Get user's reservation history
    reservations = Reservation.query.filter_by(user_id=user_id).all()
    
    if not reservations:
        return {"lots": [], "usage": []}
    
    # Count usage by lot
    usage_counts = defaultdict(int)
    for res in reservations:
        usage_counts[res.lot_id] += 1
    
    # Get lot names
    lot_names = []
    usage_values = []
    
    for lot_id, count in usage_counts.items():
        lot = ParkingLot.query.get(lot_id)
        if lot:
            lot_names.append(lot.prime_location_name)
            usage_values.append(count)
    
    return {
        "lots": lot_names,
        "usage": usage_values
    }

# --------------------------
# Cache Management
# --------------------------

def _clear_lots_cache():
    """
    Clear parking lots related cache.
    """
    redis_client.delete("lots_summary")

# --------------------------
# Parking Spot Matrix Functions
# --------------------------

def get_parking_spot_matrix(lot_id):
    """
    Get parking spot matrix for visualization.
    Returns spots organized as a 2D grid with status.
    """
    lot = ParkingLot.query.get_or_404(lot_id)
    spots = ParkingSpot.query.filter_by(lot_id=lot_id).order_by(ParkingSpot.name).all()
    
    # Create matrix
    matrix = []
    spot_map = {spot.name: spot for spot in spots}
    
    for row in range(1, lot.rows + 1):
        row_data = []
        for col in range(lot.cols):
            col_letter = chr(ord('A') + col)
            spot_name = f"{row}{col_letter}"
            
            if spot_name in spot_map:
                spot = spot_map[spot_name]
                row_data.append({
                    "id": spot.id,
                    "name": spot.name,
                    "status": spot.status,
                    "color": "red" if spot.status == "O" else "green"
                })
            else:
                # Handle missing spots
                row_data.append({
                    "id": None,
                    "name": spot_name,
                    "status": "X",
                    "color": "gray"
                })
        
        matrix.append(row_data)
    
    return {
        "lot_id": lot_id,
        "lot_name": lot.prime_location_name,
        "rows": lot.rows,
        "cols": lot.cols,
        "matrix": matrix
    }

def get_spot_details(spot_id):
    """
    Get detailed information about a specific parking spot.
    """
    spot = ParkingSpot.query.get_or_404(spot_id)
    lot = spot.lot
    
    result = {
        "spot": spot.as_dict(),
        "lot": {
            "id": lot.id,
            "name": lot.prime_location_name,
            "price": lot.price
        }
    }
    
    # If occupied, get current reservation details
    if spot.status == "O":
        current_reservation = Reservation.query.filter_by(
            spot_id=spot_id,
            leaving_timestamp=None
        ).first()
        
        if current_reservation:
            user = User.query.get(current_reservation.user_id)
            parking_time = current_reservation.parking_timestamp
            if parking_time.tzinfo is None:
                parking_time = parking_time.replace(tzinfo=timezone.utc)
            
            result["current_reservation"] = {
                "id": current_reservation.id,
                "user_name": user.username if user else "Unknown",
                "start_time": parking_time.isoformat(),
                "duration_hours": (datetime.now(timezone.utc) - parking_time).total_seconds() / 3600
            }
    
    return result