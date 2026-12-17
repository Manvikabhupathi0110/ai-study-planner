import Task from '../models/Task.js';
import { recordActivity } from '../services/activityService.js';

// @desc    Get tasks and assignments with filtering and overdue status
// @route   GET /api/tasks?status=...&priority=...&subjectId=...
// @access  Private
export const getTasks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { status, priority, subjectId, taskType } = req.query;

    const query = { userId };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (subjectId) query.subjectId = subjectId;
    if (taskType) query.taskType = taskType;

    const tasks = await Task.find(query)
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name')
      .sort({ dueDate: 1, priority: -1 });

    const now = new Date();
    const tasksWithOverdue = tasks.map((task) => {
      const isOverdue = task.status !== 'Completed' && new Date(task.dueDate) < now;
      return {
        ...task.toObject(),
        isOverdue,
      };
    });

    res.status(200).json({
      success: true,
      count: tasksWithOverdue.length,
      data: tasksWithOverdue,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task or assignment
// @route   POST /api/tasks
// @access  Private
export const createTask = async (req, res, next) => {
  try {
    const { title, description, subjectId, topicId, taskType, priority, startDate, dueDate, estimatedDurationMinutes } = req.body;

    if (!title || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Task title and due date are required.',
      });
    }

    const task = await Task.create({
      userId: req.user._id,
      title,
      description: description || '',
      subjectId: subjectId || null,
      topicId: topicId || null,
      taskType: taskType || 'Assignment',
      priority: priority || 'Medium',
      startDate: startDate || new Date(),
      dueDate,
      estimatedDurationMinutes: estimatedDurationMinutes || 60,
    });

    const populatedTask = await Task.findById(task._id)
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name');

    res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      data: populatedTask,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a task
// @route   PUT /api/tasks/:id
// @access  Private
export const updateTask = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const updateData = { ...req.body };

    const existingTask = await Task.findOne({ _id: req.params.id, userId });
    if (!existingTask) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    if (updateData.status === 'Completed') {
      updateData.completedAt = new Date();
    } else if (updateData.status && updateData.status !== 'Completed') {
      updateData.completedAt = null;
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId },
      updateData,
      { new: true, runValidators: true }
    )
      .populate('subjectId', 'name color code')
      .populate('topicId', 'name');

    if (updateData.status === 'Completed' && existingTask.status !== 'Completed') {
      try {
        await recordActivity({
          userId,
          activityType: 'TaskCompletion',
          title: `Completed Task: ${task.title}`,
          metadata: { taskId: task._id, taskType: task.taskType },
        });
      } catch (actErr) {
        console.warn('[TaskUpdate] Failed to record activity:', actErr.message);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
export const deleteTask = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
