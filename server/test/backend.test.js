import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'node:test'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import request from 'supertest'
import app from '../src/app.js'
import connectDatabase, {
  findUserByNormalizedEmail,
  getUserDatabaseDiagnostics,
} from '../src/config/database.js'
import Project from '../src/models/Project.js'
import Task from '../src/models/Task.js'
import User from '../src/models/User.js'
import { getTokenConfigurationDiagnostics } from '../src/services/tokenService.js'
import {
  authHeader,
  createAuthenticatedUser,
  createProject,
  createTask,
  loginUser,
  registerUser,
} from './helpers.js'

const PASSWORD = 'Test-Password-123'

function uniqueEmail(label) {
  return `${label}-${Date.now()}-${Math.random().toString(16).slice(2)}@example.com`
}

async function cleanupDatabase() {
  await Task.deleteMany({})
  await Project.deleteMany({})
  await User.deleteMany({})
}

beforeEach(cleanupDatabase)

describe('Frontend and health routes', () => {
  test('returns the React frontend HTML', async () => {
    const response = await request(app).get('/')

    assert.equal(response.status, 200)
    assert.match(response.headers['content-type'], /html/)
    assert.match(response.text, /<title>DevTrack<\/title>/)
    assert.match(response.text, /id="root"/)
  })

  test('serves the generated frontend JavaScript and CSS assets', async () => {
    const indexResponse = await request(app).get('/')
    const assetPaths = Array.from(
      indexResponse.text.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g),
      (match) => match[1],
    )
    const javascriptPath = assetPaths.find((path) => path.endsWith('.js'))
    const stylesheetPath = assetPaths.find((path) => path.endsWith('.css'))

    assert.ok(javascriptPath, 'the frontend HTML should reference a JavaScript bundle')
    assert.ok(stylesheetPath, 'the frontend HTML should reference a stylesheet')

    for (const assetPath of [javascriptPath, stylesheetPath]) {
      const assetResponse = await request(app).get(assetPath)
      assert.equal(assetResponse.status, 200, `${assetPath} should be served`)
    }
  })

  test('serves the React frontend for client-side routes', async () => {
    for (const route of ['/login', '/register', '/dashboard', '/projects', '/tasks']) {
      const response = await request(app).get(route)

      assert.equal(response.status, 200, `${route} should return HTTP 200`)
      assert.match(response.headers['content-type'], /html/)
      assert.match(response.text, /id="root"/)
    }
  })

  test('returns the existing JSON health response', async () => {
    const response = await request(app).get('/api/health')

    assert.equal(response.status, 200)
    assert.deepEqual(response.body, {
      status: 'ok',
      service: 'DevTrack API',
    })
  })

  test('returns JSON 404 for unknown API routes', async () => {
    const response = await request(app).get('/api/not-a-route')

    assert.equal(response.status, 404)
    assert.match(response.headers['content-type'], /json/)
    assert.deepEqual(response.body, { error: 'Route not found' })
  })
})

describe('Database diagnostics', () => {
  test('reports the connected test database, User collection, and unique email index', async () => {
    const diagnostics = await getUserDatabaseDiagnostics()

    assert.strictEqual(User.db, mongoose.connection)
    assert.strictEqual(User.collection.conn, User.db)
    assert.equal(diagnostics.connected, true)
    assert.equal(diagnostics.databaseName, mongoose.connection.name)
    assert.equal(diagnostics.collectionName, User.collection.collectionName)
    assert.equal(diagnostics.emailUniqueIndexExists, true)
    assert.deepEqual(diagnostics.emailUniqueIndexes, [
      {
        name: 'email_1',
        key: { email: 1 },
        unique: true,
        collation: null,
      },
    ])
  })

  test('matches normalized emails using the unique index collation', async () => {
    const collectionName = `registration_collation_${Date.now()}`
    const collection = User.db.collection(collectionName)

    try {
      await collection.createIndex(
        { email: 1 },
        { unique: true, collation: { locale: 'en', strength: 2 } },
      )
      await collection.insertOne({ email: 'Existing@Example.com' })

      assert.equal(
        await findUserByNormalizedEmail('existing@example.com', collection),
        true,
      )
    } finally {
      await collection.drop()
    }
  })

  test('propagates MongoDB connection failures', async () => {
    const originalConnect = mongoose.connect
    const expectedError = Object.assign(new Error('simulated connection failure'), {
      name: 'MongoServerSelectionError',
      code: 'ECONNREFUSED',
    })
    let receivedUri
    mongoose.connect = async (uri) => {
      receivedUri = uri
      throw expectedError
    }

    try {
      await assert.rejects(connectDatabase(), (error) => error === expectedError)
    } finally {
      mongoose.connect = originalConnect
    }

    assert.equal(receivedUri, process.env.TEST_MONGO_URI)
  })
})

