import express from 'express'
import pino from 'pino'
const app = express()
const log = pino()
app.use(express.json())

app.get('/health', (_req,res)=> res.json({ok:true}))

app.post('/invoice', async (req, res) => {
  const { invoiceId } = req.body || {}
  if(!invoiceId) return res.status(400).json({error:'invoiceId required'})
  // TODO: fetch Firestore data with service account and render HTML -> PDF (Playwright)
  log.info({ invoiceId }, 'Render invoice requested')
  // Stub response for now
  res.json({ status: 'queued', invoiceId })
})

const port = process.env.PORT || 8080
app.listen(port, ()=> log.info(`pdf-service listening on ${port}`))
