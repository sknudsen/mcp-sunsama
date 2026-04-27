import { describe, test, expect } from "bun:test";
import type { Task } from "sunsama-api/types";
import {
  trimTaskForResponse,
  trimTasksForResponse,
} from "../../../src/utils/task-trimmer.js";

/**
 * Build a minimal Task fixture. Only the fields used by the trimmer carry
 * meaningful values; the rest are stubbed with empty/null defaults to satisfy
 * the type without bloating the test.
 */
function makeTask(overrides: Partial<Task> = {}): Task {
  const base: Task = {
    _id: "task-1",
    groupId: "group-1",
    taskType: "task",
    streamIds: ["stream-a"],
    recommendedStreamId: null,
    eventInfo: null,
    seededEventIds: null,
    private: false,
    assigneeId: "user-1",
    createdBy: "user-1",
    integration: null,
    deleted: false,
    text: "Write tests",
    notes: "<p>Detailed HTML notes that we may want to drop</p>",
    notesMarkdown: null,
    notesChecksum: null,
    editorVersion: null,
    collabSnapshot: null,
    completed: false,
    completedBy: null,
    completeDate: null,
    completeOn: null,
    archivedAt: null,
    duration: null,
    runDate: null,
    snooze: null,
    timeHorizon: null,
    dueDate: null,
    comments: [],
    orderings: [],
    backlogOrderings: [],
    subtasks: [
      {
        _id: "sub-1",
        title: "First subtask",
        completed: false,
        snooze: null,
        recommendedTimeEstimate: null,
        timeEstimate: null,
        actualTime: [],
        scheduledTime: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        lastModified: "2026-01-01T00:00:00.000Z",
        __typename: "TaskSubtask",
      } as Task["subtasks"][number],
      {
        _id: "sub-2",
        title: "Second subtask",
        completed: true,
        snooze: null,
        recommendedTimeEstimate: null,
        timeEstimate: null,
        actualTime: [],
        scheduledTime: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        lastModified: "2026-01-01T00:00:00.000Z",
        __typename: "TaskSubtask",
      } as Task["subtasks"][number],
    ],
    subtasksCollapsed: null,
    sequence: null,
    followers: [],
    recommendedTimeEstimate: null,
    timeEstimate: 30,
    actualTime: [],
    scheduledTime: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    lastModified: "2026-01-01T00:00:00.000Z",
    objectiveId: null,
    ritual: null,
    __typename: "Task",
  };

  return { ...base, ...overrides };
}

describe("trimTaskForResponse", () => {
  test("includes notes and subtasks by default (backwards compatible)", () => {
    const trimmed = trimTaskForResponse(makeTask());

    expect(trimmed.notes).toBe(
      "<p>Detailed HTML notes that we may want to drop</p>",
    );
    expect(trimmed.subtasks).toEqual(["First subtask", "Second subtask"]);
  });

  test("omits notes when excludeNotes is true", () => {
    const trimmed = trimTaskForResponse(makeTask(), { excludeNotes: true });

    expect("notes" in trimmed).toBe(false);
    // subtasks still present when not explicitly excluded
    expect(trimmed.subtasks).toEqual(["First subtask", "Second subtask"]);
  });

  test("omits subtasks when excludeSubtasks is true", () => {
    const trimmed = trimTaskForResponse(makeTask(), { excludeSubtasks: true });

    expect("subtasks" in trimmed).toBe(false);
    // notes still present when not explicitly excluded
    expect(trimmed.notes).toBe(
      "<p>Detailed HTML notes that we may want to drop</p>",
    );
  });

  test("omits both fields when both flags are true", () => {
    const trimmed = trimTaskForResponse(makeTask(), {
      excludeNotes: true,
      excludeSubtasks: true,
    });

    expect("notes" in trimmed).toBe(false);
    expect("subtasks" in trimmed).toBe(false);
    // Core fields still present
    expect(trimmed._id).toBe("task-1");
    expect(trimmed.text).toBe("Write tests");
  });
});

describe("trimTasksForResponse", () => {
  test("applies exclusion options to every task in the array", () => {
    const tasks = [
      makeTask({ _id: "a" }),
      makeTask({ _id: "b" }),
      makeTask({ _id: "c" }),
    ];

    const trimmed = trimTasksForResponse(tasks, {
      excludeNotes: true,
      excludeSubtasks: true,
    });

    expect(trimmed).toHaveLength(3);
    for (const task of trimmed) {
      expect("notes" in task).toBe(false);
      expect("subtasks" in task).toBe(false);
    }
  });

  test("defaults to including notes and subtasks", () => {
    const trimmed = trimTasksForResponse([makeTask()]);

    expect(trimmed[0]?.notes).toBeDefined();
    expect(trimmed[0]?.subtasks).toBeDefined();
  });
});
