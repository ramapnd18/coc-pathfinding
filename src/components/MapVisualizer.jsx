// src/components/MapVisualizer.jsx
import React from 'react';

const MapVisualizer = ({ gridData, startNode, targetNode, path = [], exploredNodes = [] }) => {
  const isPath = (x, y) => path.some(n => n.x === x && n.y === y);
  const isExplored = (x, y) => exploredNodes.some(n => n.x === x && n.y === y);

  const getStyle = (val, p, s, t, e) => {
    // Styling Posisi Start & Target (Berdenyut)
    if (s) return 'bg-blue-500 border-2 border-blue-700 z-20 scale-110 shadow-lg';
    if (t) return 'bg-yellow-400 border-2 border-yellow-600 z-20 scale-110 shadow-lg animate-pulse';

    // Styling Rute (Kuning/Merah Muda jika menabrak tembok)
    if (p) return val === 1 ? 'bg-rose-400 border border-rose-500 z-10 scale-95' : 'bg-amber-400 border border-amber-500 z-10 scale-105';
    
    // Styling Area Dieksplorasi (Biru Muda)
    if (e) return 'bg-cyan-50 border border-cyan-200';

    // Warna Dasar Peta
    switch(val) {
      case 0: return 'bg-emerald-50/30 border border-emerald-100/30'; // Jalan/Rumput
      case 1: return 'bg-slate-600 border border-slate-700 rounded-sm'; // Tembok
      case 2: return 'bg-rose-600 border border-rose-700 shadow-md rounded-md'; // Town Hall
      case 3: return 'bg-purple-600 border border-purple-700 shadow-md rounded-md'; // Pertahanan
      case 4: return 'bg-pink-400 border border-pink-500 shadow-md rounded-md'; // Sumber Daya
      default: return 'bg-white';
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Container Grid Peta */}
      <div className="grid gap-[1px] bg-slate-200 p-1 rounded-xl shadow-inner" style={{ gridTemplateColumns: `repeat(${gridData[0].length}, minmax(0, 1fr))` }}>
        {gridData.map((row, y) => row.map((val, x) => (
          <div 
            key={`${y}-${x}`} 
            className={`w-5 h-5 md:w-8 md:h-8 flex items-center justify-center text-[10px] transition-colors ${getStyle(val, isPath(x,y), startNode && x===startNode.x && y===startNode.y, targetNode && x===targetNode.x && y===targetNode.y, isExplored(x,y))}`}
          >
            {startNode && x===startNode.x && y===startNode.y && "⚔️"}
            {targetNode && x===targetNode.x && y===targetNode.y && "🎯"}
          </div>
        )))}
      </div>

      {/* Legenda Keterangan Warna */}
      <div className="flex flex-wrap justify-center gap-4 mt-8 pt-4 border-t w-full text-[10px] md:text-xs font-bold text-slate-500 uppercase">
        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-emerald-50 border border-emerald-200"></div> Jalan</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-slate-600"></div> Tembok</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-rose-600"></div> Town Hall</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-purple-600"></div> Pertahanan</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-pink-400"></div> Sumber Daya</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 bg-cyan-50 border border-cyan-200"></div> Jejak Eksplorasi</div>
      </div>
    </div>
  );
};
export default MapVisualizer;