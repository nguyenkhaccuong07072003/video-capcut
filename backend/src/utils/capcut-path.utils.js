import os from 'os'

/**
 * Get current username from system
 * @returns {string} Current username
 */
export function getCurrentUsername() {
  try {
    return os.userInfo().username
  } catch (error) {
    console.error('Error getting username:', error)
    return 'Admin' 
  }
}

/**
 * Get CapCut paths for current user with environment variable overrides
 * @param {string} username - Optional username, defaults to current user
 * @returns {object} CapCut paths object
 */
export function getCapCutPaths(username = null) {
  const currentUser = username || getCurrentUsername()
  
  const paths = {
    capcutPath: process.env.CAPCUT_PATH || `C:\\Users\\${currentUser}\\AppData\\Local\\CapCut\\Apps\\CapCut.exe`,
    defaultPath: process.env.DEFAULT_PATH || `C:\\Users\\${currentUser}\\Desktop\\clone`,
    targetPath: process.env.TARGET_PATH || `C:\\Users\\${currentUser}\\AppData\\Local\\CapCut\\User Data\\Projects\\com.lveditor.draft`,
    templatePath: process.env.TEMPLATE_PATH || `C:\\Template Capcut`,
    effectPath: process.env.EFFECT_PATH || `C:\\Users\\${currentUser}\\AppData\\Local\\CapCut\\User Data\\Cache\\effect`
  }
  
  return paths
}

/**
 * Get system information
 * @returns {object} System info
 */
export function getSystemInfo() {
  try {
    const userInfo = os.userInfo()
    return {
      username: userInfo.username,
      pcName: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      homedir: os.homedir(),
      tempdir: os.tmpdir()
    }
  } catch (error) {
    console.error('Error getting system info:', error)
    return {
      username: 'Admin',
      pcName: 'Unknown',
      platform: 'win32',
      arch: 'x64',
      homedir: 'C:\\Users\\Admin',
    }
  }
}


