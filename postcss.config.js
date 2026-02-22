import { db } from "./db";
import { rooms, players, type GameRoom, type Player, type BuzzerState, type Cell } from "@shared/schema";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  createRoom(hostName: string): Promise<GameRoom>;
  getRoom(id: string): Promise<GameRoom | undefined>;
  updateRoom(id: string, updates: Partial<Omit<GameRoom, "players">>): Promise<GameRoom>;
  createPlayer(roomId: string, name: string, team: "host" | "green" | "orange"): Promise<Player>;
  getPlayers(roomId: string): Promise<Player[]>;
  updatePlayerTeam(playerId: string, team: "green" | "orange"): Promise<Player>;
}

function generateShortCode() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

function createDefaultBoard(): Cell[] {
  const letters = "أبتثجحخدذرزسشصضطظعغفقكلمنهوي";
  const board: Cell[] = [];
  let letterIndex = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      board.push({ 
        id: `${r}-${c}`, 
        row: r, 
        col: c, 
        color: "neutral",
        letter: letters[letterIndex % letters.length]
      });
      letterIndex++;
    }
  }
  return board;
}

export class DatabaseStorage implements IStorage {
  async createRoom(hostName: string): Promise<GameRoom> {
    const id = generateShortCode();
    const letters = "أبتثجحخدذرزسشصضطظعغفقكلمنهوي";
    const board: Cell[] = [];
    let letterIndex = 0;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        board.push({ 
          id: `${r}-${c}`, 
          row: r, 
          col: c, 
          color: "neutral",
          letter: letters[letterIndex % letters.length]
        });
        letterIndex++;
      }
    }
    const buzzerState: BuzzerState = {
      isLocked: true,
      allowedTeam: "both",
      pressedBy: null
    };

    const [room] = await db.insert(rooms).values({
      id,
      hostName,
      status: "waiting",
      board,
      buzzerState,
    }).returning();

    return { ...room, board: room.board as Cell[], buzzerState: room.buzzerState as BuzzerState, players: [], winningCells: room.winningCells as string[] | null };
  }

  async getRoom(id: string): Promise<GameRoom | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));
    if (!room) return undefined;
    const roomPlayers = await this.getPlayers(id);
    return { ...room, board: room.board as Cell[], buzzerState: room.buzzerState as BuzzerState, players: roomPlayers, winningCells: room.winningCells as string[] | null };
  }

  async updateRoom(id: string, updates: Partial<Omit<GameRoom, "players">>): Promise<GameRoom> {
    const [updated] = await db.update(rooms)
      .set(updates)
      .where(eq(rooms.id, id))
      .returning();
    const roomPlayers = await this.getPlayers(id);
    return { ...updated, board: updated.board as Cell[], buzzerState: updated.buzzerState as BuzzerState, players: roomPlayers, winningCells: updated.winningCells as string[] | null };
  }

  async createPlayer(roomId: string, name: string, team: "host" | "green" | "orange"): Promise<Player> {
    const id = randomUUID();
    const [player] = await db.insert(players).values({
      id,
      roomId,
      name,
      team,
    }).returning();
    return player;
  }

  async getPlayers(roomId: string): Promise<Player[]> {
    return await db.select().from(players).where(eq(players.roomId, roomId));
  }

  async updatePlayerTeam(playerId: string, team: "green" | "orange"): Promise<Player> {
    const [updated] = await db.update(players)
      .set({ team })
      .where(eq(players.id, playerId))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
