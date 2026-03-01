import React, { useState, useEffect } from 'react';
import { mqttService, TOPIC_STATE, TOPIC_HALL_OF_FAME } from './utils/mqtt';
import RacingScene from './components/RacingScene';
import HallOfFame from './components/HallOfFame';
import { Trophy, Info } from 'lucide-react';

function App() {
  const [oracleName, setOracleName] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [players, setPlayers] = useState({});
  const [leaderboard, setLeaderboard] = useState([]);

  // Subscribe to MQTT when joined
  useEffect(() => {
    if (!isJoined) return;

    mqttService.connect(oracleName);

    // Handle incoming player states
    const unsubsState = mqttService.subscribe('state', (senderId, payload) => {
      setPlayers(prev => {
        // If player is dead/left, remove them
        if (payload.alive === false) {
          const newPlayers = { ...prev };
          delete newPlayers[senderId];
          return newPlayers;
        }

        // Otherwise update player state
        return {
          ...prev,
          [senderId]: payload
        };
      });
    });

    // Handle incoming Hall of fame (Retained message)
    const unsubsHof = mqttService.subscribe('hof', (payload) => {
      if (Array.isArray(payload)) {
        setLeaderboard(payload);
      }
    });

    return () => {
      unsubsState();
      unsubsHof();
      mqttService.disconnect();
    };
  }, [isJoined, oracleName]);


  const handleJoin = (e) => {
    e.preventDefault();
    if (oracleName.trim().length > 0) {
      setIsJoined(true);
    }
  };

  // Login Screen
  if (!isJoined) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans">
        <div className="bg-slate-800 p-8 rounded-xl border border-slate-700 w-full max-w-md shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent mb-2">
              🏎️ Oracle Racing
            </h1>
            <p className="text-slate-400 text-sm">Real-time 3D Multiplayer via MQTT</p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-slate-300 text-sm mb-1">Enter your Oracle Name</label>
              <input
                type="text"
                value={oracleName}
                onChange={e => setOracleName(e.target.value)}
                maxLength={20}
                required
                autoComplete="off"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                placeholder="e.g. NeoOracle_01"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              Enter Arena
            </button>
          </form>

          <div className="mt-6 p-4 bg-slate-900/50 rounded-lg border border-slate-700/50 text-xs text-slate-400 flex items-start gap-3">
            <Info className="w-5 h-5 flex-shrink-0 text-blue-400" />
            <p><strong>How to play:</strong> Tap the <strong>SPACEBAR</strong> as fast as you can to accelerate your cube to the finish line!</p>
          </div>
        </div>
      </div>
    );
  }

  // Game UI
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-900 font-sans">

      {/* 3D Canvas Layer */}
      <div className="absolute inset-0 z-0">
        <RacingScene
          localPlayerId={mqttService.clientId}
          remotePlayers={players}
          onFinish={(time) => {
            // Update leaderboard and publish HOF when finished
            const newEntry = { name: oracleName, time: time, date: Date.now() };
            const newBoard = [...leaderboard, newEntry]
              .sort((a, b) => a.time - b.time)
              .slice(0, 5); // Keep top 5
            setLeaderboard(newBoard);
            mqttService.publishHallOfFame(newBoard);
          }}
        />
      </div>

      {/* UI Overlay: Top Left (HUD) */}
      <div className="absolute top-4 left-4 z-10 bg-slate-800/80 backdrop-blur-md border border-slate-700 p-4 rounded-xl min-w-[200px]">
        <h2 className="text-blue-400 font-bold text-lg mb-1">🏎️ Oracle Racing</h2>
        <div className="flex items-center gap-2 text-xs text-slate-300 mb-3">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
          MQTT Connected
        </div>
        <div className="text-xs text-slate-400 mb-1">Players Online: {Object.keys(players).length + 1}</div>

        {/* Local Player list item */}
        <div className="flex items-center gap-2 mt-2 text-sm font-medium text-white">
          <div className="w-2 h-2 rounded-full bg-blue-400"></div>
          {oracleName} (You)
        </div>

        {/* Remote Players list */}
        {Object.values(players).map(p => (
          <div key={p.id} className="flex items-center gap-2 mt-1 text-sm text-slate-300">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || '#888' }}></div>
            {p.name}
          </div>
        ))}
      </div>

      {/* UI Overlay: Top Right (Hall of Fame) */}
      <div className="absolute top-4 right-4 z-10">
        <HallOfFame leaderboard={leaderboard} />
      </div>

      {/* UI Overlay: Bottom Hint */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-center pointer-events-none">
        <div className="bg-slate-800/80 backdrop-blur-md border border-slate-700 text-white px-6 py-3 rounded-full shadow-2xl inline-flex items-center gap-3">
          <span className="text-slate-400 uppercase tracking-widest text-xs font-bold">MASH TO GO:</span>
          <kbd className="bg-slate-900 border-b-2 border-slate-600 px-3 py-1 rounded text-sm font-mono">SPACE BAR</kbd>
        </div>
      </div>

    </div>
  );
}

export default App;
