const openCapcutApp = (currentProject, capcutPath) => {
  let projectPath = currentProject.value.path

  if (window.electron.getPlatform() === 'win32') {
    projectPath = projectPath.replace(/\\\\/g, '\\')
  }
  if (window.electron) {
    window.electron.send('open-capcut-app', {
      projectPath: projectPath,
      capcutPath: capcutPath
    })
  }
}

export default openCapcutApp