describe('Authentication API', () => {
  test('registers a user and hashes the password', async () => {
    const email = uniqueEmail('register')
    const originalInfo = console.info
    let lookupDiagnostic
    console.info = (message, metadata) => {
      if (message === '[auth.register] normalized email lookup') {
        lookupDiagnostic = metadata
      }
    }

    let response
    try {
      response = await registerUser({ email, password: PASSWORD })
    } finally {
      console.info = originalInfo
    }

    assert.equal(response.status, 201)
    assert.equal(response.body.user.email, email)
    assert.equal(response.body.user.role, 'user')
    assert.equal('password' in response.body.user, false)
    assert.deepEqual(lookupDiagnostic, {
      databaseName: mongoose.connection.name,
      collectionName: User.collection.collectionName,
      emailExistsBefore: false,
    })
    assert.equal(JSON.stringify(lookupDiagnostic).includes(email), false)

    const storedUser = await User.findOne({ email }).select('+password')
    assert.notEqual(storedUser.password, PASSWORD)
    assert.equal(storedUser.password.startsWith('$2'), true)
  })

  test('rejects duplicate email registration', async () => {
    const email = uniqueEmail('duplicate')
    await registerUser({ email })
    const originalInfo = console.info
    let diagnostic
    console.info = (message, metadata) => {
      if (message === '[auth.register] normalized email lookup') {
        diagnostic = metadata
      }
    }

    try {
      const response = await registerUser({ email })
      assert.equal(response.status, 409)
      assert.equal(response.body.error, 'An account with this email already exists')
    } finally {
      console.info = originalInfo
    }

    assert.deepEqual(diagnostic, {
      databaseName: mongoose.connection.name,
      collectionName: User.collection.collectionName,
      emailExistsBefore: true,
    })
    assert.equal(JSON.stringify(diagnostic).includes(email), false)
  })

  test('diagnoses a duplicate-key race and checks whether the email now exists', async () => {
    const email = uniqueEmail('duplicate-race')
    await registerUser({ email })
    const originalFindOne = User.collection.findOne
    const originalWarn = console.warn
    let lookupCount = 0
    let duplicateDiagnostic
    User.collection.findOne = async function findOne(filter, options) {
      lookupCount += 1
      if (lookupCount === 1) {
        return null
      }
      return originalFindOne.call(this, filter, options)
    }
    console.warn = (message, metadata) => {
      if (message === '[auth.register] MongoDB duplicate-key error') {
        duplicateDiagnostic = metadata
      }
    }

    try {
      const response = await registerUser({ email })
      assert.equal(response.status, 409)
      assert.equal(response.body.error, 'An account with this email already exists')
    } finally {
      User.collection.findOne = originalFindOne
      console.warn = originalWarn
    }

    assert.deepEqual(duplicateDiagnostic, {
      databaseName: mongoose.connection.name,
      collectionName: User.collection.collectionName,
      emailExistsBefore: false,
      emailExistsAfter: true,
      indexName: 'email_1',
      code: 11000,
    })
    assert.equal(JSON.stringify(duplicateDiagnostic).includes(email), false)
  })

  test('logs only safe metadata when the email lookup is false but the email index rejects creation', async () => {
    const email = uniqueEmail('index-conflict')
    const originalFindOne = User.collection.findOne
    const originalCreate = User.create
    const originalWarn = console.warn
    let diagnostic
    User.collection.findOne = async () => null
    User.create = async () => {
      const error = new Error(
        'E11000 duplicate key error collection: users index: email_1 dup key: { email: "private@example.com" }',
      )
      error.code = 11000
      error.keyPattern = { email: 1 }
      error.keyValue = { email: 'private@example.com' }
      throw error
    }
    console.warn = (message, metadata) => {
      if (message === '[auth.register] MongoDB duplicate-key error') {
        diagnostic = metadata
      }
    }

    try {
      const response = await registerUser({ email })

      assert.equal(response.status, 409)
    } finally {
      User.collection.findOne = originalFindOne
      User.create = originalCreate
      console.warn = originalWarn
    }

    assert.deepEqual(diagnostic, {
      databaseName: mongoose.connection.name,
      collectionName: User.collection.collectionName,
      emailExistsBefore: false,
      emailExistsAfter: false,
      indexName: 'email_1',
      code: 11000,
    })
    assert.equal(JSON.stringify(diagnostic).includes(email), false)
    assert.equal(JSON.stringify(diagnostic).includes('private@example.com'), false)
    assert.deepEqual(Object.keys(diagnostic).sort(), [
      'code',
      'collectionName',
      'databaseName',
      'emailExistsAfter',
      'emailExistsBefore',
      'indexName',
    ])
  })

  test('classifies duplicate email errors from keyValue and index-name metadata', async () => {
    const duplicateErrors = [
      Object.assign(new Error('Duplicate key'), {
        code: 11000,
        keyValue: { email: 'redacted@example.com' },
      }),
      Object.assign(new Error('Duplicate key'), {
        code: 11000,
        indexName: 'email_1',
      }),
      Object.assign(
        new Error(
          'E11000 duplicate key error collection: users index: email_1 dup key: { email: "redacted@example.com" }',
        ),
        { code: 11000 },
      ),
    ]

    for (const duplicateError of duplicateErrors) {
      const originalCreate = User.create
      User.create = async () => {
        throw duplicateError
      }

      try {
        const response = await registerUser({ email: uniqueEmail('metadata') })
        assert.equal(response.status, 409)
        assert.equal(response.body.error, 'An account with this email already exists')
      } finally {
        User.create = originalCreate
      }
    }
  })

  test('normalizes email casing and surrounding whitespace before storing', async () => {
    const email = uniqueEmail('normalized')
    const response = await registerUser({ email: `  ${email.toUpperCase()}  ` })

    assert.equal(response.status, 201)
    assert.equal(response.body.user.email, email)
    assert.ok(await User.findOne({ email }))

    const duplicate = await registerUser({ email: ` ${email.toUpperCase()} ` })
    assert.equal(duplicate.status, 409)
    assert.equal(duplicate.body.error, 'An account with this email already exists')
  })

  test('does not report a non-email duplicate-key error as an email conflict', async () => {
    const originalCreate = User.create
    User.create = async () => {
      const error = new Error('Duplicate key')
      error.code = 11000
      error.keyPattern = { legacyId: 1 }
      throw error
    }

    try {
      const response = await registerUser({ email: uniqueEmail('other-index') })

      assert.equal(response.status, 500)
      assert.equal(response.body.error, 'Internal server error')
    } finally {
      User.create = originalCreate
    }
  })

  test('returns a server error when the normalized email lookup fails', async () => {
    const originalIndexes = User.collection.indexes
    const originalCreate = User.create
    const originalError = console.error
    let createCalled = false
    console.error = () => {}
    User.collection.indexes = async () => {
      const error = new Error('database connection unavailable')
      error.name = 'MongoNetworkError'
      error.code = 'ECONNRESET'
      throw error
    }
    User.create = async () => {
      createCalled = true
      throw new Error('User.create should not run after lookup failure')
    }

    try {
      const response = await registerUser({ email: uniqueEmail('lookup-failure') })

      assert.equal(response.status, 500)
      assert.deepEqual(response.body, { error: 'Internal server error' })
      assert.equal(createCalled, false)
    } finally {
      User.collection.indexes = originalIndexes
      User.create = originalCreate
      console.error = originalError
    }
  })

  test('rejects invalid email', async () => {
    const response = await registerUser({ email: 'invalid-email' })
    assert.equal(response.status, 400)
  })

  test('rejects missing registration fields', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ email: uniqueEmail('missing') })

    assert.equal(response.status, 400)
  })

  test('rejects passwords shorter than eight characters', async () => {
    const response = await registerUser({
      email: uniqueEmail('short'),
      password: 'short',
    })

    assert.equal(response.status, 400)
  })

  test('ignores a requested admin role', async () => {
    const response = await registerUser({
      email: uniqueEmail('role'),
      role: 'admin',
    })

    assert.equal(response.status, 201)
    assert.equal(response.body.user.role, 'user')
  })

  test('logs in and returns a valid JWT without password data', async () => {
    const email = uniqueEmail('login')
    await registerUser({ email })
    const response = await loginUser({ email })

    assert.equal(response.status, 200)
    assert.equal(typeof response.body.token, 'string')
    assert.equal('password' in response.body.user, false)

    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET)
    assert.equal(payload.id, response.body.user._id)
  })

  test('returns a validation error when login email or password is missing', async () => {
    const missingEmail = await request(app)
      .post('/api/auth/login')
      .send({ password: PASSWORD })
    const missingPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: uniqueEmail('missing-password') })

    assert.equal(missingEmail.status, 400)
    assert.equal(missingEmail.body.error, 'Email and password are required')
    assert.equal(missingPassword.status, 400)
    assert.equal(missingPassword.body.error, 'Email and password are required')
  })

  test('reports invalid JWT expiry configuration without logging its value', async () => {
    const email = uniqueEmail('invalid-jwt-config')
    await registerUser({ email })
    const originalExpiresIn = process.env.JWT_EXPIRES_IN
    const originalError = console.error
    let diagnostic
    process.env.JWT_EXPIRES_IN = 'invalid-expiry-value'
    console.error = (message, metadata) => {
      if (message === '[auth.login] failed') {
        diagnostic = metadata
      }
    }

    try {
      const response = await loginUser({ email })

      assert.equal(response.status, 500)
      assert.deepEqual(diagnostic, {
        stage: 'create-token',
        errorName: 'Error',
        code: 'unavailable',
        databaseName: mongoose.connection.name,
        collectionName: User.collection.collectionName,
        jwtSecretConfigured: true,
        jwtExpiresInConfigured: true,
        jwtExpiresInValid: false,
      })
      assert.equal(JSON.stringify(diagnostic).includes('invalid-expiry-value'), false)
    } finally {
      process.env.JWT_EXPIRES_IN = originalExpiresIn
      console.error = originalError
    }
  })

  test('reports token configuration status without exposing secret values', () => {
    const diagnostics = getTokenConfigurationDiagnostics()

    assert.deepEqual(diagnostics, {
      jwtSecretConfigured: true,
      jwtExpiresInConfigured: true,
      jwtExpiresInValid: true,
    })
    assert.equal(JSON.stringify(diagnostics).includes(process.env.JWT_SECRET), false)
    assert.equal(JSON.stringify(diagnostics).includes(process.env.JWT_EXPIRES_IN), false)
  })

  test('uses generic errors for wrong password and unknown email', async () => {
    const email = uniqueEmail('generic')
    await registerUser({ email })

    const wrongPassword = await loginUser({
      email,
      password: 'Wrong-Password',
    })
    const unknownEmail = await loginUser({
      email: uniqueEmail('unknown'),
    })

    assert.equal(wrongPassword.status, 401)
    assert.equal(unknownEmail.status, 401)
    assert.equal(wrongPassword.body.error, 'Invalid email or password')
    assert.equal(unknownEmail.body.error, wrongPassword.body.error)
  })

  test('rejects invalid, expired, and missing JWTs', async () => {
    const invalid = await request(app)
      .get('/api/projects')
      .set(authHeader('invalid-token'))
    const expiredToken = jwt.sign(
      { id: new mongoose.Types.ObjectId().toString(), role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: -1 },
    )
    const expired = await request(app)
      .get('/api/projects')
      .set(authHeader(expiredToken))
    const missing = await request(app).get('/api/projects')

    assert.equal(invalid.status, 401)
    assert.equal(expired.status, 401)
    assert.equal(missing.status, 401)
  })
})

