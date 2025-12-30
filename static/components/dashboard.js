// COMPLETE FIXED dashboard.js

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
              <li class="nav-item">
                <a class="nav-link"
                   href="#"
                   :class="{ 'active': currentView === 'home' }"
                   @click.prevent="navigate('home')">
                  Home
                </a>
              </li>
              <li class="nav-item">
                <a class="nav-link"
                   href="#"
                   :class="{ 'active': currentView === 'summary' }"
                   @click.prevent="navigate('summary')">
                  Summary
                </a>
              </li>
              <li class="nav-item">
                <a class="nav-link text-warning" href="#" @click.prevent="logout">
                  Logout
                </a>
              </li>
            </ul>
            <ul class="navbar-nav">
              <a class="nav-link btn btn-outline-light" href="#" @click.prevent="openProfileModal">
                <i class="fas fa-user-edit me-1"></i>Edit Profile
              </a>
            </ul>
          </div>
        </div>
      </nav>

      <div class="container mt-4">
        <!-- alerts -->
        <div v-if="error" class="alert alert-danger alert-dismissible fade show">
          <i class="fas fa-exclamation-triangle me-2"></i>{{ error }}
          <button type="button" class="btn-close" @click="error=null"></button>
        </div>
        <div v-if="success" class="alert alert-success alert-dismissible fade show">
          <i class="fas fa-check-circle me-2"></i>{{ success }}
          <button type="button" class="btn-close" @click="success=null"></button>
        </div>
        
        <!-- HOME VIEW -->
        <div v-if="currentView === 'home'">
          <div class="card shadow-sm mb-4">
            <div class="card-header bg-success text-white">
              <h5 class="mb-0"><i class="fas fa-parking me-2"></i>Available Parking Lots</h5>
            </div>
            <div class="card-body">
              <div v-if="loading && lots.length === 0" class="text-center p-4">
                <i class="fas fa-spinner fa-spin fa-2x"></i>
                <p class="mt-2">Loading parking lots...</p>
              </div>
              <div v-else-if="lots.length === 0" class="text-center p-4">
                <p class="text-muted">No parking lots available.</p>
              </div>
              <div v-else class="row">
                <div v-for="lot in lots" :key="lot.id" class="col-md-6 col-lg-4 mb-3">
                  <div class="card h-100" :class="{'border-success': lot.available > 0, 'border-secondary': lot.available === 0}">
                    <div class="card-body d-flex flex-column">
                      <h5 class="card-title text-primary">{{ lot.prime_location_name }}</h5>
                      <p class="card-text text-muted small flex-grow-1">
                        <i class="fas fa-map-marker-alt"></i> {{ lot.address }}, {{ lot.pin_code }}
                      </p>
                      <div class="d-flex justify-content-between align-items-center mb-3">
                        <span><i class="fas fa-rupee-sign"></i> <strong>₹{{ lot.price }}</strong> / hr</span>
                        <span class="badge"
                              :class="{ 'bg-success': lot.available > 0, 'bg-danger': lot.available === 0 }">
                          {{ lot.available }} / {{ lot.total_spots }} Available
                        </span>
                      </div>
                      <button class="btn btn-success w-100"
                              @click="reserve(lot.id)"
                              :disabled="lot.available === 0 || reservingLot === lot.id">
                        <span v-if="reservingLot === lot.id">
                          <i class="fas fa-spinner fa-spin"></i> Reserving...
                        </span>
                        <span v-else>
                          <i class="fas fa-car me-1"></i>Reserve a Spot
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- HISTORY -->
          <div class="card shadow-sm mb-4">
            <div class="card-header bg-info text-white d-flex justify-content-between align-items-center">
              <h5 class="mb-0"><i class="fas fa-history me-2"></i>Parking History</h5>
              <button class="btn btn-outline-light btn-sm" @click="exportCSV" :disabled="exportPolling">
                <span v-if="exportPolling"><i class="fas fa-spinner fa-spin me-1"></i>Exporting...</span>
                <span v-else><i class="fas fa-download me-1"></i>Export CSV</span>
              </button>
            </div>
            <div class="card-body">
              <!-- Export status -->
              <div v-if="exportError" class="alert alert-danger alert-dismissible fade show" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i>{{ exportError }}
                <button type="button" class="btn-close" @click="exportError=null"></button>
              </div>
              <div v-if="exportTaskId" class="alert alert-light border d-flex justify-content-between align-items-center" role="alert">
                <div>
                  <strong>CSV Export</strong>
                  <span v-if="exportReady" class="badge bg-success ms-2">Ready</span>
                  <span v-else class="badge bg-warning text-dark ms-2">In progress</span>
                  <small class="text-muted ms-2">Task: {{ exportTaskId.slice(0, 8) }}…</small>
                </div>
                <div>
                  <button v-if="exportReady" class="btn btn-success btn-sm" @click="downloadExportCSV">
                    <i class="fas fa-download me-1"></i>Download
                  </button>
                  <button v-else class="btn btn-outline-secondary btn-sm" @click="checkExportStatus" :disabled="exportPolling">
                    <i class="fas fa-sync-alt me-1"></i>Refresh
                  </button>
                </div>
              </div>

              <!-- active -->
              <div v-if="activeReservations.length > 0" class="mb-4">
                <h6 class="text-success mb-3">
                  <i class="fas fa-clock me-1"></i>Active Reservations
                </h6>
                <div v-for="res in activeReservations" :key="res.id" class="card border-success mb-2">
                  <div class="card-body row align-items-center">
                    <div class="col-md-8">
                      <p class="mb-0">
                        <strong>{{ getLotName(res.lot_id) }} (Spot {{ res.spot_name }})</strong><br>
                        <small class="text-muted">
                          <i class="fas fa-clock me-1"></i>
                          Started: {{ formatDateTime(res.parking_timestamp) }}
                          <span v-if="res.parking_timestamp">
                            | Duration: {{ formatDuration(res.parking_timestamp) }}
                          </span>
                        </small>
                      </p>
                    </div>
                    <div class="col-md-4 text-end">
                      <button class="btn btn-danger"
                              @click="release(res.id)"
                              :disabled="releaseLoading === res.id">
                        <span v-if="releaseLoading === res.id">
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
              
              <!-- past -->
              <div v-if="pastReservations.length > 0">
                <h6 class="text-secondary mb-3">
                  <i class="fas fa-history me-1"></i>Past Reservations
                </h6>
                <div class="table-responsive">
                  <table class="table table-striped">
                    <thead>
                      <tr>
                        <th>Location</th>
                        <th>Spot</th>
                        <th>Date & Time</th>
                        <th>Duration</th>
                        <th>Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="res in pastReservations" :key="res.id">
                        <td>{{ getLotName(res.lot_id) }}</td>
                        <td>{{ res.spot_name }}</td>
                        <td>{{ formatDateTime(res.parking_timestamp) }}</td>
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

        <!-- SUMMARY VIEW -->
        <div v-if="currentView === 'summary'">
          <div class="row mb-4">
            <div class="col-md-3 mb-3">
              <div class="card bg-primary text-white text-center p-3">
                <h3>{{ totalBookings }}</h3><p class="mb-0">Total Bookings</p>
              </div>
            </div>
            <div class="col-md-3 mb-3">
              <div class="card bg-success text-white text-center p-3">
                <h3>₹{{ totalSpent }}</h3><p class="mb-0">Total Spent</p>
              </div>
            </div>
            <div class="col-md-3 mb-3">
              <div class="card bg-warning text-white text-center p-3">
                <h3>{{ activeReservations.length }}</h3><p class="mb-0">Active Now</p>
              </div>
            </div>
            <div class="col-md-3 mb-3">
              <div class="card bg-info text-white text-center p-3">
                <h3>{{ favoriteLot }}</h3><p class="mb-0">Favorite Lot</p>
              </div>
            </div>
          </div>
          <div class="card shadow-sm">
            <div class="card-header bg-primary text-white">
              <h5 class="mb-0"><i class="fas fa-chart-pie me-2"></i>Usage by Location</h5>
            </div>
            <div class="card-body">
              <canvas id="usageChart" width="400" height="200"></canvas>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Edit Profile Modal -->
      <div v-if="showProfile" class="modal d-block" style="background-color: rgba(0,0,0,0.5)">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Edit Profile</h5>
              <button type="button" class="btn-close" @click="showProfile = false"></button>
            </div>
            <div class="modal-body">
              <div class="mb-3">
                <label class="form-label">Username</label>
                <input v-model="profileForm.username" class="form-control" required />
              </div>
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input v-model="profileForm.email" type="email" class="form-control" readonly />
              </div>
              <div class="mb-3">
                <label class="form-label">New Password (optional)</label>
                <input v-model="profileForm.password" type="password" class="form-control"
                       placeholder="Leave blank to keep current password" />
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="showProfile = false">Close</button>
              <button type="button" class="btn btn-primary" @click="updateProfile" :disabled="profileLoading">
                <span v-if="profileLoading"><i class="fas fa-spinner fa-spin"></i> Saving...</span>
                <span v-else>Save Changes</span>
              </button>
            </div>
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
      reservingLot: null,
      releaseLoading: null,
      profileLoading: false,
      currentView: 'home', 
      showProfile: false,
      profileForm: { username: "", email: "", password: "" }, 
      usageChart: null,

      // CSV export job state
      exportTaskId: null,
      exportPolling: false,
      exportReady: false,
      exportError: null,
      exportPollTimer: null,
    };
  },

  computed: {
    username() { return localStorage.getItem('username') || 'User'; },
    activeReservations() { 
      return this.history.filter(res => !res.leaving_timestamp); 
    },
    pastReservations() { 
      return this.history.filter(res => res.leaving_timestamp).slice(0, 10);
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
    },
    // keep view in sync if hash changes manually
    $route() {
      this.syncViewFromRoute();
    }
  },

  methods: {
    // ---------- ROUTING / URL ----------
    navigate(view) {
      this.currentView = view;
      const target = (view === 'summary') ? '/user/summary' : '/user';
      if (this.$route.path !== target) {
        this.$router.push(target).catch(err => {
          if (err && err.name !== 'NavigationDuplicated') {
            console.error(err);
          }
        });
      }
    },

    syncViewFromRoute() {
      const path = this.$route.path || '/user';
      if (path.startsWith('/user/summary')) {
        this.currentView = 'summary';
      } else {
        this.currentView = 'home';
      }
    },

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
      if (this.$route.path !== '/') {
        this.$router.push('/').catch(err => {
          if (err && err.name !== 'NavigationDuplicated') {
            console.error('Navigation error:', err);
          }
        });
      } else {
        window.location.reload();
      }
    },
    
    getLotName(lot_id) { 
      const lot = this.lots.find(l => l.id === lot_id);
      return lot ? lot.prime_location_name : `Lot ${lot_id}`; 
    },

    // ---------- TIME HELPERS (IST) ----------
    // full date + time in IST
    formatDateTime(dateStr) {
      if (!dateStr) return 'N/A';
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata'
      }).format(d);
    },

    formatDate(dateStr) {
      if (!dateStr) return 'N/A';
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'Asia/Kolkata'
      }).format(d);
    },
    
    formatDuration(startStr, endStr = null) {
      if (!startStr) return 'N/A';
      const startTime = new Date(startStr);
      const endTime = endStr ? new Date(endStr) : new Date();
      let diffMs = endTime - startTime;
      if (diffMs < 0) diffMs = 0;

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      if (hours > 0) return `${hours}h ${minutes}m`;
      return `${minutes}m`;
    },
    
    // ---------- API CALLS ----------
    async fetchLots() {
      this.loading = true;
      try {
        const res = await fetch("/api/user/parking-lots", { headers: this.getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          this.lots = [];
          this.$nextTick(() => { this.lots = data; });
        } else if (res.status === 401) {
          this.logout();
        } else {
          const errorData = await res.json().catch(() => ({}));
          this.error = errorData.error || `Failed to load parking lots (${res.status})`;
        }
      } catch (e) { 
        console.error("Error fetching lots:", e);
        this.error = "Network error while loading parking lots."; 
      } finally {
        this.loading = false;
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
      this.reservingLot = lotId;
      this.error = null; 
      this.success = null;
      
      try {
        const res = await fetch(`/api/user/reserve/${lotId}`, { 
          method: "POST", 
          headers: this.getAuthHeaders() 
        });
        const data = await res.json();
        if (res.ok) {
          this.success = data.message || "Spot reserved successfully!";
          await this.fetchLots(); 
          await this.fetchHistory();
          setTimeout(() => { this.success = null; }, 3000);
        } else {
          this.error = data.error || `Failed to reserve spot (${res.status})`;
        }
      } catch (error) { 
        console.error("Error in reserve:", error);
        this.error = "Network error occurred while reserving spot."; 
      } finally { 
        this.reservingLot = null;
      }
    },
    
    async release(reservationId) {
      if (!confirm('Are you sure you want to release this parking spot?')) return;
      
      this.releaseLoading = reservationId;
      this.error = null; 
      this.success = null;
      
      try {
        const res = await fetch(`/api/user/release/${reservationId}`, { 
          method: "POST", 
          headers: this.getAuthHeaders()
        });
        const data = await res.json();
        if (res.ok) {
          this.success = data.message || "Spot released successfully!";
          await this.fetchLots(); 
          await this.fetchHistory();
          setTimeout(() => { this.success = null; }, 3000);
        } else {
          this.error = data.error || `Failed to release spot (${res.status})`;
        }
      } catch (error) { 
        console.error("Network error in release:", error);
        this.error = "Network error occurred while releasing spot."; 
      } finally { 
        this.releaseLoading = null;
      }
    },
    
    openProfileModal() {
      this.profileForm = {
        username: localStorage.getItem('username') || '',
        email: localStorage.getItem('email') || this.profileForm.email,
        password: ''
      };
      this.showProfile = true;
      this.error = null;
      this.success = null;
    },
    
    async updateProfile() {
      if (!this.profileForm.username.trim()) {
        this.error = "Username cannot be empty";
        return;
      }
      
      this.profileLoading = true;
      this.error = null;
      this.success = null;
      
      try {
        const updateData = {
          username: this.profileForm.username.trim()
        };
        if (this.profileForm.password && this.profileForm.password.trim()) {
          updateData.password = this.profileForm.password;
        }
        
        const res = await fetch("/api/user/profile", {
          method: "PUT",
          headers: this.getAuthHeaders(),
          body: JSON.stringify(updateData)
        });
        
        const data = await res.json();
        
        if (res.ok) {
          localStorage.setItem('username', updateData.username);
          this.success = "Profile updated successfully!";
          this.showProfile = false;
          setTimeout(() => { this.success = null; }, 3000);
        } else {
          this.error = data.error || "Failed to update profile";
        }
      } catch (error) {
        console.error("Error updating profile:", error);
        this.error = "Network error occurred while updating profile.";
      } finally {
        this.profileLoading = false;
      }
    },
    
    async exportCSV() {
      try {
        this.exportError = null;
        this.exportReady = false;
        this.exportTaskId = null;

        const res = await fetch("/api/jobs/export-csv", { 
          method: "POST", 
          headers: this.getAuthHeaders() 
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.task_id) {
          this.exportError = data.error || "Failed to start CSV export.";
          return;
        }

        this.exportTaskId = data.task_id;
        this.success = "CSV export started. It will be ready shortly.";
        setTimeout(() => { this.success = null; }, 2500);

        this.startExportPolling();
      } catch (e) { 
        this.exportError = "Network error occurred during export."; 
      }
    },

    startExportPolling() {
      if (!this.exportTaskId) return;
      if (this.exportPollTimer) {
        clearInterval(this.exportPollTimer);
        this.exportPollTimer = null;
      }
      this.exportPolling = true;
      // Check immediately, then poll
      this.checkExportStatus();
      this.exportPollTimer = setInterval(() => {
        this.checkExportStatus();
      }, 2000);
    },

    stopExportPolling() {
      this.exportPolling = false;
      if (this.exportPollTimer) {
        clearInterval(this.exportPollTimer);
        this.exportPollTimer = null;
      }
    },

    async checkExportStatus() {
      if (!this.exportTaskId) return;
      try {
        const res = await fetch(`/api/jobs/status/${this.exportTaskId}`, { headers: this.getAuthHeaders() });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          // keep polling but surface an error
          this.exportError = data.error || "Failed to fetch export status.";
          return;
        }

        // When ready and successful, enable download
        if (data.ready && data.state === 'SUCCESS') {
          this.exportReady = true;
          this.stopExportPolling();
          return;
        }

        // Failure states
        if (data.ready && data.state && data.state !== 'SUCCESS') {
          this.exportError = `Export failed (${data.state}).`;
          this.stopExportPolling();
        }
      } catch (e) {
        // transient network issue; keep polling
        this.exportError = "Network error while checking export status.";
      }
    },

    async downloadExportCSV() {
      if (!this.exportTaskId) return;
      try {
        const token = localStorage.getItem('access_token');
        if (!token) {
          this.logout();
          return;
        }

        const res = await fetch(`/api/jobs/download/${this.exportTaskId}`, {
          headers: { "Authorization": `Bearer ${token}` }
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          this.exportError = data.error || "Download failed.";
          return;
        }

        const blob = await res.blob();

        // Try to derive filename from Content-Disposition
        let filename = 'parking_history.csv';
        const cd = res.headers.get('content-disposition');
        if (cd) {
          const m = cd.match(/filename\s*=\s*"?([^";]+)"?/i);
          if (m && m[1]) filename = m[1];
        }

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } catch (e) {
        this.exportError = "Network error during download.";
      }
    },
    
    async renderUsageChart() {
      try {
        const res = await fetch("/api/user/analytics", { headers: this.getAuthHeaders() });
        if (!res.ok) {
          console.error("Failed to fetch analytics");
          return;
        }
        const data = await res.json();
        
        if (this.usageChart) {
          this.usageChart.destroy();
          this.usageChart = null;
        }
        
        const ctx = document.getElementById("usageChart")?.getContext('2d');
        if (ctx && data.usage && data.usage.length > 0 && data.usage.some(val => val > 0)) {
          this.usageChart = new Chart(ctx, {
            type: "doughnut", 
            data: { 
              labels: data.lots, 
              datasets: [{ 
                data: data.usage, 
                backgroundColor: ["#007bff", "#28a745", "#ffc107", "#dc3545", "#17a2b8", "#6610f2", "#e83e8c"] 
              }] 
            },
            options: { 
              responsive: true, 
              plugins: { 
                legend: { position: 'bottom' },
                title: { display: true, text: 'Parking Usage by Location' }
              } 
            }
          });
        } else if (ctx) {
          ctx.font = "16px Arial";
          ctx.fillStyle = "#6c757d";
          ctx.textAlign = "center";
          ctx.fillText("No usage data available yet", ctx.canvas.width / 2, ctx.canvas.height / 2);
        }
      } catch (e) { 
        console.error('Error rendering usage chart:', e); 
      }
    }
  },
  
  async mounted() {
    const token = localStorage.getItem('access_token');
    if (!token) {
      this.logout();
      return; 
    }

    this.profileForm.email = localStorage.getItem('email') || '';
    this.profileForm.username = localStorage.getItem('username') || '';
    
    await this.fetchLots();
    await this.fetchHistory();

    // sync initial view from URL so /#/user or /#/user/summary works
    this.syncViewFromRoute();
  }
  ,

  beforeDestroy() {
    if (this.exportPollTimer) {
      clearInterval(this.exportPollTimer);
      this.exportPollTimer = null;
    }
  }
};
