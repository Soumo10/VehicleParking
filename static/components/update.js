export default {
    template: `
    <div>
        <h2 class="my-2">Update Profile</h2>
        <div class="row justify-content-center">
            <div class="col-md-8">
                <div class="card">
                    <div class="card-header">
                        <h4>Update Your Profile Information</h4>
                    </div>
                    <div class="card-body">
                        <!-- User Profile Update Form -->
                        <form @submit.prevent="updateProfile">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label for="username" class="form-label">Username</label>
                                        <input type="text" class="form-control" id="username" 
                                               v-model="userData.username" required>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label for="email" class="form-label">Email Address</label>
                                        <input type="email" class="form-control" id="email" 
                                               v-model="userData.email" required>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label for="full_name" class="form-label">Full Name</label>
                                        <input type="text" class="form-control" id="full_name" 
                                               v-model="userData.full_name" required>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label for="phone" class="form-label">Phone Number</label>
                                        <input type="tel" class="form-control" id="phone" 
                                               v-model="userData.phone" placeholder="10-digit phone number">
                                    </div>
                                </div>
                            </div>
                            
                            <div class="mb-3">
                                <label for="address" class="form-label">Address</label>
                                <textarea class="form-control" id="address" rows="3" 
                                          v-model="userData.address"></textarea>
                            </div>
                            
                            <div class="mb-3">
                                <label for="pincode" class="form-label">Pin Code</label>
                                <input type="text" class="form-control" id="pincode" 
                                       v-model="userData.pincode" placeholder="6-digit pincode">
                            </div>
                            
                            <div class="mb-3 text-end">
                                <button type="submit" class="btn btn-primary" :disabled="loading">
                                    <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
                                    Update Profile
                                </button>
                            </div>
                        </form>
                        
                        <hr>
                        
                        <!-- Vehicle Management Section -->
                        <div class="mt-4">
                            <h5>My Vehicles</h5>
                            <div class="mb-3">
                                <button @click="showAddVehicle = !showAddVehicle" class="btn btn-success btn-sm">
                                    <i class="fas fa-plus"></i> Add Vehicle
                                </button>
                            </div>
                            
                            <!-- Add Vehicle Form -->
                            <div v-if="showAddVehicle" class="card mb-3">
                                <div class="card-body">
                                    <h6>Add New Vehicle</h6>
                                    <form @submit.prevent="addVehicle">
                                        <div class="row">
                                            <div class="col-md-6">
                                                <div class="mb-3">
                                                    <label for="license_plate" class="form-label">License Plate</label>
                                                    <input type="text" class="form-control" id="license_plate" 
                                                           v-model="vehicleData.license_plate" required>
                                                </div>
                                            </div>
                                            <div class="col-md-6">
                                                <div class="mb-3">
                                                    <label for="vehicle_type" class="form-label">Vehicle Type</label>
                                                    <select class="form-select" id="vehicle_type" 
                                                            v-model="vehicleData.vehicle_type">
                                                        <option value="4-wheeler">4-Wheeler</option>
                                                        <option value="2-wheeler">2-Wheeler</option>
                                                        <option value="SUV">SUV</option>
                                                        <option value="Sedan">Sedan</option>
                                                        <option value="Hatchback">Hatchback</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="row">
                                            <div class="col-md-6">
                                                <div class="mb-3">
                                                    <label for="model" class="form-label">Model</label>
                                                    <input type="text" class="form-control" id="model" 
                                                           v-model="vehicleData.model" placeholder="e.g., Toyota Camry">
                                                </div>
                                            </div>
                                            <div class="col-md-6">
                                                <div class="mb-3">
                                                    <label for="color" class="form-label">Color</label>
                                                    <select class="form-select" id="color" v-model="vehicleData.color">
                                                        <option value="">Select Color</option>
                                                        <option value="White">White</option>
                                                        <option value="Black">Black</option>
                                                        <option value="Red">Red</option>
                                                        <option value="Blue">Blue</option>
                                                        <option value="Silver">Silver</option>
                                                        <option value="Gray">Gray</option>
                                                        <option value="Other">Other</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="text-end">
                                            <button type="button" class="btn btn-secondary me-2" 
                                                    @click="cancelAddVehicle">Cancel</button>
                                            <button type="submit" class="btn btn-primary">Add Vehicle</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                            
                            <!-- Vehicles List -->
                            <div class="row">
                                <div class="col-md-6 mb-3" v-for="vehicle in vehicles" :key="vehicle.id">
                                    <div class="card">
                                        <div class="card-body">
                                            <h6 class="card-title">{{ vehicle.license_plate }}</h6>
                                            <p class="card-text">
                                                <strong>Type:</strong> {{ vehicle.vehicle_type }}<br>
                                                <strong>Model:</strong> {{ vehicle.model || 'N/A' }}<br>
                                                <strong>Color:</strong> {{ vehicle.color || 'N/A' }}
                                            </p>
                                            <button @click="deleteVehicle(vehicle.id)" 
                                                    class="btn btn-danger btn-sm">
                                                <i class="fas fa-trash"></i> Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <hr>
                        
                        <!-- Change Password Section -->
                        <div class="mt-4">
                            <h5>Change Password</h5>
                            <form @submit.prevent="changePassword">
                                <div class="row">
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="current_password" class="form-label">Current Password</label>
                                            <input type="password" class="form-control" id="current_password" 
                                                   v-model="passwordData.current_password" required>
                                        </div>
                                    </div>
                                    <div class="col-md-6">
                                        <div class="mb-3">
                                            <label for="new_password" class="form-label">New Password</label>
                                            <input type="password" class="form-control" id="new_password" 
                                                   v-model="passwordData.new_password" required>
                                        </div>
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <label for="confirm_password" class="form-label">Confirm New Password</label>
                                    <input type="password" class="form-control" id="confirm_password" 
                                           v-model="passwordData.confirm_password" required>
                                </div>
                                <div class="text-end">
                                    <button type="submit" class="btn btn-warning">Change Password</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Success/Error Messages -->
        <div v-if="success" class="alert alert-success alert-dismissible fade show mt-3" role="alert">
            {{ success }}
            <button type="button" class="btn-close" @click="success = null"></button>
        </div>
        
        <div v-if="error" class="alert alert-danger alert-dismissible fade show mt-3" role="alert">
            {{ error }}
            <button type="button" class="btn-close" @click="error = null"></button>
        </div>
    </div>
    `,
    
    data: function(){
        return {
            userData: {
                username: '',
                email: '',
                full_name: '',
                phone: '',
                address: '',
                pincode: ''
            },
            vehicleData: {
                license_plate: '',
                vehicle_type: '4-wheeler',
                model: '',
                color: ''
            },
            passwordData: {
                current_password: '',
                new_password: '',
                confirm_password: ''
            },
            vehicles: [],
            showAddVehicle: false,
            loading: false,
            success: null,
            error: null
        }
    },
    
    mounted() {
        this.loadUserData();
        this.loadVehicles();
    },
    
    methods: {
        loadUserData() {
            fetch('/api/user/profile', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.userData = data.user;
                }
            })
            .catch(error => {
                console.error('Error loading user data:', error);
            });
        },
        
        loadVehicles() {
            fetch('/api/vehicles', {
                method: 'GET',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.vehicles = data.vehicles;
                }
            })
            .catch(error => {
                console.error('Error loading vehicles:', error);
            });
        },
        
        updateProfile() {
            this.loading = true;
            this.error = null;
            this.success = null;
            
            fetch('/api/user/profile', {
                method: 'PUT',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                },
                body: JSON.stringify(this.userData)
            })
            .then(response => response.json())
            .then(data => {
                this.loading = false;
                if (data.success) {
                    this.success = 'Profile updated successfully!';
                } else {
                    this.error = data.message || 'Failed to update profile';
                }
            })
            .catch(error => {
                this.loading = false;
                this.error = 'Error updating profile';
                console.error('Error:', error);
            });
        },
        
        addVehicle() {
            this.error = null;
            this.success = null;
            
            fetch('/api/vehicles', {
                method: 'POST',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                },
                body: JSON.stringify(this.vehicleData)
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.success = 'Vehicle added successfully!';
                    this.loadVehicles();
                    this.cancelAddVehicle();
                } else {
                    this.error = data.message || 'Failed to add vehicle';
                }
            })
            .catch(error => {
                this.error = 'Error adding vehicle';
                console.error('Error:', error);
            });
        },
        
        deleteVehicle(vehicleId) {
            if (confirm('Are you sure you want to delete this vehicle?')) {
                fetch(`/api/vehicles/${vehicleId}`, {
                    method: 'DELETE',
                    headers: {
                        "Content-Type": "application/json",
                        "Authentication-Token": localStorage.getItem("auth_token")
                    }
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        this.success = 'Vehicle deleted successfully!';
                        this.loadVehicles();
                    } else {
                        this.error = data.message || 'Failed to delete vehicle';
                    }
                })
                .catch(error => {
                    this.error = 'Error deleting vehicle';
                    console.error('Error:', error);
                });
            }
        },
        
        changePassword() {
            this.error = null;
            this.success = null;
            
            if (this.passwordData.new_password !== this.passwordData.confirm_password) {
                this.error = 'New passwords do not match';
                return;
            }
            
            if (this.passwordData.new_password.length < 6) {
                this.error = 'New password must be at least 6 characters long';
                return;
            }
            
            fetch('/api/user/change-password', {
                method: 'POST',
                headers: {
                    "Content-Type": "application/json",
                    "Authentication-Token": localStorage.getItem("auth_token")
                },
                body: JSON.stringify({
                    current_password: this.passwordData.current_password,
                    new_password: this.passwordData.new_password
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.success = 'Password changed successfully!';
                    this.passwordData = {
                        current_password: '',
                        new_password: '',
                        confirm_password: ''
                    };
                } else {
                    this.error = data.message || 'Failed to change password';
                }
            })
            .catch(error => {
                this.error = 'Error changing password';
                console.error('Error:', error);
            });
        },
        
        cancelAddVehicle() {
            this.showAddVehicle = false;
            this.vehicleData = {
                license_plate: '',
                vehicle_type: '4-wheeler',
                model: '',
                color: ''
            };
        }
    }
}
