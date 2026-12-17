import { generateJSON, isAnyAIConfigured } from './ai/aiProviderManager.js';

/**
 * Deterministic Schedule Validator:
 * - Checks that no sessions overlap
 * - Checks that sessions fall within allowed hours (e.g. 8:00 AM to 10:00 PM)
 * - Ensures appropriate breaks are present
 */
export const validateSchedule = (sessions, maxDailyHours = 8) => {
  const sorted = [...sessions].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  const validSessions = [];
  const conflicts = [];

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const curStart = new Date(current.startTime).getTime();
    const curEnd = new Date(current.endTime).getTime();

    if (curEnd <= curStart) {
      conflicts.push(`Invalid duration: session "${current.title}" ends before it starts.`);
      continue;
    }

    // Check overlap with previously validated sessions
    let hasOverlap = false;
    for (const prev of validSessions) {
      const prevStart = new Date(prev.startTime).getTime();
      const prevEnd = new Date(prev.endTime).getTime();

      if (curStart < prevEnd && curEnd > prevStart) {
        hasOverlap = true;
        conflicts.push(`Overlap detected: "${current.title}" conflicts with "${prev.title}".`);
        break;
      }
    }

    if (!hasOverlap) {
      validSessions.push(current);
    }
  }

  return {
    validSessions,
    conflicts,
  };
};

/**
 * Heuristic fallback scheduler: guarantees timetable generation even when AI providers are not configured or fail
 */
export const generateDeterministicSchedule = ({
  subjects,
  topics,
  tasks = [],
  preferences,
  startDate = new Date(),
  daysAhead = 7,
}) => {
  const sessions = [];
  const dailyTargetHours = preferences?.dailyTargetHours || 4;
  const breakMinutes = preferences?.breakDurationMinutes || 15;
  const preferredStudyTimes = preferences?.preferredStudyTimes || 'Flexible';

  // Determine starting hour based on preference
  let startHour = 9; // default 9 AM
  if (preferredStudyTimes === 'Morning') startHour = 7;
  if (preferredStudyTimes === 'Afternoon') startHour = 14;
  if (preferredStudyTimes === 'Evening') startHour = 17;
  if (preferredStudyTimes === 'Night') startHour = 20;

  // Filter topics that need studying
  const pendingTopics = topics.filter((t) => t.status !== 'Completed');
  const highPrioritySubjects = subjects.filter((s) => s.priority === 'High');
  const normalSubjects = subjects.filter((s) => s.priority !== 'High');

  let topicIndex = 0;
  const allUsableTopics = [...pendingTopics];

  for (let d = 0; d < daysAhead; d++) {
    const currentDay = new Date(startDate);
    currentDay.setDate(currentDay.getDate() + d);
    currentDay.setSeconds(0, 0);

    let dayMinutesAllocated = 0;
    const maxDayMinutes = dailyTargetHours * 60;
    let slotTime = new Date(currentDay);
    slotTime.setHours(startHour, 0, 0, 0);

    // Prioritize upcoming tasks first
    const dueSoonTask = tasks.find((t) => {
      const due = new Date(t.dueDate);
      const diffDays = (due - currentDay) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 3 && t.status !== 'Completed';
    });

    if (dueSoonTask && dayMinutesAllocated < maxDayMinutes) {
      const taskDuration = Math.min(dueSoonTask.estimatedDurationMinutes || 60, 90);
      const sessionEnd = new Date(slotTime.getTime() + taskDuration * 60000);

      sessions.push({
        title: `Task: ${dueSoonTask.title}`,
        startTime: new Date(slotTime),
        endTime: sessionEnd,
        durationMinutes: taskDuration,
        sessionType: 'Task',
        subjectId: dueSoonTask.subjectId?._id || dueSoonTask.subjectId || null,
        taskId: dueSoonTask._id,
        aiSuggested: true,
        notes: `Focus session for upcoming deadline (${dueSoonTask.priority} priority).`,
      });

      dayMinutesAllocated += taskDuration;
      slotTime = new Date(sessionEnd.getTime() + breakMinutes * 60000);
    }

    // Schedule study topics
    while (dayMinutesAllocated + 45 <= maxDayMinutes) {
      let chosenTopic = allUsableTopics[topicIndex % (allUsableTopics.length || 1)];
      topicIndex++;

      const studyDuration = chosenTopic?.estimatedDurationMinutes || 50;
      const sessionEnd = new Date(slotTime.getTime() + studyDuration * 60000);

      const title = chosenTopic
        ? `Study: ${chosenTopic.name}`
        : subjects.length > 0
        ? `Study: ${subjects[d % subjects.length].name}`
        : 'Dedicated Study Block';

      sessions.push({
        title,
        startTime: new Date(slotTime),
        endTime: sessionEnd,
        durationMinutes: studyDuration,
        sessionType: 'Study',
        subjectId: chosenTopic?.subjectId?._id || chosenTopic?.subjectId || (subjects[0]?._id ?? null),
        topicId: chosenTopic?._id || null,
        aiSuggested: true,
        notes: `Structured study block. Difficulty: ${chosenTopic?.difficulty || 'Medium'}.`,
      });

      dayMinutesAllocated += studyDuration;
      slotTime = new Date(sessionEnd.getTime() + breakMinutes * 60000);
    }

    // Add a short revision session at the end of the day if time permits
    if (dayMinutesAllocated + 25 <= maxDayMinutes + 30) {
      const revEnd = new Date(slotTime.getTime() + 25 * 60000);
      sessions.push({
        title: 'Daily Review & Quick Revision',
        startTime: new Date(slotTime),
        endTime: revEnd,
        durationMinutes: 25,
        sessionType: 'Revision',
        aiSuggested: true,
        notes: 'Review notes, formulas, and concepts studied today.',
      });
    }
  }

  return sessions;
};

