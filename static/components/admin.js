window.AdminComponent = {
  template: `
    <div>
      <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
        <div class="container-fluid">
          <span class="navbar-brand">Welcome, {{ username }}</span>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#adminNav">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="adminNav">
            <ul class="navbar-nav mx-auto">
              <li class="nav-item">
                <a class="nav-link" href="#" :class="{ 'active': currentView === 'lots' }" @click.prevent="setView('lots')">Home</a>
              </li>
              <li class="nav-item">
                <a class="nav-link" href="#" :class="{ 'active': currentView === 'users' }" @click.prevent="setView('users')">Users</a>
              </li>
              <li class="nav-item">
                <a class="nav-link" href="#" :class="{ 'active': currentView === 'search' }" @click.prevent="setView('search')">Search</a>
              </li>
              <li class="nav-item">
                <a class="nav-link" href="#" :class="{ 'active': currentView === 'summary' }" @click.prevent="setView('summary')">Summary</a>
              </li>
              <li class="nav-item">
                <a class="nav-link text-danger" href="#" @click.prevent="logout">Logout</a>
              </li>
            </ul>
            <ul class="navbar-nav">
                <a class="nav-link btn btn-outline-light" href="#" @click.prevent="showProfileModal = true">
                    <i class="fas fa-user-edit me-1"></i>Edit Profile
                </a>
            </ul>
          </div>
        </div>
      </nav>

      <div class="container mt-4">
        <div v-if="error" class="alert alert-danger alert-dismissible fade show" role="alert">
          {{ error }}
          <button type="button" class="btn-close" @click="error = null"></button>
        </div>
        <div v-if="success" class="alert alert-success alert-dismissible fade show" role="alert">
          {{ success }}
          <button type="button" class="btn-close" @click="success = null"></button>
        </div>

        <div v-if="currentView === 'lots'">
            <div class="card shadow-sm mb-4">
                <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                    <h5 class="mb-0"><i class="fas fa-parking me-2"></i>Parking Lots</h5>
                    <button class="btn btn-outline-light" @click="showAddForm = !showAddForm">
                      <i :class="showAddForm ? 'fas fa-minus me-1' : 'fas fa-plus me-1'"></i> 
                      {{ showAddForm ? 'Cancel' : 'Add Lot' }}
                    </button>
                </div>
                <div class="card-body">
                    <div v-if="showAddForm" class="card border-success mb-4">
                        <div class="card-body">
                            <form @submit.prevent="createLot">
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label">Location Name *</label>
                                        <input v-model.trim="form.prime_location_name" class="form-control" required />
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label">Pin Code *</label>
                                        <input v-model.trim="form.pin_code" class="form-control" pattern="[0-9]{6}" title="Pin code must be 6 digits" required />
                                    </div>
                                    <div class="col-12 mb-3">
                                        <label class="form-label">Address *</label>
                                        <textarea v-model.trim="form.address" class="form-control" rows="2" required></textarea>
                                    </div>
                                    <div class="col-md-4 mb-3">
                                        <label class="form-label">Price/Hour (₹) *</label>
                                        <input v-model.number="form.price" type="number" step="0.01" min="1" class="form-control" required />
                                    </div>
                                    <div class="col-md-4 mb-3">
                                        <label class="form-label">Rows *</label>
                                        <input v-model.number="form.rows" type="number" min="1" max="10" class="form-control" required />
                                        <div class="form-text">Maximum 10 rows</div>
                                    </div>
                                    <div class="col-md-4 mb-3">
                                        <label class="form-label">Columns *</label>
                                        <input v-model.number="form.cols" type="number" min="1" max="26" class="form-control" required />
                                        <div class="form-text">Maximum 26 columns (A-Z)</div>
                                    </div>
                                </div>
                                <div class="alert alert-info">
                                    <i class="fas fa-info-circle me-1"></i>
                                    Total spots: {{ (form.rows && form.cols) ? form.rows * form.cols : 0 }}
                                    <br>Spot naming: Row numbers (1,2,3...) + Column letters (A,B,C...)
                                </div>
                                <div class="text-end">
                                    <button type="submit" class="btn btn-success" :disabled="loading">
                                        <span v-if="loading"><i class="fas fa-spinner fa-spin"></i> Creating...</span>
                                        <span v-else><i class="fas fa-plus"></i> Create Lot</span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                    
                    <div v-if="lots.length === 0" class="text-center text-muted py-4">
                        <p>No parking lots created yet. Click "Add Lot" to begin.</p>
                    </div>
                    
                    <div v-for="lot in lots" :key="lot.id" class="card bg-light mb-3">
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-8">
                                    <h5 class="text-primary fw-bold">{{ lot.prime_location_name }}</h5>
                                    <p class="text-muted mb-1">
                                        <i class="fas fa-map-marker-alt me-1"></i>{{ lot.address }}, {{lot.pin_code}}
                                    </p>
                                    <p class="text-muted mb-2">
                                        <i class="fas fa-rupee-sign me-1"></i>₹{{ lot.price }}/hour | 
                                        <i class="fas fa-th me-1"></i>{{ lot.rows }}×{{ lot.cols }} Layout ({{ lot.number_of_spots }} spots)
                                    </p>
                                    <div class="d-flex gap-2">
                                        <button class="btn btn-info btn-sm" @click="viewSpotMatrix(lot.id)">
                                            <i class="fas fa-eye me-1"></i>View Spots
                                        </button>
                                        <button class="btn btn-outline-primary btn-sm" @click="editLot(lot)">
                                            <i class="fas fa-edit me-1"></i>Edit
                                        </button>
                                        <button class="btn btn-outline-danger btn-sm" @click="deleteLot(lot.id)">
                                            <i class="fas fa-trash me-1"></i>Delete
                                        </button>
                                    </div>
                                </div>
                                <div class="col-md-4 text-end">
                                    <div v-if="lot.spots" class="mb-2">
                                        <span class="badge bg-success me-1">{{ getAvailableCount(lot.spots) }} Available</span>
                                        <span class="badge bg-danger">{{ getOccupiedCount(lot.spots) }} Occupied</span>
                                    </div>
                                    <!-- Mini spot matrix preview -->
                                    <div v-if="lot.spots" class="mini-matrix">
                                        <div v-for="(row, rowIndex) in getMiniMatrix(lot)" :key="rowIndex" class="mini-row">
                                            <span v-for="(spot, colIndex) in row" :key="colIndex" 
                                                  :class="'mini-spot ' + (spot.status === 'O' ? 'occupied' : 'available')"
                                                  :title="spot.name + ' - ' + (spot.status === 'O' ? 'Occupied' : 'Available')">
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Spot Matrix Modal -->
        <div v-if="showSpotMatrix" class="modal d-block" tabindex="-1" style="background-color: rgba(0,0,0,0.5)">
            <div class="modal-dialog modal-xl">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">
                            <i class="fas fa-parking me-2"></i>{{ selectedLotMatrix.lot_name }} - Spot Matrix
                        </h5>
                        <button type="button" class="btn-close" @click="showSpotMatrix = false"></button>
                    </div>
                    <div class="modal-body">
                        <div class="row mb-3">
                            <div class="col-md-6">
                                <div class="d-flex gap-3">
                                    <span><i class="fas fa-square text-success"></i> Available</span>
                                    <span><i class="fas fa-square text-danger"></i> Occupied</span>
                                </div>
                            </div>
                            <div class="col-md-6 text-end">
                                <button class="btn btn-outline-secondary btn-sm" @click="refreshSpotMatrix">
                                    <i class="fas fa-sync-alt"></i> Refresh
                                </button>
                            </div>
                        </div>
                        
                        <!-- before: old spot-matrix markup replaced by new grid-based matrix -->
                        <div class="spot-matrix-container">
                          <div class="matrix-grid"
                               :style="{ gridTemplateColumns: '60px repeat(' + (((selectedLotMatrix && selectedLotMatrix.cols) || 1)) + ', 80px)' }">
                            <!-- Top-left spacer -->
                            <div class="grid-cell grid-top-left"></div>

                            <!-- Column headers -->
                            <div v-for="n in selectedLotMatrix.cols" :key="'ch-'+n" class="grid-cell col-header">
                              {{ String.fromCharCode(64 + n) }}
                            </div>

                            <!-- Rows + spots: DO NOT wrap rows; emit cells directly so CSS Grid can place them -->
                            <template v-for="r in selectedLotMatrix.rows">
                              <!-- Row label (first column of each row) -->
                              <div class="grid-cell row-header" :key="'rl-'+r">{{ r }}</div>

                              <!-- Spots for this row -->
                              <div v-for="c in selectedLotMatrix.cols" :key="'cell-'+r+'-'+c" class="grid-cell">
                                <div class="parking-spot"
                                     :class="spotStatusClass(selectedLotMatrix.matrix[r-1][c-1])"
                                     @click="showSpotDetails(selectedLotMatrix.matrix[r-1][c-1])"
                                     :title="selectedLotMatrix.matrix[r-1][c-1] && (selectedLotMatrix.matrix[r-1][c-1].name || (r + String.fromCharCode(64 + c)))">
                                  <div class="spot-label">
                                    {{ (selectedLotMatrix.matrix[r-1][c-1] && selectedLotMatrix.matrix[r-1][c-1].name) || (r + String.fromCharCode(64 + c)) }}
                                  </div>
                                  <div class="spot-meta">
                                    {{ (selectedLotMatrix.matrix[r-1][c-1] && selectedLotMatrix.matrix[r-1][c-1].status) === 'O'
                                        ? 'Occupied'
                                        : ((selectedLotMatrix.matrix[r-1][c-1] && selectedLotMatrix.matrix[r-1][c-1].status) === 'R' ? 'Reserved' : 'Available') }}
                                  </div>
                                </div>
                              </div>
                            </template>
                          </div>
                        </div>
                        <!-- end replacement -->
                        
                        <div v-if="selectedSpot" class="mt-4">
                            <div class="card">
                                <div class="card-header">
                                    <h6 class="mb-0">Spot Details: {{ selectedSpot.name }}</h6>
                                </div>
                                <div class="card-body">
                                    <div class="row">
                                        <div class="col-md-6">
                                            <p><strong>Status:</strong> 
                                                <span :class="selectedSpot.status === 'O' ? 'badge bg-danger' : 'badge bg-success'">
                                                    {{ selectedSpot.status === 'O' ? 'Occupied' : 'Available' }}
                                                </span>
                                            </p>
                                        </div>
                                        <div v-if="selectedSpot.current_reservation" class="col-md-6">
                                            <p><strong>User:</strong> {{ selectedSpot.current_reservation.user_name }}</p>
                                            <p><strong>Duration:</strong> {{ formatDuration(selectedSpot.current_reservation.duration_hours) }}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" @click="showSpotMatrix = false">Close</button>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="currentView === 'users'">
             <div class="card shadow-sm">
                <div class="card-header bg-info text-white"><h5 class="mb-0">Registered Users</h5></div>
                <div class="card-body">
                    <div v-if="loading" class="text-center p-4">
                        <i class="fas fa-spinner fa-spin"></i> Loading users...
                    </div>
                    <div v-else-if="!users.length" class="text-center text-muted p-4">
                        No registered users found.
                    </div>
                    <table v-else class="table table-hover">
                        <thead><tr><th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th></tr></thead>
                        <tbody>
                            <tr v-for="user in users" :key="user.id">
                                <td>{{ user.id }}</td>
                                <td>{{ user.username }}</td>
                                <td>{{ user.email }}</td>
                                <td><span :class="user.role === 'admin' ? 'badge bg-warning' : 'badge bg-primary'">{{ user.role }}</span></td>
                                <td><span :class="user.is_active ? 'badge bg-success' : 'badge bg-secondary'">{{ user.is_active ? 'Active' : 'Inactive' }}</span></td>
                                <td>{{ formatDate(user.created_at) }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
             </div>
        </div>

        <div v-if="currentView === 'search'">
             <div class="card shadow-sm">
                <div class="card-header bg-warning text-dark"><h5 class="mb-0">Search</h5></div>
                <div class="card-body">
                    <div class="input-group mb-3">
                        <select class="form-select flex-grow-0 w-auto" v-model="searchType">
                            <option value="lot">By Location</option>
                            <option value="user">By User</option>
                        </select>
                        <input v-model="searchQuery" @keyup.enter="search" class="form-control" placeholder="Enter search term...">
                        <button class="btn btn-primary" @click="search" :disabled="loading">
                            <span v-if="loading"><i class="fas fa-spinner fa-spin"></i></span>
                            <span v-else><i class="fas fa-search"></i> Search</span>
                        </button>
                    </div>
                    <hr/>
                    <h6>Search Results:</h6>
                    <div v-if="!searchResults.length" class="text-center text-muted p-3">No results to display.</div>
                    
                    <div v-if="searchType === 'lot' && searchResults.length">
                        <div v-for="lot in searchResults" :key="lot.id" class="card bg-light mb-2">
                            <div class="card-body">
                                <h5>{{ lot.prime_location_name }}</h5>
                                <p class="text-muted mb-0">{{ lot.address }}, {{lot.pin_code}}</p>
                            </div>
                        </div>
                    </div>

                    <div v-if="searchType === 'user' && searchResults.length">
                        <table class="table table-striped">
                            <thead><tr><th>ID</th><th>Username</th><th>Email</th><th>Role</th></tr></thead>
                            <tbody>
                                <tr v-for="user in searchResults" :key="user.id">
                                    <td>{{ user.id }}</td>
                                    <td>{{ user.username }}</td>
                                    <td>{{ user.email }}</td>
                                    <td>{{ user.role }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
             </div>
        </div>
        
        <div v-if="currentView === 'summary'">
            <div class="card shadow-sm">
                <div class="card-header bg-success text-white"><h5 class="mb-0">System Summary</h5></div>
                <div class="card-body">
                    <div class="row text-center gy-3">
                      <div class="col-md-3"><div class="card bg-light p-2"><h3>{{ totalLots }}</h3><p class="mb-0">Total Lots</p></div></div>
                      <div class="col-md-3"><div class="card bg-light p-2"><h3>{{ totalSpots }}</h3><p class="mb-0">Total Spots</p></div></div>
                      <div class="col-md-3"><div class="card bg-light p-2"><h3>{{ occupiedSpots }}</h3><p class="mb-0">Occupied</p></div></div>
                      <div class="col-md-3"><div class="card bg-light p-2"><h3>{{ users.length }}</h3><p class="mb-0">Total Users</p></div></div>
                    </div>
                    <hr/>
                    <h5 class="mt-4 text-center">Lot Occupancy Status</h5>
                    <canvas id="occupancyChart" width="400" height="200"></canvas>
                </div>
            </div>
        </div>
      </div>
      
      <!-- Profile Modal -->
      <div v-if="showProfileModal" class="modal d-block" tabindex="-1" style="background-color: rgba(0,0,0,0.5)">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">Edit Profile</h5>
                <button type="button" class="btn-close" @click="showProfileModal = false"></button>
            </div>
            <div class="modal-body">
              <div class="mb-3">
                <label class="form-label">Username</label>
                <input v-model="profileForm.username" class="form-control"/>
              </div>
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input v-model="profileForm.email" type="email" class="form-control" readonly />
              </div>
              <div class="mb-3">
                <label class="form-label">New Password (optional)</label>
                <input v-model="profileForm.password" type="password" class="form-control"/>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="showProfileModal = false">Close</button>
              <button type="button" class="btn btn-primary" @click="updateProfile">Save changes</button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Edit Lot Modal -->
      <div v-if="showEditModal" class="modal d-block" tabindex="-1" style="background-color: rgba(0,0,0,0.5)">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">Edit Parking Lot</h5>
                <button type="button" class="btn-close" @click="showEditModal = false"></button>
            </div>
            <div class="modal-body">
              <form @submit.prevent="saveEditLot">
                <div class="mb-3">
                    <label class="form-label">Location Name</label>
                    <input v-model="editForm.prime_location_name" class="form-control" required />
                </div>
                <div class="mb-3">
                    <label class="form-label">Address</label>
                    <textarea v-model="editForm.address" class="form-control" rows="2" required></textarea>
                </div>
                <div class="mb-3">
                    <label class="form-label">Pin Code</label>
                    <input v-model="editForm.pin_code" class="form-control" pattern="[0-9]{6}" required />
                </div>
                <div class="mb-3">
                    <label class="form-label">Price/Hour (₹)</label>
                    <input v-model.number="editForm.price" type="number" step="0.01" min="1" class="form-control" required />
                </div>
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <label class="form-label">Rows</label>
                        <input v-model.number="editForm.rows" type="number" min="1" max="10" class="form-control" />
                        <div class="form-text">Maximum 10 rows</div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <label class="form-label">Columns</label>
                        <input v-model.number="editForm.cols" type="number" min="1" max="26" class="form-control" />
                        <div class="form-text">Maximum 26 columns (A-Z)</div>
                    </div>
                </div>
                <div v-if="editForm.rows && editForm.cols" class="alert alert-info">
                    <i class="fas fa-info-circle me-1"></i>
                    New total spots: {{ editForm.rows * editForm.cols }}
                </div>
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle me-1"></i>
                    <strong>Note:</strong> Changing dimensions will delete all existing spots and recreate them. 
                    This is only allowed if no spots are currently occupied.
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" @click="showEditModal = false">Cancel</button>
              <button type="button" class="btn btn-primary" @click="saveEditLot" :disabled="loading">
                <span v-if="loading"><i class="fas fa-spinner fa-spin"></i> Saving...</span>
                <span v-else></span>Save Changes</span>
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
      users: [],
      currentView: 'lots',
      showAddForm: false,
      showProfileModal: false,
      showEditModal: false,
      showSpotMatrix: false,
      selectedLotMatrix: null,
      selectedSpot: null,
      searchQuery: "",
      searchType: 'lot',
      searchResults: [],
      loading: false,
      error: null,
      success: null,
      form: {
        prime_location_name: "",
        address: "",
        pin_code: "",
        price: null,
        rows: null,
        cols: null
      },
      editForm: {},
      editingLotId: null,
      profileForm: { username: "", email: "", password: "" },
      occupancyChart: null,
    };
  },
  computed: {
    username() { return localStorage.getItem('username') || 'Admin'; },
    totalLots() { return this.lots.length; },
    totalSpots() { return this.lots.reduce((sum, lot) => sum + lot.number_of_spots, 0); },
    occupiedSpots() {
      return this.lots.reduce((sum, lot) => {
        return sum + (lot.spots ? lot.spots.filter(s => s.status === 'O').length : 0);
      }, 0);
    }
  },
  methods: {
    getAuthHeaders() {
      return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem('access_token')}`
      };
    },

    logout() {
      localStorage.clear();

      // If Vue Router is available (same as user dashboard)
      if (this.$router && this.$route) {
        if (this.$route.path !== '/') {
          this.$router.push('/').catch(err => {
            if (err && err.name !== 'NavigationDuplicated') {
              console.error('Navigation error:', err);
            }
          });
        } else {
          // Already on home, just reload to reset state
          window.location.reload();
        }
      } else {
        // Fallback: hard redirect if router isn't available
        window.location.href = '/';
      }
    },

    formatDate(dateStr) {
      return dateStr ? new Date(dateStr).toLocaleString() : 'N/A';
    },

    formatDuration(hours) {
      if (!hours) return 'N/A';
      const h = Math.floor(hours);
      const m = Math.floor((hours - h) * 60);
      return `${h}h ${m}m`;
    },

    setView(view) {
      this.currentView = view;
      this.error = null;
      this.success = null;

      // Update URL fragment using Vue Router
      if (this.$router) {
        const base = '/admin';
        const path = view === 'lots' ? base : `${base}/${view}`;
        if (this.$route.path !== path) {
          this.$router.push(path).catch(err => {
            if (err && err.name !== 'NavigationDuplicated') {
              console.error('Navigation error:', err);
            }
          });
        }
      }

      if (view === 'users') {
        this.fetchUsers();
      }
      if (view === 'summary') {
        this.$nextTick(() => this.renderOccupancyChart());
      }
    },


    // Spot matrix helper functions
    getAvailableCount(spots) {
      return spots ? spots.filter(s => s.status === 'A').length : 0;
    },

    getOccupiedCount(spots) {
      return spots ? spots.filter(s => s.status === 'O').length : 0;
    },

    getMiniMatrix(lot) {
      if (!lot.spots) return [];

      const spots = lot.spots;
      const spotMap = {};
      spots.forEach(spot => {
        spotMap[spot.name] = spot;
      });

      const matrix = [];
      for (let row = 1; row <= lot.rows; row++) {
        const rowData = [];
        for (let col = 0; col < lot.cols; col++) {
          const colLetter = String.fromCharCode(65 + col);
          const spotName = `${row}${colLetter}`;
          const spot = spotMap[spotName] || { name: spotName, status: 'X' };
          rowData.push(spot);
        }
        matrix.push(rowData);
      }
      return matrix;
    },

    async fetchLots() {
      try {
        const res = await fetch("/api/admin/parking-lots", { headers: this.getAuthHeaders() });
        if (res.ok) {
          this.lots = await res.json();
        } else if (res.status === 401 || res.status === 403) {
          this.logout();
        }
      } catch (e) {
        this.error = "Failed to load parking lots.";
      }
    },

    async fetchUsers() {
      this.loading = true;
      this.error = null;
      try {
        const res = await fetch("/api/admin/users", { headers: this.getAuthHeaders() });
        if (res.ok) {
          this.users = await res.json();
        } else {
          if (res.status === 401 || res.status === 403) {
            this.logout();
            return;
          }
          const errorData = await res.json().catch(() => ({}));
          this.error = errorData.error || `Failed to fetch users (${res.status})`;
        }
      } catch (e) {
        this.error = "Network error occurred while fetching users.";
      } finally {
        this.loading = false;
      }
    },

    async createLot() {
      this.loading = true;
      this.success = null;

      if (!this.form.prime_location_name.trim() || !this.form.address.trim() || !this.form.pin_code.trim()) {
        this.error = "Please fill in all required fields.";
        this.loading = false;
        return;
      }

      if (this.form.price <= 0 || this.form.rows <= 0 || this.form.cols <= 0) {
        this.error = "Price, rows, and columns must be greater than 0.";
        this.loading = false;
        return;
      }

      const lotData = {
        prime_location_name: this.form.prime_location_name.trim(),
        address: this.form.address.trim(),
        pin_code: this.form.pin_code.trim(),
        price: parseFloat(this.form.price),
        rows: parseInt(this.form.rows),
        cols: parseInt(this.form.cols)
      };

      try {
        const res = await fetch("/api/admin/parking-lot", {
          method: "POST",
          headers: this.getAuthHeaders(),
          body: JSON.stringify(lotData)
        });

        const data = await res.json();

        if (res.ok) {
          this.success = "Parking lot created successfully!";
          this.showAddForm = false;
          this.form = {
            prime_location_name: "",
            address: "",
            pin_code: "",
            price: null,
            rows: null,
            cols: null
          };
          await this.fetchLots();
        } else {
          this.error = `[${res.status}] ${data.error || 'An unknown error occurred.'}`;
        }
      } catch (err) {
        this.error = "A network or system error occurred. Check the browser console.";
        console.error("Full error object:", err);
      } finally {
        this.loading = false;
      }
    },

    editLot(lot) {
      this.editingLotId = lot.id;
      this.editForm = {
        prime_location_name: lot.prime_location_name,
        address: lot.address,
        pin_code: lot.pin_code,
        price: lot.price,
        rows: lot.rows,
        cols: lot.cols
      };
      this.showEditModal = true;
    },

    async saveEditLot() {
      this.loading = true;
      this.error = null;

      try {
        const res = await fetch(`/api/admin/parking-lot/${this.editingLotId}`, {
          method: "PUT",
          headers: this.getAuthHeaders(),
          body: JSON.stringify(this.editForm)
        });

        const data = await res.json();

        if (res.ok) {
          this.success = "Parking lot updated successfully!";
          this.showEditModal = false;
          await this.fetchLots();
        } else {
          this.error = data.error || "Failed to update lot.";
        }
      } catch (err) {
        this.error = "A network error occurred.";
      } finally {
        this.loading = false;
      }
    },

    async deleteLot(lotId) {
      if (!confirm('Are you sure you want to delete this parking lot? This action cannot be undone.')) return;

      try {
        const res = await fetch(`/api/admin/parking-lot/${lotId}`, {
          method: "DELETE",
          headers: this.getAuthHeaders()
        });

        if (res.ok) {
          this.success = "Parking lot deleted successfully.";
          await this.fetchLots();
        } else {
          const data = await res.json();
          this.error = data.error || "Failed to delete lot.";
        }
      } catch (err) {
        this.error = "A network error occurred.";
      }
    },

    async viewSpotMatrix(lotId) {
      this.loading = true;
      try {
        const res = await fetch(`/api/admin/parking-lot/${lotId}/matrix`, {
          headers: this.getAuthHeaders()
        });

        if (res.ok) {
          this.selectedLotMatrix = await res.json();
          this.showSpotMatrix = true;
          this.selectedSpot = null;
        } else {
          this.error = "Failed to load spot matrix.";
        }
      } catch (err) {
        this.error = "Network error while loading spot matrix.";
      } finally {
        this.loading = false;
      }
    },

    async refreshSpotMatrix() {
      if (this.selectedLotMatrix) {
        await this.viewSpotMatrix(this.selectedLotMatrix.lot_id);
      }
    },
    spotStatusClass(spot) {
      if (!spot) return 'available';
      const st = String((spot && spot.status) || 'A').toUpperCase();
      if (st === 'O' || st === 'OCCUPIED') return 'occupied';
      if (st === 'R' || st === 'RESERVED') return 'spot-reserved';
      return 'available';
    },

    async showSpotDetails(spot) {
      if (!spot.id) return;

      try {
        const res = await fetch(`/api/admin/spot/${spot.id}/details`, {
          headers: this.getAuthHeaders()
        });

        if (res.ok) {
          const data = await res.json();
          this.selectedSpot = { ...spot, ...data };
        }
      } catch (err) {
        console.error("Failed to load spot details:", err);
      }
    },

    async search() {
      if (!this.searchQuery.trim()) return;
      this.loading = true;
      this.searchResults = [];

      try {
        const res = await fetch(`/api/admin/search?type=${this.searchType}&q=${this.searchQuery}`, {
          headers: this.getAuthHeaders()
        });

        if (res.ok) {
          this.searchResults = await res.json();
        } else {
          this.error = 'Search failed.';
        }
      } catch (err) {
        this.error = 'A network error occurred during search.';
      } finally {
        this.loading = false;
      }
    },

    async renderOccupancyChart() {
      try {
        const res = await fetch('/api/admin/analytics', { headers: this.getAuthHeaders() });
        const data = await res.json();

        if (this.occupancyChart) this.occupancyChart.destroy();

        const ctx = document.getElementById('occupancyChart')?.getContext('2d');
        if (ctx) {
          this.occupancyChart = new Chart(ctx, {
            type: 'bar',
            data: {
              labels: data.labels,
              datasets: [
                { label: 'Occupied', data: data.occupied, backgroundColor: 'rgba(220, 53, 69, 0.7)' },
                { label: 'Available', data: data.available, backgroundColor: 'rgba(40, 167, 69, 0.7)' }
              ]
            },
            options: {
              scales: {
                x: { stacked: true },
                y: { stacked: true, beginAtZero: true }
              },
              responsive: true
            }
          });
        }
      } catch (err) {
        console.error("Failed to render admin chart:", err);
      }
    },

    renderParkingGrid(lot) {
      // Ensure container exists
      let container = document.getElementById('lot-spots-container');
      if (!container) {
        // create and append to main admin content area
        const adminContent = document.querySelector('#admin-content') || document.querySelector('.container') || document.body;
        container = document.createElement('div');
        container.id = 'lot-spots-container';
        container.className = 'mt-3';
        adminContent.appendChild(container);
      }

      // Clear
      container.innerHTML = '';

      // Header and legend
      const header = document.createElement('div');
      header.className = 'd-flex justify-content-between align-items-center mb-2';
      header.innerHTML = `<div><h5 class="mb-0">${this.escapeHtml(lot.prime_location_name || lot.name || 'Parking Lot')}</h5>
                        <small class="text-muted">Price: ₹${lot.price}</small></div>
                      <div class="parking-legend">
                        <div class="legend-item"><div class="legend-color" style="background:#d1f7d6"></div> Available</div>
                        <div class="legend-item"><div class="legend-color" style="background:#ffd6d6"></div> Occupied</div>
                        <div class="legend-item"><div class="legend-color" style="background:#fff1b8"></div> Reserved</div>
                      </div>`;
      container.appendChild(header);

      // wrapper and grid (matrix with top column labels and left row labels)
      const wrapper = document.createElement('div');
      wrapper.className = 'parking-grid-wrapper';
      const grid = document.createElement('div');
      grid.className = 'parking-grid-grid';

      const cols = Math.max(1, parseInt(lot.cols) || 4);
      const rows = Math.max(1, parseInt(lot.rows) || Math.ceil((lot.spots || []).length / cols));

      // configure CSS grid columns: first column for row labels, then one column per spot
      grid.style.gridTemplateColumns = `48px repeat(${cols}, 1fr)`;
      grid.style.gridAutoRows = '64px';
      grid.style.alignItems = 'center';
      grid.style.justifyItems = 'center';
      grid.style.gap = '10px';

      // build spot map
      const spotMap = {};
      if (Array.isArray(lot.spots)) {
        lot.spots.forEach(s => {
          // support both `name` and `label` keys
          const key = (s.label || s.name || '').toString().toUpperCase();
          if (key) spotMap[key] = s;
        });
      }

      // Top-left empty cell
      const topLeft = document.createElement('div');
      topLeft.className = 'grid-cell grid-top-left';
      topLeft.style.width = '100%';
      grid.appendChild(topLeft);

      // Column headers (A, B, C...)
      for (let c = 0; c < cols; c++) {
        const colLabel = document.createElement('div');
        colLabel.className = 'grid-cell col-header';
        colLabel.innerText = String.fromCharCode(65 + c);
        grid.appendChild(colLabel);
      }

      // Rows: for each row add row label cell then spot cells
      for (let r = 1; r <= rows; r++) {
        // row label
        const rowLabel = document.createElement('div');
        rowLabel.className = 'grid-cell row-header';
        rowLabel.innerText = r;
        grid.appendChild(rowLabel);

        for (let c = 0; c < cols; c++) {
          const label = `${r}${String.fromCharCode(65 + c)}`; // e.g. 1A
          const spot = spotMap[label.toUpperCase()] || { label, status: 'A', id: null };

          const cell = document.createElement('div');
          cell.className = 'parking-spot matrix-spot shadow-sm';
          const status = (spot.status || 'A').toString().toUpperCase();
          cell.classList.add(status === 'O' ? 'spot-occupied' : (status === 'R' ? 'spot-reserved' : 'spot-available'));

          cell.setAttribute('data-label', label);
          if (spot.id) cell.setAttribute('data-spot-id', spot.id);

          cell.innerHTML = `<div class="spot-label">${label}</div>
                        <div class="spot-meta">${this.statusDisplay(status)}</div>`;

          // only add click handler for real spots (if id exists) or allow modal for empty placeholder
          cell.addEventListener('click', () => this.showSpotModal(spot));

          grid.appendChild(cell);
        }
      }

      wrapper.appendChild(grid);
      container.appendChild(wrapper);
    },

    statusDisplay(s) {
      const st = String(s).toUpperCase();
      if (st === 'O' || st === 'OCCUPIED') return '<span class="text-danger">Occupied</span>';
      if (st === 'R' || st === 'RESERVED') return '<span class="text-warning">Reserved</span>';
      return '<span class="text-success">Available</span>';
    },

    showSpotModal(spot) {
      const body = document.getElementById('spotModalBody');
      const modalTitle = document.getElementById('spotModalLabel');
      if (modalTitle) modalTitle.textContent = `Spot ${spot.label || ''}`;
      // build content
      let html = `<p><strong>Status:</strong> ${spot.status ? spot.status : 'A'}</p>`;
      if (spot.vehicle_number) html += `<p><strong>Vehicle:</strong> ${this.escapeHtml(spot.vehicle_number)}</p>`;
      if (spot.user_name) html += `<p><strong>Booked by:</strong> ${this.escapeHtml(spot.user_name)}</p>`;
      if (spot.parking_timestamp) html += `<p><strong>Parked at:</strong> ${this.escapeHtml(spot.parking_timestamp)}</p>`;
      if (spot.leaving_timestamp) html += `<p><strong>Left at:</strong> ${this.escapeHtml(spot.leaving_timestamp)}</p>`;
      // action hint
      html += `<div class="text-end"><small class="text-muted">Click close to return</small></div>`;

      if (body) body.innerHTML = html;
      // show bootstrap modal if available
      const spotModalEl = document.getElementById('spotModal');
      if (typeof bootstrap !== 'undefined' && spotModalEl) {
        const bsModal = new bootstrap.Modal(spotModalEl);
        bsModal.show();
      }
    },

    escapeHtml(unsafe) {
      if (unsafe === null || unsafe === undefined) return '';
      return String(unsafe)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
    },

    updateProfile() {
      this.success = "Profile updated successfully (demo).";
      localStorage.setItem('username', this.profileForm.username);
      this.showProfileModal = false;
    }
  },

  watch: {
    searchType() {
      this.searchResults = [];
      this.searchQuery = "";
    }
  },

  async mounted() {
    if (!localStorage.getItem('access_token') || localStorage.getItem('user_role') !== 'admin') {
      this.logout();
      return;
    }

    await this.fetchLots();
    this.profileForm.username = localStorage.getItem('username') || '';
  }
};