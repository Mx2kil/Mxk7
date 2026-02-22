import { motion } from "framer-motion";
import { type Cell } from "@shared/schema";
import { cn } from "@/lib/utils";

interface HexGridProps {
  cells: Cell[];
  onCellClick: (cellId: string) => void;
  winningCells?: string[] | null;
  currentCellId?: string | null;
  isHost: boolean;
  disabled?: boolean;
}

export function HexGrid({ 
  cells, 
  onCellClick, 
  winningCells = [], 
  currentCellId, 
  isHost,
  disabled 
}: HexGridProps) {
  
  // Sort cells by row then col to render easily
  const sortedCells = [...cells].sort((a, b) => {
    if (a.row === b.row) return a.col - b.col;
    return a.row - b.row;
  });

  // Helper to get color class
  const getCellColor = (cell: Cell, isSelected: boolean) => {
    if (cell.color === "green") return "bg-[#2ecc71] hover:bg-[#27ae60] border-[#1e8449]";
    if (cell.color === "orange") return "bg-[#e67e22] hover:bg-[#d35400] border-[#a04000]";
    if (isSelected) return "bg-blue-500 hover:bg-blue-600 border-blue-700"; // الأزرق للحرف المختار
    return "bg-slate-500 hover:bg-slate-400 border-slate-600"; // الرمادي للخلية العادية
  };

  // Group by rows for layout
  const rows: Cell[][] = [];
  sortedCells.forEach(cell => {
    if (!rows[cell.row]) rows[cell.row] = [];
    rows[cell.row].push(cell);
  });

  return (
    <div className="flex flex-col items-center justify-center py-8 space-y-[-18px] md:space-y-[-24px] select-none" dir="ltr">
      {rows.map((rowCells, rowIndex) => (
        <div 
          key={rowIndex} 
          className={cn(
            "flex space-x-1 md:space-x-2", 
            rowIndex % 2 !== 0 && "translate-x-[42px] md:translate-x-[58px]" // Offset for honeycomb
          )}
        >
          {rowCells.map((cell) => {
            const isWinning = winningCells?.includes(cell.id);
            const isSelected = currentCellId === cell.id;
            const isClickable = isHost && !disabled && cell.color === "neutral";
            const isSelectable = !disabled && cell.color === "neutral";
            const isActiveSelection = isSelected && !isWinning;

            return (
              <motion.div
                key={cell.id}
                whileHover={isSelectable && !isActiveSelection ? { scale: 1.02, zIndex: 10 } : {}}
                whileTap={isSelectable && !isActiveSelection ? { scale: 0.98 } : {}}
                onClick={() => isSelectable && onCellClick(cell.id)}
                className={cn(
                  "hexagon w-20 h-24 md:w-28 md:h-32 flex items-center justify-center cursor-pointer transition-all duration-200 relative border-b-4",
                  getCellColor(cell, isSelected),
                  isWinning && "winning-cell bg-yellow-400 border-yellow-600",
                  isActiveSelection && "ring-4 ring-white z-20 shadow-lg cursor-default",
                  !isSelectable && !isActiveSelection && "cursor-default"
                )}
              >
                <span className={cn(
                  "text-2xl md:text-4xl font-bold text-white drop-shadow-lg font-arabic",
                  isWinning && "text-black"
                )}>
                  {cell.letter}
                </span>
                
                {/* Overlay for "neutral" cells to look metallic/glassy */}
                {cell.color === "neutral" && !isWinning && (
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
                )}
              </motion.div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
