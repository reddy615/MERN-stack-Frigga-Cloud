import { Router } from 'express'
import {
  deleteTask,
  getTask,
  updateTask,
} from '../controllers/taskController.js'
import authenticate from '../middleware/authenticate.js'

const router = Router()

router.use(authenticate)

router.get('/:id', getTask)
router.put('/:id', updateTask)
router.delete('/:id', deleteTask)

export default router
