export default {
    template: `    
    <div>
        <h2 class="my-2">Welcome, {{userData.username}}!</h2>
        
        <!-- Stats Dashboard -->
        <div class="row mb-4">
            <div class="col-md-3">
                <div class="card bg-primary text-white">
                    <div class="card-body text-center">
                        <h5>Total Parking Lots</h5>
                        <h3>{{stats.total_lots}}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card bg-success text-white">
                    <div class="card-body text-center">
                        <h5>Total Spots</h5>
                        <h3>{{stats.total_spots}}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card bg-warning text-white">
                    <div class="card-body text-center">
                        <h5>Occupied Spots</h5>
                        <h3>{{stats.occupied_spots}}</h3>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card bg-info text-white">
                    <div class="card-body text-center">
                        <h5>Total Users</h5>
                        <h3>{{stats.total_users}}</h3>
                    </div>
                </div>
            </div>
        </div>

        <!-- Action Buttons -->
        <div class="row border mb-3">
            <div class="text-end my-2">
                <button @click="csvExport" class="btn btn-secondary me-2">Download CSV</button>
                <button @click="showCreateLot = true" class="btn btn-primary">Create New Lot</button>
            </div>
        </div>

        <!-- Main Content -->
        <div class="row border">
            <!-- Left Column - Parking Lots Management -->
            <div class="col-8 border" style="height: 750px; overflow-y: scroll">
                <!-- Parking Lots Table -->
                <h2>Parking Lots Management</h2>
                <table class="table table-striped">
                    <thead>
                        <tr>
                            <th scope="col">ID</th>
                            <th scope="col">Location Name</th>
                            <th scope="col">Address</th>
                            <th scope="col">Pin Code</th>
                            <th scope="col">Price/Hour</th>
                            <th scope="col">Available/Total</th>
                            <th scope="col">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="lot in parkingLots" :key="lot.id">
                            <td>{{lot.id}}</td>
                            <td>{{lot.prime_location_name}}</td>
                            <td>{{lot.address}}</td>
                            <td>{{lot.pin_code}}</td>
                            <td>₹{{lot.price_per_hour}}</td>
                            <td>{{lot.available_spots}}/{{lot.number_of_spots}}</td>
                            <td>
                                <button @click="() => editLot(lot)" class="btn btn-warning btn-sm me-1">Edit</button>
                                <button @click="() => deleteLot(lot.id)" class="btn btn-danger btn-sm">Delete</button>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <!-- Active Reservations -->
                <h2 class="mt-4">Active Reservations</h2>
                <table class="table table-striped">
                    <thead>
                        <tr>
                            <th scope="col">ID</th>
                            <th scope="col">User</th>
                            <th scope="col">Spot ID</th>
                            <th scope="col">Start Time</th>
                            <th scope="col">Duration</th>
                            <th scope="col">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="reservation in activeReservations" :key="reservation.id">
                            <td>{{reservation.id}}</td>
                            <td>{{getUserName(reservation.user_id)}}</td>
                            <td>{{reservation.spot_id}}</td>
                            <td>{{formatDate(reservation.parking_timestamp)}}</td>
                            <td>{{calculateDuration(reservation.parking_timestamp)}} hours</td>
                            <td>
                                <span class="badge bg-success">{{reservation.status}}</span>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <!-- All Users -->
                <h2 class="mt-4">Registered Users</h2>
                <table class="table table-striped">
                    <thead>
                        <tr>
                            <th scope="col">ID</th>
                            <th scope="col">Username</th>
                            <th scope="col">Email</th>
                            <th scope="col">Phone</th>
                            <th scope="col">Total Bookings</th>
                            <th scope="col">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="user in users" :key="user.id">
                            <td>{{user.id}}</td>
                            <td>{{user.username}}</td>
                            <td>{{user.email}}</td>
                            <td>{{user.phone || 'N/A'}}</td>
                            <td>{{getUserBookingCount(user.id)}}</td>
                            <td>
                                <span :class="user.active ? 'badge bg-success' : 'badge bg-danger'">
                                    {{user.active ? 'Active' : 'Inactive'}}
                                </span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Right Column - Form Panel -->
            <div class="col-4 border text-center" style="height: 750px;">
                <!-- Create/Edit Parking Lot Form -->
                <div v-if="showCreateLot || showEditLot">
                    <h2>{{showCreateLot ? 'Create New Parking Lot' : 'Edit Parking Lot'}}</h2>
                    <form @submit.prevent="saveLot">
                        <div class="mb-3">
                            <label for="location_name" class="form-label">Location Name</label>
                            <input type="text" class="form-control" id="location_name" 
                                   v-model="lotForm.prime_location_name" required>
                        </div>
                        <div class="mb-3">
                            <label for="address" class="form-label">Address</label>
                            <textarea class="form-control" id="address" 
                                      v-model="lotForm.address" required></textarea>
                        </div>
                        <div class="mb-3">
                            <label for="pin_code" class="form-label">Pin Code</label>
                            <input type="text" class="form-control" id="pin_code" 
                                   v-model="lotForm.pin_code" required>
                        </div>
                        <div class="mb-3">
                            <label for="price_per_hour" class="form-label">Price per Hour (₹)</label>
                            <input type="number" class="form-control" id="price_per_hour" 
                                   v-model="lotForm.price_per_hour" step="0.01" required>
                        </div>
                        <div class="mb-3">
                            <label for="number_of_spots" class="form-label">Number of Spots</label>
                            <input type="number" class="form-control" id="number_of_spots" 
                                   v-model="lotForm.number_of_spots" min="1" required>
                        </div>
                        <div class="mb-3">
                            <button type="submit" class="btn btn-primary me-2">
                                {{showCreateLot ? 'Create' : 'Update'}}
                            </button>
                            <button type="button" class="btn btn-secondary" @click="cancelForm">Cancel</button>
                        </div>
                    </form>
                </div>
                
                <!-- Statistics Panel -->
                <div v-else>
                    <h2>System Overview</h2>
                    <div class="mt-4">
                        <div class="card mb-3">
                            <div class="card-body">
                                <h5 class="card-title">Occupancy Rate</h5>
                                <div class="progress">
                                    <div class="progress-bar" :style="'width: ' + occupancyRate + '%'">
                                        {{occupancyRate}}%
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="card mb-3">
                            <div class="card-body">
                                <h5 class="card-title">Revenue Today</h5>
                                <h3 class="text-success">₹{{dailyRevenue}}</h3>
                            </div>
                        </div>
                        
                        <div class="card mb-3">
                            <div class="card-body">
                                <h5 class="card-title">Average Session Duration</h5>
                                <h4>{{averageSessionDuration}} hours</h4>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>`,
    
    data: function(){
        return {
            userData: "",
            parkingLots: [],
            reservations: [],
            users: [],
            stats: {
                total_lots: 0,
                total_spots: 0,
                occupied_spots: 0,
                total_users: 0,
                active_reservations: 0
            },
            showCreateLot: false,
            showEditLot: false,
            lotForm: {
                id: null,
                prime_location_name: "",
                address: "",
                pin_code: "",
                price_per_hour: "",
                number_of_spots: ""
            },
            dailyRevenue: 0,
            averageSessionDuration: 0
        }
    },
    
    computed: {
        activeReservations() {
            return this.reservations.filter(r => r.status === 'active');
        },
        occupancyRate() {
            if (this.stats.total_spots === 0) return 0;
            return Math.round((this.stats.occupied_spots / this.stats.total_spots) * 100);
        }
    },
    
    mounted(){
        this.loadUser();
        this.loadParkingLots();
        this.loadReservations();
        this.loadUsers();
        this.loadStats();
    },
    
    methods:{
        loadUser(){
            fetch('/api/home', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => this.userData = data)
        },
        
        loadParkingLots(){
            fetch('/api/parking-lots', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.parkingLots = data.parking_lots;
                }
            })
        },
        
        loadReservations(){
            fetch('/api/reservations', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.reservations = data.reservations;
                }
            })
        },
        
        loadUsers(){
            fetch('/api/admin/users', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.users = data.users;
                }
            })
        },
        
        loadStats(){
            fetch('/api/admin/dashboard', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.stats = data.stats;
                }
            })
        },
        
        saveLot(){
            const url = this.showCreateLot ? '/api/parking-lots' : `/api/parking-lots/${this.lotForm.id}`;
            const method = this.showCreateLot ? 'POST' : 'PUT';
            
            fetch(url, {
                method: method,
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                },
                body: JSON.stringify(this.lotForm)
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.showAlert(data.message, 'success');
                    this.cancelForm();
                    this.loadParkingLots();
                    this.loadStats();
                } else {
                    this.showAlert(data.message, 'error');
                }
            })
            .catch(error => {
                this.showAlert('Error saving parking lot', 'error');
            });
        },
        
        editLot(lot){
            this.showEditLot = true;
            this.showCreateLot = false;
            this.lotForm = {
                id: lot.id,
                prime_location_name: lot.prime_location_name,
                address: lot.address,
                pin_code: lot.pin_code,
                price_per_hour: lot.price_per_hour,
                number_of_spots: lot.number_of_spots
            };
        },
        
        deleteLot(lotId){
            if (confirm('Are you sure you want to delete this parking lot?')) {
                fetch(`/api/parking-lots/${lotId}`, {
                    method: 'DELETE',
                    headers: {
                        "Content-Type": "application/json",
                        "Authentication-Token": localStorage.getItem("auth_token")
                    }
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        this.showAlert(data.message, 'success');
                        this.loadParkingLots();
                        this.loadStats();
                    } else {
                        this.showAlert(data.message, 'error');
                    }
                })
                .catch(error => {
                    this.showAlert('Error deleting parking lot', 'error');
                });
            }
        },
        
        cancelForm(){
            this.showCreateLot = false;
            this.showEditLot = false;
            this.lotForm = {
                id: null,
                prime_location_name: "",
                address: "",
                pin_code: "",
                price_per_hour: "",
                number_of_spots: ""
            };
        },
        
        getUserName(userId){
            const user = this.users.find(u => u.id === userId);
            return user ? user.username : `User ${userId}`;
        },
        
        getUserBookingCount(userId){
            return this.reservations.filter(r => r.user_id === userId).length;
        },
        
        formatDate(dateString){
            return new Date(dateString).toLocaleString();
        },
        
        calculateDuration(startTime){
            const start = new Date(startTime);
            const now = new Date();
            const duration = (now - start) / (1000 * 60 * 60); // Convert to hours
            return duration.toFixed(1);
        },
        
        csvExport(){
            fetch('/api/export/admin-data', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Create and download CSV
                    const csvContent = this.generateCSV();
                    const blob = new Blob([csvContent], { type: 'text/csv' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `parking_data_${new Date().toISOString().split('T')[0]}.csv`;
                    a.click();
                    window.URL.revokeObjectURL(url);
                } else {
                    this.showAlert('Export failed', 'error');
                }
            })
            .catch(error => {
                this.showAlert('Export failed', 'error');
            });
        },
        
        generateCSV(){
            let csv = 'ID,Location,Address,Pin Code,Price per Hour,Total Spots,Available Spots,Occupancy Rate\n';
            
            this.parkingLots.forEach(lot => {
                const occupancyRate = lot.number_of_spots > 0 ? 
                    Math.round(((lot.number_of_spots - lot.available_spots) / lot.number_of_spots) * 100) : 0;
                
                csv += `${lot.id},"${lot.prime_location_name}","${lot.address}",${lot.pin_code},${lot.price_per_hour},${lot.number_of_spots},${lot.available_spots},${occupancyRate}%\n`;
            });
            
            return csv;
        },
        
        showAlert(message, type) {
            const alertClass = type === 'error' ? 'alert-danger' : 'alert-success';
            
            const alertDiv = document.createElement('div');
            alertDiv.className = `alert ${alertClass} alert-dismissible fade show position-fixed`;
            alertDiv.style.top = '20px';
            alertDiv.style.right = '20px';
            alertDiv.style.zIndex = '9999';
            alertDiv.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            
            document.body.appendChild(alertDiv);
            
            setTimeout(() => {
                alertDiv.remove();
            }, 5000);
        }
    }
}
