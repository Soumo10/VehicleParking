from celery import shared_task
from .models import User, Reservation, ParkingLot, Role
from .utils import format_report
from .mail import send_email
import datetime
import csv
import requests
import json

@shared_task(ignore_results=False, name="download_csv_report")
def csv_report():
    reservations = Reservation.query.all()  # admin
    csv_file_name = f"parking_report_{datetime.datetime.now().strftime('%f')}.csv"
    
    with open(f'static/{csv_file_name}', 'w', newline="") as csvfile:
        sr_no = 1
        reservation_csv = csv.writer(csvfile, delimiter=',')
        reservation_csv.writerow(['Sr No.', 'User', 'Parking Lot', 'Spot Number', 'Entry Time', 'Exit Time', 'Duration (Hours)', 'Cost', 'Status'])
        
        for r in reservations:
            duration = 0
            if r.leaving_timestamp:
                duration_delta = r.leaving_timestamp - r.parking_timestamp
                duration = round(duration_delta.total_seconds() / 3600, 2)
            
            this_reservation = [
                sr_no, 
                r.user.username, 
                r.parking_spot.parking_lot.prime_location_name,
                r.parking_spot.spot_number,
                r.parking_timestamp.strftime('%Y-%m-%d %H:%M:%S'),
                r.leaving_timestamp.strftime('%Y-%m-%d %H:%M:%S') if r.leaving_timestamp else 'Active',
                duration,
                r.parking_cost,
                r.status
            ]
            reservation_csv.writerow(this_reservation)
            sr_no += 1
    
    return csv_file_name

@shared_task(ignore_results=False, name="monthly_report")
def monthly_report():
    users = User.query.join(User.roles).filter(Role.name == 'user').all()
    
    for user in users:
        user_data = {}
        user_data['username'] = user.username
        user_data['email'] = user.email
        
        # Get user's reservations from last month
        month_ago = datetime.datetime.now() - datetime.timedelta(days=30)
        user_reservations = Reservation.query.filter(
            Reservation.user_id == user.id,
            Reservation.parking_timestamp > month_ago
        ).all()
        
        user_parking = []
        total_cost = 0
        total_hours = 0
        
        for reservation in user_reservations:
            this_reservation = {}
            this_reservation["id"] = reservation.id
            this_reservation["parking_lot"] = reservation.parking_spot.parking_lot.prime_location_name
            this_reservation["spot_number"] = reservation.parking_spot.spot_number
            this_reservation["entry_time"] = reservation.parking_timestamp.strftime('%Y-%m-%d %H:%M:%S')
            this_reservation["exit_time"] = reservation.leaving_timestamp.strftime('%Y-%m-%d %H:%M:%S') if reservation.leaving_timestamp else 'Active'
            this_reservation["cost"] = reservation.parking_cost
            this_reservation["status"] = reservation.status
            
            # Calculate duration
            if reservation.leaving_timestamp:
                duration = reservation.leaving_timestamp - reservation.parking_timestamp
                hours = duration.total_seconds() / 3600
                this_reservation["duration"] = round(hours, 2)
                total_hours += hours
            else:
                this_reservation["duration"] = 0
            
            total_cost += reservation.parking_cost
            user_parking.append(this_reservation)
        
        user_data['reservations'] = user_parking
        user_data['total_bookings'] = len(user_reservations)
        user_data['total_cost'] = total_cost
        user_data['total_hours'] = round(total_hours, 2)
        
        message = format_report('templates/mail_details.html', user_data)
        send_email(user.email, subject="Monthly Parking Report - Vehicle Parking App", message=message)
    
    return "Monthly reports sent"

@shared_task(ignore_results=False, name="parking_reminder")
def parking_reminder(username):
    text = f"Hi {username}, don't forget to book your parking spot! Check available spots at http://127.0.0.1:5000"
    
    # Replace with your Google Chat webhook URL
    webhook_url = "https://chat.googleapis.com/v1/spaces/YOUR_SPACE_ID/messages?key=YOUR_API_KEY&token=YOUR_TOKEN"
    
    response = requests.post(webhook_url, json={"text": text})
    print(response.status_code)
    return "Parking reminder sent to user"

@shared_task(ignore_results=False, name="booking_confirmation")
def booking_confirmation(username, lot_name, spot_number):
    text = f"Hi {username}, your parking spot {spot_number} at {lot_name} has been confirmed! Please arrive on time."
    
    # Replace with your Google Chat webhook URL
    webhook_url = "https://chat.googleapis.com/v1/spaces/YOUR_SPACE_ID/messages?key=YOUR_API_KEY&token=YOUR_TOKEN"
    
    response = requests.post(webhook_url, json={"text": text})
    print(response.status_code)
    return "Booking confirmation sent to user"

@shared_task(ignore_results=False, name="release_notification")
def release_notification(username, duration, cost):
    text = f"Hi {username}, your parking session is complete! Duration: {duration} hours, Cost: ₹{cost}. Thank you for using our service!"
    
    # Replace with your Google Chat webhook URL
    webhook_url = "https://chat.googleapis.com/v1/spaces/YOUR_SPACE_ID/messages?key=YOUR_API_KEY&token=YOUR_TOKEN"
    
    response = requests.post(webhook_url, json={"text": text})
    print(response.status_code)
    return "Release notification sent to user"
