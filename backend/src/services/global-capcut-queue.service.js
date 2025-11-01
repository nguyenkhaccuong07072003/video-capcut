import { TaskQueue } from './task-queue.service.js'

/**
 * Global CapCut Task Queue
 *
 * Dùng chung cho tất cả CapCut APIs để tránh xung đột:
 * - custom-capcut.js
 * - template-capcut.js
 *
 * Đảm bảo chỉ 1 task CapCut chạy tại 1 thời điểm
 */
export const globalCapcutQueue = new TaskQueue({ delayBetweenTasks: 5000 })
