import React from 'react';
import { Trophy } from 'lucide-react';

export default function HallOfFame({ leaderboard = [] }) {
    if (leaderboard.length === 0) return null;

    return (
        <div className="bg-slate-800/80 backdrop-blur-md border border-slate-700 p-4 rounded-xl min-w-[200px] shadow-2xl">
            <h2 className="text-yellow-400 font-bold text-lg mb-2 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-400" />
                Hall of Fame
            </h2>
            <div className="space-y-2">
                {leaderboard.map((entry, idx) => (
                    <div
                        key={idx}
                        className="flex items-center justify-between text-sm py-1 border-b border-slate-700/50 last:border-0"
                    >
                        <div className="flex items-center gap-2">
                            <span className={`font-mono font-bold ${idx === 0 ? 'text-yellow-400' :
                                    idx === 1 ? 'text-slate-300' :
                                        idx === 2 ? 'text-amber-600' : 'text-slate-500'
                                }`}>
                                #{idx + 1}
                            </span>
                            <span className="text-white font-medium">{entry.name}</span>
                        </div>
                        <span className="text-indigo-400 font-mono text-xs">{entry.time}s</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
