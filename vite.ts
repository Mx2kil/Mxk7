import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useCreateRoom, useJoinRoom } from "@/hooks/use-game";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Moon, Star } from "lucide-react";

export default function Home() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // URL Params parsing for invite links
  const searchParams = new URLSearchParams(window.location.search);
  const inviteRoomId = searchParams.get("roomId");

  const [hostName, setHostName] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [roomIdInput, setRoomIdInput] = useState(inviteRoomId || "");

  const createRoom = useCreateRoom();
  const joinRoom = useJoinRoom();

  const handleCreate = async () => {
    if (!hostName.trim()) return;
    try {
      const { room, player } = await createRoom.mutateAsync({ hostName });
      localStorage.setItem("playerId", player.id);
      localStorage.setItem("playerTeam", player.team);
      setLocation(`/room/${room.id}`);
    } catch (err: any) {
      toast({ 
        variant: "destructive", 
        title: "خطأ", 
        description: err.message 
      });
    }
  };

  const handleJoin = async () => {
    if (!playerName.trim() || !roomIdInput.trim()) return;
    try {
      const { room, player } = await joinRoom.mutateAsync({ 
        roomId: roomIdInput.trim().toUpperCase(), 
        playerName 
      });
      localStorage.setItem("playerId", player.id);
      localStorage.setItem("playerTeam", player.team);
      setLocation(`/room/${room.id}`);
    } catch (err: any) {
      toast({ 
        variant: "destructive", 
        title: "خطأ", 
        description: err.message 
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" dir="rtl">
      
      {/* Background decorations */}
      <Moon className="absolute top-10 right-10 w-24 h-24 text-yellow-100/20 rotate-[-12deg]" />
      <Star className="absolute top-32 left-20 w-8 h-8 text-yellow-400/30 animate-pulse" />
      <Star className="absolute bottom-20 right-40 w-12 h-12 text-yellow-400/20 animate-pulse delay-700" />
      
      <div className="w-full max-w-md z-10">
        <div className="text-center mb-8">
          <h1 className="text-5xl md:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-amber-600 drop-shadow-sm mb-2">
            مسابقة رمضان
          </h1>
          <p className="text-slate-300 text-lg">تحدي المعلومات والمعرفة</p>
        </div>

        <Card className="border-white/10 bg-black/40 backdrop-blur-xl shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl text-center text-white">مرحباً بك</CardTitle>
            <CardDescription className="text-center text-slate-400">
              أنشئ غرفة جديدة أو انضم لغرفة موجودة
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue={inviteRoomId ? "join" : "create"} className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-white/10">
                <TabsTrigger value="create" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">إنشاء غرفة</TabsTrigger>
                <TabsTrigger value="join" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">انضمام</TabsTrigger>
              </TabsList>
              
              <TabsContent value="create" className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">اسم المضيف</label>
                  <Input 
                    placeholder="أدخل اسمك..." 
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    className="bg-black/30 border-white/20 text-white placeholder:text-white/30 text-right"
                  />
                </div>
                <Button 
                  onClick={handleCreate} 
                  disabled={createRoom.isPending || !hostName}
                  className="w-full h-12 text-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 border-none relative overflow-hidden"
                >
                  {createRoom.isPending ? (
                    <div className="flex items-center justify-center">
                      <Loader2 className="animate-spin ml-2 h-5 w-5" />
                      <span>جاري إنشاء الغرفة...</span>
                    </div>
                  ) : "ابدأ اللعبة"}
                </Button>
              </TabsContent>
              
              <TabsContent value="join" className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">رمز الغرفة</label>
                  <Input 
                    placeholder="مثال: A1B2" 
                    value={roomIdInput}
                    onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
                    className="bg-black/30 border-white/20 text-white placeholder:text-white/30 text-center tracking-widest font-mono uppercase"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-200">اسم اللاعب</label>
                  <Input 
                    placeholder="أدخل اسمك..." 
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="bg-black/30 border-white/20 text-white placeholder:text-white/30 text-right"
                  />
                </div>
                <Button 
                  onClick={handleJoin} 
                  disabled={joinRoom.isPending || !playerName || !roomIdInput}
                  className="w-full h-12 text-lg bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 border-none relative overflow-hidden"
                >
                  {joinRoom.isPending ? (
                    <div className="flex items-center justify-center">
                      <Loader2 className="animate-spin ml-2 h-5 w-5" />
                      <span>جاري الدخول...</span>
                    </div>
                  ) : "دخول"}
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