describe('Project API', () => {
  test('creates, lists, gets, updates, and deletes a project', async () => {
    const email = uniqueEmail('project-crud')
    const { token, user } = await createAuthenticatedUser(email)

    const created = await createProject(token, {
      name: '  Project One  ',
      description: 'Description',
      status: 'active',
      owner: new mongoose.Types.ObjectId().toString(),
    })
    assert.equal(created.status, 201)
    assert.equal(created.body.project.name, 'Project One')
    assert.equal(created.body.project.owner, user._id)

    const listed = await request(app)
      .get('/api/projects')
      .set(authHeader(token))
    assert.equal(listed.status, 200)
    assert.equal(listed.body.projects.length, 1)

    const gotten = await request(app)
      .get(`/api/projects/${created.body.project._id}`)
      .set(authHeader(token))
    assert.equal(gotten.status, 200)

    const updated = await request(app)
      .put(`/api/projects/${created.body.project._id}`)
      .set(authHeader(token))
      .send({ name: 'Updated', status: 'completed', owner: user._id })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.project.name, 'Updated')
    assert.equal(updated.body.project.owner, user._id)

    const deleted = await request(app)
      .delete(`/api/projects/${created.body.project._id}`)
      .set(authHeader(token))
    assert.equal(deleted.status, 200)
  })

  test('supports search and status filtering', async () => {
    const email = uniqueEmail('project-filter')
    const { token } = await createAuthenticatedUser(email)
    await createProject(token, {
      name: 'Alpha Project',
      description: 'Search needle',
      status: 'active',
    })
    await createProject(token, {
      name: 'Beta Project',
      description: 'Other',
      status: 'completed',
    })

    const search = await request(app)
      .get('/api/projects')
      .query({ search: 'needle' })
      .set(authHeader(token))
    assert.equal(search.status, 200)
    assert.equal(search.body.projects.length, 1)
    assert.equal(search.body.projects[0].name, 'Alpha Project')

    const filter = await request(app)
      .get('/api/projects')
      .query({ status: 'completed' })
      .set(authHeader(token))
    assert.equal(filter.status, 200)
    assert.equal(filter.body.projects.length, 1)
    assert.equal(filter.body.projects[0].status, 'completed')
  })

  test('rejects invalid IDs, missing names, invalid statuses, and missing auth', async () => {
    const email = uniqueEmail('project-validation')
    const { token } = await createAuthenticatedUser(email)

    const invalidId = await request(app)
      .get('/api/projects/not-an-id')
      .set(authHeader(token))
    const missingName = await createProject(token, { description: 'Missing name' })
    const invalidStatus = await createProject(token, {
      name: 'Bad status',
      status: 'unknown',
    })
    const missingAuth = await request(app).get('/api/projects')

    assert.equal(invalidId.status, 400)
    assert.equal(missingName.status, 400)
    assert.equal(invalidStatus.status, 400)
    assert.equal(missingAuth.status, 401)
  })

  test('returns 404 for missing projects', async () => {
    const email = uniqueEmail('project-missing')
    const { token } = await createAuthenticatedUser(email)
    const id = new mongoose.Types.ObjectId().toString()

    const response = await request(app)
      .get(`/api/projects/${id}`)
      .set(authHeader(token))

    assert.equal(response.status, 404)
  })

  test('isolates project access between users', async () => {
    const userA = await createAuthenticatedUser(uniqueEmail('project-a'))
    const userB = await createAuthenticatedUser(uniqueEmail('project-b'))
    const projectB = await createProject(userB.token, { name: 'User B Project' })

    const getResponse = await request(app)
      .get(`/api/projects/${projectB.body.project._id}`)
      .set(authHeader(userA.token))
    const updateResponse = await request(app)
      .put(`/api/projects/${projectB.body.project._id}`)
      .set(authHeader(userA.token))
      .send({ name: 'Hacked' })

    assert.equal(getResponse.status, 404)
    assert.equal(updateResponse.status, 404)
  })
})

