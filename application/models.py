from .database import db    
from flask_security import UserMixin, RoleMixin
from datetime import datetime
import pytz
from werkzeug.security import generate_password_hash, check_password_hash

# Configure IST timezone
IST = pytz.timezone('Asia/Kolkata')

def get_ist_time():
    return datetime.now(IST)

class User(db.Model, UserMixin):
    __tablename__ = 'user'

    # Required for flask security
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    username = db.Column(db.String(80), unique=True, nullable=False)  
    full_name = db.Column(db.String(255), nullable=True)
    password = db.Column(db.String(255), nullable=False)
    address = db.Column(db.String(500), nullable=True) 
    pincode = db.Column(db.String(20), nullable=True) 
    phone = db.Column(db.String(15), nullable=True)  
    fs_uniquifier = db.Column(db.String(255), unique=True, nullable=False)
    active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, default=get_ist_time)
    last_login = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    roles = db.relationship('Role', secondary='user_roles', backref='bearer')
    vehicles = db.relationship('Vehicle', backref='owner', lazy=True)
    reservations = db.relationship('Reservation', backref='user', lazy=True)
    parking_sessions = db.relationship('ParkingSession', backref='user', lazy=True)
    
    def set_password(self, password):
        self.password = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'full_name': self.full_name,
            'phone': self.phone,
            'address': self.address,
            'pincode': self.pincode,
            'active': self.active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }

class Role(db.Model, RoleMixin):
    __tablename__ = 'role'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), unique=True, nullable=False)
    description = db.Column(db.String(255), nullable=False)

# Many to many relationship
class UserRoles(db.Model):
    __tablename__ = 'user_roles'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id', ondelete='CASCADE'), nullable=False)
    role_id = db.Column(db.Integer, db.ForeignKey('role.id', ondelete='CASCADE'), nullable=False)

# Parking-specific models

class ParkingLot(db.Model):
    __tablename__ = 'parking_lot'
    
    id = db.Column(db.Integer, primary_key=True)
    prime_location_name = db.Column(db.String(100), nullable=False)  # Updated field name
    address = db.Column(db.String(500), nullable=False)
    pin_code = db.Column(db.String(10), nullable=False)  # Updated field name
    price_per_hour = db.Column(db.Float, nullable=False)  # Updated field name
    number_of_spots = db.Column(db.Integer, nullable=False)  # Updated field name
    created_at = db.Column(db.DateTime, default=get_ist_time)
    
    # Relationships
    spots = db.relationship('ParkingSpot', backref='parking_lot', lazy=True, cascade='all, delete-orphan')
    
    @property
    def created_date(self):
        """Returns creation date in DD/MM/YYYY format"""
        return self.created_at.strftime('%d/%m/%Y')
    
    @property
    def rate_display(self):
        """Returns formatted hourly rate"""
        return f"₹{self.price_per_hour:.2f}/hour"
    
    @property
    def available_spots(self):
        """Returns count of available spots"""
        return len([spot for spot in self.spots if spot.status == 'A'])
    
    def to_dict(self):
        return {
            'id': self.id,
            'prime_location_name': self.prime_location_name,
            'address': self.address,
            'pin_code': self.pin_code,
            'price_per_hour': self.price_per_hour,
            'number_of_spots': self.number_of_spots,
            'available_spots': self.available_spots,
            'created_at': self.created_at.isoformat()
        }

class ParkingSpot(db.Model):
    __tablename__ = 'parking_spot'
    
    id = db.Column(db.Integer, primary_key=True)
    lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)
    spot_number = db.Column(db.String(10), nullable=False)
    status = db.Column(db.String(1), nullable=False, default='A')  # A-Available, O-Occupied
    
    # Relationships
    reservations = db.relationship('Reservation', backref='parking_spot', lazy=True)
    
    @property
    def status_display(self):
        return 'Available' if self.status == 'A' else 'Occupied'
    
    def to_dict(self):
        return {
            'id': self.id,
            'lot_id': self.lot_id,
            'spot_number': self.spot_number,
            'status': self.status,
            'status_display': self.status_display
        }

