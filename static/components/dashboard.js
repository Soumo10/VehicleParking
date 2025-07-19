const DashboardComponent = {
    template: `
        <div class="container mt-4">
            <div class="row">
                <div class="col-12">
                    <h2>User Dashboard</h2>
                    <p>Welcome back, {{ store.user?.username }}!</p>
                </div>
            </div>
            
            <!-- Stats Cards -->
            <div class="row mb-4">
                <div class="col-md-3">
                    <div class="card bg-primary text-white">
                        <div class="card-body">
                            <h5>Active Reservations</h5>
                            <h3>{{ stats.activeReservations }}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-success text-white">
                        <div class="card-body">
                            <h5>Total Bookings</h5>
                            <h3>{{ stats.totalBookings }}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-info text-white">
                        <div class="card-body">
                            <h5>Total Spent</h5>
                            <h3>\${{ stats.totalSpent.toFixed(2) }}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-warning text-white">
                        <div class="card-body">
                            <h5>Available Lots</h5>
                            <h3>{{ parkingLots.length }}</h3>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Available Parking Lots -->
            <div class="row">
                <div class="col-md-8">
                    <div class="card">
                        <div class="card-header">
                            <h5>Available Parking Lots</h5>
                        </div>
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-6 mb-3" v-for="lot in parkingLots" :key="lot.id">
                                    <div class="card">
                                        <div class="card-body">
                                            <h6 class="card-title">{{ lot.prime_location_name }}</h6>
                                            <p class="card-text">
                                                <small>{{ lot.address }}</small><br>
                                                <strong>Price:</strong> \${{ lot.price_per_hour }}/hour<br>
                                                <strong>Available:</strong> {{ lot.available_spots }}/{{ lot.number_of_spots }}
                                            </p>
                                            <button 
                                                class="btn btn-primary btn-sm" 
                                                @click="bookSpot(lot.id)"
                                                :disabled="lot.available_spots === 0"
                                            >
                                                {{ lot.available_spots === 0 ? 'Full' : 'Book Now' }}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- User Actions -->
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-header">
                            <h5>Quick Actions</h5>
                        </div>
                        <div class="card-body">
                            <button class="btn btn-outline-primary w-100 mb-2" @click="exportCSV">
                                <i class="fas fa-download"></i> Export My Data
                            </button>
                            <button class="btn btn-outline-info w-100" @click="loadReservations">
                                <i class="fas fa-refresh"></i> Refresh
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Active Reservations -->
            <div class="row mt-4">
                <div class="col-12">
                    <div class="card">
                        <div class="card-header">
                            <h5>My Reservations</h5>
                        </div>
                        <div class="card-body">
                            <div class="table-responsive">
                                <table class="table table-striped">
                                    <thead>
                                        <tr>
                                            <th>Lot</th>
                                            <th>Spot</th>
                                            <th>Start Time</th>
                                            <th>End Time</th>
                                            <th>Duration</th>
                                            <th>Cost</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-for="reservation in reservations" :key="reservation.id">
                                            <td>{{ getLotName(reservation.spot_id) }}</td>
                                            <td>{{ reservation.spot_id }}</td>
                                            <td>{{ formatDate(reservation.parking_timestamp) }}</td>
                                            <td>{{ reservation.leaving_timestamp ? formatDate(reservation.leaving_timestamp) : 'Active' }}</td>
                                            <td>{{ reservation.duration_hours }}h</td>
                                            <td>\${{ reservation.parking_cost.toFixed(2) }}</td>
                                            <td>
                                                <span :class="getStatusClass(reservation.status)">
                                                    {{ reservation.status }}
                                                </span>
                                            </td>
                                            <td>
                                                <button 
                                                    v-if="reservation.status === 'active'"
                                                    class="btn btn-sm btn-danger"
                                                    @click="releaseSpot(reservation.id)"
                                                >
                                                    Release
                                                </button>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    data() {
        return {
            parkingLots: [],
            reservations: [],
            stats: {
                activeReservations: 0,
                totalBookings: 0,
                totalSpent: 0
            }
        };
    },
    inject: ['store'],
    mounted() {
        this.loadData();
    },
    methods: {
        async loadData() {
            await Promise.all([
                this.loadParkingLots(),
                this.loadReservations(),
                this.calculateStats()
            ]);
        },
        
        async loadParkingLots() {
            try {
                const response = await axios.get('/parking-lots');
                this.parkingLots = response.data.parking_lots;
            } catch (error) {
                console.error('Error loading parking lots:', error);
            }
        },
        
        async loadReservations() {
            try {
                const response = await axios.get('/reservations/user');
                this.reservations = response.data.reservations;
            } catch (error) {
                console.error('Error loading reservations:', error);
            }
        },
        
        async calculateStats() {
            this.stats.activeReservations = this.reservations.filter(r => r.status === 'active').length;
            this.stats.totalBookings = this.reservations.length;
            this.stats.totalSpent = this.reservations.reduce((sum, r) => sum + r.parking_cost, 0);
        },
        
        async bookSpot(lotId) {
            try {
                const response = await axios.post('/reservations', { lot_id: lotId });
                
                if (response.data.success) {
                    this.showAlert('Parking spot booked successfully!', 'success');
                    this.loadData();
                } else {
                    this.showAlert(response.data.message, 'error');
                }
            } catch (error) {
                this.showAlert(error.response?.data?.message || 'Booking failed', 'error');
            }
        },
        
        async releaseSpot(reservationId) {
            try {
                const response = await axios.put(`/reservations/${reservationId}/release`);
                
                if (response.data.success) {
                    this.showAlert(`Spot released! Cost: $${response.data.cost}`, 'success');
                    this.loadData();
                } else {
                    this.showAlert(response.data.message, 'error');
                }
            } catch (error) {
                this.showAlert(error.response?.data?.message || 'Release failed', 'error');
            }
        },
        
        async exportCSV() {
            try {
                const response = await axios.post('/export/csv');
                
                if (response.data.success) {
                    this.showAlert('CSV export started! You will be notified when ready.', 'info');
                } else {
                    this.showAlert(response.data.message, 'error');
                }
            } catch (error) {
                this.showAlert('Export failed', 'error');
            }
        },
        
        getLotName(spotId) {
            // In a real app, you'd need to fetch spot details
            return `Spot ${spotId}`;
        },
        
        formatDate(dateString) {
            return new Date(dateString).toLocaleString();
        },
        
        getStatusClass(status) {
            const classes = {
                'active': 'badge bg-success',
                'completed': 'badge bg-secondary',
                'cancelled': 'badge bg-danger'
            };
            return classes[status] || 'badge bg-secondary';
        },
        
        showAlert(message, type) {
            // Simple alert implementation
            const alertClass = type === 'error' ? 'alert-danger' : 
                             type === 'success' ? 'alert-success' : 'alert-info';
            
            const alertDiv = document.createElement('div');
            alertDiv.className = `alert ${alertClass} alert-dismissible fade show`;
            alertDiv.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            
            document.querySelector('.container').insertBefore(alertDiv, document.querySelector('.container').firstChild);
            
            setTimeout(() => {
                alertDiv.remove();
            }, 5000);
        }
    }
};
