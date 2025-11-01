const createCapcutProject = (projectName, defaultPath, targetPath) => {
  const latestDefaultPath = localStorage.getItem('defaultPath') || defaultPath
  const latestTargetPath = localStorage.getItem('targetPath') || targetPath

  window.electron.send('create-project', {
    projectName: projectName,
    defaultPath: latestDefaultPath,
    targetPath: latestTargetPath
  })

  return new Promise((resolve) => {
    window.electron.receive('project-created', function (data) {
      resolve(data)
    })
  })
}

export default createCapcutProject
