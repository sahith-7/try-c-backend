// workshops.js
const express = require('express')
const router  = express.Router()
const { Workshop } = require('../models')
const auth = require('../middleware/auth')

router.get('/', async (req, res) => {
  try {
    const { category } = req.query
    const filter = category ? { category } : {}
    const workshops = await Workshop.find(filter).sort({ date: -1 })
    res.json(workshops)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', auth, async (req, res) => {
  try {
    const w = await Workshop.create(req.body)
    res.status(201).json(w)
  } catch (err) { res.status(400).json({ error: err.message }) }
})

router.patch('/:id', auth, async (req, res) => {
  try {
    const w = await Workshop.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!w) return res.status(404).json({ error: 'Workshop not found' })
    res.json(w)
  } catch (err) { res.status(400).json({ error: err.message }) }
})

router.delete('/:id', auth, async (req, res) => {
  try {
    await Workshop.findByIdAndDelete(req.params.id)
    res.json({ message: 'Deleted' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
