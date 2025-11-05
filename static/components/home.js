window.HomeComponent = {
  template: `
    <div class="container mt-4">
      <div class="jumbotron bg-primary text-white p-5 rounded mb-4">
        <h1 class="display-4">🚗 Smart Parking System</h1>
        <p class="lead">Find and reserve parking spots with ease!</p>
        <hr class="my-4">
        <p>Manage parking lots, make reservations, and track your usage analytics.</p>
        <div v-if="!isLoggedIn">
          <button class="btn btn-light btn-lg me-3" @click="$emit('navigate', 'Login')">Login</button>
          <button class="btn btn-outline-light btn-lg" @click="$emit('navigate', 'Register')">Register</button>
        </div>
        <div v-else>
          <button v-if="userRole === 'admin'" class="btn btn-light btn-lg me-3" @click="$emit('navigate', 'Admin')">Admin Dashboard</button>
          <button v-if="userRole === 'user'" class="btn btn-light btn-lg" @click="$emit('navigate', 'User')">My Dashboard</button>
        </div>
      </div>
      
      <div class="row">
        <div class="col-md-4">
          <div class="card h-100">
            <div class="card-body text-center">
              <h3>🎯 Easy Booking</h3>
              <p>Find and reserve parking spots in real-time</p>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card h-100">
            <div class="card-body text-center">
              <h3>📊 Analytics</h3>
              <p>Track your usage and spending patterns</p>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="card h-100">
            <div class="card-body text-center">
              <h3>⚡ Fast & Secure</h3>
              <p>Quick reservations with secure payment processing</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  computed: {
    isLoggedIn() {
      return localStorage.getItem('access_token') !== null;
    },
    userRole() {
      return localStorage.getItem('user_role');
    }
  }
}