class Vehicle(db.Model):
    __tablename__ = 'vehicle'
    
    id = db.Column(db.Integer, primary_key=True)
    license_plate = db.Column(db.String(20), unique=True, nullable=False)
    vehicle_type = db.Column(db.String(20), default='4-wheeler')  # Added vehicle type
    model = db.Column(db.String(50), nullable=True)  # Added model
    color = db.Column(db.String(30), nullable=True)  # Added color
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=get_ist_time)
    
    def to_dict(self):
        return {
            'id': self.id,
            'license_plate': self.license_plate,
            'vehicle_type': self.vehicle_type,
            'model': self.model,
            'color': self.color,
            'user_id': self.user_id,
            'created_at': self.created_at.isoformat()
        }

class Reservation(db.Model):
    __tablename__ = 'reservation'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    spot_id = db.Column(db.Integer, db.ForeignKey('parking_spot.id'), nullable=False)
    parking_timestamp = db.Column(db.DateTime, default=get_ist_time)
    leaving_timestamp = db.Column(db.DateTime, nullable=True)
    parking_cost = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(20), default='active')  # active, completed, cancelled
    
    @property
    def duration_hours(self):
        if self.leaving_timestamp:
            duration = self.leaving_timestamp - self.parking_timestamp
            return round(duration.total_seconds() / 3600, 2)
        return 0
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'spot_id': self.spot_id,
            'parking_timestamp': self.parking_timestamp.isoformat(),
            'leaving_timestamp': self.leaving_timestamp.isoformat() if self.leaving_timestamp else None,
            'parking_cost': self.parking_cost,
            'status': self.status,
            'duration_hours': self.duration_hours
        }

# Keep your existing ParkingSession and Payment models as they are useful for detailed tracking
class ParkingSession(db.Model):
    __tablename__ = 'parking_session'
    
    id = db.Column(db.Integer, primary_key=True)
    entry_time = db.Column(db.DateTime, default=get_ist_time)
    exit_time = db.Column(db.DateTime, nullable=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    vehicle_id = db.Column(db.Integer, db.ForeignKey('vehicle.id'), nullable=False)
    spot_id = db.Column(db.Integer, db.ForeignKey('parking_spot.id'), nullable=False)
    amount_charged = db.Column(db.Float, nullable=True)
    
    # Relationships
    vehicle = db.relationship('Vehicle', backref='sessions')
    spot = db.relationship('ParkingSpot', backref='sessions')
    payment = db.relationship('Payment', backref='session', uselist=False)

    @property
    def entry_date(self):
        return self.entry_time.strftime('%d/%m/%Y')
    
    @property
    def entry_time_display(self):
        return self.entry_time.strftime('%H:%M')
    
    @property
    def duration(self):
        if self.exit_time:
            delta = self.exit_time - self.entry_time
            hours = delta.seconds // 3600
            minutes = (delta.seconds % 3600) // 60
            return f"{hours}h {minutes}m"
        return "Active"

class Payment(db.Model):
    __tablename__ = 'payment'
    
    PAYMENT_TYPES = {
        'CC': 'Credit Card',
        'DC': 'Debit Card',
        'UPI': 'UPI Payment',
        'CASH': 'Cash'
    }
    
    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('parking_session.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_type = db.Column(db.String(4), nullable=False)
    transaction_id = db.Column(db.String(100), nullable=True)
    is_successful = db.Column(db.Boolean, default=False)
    payment_date = db.Column(db.DateTime, default=get_ist_time)

    @property
    def payment_date_display(self):
        return self.payment_date.strftime('%d/%m/%Y %H:%M')
    
    @property
    def amount_display(self):
        return f"₹{self.amount:.2f}"

# Function to create default admin user
def create_default_admin():
    """Create default admin user if not exists"""
    from flask_security import hash_password
    
    admin_role = Role.query.filter_by(name='admin').first()
    if not admin_role:
        admin_role = Role(name='admin', description='Administrator')
        db.session.add(admin_role)
        db.session.commit()
    
    user_role = Role.query.filter_by(name='user').first()
    if not user_role:
        user_role = Role(name='user', description='Regular User')
        db.session.add(user_role)
        db.session.commit()
    
    admin_user = User.query.filter_by(username='admin').first()
    if not admin_user:
        admin_user = User(
            username='admin',
            email='admin@parking.com',
            full_name='System Administrator',
            password=hash_password('admin123'),
            fs_uniquifier='admin-unique-id'
        )
        admin_user.roles.append(admin_role)
        db.session.add(admin_user)
        db.session.commit()
