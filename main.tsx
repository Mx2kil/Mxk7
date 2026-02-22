import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, ws } from "@shared/routes";
import { 
  type CreateRoomRequest, 
  type JoinRoomRequest, 
  type GameRoom, 
  type Player,
  type WsMessage
} from "@shared/schema";
import { useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";

// --- Queries ---

export function useRoom(roomId: string) {
  return useQuery({
    queryKey: [api.rooms.get.path, roomId],
    queryFn: async () => {
      const url = buildUrl(api.rooms.get.path, { roomId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch room");
      return await res.json() as GameRoom;
    },
    enabled: !!roomId,
    refetchInterval: 5000, // Fallback polling
  });
}

// --- Mutations ---

export function useCreateRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateRoomRequest) => {
      const res = await fetch(api.rooms.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create room");
      return await res.json() as { room: GameRoom, player: Player };
    },
    onSuccess: (data) => {
      queryClient.setQueryData([api.rooms.get.path, data.room.id], data.room);
    },
  });
}

export function useJoinRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ roomId, playerName }: { roomId: string } & JoinRoomRequest) => {
      const url = buildUrl(api.rooms.join.path, { roomId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName }),
      });
      if (!res.ok) throw new Error("Failed to join room");
      return await res.json() as { room: GameRoom, player: Player };
    },
    onSuccess: (data) => {
      queryClient.setQueryData([api.rooms.get.path, data.room.id], data.room);
    },
  });
}

export function useChangeTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ roomId, playerId, team }: { roomId: string, playerId: string, team: "green" | "orange" }) => {
      const url = buildUrl(api.rooms.actionChangeTeam.path, { roomId, playerId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ team }),
      });
      if (!res.ok) throw new Error("Failed to change team");
      return await res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.rooms.get.path, variables.roomId] });
    },
  });
}

export function useSelectCell() {
  return useMutation({
    mutationFn: async ({ roomId, cellId }: { roomId: string, cellId: string }) => {
      const url = buildUrl(api.rooms.actionSelectCell.path, { roomId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cellId }),
      });
      if (!res.ok) throw new Error("Failed to select cell");
      return await res.json();
    },
  });
}

export function useAskQuestion() {
  return useMutation({
    mutationFn: async ({ roomId, question }: { roomId: string, question: string }) => {
      const url = buildUrl(api.rooms.actionAskQuestion.path, { roomId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!res.ok) throw new Error("Failed to ask question");
      return await res.json();
    },
  });
}

export function useBuzz() {
  return useMutation({
    mutationFn: async ({ roomId, playerId }: { roomId: string, playerId: string }) => {
      const url = buildUrl(api.rooms.actionBuzz.path, { roomId, playerId });
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) throw new Error("Failed to buzz");
      return await res.json();
    },
  });
}

export function useJudgeAnswer() {
  return useMutation({
    mutationFn: async ({ roomId, correctTeam }: { roomId: string, correctTeam: "green" | "orange" | "none" }) => {
      const url = buildUrl(api.rooms.actionJudge.path, { roomId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correctTeam }),
      });
      if (!res.ok) throw new Error("Failed to judge answer");
      return await res.json();
    },
  });
}

export function useResetGame() {
  return useMutation({
    mutationFn: async ({ roomId }: { roomId: string }) => {
      const url = buildUrl(api.rooms.actionReset.path, { roomId });
      const res = await fetch(url, { method: "POST" });
      if (!res.ok) throw new Error("Failed to reset game");
      return await res.json();
    },
  });
}

// --- WebSocket Hook ---

export function useGameWebSocket(roomId: string, playerId: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!roomId || !playerId) return;

    // Determine WS protocol based on current window location
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/api/rooms/${roomId}/ws?playerId=${playerId}`;

    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("Connected to game room");
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as WsMessage;
        
        if (message.type === "room-update") {
          const roomData = message.payload as GameRoom;
          queryClient.setQueryData([api.rooms.get.path, roomId], roomData);
        } else if (message.type === "error") {
          toast({
            variant: "destructive",
            title: "Error",
            description: String(message.payload),
          });
        }
      } catch (err) {
        console.error("Failed to parse WS message", err);
      }
    };

    socket.onclose = () => {
      console.log("Disconnected from game room");
    };

    return () => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    };
  }, [roomId, playerId, queryClient, toast]);

  return socketRef.current;
}
