export interface Statement {
  bind(...values: (number | string)[]): Statement
  first<T = unknown>(): Promise<T | null>
  all(): Promise<{ results: unknown[] }>
  run(): Promise<{ meta: { changes: number } }>
}

interface Env {
  DB: { prepare(sql: string): Statement }
  LOGIN_LIMIT: { limit(x: { key: string }): Promise<{ success: boolean }> }
  BOOTSTRAP_SECRET: string
}
type User = {
  id: string
  name: string
  username: string
  role: 'teacher' | 'student'
  password_hash: string
  salt: string
}
const enc = new TextEncoder()
const hex = (b: ArrayBuffer) =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
const digest = async (s: string) =>
  hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
async function passwordHash(password: string, salt: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: enc.encode(salt),
        iterations: 210000,
      },
      key,
      256,
    ),
  )
}
const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  })
const fail = (message: string, status = 400) => json({ error: message }, status)
const str = (x: unknown, max = 100) =>
  typeof x === 'string' ? x.trim().slice(0, max) : ''
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      const url = new URL(req.url),
        path = url.pathname
      if (!path.startsWith('/api/'))
        return new Response('Not found', { status: 404 })
      if (req.method !== 'GET' && req.headers.get('Origin') !== url.origin)
        return fail('Origem inválida.', 403)
      const input: unknown =
        req.method === 'POST' ? await req.json().catch(() => null) : {}
      if (!input || typeof input !== 'object' || Array.isArray(input))
        return fail('Dados inválidos.')
      const body = input as Record<string, unknown>
      if (req.method === 'POST' && path === '/api/bootstrap') {
        if (
          !env.BOOTSTRAP_SECRET ||
          str(body.secret, 256) !== env.BOOTSTRAP_SECRET
        )
          return fail('Código inválido.', 403)
        const name = str(body.name),
          username = str(body.username, 80).toLowerCase(),
          password = String(body.password || '')
        if (!name || !username || password.length < 10 || password.length > 200)
          return fail(
            'Preencha os campos; a senha deve ter pelo menos 10 caracteres.',
          )
        const salt = crypto.randomUUID(),
          hash = await passwordHash(password, salt)
        const result = await env.DB.prepare(
          "INSERT INTO users(id,name,username,role,password_hash,salt) SELECT ?,?,?,'teacher',?,? WHERE NOT EXISTS (SELECT 1 FROM users)",
        )
          .bind(crypto.randomUUID(), name, username, hash, salt)
          .run()
        if (!result.meta.changes)
          return fail('A configuração inicial já foi concluída.', 409)
        return json({ ok: true })
      }
      if (req.method === 'POST' && path === '/api/login') {
        const limit = await env.LOGIN_LIMIT.limit({
          key: req.headers.get('CF-Connecting-IP') || 'unknown',
        })
        if (!limit.success)
          return fail('Muitas tentativas. Aguarde um minuto.', 429)
        const username = str(body.username, 80).toLowerCase(),
          password = String(body.password || '').slice(0, 200)
        const user = await env.DB.prepare(
          'SELECT * FROM users WHERE username = ?',
        )
          .bind(username)
          .first<User>()
        const computed = await passwordHash(
          password,
          user?.salt || 'dummy-salt',
        )
        if (!user || computed !== user.password_hash)
          return fail('Usuário ou senha inválidos.', 401)
        const token = crypto.randomUUID() + crypto.randomUUID(),
          expires = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7
        await env.DB.prepare('INSERT INTO sessions VALUES(?,?,?)')
          .bind(await digest(token), user.id, expires)
          .run()
        return json({ name: user.name, role: user.role }, 200, {
          'Set-Cookie': `session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`,
        })
      }
      const token =
        req.headers.get('Cookie')?.match(/(?:^|;\s*)session=([^;]+)/)?.[1] || ''
      const tokenHash = await digest(token)
      const user = token
        ? await env.DB.prepare(
            'SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?',
          )
            .bind(tokenHash, Math.floor(Date.now() / 1000))
            .first<User>()
        : null
      if (!user) return fail('Entre para continuar.', 401)
      if (path === '/api/me' && req.method === 'GET')
        return json({ name: user.name, role: user.role })
      if (path === '/api/logout' && req.method === 'POST') {
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?')
          .bind(tokenHash)
          .run()
        return json({ ok: true }, 200, {
          'Set-Cookie':
            'session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
        })
      }
      if (path === '/api/data' && req.method === 'GET') {
        if (user.role === 'teacher') {
          const [subjects, students, enrollments, grades] = await Promise.all([
            env.DB.prepare(
              'SELECT id,name FROM subjects WHERE teacher_id=? ORDER BY name',
            )
              .bind(user.id)
              .all(),
            env.DB.prepare(
              "SELECT id,name,username FROM users WHERE role='student' ORDER BY name",
            ).all(),
            env.DB.prepare(
              'SELECT e.subject_id,e.student_id FROM enrollments e JOIN subjects s ON s.id=e.subject_id WHERE s.teacher_id=?',
            )
              .bind(user.id)
              .all(),
            env.DB.prepare(
              'SELECT g.* FROM grades g JOIN subjects s ON s.id=g.subject_id WHERE s.teacher_id=? ORDER BY g.created_at DESC',
            )
              .bind(user.id)
              .all(),
          ])
          return json({
            subjects: subjects.results,
            students: students.results,
            enrollments: enrollments.results,
            grades: grades.results,
          })
        }
        const [subjects, grades] = await Promise.all([
          env.DB.prepare(
            'SELECT s.id,s.name,u.name AS teacher FROM subjects s JOIN enrollments e ON e.subject_id=s.id JOIN users u ON u.id=s.teacher_id WHERE e.student_id=? ORDER BY s.name',
          )
            .bind(user.id)
            .all(),
          env.DB.prepare(
            'SELECT id,subject_id,label,score,created_at FROM grades WHERE student_id=? ORDER BY created_at DESC',
          )
            .bind(user.id)
            .all(),
        ])
        return json({ subjects: subjects.results, grades: grades.results })
      }
      if (user.role !== 'teacher' || req.method !== 'POST')
        return fail('Acesso negado.', 403)
      if (path === '/api/students') {
        const name = str(body.name),
          username = str(body.username, 80).toLowerCase(),
          password = String(body.password || '')
        if (!name || !username || password.length < 10 || password.length > 200)
          return fail(
            'Preencha os campos; a senha deve ter pelo menos 10 caracteres.',
          )
        const salt = crypto.randomUUID()
        await env.DB.prepare(
          "INSERT INTO users(id,name,username,role,password_hash,salt) VALUES(?,?,?,'student',?,?)",
        )
          .bind(
            crypto.randomUUID(),
            name,
            username,
            await passwordHash(password, salt),
            salt,
          )
          .run()
        return json({ ok: true })
      }
      if (path === '/api/subjects') {
        const name = str(body.name)
        if (!name) return fail('Informe o nome da disciplina.')
        await env.DB.prepare(
          'INSERT INTO subjects(id,name,teacher_id) VALUES(?,?,?)',
        )
          .bind(crypto.randomUUID(), name, user.id)
          .run()
        return json({ ok: true })
      }
      const subject = str(body.subject_id, 64),
        student = str(body.student_id, 64)
      const owns = await env.DB.prepare(
        'SELECT id FROM subjects WHERE id=? AND teacher_id=?',
      )
        .bind(subject, user.id)
        .first()
      if (!owns) return fail('Disciplina não encontrada.', 404)
      if (path === '/api/enrollments') {
        const s = await env.DB.prepare(
          "SELECT id FROM users WHERE id=? AND role='student'",
        )
          .bind(student)
          .first()
        if (!s) return fail('Aluno não encontrado.')
        await env.DB.prepare('INSERT INTO enrollments VALUES(?,?)')
          .bind(subject, student)
          .run()
        return json({ ok: true })
      }
      if (path === '/api/grades') {
        const label = str(body.label),
          score =
            typeof body.score === 'number'
              ? body.score
              : typeof body.score === 'string' && body.score.trim()
                ? Number(body.score)
                : NaN
        if (
          !label ||
          body.score === '' ||
          !Number.isFinite(score) ||
          score < 0 ||
          score > 10
        )
          return fail('Informe uma avaliação e uma nota de 0 a 10.')
        const enrollment = await env.DB.prepare(
          'SELECT 1 FROM enrollments WHERE subject_id=? AND student_id=?',
        )
          .bind(subject, student)
          .first()
        if (!enrollment) return fail('Aluno não matriculado.')
        await env.DB.prepare(
          'INSERT INTO grades(id,subject_id,student_id,label,score) VALUES(?,?,?,?,?)',
        )
          .bind(crypto.randomUUID(), subject, student, label, score)
          .run()
        return json({ ok: true })
      }
      return fail('Não encontrado.', 404)
    } catch (err) {
      console.error(err)
      return fail(
        'Não foi possível concluir. Verifique se o registro já existe e tente novamente.',
        500,
      )
    }
  },
}
