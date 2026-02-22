@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Amiri:wght@400;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: 260 40% 15%; /* Deep Purple */
  --foreground: 210 40% 98%;

  --card: 260 30% 20%;
  --card-foreground: 210 40% 98%;

  --popover: 260 30% 20%;
  --popover-foreground: 210 40% 98%;

  --primary: 45 93% 47%; /* Gold/Amber for accents */
  --primary-foreground: 260 40% 10%;

  --secondary: 260 20% 30%;
  --secondary-foreground: 210 40% 98%;

  --muted: 260 20% 30%;
  --muted-foreground: 215 20% 65%;

  --accent: 45 93% 47%;
  --accent-foreground: 260 40% 10%;

  --destructive: 0 84% 60%;
  --destructive-foreground: 210 40% 98%;

  --border: 260 20% 30%;
  --input: 260 20% 30%;
  --ring: 45 93% 47%;

  --radius: 0.75rem;

  /* Custom Team Colors */
  --team-green: 145 63% 49%;
  --team-orange: 28 80% 52%;
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
    font-family: 'Cairo', sans-serif;
    background-image: 
      radial-gradient(circle at 50% 0%, rgba(76, 29, 149, 0.4) 0%, transparent 60%),
      radial-gradient(circle at 100% 0%, rgba(255, 191, 0, 0.15) 0%, transparent 40%),
      url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
  }
  h1, h2, h3, h4, h5, h6 {
    font-family: 'Amiri', serif;
  }
}

.perspective-1000 {
  perspective: 1000px;
}

.rotate-y-180 {
  transform: rotateY(180deg);
}

.backface-hidden {
  backface-visibility: hidden;
}

/* Hexagon Shape Utility */
.hexagon {
  clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
}

.hex-grid-container {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
}

.hex-row:nth-child(even) {
  margin-left: 0;
}

/* Simple shimmer effect for winning cells */
@keyframes shimmer {
  0% { opacity: 0.8; transform: scale(1); filter: brightness(1); }
  50% { opacity: 1; transform: scale(1.05); filter: brightness(1.3); }
  100% { opacity: 0.8; transform: scale(1); filter: brightness(1); }
}

.winning-cell {
  animation: shimmer 1.5s infinite ease-in-out;
  z-index: 10;
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.6);
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 8px;
}
::-webkit-scrollbar-track {
  background: rgba(0,0,0,0.1);
}
::-webkit-scrollbar-thumb {
  background: rgba(255,255,255,0.2);
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(255,255,255,0.3);
}
