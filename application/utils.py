from jinja2 import Template
import csv
import io

def roles_list(roles): # [<Role 1>, <Role 2>,..]
    role_list = []
    for role in roles:
        role_list.append(role.name)
    return role_list # ['admin', 'user']

def format_report(html_template, data):
    with open(html_template) as file:
        template = Template(file.read())
        return template.render(data = data)

def calculate_parking_cost(start_time, end_time, price_per_hour):
    """Calculate parking cost based on duration and hourly rate"""
    if not end_time:
        return 0.0
    
    duration = end_time - start_time
    hours = duration.total_seconds() / 3600
    
    # Minimum 1 hour charge
    if hours < 1:
        hours = 1
    
    return round(hours * price_per_hour, 2)

def generate_csv_report(reservations):
    """Generate CSV report for reservations"""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        'Reservation ID',
        'User ID',
        'Spot ID',
        'Parking Timestamp',
        'Leaving Timestamp',
        'Duration (Hours)',
        'Cost',
        'Status'
    ])
    
    # Write data
    for reservation in reservations:
        duration = 0
        if reservation.leaving_timestamp:
            duration_delta = reservation.leaving_timestamp - reservation.parking_timestamp
            duration = round(duration_delta.total_seconds() / 3600, 2)
        
        writer.writerow([
            reservation.id,
            reservation.user_id,
            reservation.spot_id,
            reservation.parking_timestamp.strftime('%Y-%m-%d %H:%M:%S'),
            reservation.leaving_timestamp.strftime('%Y-%m-%d %H:%M:%S') if reservation.leaving_timestamp else 'Active',
            duration,
            reservation.parking_cost,
            reservation.status
        ])
    
    return output.getvalue()
