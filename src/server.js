require('dotenv').config()
const express    = require('express')
const mongoose   = require('mongoose')
const cors       = require('cors')
const helmet     = require('helmet')
const rateLimit  = require('express-rate-limit')

const authRoutes     = require('./routes/auth')
const bookingRoutes  = require('./routes/bookings')
const workshopRoutes = require('./routes/workshops')
const projectRoutes  = require('./routes/projects')
const contactRoutes  = require('./routes/contact')

const app  = express()
const PORT = process.env.PORT || 5000

// ── Security ───────────────────────────────
app.use(helmet())
app.use(cors({
  origin: [
    process.env.CLIENT_URL || 'http://localhost:3000',
    'http://localhost:3000',
  ],
  credentials: true,
}))

// ── Rate limiting ──────────────────────────
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 min
  max:      100,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many requests. Please try again later.' },
}))
app.use('/api/bookings', rateLimit({
  windowMs: 60 * 60 * 1000,   // 1 hr
  max:      10,
  message: { error: 'Booking limit reached. Please contact directly.' },
}))

// ── Body parser ────────────────────────────
app.use(express.json({ limit: '5mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Routes ─────────────────────────────────
app.use('/api/auth',      authRoutes)
app.use('/api/bookings',  bookingRoutes)
app.use('/api/workshops', workshopRoutes)
app.use('/api/projects',  projectRoutes)
app.use('/api/contact',   contactRoutes)

// ── Health check ───────────────────────────
app.get('/api/health', (_, res) => res.json({
  status: 'ok',
  env:    process.env.NODE_ENV,
  time:   new Date().toISOString(),
}))

// ── 404 ────────────────────────────────────
app.use((_, res) => res.status(404).json({ error: 'Route not found' }))

// ── Error handler ──────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message)
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  })
})

// ── Database + Start ───────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected')
    app.listen(PORT, () => console.log(`🚀 TRY-C API running on port ${PORT}`))
  })
  .catch(err => {
    console.error('❌ DB connection failed:', err.message)
    process.exit(1)
  })
