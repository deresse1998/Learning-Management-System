import { z } from "zod";

/** Rules for the course form. Shared by the server action and the tests. */
export const courseInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Enter a course code, for example IDSY 1101.")
    .max(30, "Keep the course code to 30 characters or fewer."),
  title: z
    .string()
    .trim()
    .min(1, "Enter a course title.")
    .max(150, "Keep the title to 150 characters or fewer."),
  term: z.string().trim().max(50, "Keep the term to 50 characters or fewer.").default(""),
  description: z.string().trim().max(5000, "Keep the description to 5,000 characters or fewer.").default(""),
});

export type CourseInput = z.infer<typeof courseInputSchema>;

export const courseIdSchema = z.uuid();
