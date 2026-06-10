const express    = require('express')
const router     = express.Router()
const nodemailer = require('nodemailer')

const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
})

router.post('/', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' })
    }

    await mailer.sendMail({
      from:    `"TRY-C Contact" <${process.env.SMTP_USER}>`,
      to:      process.env.SMTP_USER,
      replyTo: email,
      subject: `[TRY-C] ${subject || 'New Message'} — from ${name}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;padding:24px;color:#141414">
          <h3 style="color:#F47B20">New Contact Message</h3>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Subject:</strong> ${subject || '—'}</p>
          <hr style="border:none;border-top:1px solid #E5E5E5;margin:16px 0"/>
          <p style="white-space:pre-wrap">${message}</p>
        </div>
      `,
    })

    res.json({ success: true, message: 'Message sent.' })
  } catch (err) {
    console.error('Contact email error:', err.message)
    // Don't reveal SMTP errors to client
    res.status(500).json({ error: 'Could not send message. Please use WhatsApp.' })
  }
})

module.exports = router
