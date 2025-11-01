<script setup>
import { ref, computed } from 'vue'

// Form data
const form = ref({
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false
})

// UI state
const showPassword = ref(false)
const showConfirmPassword = ref(false)

// Error state
const errors = ref({
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  acceptTerms: ''
})

// Real-time validation functions
const validateFullName = () => {
  if (!form.value.fullName.trim()) {
    errors.value.fullName = 'Username is required!'
  } else {
    errors.value.fullName = ''
  }
}

const validatePassword = () => {
  if (!form.value.password.trim()) {
    errors.value.password = 'Password is required!'
  } else {
    errors.value.password = ''
  }
}

const validateConfirmPassword = () => {
  if (!form.value.confirmPassword.trim()) {
    errors.value.confirmPassword = 'Confirm Password is required!'
  } else if (form.value.password.trim() && form.value.confirmPassword.trim() && !isPasswordMatch.value) {
    errors.value.confirmPassword = 'Passwords do not match!'
  } else {
    errors.value.confirmPassword = ''
  }
}

// Computed properties
const isPasswordMatch = computed(() => {
  return form.value.password === form.value.confirmPassword
})

const passwordStrength = computed(() => {
  const password = form.value.password
  if (!password) return 0
  
  let strength = 0
  if (password.length >= 8) strength += 25
  if (/[a-z]/.test(password)) strength += 25
  if (/[A-Z]/.test(password)) strength += 25
  if (/[0-9]/.test(password)) strength += 25
  
  return strength
})

const passwordStrengthClass = computed(() => {
  const strength = passwordStrength.value
  if (strength < 25) return 'weak'
  if (strength < 50) return 'fair'
  if (strength < 75) return 'good'
  return 'strong'
})

const passwordStrengthText = computed(() => {
  const password = form.value.password
  if (!password) return ''
  
  const strength = passwordStrengthClass.value
  const texts = {
    weak: 'Weak',
    fair: 'Medium',
    good: 'Good',
    strong: 'Strong'
  }
  return texts[strength]
})

// Form validation
const validateForm = () => {
  // Clear previous errors
  errors.value.fullName = ''
  errors.value.email = ''
  errors.value.password = ''
  errors.value.confirmPassword = ''
  errors.value.acceptTerms = ''
  
  let isValid = true
  
  if (!form.value.fullName.trim()) {
    errors.value.fullName = 'Username is required!'
    isValid = false
  }
  
  if (!form.value.email.trim()) {
    errors.value.email = 'Email is required!'
    isValid = false
  } else {
    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(form.value.email.trim())) {
      errors.value.email = 'Please enter a valid email address!'
      isValid = false
    }
  }
  
  if (!form.value.password.trim()) {
    errors.value.password = 'Password is required!'
    isValid = false
  }
  
  if (!form.value.confirmPassword.trim()) {
    errors.value.confirmPassword = 'Confirm Password is required!'
    isValid = false
  }
  
  if (!form.value.acceptTerms) {
    errors.value.acceptTerms = 'You must accept the Terms of Use and Privacy Policy!'
    isValid = false
  }
  
  if (form.value.password.trim() && form.value.confirmPassword.trim() && !isPasswordMatch.value) {
    errors.value.confirmPassword = 'Passwords do not match!'
    isValid = false
  }
  
  if (form.value.password.trim() && (passwordStrengthClass.value === 'weak' || passwordStrengthClass.value === 'fair')) {
    errors.value.password = 'Password must be "Good" or "Strong" to register!'
    isValid = false
  }
  
  return isValid
}

const validateEmail = () => {
  if (!form.value.email.trim()) {
    errors.value.email = 'Email is required!'
    return
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(form.value.email.trim())) {
    errors.value.email = 'Please enter a valid email address!'
  } else {
    errors.value.email = ''
  }
}

