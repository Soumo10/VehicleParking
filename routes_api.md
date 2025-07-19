## User Based Routes
- /api/home - User Dashboard
- /api/admin - Admin Dashboard
- /api/register - User Registration
- /login?include_auth_token
- /api/login

## Transaction based api
- /api/get
- /api/create
- /api/update/<trans_id>
- /api/delete/<trans_id>


## Transaction Based Routes
## User Authentication Routes
- /api/auth/login - User/Admin login (POST)
- /api/auth/register - User registration (POST)
- /api/auth/verify - Token verification (GET)


## Dashboard Routes
- /api/home - User home/profile data (GET)
- /api/admin/dashboard - Admin dashboard statistics (GET)
- /api/admin/users - Get all registered users (GET) - Admin only
- /api/admin/reservations - Get all reservations (GET) - Admin only


## Parking Lot Management API
- /api/parking-lots - Get all parking lots (GET) / Create new parking lot (POST)
- /api/parking-lots/<int:lot_id> - Update parking lot (PUT) / Delete parking lot (DELETE) - Admin only


## Reservation Management API
- /api/reservations - Create new reservation (POST) / Get user reservations (GET)
- /api/reservations/<int:reservation_id>/release - Release parking spot (PUT)
- /api/reservations/user - Get current user's reservations (GET)


## Vehicle Management API
- /api/vehicles - Get user vehicles (GET) / Add new vehicle (POST)
- /api/vehicles/<int:vehicle_id> - Update vehicle (PUT) / Delete vehicle (DELETE)


## User Profile Management
- /api/user/profile - Get user profile (GET) / Update user profile (PUT)
- /api/user/change-password - Change user password (POST)


## Export and Reporting
- /api/export/csv - Export user data as CSV (POST) - Async job
- /api/export/admin-data - Export admin data (GET) - Admin only


## Possible Reservation Statuses
active - Currently parked/occupied
completed - Parking session finished
cancelled - Reservation cancelled


## Possible Parking Spot Statuses
A - Available
O - Occupied


## Authentication Requirements
## Public Routes (No Authentication Required)
- /api/auth/login
- /api/auth/register
- /api/auth/register
- /api/parking-lots (GET only)


## User Routes (Authentication Required)
- /api/reservations
- /api/vehicles
- /api/user/profile
- /api/user/change-password
- /api/export/csv



## Admin Routes (Admin Role Required)
- /api/parking-lots (POST, PUT, DELETE)
- /api/admin/dashboard
- /api/admin/users
- /api/admin/reservations

/api/export/admin-data
- /api/internal/<trans_id>
- /api/delivery/<trans_id>
- /api/review/<trans_id>