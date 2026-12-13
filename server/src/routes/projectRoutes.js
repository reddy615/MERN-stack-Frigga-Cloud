import { Router } from 'express'
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from '../controllers/projectController.js'
import {
  createTask,
  listTasks,
} from '../controllers/taskController.js'
import authenticate from '../middleware/authenticate.js'

const router = Router()

router.use(authenticate)

router.post('/', createProject)
router.get('/', listProjects)
router.get('/:id', getProject)
router.put('/:id', updateProject)
router.delete('/:id', deleteProject)
router.post('/:projectId/tasks', createTask)
router.get('/:projectId/tasks', listTasks)

export default router
