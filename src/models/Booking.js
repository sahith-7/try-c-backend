const mongoose = require('mongoose')

const bookingSchema = new mongoose.Schema({
  bookingId:    { type: String, required: true, unique: true },
  collegeName:  { type: String, required: true, trim: true },
  coordinator:  { type: String, required: true, trim: true },
  email:        { type: String, required: true, lowercase: true, trim: true },
  phone:        { type: String, required: true, trim: true },
  workshopType: { type: String, required: true },
  date:         { type: Date,   required: true },
  students:     { type: Number, required: true, min: 10 },
  notes:        { type: String, default: '' },
  amount:       { type: Number, required: true },
  qrCode:       { type: String },        // base64 QR image
  upiLink:      { type: String },        // upi:// deeplink
  status: {
    type:    String,
    enum:    ['pending', 'payment_pending', 'confirmed', 'rejected', 'completed'],
    default: 'payment_pending',
  },
  paymentScreenshot: { type: String },   // URL or base64
  paymentVerifiedAt: { type: Date },
  paymentVerifiedBy: { type: String },
}, { timestamps: true })

module.exports = mongoose.model('Booking', bookingSchema)
