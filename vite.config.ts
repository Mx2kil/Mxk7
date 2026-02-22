import { pgTable, text, varchar, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// --- Enums and Types ---
export const TeamEnum = z.enum(["host", "green", "orange"]);
export type Team = z.infer<typeof TeamEnum>;

export const RoomStatusEnum = z.enum(["waiting", "playing", "finished"]);
export type RoomStatus = z.infer<typeof RoomStatusEnum>;

export const CellColorEnum = z.enum(["neutral", "green", "orange"]);
export type CellColor = z.infer<typeof CellColorEnum>;

export const BuzzerStateSchema = z.object({
  isLocked: z.boolean(),
  allowedTeam: z.enum(["green", "orange", "both"]), // which team is allowed to buzz
  pressedBy: z.object({
    playerId: z.string(),
    name: z.string(),
    team: TeamEnum,
    timestamp: z.number()
  }).nullable(),
});
export type BuzzerState = z.infer<typeof BuzzerStateSchema>;

export const CellSchema = z.object({
  id: z.string(), // e.g., "0-0", "0-1"
  row: z.number(),
  col: z.number(),
  color: CellColorEnum,
  letter: z.string(),
});
export type Cell = z.infer<typeof CellSchema>;

// --- Tables ---
export const rooms = pgTable("rooms", {
  id: varchar("id").primaryKey(), // Short unique code like "A1B2"
  hostName: text("host_name").notNull(),
  status: text("status").notNull().default("waiting"), // 'waiting', 'playing', 'finished'
  board: jsonb("board").notNull(), // Array of Cell
  currentCellId: text("current_cell_id"),
  currentQuestion: text("current_question"),
  timerEndsAt: timestamp("timer_ends_at"),
  buzzerState: jsonb("buzzer_state").notNull(), // BuzzerState
  winner: text("winner"), // 'green', 'orange', null
  winningCells: jsonb("winning_cells"), // array of cell ids that form the winning line
  createdAt: timestamp("created_at").defaultNow(),
});

export const players = pgTable("players", {
  id: varchar("id").primaryKey(), // UUID
  roomId: varchar("room_id").notNull(),
  name: text("name").notNull(),
  team: text("team").notNull(), // 'host', 'green', 'orange'
  joinedAt: timestamp("joined_at").defaultNow(),
});

// --- Base Schemas ---
export const insertRoomSchema = createInsertSchema(rooms);
export const insertPlayerSchema = createInsertSchema(players);

// --- API Contract Types ---
export type Room = typeof rooms.$inferSelect;
export type Player = typeof players.$inferSelect;

// Parsed Room (board and buzzerState as proper types)
export interface GameRoom extends Omit<Room, "board" | "buzzerState" | "winningCells"> {
  board: Cell[];
  buzzerState: BuzzerState;
  winningCells: string[] | null;
  players: Player[];
}

export const CreateRoomRequestSchema = z.object({
  hostName: z.string().min(1, "Name is required"),
});
export type CreateRoomRequest = z.infer<typeof CreateRoomRequestSchema>;

export const JoinRoomRequestSchema = z.object({
  playerName: z.string().min(1, "Name is required"),
});
export type JoinRoomRequest = z.infer<typeof JoinRoomRequestSchema>;

export const JoinRoomResponseSchema = z.object({
  room: z.any(), // GameRoom
  player: z.any(), // Player
});
export type JoinRoomResponse = z.infer<typeof JoinRoomResponseSchema>;

// Action Payloads
export const ChangeTeamActionSchema = z.object({
  team: z.enum(["green", "orange"]),
});

export const SelectCellActionSchema = z.object({
  cellId: z.string(),
});

export const AskQuestionActionSchema = z.object({
  question: z.string(),
});

export const JudgeAnswerActionSchema = z.object({
  correctTeam: z.enum(["green", "orange", "none"]),
});

// WS Messages
export const WS_EVENTS = {
  ROOM_UPDATE: "room-update",
  ERROR: "error",
} as const;

export interface WsMessage<T = unknown> {
  type: (typeof WS_EVENTS)[keyof typeof WS_EVENTS];
  payload: T;
}
