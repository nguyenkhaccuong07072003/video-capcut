// Mock Authentication Service
class AuthService {
  constructor() {
    // Mock users database
    this.users = [
      { id: 1, username: 'admin', password: 'admin123', name: 'Administrator' },
      { id: 2, username: 'user', password: 'user123', name: 'Regular User' },
      { id: 3, username: 'test', password: 'test123', name: 'Test User' }
    ]
    
    // Current logged in user
    this.currentUser = null
  }

  // Mock login API
  async login(credentials) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const { username, password } = credentials
        
        // Find user
        const user = this.users.find(u => 
          u.username === username && u.password === password
        )
        
        if (user) {
          this.currentUser = user
          resolve({
            success: true,
            message: 'Login successful',
            user: {
              id: user.id,
              username: user.username,
              name: user.name
            },
            token: 'mock-jwt-token-' + Date.now()
          })
        } else {
          reject({
            success: false,
            message: 'Invalid username or password'
          })
        }
      }, 1000) // Simulate network delay
    })
  }

  // Mock logout API
  async logout() {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.currentUser = null
        resolve({
          success: true,
          message: 'Logout successful'
        })
      }, 500)
    })
  }

  // Check if user is logged in
  isLoggedIn() {
    return this.currentUser !== null
  }

  // Get current user
  getCurrentUser() {
    return this.currentUser
  }
}

// Export singleton instance
export default new AuthService()
