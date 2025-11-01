import { createRouter, createWebHistory } from 'vue-router'
import Login from '../components/auth/Login.vue'
import SignUp from '../components/auth/SignUp.vue'
import DefaultLayout from '../components/layout/DefaultLayout.vue'
import CustomCapcut from '../page/CustomCapcut.vue'
import CapcutTemplate from '../page/CapcutTemplate.vue'
import CustomEffect from '../page/CustomEffect.vue'
import CapcutExport from '../page/CapcutExport.vue'
import CapcutWishlist from '../page/CapcutWishlist.vue'
import CapcutYoutube from '../page/CapcutYoutube.vue'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { title: 'Login', requiresAuth: false }
  },
  {
    path: '/signup',
    name: 'SignUp',
    component: SignUp,
    meta: { title: 'Sign Up', requiresAuth: false }
  },
  
  {
    path: '/',
    component: DefaultLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'CustomCapcut',
        component: CustomCapcut,
        meta: { title: 'Custom Capcut' }
      },
      {
        path: 'custom-template',
        name: 'CapcutTemplate',
        component: CapcutTemplate,
        meta: { title: 'Capcut Template' }
      },
      {
        path: 'custom-effect',
        name: 'CustomEffect',
        component: CustomEffect,
        meta: { title: 'Custom Effect' }
      },
      {
        path: 'capcut-export',
        name: 'CapcutExport',
        component: CapcutExport,
        meta: { title: 'Capcut Export' }
      },
      {
        path: 'capcut-wishlist',
        name: 'CapcutWishlist',
        component: CapcutWishlist,
        meta: { title: 'Capcut Wishlist' }
      },
      {
        path: 'capcut-youtube',
        name: 'CapcutYoutube',
        component: CapcutYoutube,
        meta: { title: 'Capcut Youtube' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Route guards
router.beforeEach(async (to, from, next) => {
  // Import authService dynamically to avoid circular dependency
  const { default: authService } = await import('../services/authService.js')
  
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const isAuthenticated = authService.isLoggedIn()
  
  // If accessing root path and not authenticated, redirect to login
  if (to.path === '/' && !isAuthenticated) {
    next('/login')
  } else if (requiresAuth && !isAuthenticated) {
    // Redirect to login if trying to access protected route without authentication
    next('/login')
  } else if ((to.path === '/login' || to.path === '/signup') && isAuthenticated) {
    // Redirect to home if already authenticated and trying to access auth pages
    next('/')
  } else {
    next()
  }
})

export default router
