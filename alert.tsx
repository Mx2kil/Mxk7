import { motion, AnimatePresence } from "framer-motion";
import { type BuzzerState, type Team } from "@shared/schema";
import { Bell, Lock, AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import useSound from "use-sound";

// You would typically import these from assets, but using placeholders/online urls for now
const BUZZ_SOUND_URL = "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3"; 

interface BuzzerProps {
  buzzerState: BuzzerState;
  playerTeam: Team;
  onBuzz: () => void;
  disabled: boolean;
}

export function Buzzer({ buzzerState, playerTeam, onBuzz, disabled }: BuzzerProps) {
  const [playBuzz] = useSound(BUZZ_SOUND_URL, { volume: 0.5 });

  const handleBuzz = () => {
    if (disabled || buzzerState.isLocked) return;
    playBuzz();
    onBuzz();
  };

  const isMyTeamAllowed = 
    buzzerState.allowedTeam === "both" || 
    buzzerState.allowedTeam === playerTeam;

  const isPressed = !!buzzerState.pressedBy;
  const iPressed = buzzerState.pressedBy?.team === playerTeam;

  return (
    <div className="flex flex-col items-center justify-center p-6 space-y-6">
      <AnimatePresence mode="wait">
        {isPressed ? (
          <motion.div
            key="pressed"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className={cn(
              "w-64 h-64 rounded-full flex flex-col items-center justify-center text-white shadow-[0_0_50px_rgba(0,0,0,0.5)] border-8 border-white/20",
              buzzerState.pressedBy?.team === "green" ? "bg-green-600 shadow-green-500/50" : "bg-orange-600 shadow-orange-500/50"
            )}
          >
            <Bell className="w-20 h-20 mb-2 animate-bounce" />
            <h2 className="text-3xl font-bold mb-1">{buzzerState.pressedBy?.name}</h2>
            <p className="text-white/80 text-lg">ضغط الزر!</p>
          </motion.div>
        ) : (
          <motion.button
            key="button"
            initial={{ scale: 1 }}
            whileHover={!disabled && isMyTeamAllowed ? { scale: 1.05 } : {}}
            whileTap={!disabled && isMyTeamAllowed ? { scale: 0.95 } : {}}
            onClick={handleBuzz}
            disabled={disabled || !isMyTeamAllowed || buzzerState.isLocked}
            className={cn(
              "relative w-64 h-64 rounded-full flex flex-col items-center justify-center transition-all duration-300",
              "border-b-[12px] active:border-b-0 active:translate-y-[12px]",
              disabled || buzzerState.isLocked 
                ? "bg-slate-700 border-slate-900 text-slate-400 cursor-not-allowed" 
                : isMyTeamAllowed 
                  ? "bg-red-600 border-red-900 text-white shadow-[0_10px_30px_rgba(220,38,38,0.5)] hover:shadow-[0_10px_40px_rgba(220,38,38,0.7)]"
                  : "bg-gray-600 border-gray-800 text-gray-400 cursor-not-allowed opacity-50"
            )}
          >
            {buzzerState.isLocked ? (
              <>
                <Lock className="w-20 h-20 mb-2" />
              </>
            ) : (
              <>
                <div className="absolute inset-0 rounded-full bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                <div className="absolute top-4 w-48 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
                <span className="text-6xl mb-2">🔔</span>
                <span className="text-4xl font-bold drop-shadow-md">اضغط</span>
              </>
            )}
          </motion.button>
        )}
      </AnimatePresence>
      
      {!isPressed && !buzzerState.isLocked && !isMyTeamAllowed && (
        <p className="text-red-400 font-bold bg-black/40 px-4 py-2 rounded-full border border-red-500/30">
          ⚠️ الدور ليس لفريقك
        </p>
      )}
    </div>
  );
}
