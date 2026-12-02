import { z } from "zod";
import { createRecord, listRecords, updateRecord } from "./records";
import { apiCall } from "./client";

export const noteSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  content: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  revision: z.number(),
});
export type Note = z.infer<typeof noteSchema>;
export const notesQueryKey = ["notes"] as const;
export const listNotes = (signal?: AbortSignal) => listRecords("notes", noteSchema, signal);
export const createNote = (title: string, content: string) =>
  createRecord("notes", { title, content }, noteSchema);
export const getNote = (id: string, signal?: AbortSignal) =>
  apiCall({ path: `/api/v1/records/notes/${id}`, schema: noteSchema, signal });
export const updateNote = (id: string, title: string, content: string, revision: number) =>
  updateRecord("notes", id, { title, content }, noteSchema, revision);
