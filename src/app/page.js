// src/app/page.js
'use client';
import { useState, useEffect } from 'react';
import MapVisualizer from '../components/MapVisualizer';
import { aStarAnimated, dijkstraAnimated, findNearestTarget } from '../lib/pathfinding';

import sOpen from '../data/scenario_open.json';
import sMed from '../data/scenario_medium.json';
import sComp from '../data/scenario_complex.json';

export default function Home() {
  const [cur, setCur] = useState(sOpen);
  
  const [dynamicGrid, setDynamicGrid] = useState(sOpen.grid);
  const [currentTarget, setCurrentTarget] = useState(null);
  const [currentStart, setCurrentStart] = useState(sOpen.start_node);
  
  const [troopType, setTroopType] = useState('Barbarian');
  const [path, setPath] = useState([]);
  const [expl, setExpl] = useState([]);
  const [sim, setSim] = useState(false);
  const [delay, setDelay] = useState(15);
  const [stats, setStats] = useState(null);
  const [algo, setAlgo] = useState("");

  // State Benchmark 100x & Data Ekspor
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [benchmarkStats, setBenchmarkStats] = useState(null);
  const [benchmarkData, setBenchmarkData] = useState([]); // Menyimpan data mentah untuk CSV

  useEffect(() => {
    handleReset();
  }, [cur]);

  // --- FUNGSI ANIMASI (1x Jalan) ---
  const runSequential = async (type) => {
    if (sim || isBenchmarking) return;
    setSim(true); setAlgo(type); setPath([]); setExpl([]); setStats(null); setBenchmarkStats(null); setBenchmarkData([]);
    
    let startTime = performance.now();
    let gridCopy = JSON.parse(JSON.stringify(cur.grid));
    let pos = cur.start_node;
    setCurrentStart(pos);
    
    let allPath = [];
    let allExpl = [];
    let isRunning = true;

    while (isRunning) {
      let target = findNearestTarget(gridCopy, pos, troopType);
      if (!target) break; 
      
      setCurrentTarget(target);
      const onStep = (nodes) => setExpl([...allExpl, ...nodes]);

      let res = (type === "A*") 
        ? await aStarAnimated(gridCopy, pos, target, onStep, delay)
        : await dijkstraAnimated(gridCopy, pos, target, onStep, delay);

      if (res.path) {
        allPath = [...allPath, ...res.path];
        setPath([...allPath]);
        allExpl = [...allExpl, ...res.exploredNodes];
        
        gridCopy[target.y][target.x] = 0;
        setDynamicGrid([...gridCopy]);
        
        pos = target;
        setCurrentStart(pos);
        await new Promise(r => setTimeout(r, 600)); 
      } else {
        break; 
      }
    }

    setStats({ len: allPath.length, count: allExpl.length, time: (performance.now() - startTime).toFixed(2) });
    setCurrentTarget(null);
    setSim(false);
  };

  // --- FUNGSI BENCHMARK 100x (Silent Calculation) ---
  const runBenchmark = async () => {
    if (sim || isBenchmarking) return;
    setIsBenchmarking(true);
    setBenchmarkStats(null);
    setBenchmarkData([]); 
    setPath([]); setExpl([]); setStats(null); setAlgo("Benchmark");
    handleReset(true);

    const iterations = 100;
    const results = { "Dijkstra": { time: 0, explored: 0, len: 0 }, "A*": { time: 0, explored: 0, len: 0 } };
    let rawDataArray = [];

    // Beri jeda agar UI menampilkan "Mengkalkulasi Data..."
    await new Promise(r => setTimeout(r, 100));

    // Eksekusi untuk 2 Algoritma
    for (let currentAlgo of ["Dijkstra", "A*"]) {
      for (let i = 1; i <= iterations; i++) {
        
        let gridCopy = JSON.parse(JSON.stringify(cur.grid));
        let pos = cur.start_node;
        let isRunning = true;

        let runExpl = 0;
        let runLen = 0;

        const startBenchTime = performance.now();

        while (isRunning) {
          let target = findNearestTarget(gridCopy, pos, troopType);
          if (!target) break;

          let res = (currentAlgo === "A*")
            ? await aStarAnimated(gridCopy, pos, target, null, 0) 
            : await dijkstraAnimated(gridCopy, pos, target, null, 0);

          if (res.path) {
            runLen += res.path.length;
            runExpl += res.exploredCount;
            gridCopy[target.y][target.x] = 0;
            pos = target;
          } else {
            break; 
          }
        }
        
        const endBenchTime = performance.now();
        const iterationTime = endBenchTime - startBenchTime; 

        results[currentAlgo].time += iterationTime;
        results[currentAlgo].explored += runExpl;
        results[currentAlgo].len += runLen;

        // Simpan data mentah ke Array
        rawDataArray.push({
          algo: currentAlgo,
          loop: i,
          time: iterationTime.toFixed(3),
          nodes: runExpl,
          dist: runLen
        });
      }
    }

    setBenchmarkData(rawDataArray);
    setBenchmarkStats({
      "Dijkstra": {
        time: (results["Dijkstra"].time / iterations).toFixed(2),
        explored: Math.round(results["Dijkstra"].explored / iterations),
        len: Math.round(results["Dijkstra"].len / iterations)
      },
      "A*": {
        time: (results["A*"].time / iterations).toFixed(2),
        explored: Math.round(results["A*"].explored / iterations),
        len: Math.round(results["A*"].len / iterations)
      }
    });

    setIsBenchmarking(false);
    setAlgo("");
  };

  // --- FUNGSI EKSPOR KE CSV / EXCEL ---
  const exportToCSV = () => {
    if (benchmarkData.length === 0) return;
    
    // Header Kolom
    const headers = ["Algoritma", "Iterasi", "Jarak Rute (Cost)", "Node Dieksplorasi", "Waktu Komputasi (ms)"];
    
    // Konversi Data ke format CSV
    const csvRows = benchmarkData.map(row => `${row.algo},${row.loop},${row.dist},${row.nodes},${row.time}`);
    const csvString = [headers.join(","), ...csvRows].join("\n");
    
    // Download File
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Hasil_Benchmark_CoC_${troopType}_${cur.scenario_name.split(' ')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = (keepState = false) => {
    setDynamicGrid(JSON.parse(JSON.stringify(cur.grid)));
    setCurrentTarget(null); setCurrentStart(cur.start_node);
    if (!keepState) {
        setPath([]); setExpl([]); setStats(null); setAlgo(""); setBenchmarkStats(null); setBenchmarkData([]);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10 px-4 font-sans text-slate-800">
      
      <div className="text-center mb-8 max-w-2xl">
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-2">Simulasi Pathfinding Clash of Clans</h1>
        <p className="text-slate-500 font-medium">Sequential Pathfinding & AI Target Selection</p>
      </div>

      {/* Skenario Selector */}
      <div className="mb-6">
        <p className="text-center text-sm font-semibold text-slate-400 mb-3 uppercase tracking-widest">
          Skenario: <span className="text-slate-800">{cur.scenario_name}</span>
        </p>
        <div className="flex gap-1 bg-white p-1 rounded-full border shadow-sm">
          {[sOpen, sMed, sComp].map((s) => (
            <button key={s.scenario_name} onClick={() => !sim && !isBenchmarking && setCur(s)} className={`px-6 py-1.5 rounded-full text-sm font-bold transition-all ${cur.scenario_name === s.scenario_name ? "bg-slate-900 text-white shadow-md" : "text-slate-400 hover:text-slate-600"}`}>
              {s.scenario_name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Troop Selector */}
      <div className="mb-8 flex flex-col items-center">
        <p className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest">Pilih Tipe Pasukan</p>
        <div className="flex gap-2">
          {['Barbarian', 'Giant', 'Goblin'].map(troop => (
            <button key={troop} onClick={() => !sim && !isBenchmarking && setTroopType(troop)} className={`px-4 py-2 rounded-lg font-bold text-sm border-2 transition-all ${troopType === troop ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'}`}>
              {troop === 'Barbarian' ? '⚔️ ' : troop === 'Giant' ? '🛡️ ' : '💰 '}{troop}
            </button>
          ))}
        </div>
      </div>

      {/* Panel Kontrol */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-6 w-full max-w-3xl">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex flex-col w-full md:w-32">
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-2">Kecepatan: {delay}ms</label>
            <input type="range" min="0" max="100" value={delay} onChange={(e) => setDelay(Number(e.target.value))} className="h-1.5 bg-slate-200 rounded-lg accent-blue-600 cursor-pointer" disabled={sim || isBenchmarking} />
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => runSequential("Dijkstra")} disabled={sim || isBenchmarking} className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${algo === "Dijkstra" ? "bg-blue-600 text-white shadow-lg scale-105" : "bg-blue-50 text-blue-600 hover:bg-blue-100"} ${sim || isBenchmarking ? "opacity-40" : ""}`}>Animasi Dijkstra</button>
            <button onClick={() => runSequential("A*")} disabled={sim || isBenchmarking} className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${algo === "A*" ? "bg-amber-500 text-white shadow-lg scale-105" : "bg-amber-50 text-amber-600 hover:bg-amber-100"} ${sim || isBenchmarking ? "opacity-40" : ""}`}>Animasi A*</button>
            
            <button onClick={runBenchmark} disabled={sim || isBenchmarking} className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${isBenchmarking ? "bg-slate-800 text-white shadow-lg animate-pulse" : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300"}`}>
              {isBenchmarking ? "⏳ Mengkalkulasi Data..." : "📊 Hitung Rata-Rata 100x"}
            </button>
          </div>

          <button onClick={() => handleReset(false)} disabled={sim || isBenchmarking} className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-slate-400 hover:text-rose-500 transition-colors disabled:opacity-30">
            <span className="text-lg">🔄</span>
          </button>
        </div>
      </div>

      {/* HASIL BENCHMARK 100X (DARK MODE) + EXPORT EXCEL */}
      {benchmarkStats && !isBenchmarking && (
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-2xl mb-8 w-full max-w-3xl animate-in fade-in slide-in-from-top-4 border border-slate-700">
            <div className="flex justify-between items-start mb-6">
                <div className="flex-1">
                    <h3 className="font-extrabold text-xl text-white mb-1">Hasil Perbandingan Rata-Rata</h3>
                    <p className="text-slate-400 text-xs uppercase tracking-widest">Dari 100x Eksekusi • {troopType} • {cur.scenario_name}</p>
                </div>
                
                {/* Tombol Unduh CSV untuk Excel */}
                <button 
                  onClick={exportToCSV}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md transition-colors flex items-center gap-2"
                >
                  <span className="text-base">📥</span> Unduh Data CSV
                </button>
            </div>
            
            <div className="overflow-x-auto bg-slate-800/50 rounded-xl border border-slate-700">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800 text-slate-300 border-b border-slate-700">
                  <tr>
                    <th className="p-4">Algoritma</th>
                    <th className="p-4">Jarak Rute (Cost)</th>
                    <th className="p-4">Node Dieksplorasi</th>
                    <th className="p-4">Waktu Rata-rata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  <tr className="hover:bg-slate-800 transition-colors">
                    <td className="p-4 font-bold text-blue-400">Dijkstra</td>
                    <td className="p-4 font-mono">{benchmarkStats["Dijkstra"].len}</td>
                    <td className="p-4 font-mono">{benchmarkStats["Dijkstra"].explored}</td>
                    <td className="p-4 font-mono">{benchmarkStats["Dijkstra"].time} ms</td>
                  </tr>
                  <tr className="hover:bg-slate-800 transition-colors">
                    <td className="p-4 font-bold text-amber-400">A-Star (A*)</td>
                    <td className="p-4 font-mono">{benchmarkStats["A*"].len}</td>
                    <td className="p-4 font-mono font-bold text-emerald-400">{benchmarkStats["A*"].explored}</td>
                    <td className="p-4 font-mono font-bold text-emerald-400">{benchmarkStats["A*"].time} ms</td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div className="mt-5 p-4 bg-slate-800/30 border border-slate-700 rounded-lg text-xs text-slate-400 italic leading-relaxed">
               *Jarak rute yang sama persis membuktikan bahwa heuristik A* bersifat admissible (tidak pernah melebih-lebihkan jarak asli), sehingga ia menjamin rute terpendek yang sama persis dengan Dijkstra namun dengan waktu kalkulasi yang jauh lebih pesat.
            </div>
        </div>
      )}

      {/* AREA MAP VISUALIZER */}
      <div className="bg-white p-4 md:p-8 rounded-3xl shadow-xl border border-slate-200 w-full max-w-[95vw] overflow-auto flex justify-center">
        <MapVisualizer gridData={dynamicGrid} startNode={currentStart} targetNode={currentTarget} path={path} exploredNodes={expl} />
      </div>

    </div>
  );
}