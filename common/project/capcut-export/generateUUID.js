function generateUUID() {
    const pattern = 'XXXXXXXX-XXXX-4XXX-XXXX-XXXXXXXXXXXX'
    return pattern.replace(/X/g, function () {
      return Math.floor(Math.random() * 16)
        .toString(16)
        .toUpperCase()
    })
  }

export default generateUUID
