# 0012. Course files on the server's own disk

Status: Proposed 2026-12-17 (build step 2, in review).

## Context

Instructors upload PDF, Word, PowerPoint, Excel, pictures, video and audio to
their courses. The owner wants everything on their own servers, with no outside
service. The original plan (ADR 0001) named S3 storage.

## Decision

- Uploaded files are saved under one folder on the server, `UPLOAD_DIR`
  (default `./uploads`), at `organization/course/random-id.ext`. The database
  table `course_files` keeps the original name, type and size.
- Each course has a **file library**: a file is uploaded once and can be shown
  in any number of lessons of that course (`lesson_files`). The database
  refuses to link a lesson to a file from another course.
- **Only known file types** are accepted, decided from the extension:
  PDF, Word, PowerPoint, Excel, CSV, text, PNG/JPG/GIF/WebP, MP4/WebM/MOV,
  MP3/WAV/M4A. HTML, SVG, scripts and archives are refused, because a browser
  could run code inside them.
- Uploads stream straight to disk (no size limit in memory), up to
  `MAX_UPLOAD_MB` (default 1 GB). Uploads from another web site are refused
  (Origin check).
- Files are served only through `/files/{id}`, which checks who is signed in
  every time. Video and audio support skipping ahead (HTTP Range). Every
  response carries `nosniff` and `private, no-store`.
- PDF, pictures, video and audio show inside the lesson page. Word, PowerPoint
  and Excel are downloaded and opened in Office; in-page Office previews come
  later.

## Consequences

- No new dependency or service. Backups must copy the uploads folder as well as
  the database (docs/development.md).
- One server only: if the site ever runs on several servers, the folder must be
  shared storage, or a storage adapter (for example S3-compatible, self-hosted)
  replaces `src/modules/files/storage.ts`. Only that file touches the disk.
