window.LoginComponent = {
  template: `
    <div class="container mt-5">
      <div class="row justify-content-center">
        <div class="col-md-6 col-lg-5">
          <div class="card shadow-lg border-0">
            <div class="card-body p-5">
              <div class="text-center mb-4">
                <i class="fas fa-user-circle fa-3x text-primary mb-3"></i>
                <h3 class="fw-bold">Welcome Back</h3>
                <p class="text-muted">Sign in to your account</p>
              </div>
              
              <div v-if="error" class="alert alert-danger alert-dismissible fade show" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i>{{ error }}
                <button type="button" class="btn-close" @click="error = null"></button>
              </div>
              
              <form @submit.prevent="login">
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
                    placeholder="Enter your password" 
                    required 
                  />
                </div>
                
                <button type="submit" class="btn btn-primary btn-lg w-100 mb-3" :disabled="loading">
                  <span v-if="loading">
                    <i class="fas fa-spinner fa-spin me-2"></i>Signing in...
                  </span>
                  <span v-else>
                    <i class="fas fa-sign-in-alt me-2"></i>Sign In
                  </span>
                </button>
              </form>
              
              <div class="text-center">
                <p class="text-muted mb-0">
                  Don't have an account? 
                  <a href="#/register" @click.prevent="$router.push('/register')" class="text-primary fw-semibold text-decoration-none">
                    Create one here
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
      email: "", 
      password: "",
      error: null,
      loading: false
    }
  },
  methods: {
    async login() {
      this.loading = true;
      this.error = null;
      
      try {
        let res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: this.email, password: this.password })
        });
        
        let data = await res.json();

        if (res.ok) {
          // Store auth data including username
          localStorage.setItem('access_token', data.access_token);
          localStorage.setItem('user_role', data.role);
          localStorage.setItem('user_id', data.user_id);
          localStorage.setItem('username', data.username);
          
          // Navigate based on role using router
          if (data.role === "admin") {
            this.$router.push('/admin');
          } else if (data.role === "user") {
            this.$router.push('/dashboard');
          }
        } else {
          this.error = data.error || "Invalid email or password";
        }
      } catch (error) {
        this.error = "Network error. Please check your connection.";
        console.error('Login error:', error);
      } finally {
        this.loading = false;
      }
    }
  }
}