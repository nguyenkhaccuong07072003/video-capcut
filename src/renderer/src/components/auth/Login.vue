<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import authService from '../../services/authService.js'

const router = useRouter()

const form = ref({
  username: '',
  password: '',
  rememberMe: false
})

const showPassword = ref(false)
const loading = ref(false)

// Validation state
const errors = ref({
  username: '',
  password: ''
})


// Real-time validation
const validateUsername = () => {
  if (!form.value.username.trim()) {
    errors.value.username = 'Username is required!'
  } else {
    errors.value.username = ''
  }
}

const validatePassword = () => {
  if (!form.value.password.trim()) {
    errors.value.password = 'Password is required!'
  } else {
    errors.value.password = ''
  }
}

const handleLogin = async () => {
  // Clear previous errors
  errors.value.username = ''
  errors.value.password = ''
  
  // Validate form
  if (!form.value.username.trim()) {
    errors.value.username = 'Username is required!'
    return
  }
  
  if (!form.value.password.trim()) {
    errors.value.password = 'Password is required!'
    return
  }
  
  // Start loading
  loading.value = true
  
  try {
    // Call mock API
    const response = await authService.login({
      username: form.value.username,
      password: form.value.password
    })
    
    // Redirect to home
    router.push('/')
    
  } catch (error) {
    console.error('Login failed:', error)
    alert(error.message || 'Login failed')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100 p-5">
    <div class="bg-white rounded-xl shadow-2xl p-5 w-full max-w-sm relative">
        <div class="text-center mb-5">
          <div class="mb-4">
            <img src="../../assets/logo_greenbox.png" alt="Logo" class="mx-auto h-12 w-auto" />
          </div>
        </div>

      <form @submit.prevent="handleLogin" class="mb-6">
        <div class="mb-4">
          <label for="username" class="block font-medium text-gray-700 mb-2 text-xs">Username</label>
          <input
            id="username"
            v-model="form.username"
            @input="validateUsername"
            @blur="validateUsername"
            type="text"
            class="w-full px-4 py-2 border-2 rounded-lg text-sm transition-all duration-200 focus:outline-none focus:ring-4 placeholder:text-left"
            style="line-height: 1.5; display: flex; align-items: center;"
            :class="errors.username ? 'border-red-500 focus:border-red-500 focus:ring-red-100 placeholder:text-red-400' : 'border-gray-200 focus:border-green-500 focus:ring-green-100 placeholder:text-gray-400'"
            placeholder="Enter your username"
          />
          <div v-if="errors.username" class="text-red-500 text-xs mt-1">{{ errors.username }}</div>
        </div>

        <div class="mb-5">
          <label for="password" class="block font-medium text-gray-700 mb-2 text-xs">Password</label>
          <div class="relative">
            <input
              id="password"
              v-model="form.password"
              @input="validatePassword"
              @blur="validatePassword"
              :type="showPassword ? 'text' : 'password'"
              class="w-full px-4 py-1.5 border-2 rounded-lg text-sm transition-all duration-200 focus:outline-none focus:ring-4 placeholder:text-left"
              style="line-height: 1.5; display: flex; align-items: center;"
              :class="errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-100 placeholder:text-red-400' : 'border-gray-200 focus:border-green-500 focus:ring-green-100 placeholder:text-gray-400'"
              placeholder="Enter your password"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded transition-colors duration-200 flex items-center justify-center"
            >
              <i :class="showPassword ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
            </button>
          </div>
          <div v-if="errors.password" class="text-red-500 text-xs mt-1">{{ errors.password }}</div>
        </div>

        <div class="flex justify-between items-center mb-6">
          <label class="flex items-center cursor-pointer">
            <div class="relative">
              <input
                v-model="form.rememberMe"
                type="checkbox"
                class="sr-only"
              />
              <div 
                class="w-5 h-5 rounded border-2 border-gray-300 flex items-center justify-center transition-all duration-200"
                :class="form.rememberMe ? 'bg-green-500 border-green-500' : 'bg-white border-gray-300'"
              >
                <svg 
                  v-if="form.rememberMe"
                  class="w-3 h-3 text-white" 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                >
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                </svg>
              </div>
            </div>
            <span class="ml-2 text-xs text-gray-600 leading-tight mt-0.5">Remember me</span>
          </label>
          <a href="#" class="text-xs font-medium transition-colors duration-200 hover:underline" style="color: #10B981;">Forgot password?</a>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full text-white border-none py-2 rounded-lg text-base font-semibold cursor-pointer transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed no-underline"
          style="background: #10B981;"
          @mouseenter="$event.target.style.background = '#059669'"
          @mouseleave="$event.target.style.background = '#10B981'"
        >
          <i v-if="loading" class="pi pi-spin pi-spinner"></i>
          <span v-else>Login</span>
        </button>
      </form>

      <div class="text-center pt-2">
        <p class="text-gray-600 text-xs">
          Don't have an account?
          <router-link to="/signup" class="font-semibold transition-colors duration-200 hover:underline" style="color: #10B981;">SignUp</router-link>
        </p>
      </div>
    </div>
  </div>
</template>