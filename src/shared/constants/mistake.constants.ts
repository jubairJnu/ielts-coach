import type { Skill } from "@/shared/types/skill.types";

export const MISTAKE_STATUSES = ["new", "reviewing", "mastered"] as const;

export const REASON_CATEGORIES = [
  "vocabulary",
  "time",
  "misread",
  "assumption",
  "grammar",
  "spelling",
  "concept",
  "other",
  "unknown",
] as const;

export const QUESTION_TYPES: Record<Skill, readonly string[]> = {
  reading: [
    "Multiple choice",
    "True / False / Not Given",
    "Yes / No / Not Given",
    "Matching headings",
    "Matching information",
    "Matching features",
    "Matching sentence endings",
    "Sentence completion",
    "Summary / note / table completion",
    "Diagram labelling",
    "Short answer",
    "Other",
  ],
  listening: [
    "Multiple choice",
    "Matching",
    "Plan / map / diagram labelling",
    "Form / note / table completion",
    "Sentence completion",
    "Short answer",
    "Other",
  ],
  writing: ["Task 1", "Task 2", "Other"],
  speaking: ["Part 1", "Part 2", "Part 3", "Other"],
};
