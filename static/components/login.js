const LoginComponent = {
    template: `
        <div class="row justify-content-center">
            <div class="col-md-6">
                <div class="card mt-5">
                    <div class="card-header">
                        <h3 class="text-center">Login</h3>
                    </div>
                    <div class="card-body">
                        <form @submit.prevent="login">
                            <div class="mb-3">
                                <label for="username" class="form-label">Username</label>
                                <input type="text" class="form-control" id="username" v-model="form.username" required>
                            </div>
                            <div class="mb-3">
                                <label for="password" class="form-label">Password</label>
                                <input type="password" class="form-control" id="password" v-model="form.password" required>
                            </div>
                            <div class="d-grid">
                                <button type="submit" class="btn btn-primary" :disabled="loading">
                                    <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
                                    Login
                                </button>
                            </div>
                        </form>
                        
                        <div v-if="error" class="alert alert-danger mt-3">
                            {{ error }}
                        </div>
                        
                        <div class="text-center mt-3">
                            <p>Don't have an account? <router-link to="/register">Register here</router-link></p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    data() {
        return {
            form: {
                username: '',
                password: ''
            },
            loading: false,
            error: null
        };
    },
    inject: ['store'],
    methods: {
        async login() {
            this.loading = true;
            this.error = null;
            
            try {
                const response = await axios.post('/auth/login', this.form);
                
                if (response.data.success) {
                    this.store.token = response.data.token;
                    this.store.user = response.data.user;
                    this.store.isAuthenticated = true;
                    this.store.isAdmin = response.data.user.role === 'admin';
                    
                    localStorage.setItem('token', response.data.token);
                    
                    // Redirect based on role
                    if (this.store.isAdmin) {
                        this.$router.push('/admin');
                    } else {
                        this.$router.push('/dashboard');
                    }
                } else {
                    this.error = response.data.message;
                }
            } catch (error) {
                this.error = error.response?.data?.message || 'Login failed';
            } finally {
                this.loading = false;
            }
        }
    }
};
