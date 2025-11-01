import sqlite3 from 'sqlite3'
import { config } from '../../config/app.config.js'
import path from 'path'
import fs from 'fs'

// Enable verbose mode for debugging
sqlite3.verbose()

class Database {
  constructor() {
    this.db = null
  }

  async connect() {
    return new Promise((resolve, reject) => {
      // Use config.database.path instead of hard-coded path
      const dbPath = path.resolve(config.database.path)

      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          console.error('Error connecting to SQLite database:', err.message)
          reject(err)
        } else {
          console.log('✅ Connected to SQLite database:', dbPath)
          this.initializeTables()
          resolve()
        }
      })
    })
  }

  async initializeTables() {
    const tables = [
      // Request logs table for tracking với UUID
      `CREATE TABLE IF NOT EXISTS request_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id TEXT NOT NULL,
        endpoint TEXT NOT NULL,
        method TEXT NOT NULL,
        user_agent TEXT,
        ip_address TEXT,
        request_data TEXT,
        response_status INTEGER,
        response_time_ms INTEGER,
        created_at DATETIME DEFAULT (datetime('now', 'localtime'))
      )`,

      // Effects table
      `CREATE TABLE IF NOT EXISTS effects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        path TEXT,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT (datetime('now', 'localtime')),
        updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
      )`,

      // Transitions table
      `CREATE TABLE IF NOT EXISTS transitions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        path TEXT,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT (datetime('now', 'localtime')),
        updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
      )`,

      // Animations table
      `CREATE TABLE IF NOT EXISTS animations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('in', 'out', 'group')),
        path TEXT,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT (datetime('now', 'localtime')),
        updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
      )`,

      // Wishlists table
      `CREATE TABLE IF NOT EXISTS wishlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT (datetime('now', 'localtime'))
      )`,

      // Wishlist items table
      `CREATE TABLE IF NOT EXISTS wishlist_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        wishlist_id INTEGER NOT NULL,
        item_id INTEGER NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('effect', 'transition', 'animation-in', 'animation-out', 'animation-combo')),
        created_at DATETIME DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (wishlist_id) REFERENCES wishlists (id) ON DELETE CASCADE
      )`,

      // Template config table for storing template version information
      `CREATE TABLE IF NOT EXISTS template_config (
        id VARCHAR(50) PRIMARY KEY DEFAULT 'default',
        template_content TEXT NOT NULL,
        version VARCHAR(20),
        created_at DATETIME DEFAULT (datetime('now', 'localtime')),
        updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
      )`
    ]

    for (const tableSQL of tables) {
      await this.run(tableSQL)
    }

    // Insert default data for all tables
    await this.insertDefaultData()

    console.log('✅ Database tables initialized')
  }

  async insertDefaultData() {
    try {
      // Insert default effects
      const existingEffects = await this.get('SELECT COUNT(*) as count FROM effects')
      if (existingEffects.count === 0) {
        await this.run(`INSERT INTO effects (name, path) VALUES (?, ?)`, ['None', ''])
        console.log('✅ Default effects data inserted')
      }

      // Insert default transitions
      const existingTransitions = await this.get('SELECT COUNT(*) as count FROM transitions')
      if (existingTransitions.count === 0) {
        await this.run(`INSERT INTO transitions (name, path) VALUES (?, ?)`, ['Cut', ''])
        console.log('✅ Default transitions data inserted')
      }

      // Insert default animations
      const existingAnimations = await this.get('SELECT COUNT(*) as count FROM animations')
      if (existingAnimations.count === 0) {
        const defaultAnimations = [
          {
            name: 'None',
            type: 'in',
            path: ''
          },
          {
            name: 'None',
            type: 'out',
            path: ''
          },
          {
            name: 'None',
            type: 'group',
            path: ''
          }
        ]

        for (const animation of defaultAnimations) {
          await this.run(`INSERT INTO animations (name, type, path) VALUES (?, ?, ?)`, [
            animation.name,
            animation.type,
            animation.path
          ])
        }
      }

      // Insert default template config
      const existingTemplateConfig = await this.get('SELECT COUNT(*) as count FROM template_config')
      if (existingTemplateConfig.count === 0) {
        try {
          const defaultTemplatePath = path.join(
            process.cwd(),
            '../common/project/capcut-export/draft_content_default.json'
          )
          const templateContent = await fs.promises.readFile(defaultTemplatePath, 'utf8')
          const templateData = JSON.parse(templateContent)
          const version = templateData.last_modified_platform.app_version || '1.0.0'

          await this.run(
            `INSERT INTO template_config (id, template_content, version) VALUES (?, ?, ?)`,
            ['default', templateContent, version]
          )
        } catch (error) {
          console.error('Error reading default template file:', error)
          // Insert empty template if file not found
          await this.run(
            `INSERT INTO template_config (id, template_content, version) VALUES (?, ?, ?)`,
            ['default', '{}', '1.0.0']
          )
        }
      }
    } catch (error) {
      console.error('Error inserting default data:', error)
    }
  }

  async run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) {
          console.error('Database run error:', err.message)
          reject(err)
        } else {
          resolve({ id: this.lastID, changes: this.changes })
        }
      })
    })
  }

  async get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          console.error('Database get error:', err.message)
          reject(err)
        } else {
          resolve(row)
        }
      })
    })
  }

  async all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          console.error('Database all error:', err.message)
          reject(err)
        } else {
          resolve(rows)
        }
      })
    })
  }

  async close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          console.error('Error closing database:', err.message)
          reject(err)
        } else {
          console.log('✅ Database connection closed')
          resolve()
        }
      })
    })
  }
}

// Export singleton instance
export const database = new Database()
