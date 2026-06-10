const mongoose = require('mongoose')
const bcrypt   = require('bcryptjs')

// ── Workshop ───────────────────────────────
const workshopSchema = new mongoose.Schema({
  college:     { type: String, required: true },
  topic:       { type: String, required: true },
  category:    { type: String, enum: ['AI','ML','Web Dev','Deployment','Career'], required: true },
  date:        { type: Date,   required: true },
  students:    { type: Number, required: true },
  city:        { type: String, default: 'Dehradun' },
  photos:      [{ type: String }],
  certificate: { type: String },
  videoUrl:    { type: String },
  verified:    { type: Boolean, default: true },
}, { timestamps: true })

// ── Project ────────────────────────────────
const projectSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  description: { type: String, required: true },
  tags:        [{ type: String }],
  category:    { type: String, enum: ['AI','ML','Full Stack'], required: true },
  demoUrl:     { type: String },
  githubUrl:   { type: String },
  thumbnail:   { type: String },
  featured:    { type: Boolean, default: false },
  order:       { type: Number,  default: 0 },
}, { timestamps: true })

// ── User (admin) ───────────────────────────
const userSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  email:     { type: String, required: true, unique: true, lowercase: true },
  password:  { type: String, required: true, minlength: 8 },
  role:      { type: String, enum: ['admin'], default: 'admin' },
}, { timestamps: true })

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  this.password = await bcrypt.hash(this.password, 12)
  next()
})
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password)
}

const Workshop = mongoose.model('Workshop', workshopSchema)
const Project  = mongoose.model('Project',  projectSchema)
const User     = mongoose.model('User',     userSchema)

module.exports = { Workshop, Project, User }
