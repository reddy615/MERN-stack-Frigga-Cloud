import mongoose from 'mongoose'
import Project from '../models/Project.js'
import Task from '../models/Task.js'

const PROJECT_STATUSES = ['active', 'completed', 'archived']

function createHttpError(message, statusCode) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function validateProjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError('Invalid project ID', 400)
  }
}

function validateStatus(status) {
  if (status !== undefined && !PROJECT_STATUSES.includes(status)) {
    throw createHttpError('Invalid project status', 400)
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function handleProjectWriteError(error) {
  if (error?.name === 'ValidationError') {
    const message = Object.values(error.errors)[0]?.message
    throw createHttpError(message || 'Invalid project data', 400)
  }

  throw error
}

function getProjectChanges(body) {
  const changes = {}

  if (body.name !== undefined) {
    changes.name = body.name
  }

  if (body.description !== undefined) {
    changes.description = body.description
  }

  if (body.status !== undefined) {
    changes.status = body.status
  }

  return changes
}

export async function createProject(request, response, next) {
  try {
    const { name, description, status } = request.body || {}

    if (typeof name !== 'string' || !name.trim()) {
      throw createHttpError('Project name is required', 400)
    }

    validateStatus(status)

    const project = await Project.create({
      name,
      description,
      status,
      owner: request.user._id,
    })

    response.status(201).json({ project })
  } catch (error) {
    try {
      handleProjectWriteError(error)
    } catch (handledError) {
      next(handledError)
    }
  }
}

export async function listProjects(request, response, next) {
  try {
    const { search, status } = request.query
    const filter = { owner: request.user._id }

    validateStatus(status)

    if (search !== undefined && typeof search !== 'string') {
      throw createHttpError('Search must be a string', 400)
    }

    if (status) {
      filter.status = status
    }

    if (search) {
      const escapedSearch = escapeRegex(search)
      filter.$or = [
        { name: { $regex: escapedSearch, $options: 'i' } },
        { description: { $regex: escapedSearch, $options: 'i' } },
      ]
    }

    const projects = await Project.find(filter).sort({ createdAt: -1 })
    response.status(200).json({ projects })
  } catch (error) {
    next(error)
  }
}

export async function getProject(request, response, next) {
  try {
    validateProjectId(request.params.id)

    const project = await Project.findOne({
      _id: request.params.id,
      owner: request.user._id,
    })

    if (!project) {
      throw createHttpError('Project not found', 404)
    }

    response.status(200).json({ project })
  } catch (error) {
    next(error)
  }
}

export async function updateProject(request, response, next) {
  try {
    validateProjectId(request.params.id)

    const changes = getProjectChanges(request.body || {})
    validateStatus(changes.status)

    if (Object.keys(changes).length === 0) {
      throw createHttpError('At least one project field is required', 400)
    }

    if (changes.name !== undefined && (typeof changes.name !== 'string' || !changes.name.trim())) {
      throw createHttpError('Project name cannot be empty', 400)
    }

    const project = await Project.findOneAndUpdate(
      {
        _id: request.params.id,
        owner: request.user._id,
      },
      changes,
      {
        returnDocument: 'after',
        runValidators: true,
      },
    )

    if (!project) {
      throw createHttpError('Project not found', 404)
    }

    response.status(200).json({ project })
  } catch (error) {
    try {
      handleProjectWriteError(error)
    } catch (handledError) {
      next(handledError)
    }
  }
}

export async function deleteProject(request, response, next) {
  const session = await mongoose.startSession()

  try {
    validateProjectId(request.params.id)

    await session.withTransaction(async () => {
      const project = await Project.findOneAndDelete(
        {
          _id: request.params.id,
          owner: request.user._id,
        },
        { session },
      )

      if (!project) {
        throw createHttpError('Project not found', 404)
      }

      await Task.deleteMany({ project: project._id }, { session })
    })

    response.status(200).json({ message: 'Project deleted successfully' })
  } catch (error) {
    next(error)
  } finally {
    await session.endSession()
  }
}
