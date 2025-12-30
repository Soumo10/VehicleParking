// First, load Vue Router from CDN if not already included
const loadVueRouter = () => {
  return new Promise((resolve, reject) => {
    if (window.VueRouter) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/vue-router@3.6.5/dist/vue-router.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Load a script dynamically
const loadScript = (src) => {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Initialize the app with Vue Router
const initApp = async () => {
  // Load Vue Router
  await loadVueRouter();

  // Load all component files FIRST
  await loadScript('/static/components/home.js');
  await loadScript('/static/components/login.js');
  await loadScript('/static/components/register.js');
  await loadScript('/static/components/admin.js');
  await loadScript('/static/components/dashboard.js');

  // Define routes with actual loaded components
    const routes = [
    { path: '/', name: 'Home', component: window.HomeComponent },
    { path: '/login', name: 'Login', component: window.LoginComponent },
    { path: '/register', name: 'Register', component: window.RegisterComponent },

    // Admin routes
    { path: '/admin', name: 'AdminHome', component: window.AdminComponent },
    { path: '/admin/users', name: 'AdminUsers', component: window.AdminComponent },
    { path: '/admin/search', name: 'AdminSearch', component: window.AdminComponent },
    { path: '/admin/summary', name: 'AdminSummary', component: window.AdminComponent },

    // User routes
    { path: '/user', name: 'UserHome', component: window.UserComponent },
    { path: '/user/summary', name: 'UserSummary', component: window.UserComponent },

    // Backwards compatibility: old /dashboard → /user
    { path: '/dashboard', redirect: '/user' }
  ];

  // Create router instance
  const router = new VueRouter({
    mode: 'hash',
    routes
  });

  // Suppress NavigationDuplicated errors globally
  const originalPush = router.push;
  router.push = function push(location) {
    return originalPush.call(this, location).catch(err => {
      if (err.name !== 'NavigationDuplicated') {
        return Promise.reject(err);
      }
    });
  };

  const originalReplace = router.replace;
  router.replace = function replace(location) {
    return originalReplace.call(this, location).catch(err => {
      if (err.name !== 'NavigationDuplicated') {
        return Promise.reject(err);
      }
    });
  };

  // Create Vue app with router
  window.app = new Vue({
    el: "#app",
    router,
    template: `<router-view></router-view>`,
    mounted() {
      // Check for existing session
      const token = localStorage.getItem('access_token');
      const role = localStorage.getItem('user_role');

      // Navigate to appropriate page based on stored credentials
            if (token && role) {
        if (role === 'admin') {
          this.$router.push('/admin').catch(() => {});
        } else if (role === 'user') {
          this.$router.push('/user').catch(() => {});
        }
      }
    }
  });
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}