// Expose app as window.app so the navbar can update it
window.app = new Vue({
  el: "#app",
  data: {
    currentView: "Home",
    componentsLoaded: false
  },
  components: {
    // temporary placeholders until real components are loaded
    Home: { template: `<div class="text-center mt-5"><i class="fas fa-spinner fa-spin"></i> Loading...</div>` },
    Login: { template: `<div class="text-center mt-5"><i class="fas fa-spinner fa-spin"></i> Loading...</div>` },
    Register: { template: `<div class="text-center mt-5"><i class="fas fa-spinner fa-spin"></i> Loading...</div>` },
    Admin: { template: `<div class="text-center mt-5"><i class="fas fa-spinner fa-spin"></i> Loading...</div>` },
    User: { template: `<div class="text-center mt-5"><i class="fas fa-spinner fa-spin"></i> Loading...</div>` }
  },
  template: `<component :is="currentView" @navigate="navigate"></component>`,
  methods: {
    // This method listens for the 'navigate' event emitted by child components (like on logout)
    navigate(view) {
      this.currentView = view;
    },
    async loadAllComponents() {
      try {
        // load components
        await this.loadScript('/static/components/home.js');
        await this.loadScript('/static/components/login.js');
        await this.loadScript('/static/components/register.js');
        await this.loadScript('/static/components/admin.js');
        await this.loadScript('/static/components/dashboard.js');

        // plug the real components in
        if (window.HomeComponent) this.$options.components.Home = window.HomeComponent;
        if (window.LoginComponent) this.$options.components.Login = window.LoginComponent;
        if (window.RegisterComponent) this.$options.components.Register = window.RegisterComponent;
        if (window.AdminComponent) this.$options.components.Admin = window.AdminComponent;
        if (window.UserComponent) this.$options.components.User = window.UserComponent;

        this.componentsLoaded = true;
        this.$forceUpdate();
      } catch (error) {
        console.error('Failed to load components:', error);
      }
    },
    loadScript(src) {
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
    }
  },
  async mounted() {
    // --- THIS IS THE KEY SECTION FOR SESSION RESTORATION ---
    // On page load, it checks if a token and role exist in the browser's persistent storage.
    const token = localStorage.getItem('access_token');
    const role = localStorage.getItem('user_role');

    // If they exist, it skips the 'Home' view and goes directly to the appropriate dashboard.
    // This is why you saw the "remembering" behavior.
    if (token && role) {
      if (role === 'admin') {
        this.currentView = 'Admin';
      } else if (role === 'user') {
        this.currentView = 'User';
      } else {
        this.currentView = 'Home';
      }
    } else {
      // If no token is found (i.e., after a logout), it correctly defaults to 'Home'.
      this.currentView = 'Home'; 
    }

    // Load components
    await this.loadAllComponents();
  }
});