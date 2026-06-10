const express = require('express')
const router  = express.Router()
const QRCode  = require('qrcode')
const { v4: uuidv4 } = require('uuid')
const Booking = require('../models/Booking')
const auth    = require('../middleware/auth')
const nodemailer = require('nodemailer')

// ── Amount map ─────────────────────────────
const AMOUNTS = {
  'Intro to AI — ₹999':        999,
  'AI + ML Bootcamp — ₹1,999': 1999,
  'Full AI Course — ₹4,999':   4999,
  'Custom Workshop':            0,
}

// ── Mailer ─────────────────────────────────
const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
})

async function sendConfirmationEmail(booking) {
  try {
    await mailer.sendMail({
      from:    `"TRY-C Workshops" <${process.env.SMTP_USER}>`,
      to:      booking.email,
      subject: `Booking Received — ${booking.bookingId}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:32px;color:#141414">
          <h2 style="color:#F47B20;font-size:1.5rem;margin-bottom:8px">TRY-C Workshop</h2>
          <p style="color:#525252;margin-bottom:24px">Hi ${booking.coordinator},</p>
          <p>Your booking request has been received. Please complete payment to confirm your slot.</p>
          <div style="background:#F5F5F5;border-radius:10px;padding:20px;margin:20px 0">
            <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
            <p><strong>Workshop:</strong> ${booking.workshopType}</p>
            <p><strong>College:</strong> ${booking.collegeName}</p>
            <p><strong>Date:</strong> ${new Date(booking.date).toDateString()}</p>
            <p><strong>Amount:</strong> ₹${booking.amount.toLocaleString()}</p>
            <p><strong>UPI ID:</strong> ${process.env.UPI_ID}</p>
          </div>
          <p>After payment, upload your screenshot at <a href="${process.env.CLIENT_URL}#payment">${process.env.CLIENT_URL}</a></p>
          <p style="margin-top:24px;color:#A3A3A3;font-size:12px">TRY-C · Uttarakhand, India · sahithkali@gmail.com</p>
        </div>
      `,
    })
  } catch (e) {
    console.warn('Email not sent:', e.message)
  }
}

// ── POST /api/bookings — create booking ────
router.post('/', async (req, res) => {
  try {
    const { collegeName, coordinator, email, phone, workshopType, date, students, notes } = req.body
    if (!collegeName || !coordinator || !email || !phone || !workshopType || !date || !students) {
      return res.status(400).json({ error: 'All required fields must be filled.' })
    }

    const amount    = AMOUNTS[workshopType] ?? 0
    const bookingId = 'TRC-' + new Date().getFullYear() + '-' + uuidv4().slice(0, 6).toUpperCase()

    // Generate UPI deeplink + QR
    const upiLink = `upi://pay?pa=${process.env.UPI_ID}&pn=${encodeURIComponent(process.env.UPI_NAME)}&am=${amount}&cu=INR&tn=${encodeURIComponent(bookingId)}`
    const qrCode  = await QRCode.toDataURL(upiLink, {
      width: 300, margin: 2,
      color: { dark: '#141414', light: '#FFFFFF' },
    })

    const booking = await Booking.create({
      bookingId, collegeName, coordinator, email, phone,
      workshopType, date: new Date(date), students: Number(students),
      notes: notes || '', amount, qrCode, upiLink,
      status: 'payment_pending',
    })

    // Send confirmation email async — don't block response
    sendConfirmationEmail(booking)

    res.status(201).json({
      bookingId: booking.bookingId,
      amount:    booking.amount,
      qrCode:    booking.qrCode,
      upiLink:   booking.upiLink,
      status:    booking.status,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create booking.' })
  }
})

// ── GET /api/bookings — admin: list all ───
router.get('/', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query
    const filter = status ? { status } : {}
    const bookings = await Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
    const total = await Booking.countDocuments(filter)
    res.json({ bookings, total, page: Number(page) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── PATCH /api/bookings/:id — admin: update status ──
router.patch('/:id', auth, async (req, res) => {
  try {
    const { status, paymentScreenshot } = req.body
    const update = { status }
    if (status === 'confirmed') {
      update.paymentVerifiedAt = new Date()
      update.paymentVerifiedBy = req.user.email
    }
    if (paymentScreenshot) update.paymentScreenshot = paymentScreenshot
    const booking = await Booking.findByIdAndUpdate(req.params.id, update, { new: true })
    if (!booking) return res.status(404).json({ error: 'Booking not found' })
    res.json(booking)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/bookings/:bookingId/qr — get QR for a booking ──
router.get('/:bookingId/qr', async (req, res) => {
  try {
    const booking = await Booking.findOne({ bookingId: req.params.bookingId })
    if (!booking) return res.status(404).json({ error: 'Booking not found' })
    res.json({ qrCode: booking.qrCode, upiLink: booking.upiLink, amount: booking.amount })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
