import React, { useState } from 'react';
import { X, MessageSquare, ThumbsUp, Send, Sparkles, MapPin } from 'lucide-react';
import { DimensionConfig, MultiverseMessage } from '../types/game';
import { multiverseSync } from '../game/multiplayerSync';
import { sound } from '../game/audio';

interface MultiverseMessageModalProps {
  dimension: DimensionConfig;
  playerPos: { x: number; y: number; z: number };
  onRewardEssence: (amount: number) => void;
  onClose: () => void;
}

export const MultiverseMessageModal: React.FC<MultiverseMessageModalProps> = ({
  dimension,
  playerPos,
  onRewardEssence,
  onClose,
}) => {
  const [messages, setMessages] = useState<MultiverseMessage[]>(() =>
    multiverseSync.getMessages(dimension.id)
  );
  const [newText, setNewText] = useState('');
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});

  const handleInscribe = () => {
    if (!newText.trim()) return;

    const newMsg: MultiverseMessage = {
      id: `msg_${Date.now()}`,
      dimensionId: dimension.id,
      authorName: multiverseSync.getPlayerName(),
      authorRole: dimension.role === 'god' ? 'God' : 'Traveler',
      x: Math.round(playerPos.x),
      y: Math.round(playerPos.y),
      z: Math.round(playerPos.z),
      text: newText.trim(),
      upvotes: 1,
      timestamp: Date.now(),
    };

    multiverseSync.saveMessage(dimension.id, newMsg);
    setMessages([newMsg, ...messages]);
    setNewText('');
    sound.playPlaceBlock();
  };

  const handleUpvote = (msgId: string) => {
    if (upvotedIds[msgId]) return;
    setUpvotedIds({ ...upvotedIds, [msgId]: true });
    setMessages(
      messages.map((m) => (m.id === msgId ? { ...m, upvotes: m.upvotes + 1 } : m))
    );
    onRewardEssence(5);
    sound.playResourceHarvested();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-xl w-full p-6 shadow-2xl flex flex-col gap-4 text-white max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-500/50 flex items-center justify-center text-cyan-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-cinzel text-lg font-bold text-white tracking-wide">
                Multiverse Message Runes
              </h2>
              <p className="text-xs text-slate-400">
                Echoes left by fellow explorers across the multiverse in {dimension.name}.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Compose Form */}
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              <span>Inscribe Rune at ({Math.round(playerPos.x)}, {Math.round(playerPos.z)})</span>
            </span>
            <span className="text-cyan-300 font-semibold">{multiverseSync.getPlayerName()}</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Leave a message rune for other multiverse travelers..."
              maxLength={120}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
            <button
              onClick={handleInscribe}
              disabled={!newText.trim()}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold flex items-center gap-1.5 transition flex-shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Drop</span>
            </button>
          </div>
        </div>

        {/* Message List */}
        <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No message runes found in this dimension yet. Be the first to inscribe one!
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/60 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{msg.authorName}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-medium">
                      {msg.authorRole}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono-num">
                    [{msg.x}, {msg.z}]
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{msg.text}</p>

                <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-slate-700/40 text-[11px]">
                  <span className="text-slate-500">
                    {new Date(msg.timestamp).toLocaleDateString()}
                  </span>

                  <button
                    onClick={() => handleUpvote(msg.id)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border transition ${
                      upvotedIds[msg.id]
                        ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300'
                        : 'bg-slate-900/60 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span className="font-mono-num font-semibold">{msg.upvotes}</span>
                    <span className="text-[10px] text-emerald-400 ml-1">+5 Essence</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
