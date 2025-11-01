import { v4 as uuidv4 } from 'uuid'

/**
 * A simple task queue for sequential processing of async functions.
 * Ensures that only one task runs at a time.
 */
class TaskQueue {
  constructor(options = {}) {
    this.queue = []
    this.isProcessing = false
    this.delayBetweenTasks = options.delayBetweenTasks || 0 // Delay in ms
  }

  /**
   * Adds an async function to the queue for sequential execution.
   * @param {() => Promise<any>} taskFunction The async function to execute.
   * @returns {Promise<any>} A promise that resolves with the return value of the taskFunction.
   */
  add(taskFunction) {
    return new Promise((resolve, reject) => {
      this.queue.push({ id: uuidv4(), taskFunction, resolve, reject })
      this._process()
    })
  }

  /**
   * Processes the queue sequentially.
   * @private
   */
  async _process() {
    if (this.isProcessing || this.queue.length === 0) {
      return
    }

    this.isProcessing = true
    const task = this.queue[0] // Peek at the task

    try {
      const result = await task.taskFunction()
      task.resolve(result)
    } catch (error) {
      console.error(`❌ Task ${task.id} failed:`, error.message)
      task.reject(error)
    } finally {
      this.queue.shift() // Remove the processed task from the queue
      this.isProcessing = false

      if (this.queue.length > 0) {
        await new Promise((resolve) => setTimeout(resolve, this.delayBetweenTasks))
        this._process()
      }
    }
  }
}

export { TaskQueue }
