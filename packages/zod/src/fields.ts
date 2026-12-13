import { z } from "zod";

// Drizzle returns Date objects. JSON responses carry the same instant as ISO text.
export const TimestampSchema = z.union([
  z.date(),
  z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .pipe(z.date()),
]);

export const DisplayNameSchema = z.string().trim().max(28);
export const MaxPlayersSchema = z.int().min(1).max(100);
export const SecondsPerQuestionSchema = z.int().min(1).max(32767);
