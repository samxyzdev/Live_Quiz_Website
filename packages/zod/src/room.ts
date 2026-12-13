import { z } from "zod";
import { DisplayNameSchema, MaxPlayersSchema, SecondsPerQuestionSchema, TimestampSchema } from "./fields";

export const RoomStatusSchema = z.enum(["waiting", "live", "finished", "cancelled"]);
export const RoomCodeSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9]{4}$/, "Enter a four-character room code using letters and numbers.")
  .toUpperCase();

export const RoomSettingsSchema = z.strictObject({
  code: RoomCodeSchema,
  secondsPerQuestion: SecondsPerQuestionSchema.default(30),
  maxPlayers: MaxPlayersSchema.default(50),
});

export const CreateRoomSchema = RoomSettingsSchema.extend({ quizId: z.uuid() });

// A host may omit the short code and let the server generate it.
export const CreateRoomRequestSchema = CreateRoomSchema.extend({ code: RoomCodeSchema.optional() });

const optionalName = DisplayNameSchema.transform((name) => name || undefined).optional();

export const JoinRoomByCodeSchema = z.strictObject({
  code: RoomCodeSchema,
  displayName: optionalName,
});

export const JoinRoomByIdSchema = z.strictObject({
  roomId: z.uuid(),
  displayName: optionalName,
});

// Only the room is identified by a QR. The server creates or resumes the participant.
export const JoinRoomSchema = z.union([JoinRoomByIdSchema, JoinRoomByCodeSchema]);

export const QuizRoomSchema = z
  .strictObject({
    id: z.uuid(),
    quizId: z.uuid(),
    code: RoomCodeSchema,
    status: RoomStatusSchema,
    secondsPerQuestion: SecondsPerQuestionSchema,
    maxPlayers: MaxPlayersSchema,
    createdAt: TimestampSchema,
    startedAt: TimestampSchema.nullable(),
    endedAt: TimestampSchema.nullable(),
  })
  .refine(
    ({ status, startedAt, endedAt }) => {
      switch (status) {
        case "waiting":
          return startedAt === null && endedAt === null;
        case "live":
          return startedAt !== null && endedAt === null;
        case "finished":
          return startedAt !== null && endedAt !== null;
        case "cancelled":
          return endedAt !== null;
      }
    },
    { path: ["status"], message: "Room status and timestamps do not match." },
  )
  .refine(({ startedAt, createdAt }) => !startedAt || startedAt >= createdAt, {
    path: ["startedAt"],
    message: "Room cannot start before creation.",
  })
  .refine(({ endedAt, startedAt, createdAt }) => !endedAt || endedAt >= (startedAt ?? createdAt), {
    path: ["endedAt"],
    message: "Room cannot end before creation or start.",
  });

export const RoomParticipantSchema = z
  .strictObject({
    id: z.uuid(),
    roomId: z.uuid(),
    quizId: z.uuid(),
    displayName: DisplayNameSchema.nullable(),
    joinedAt: TimestampSchema,
    finishedAt: TimestampSchema.nullable(),
  })
  .refine(({ joinedAt, finishedAt }) => !finishedAt || finishedAt >= joinedAt, {
    path: ["finishedAt"],
    message: "A participant cannot finish before joining.",
  });

export type RoomStatus = z.infer<typeof RoomStatusSchema>;
export type RoomSettingsInput = z.input<typeof RoomSettingsSchema>;
export type CreateRoomInput = z.input<typeof CreateRoomSchema>;
export type CreateRoomRequest = z.infer<typeof CreateRoomRequestSchema>;
export type JoinRoomInput = z.input<typeof JoinRoomSchema>;
export type QuizRoom = z.infer<typeof QuizRoomSchema>;
export type RoomParticipant = z.infer<typeof RoomParticipantSchema>;
