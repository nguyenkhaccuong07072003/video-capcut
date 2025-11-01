// c:/lxtung/new/green-video-capcut-v2/common/automation/automation.js
import fs from 'fs'
import path from 'path'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Validates the path to a PowerShell script.
 * @param {string} scriptPath The full path to the script file.
 * @returns {string} The validated path.
 * @throws {Error} If the script is not found.
 */
function getValidatedScriptPath(scriptPath) {
  if (!fs.existsSync(scriptPath)) {
    console.error(`PowerShell script not found at path: ${scriptPath}`)
    throw new Error(`Script not found: ${path.basename(scriptPath)}`)
  }
  return scriptPath
}

/**
 * Executes a PowerShell script with a timeout.
 * @param {string} scriptPath The full path to the script file.
 * @param {string[]} args Arguments to pass to the PowerShell script.
 * @param {string} processName A descriptive name for the process (e.g., "Automation").
 * @param {number} [timeout=POWERSHELL_TIMEOUT_MS] Timeout in milliseconds.
 * @returns {Promise<{success: boolean, output?: string, error?: string, exitCode: number}>}
 */
export function executePowerShellScript(scriptPath, args, processName) {
  return new Promise((resolve, reject) => {
    let validatedPath
    try {
      validatedPath = getValidatedScriptPath(scriptPath)
    } catch (error) {
      return reject({ success: false, error: error.message, exitCode: -1 })
    }
    const allArgs = ['-ExecutionPolicy', 'Bypass', '-File', validatedPath, ...args]
    console.log(`[${processName}] Starting PowerShell: powershell.exe ${allArgs.join(' ')}`)
    const powershell = spawn('powershell.exe', allArgs)
    let output = ''
    let errorOutput = ''

    powershell.stdout.on('data', (data) => {
      const dataStr = data.toString()
      output += dataStr
      // stream logs to console for visibility
      const line = dataStr.endsWith('\n') ? dataStr.slice(0, -1) : dataStr
      if (line) console.log(`[${processName}] ${line}`)
    })

    powershell.stderr.on('data', (data) => {
      const dataStr = data.toString()
      errorOutput += dataStr
      const line = dataStr.endsWith('\n') ? dataStr.slice(0, -1) : dataStr
      if (line) console.error(`[${processName} ERROR] ${line}`)
    })

    powershell.on('close', (code) => {
      console.log(`[${processName}] PowerShell exited with code ${code}`)
      if (code === 0) {
        resolve({ success: true, output, exitCode: code })
      } else {
        reject({ success: false, error: errorOutput || output, exitCode: code })
      }
    })

    powershell.on('error', (err) => {
      console.error(`Failed to start PowerShell process for ${processName}.`, err)
      reject({ success: false, error: `Failed to start PowerShell: ${err.message}`, exitCode: -1 })
    })
  })
}

const DEFAULT_API_URL = process.env.URL_COMPARE_IMAGE

/**
 * Runs the main CapCut automation script for exporting a project.
 * @param {object} params
 * @param {string} params.scriptPath Full path to the 'run-automation.ps1' script.
 * @param {string} params.capcutPath Path to CapCut.exe.
 * @param {string} params.projectName The name of the project to export.
 * @param {number} [params.windowWidth=1280]
 * @param {number} [params.windowHeight=720]
 * @param {string} [params.apiUrl] URL for image comparison API.
 * @returns {Promise<any>}
 */
export function runAutomation(params) {
  const {
    scriptPath,
    capcutPath,
    projectName,
    windowWidth = 1280,
    windowHeight = 720,
    apiUrl = DEFAULT_API_URL
  } = params

  const steps = [
    { Name: 'search', Text: projectName },
    { Name: 'select-project', Text: '' },
    { Name: 'export', Text: '' },
    { Name: 'confirm-export', Text: '' }
  ]
  const stepsJson = JSON.stringify(steps)

  const args = [
    '-CapCutPath',
    capcutPath,
    '-StepsJson',
    stepsJson,
    '-MainWindowWidth',
    windowWidth.toString(),
    '-MainWindowHeight',
    windowHeight.toString()
  ]
  if (apiUrl) {
    args.push('-ApiUrl', apiUrl)
  }

  return executePowerShellScript(scriptPath, args, `Automation for ${projectName}`)
}

/**
 * Runs the caption automation script.
 * @param {object} params
 * @param {string} params.scriptPath Full path to the 'caption-automation.ps1' script.
 * @param {string} params.capcutPath Path to CapCut.exe.
 * @param {string} params.projectName The name of the project.
 * @param {string} [params.captionTemplate] The name of the caption template image.
 * @param {number} [params.windowWidth=1280]
 * @param {number} [params.windowHeight=720]
 * @param {string} [params.apiUrl] URL for image comparison API.
 * @returns {Promise<any>}
 */
export function runCaptionAutomation(params) {
  const {
    scriptPath,
    capcutPath,
    projectName,
    captionTemplate,
    windowWidth = 1280,
    windowHeight = 720,
    apiUrl = DEFAULT_API_URL
  } = params

  const args = [
    '-CapCutPath',
    capcutPath,
    '-ProjectName',
    projectName,
    '-MainWindowWidth',
    windowWidth.toString(),
    '-MainWindowHeight',
    windowHeight.toString()
  ]

  if (captionTemplate) {
    args.push('-CaptionTemplate', captionTemplate)
  }
  if (apiUrl) {
    args.push('-ApiUrl', apiUrl)
  }
  if (projectName) {
    const steps = [
      { X: 965, Y: 555, Name: 'search', Text: projectName },
      { X: 280, Y: 620, Name: 'select-project', Text: '' }
    ]
    const stepsJson = JSON.stringify(steps)
    args.push('-StepsJson', stepsJson)
  }

  return executePowerShellScript(scriptPath, args, `Caption Automation for ${projectName}`)
}

/**
 * Gets the base path for automation assets (scripts, images).
 * @returns {string} The full path to the automation asset directory.
 */
export function getAutomationAssetsPath() {
  return __dirname
}
