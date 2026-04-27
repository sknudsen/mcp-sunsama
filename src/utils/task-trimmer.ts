import type { Task, TaskIntegration } from "sunsama-api/types";

/**
 * Options controlling which fields are included in the trimmed task output.
 *
 * Used by callers (currently `get-tasks-by-day`) that want to suppress
 * heavyweight fields when the consumer doesn't need them — primarily to
 * keep MCP response context small for downstream LLM use. See
 * https://github.com/sknudsen/email-triage-dev/issues/48.
 */
export interface TrimTaskOptions {
  /** When true, omit the `notes` field from the trimmed task. Defaults to false. */
  excludeNotes?: boolean;
  /** When true, omit the `subtasks` field from the trimmed task. Defaults to false. */
  excludeSubtasks?: boolean;
}

/**
 * Trimmed task type containing only essential properties for API responses.
 * Reduces response size by 60-80% while preserving core task information.
 *
 * Extends core Task properties with simplified versions of complex fields:
 * - integration: Service name only (instead of full nested object)
 * - subtasks: Array of titles only (instead of full subtask objects)
 *
 * Both `notes` and `subtasks` are optional on the type because callers may
 * request that they be omitted via `TrimTaskOptions`.
 */
export type TrimmedTask = Pick<Task,
  | '_id'
  | 'text'
  | 'completed'
  | 'assigneeId'
  | 'createdAt'
  | 'lastModified'
  | 'objectiveId'
  | 'completeDate'
  | 'timeEstimate'
  | 'dueDate'
  | 'streamIds'
> & {
  /** Task notes (HTML). Omitted when `excludeNotes` is true. */
  notes?: Task['notes'];
  /** Integration service name (e.g., 'website', 'googleCalendar') or null */
  integration: {
    service: TaskIntegration['service'];
    url?: string;
  } | null;
  /** Array of subtask titles only. Omitted when `excludeSubtasks` is true. */
  subtasks?: string[];
};

/**
 * Trims a task object to include only essential properties for API responses.
 *
 * Included properties:
 * - Core identifiers: _id, assigneeId, objectiveId
 * - Content: text, notes
 * - Status: completed, completeDate
 * - Timestamps: createdAt, lastModified
 * - Planning: timeEstimate, dueDate, streamIds
 * - Simplified integration: service name only (not full nested object)
 * - Simplified subtasks: titles only (not full objects with metadata)
 *
 * Excluded properties (for size reduction):
 * - Internal metadata: notesChecksum, editorVersion, collabSnapshot, __typename
 * - Complex nested objects: full integration objects, sequence, ritual, eventInfo, runDate, timeHorizon
 * - Large arrays: comments, orderings, backlogOrderings, actualTime, scheduledTime, full subtask objects
 * - UI state: subtasksCollapsed, seededEventIds, followers
 * - Redundant fields: completedBy, completeOn, recommendedTimeEstimate, recommendedStreamId, notesMarkdown
 * - Metadata: groupId, taskType, private, deleted, createdBy, archivedAt, duration
 *
 * @param task - Full task object from Sunsama API
 * @param options - Optional flags to omit `notes` and/or `subtasks` from the result
 * @returns Trimmed task object with only essential properties
 */
export function trimTaskForResponse(
  task: Task,
  options: TrimTaskOptions = {},
): TrimmedTask {
  const { excludeNotes = false, excludeSubtasks = false } = options;

  let integration: TrimmedTask['integration'] = null;

  // Extract minimal integration data: service type and URL if available
  // Integration identifiers vary by service - some have URLs (websites), others have different properties
  if (task.integration) {
    integration = { service: task.integration.service };
    if (task.integration.identifier && "url" in task.integration.identifier) {
      integration.url = task.integration.identifier.url;
    }
  }

  const trimmed: TrimmedTask = {
    _id: task._id,
    assigneeId: task.assigneeId,
    completeDate: task.completeDate,
    completed: task.completed,
    createdAt: task.createdAt,
    dueDate: task.dueDate,
    integration: integration,
    lastModified: task.lastModified,
    objectiveId: task.objectiveId,
    streamIds: task.streamIds,
    text: task.text,
    timeEstimate: task.timeEstimate,
  };

  if (!excludeNotes) {
    trimmed.notes = task.notes;
  }

  if (!excludeSubtasks) {
    trimmed.subtasks = task.subtasks.map((st) => st.title);
  }

  return trimmed;
}

/**
 * Trims an array of task objects to include only essential properties.
 *
 * @param tasks - Array of full task objects from Sunsama API
 * @param options - Optional flags to omit `notes` and/or `subtasks` from each result
 * @returns Array of trimmed task objects
 */
export function trimTasksForResponse(
  tasks: Task[],
  options: TrimTaskOptions = {},
): TrimmedTask[] {
  return tasks.map((task) => trimTaskForResponse(task, options));
}