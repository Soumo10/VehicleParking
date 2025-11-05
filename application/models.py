# application/models.py
from .database import db
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

class User(db.Model):
    __tablename__ = "users"
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default="user")  # "admin" or "user"
    is_active = db.Column(db.Boolean, default=True) # For Celery tasks
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def as_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "role": self.role,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class ParkingLot(db.Model):
    __tablename__ = "parking_lots"
    
    id = db.Column(db.Integer, primary_key=True)
    prime_location_name = db.Column(db.String(100), nullable=False)
    address = db.Column(db.Text, nullable=False)
    pin_code = db.Column(db.String(10), nullable=False)
    price = db.Column(db.Float, nullable=False)  # price per hour
    rows = db.Column(db.Integer, nullable=False)
    cols = db.Column(db.Integer, nullable=False)
    number_of_spots = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationship
    spots = db.relationship("ParkingSpot", backref="lot", cascade="all, delete-orphan")
    reservations = db.relationship("Reservation", backref="lot", cascade="all, delete-orphan")

    def as_dict(self, with_spots=False):
        result = {
            "id": self.id,
            "prime_location_name": self.prime_location_name,
            "address": self.address,
            "pin_code": self.pin_code,
            "price": self.price,
            "rows": self.rows,
            "cols": self.cols,
            "number_of_spots": self.number_of_spots,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }
        if with_spots:
            result["spots"] = [spot.as_dict() for spot in self.spots]
        return result

class ParkingSpot(db.Model):
    __tablename__ = "parking_spots"
    
    id = db.Column(db.Integer, primary_key=True)
    lot_id = db.Column(db.Integer, db.ForeignKey("parking_lots.id"), nullable=False)
    name = db.Column(db.String(10), nullable=False)  # e.g., "1A", "2B", "3C"
    status = db.Column(db.String(1), default="A")  # "A" = Available, "O" = Occupied
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    reservations = db.relationship("Reservation", backref="spot", cascade="all, delete-orphan")

    def as_dict(self):
        return {
            "id": self.id,
            "lot_id": self.lot_id,
            "name": self.name,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

class Reservation(db.Model):
    __tablename__ = "reservations"
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    lot_id = db.Column(db.Integer, db.ForeignKey("parking_lots.id"), nullable=False)
    spot_id = db.Column(db.Integer, db.ForeignKey("parking_spots.id"), nullable=False)
    spot_name = db.Column(db.String(10), nullable=True)  # Store spot name for easier access
    parking_timestamp = db.Column(db.DateTime, nullable=False)
    leaving_timestamp = db.Column(db.DateTime, nullable=True)
    parking_cost = db.Column(db.Float, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    user = db.relationship("User", backref="reservations")

    def as_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "lot_id": self.lot_id,
            "spot_id": self.spot_id,
            "spot_name": self.spot_name,
            "parking_timestamp": self.parking_timestamp.isoformat() if self.parking_timestamp else None,
            "leaving_timestamp": self.leaving_timestamp.isoformat() if self.leaving_timestamp else None,
            "parking_cost": self.parking_cost,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }

def ensure_admin(username, password, email):
    """
    Ensure that an admin user exists in the database.
    This should be called when the app starts.
    """
    admin = User.query.filter_by(role="admin").first()
    if not admin:
        admin = User(
            username=username,
            email=email,
            role="admin",
            is_active=True
        )
        admin.set_password(password)
        db.session.add(admin)
        db.session.commit()
        print(f"✅ Admin user created: {username}")
    else:
        print(f"✅ Admin user already exists: {admin.username}")