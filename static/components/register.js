window.RegisterComponent = {
  template: `
    <div class="container mt-5">
      <div class="row justify-content-center">
        <div class="col-md-6 col-lg-5">
          <div class="card shadow-lg border-0">
            <div class="card-body p-5">
              <div class="text-center mb-4">
                <i class="fas fa-user-plus fa-3x text-primary mb-3"></i>
                <h3 class="fw-bold">Create Account</h3>
                <p class="text-muted">Join ParkEase today</p>
              </div>
              
              <div v-if="error" class="alert alert-danger alert-dismissible fade show" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i>{{ error }}
                <button type="button" class="btn-close" @click="error = null"></button>
              </div>
              
              <div v-if="success" class="alert alert-success alert-dismissible fade show" role="alert">
                <i class="fas fa-check-circle me-2"></i>{{ success }}
                <button type="button" class="btn-close" @click="success = null"></button>
              </div>
              
              <form @submit.prevent="register">
                <div class="mb-3">
                  <label class="form-label fw-semibold">
                    <i class="fas fa-user me-2 text-primary"></i>Username
                  </label>
                  <input 
                    v-model="username" 
                    type="text" 
                    class="form-control form-control-lg" 
                    placeholder="Choose a username" 
                    required 
                    minlength="3"
                    maxlength="20"
                  />
                </div>
                
                <div class="mb-3">
                  <label class="form-label fw-semibold">
                    <i class="fas fa-envelope me-2 text-primary"></i>Email Address
                  </label>
                  <input 
                    v-model="email" 
                    type="email" 
                    class="form-control form-control-lg" 
                    placeholder="Enter your email" 
                    required 
                  />
                </div>
                
                <div class="mb-4">
                  <label class="form-label fw-semibold">
                    <i class="fas fa-lock me-2 text-primary"></i>Password
                  </label>
                  <input 
                    v-model="password" 
                    type="password" 
                    class="form-control form-control-lg" 
                    placeholder="Choose a strong password" 
                    required 
                    minlength="6"
                  />
                </div>
                
                <button type="submit" class="btn btn-primary btn-lg w-100 mb-3" :disabled="loading">
                  <span v-if="loading">
                    <i class="fas fa-spinner fa-spin me-2"></i>Creating Account...
                  </span>
                  <span v-else>
                    <i class="fas fa-user-plus me-2"></i>Create Account
                  </span>
                </button>
              </form>
              
              <div class="text-center">
                <p class="text-muted mb-0">
                  Already have an account? 
                  <a href="#/login" @click.prevent="$router.push('/login')" class="text-primary fw-semibold text-decoration-none">
                    Sign in here
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  data() {
    return { 
      username: "", 
      password: "", 
      email: "",
      error: null,
      success: null,
      loading: false
    }
  },
  methods: {
    async register() {
      this.loading = true;
      this.error = null;
      this.success = null;
      
      try {
        let res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            username: this.username, 
            password: this.password, 
            email: this.email 
          })
        });
        
        let data = await res.json();
        
        if (res.ok) {
          this.success = "Account created successfully! You can now login.";
          this.username = "";
          this.password = "";
          this.email = "";
          
          setTimeout(() => {
            this.$router.push('/login');
          }, 2000);
        } else {
          this.error = data.error || "Registration failed";
        }
      } catch (error) {
        this.error = "Network error. Please check your connection.";
        console.error('Registration error:', error);
      } finally {
        this.loading = false;
      }
    }
  }
}