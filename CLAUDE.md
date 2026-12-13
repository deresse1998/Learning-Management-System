# CLAUDE.md

Guidance for AI assistants (and new contributors) working in this repository.

## What this project is

A learning management system for Advanced Manufacturing students: course
materials, quizzes, standards-aligned practice, mobile friendly, flexible
learning. See [README.md](README.md) for the full goal.

The owner is an instructor, not a full-time developer. Explain changes in plain
language and keep things simple.

## Current state

The repository is new. There is no code and no tech stack yet. Do not pick a
framework, database or hosting service without asking the owner first. When a
stack is chosen, update this file with the setup, run and test commands.

## Planned structure

Use this layout unless the owner decides otherwise:

```
docs/        Plans, decisions and notes
content/     Course materials and quiz content (plain text or Markdown when possible)
src/         Application code
tests/       Automated tests
```

## Core ideas (domain terms)

- **Course**: a class, made of modules.
- **Module**: a unit inside a course, made of lessons, practice and quizzes.
- **Lesson**: one piece of course material.
- **Quiz**: graded questions with instant feedback.
- **Standard**: an industry skill or competency. Lessons, practice items and
  quiz questions are tagged with the standards they cover.
- **Roles**: student and instructor (admin may come later).

## Workflow

1. Work on a branch, never directly on `main`.
2. Keep each change small and focused on one thing.
3. Open a pull request with a short, plain-language summary of what changed and why.
4. The owner reviews and merges.

## Conventions

- **Mobile first**: design for a phone screen, then scale up.
- **Accessible**: readable text, good color contrast, works with a keyboard and
  screen reader (aim for WCAG 2.1 AA).
- **Simple over clever**: choose the easiest approach that works. Avoid adding
  libraries that are not needed.
- **Keep content separate from code**: instructors should be able to edit
  course materials and quizzes without touching application code.
- **Student privacy**: never commit real student names, grades or other personal
  data. Use made-up sample data. Never commit passwords or API keys.
- **Docs**: update README.md and this file when setup steps or structure change.
