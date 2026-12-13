import mongoose from 'mongoose'
import Project from '../models/Project.js'
import Task from '../models/Task.js'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

function buildProjectStats(projectCounts) {
  return {
    totalProjects: projectCounts.reduce((total, item) => total + item.count, 0),
    activeProjects: projectCounts.find((item) => item._id === 'active')?.count || 0,
    completedProjects:
      projectCounts.find((item) => item._id === 'completed')?.count || 0,
    archivedProjects:
      projectCounts.find((item) => item._id === 'archived')?.count || 0,
  }
}

function buildTaskStats(taskCounts, overdueTasks, dueSoonTasks) {
  const countFor = (status) =>
    taskCounts.find((item) => item._id === status)?.count || 0

  return {
    totalTasks: taskCounts
      .filter((item) => ['todo', 'in-progress', 'completed'].includes(item._id))
      .reduce((total, item) => total + item.count, 0),
    todoTasks: countFor('todo'),
    inProgressTasks: countFor('in-progress'),
    completedTasks: countFor('completed'),
    lowPriorityTasks: countFor('low'),
    mediumPriorityTasks: countFor('medium'),
    highPriorityTasks: countFor('high'),
    overdueTasks,
    dueSoonTasks,
  }
}

export async function getDashboardStats(request, response, next) {
  try {
    const owner = request.user._id
    const ownerId = new mongoose.Types.ObjectId(owner)
    const now = new Date()
    const dueSoonCutoff = new Date(now.getTime() + 7 * DAY_IN_MILLISECONDS)

    const [projectCounts, taskCounts, overdueTasks, dueSoonTasks] =
      await Promise.all([
        Project.aggregate([
          { $match: { owner: ownerId } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Task.aggregate([
          { $match: { owner: ownerId } },
          {
            $facet: {
              statuses: [
                { $group: { _id: '$status', count: { $sum: 1 } } },
              ],
              priorities: [
                { $group: { _id: '$priority', count: { $sum: 1 } } },
              ],
            },
          },
        ]),
        Task.countDocuments({
          owner,
          status: { $ne: 'completed' },
          dueDate: { $lt: now },
        }),
        Task.countDocuments({
          owner,
          status: { $ne: 'completed' },
          dueDate: { $gte: now, $lte: dueSoonCutoff },
        }),
      ])

    const taskCountsCombined = [
      ...taskCounts[0].statuses,
      ...taskCounts[0].priorities,
    ]

    response.status(200).json({
      stats: {
        projects: buildProjectStats(projectCounts),
        tasks: buildTaskStats(taskCountsCombined, overdueTasks, dueSoonTasks),
      },
    })
  } catch (error) {
    next(error)
  }
}
