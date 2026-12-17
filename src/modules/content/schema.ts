import { z } from "zod";

export const idSchema = z.uuid();

export const moduleTitleSchema = z
  .string()
  .trim()
  .min(1, "Enter a module title.")
  .max(150, "Keep the module title to 150 characters or fewer.");

export const lessonInputSchema = z.object({
  title: z.string().trim().min(1, "Enter a lesson title.").max(150, "Keep the title to 150 characters or fewer."),
  topic: z.string().trim().max(150, "Keep the topic to 150 characters or fewer.").default(""),
  body: z.string().max(50_000, "Keep the lesson text to 50,000 characters or fewer.").default(""),
  moduleId: idSchema,
});

export type LessonInput = z.infer<typeof lessonInputSchema>;