describe('Task API', () => {
  test('creates, lists, gets, updates, and deletes a task', async () => {
    const email = uniqueEmail('task-crud')
    const { token, user } = await createAuthenticatedUser(email)
    const project = await createProject(token, { name: 'Task Project' })

    const created = await createTask(token, project.body.project._id, {
      title: '  Task One  ',
      description: 'Description',
      status: 'todo',
      priority: 'high',
      dueDate: '2030-01-01',
      owner: new mongoose.Types.ObjectId().toString(),
      project: new mongoose.Types.ObjectId().toString(),
    })
    assert.equal(created.status, 201)
    assert.equal(created.body.task.title, 'Task One')
    assert.equal(created.body.task.project, project.body.project._id)
    const persistedTask = await Task.findById(created.body.task._id)
    assert.ok(persistedTask)
    assert.equal(persistedTask.project.toString(), project.body.project._id)
    assert.equal(persistedTask.owner.toString(), user._id)

    const listed = await request(app)
      .get(`/api/projects/${project.body.project._id}/tasks`)
      .set(authHeader(token))
    assert.equal(listed.status, 200)
    assert.equal(listed.body.tasks.length, 1)

    const gotten = await request(app)
      .get(`/api/tasks/${created.body.task._id}`)
      .set(authHeader(token))
    assert.equal(gotten.status, 200)

    const updated = await request(app)
      .put(`/api/tasks/${created.body.task._id}`)
      .set(authHeader(token))
      .send({
        title: 'Updated Task',
        status: 'in-progress',
        priority: 'medium',
        owner: new mongoose.Types.ObjectId().toString(),
        project: new mongoose.Types.ObjectId().toString(),
      })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.task.title, 'Updated Task')
    assert.equal(updated.body.task.project, project.body.project._id)

    const deleted = await request(app)
      .delete(`/api/tasks/${created.body.task._id}`)
      .set(authHeader(token))
    assert.equal(deleted.status, 200)
  })

  test('supports search, status filtering, and priority filtering', async () => {
    const email = uniqueEmail('task-filter')
    const { token } = await createAuthenticatedUser(email)
    const project = await createProject(token, { name: 'Filter Project' })

    await createTask(token, project.body.project._id, {
      title: 'Alpha',
      description: 'Search needle',
      status: 'todo',
      priority: 'high',
    })
    await createTask(token, project.body.project._id, {
      title: 'Beta',
      description: 'Other',
      status: 'completed',
      priority: 'low',
    })

    const search = await request(app)
      .get(`/api/projects/${project.body.project._id}/tasks`)
      .query({ search: 'needle' })
      .set(authHeader(token))
    assert.equal(search.status, 200)
    assert.equal(search.body.tasks.length, 1)

    const filter = await request(app)
      .get(`/api/projects/${project.body.project._id}/tasks`)
      .query({ status: 'completed', priority: 'low' })
      .set(authHeader(token))
    assert.equal(filter.status, 200)
    assert.equal(filter.body.tasks.length, 1)
  })

  test('rejects invalid task fields and IDs', async () => {
    const email = uniqueEmail('task-validation')
    const { token } = await createAuthenticatedUser(email)
    const project = await createProject(token, { name: 'Validation Project' })

    const invalidProjectId = await request(app)
      .get('/api/projects/not-an-id/tasks')
      .set(authHeader(token))
    const invalidTaskId = await request(app)
      .get('/api/tasks/not-an-id')
      .set(authHeader(token))
    const missingTitle = await createTask(token, project.body.project._id, {
      description: 'Missing title',
    })
    const invalidStatus = await createTask(token, project.body.project._id, {
      title: 'Bad status',
      status: 'unknown',
    })
    const invalidPriority = await createTask(token, project.body.project._id, {
      title: 'Bad priority',
      priority: 'urgent',
    })
    const invalidDueDate = await createTask(token, project.body.project._id, {
      title: 'Bad date',
      dueDate: 'not-a-date',
    })
    const missingAuth = await request(app)
      .get(`/api/projects/${project.body.project._id}/tasks`)
    const unauthenticatedCreate = await request(app)
      .post(`/api/projects/${project.body.project._id}/tasks`)
      .send({ title: 'No auth' })

    assert.equal(invalidProjectId.status, 400)
    assert.equal(invalidTaskId.status, 400)
    assert.equal(missingTitle.status, 400)
    assert.equal(invalidStatus.status, 400)
    assert.equal(invalidPriority.status, 400)
    assert.equal(invalidDueDate.status, 400)
    assert.equal(missingAuth.status, 401)
    assert.equal(unauthenticatedCreate.status, 401)
    assert.equal(await Task.countDocuments({ title: 'No auth' }), 0)
  })

  test('isolates task access and project ownership between users', async () => {
    const userA = await createAuthenticatedUser(uniqueEmail('task-a'))
    const userB = await createAuthenticatedUser(uniqueEmail('task-b'))
    const projectB = await createProject(userB.token, { name: 'User B Project' })
    const taskB = await createTask(userB.token, projectB.body.project._id, {
      title: 'User B Task',
    })

    const projectTasks = await request(app)
      .get(`/api/projects/${projectB.body.project._id}/tasks`)
      .set(authHeader(userA.token))
    const taskGet = await request(app)
      .get(`/api/tasks/${taskB.body.task._id}`)
      .set(authHeader(userA.token))
    const taskUpdate = await request(app)
      .put(`/api/tasks/${taskB.body.task._id}`)
      .set(authHeader(userA.token))
      .send({ title: 'Hacked' })

    assert.equal(projectTasks.status, 404)
    assert.equal(taskGet.status, 404)
    assert.equal(taskUpdate.status, 404)
  })

  test('rejects attempts to manipulate task owner or project', async () => {
    const email = uniqueEmail('task-manipulation')
    const { token } = await createAuthenticatedUser(email)
    const project = await createProject(token, { name: 'Task Project' })
    const task = await createTask(token, project.body.project._id, {
      title: 'Original',
    })

    const response = await request(app)
      .put(`/api/tasks/${task.body.task._id}`)
      .set(authHeader(token))
      .send({
        owner: new mongoose.Types.ObjectId().toString(),
        project: new mongoose.Types.ObjectId().toString(),
      })

    assert.equal(response.status, 400)
  })
})

