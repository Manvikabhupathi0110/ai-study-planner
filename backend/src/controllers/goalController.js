import StudyGoal from '../models/StudyGoal.js';

// @desc    Get all study goals with progress calculation
// @route   GET /api/goals?status=...
// @access  Private
export const getGoals = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { status } = req.query;

    const query = { userId };
    if (status) query.status = status;

    const goals = await StudyGoal.find(query).sort({ createdAt: -1 });

    const goalsWithProgress = goals.map((goal) => {
      const percentage = goal.targetValue > 0
        ? Math.min(Math.round((goal.currentValue / goal.targetValue) * 100), 100)
        : 0;

      const isCompleted = goal.currentValue >= goal.targetValue;
      const isPastDue = new Date(goal.endDate) < new Date() && !isCompleted;

      return {
        ...goal.toObject(),
        progressPercentage: percentage,
        isCompleted,
        isPastDue,
      };
    });

    res.status(200).json({
      success: true,
      count: goalsWithProgress.length,
      data: goalsWithProgress,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new study goal
// @route   POST /api/goals
// @access  Private
export const createGoal = async (req, res, next) => {
  try {
    const { title, goalType, targetValue, unit, startDate, endDate } = req.body;

    if (!title || !targetValue || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Goal title, target value, and target end date are required.',
      });
    }

    let defaultUnit = 'hours';
    if (goalType === 'TopicsCompleted') defaultUnit = 'topics';
    if (goalType === 'QuizScore') defaultUnit = 'quizzes';
    if (goalType === 'TasksCompleted') defaultUnit = 'tasks';

    const goal = await StudyGoal.create({
      userId: req.user._id,
      title,
      goalType: goalType || 'DailyHours',
      targetValue: Number(targetValue),
      currentValue: 0,
      unit: unit || defaultUnit,
      startDate: startDate || new Date(),
      endDate,
      status: 'Active',
    });

    res.status(201).json({
      success: true,
      message: 'Study goal created.',
      data: goal,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a study goal
// @route   PUT /api/goals/:id
// @access  Private
export const updateGoal = async (req, res, next) => {
  try {
    const goal = await StudyGoal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found.' });
    }

    res.status(200).json({
      success: true,
      data: goal,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a study goal
// @route   DELETE /api/goals/:id
// @access  Private
export const deleteGoal = async (req, res, next) => {
  try {
    const goal = await StudyGoal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

    if (!goal) {
      return res.status(404).json({ success: false, message: 'Goal not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Goal deleted.',
    });
  } catch (error) {
    next(error);
  }
};