// Simple form submit
const handleSignUp = () => {
  if (!validateForm()) {
    return
  }
  
  console.log('SignUp form submitted:', form.value)
  alert('SignUp form submitted! Check console for data.')
  
  form.value.fullName = ''
  form.value.email = ''
  form.value.password = ''
  form.value.confirmPassword = ''
  form.value.acceptTerms = false
  
  errors.value.fullName = ''
  errors.value.email = ''
  errors.value.password = ''
  errors.value.confirmPassword = ''
  errors.value.acceptTerms = ''
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100 p-5">
    <div class="bg-white rounded-2xl shadow-2xl p-10 w-full max-w-md relative">
        <div class="text-center mb-5">
          <div class="mb-4">
            <img src="../../assets/logo_greenbox.png" alt="Logo" class="mx-auto h-12 w-auto" />
          </div>
        </div>

      <form @submit.prevent="handleSignUp" class="mb-6">
        <div class="mb-5">
          <label for="fullName" class="block font-semibold text-gray-700 mb-2 text-xs">Username</label>
          <input
            id="fullName"
            v-model="form.fullName"
            @input="validateFullName"
            @blur="validateFullName"
            type="text"
            class="w-full px-4 py-2 border-2 border-gray-200 rounded-lg text-sm transition-all duration-200 focus:outline-none focus:ring-4 placeholder:text-left"
            :class="errors.fullName ? 'border-red-500 focus:border-red-500 focus:ring-red-100 placeholder:text-red-400' : 'border-gray-200 focus:border-green-500 focus:ring-green-100 placeholder:text-gray-400'"
            style="line-height: 1.5; display: flex; align-items: center;"
            placeholder="Enter your username"    
          />
          <div v-if="errors.fullName" class="text-red-500 text-xs mt-1">{{ errors.fullName }}</div>
        </div>

        <div class="mb-5">
          <label for="email" class="block font-semibold text-gray-700 mb-2 text-xs">Email</label>
          <input
            id="email"
            v-model="form.email"
            @input="validateEmail"
            @blur="validateEmail"
            type="text"
            class="w-full px-4 py-2 border-2 border-gray-200 rounded-lg text-sm transition-all duration-200 focus:outline-none focus:ring-4 placeholder:text-left"
            :class="errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-100 placeholder:text-red-400' : 'border-gray-200 focus:border-green-500 focus:ring-green-100 placeholder:text-gray-400'"
            style="line-height: 1.5; display: flex; align-items: center;"
            placeholder="Enter your email"
          />
          <div v-if="errors.email" class="text-red-500 text-xs mt-1">{{ errors.email }}</div>
        </div>

        <div class="mb-3">
          <label for="password" class="block font-semibold text-gray-700 mb-2 text-xs">Password</label>
          <div class="relative">
            <input
              id="password"
              v-model="form.password"
              @input="validatePassword"
              @blur="validatePassword"
              :type="showPassword ? 'text' : 'password'"
              class="w-full px-4 py-2 pr-12 border-2 border-gray-200 rounded-lg text-sm transition-all duration-200 focus:outline-none focus:ring-4 placeholder:text-left"
              :class="errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-100 placeholder:text-red-400' : 'border-gray-200 focus:border-green-500 focus:ring-green-100 placeholder:text-gray-400'"
              style="line-height: 1.5; display: flex; align-items: center;"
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
          <div v-if="form.password" class="mt-3">
            <div class="h-1 bg-gray-200 rounded-full overflow-hidden">
              <div 
                class="h-full transition-all duration-300"
                :class="{
                  'bg-red-500': passwordStrengthClass === 'weak',
                  'bg-orange-500': passwordStrengthClass === 'fair',
                  'bg-yellow-500': passwordStrengthClass === 'good',
                  'bg-green-500': passwordStrengthClass === 'strong'
                }"
                :style="{ width: passwordStrength + '%' }"
              ></div>
            </div>
            <span class="text-xs text-gray-500">{{ passwordStrengthText }}</span>
          </div>
          <div v-if="errors.password" class="text-red-500 text-xs mt-1">{{ errors.password }}</div>
        </div>

        <div class="mb-5">
          <label for="confirmPassword" class="block font-semibold text-gray-700 mb-2 text-xs">Confirm Password</label>
          <div class="relative">
            <input
              id="confirmPassword"
              v-model="form.confirmPassword"
              @input="validateConfirmPassword"
              @blur="validateConfirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              class="w-full px-4 py-2 pr-12 border-2 rounded-lg text-sm transition-all duration-200 focus:outline-none focus:ring-4 placeholder:text-left"
              :class="errors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-100 placeholder:text-red-400' : 'border-gray-200 focus:border-green-500 focus:ring-green-100 placeholder:text-gray-400'"
              style="line-height: 1.5; display: flex; align-items: center;"
              placeholder="Enter your password again"
            />
            <button
              type="button"
              @click="showConfirmPassword = !showConfirmPassword"
              class="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded transition-colors duration-200 flex items-center justify-center"
            >
              <i :class="showConfirmPassword ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
            </button>
          </div>
          <div v-if="errors.confirmPassword" class="text-red-500 text-xs mt-1">{{ errors.confirmPassword }}</div>
        </div>

        <div class="mb-6">
          <label class="flex items-center cursor-pointer">
            <div class="relative">
              <input
                v-model="form.acceptTerms"
                type="checkbox"
                class="sr-only"
              />
              <div 
                class="w-5 h-5 rounded border-2 border-gray-300 flex items-center justify-center transition-all duration-200"
                :class="form.acceptTerms ? 'bg-green-500 border-green-500' : 'bg-white border-gray-300'"
              >
                <svg 
                  v-if="form.acceptTerms"
                  class="w-3 h-3 text-white" 
                  fill="currentColor" 
                  viewBox="0 0 20 20"
                >
                  <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                </svg>
              </div>
            </div>
            <span class="ml-2 text-xs text-gray-600 leading-tight mt-0.5">
                I agree to
               <a href="" class="font-medium hover:underline" style="color: #10B981;">the Terms of Use</a> 
               and 
               <a href="" class="font-medium hover:underline" style="color: #10B981;">Privacy Policy</a>
            </span>
          </label>
          <div v-if="errors.acceptTerms" class="text-red-500 text-xs mt-1">{{ errors.acceptTerms }}</div>
        </div>

        <button
          type="submit"
          class="w-full text-white border-none py-3.5 rounded-lg text-sm font-semibold cursor-pointer transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-lg"
          style="background: #10B981;"
          @mouseenter="$event.target.style.background = '#059669'"
          @mouseleave="$event.target.style.background = '#10B981'"
        >
          Sign Up
        </button>
      </form>

      <div class="text-center pt-6">
        <p class="text-gray-600 text-xs">
            Already have an account?
           <router-link to="/login" class="font-semibold transition-colors duration-200 hover:underline" style="color: #10B981;">Login</router-link>
        </p>
      </div>
    </div>
  </div>
</template>