describe('Dashboard API', () => {
  test('returns zero statistics for an empty dashboard', async () => {
    const email = uniqueEmail('dashboard-empty')
    const { token } = await createAuthenticatedUser(email)
    const response = await request(app)
      .get('/api/dashboard/stats')
      .set(authHeader(token))

    assert.equal(response.status, 200)
    assert.deepEqual(response.body.stats.projects, {
      totalProjects: 0,
      activeProjects: 0,
      completedProjects: 0,
      archivedProjects: 0,
    })
    assert.deepEqual(response.body.stats.tasks, {
      totalTasks: 0,
      todoTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
      lowPriorityTasks: 0,
      mediumPriorityTasks: 0,
      highPriorityTasks: 0,
      overdueTasks: 0,
      dueSoonTasks: 0,
    })
  })

  test('calculates project, task, priority, overdue, and due-soon counts', async () => {
    const email = uniqueEmail('dashboard-counts')
    const { token } = await createAuthenticatedUser(email)

    for (const status of ['active', 'completed', 'archived']) {
      await createProject(token, { name: `Project ${status}`, status })
    }

    const project = await createProject(token, { name: 'Task Project' })
    const now = Date.now()
    const taskData = [
      {
        title: 'Overdue',
        status: 'todo',
        priority: 'low',
        dueDate: new Date(now - 2 * 86400000).toISOString(),
      },
      {
        title: 'Due soon',
        status: 'in-progress',
        priority: 'medium',
        dueDate: new Date(now + 2 * 86400000).toISOString(),
      },
      {
        title: 'Completed overdue',
        status: 'completed',
        priority: 'high',
        dueDate: new Date(now - 3 * 86400000).toISOString(),
      },
      {
        title: 'Completed due soon',
        status: 'completed',
        priority: 'medium',
        dueDate: new Date(now + 3 * 86400000).toISOString(),
      },
    ]

    for (const task of taskData) {
      await createTask(token, project.body.project._id, task)
    }

    const response = await request(app)
      .get('/api/dashboard/stats')
      .set(authHeader(token))

    assert.equal(response.status, 200)
    assert.deepEqual(response.body.stats.projects, {
      totalProjects: 4,
      activeProjects: 2,
      completedProjects: 1,
      archivedProjects: 1,
    })
    assert.deepEqual(response.body.stats.tasks, {
      totalTasks: 4,
      todoTasks: 1,
      inProgressTasks: 1,
      completedTasks: 2,
      lowPriorityTasks: 1,
      mediumPriorityTasks: 2,
      highPriorityTasks: 1,
      overdueTasks: 1,
      dueSoonTasks: 1,
    })
  })

  test('isolates dashboard data between users', async () => {
    const userA = await createAuthenticatedUser(uniqueEmail('dashboard-a'))
    const userB = await createAuthenticatedUser(uniqueEmail('dashboard-b'))

    await createProject(userA.token, { name: 'A Project' })
    await createProject(userB.token, { name: 'B Project' })

    const responseA = await request(app)
      .get('/api/dashboard/stats')
      .set(authHeader(userA.token))
    const responseB = await request(app)
      .get('/api/dashboard/stats')
      .set(authHeader(userB.token))

    assert.equal(responseA.body.stats.projects.totalProjects, 1)
    assert.equal(responseB.body.stats.projects.totalProjects, 1)
  })

  test('requires authentication', async () => {
    const response = await request(app).get('/api/dashboard/stats')
    assert.equal(response.status, 401)
  })
})