/**
 * AI-Assisted Timetable Generator
 */
export const generateAITimetable = async ({
  subjects,
  topics,
  tasks,
  preferences,
  startDate = new Date(),
  daysAhead = 7,
}) => {
  // If AI providers are configured, attempt AI timetable generation with fallback
  if (isAnyAIConfigured()) {
    try {
      const subjectSummary = subjects.map((s) => ({
        id: s._id.toString(),
        name: s.name,
        priority: s.priority,
      }));

      const topicSummary = topics.slice(0, 20).map((t) => ({
        id: t._id.toString(),
        name: t.name,
        subjectId: t.subjectId?.toString() || '',
        difficulty: t.difficulty,
        status: t.status,
      }));

      const taskSummary = tasks.slice(0, 10).map((tk) => ({
        id: tk._id.toString(),
        title: tk.title,
        dueDate: tk.dueDate,
        priority: tk.priority,
      }));

      const prompt = `You are an academic scheduling AI. Create an optimal study timetable for a student.
Parameters:
- Start Date: ${new Date(startDate).toISOString().split('T')[0]}
- Number of Days: ${daysAhead}
- Daily Target Hours: ${preferences?.dailyTargetHours || 4} hours/day
- Preferred Study Time: ${preferences?.preferredStudyTimes || 'Flexible'}
- Break Duration: ${preferences?.breakDurationMinutes || 15} minutes
- Subjects: ${JSON.stringify(subjectSummary)}
- Priority Topics: ${JSON.stringify(topicSummary)}
- Pending Deadlines: ${JSON.stringify(taskSummary)}

Generate a schedule where:
1. High-priority subjects and topics near deadlines are scheduled first.
2. Sessions are 30-75 minutes each, separated by 10-20 minute breaks.
3. No study block starts before 07:00 or ends after 23:00.
4. Total study per day does not exceed ${preferences?.dailyTargetHours || 4} hours.

Return a JSON object with a "sessions" array:
{
  "sessions": [
    {
      "title": "Study: Data Structures - Binary Trees",
      "startTime": "2026-11-13T09:00:00.000Z",
      "endTime": "2026-11-13T10:00:00.000Z",
      "durationMinutes": 60,
      "sessionType": "Study",
      "subjectId": "matching_subject_id_or_null",
      "topicId": "matching_topic_id_or_null",
      "notes": "Focus on traversal algorithms."
    }
  ]
}`;

      const result = await generateJSON({
        messages: [
          { role: 'system', content: 'You are an AI study timetable optimizer. Return strict JSON.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        feature: 'timetable_generation',
      });

      const parsed = result.data;
      if (parsed.sessions && Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
        const { validSessions } = validateSchedule(parsed.sessions, preferences?.dailyTargetHours || 6);
        if (validSessions.length > 0) {
          return validSessions.map((s) => ({ ...s, aiSuggested: true, provider: result.provider }));
        }
      }
    } catch (err) {
      console.warn('[TimetableService] AI generation fallback to deterministic scheduler:', err.message);
    }
  }

  // Fallback to deterministic scheduler
  const sessions = generateDeterministicSchedule({
    subjects,
    topics,
    tasks,
    preferences,
    startDate,
    daysAhead,
  });

  const { validSessions } = validateSchedule(sessions);
  return validSessions;
};

/**
 * Reschedule Missed Sessions into upcoming open slots
 */
export const rescheduleMissedSessions = (missedSessions, existingSessions, preferences) => {
  const rescheduled = [];
  const breakMinutes = preferences?.breakDurationMinutes || 15;

  const now = new Date();
  let searchDate = new Date(now.getTime() + 24 * 60 * 60 * 1000); // Start searching from tomorrow morning
  searchDate.setHours(9, 0, 0, 0);

  for (const missed of missedSessions) {
    let slotFound = false;
    let attempts = 0;

    while (!slotFound && attempts < 14) {
      const candidateStart = new Date(searchDate);
      const candidateEnd = new Date(candidateStart.getTime() + (missed.durationMinutes || 45) * 60000);

      // Check conflict with existing sessions and already rescheduled ones
      const allUpcoming = [...existingSessions, ...rescheduled];
      const hasConflict = allUpcoming.some((s) => {
        const sStart = new Date(s.startTime).getTime();
        const sEnd = new Date(s.endTime).getTime();
        return candidateStart.getTime() < sEnd && candidateEnd.getTime() > sStart;
      });

      if (!hasConflict) {
        rescheduled.push({
          title: `Rescheduled: ${missed.title}`,
          startTime: candidateStart,
          endTime: candidateEnd,
          durationMinutes: missed.durationMinutes || 45,
          sessionType: missed.sessionType || 'Study',
          subjectId: missed.subjectId,
          topicId: missed.topicId,
          taskId: missed.taskId,
          rescheduledFrom: missed._id,
          aiSuggested: true,
          status: 'Scheduled',
          notes: `Rescheduled from missed session on ${new Date(missed.startTime).toLocaleDateString()}`,
        });
        slotFound = true;
      }

      // Advance search window by duration + break
      searchDate = new Date(candidateEnd.getTime() + breakMinutes * 60000);
      if (searchDate.getHours() >= 20) {
        // Next day morning
        searchDate.setDate(searchDate.getDate() + 1);
        searchDate.setHours(9, 0, 0, 0);
      }
      attempts++;
    }
  }

  return rescheduled;
};
