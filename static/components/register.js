export default {
    template: `
    <div class="row justify-content-center">
        <div class="col-md-6">
            <div class="card mt-5">
                <div class="card-header">
                    <h3 class="text-center">Register - Vehicle Parking App</h3>
                </div>
                <div class="card-body">
                    <form @submit.prevent="addUser">
                        <div class="mb-3">
                            <label for="email" class="form-label">Email Address</label>
                            <input type="email" class="form-control" id="email" 
                                   v-model="formData.email" required>
                        </div>
                        <div class="mb-3">
                            <label for="username" class="form-label">Username</label>
                            <input type="text" class="form-control" id="username" 
                                   v-model="formData.username" required>
                        </div>
                        <div class="mb-3">
                            <label for="full_name" class="form-label">Full Name</label>
                            <input type="text" class="form-control" id="full_name" 
                                   v-model="formData.full_name" required>
                        </div>
                        <div class="mb-3">
                            <label for="phone" class="form-label">Phone Number</label>
                            <input type="tel" class="form-control" id="phone" 
                                   v-model="formData.phone" placeholder="Enter 10-digit phone number">
                        </div>
                        <div class="mb-3">
                            <label for="address" class="form-label">Address</label>
                            <textarea class="form-control" id="address" rows="3" 
                                      v-model="formData.address" placeholder="Enter your address"></textarea>
                        </div>
                        <div class="mb-3">
                            <label for="pincode" class="form-label">Pin Code</label>
                            <input type="text" class="form-control" id="pincode" 
                                   v-model="formData.pincode" placeholder="Enter 6-digit pincode">
                        </div>
                        <div class="mb-3">
                            <label for="password" class="form-label">Password</label>
                            <input type="password" class="form-control" id="password" 
                                   v-model="formData.password" required>
                        </div>
                        <div class="mb-3">
                            <label for="confirm_password" class="form-label">Confirm Password</label>
                            <input type="password" class="form-control" id="confirm_password" 
                                   v-model="formData.confirm_password" required>
                        </div>
                        <div class="d-grid">
                            <button type="submit" class="btn btn-primary" :disabled="loading">
                                <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
                                Register
                            </button>
                        </div>
                    </form>
                    
                    <div v-if="error" class="alert alert-danger mt-3">
                        {{ error }}
                    </div>
                    
                    <div v-if="success" class="alert alert-success mt-3">
                        {{ success }}
                    </div>
                    
                    <div class="text-center mt-3">
                        <p>Already have an account? <router-link to="/login">Login here</router-link></p>
                    </div>
                </div>
            </div>
        </div>
    </div>`,
    
    data: function() {
        return {
            formData: {
                email: "",
                username: "",
                full_name: "",
                phone: "",
                address: "",
                pincode: "",
                password: "",
                confirm_password: ""
            },
            loading: false,
            error: null,
            success: null
        }
    },
    
    methods: {
        addUser: function() {
            this.error = null;
            this.success = null;
            
            // Client-side validation
            if (!this.validateForm()) {
                return;
            }
            
            this.loading = true;
            
            // Prepare data for backend (excluding confirm_password)
            const userData = {
                email: this.formData.email,
                username: this.formData.username,
                full_name: this.formData.full_name,
                phone: this.formData.phone,
                address: this.formData.address,
                pincode: this.formData.pincode,
                password: this.formData.password
            };
            
            fetch('/api/register', {
                method: 'POST',
                headers: {
                    "Content-Type": 'application/json'
                },
                body: JSON.stringify(userData)
            })
            .then(response => response.json())
            .then(data => {
                this.loading = false;
                
                if (data.success) {
                    this.success = data.message;
                    // Clear form
                    this.resetForm();
                    // Redirect to login after 2 seconds
                    setTimeout(() => {
                        this.$router.push('/login');
                    }, 2000);
                } else {
                    this.error = data.message;
                }
            })
            .catch(error => {
                this.loading = false;
                this.error = "Registration failed. Please try again.";
                console.error('Registration error:', error);
            });
        },
        
        validateForm: function() {
            // Check if passwords match
            if (this.formData.password !== this.formData.confirm_password) {
                this.error = "Passwords do not match";
                return false;
            }
            
            // Check password length
            if (this.formData.password.length < 6) {
                this.error = "Password must be at least 6 characters long";
                return false;
            }
            
            // Check email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(this.formData.email)) {
                this.error = "Please enter a valid email address";
                return false;
            }
            
            // Check phone number format (if provided)
            if (this.formData.phone && !/^\d{10}$/.test(this.formData.phone)) {
                this.error = "Please enter a valid 10-digit phone number";
                return false;
            }
            
            // Check pincode format (if provided)
            if (this.formData.pincode && !/^\d{6}$/.test(this.formData.pincode)) {
                this.error = "Please enter a valid 6-digit pincode";
                return false;
            }
            
            return true;
        },
        
        resetForm: function() {
            this.formData = {
                email: "",
                username: "",
                full_name: "",
                phone: "",
                address: "",
                pincode: "",
                password: "",
                confirm_password: ""
            };
        }
    }
}
