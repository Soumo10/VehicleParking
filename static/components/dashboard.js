window.UserComponent = {
  template: `
    <div>
      <nav class="navbar navbar-expand-lg navbar-dark bg-primary">
        <div class="container-fluid">
          <span class="navbar-brand">Welcome, {{ username }}</span>
           <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#userNav">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="userNav">
            <ul class="navbar-nav mx-auto">
              <li class="nav-item"><a class="nav-link" href="#" :class="{'active': currentView === 'home'}" @click="currentView = 'home'">Home</a></li>
              <li class="nav-item"><a class="nav-link" href="#" :class="{'active': currentView === 'summary'}" @click="currentView = 'summary'">Summary</a></li>
              <li class="nav-item"><a class="nav-link text-warning" href="#" @click="logout">Logout</a></li>
            </ul>
            <ul class="navbar-nav">
              <a class="nav-link btn btn-outline-light" href="#" @click.prevent="showProfile = true"><i class="fas fa-user-edit me-1"></i>Edit Profile</a>
            </ul>
          </div>
        </div>
      </nav>

      <div class="container mt-4">
        <div v-if="error" class="alert alert-danger alert-dismissible fade show"><i class="fas fa-exclamation-triangle me-2"></i>{{ error }}<button type="button" class="btn-close" @click="error=null"></button></div>
        <div v-if="success" class="alert alert-success alert-dismissible fade show"><i class="fas fa-check-circle me-2"></i>{{ success }}<button type="button" class="btn-close" @click="success=null"></button></div>
        
        <div v-if="currentView === 'home'">
          <div class="card shadow-sm mb-4">
            <div class="card-header bg-success text-white"><h5 class="mb-0"><i class="fas fa-parking me-2"></i>Available Parking Lots</h5></div>
            <div class="card-body">
              <div v-if="lots.length === 0" class="text-center p-4"><p class="text-muted">No parking lots available.</p></div>
              <div class="row">
                <div v-for="lot in lots" :key="lot.id" class="col-md-6 col-lg-4 mb-3">
                  <div class="card h-100" :class="{'border-success': lot.available > 0, 'border-secondary': lot.available === 0}">
                    <div class="card-body d-flex flex-column">
                      <h5 class="card-title text-primary">{{ lot.prime_location_name }}</h5>
                      <p class="card-text text-muted small flex-grow-1"><i class="fas fa-map-marker-alt"></i> {{ lot.address }}, {{ lot.pin_code }}</p>
                      <div class="d-flex justify-content-between align-items-center mb-3">
                        <span><i class="fas fa-rupee-sign"></i> <strong>{{ lot.price }}</strong> / hr</span>
                        <span class="badge" :class="{'bg-success': lot.available > 0, 'bg-danger': lot.available === 0}">{{ lot.available }} / {{ lot.total_spots }} Available</span>
                      </div>
                      <button class="btn btn-success w-100" @click="reserve(lot.id)" :disabled="lot.available === 0 || loading">
                          <span v-if="loading"><i class="fas fa-spinner fa-spin"></i> Reserving...</span>
                          <span v-else>Reserve a Spot</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card shadow-sm mb-4">
            <div class="card-header bg-info text-white d-flex justify-content-between align-items-center">
              <h5 class="mb-0"><i class="fas fa-history me-2"></i>Parking History</h5>
              <button class="btn btn-outline-light btn-sm" @click="exportCSV"><i class="fas fa-download me-1"></i>Export CSV</button>
            </div>
            <div class="card-body">
              <div v-if="activeReservations.length > 0" class="mb-4">
                <h6 class="text-success mb-3"><i class="fas fa-clock me-1"></i>Active Reservations</h6>
                <div v-for="res in activeReservations" :key="res.id" class="card border-success mb-2">
                  <div class="card-body row align-items-center">
                    <div class="col-md-8">
                      <p class="mb-0">
                        <strong>{{ getLotName(res.lot_id) }} (Spot {{ res.spot_name }})</strong><br>
                        <small class="text-muted">
                          <i class="fas fa-clock me-1"></i>Started: {{ formatTime(res.parking_timestamp) }}
                          <span v-if="res.parking_timestamp"> | Duration: {{ formatDuration(res.parking_timestamp) }}</span>
                        </small>
                      </p>
                    </div>
                    <div class="col-md-4 text-end">
                      <button class="btn btn-danger" @click="release(res.id)" :disabled="loading || releaseLoading === res.id">
                        <span v-if="loading && releaseLoading === res.id">
                          <i class="fas fa-spinner fa-spin"></i> Releasing...
                        </span>
                        <span v-else>
                          <i class="fas fa-sign-out-alt me-1"></i>Release
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              
              <div v-if="history.length > 0">
                <h6 class="text-secondary mb-3"><i class="fas fa-history me-1"></i>Past Reservations</h6>
                <div class="table-responsive">
                  <table class="table table-striped">
                    <thead>
                      <tr>
                        <th>Location</th>
                        <th>Spot</th>
                        <th>Date</th>
                        <th>Duration</th>
                        <th>Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="res in pastReservations" :key="res.id">
                        <td>{{ getLotName(res.lot_id) }}</td>
                        <td>{{ res.spot_name }}</td>
                        <td>{{ formatDate(res.parking_timestamp) }}</td>
                        <td>{{ formatDuration(res.parking_timestamp, res.leaving_timestamp) }}</td>
                        <td>₹{{ res.parking_cost ? res.parking_cost.toFixed(2) : '0.00' }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div v-if="history.length === 0" class="text-center text-muted py-4">
                <p>No parking history found.</p>
              </div>
            </div>
          </div>
        </div>

        <div v-if="currentView === 'summary'">
          <div class="row mb-4">
            <div class="col-md-3 mb-3"><div class="card bg-primary text-white text-center p-2"><h3>{{ totalBookings }}</h3><p>Total Bookings</p></div></div>
            <div class="col-md-3 mb-3"><div class="card bg-success text-white text-center p-2"><h3>₹{{ totalSpent }}</h3><p>Total Spent</p></div></div>
            <div class="col-md-3 mb-3"><div class="card bg-warning text-white text-center p-2"><h3>{{ activeReservations.length }}</h3><p>Active Now</p></div></div>
            <div class="col-md-3 mb-3"><div class="card bg-info text-white text-center p-2"><h3>{{ favoriteLot }}</h3><p>Favorite Lot</p></div></div>
          </div>
          <div class="card shadow-sm"><div class="card-body"><canvas id="usageChart" width="400" height="200"></canvas></div></div>
        </div>
      </div>
      
      <div v-if="showProfile" class="modal d-block" style="background-color: rgba(0,0,0,0.5)">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header"><h5 class="modal-title">Edit Profile</h5><button type="button" class="btn-close" @click="showProfile = false"></button></div>
            <div class="modal-body">
              <div class="mb-3"><label>Username</label><input v-model="profileForm.username" class="form-control" /></div>
              <div class="mb-3"><label>Email</label><input v-model="profileForm.email" type="email" class="form-control" readonly /></div>
              <div class="mb-3"><label>New Password (optional)</label><input v-model="profileForm.password" type="password" class="form-control" /></div>
            </div>
            <div class="modal-footer"><button type="button" class="btn btn-secondary" @click="showProfile = false">Close</button><button type="button" class="btn btn-primary">Save Changes</button></div>
          </div>
        </div>
      </div>
    </div>
  `,
  data() {
    return {
      lots: [], 
      history: [], 
      error: null, 
      success: null, 
      loading: false,
      releaseLoading: null, // Track which specific reservation is being released
      currentView: 'home', 
      showProfile: false,
      profileForm: { username: "", email: "", password: "" }, 
      usageChart: null,
    };
  },
  computed: {
    username() { return localStorage.getItem('username') || 'User'; },
    activeReservations() { 
      return this.history.filter(res => !res.leaving_timestamp); 
    },
    pastReservations() { 
      return this.history.filter(res => res.leaving_timestamp).slice(0, 10); // Show last 10 past reservations
    },
    totalBookings() { return this.history.length; },
    totalSpent() { 
      return this.history.reduce((sum, res) => sum + (res.parking_cost || 0), 0).toFixed(2); 
    },
    favoriteLot() {
      if (this.history.length === 0) return 'N/A';
      const counts = this.history.reduce((acc, res) => { 
        acc[res.lot_id] = (acc[res.lot_id] || 0) + 1; 
        return acc; 
      }, {});
      const mostUsed = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
      return this.getLotName(parseInt(mostUsed));
    }
  },
  watch: {
    currentView(newView) {
      if (newView === 'summary') {
        this.$nextTick(() => this.renderUsageChart());
      }
    }
  },
  methods: {
    getAuthHeaders() { 
      const token = localStorage.getItem('access_token');
      if (!token) {
        this.logout();
        return {};
      }
      return { 
        "Content-Type": "application/json", 
        "Authorization": `Bearer ${token}` 
      }; 
    },
    
    logout() {
      localStorage.clear();
      this.$emit('navigate', 'Home');
    }, 
    
    getLotName(lot_id) { 
      const lot = this.lots.find(l => l.id === lot_id);
      return lot ? lot.prime_location_name : `Lot ${lot_id}`; 
    },
    
    formatTime(dateStr) { 
      if (!dateStr) return 'N/A';
      return new Date(dateStr).toLocaleTimeString(); 
    },
    
    formatDate(dateStr) {
      if (!dateStr) return 'N/A';
      return new Date(dateStr).toLocaleDateString();
    },
    
    formatDuration(startStr, endStr = null) {
      if (!startStr) return 'N/A';
      
      const startTime = new Date(startStr);
      const endTime = endStr ? new Date(endStr) : new Date();
      const diffMs = endTime - startTime;
      
      if (diffMs < 0) return '0m';
      
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      
      if (hours > 0) {
        return `${hours}h ${minutes}m`;
      } else {
        return `${minutes}m`;
      }
    },
    
    async fetchLots() {
      try {
        const res = await fetch("/api/user/parking-lots", { headers: this.getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          console.log("[DEBUG] Fetched lots data:", data);
          this.lots = data;
          
          if (this.lots.length === 0) {
            console.log("[DEBUG] No lots returned from API");
          }
        } else if (res.status === 401) {
          this.logout();
        } else {
          const errorData = await res.json().catch(() => ({}));
          this.error = errorData.error || `Failed to load parking lots (${res.status})`;
        }
      } catch (e) { 
        console.error("Error fetching lots:", e);
        this.error = "Network error while loading parking lots."; 
      }
    },
    
    async fetchHistory() {
      try {
        const res = await fetch("/api/user/history", { headers: this.getAuthHeaders() });
        if (res.ok) {
          this.history = await res.json();
        } else if (res.status === 401) {
          this.logout();
        } else {
          this.error = "Failed to load parking history.";
        }
      } catch (e) { 
        console.error("Error fetching history:", e);
        this.error = "Network error while loading history."; 
      }
    },
    
    async reserve(lotId) {
      this.loading = true; 
      this.error = null; 
      this.success = null;
      
      try {
        const res = await fetch(`/api/user/reserve/${lotId}`, { 
          method: "POST", 
          headers: this.getAuthHeaders() 
        });
        
        if (!res.ok) {
          const data = await res.json();
          this.error = data.error || `Failed to reserve spot (${res.status})`;
          return;
        }
        
        const data = await res.json();
        this.success = data.message;
        await this.fetchLots(); 
        await this.fetchHistory();
      } catch (error) { 
        console.error("Error in reserve:", error);
        this.error = "Network error occurred while reserving spot."; 
      } finally { 
        this.loading = false; 
      }
    },
    
    async release(reservationId) {
      if (!confirm('Are you sure you want to release this parking spot?')) return;
      
      console.log(`[DEBUG] Starting release for reservation ID: ${reservationId}`);
      
      this.releaseLoading = reservationId;
      this.error = null; 
      this.success = null;
      
      try {
        const headers = this.getAuthHeaders();
        console.log(`[DEBUG] Making request to /api/user/release/${reservationId}`);
        console.log(`[DEBUG] Headers:`, headers);
        
        const res = await fetch(`/api/user/release/${reservationId}`, { 
          method: "POST", 
          headers: headers
        });
        
        console.log(`[DEBUG] Response status: ${res.status}`);
        
        if (!res.ok) {
          const data = await res.json().catch(() => ({ error: 'Unknown error occurred' }));
          console.error(`[DEBUG] Error response:`, data);
          this.error = data.error || `Failed to release spot (${res.status})`;
          return;
        }
        
        const data = await res.json();
        console.log(`[DEBUG] Success response:`, data);
        
        this.success = data.message;
        await this.fetchLots(); 
        await this.fetchHistory();
        
      } catch (error) { 
        console.error("[DEBUG] Network error in release:", error);
        this.error = "Network error occurred while releasing spot."; 
      } finally { 
        console.log(`[DEBUG] Release operation completed`);
        this.releaseLoading = null;
      }
    },
    
    async exportCSV() {
      try {
        const res = await fetch("/api/jobs/export-csv", { 
          method: "POST", 
          headers: this.getAuthHeaders() 
        });
        if (res.ok) {
          this.success = "CSV export started. You'll be notified when it's ready for download.";
        } else {
          this.error = "Failed to start CSV export.";
        }
      } catch (e) { 
        this.error = "Network error occurred during export."; 
      }
    },
    
    async renderUsageChart() {
      try {
        const res = await fetch("/api/user/analytics", { headers: this.getAuthHeaders() });
        if (!res.ok) return;
        
        const data = await res.json();
        if (this.usageChart) this.usageChart.destroy();
        
        const ctx = document.getElementById("usageChart")?.getContext('2d');
        if (ctx && data.usage.some(val => val > 0)) {
          this.usageChart = new Chart(ctx, {
            type: "doughnut", 
            data: { 
              labels: data.lots, 
              datasets: [{ 
                data: data.usage, 
                backgroundColor: ["#007bff", "#28a745", "#ffc107", "#dc3545", "#17a2b8"] 
              }] 
            },
            options: { 
              responsive: true, 
              plugins: { 
                legend: { position: 'bottom' },
                title: { 
                  display: true, 
                  text: 'Parking Usage by Location' 
                }
              } 
            }
          });
        }
      } catch (e) { 
        console.error('Error rendering usage chart:', e); 
      }
    }
  },
  
  async mounted() {
    console.log("[DEBUG] UserComponent mounted");
    
    // Check authentication
    const token = localStorage.getItem('access_token');
    if (!token) { 
      console.log("[DEBUG] No access token found, logging out");
      this.logout(); 
      return; 
    }
    
    console.log("[DEBUG] Token found, fetching data");
    await this.fetchLots();
    await this.fetchHistory();
    
    console.log(`[DEBUG] Data loaded - Lots: ${this.lots.length}, History: ${this.history.length}`);
  },
};