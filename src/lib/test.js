// src/lib/test.js
const { aStar } = require('./pathfinding');

// Buat Peta Mini 5x5 sebagai uji coba awal
const testGrid = [
  [0, 0, 0, 0, 0],
  [0, 1, 1, 1, 0], // Ada tembok menghalangi
  [0, 1, 2, 1, 0], // Ada bangunan di tengah
  [0, 1, 1, 1, 0],
  [0, 0, 0, 0, 0]
];

const start = { x: 0, y: 2 };  // Posisi Pasukan (Kiri)
const target = { x: 4, y: 2 }; // Posisi TownHall (Kanan)

console.log("Menjalankan Simulasi A*...");
const startTime = performance.now();

const result = aStar(testGrid, start, target);

const endTime = performance.now();

if (result.path) {
  console.log(`[SUKSES] Target ditemukan!`);
  console.log(`Panjang Rute   : ${result.path.length} langkah`);
  console.log(`Node Dicek     : ${result.exploredCount} petak (Eksplorasi)`);
  console.log(`Waktu Eksekusi : ${(endTime - startTime).toFixed(4)} ms`);
  // console.log("Rute: ", result.path);
} else {
  console.log(`[GAGAL] Pasukan terkurung, tidak ada jalan menuju target.`);
}