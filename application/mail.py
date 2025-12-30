import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
import os

# Email configuration
SMTP_SERVER_HOST = os.environ.get('SMTP_SERVER_HOST', 'localhost')
SMTP_SERVER_PORT = int(os.environ.get('SMTP_SERVER_PORT', 1025))
SENDER_ADDRESS = os.environ.get('SENDER_ADDRESS', 'parkingapp@donotreply.in')
SENDER_PASSWORD = os.environ.get('SENDER_PASSWORD', '')

# Transport options for real SMTP providers
# - SMTP_USE_TLS: STARTTLS (typical for port 587)
# - SMTP_USE_SSL: implicit TLS (typical for port 465)
SMTP_USE_TLS = os.environ.get('SMTP_USE_TLS', '0').lower() in ('1', 'true', 'yes', 'on')
SMTP_USE_SSL = os.environ.get('SMTP_USE_SSL', '0').lower() in ('1', 'true', 'yes', 'on')

def send_email(to_address, subject, message, content="html", attachment_file=None):
    """Send email with optional attachment"""
    msg = MIMEMultipart()
    msg['From'] = SENDER_ADDRESS
    msg['To'] = to_address
    msg['Subject'] = subject

    if content == "html":
        msg.attach(MIMEText(message, "html"))
    else:
        msg.attach(MIMEText(message, "plain"))

    if attachment_file:
        with open(attachment_file, 'rb') as attachment:
            part = MIMEBase("application", "octet-stream")
            part.set_payload(attachment.read())

        encoders.encode_base64(part)
        part.add_header("Content-Disposition", f"attachment; filename = {attachment_file}")
        msg.attach(part)

    try:
        if SMTP_USE_SSL:
            s = smtplib.SMTP_SSL(host=SMTP_SERVER_HOST, port=SMTP_SERVER_PORT)
        else:
            s = smtplib.SMTP(host=SMTP_SERVER_HOST, port=SMTP_SERVER_PORT)

        # STARTTLS upgrade if enabled (and not using implicit SSL)
        if SMTP_USE_TLS and not SMTP_USE_SSL:
            s.starttls()

        # Some local debug servers do not support AUTH; only login if password provided
        if SENDER_PASSWORD:
            s.login(SENDER_ADDRESS, SENDER_PASSWORD)

        s.send_message(msg)
        s.quit()
        return True
    except Exception as e:
        print(f"Error sending email: {str(e)}")
        return False

def send_booking_confirmation(user_email, username, lot_name, spot_number):
    """Send booking confirmation email"""
    subject = "Parking Spot Booked Successfully!"
    
    message = f"""
    <html>
    <body>
        <h2>Booking Confirmed!</h2>
        <p>Dear {username},</p>
        <p>Your parking spot has been successfully booked:</p>
        <ul>
            <li><strong>Parking Lot:</strong> {lot_name}</li>
            <li><strong>Spot Number:</strong> {spot_number}</li>
        </ul>
        <p>Thank you for using our service!</p>
        <p>Best regards,<br>Parking App Team</p>
    </body>
    </html>
    """
    
    return send_email(user_email, subject, message)

def send_release_confirmation(user_email, username, duration, cost):
    """Send parking release confirmation email"""
    subject = "Parking Released - Payment Summary"
    
    message = f"""
    <html>
    <body>
        <h2>Parking Released Successfully!</h2>
        <p>Dear {username},</p>
        <p>Your parking session has been completed:</p>
        <ul>
            <li><strong>Duration:</strong> {duration} hours</li>
            <li><strong>Total Cost:</strong> ₹{cost}</li>
        </ul>
        <p>Thank you for using our parking service!</p>
        <p>Best regards,<br>Parking App Team</p>
    </body>
    </html>
    """
    
    return send_email(user_email, subject, message)

def send_daily_reminder(user_email, username):
    """Send daily reminder email"""
    subject = "Don't forget to book your parking spot!"
    
    message = f"""
    <html>
    <body>
        <h2>Hi {username}!</h2>
        <p>We noticed you haven't used our parking service recently.</p>
        <p>Book your parking spot today and enjoy hassle-free parking!</p>
        <p>Best regards,<br>Parking App Team</p>
    </body>
    </html>
    """
    
    return send_email(user_email, subject, message)

def send_monthly_report(user_email, username, total_bookings, total_spent):
    """Send monthly activity report"""
    subject = "Monthly Parking Report"
    
    message = f"""
    <html>
    <body>
        <h2>Monthly Parking Report</h2>
        <p>Dear {username},</p>
        <p>Here's your parking activity summary:</p>
        <ul>
            <li><strong>Total Bookings:</strong> {total_bookings}</li>
            <li><strong>Total Spent:</strong> ₹{total_spent}</li>
        </ul>
        <p>Thank you for using our service!</p>
        <p>Best regards,<br>Parking App Team</p>
    </body>
    </html>
    """
    
    return send_email(user_email, subject, message)

def send_csv_export(user_email, username, csv_file_path, download_url=None):
    """Send CSV export file via email"""
    subject = "Your Parking Data Export"
    
    link_html = ""
    if download_url:
        link_html = f'<p>You can also download it here: <a href="{download_url}">{download_url}</a></p>'

    message = f"""
    <html>
    <body>
        <h2>Data Export Complete!</h2>
        <p>Dear {username},</p>
        <p>Your parking data export is attached.</p>
        {link_html}
        <p>Best regards,<br>Parking App Team</p>
    </body>
    </html>
    """
    
    return send_email(user_email, subject, message, attachment_file=csv_file_path)
