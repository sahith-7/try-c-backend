const express = require('express')
const router  = express.Router()
const jwt     = require('jsonwebtoken')
const { User } = require('../models')
const auth    = require('../middleware/auth')

// ── POST /api/auth/login ───────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' })

    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) return res.status(401).json({ error: 'Invalid credentials' })

    const match = await user.comparePassword(password)
    if (!match) return res.status(401).json({ error: 'Invalid credentials' })

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    })
    res.json({ token, user: { name: user.name, email: user.email, role: user.role } })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/auth/verify ───────────────────
router.get('/verify', auth, (req, res) => {
  res.json({ user: { name: req.user.name, email: req.user.email, role: req.user.role } })
})

module.exports = router
