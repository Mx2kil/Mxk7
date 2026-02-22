import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import confetti from "canvas-confetti";
import { 
  useRoom, useGameWebSocket, useChangeTeam, useSelectCell, 
  useAskQuestion, useBuzz, useJudgeAnswer, useResetGame 
} from "@/hooks/use-game";
import { HexGrid } from "@/components/HexGrid";
import { Buzzer } from "@/components/Buzzer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Users, Trophy, RotateCcw, MessageCircleQuestion, 
  CheckCircle, XCircle, Share2, Copy 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

// Helper to play sound
const playWinSound = () => {
  const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3");
  audio.play().catch(() => {});
};

function TimerDisplay({ endTime }: { endTime: string | Date }) {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((new Date(endTime).getTime() - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  return <div className="text-2xl font-mono font-bold text-red-500 animate-pulse">{timeLeft}</div>;
}

export default function GameRoom() {
  const [, params] = useRoute("/room/:roomId");
  const roomId = params?.roomId || "";
  const [location] = useLocation();
  const { toast } = useToast();
  
  const playerId = localStorage.getItem("playerId");
  
  // Queries & Mutations
  const { data: room, isLoading, error } = useRoom(roomId);
  const changeTeam = useChangeTeam();
  const selectCell = useSelectCell();
  const askQuestion = useAskQuestion();
  const buzz = useBuzz();
  const judge = useJudgeAnswer();
  const resetGame = useResetGame();
  
  // WebSocket Connection
  useGameWebSocket(roomId, playerId || "");

  // Local State
  const [questionInput, setQuestionInput] = useState("");
  const [isQuestionDialogOpen, setIsQuestionDialogOpen] = useState(false);
  const [showWinConfetti, setShowWinConfetti] = useState(false);

  // Derived State
  const me = room?.players.find(p => p.id === playerId);
  const isHost = me?.team === "host";
  
  // Determine if it's my turn/view logic
  const greenPlayers = room?.players.filter(p => p.team === "green") || [];
  const orangePlayers = room?.players.filter(p => p.team === "orange") || [];
  
  // Winning Effect
  useEffect(() => {
    if (room?.winner && !showWinConfetti) {
      setShowWinConfetti(true);
      playWinSound();
      const duration = 5 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: any = setInterval(function() {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
      }, 250);
    } else if (!room?.winner) {
      setShowWinConfetti(false);
    }
  }, [room?.winner]);

  // Auth Guard
  useEffect(() => {
    if (!playerId && !isLoading) {
      window.location.href = "/";
    }
  }, [playerId, isLoading]);

  // Copy Link Handler
  const copyInviteLink = () => {
    const link = `${window.location.origin}/?roomId=${roomId}`;
    navigator.clipboard.writeText(link);
    toast({ title: "تم نسخ الرابط", description: "شارك الرابط مع أصدقائك!" });
  };

  // --- Handlers ---

  const handleTeamJoin = (team: "green" | "orange") => {
    if (!playerId) return;
    changeTeam.mutate({ roomId, playerId, team });
  };

  const handleCellClick = (cellId: string) => {
    if (isHost && room?.status === "playing" && !room?.currentCellId) {
      selectCell.mutate({ roomId, cellId });
    } else if (!isHost && room?.status === "playing") {
      toast({ title: "تنبيه", description: "المضيف فقط من يمكنه اختيار الحرف" });
    }
  };

  const handleStartGame = () => {
    if (isHost) {
      if (greenPlayers.length === 0 || orangePlayers.length === 0) {
        toast({ 
          title: "لا يمكن بدء المباراة", 
          description: "يجب وجود لاعب واحد على الأقل في كل فريق",
          variant: "destructive"
        });
        return;
      }
      
      // Call the API to start the game
      fetch(`/api/rooms/${roomId}/start`, { method: "POST" })
        .then(res => {
          if (res.ok) {
            toast({ title: "بدأت المسابقة", description: "تم قفل الفرق والأسماء وبدء اللعب" });
          } else {
            toast({ title: "خطأ", description: "فشل بدء المسابقة", variant: "destructive" });
          }
        });
    }
  };

  const handleAskQuestion = () => {
    if (!questionInput.trim()) return;
    askQuestion.mutate({ roomId, question: questionInput });
    setIsQuestionDialogOpen(false);
    setQuestionInput("");
  };

  const handleJudge = (correctTeam: "green" | "orange" | "none") => {
    judge.mutate({ roomId, correctTeam });
  };

  // --- Render Loading/Error ---
  if (isLoading) return <div className="h-screen flex items-center justify-center text-white">جاري التحميل...</div>;
  if (error || !room) return <div className="h-screen flex items-center justify-center text-red-400">حدث خطأ في تحميل الغرفة</div>;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden" dir="rtl">
      
      {/* Header */}
      <header className="bg-black/30 backdrop-blur-md border-b border-white/10 p-4 flex justify-between items-center z-10 sticky top-0">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="text-lg px-3 py-1 font-mono tracking-widest bg-white/5 border-white/20">
            {room.id}
          </Badge>
          <Button size="icon" variant="ghost" onClick={copyInviteLink} title="نسخ الرابط">
            <Share2 className="w-5 h-5 text-slate-400 hover:text-white" />
          </Button>
        </div>
        
        <div className="text-xl font-bold text-amber-500 hidden md:block">
          {room.winner ? `الفائز: فريق ${room.winner === "green" ? "الأخضر" : "البرتقالي"}! 🏆` : "مسابقة رمضان"}
        </div>

        <div className="flex items-center gap-2">
          {isHost && room.status === "waiting" && (
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" size="sm" onClick={handleStartGame}>
              بدء المسابقة
            </Button>
          )}
          {isHost && (
            <Button variant="destructive" size="sm" onClick={() => resetGame.mutate({ roomId })}>
              <RotateCcw className="w-4 h-4 ml-2" />
              إعادة اللعبة
            </Button>
          )}
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center border border-slate-500">
            <span className="text-lg font-bold">{me?.name.charAt(0).toUpperCase()}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row p-2 gap-2 overflow-hidden h-[calc(100vh-73px)]">
        
        {/* Left Panel: Green Team */}
        <div className="w-full md:w-48 lg:w-64 flex flex-col gap-2 shrink-0">
          <Card className="flex-1 bg-black/20 border-green-900/50 flex flex-col backdrop-blur-sm overflow-hidden">
            <CardContent className="p-3 flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-2 border-b border-green-500/30 pb-1">
                <h3 className="text-sm font-bold text-green-500 flex items-center gap-1">
                  <Users className="w-4 h-4" /> الفريق الأخضر
                </h3>
                {!isHost && me?.team !== "green" && room.status === "waiting" && greenPlayers.length < 4 && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="h-7 px-2 text-xs border-green-600 text-green-500 hover:bg-green-600 hover:text-white"
                    onClick={() => handleTeamJoin("green")}
                  >
                    انضمام
                  </Button>
                )}
              </div>
              <ScrollArea className="flex-1">
                <div className="space-y-1">
                  {greenPlayers.map(p => (
                    <div key={p.id} className="flex items-center gap-2 bg-green-950/20 p-1.5 rounded border border-green-500/10">
                      <div className="w-6 h-6 rounded-full bg-green-800 flex items-center justify-center text-[10px] text-white border border-green-600">
                        {p.name.charAt(0)}
                      </div>
                      <span className="text-xs text-slate-200 truncate">{p.name}</span>
                      {p.id === room.buzzerState.pressedBy?.playerId && (
                        <div className="mr-auto animate-bounce">🔔</div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Center Panel: Game Board & Action Area */}
        <div className="flex-1 flex flex-col gap-2 relative min-w-0">
          
          {/* Status Bar */}
          <div className="bg-slate-900/80 rounded-lg p-3 text-center border border-white/10 shadow-lg min-h-[60px] flex flex-col items-center justify-center">
            {room.status === "waiting" && (
              <div className="flex flex-col items-center gap-1">
                <p className="text-lg text-slate-300">
                  {isHost ? "اختر حرفاً لتبدأ الجولة" : "في انتظار المضيف..."}
                </p>
                {room.currentCellId && isHost && (
                  <Button 
                    size="sm" 
                    className="bg-amber-600 hover:bg-amber-700 h-8"
                    onClick={() => {
                      setQuestionInput("");
                      setIsQuestionDialogOpen(true);
                    }}
                  >
                    طرح السؤال
                  </Button>
                )}
              </div>
            )}
            {room.status === "playing" && !room.currentQuestion && (
              <div className="flex flex-col items-center gap-1">
                <p className="text-lg text-slate-300">
                  {isHost ? (room.currentCellId ? "تم اختيار الحرف. اطرح السؤال الآن." : "اختر حرفاً لبدء الجولة") : "المضيف يختار الحرف..."}
                </p>
                {room.currentCellId && isHost && (
                  <Button 
                    size="sm" 
                    className="bg-amber-600 hover:bg-amber-700 h-8"
                    onClick={() => {
                      setQuestionInput("");
                      setIsQuestionDialogOpen(true);
                    }}
                  >
                    طرح السؤال
                  </Button>
                )}
              </div>
            )}
            {room.status === "playing" && (
              <div className="w-full flex items-center justify-between gap-4 px-2">
                <div className="flex-1 text-right">
                  <div className="text-[10px] text-amber-500 font-bold uppercase">السؤال الحالي</div>
                  <h2 className="text-lg text-white font-bold leading-tight line-clamp-2">{room.currentQuestion || "في انتظار طرح السؤال..."}</h2>
                </div>
                {room.timerEndsAt && (
                  <div className="flex flex-col items-center shrink-0 bg-black/40 px-3 py-1 rounded-lg border border-red-500/30 min-w-[80px]">
                    <div className="text-[10px] text-slate-400 font-bold">الوقت المتبقي</div>
                    <TimerDisplay endTime={room.timerEndsAt} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Game Area */}
          <div className="flex-1 bg-slate-950/40 rounded-xl border border-white/5 relative flex items-center justify-center overflow-hidden">
            <div className={cn(
              "transition-all duration-500 absolute inset-0 flex items-center justify-center p-4",
              (room.status === "playing" && !!room.currentCellId) ? "opacity-10 scale-90 blur-md pointer-events-none" : "opacity-100 scale-100"
            )}>
              <HexGrid 
                cells={room.board} 
                onCellClick={handleCellClick}
                winningCells={room.winningCells}
                currentCellId={room.currentCellId}
                isHost={isHost}
                disabled={room.status !== "playing" || !!room.currentCellId}
              />
            </div>

            {/* Huge Letter Display */}
            {room.status === "playing" && !!room.currentCellId && (
              <div className="absolute inset-0 flex flex-col items-center justify-start pt-4 md:pt-10 pointer-events-none z-10">
                <div className="text-[10rem] md:text-[15rem] font-bold text-amber-400 drop-shadow-[0_0_30px_rgba(245,158,11,0.5)] leading-none animate-in zoom-in duration-500">
                  {room.board.find(c => c.id === room.currentCellId)?.letter}
                </div>
              </div>
            )}

            {room.status === "playing" && !!room.currentCellId && room.currentQuestion && (
              <div className="z-20 w-full h-full flex flex-col items-center justify-end md:justify-center p-4 pb-10 md:pt-40">
                {isHost ? (
                  <Card className="bg-slate-900/95 border-white/10 shadow-2xl w-full max-w-md pointer-events-auto">
                    <CardContent className="p-6 space-y-4">
                      <h3 className="text-lg text-center font-bold border-b border-white/10 pb-2">تحكيم الإجابة</h3>
                      {room.buzzerState.pressedBy ? (
                        <div className="space-y-4 text-center">
                          <div className={cn(
                            "p-3 rounded-lg border",
                            room.buzzerState.pressedBy.team === "green" ? "bg-green-900/20 border-green-500" : "bg-orange-900/20 border-orange-500"
                          )}>
                            <p className="text-xl font-bold">{room.buzzerState.pressedBy.name}</p>
                          </div>
                          <div className="grid grid-cols-1 gap-2">
                            <Button className="bg-green-600 hover:bg-green-700" onClick={() => handleJudge(room.buzzerState.pressedBy!.team as "green" | "orange")}>
                              <CheckCircle className="ml-2 w-4 h-4" /> إجابة صحيحة
                            </Button>
                          </div>
                          {isHost && (
                            <div className="grid grid-cols-2 gap-2 mt-2">
                              <Button 
                                variant="outline" 
                                className="border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white"
                                onClick={() => {
                                  const otherTeam = room.buzzerState.pressedBy?.team === "green" ? "orange" : "green";
                                  fetch(`/api/rooms/${roomId}/transfer`, { 
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ toTeam: otherTeam })
                                  }).then(res => {
                                    if (res.ok) toast({ title: "تم نقل السؤال", description: `الدور الآن لفريق ${otherTeam === "green" ? "الأخضر" : "البرتقالي"}` });
                                  });
                                }}
                              >
                                نقل للفريق الآخر
                              </Button>
                              <Button 
                                variant="outline" 
                                className="border-slate-500 text-slate-400 hover:bg-slate-500 hover:text-white"
                                onClick={() => {
                                  fetch(`/api/rooms/${roomId}/cancel-question`, { method: "POST" })
                                    .then(res => {
                                      if (res.ok) toast({ title: "تم إلغاء السؤال", description: "عاد النظام لاختيار خلية جديدة" });
                                    });
                                }}
                              >
                                إلغاء السؤال
                              </Button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center space-y-4 py-4 w-full">
                          <p className="text-center text-slate-400 text-xl font-bold">
                            {room.buzzerState.allowedTeam === "both" 
                              ? "في انتظار المتسابقين..." 
                              : `الدور الآن لفريق ${room.buzzerState.allowedTeam === "green" ? "الأخضر" : "البرتقالي"}`}
                          </p>
                          
                          {isHost && room.buzzerState.allowedTeam !== "both" && (
                            <div className="w-full max-w-sm space-y-3">
                              <div className="grid grid-cols-1 gap-2">
                                <Button 
                                  className="bg-green-600 hover:bg-green-700" 
                                  onClick={() => handleJudge(room.buzzerState.allowedTeam as "green" | "orange")}
                                >
                                  <CheckCircle className="ml-2 w-4 h-4" /> إجابة صحيحة
                                </Button>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-2">
                                <Button 
                                  variant="outline" 
                                  className="border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white"
                                  onClick={() => {
                                    const otherTeam = room.buzzerState.allowedTeam === "green" ? "orange" : "green";
                                    fetch(`/api/rooms/${roomId}/transfer`, { 
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ toTeam: otherTeam })
                                    }).then(res => {
                                      if (res.ok) toast({ title: "تم نقل السؤال", description: `الدور الآن لفريق ${otherTeam === "green" ? "الأخضر" : "البرتقالي"}` });
                                    });
                                  }}
                                >
                                  نقل للفريق الآخر
                                </Button>
                                <Button 
                                  variant="outline" 
                                  className="border-slate-500 text-slate-400 hover:bg-slate-500 hover:text-white"
                                  onClick={() => {
                                    fetch(`/api/rooms/${roomId}/cancel-question`, { method: "POST" })
                                      .then(res => {
                                        if (res.ok) toast({ title: "تم إنهاء السؤال", description: "عاد النظام لاختيار خلية جديدة" });
                                      });
                                  }}
                                >
                                  إنهاء السؤال
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <Buzzer 
                    buzzerState={room.buzzerState}
                    playerTeam={me?.team as "green" | "orange"}
                    onBuzz={() => buzz.mutate({ roomId, playerId: playerId! })}
                    disabled={false}
                  />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Orange Team */}
        <div className="w-full md:w-48 lg:w-64 flex flex-col gap-2 shrink-0">
          <Card className="flex-1 bg-black/20 border-orange-900/50 flex flex-col backdrop-blur-sm overflow-hidden">
            <CardContent className="p-3 flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-2 border-b border-orange-500/30 pb-1">
                <h3 className="text-sm font-bold text-orange-500 flex items-center gap-1">
                  <Users className="w-4 h-4" /> الفريق البرتقالي
                </h3>
                {!isHost && me?.team !== "orange" && room.status === "waiting" && orangePlayers.length < 4 && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="h-7 px-2 text-xs border-orange-600 text-orange-500 hover:bg-orange-600 hover:text-white"
                    onClick={() => handleTeamJoin("orange")}
                  >
                    انضمام
                  </Button>
                )}
              </div>
              <ScrollArea className="flex-1">
                <div className="space-y-1">
                  {orangePlayers.map(p => (
                    <div key={p.id} className="flex items-center gap-2 bg-orange-950/20 p-1.5 rounded border border-orange-500/10">
                      <div className="w-6 h-6 rounded-full bg-orange-800 flex items-center justify-center text-[10px] text-white border border-orange-600">
                        {p.name.charAt(0)}
                      </div>
                      <span className="text-xs text-slate-200 truncate">{p.name}</span>
                      {p.id === room.buzzerState.pressedBy?.playerId && (
                        <div className="mr-auto animate-bounce">🔔</div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Host Question Dialog */}
      <Dialog open={isQuestionDialogOpen} onOpenChange={setIsQuestionDialogOpen}>
        <DialogContent className="sm:max-w-md bg-slate-900 border-white/10 text-white" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-500">
              <MessageCircleQuestion className="w-6 h-6" />
              طرح سؤال
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-slate-300">لقد اخترت الخلية رقم <span className="font-bold text-white">{room.currentCellId ? (room.board.find(c => c.id === room.currentCellId)?.row! * 5 + room.board.find(c => c.id === room.currentCellId)?.col! + 1) : ""}</span>.</p>
            <Input
              autoFocus
              placeholder="اكتب السؤال هنا..."
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              className="bg-black/40 border-white/20 text-white placeholder:text-slate-500"
            />
          </div>
          <DialogFooter className="sm:justify-start">
            <Button 
              type="button" 
              onClick={handleAskQuestion}
              disabled={!questionInput.trim() || askQuestion.isPending}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white"
            >
              طرح السؤال وبدء الجولة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
