import { Router } from 'express'
import { login, register } from '../controllers/authController.js'
import authenticate from '../middleware/authenticate.js'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', authenticate, (request, response) => {
  response.status(200).json({ user: request.user })
})

export default router
