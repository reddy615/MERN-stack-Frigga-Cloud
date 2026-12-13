import mongoose from 'mongoose'
import Project from '../models/Project.js'
import Task from '../models/Task.js'

const TASK_STATUSES = ['todo', 'in-progress', 'completed']
const TASK_PRIORITIES = ['low', 'medium', 'high']

function createHttpError(message, statusCode) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function validateObjectId(id, label) {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(`Invalid ${label} ID`, 400)
  }
}

function validateEnum(value, values, label) {
  if (value !== undefined && !values.includes(value)) {
    throw createHttpError(`Invalid task ${label}`, 400)
  }
}

function validateDueDate(dueDate) {
  if (dueDate === undefined || dueDate === null) {
    return
  }

  if (typeof dueDate !== 'string' && typeof dueDate !== 'number') {
    throw createHttpError('Invalid due date', 400)
  }

  const parsedDate = new Date(dueDate)

  if (Number.isNaN(parsedDate.getTime())) {
    throw createHttpError('Invalid due date', 400)
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function handleTaskWriteError(error) {
  if (error?.name === 'ValidationError') {
    const message = Object.values(error.errors)[0]?.message
    throw createHttpError(message || 'Invalid task data', 400)
  }

  throw error
}

function getTaskChanges(body) {
  const changes = {}

  if (body.title !== undefined) {
    changes.title = body.title
  }

  if (body.description !== undefined) {
    changes.description = body.description
  }

  if (body.status !== undefined) {
    changes.status = body.status
  }

  if (body.priority !== undefined) {
    changes.priority = body.priority
  }

  if (body.dueDate !== undefined) {
    changes.dueDate = body.dueDate
  }

  return changes
}

async function getOwnedProject(projectId, userId) {
  validateObjectId(projectId, 'project')

  const project = await Project.findOne({
    _id: projectId,
    owner: userId,
  })

  if (!project) {
    throw createHttpError('Project not found', 404)
  }

  return project
}

async function getAccessibleTask(taskId, userId) {
  validateObjectId(taskId, 'task')

  const task = await Task.findById(taskId).populate('project')

  if (
    !task ||
    task.owner.toString() !== userId.toString() ||
    !task.project ||
    task.project.owner.toString() !== userId.toString()
  ) {
    throw createHttpError('Task not found', 404)
  }

  task.project = task.project._id
  return task
}

export async function createTask(request, response, next) {
  try {
    const { title, description, status, priority, dueDate } = request.body || {}
    const project = await getOwnedProject(request.params.projectId, request.user._id)

    if (typeof title !== 'string' || !title.trim()) {
      throw createHttpError('Task title is required', 400)
    }

    validateEnum(status, TASK_STATUSES, 'status')
    validateEnum(priority, TASK_PRIORITIES, 'priority')
    validateDueDate(dueDate)

    const task = await Task.create({
      title,
      description,
      project: project._id,
      owner: request.user._id,
      status,
      priority,
      dueDate,
    })

    response.status(201).json({ task })
  } catch (error) {
    try {
      handleTaskWriteError(error)
    } catch (handledError) {
      next(handledError)
    }
  }
}

export async function listTasks(request, response, next) {
  try {
    const project = await getOwnedProject(request.params.projectId, request.user._id)
    const { search, status, priority } = request.query

    validateEnum(status, TASK_STATUSES, 'status')
    validateEnum(priority, TASK_PRIORITIES, 'priority')

    if (search !== undefined && typeof search !== 'string') {
      throw createHttpError('Search must be a string', 400)
    }

    const filter = {
      project: project._id,
      owner: request.user._id,
    }

    if (status) {
      filter.status = status
    }

    if (priority) {
      filter.priority = priority
    }

    if (search) {
      const escapedSearch = escapeRegex(search)
      filter.$or = [
        { title: { $regex: escapedSearch, $options: 'i' } },
        { description: { $regex: escapedSearch, $options: 'i' } },
      ]
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 })
    response.status(200).json({ tasks })
  } catch (error) {
    next(error)
  }
}

export async function getTask(request, response, next) {
  try {
    const task = await getAccessibleTask(request.params.id, request.user._id)
    response.status(200).json({ task })
  } catch (error) {
    next(error)
  }
}

export async function updateTask(request, response, next) {
  try {
    const task = await getAccessibleTask(request.params.id, request.user._id)
    const changes = getTaskChanges(request.body || {})

    validateEnum(changes.status, TASK_STATUSES, 'status')
    validateEnum(changes.priority, TASK_PRIORITIES, 'priority')
    validateDueDate(changes.dueDate)

    if (Object.keys(changes).length === 0) {
      throw createHttpError('At least one task field is required', 400)
    }

    if (
      changes.title !== undefined &&
      (typeof changes.title !== 'string' || !changes.title.trim())
    ) {
      throw createHttpError('Task title cannot be empty', 400)
    }

    Object.assign(task, changes)
    await task.save()

    response.status(200).json({ task })
  } catch (error) {
    try {
      handleTaskWriteError(error)
    } catch (handledError) {
      next(handledError)
    }
  }
}

export async function deleteTask(request, response, next) {
  try {
    const task = await getAccessibleTask(request.params.id, request.user._id)
    await task.deleteOne()

    response.status(200).json({ message: 'Task deleted successfully' })
  } catch (error) {
    next(error)
  }
}
