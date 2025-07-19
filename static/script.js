import Home from './components/home.js'
import Login from './components/login.js'
import Register from './components/register.js'
import Navbar from './components/navbar.js'
import Footer from './components/footer.js'
import Dashboard from './components/dashboard.js'
import Update from './components/update.js'
import Admin from './components/admin.js'

const routes = [
    {path: '/', component: Home},
    {path: '/login', component: Login},
    {path: '/register', component: Register},
    {path: '/dashboard', component: Dashboard},
    {path: '/admin', component: Admin},
    {path: '/update/:id/', name:'update', component: Update}
    // {path: '/service/:id', name:'service', component: Service}
]

const router = new VueRouter({
    routes // routes: routes
})

const app = new Vue({
    el: "#app",
    router, // router: router
    template: `
    <div class="container">
        <nav-bar :loggedIn = 'loggedIn' @logout="handleLogout"></nav-bar>
        <router-view :loggedIn = 'loggedIn' @login="handleLogin"></router-view>
        <foot></foot>
    </div>
    `,
    data: {
        loggedIn: false
    },
    components:{
        "nav-bar": Navbar,
        "foot": Footer
    },
    methods:{
        handleLogout(){
            this.loggedIn = false
        },
        handleLogin(){
            this.loggedIn = true
        }
    }
}) 