describe('Project deletion transaction', () => {
  test('deletes a project and all associated tasks', async () => {
    const email = uniqueEmail('transaction-success')
    const { token } = await createAuthenticatedUser(email)
    const project = await createProject(token, { name: 'Transaction Project' })
    const task = await createTask(token, project.body.project._id, {
      title: 'Transaction Task',
    })

    const response = await request(app)
      .delete(`/api/projects/${project.body.project._id}`)
      .set(authHeader(token))

    assert.equal(response.status, 200)
    assert.equal(await Project.exists({ _id: project.body.project._id }), null)
    assert.equal(await Task.exists({ _id: task.body.task._id }), null)
  })

  test('rolls back project deletion when task deletion fails', async () => {
    const email = uniqueEmail('transaction-failure')
    const { token } = await createAuthenticatedUser(email)
    const project = await createProject(token, { name: 'Rollback Project' })
    const task = await createTask(token, project.body.project._id, {
      title: 'Rollback Task',
    })
    const originalDeleteMany = Task.deleteMany

    Task.deleteMany = async () => {
      throw new Error('Injected task deletion failure')
    }

    try {
      const response = await request(app)
        .delete(`/api/projects/${project.body.project._id}`)
        .set(authHeader(token))

      assert.equal(response.status, 500)
      assert.notEqual(
        await Project.exists({ _id: project.body.project._id }),
        null,
      )
      assert.notEqual(await Task.exists({ _id: task.body.task._id }), null)
    } finally {
      Task.deleteMany = originalDeleteMany
    }
  })
})
