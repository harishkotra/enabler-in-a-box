import { Hono } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import type { Context } from 'hono'
import {
  createCardStepSession,
  getCardStepSession,
  updateCardStepSession,
  registerTrid,
  getTrid,
  listTrids,
  enrollAgent,
  getEnrollment,
  listEnrollments,
  getSandboxConfig,
  getEnablerInfo,
  listEnablers,
} from './services/enabler.js'

const app = new Hono()

// Static demo UI (showcase page) — served from ./demo
app.use('/demo/*', serveStatic({ root: './' }))
app.get('/demo', serveStatic({ path: './demo/index.html' }))

app.get('/health', (c: Context) =>
  c.json({ status: 'ok', timestamp: new Date().toISOString(), version: '0.1.0' })
)

// List supported enablers
app.get('/enablers', async (c: Context) => {
  const enablers = listEnablers().map(t => getEnablerInfo(t))
  return c.json({ enablers })
})

// Get enabler info
app.get('/enablers/:type', async (c: Context) => {
  const type = c.req.param('type') as string
  const info = getEnablerInfo(type)
  if (!info) {
    return c.json({ code: 'not_found', detail: `Enabler ${type} not found` }, 404)
  }
  return c.json({ enabler: info })
})

// Sandbox config
app.get('/sandbox', async (c: Context) => {
  const config = getSandboxConfig()
  return c.json({ sandbox: config })
})

// Create card step session
app.post('/card-step/sessions', async (c: Context) => {
  const body = await c.req.json()
  const enablerType = body.enablerType || 'vgs'
  const session = createCardStepSession(enablerType)
  return c.json({ session }, 201)
})

// Get card step session
app.get('/card-step/sessions/:id', async (c: Context) => {
  const id = c.req.param('id') as string
  const session = getCardStepSession(id)
  if (!session) {
    return c.json({ code: 'not_found', detail: `Session ${id} not found` }, 404)
  }
  return c.json({ session })
})

// Update card step session (simulate card entry)
app.put('/card-step/sessions/:id', async (c: Context) => {
  const id = c.req.param('id') as string
  const body = await c.req.json()
  const session = updateCardStepSession(id, body)
  if (!session) {
    return c.json({ code: 'not_found', detail: `Session ${id} not found` }, 404)
  }
  return c.json({ session })
})

// Register TRID
app.post('/trids', async (c: Context) => {
  const body = await c.req.json()
  const enablerType = body.enablerType || 'vgs'
  const companyName = body.companyName || 'Demo Company'
  const trid = registerTrid(enablerType, companyName)
  return c.json({ trid }, 201)
})

// List TRIDs
app.get('/trids', async (c: Context) => {
  const trids = listTrids()
  return c.json({ trids })
})

// Get TRID
app.get('/trids/:id', async (c: Context) => {
  const id = c.req.param('id') as string
  const trid = getTrid(id)
  if (!trid) {
    return c.json({ code: 'not_found', detail: `TRID ${id} not found` }, 404)
  }
  return c.json({ trid })
})

// Enroll agent
app.post('/enrollments', async (c: Context) => {
  const body = await c.req.json()
  const trid = body.trid || '40010092347'
  const agentName = body.agentName || 'Demo Agent'
  const enrollment = enrollAgent(trid, agentName)
  return c.json({ enrollment }, 201)
})

// List enrollments
app.get('/enrollments', async (c: Context) => {
  const enrollments = listEnrollments()
  return c.json({ enrollments })
})

// Get enrollment
app.get('/enrollments/:id', async (c: Context) => {
  const id = c.req.param('id') as string
  const enrollment = getEnrollment(id)
  if (!enrollment) {
    return c.json({ code: 'not_found', detail: `Enrollment ${id} not found` }, 404)
  }
  return c.json({ enrollment })
})

export default app