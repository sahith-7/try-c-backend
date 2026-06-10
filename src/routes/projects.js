const express = require('express')
const router  = express.Router()
const { Project } = require('../models')
const auth = require('../middleware/auth')

router.get('/', async (req, res) => {
  try {
    const { category } = req.query
    const filter = category ? { category } : {}
    const projects = await Project.find(filter).sort({ order: 1, createdAt: -1 })
    res.json(projects)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

router.post('/', auth, async (req, res) => {
  try {
    const p = await Project.create(req.body)
    res.status(201).json(p)
  } catch (err) { res.status(400).json({ error: err.message }) }
})

router.patch('/:id', auth, async (req, res) => {
  try {
    const p = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!p) return res.status(404).json({ error: 'Project not found' })
    res.json(p)
  } catch (err) { res.status(400).json({ error: err.message }) }
})

router.delete('/:id', auth, async (req, res) => {
  try {
    await Project.findByIdAndDelete(req.params.id)
    res.json({ message: 'Deleted' })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
