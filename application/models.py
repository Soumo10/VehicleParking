from .database import db    
from flask_security import UserMixin, RoleMixin
from datetime import datetime
import pytz

# Configure IST timezone
IST = pytz.timezone('Asia/Kolkata')

def get_ist_time():
    return datetime.now(IST)


class User(db.Model, UserMixin):
    __tablename__ = 'user'

    #required for flask security
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    full_name = db.Column(db.String(255), nullable=False)
    password = db.Column(db.String(255), nullable=False)
    address = db.Column(db.String(500), nullable=True) 
    pincode = db.Column(db.String(20), nullable=True) 
    fs_uniquifier = db.Column(db.String(255), unique=True, nullable=False)
    active = db.Column(db.Boolean, nullable=False, default=True)
    roles = db.relationship('Role', secondary='user_roles', backref='bearer')
    trans = db.relationship('Transaction', backref = 'bearer')


class Role(db.Model, RoleMixin):
    __tablename__ = 'role'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), unique=True, nullable=False)
    description = db.Column(db.String(255), nullable=False)

# many to many relationship
class UserRoles(db.Model):
    __tablename__ = 'user_roles'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id', ondelete='CASCADE'), nullable=False)
    role_id = db.Column(db.Integer, db.ForeignKey('role.id', ondelete='CASCADE'), nullable=False)

# Parking-specific models

#Parking LOT
class ParkingLot(db.Model):
    __tablename__ = 'parking_lot'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String, nullable=False)
    address = db.Column(db.String, nullable=False)
    total_spaces = db.Column(db.Integer, nullable=False)
    hourly_rate = db.Column(db.Float, nullable=False)
    
# Timestamps
    created_at = db.Column(db.DateTime, default=get_ist_time)
    
    spaces = db.relationship('ParkingSpace', backref='lot', lazy=True)

# Display Formatters
    @property
    def created_date(self):
        """Returns creation date in DD/MM/YYYY format"""
        return self.created_at.strftime('%d/%m/%Y')
    
    @property
    def rate_display(self):
        """Returns formatted hourly rate"""
        return f"₹{self.hourly_rate:.2f}/hour"


#Parking Space
class ParkingSpace(db.Model):
    __tablename__ = 'parking_space'
    
    id = db.Column(db.Integer, primary_key=True)
    space_number = db.Column(db.String, nullable=False)
    is_available = db.Column(db.Boolean, default=True)
    lot_id = db.Column(db.Integer, db.ForeignKey('parking_lot.id'), nullable=False)

# Vehicle
class Vehicle(db.Model):
    __tablename__ = 'vehicle'
    
    id = db.Column(db.Integer, primary_key=True)
    license_plate = db.Column(db.String, unique=True, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

# Reservation
class Reservation(db.Model):
    __tablename__ = 'reservation'
    
    id = db.Column(db.Integer, primary_key=True)
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    vehicle_id = db.Column(db.Integer, db.ForeignKey('vehicle.id'), nullable=False)
    space_id = db.Column(db.Integer, db.ForeignKey('parking_space.id'), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    
    vehicle = db.relationship('Vehicle', backref='reservations')
    space = db.relationship('ParkingSpace', backref='reservations')

# Parking Session model
class ParkingSession(db.Model):
    __tablename__ = 'parking_session'
    
    id = db.Column(db.Integer, primary_key=True)
    entry_time = db.Column(db.DateTime, default=get_ist_time)
    exit_time = db.Column(db.DateTime, nullable=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    vehicle_id = db.Column(db.Integer, db.ForeignKey('vehicle.id'), nullable=False)
    space_id = db.Column(db.Integer, db.ForeignKey('parking_space.id'), nullable=False)
    amount_charged = db.Column(db.Float, nullable=True)
    
    vehicle = db.relationship('Vehicle', backref='sessions')
    space = db.relationship('ParkingSpace', backref='sessions')
    payment = db.relationship('Payment', backref='session', uselist=False)

# Display Formatters
    @property
    def entry_date(self):
        """Returns entry date in DD/MM/YYYY format"""
        return self.entry_time.strftime('%d/%m/%Y')
    
    @property
    def entry_time_display(self):
        """Returns entry time in HH:MM format"""
        return self.entry_time.strftime('%H:%M')
    
    @property
    def duration(self):
        """Returns formatted parking duration"""
        if self.exit_time:
            delta = self.exit_time - self.entry_time
            hours = delta.seconds // 3600
            minutes = (delta.seconds % 3600) // 60
            return f"{hours}h {minutes}m"
        return "Active"

# Payment model ( CC/DC/UPI/Cash only)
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
    payment_type = db.Column(db.String(4), nullable=False)  # CC, DC, UPI, CASH
    transaction_id = db.Column(db.String, nullable=True)  # For digital payments
    is_successful = db.Column(db.Boolean, default=False)
    payment_date = db.Column(db.DateTime, default=get_ist_time)

# Display Formatters
    @property
    def payment_date_display(self):
        """Returns payment date in DD/MM/YYYY HH:MM format"""
        return self.payment_date.strftime('%d/%m/%Y %H:%M')
    
    @property
    def amount_display(self):
        """Returns formatted amount with currency"""
        return f"₹{self.amount:.2f}"