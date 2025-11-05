export default {
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
      <div class="container">
        <a class="navbar-brand d-flex align-items-center" href="#" @click="$emit('navigate', 'Home')">
          <i class="fas fa-car me-2"></i>
          <span class="fw-bold">ParkEase</span>
        </a>
        
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
          <span class="navbar-toggler-icon"></span>
        </button>
        
        <div class="collapse navbar-collapse" id="navbarNav">
          <ul class="navbar-nav me-auto">
            <li class="nav-item">
              <a class="nav-link" href="#" @click="$emit('navigate', 'Home')">
                <i class="fas fa-home me-1"></i>Home
              </a>
            </li>
            <li v-if="isLoggedIn && userRole === 'admin'" class="nav-item">
              <a class="nav-link" href="#" @click="$emit('navigate', 'Admin')">
                <i class="fas fa-cogs me-1"></i>Admin Panel
              </a>
            </li>
            <li v-if="isLoggedIn && userRole === 'user'" class="nav-item">
              <a class="nav-link" href="#" @click="$emit('navigate', 'User')">
                <i class="fas fa-tachometer-alt me-1"></i>Dashboard
              </a>
            </li>
          </ul>
          
          <ul class="navbar-nav">
            <li v-if="!isLoggedIn" class="nav-item">
              <a class="nav-link" href="#" @click="$emit('navigate', 'Login')">
                <i class="fas fa-sign-in-alt me-1"></i>Login
              </a>
            </li>
            <li v-if="!isLoggedIn" class="nav-item">
              <a class="nav-link" href="#" @click="$emit('navigate', 'Register')">
                <i class="fas fa-user-plus me-1"></i>Register
              </a>
            </li>
            
            <!-- User Menu Dropdown -->
            <li v-if="isLoggedIn" class="nav-item dropdown">
              <a class="nav-link dropdown-toggle d-flex align-items-center" href="#" id="navbarDropdown" role="button" data-bs-toggle="dropdown">
                <i class="fas fa-user-circle me-2 fs-5"></i>
                <span>Welcome, {{ username }}</span>
                <span v-if="userRole === 'admin'" class="badge bg-warning ms-2">Admin</span>
              </a>
              <ul class="dropdown-menu dropdown-menu-end">
                <li v-if="userRole === 'user'">
                  <a class="dropdown-item" href="#" @click="$emit('navigate', 'User')">
                    <i class="fas fa-tachometer-alt me-2"></i>My Dashboard
                  </a>
                </li>
                <li v-if="userRole === 'admin'">
                  <a class="dropdown-item" href="#" @click="$emit('navigate', 'Admin')">
                    <i class="fas fa-cogs me-2"></i>Admin Panel
                  </a>
                </li>
                <li><hr class="dropdown-divider"></li>
                <li>
                  <a class="dropdown-item text-danger" href="#" @click="logout">
                    <i class="fas fa-sign-out-alt me-2"></i>Logout
                  </a>
                </li>
              </ul>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  `,
  computed: {
    isLoggedIn() {
      return localStorage.getItem('access_token') !== null;
    },
    userRole() {
      return localStorage.getItem('user_role');
    },
    username() {
      return localStorage.getItem('username') || 'User';
    }
  },
  methods: {
    logout() {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user_role');
      localStorage.removeItem('user_id');
      localStorage.removeItem('username');
      this.$emit('navigate', 'Home');
    }
  }
}