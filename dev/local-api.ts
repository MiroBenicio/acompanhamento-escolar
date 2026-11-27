import { mkdirSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import type { Plugin } from 'vite'
import worker, { type Statement } from '../worker/index.ts'

export function localApi(): Plugin {
  return {
    name: 'caderno-local-api',
    configureServer(server) {
      const storage = new URL('./.data/', import.meta.url)
      mkdirSync(storage, { recursive: true })
      const db = new DatabaseSync(new URL('caderno.sqlite', storage))
      db.exec('PRAGMA foreign_keys=ON')
      if (
        !db.prepare('SELECT 1 FROM sqlite_schema WHERE name = ?').get('users')
      ) {
        db.exec('BEGIN')
        try {
          db.exec(
            readFileSync(
              new URL('../migrations/0001_initial.sql', import.meta.url),
              'utf8',
            ),
          )
          db.exec('COMMIT')
        } catch (error) {
          db.exec('ROLLBACK')
          throw error
        }
      }
      server.httpServer?.once('close', () => db.close())
      const env = {
        DB: {
          prepare(sql: string): Statement {
            const statement = db.prepare(sql)
            let values: (string | number)[] = []
            return {
              bind(...args) {
                values = args
                return this
              },
              async first<T>() {
                return (statement.get(...values) as T | undefined) ?? null
              },
              async all() {
                return { results: statement.all(...values) }
              },
              async run() {
                return {
                  meta: { changes: Number(statement.run(...values).changes) },
                }
              },
            }
          },
        },
        BOOTSTRAP_SECRET: 'caderno-local',
        LOGIN_LIMIT: {
          async limit() {
            return { success: true }
          },
        },
      }
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        try {
          const chunks: Uint8Array[] = []
          for await (const chunk of req) chunks.push(chunk)
          const headers = new Headers()
          for (const [name, value] of Object.entries(req.headers)) {
            if (value !== undefined)
              headers.set(name, Array.isArray(value) ? value.join(', ') : value)
          }
          const url = new URL(req.url, 'http://' + req.headers.host)
          const response = await worker.fetch(
            new Request(url, {
              method: req.method,
              headers,
              body: chunks.length
                ? new Uint8Array(Buffer.concat(chunks))
                : undefined,
            }),
            env,
          )
          res.statusCode = response.status
          response.headers.forEach((value, name) => {
            res.setHeader(
              name,
              name === 'set-cookie' ? value.replace('; Secure', '') : value,
            )
          })
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
