import numpy as np
import heapq
import time
import math
import csv
import sys
import io
import tracemalloc
import statistics

# Fix encoding untuk terminal Windows
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

GRID_SIZE = 44

# ==========================================
# MODE: "demo" = 30 iterasi (cepat, untuk presentasi)
#        "full" = 100 iterasi (lengkap, untuk laporan)
# ==========================================
MODE = "demo"
ITERATIONS = 30 if MODE == "demo" else 100

# ==========================================
# 1. GENERATOR MAP 44x44 (Skala Asli)
# ==========================================

def create_open_base():
    grid = np.zeros((GRID_SIZE, GRID_SIZE), dtype=int)
    grid[20:24, 20:24] = 2
    defenses = [(5,5), (5,38), (38,5), (38,38), (22, 10), (22, 34)]
    resources = [(10,10), (10,34), (34,10), (34,34), (10, 22), (34, 22)]
    for dx, dy in defenses: grid[dx, dy] = 3
    for rx, ry in resources: grid[rx, ry] = 4
    grid[15:29, 15] = 1; grid[15:29, 29] = 1
    return grid

def create_medium_base():
    grid = np.zeros((GRID_SIZE, GRID_SIZE), dtype=int)
    grid[20:24, 20:24] = 2
    grid[16:28, 16] = 1; grid[16:28, 28] = 1
    grid[16, 16:28] = 1; grid[28, 16:29] = 1
    defenses = [(18,18), (18,25), (25,18), (25,25)]
    resources = [(12,12), (12,32), (32,12), (32,32)]
    for dx, dy in defenses: grid[dx, dy] = 3
    for rx, ry in resources: grid[rx, ry] = 4
    return grid

def create_complex_base():
    grid = np.zeros((GRID_SIZE, GRID_SIZE), dtype=int)
    grid[20:24, 20:24] = 2
    for i in range(10, 35, 8):
        grid[10:35, i] = 1
        grid[i, 10:35] = 1
    defenses = [(13,13), (13,29), (29,13), (29,29), (21, 13), (21, 29)]
    resources = [(13,21), (29,21), (13,35), (29,35), (35, 13), (35, 29)]
    for dx, dy in defenses: grid[dx, dy] = 3
    for rx, ry in resources: grid[rx, ry] = 4
    return grid

# ==========================================
# 2. LOGIKA AI & HEURISTIK
# ==========================================

def heuristic(a, b):
    return math.sqrt((a[0] - b[0])**2 + (a[1] - b[1])**2)

def find_nearest_target(grid, current_pos, troop_type):
    targets = []
    for y in range(GRID_SIZE):
        for x in range(GRID_SIZE):
            tile = grid[y][x]
            if troop_type == 'Giant' and tile == 3: targets.append((x, y))
            elif troop_type == 'Goblin' and tile == 4: targets.append((x, y))
            elif troop_type == 'Barbarian' and tile in [2, 3, 4]: targets.append((x, y))

    if not targets:
        for y in range(GRID_SIZE):
            for x in range(GRID_SIZE):
                if grid[y][x] in [2, 3, 4]: targets.append((x, y))

    if not targets: return None
    return min(targets, key=lambda t: heuristic(current_pos, t))

def get_neighbors(x, y):
    dirs = [(0,-1,1), (0,1,1), (-1,0,1), (1,0,1),
            (-1,-1,1.414), (1,-1,1.414), (-1,1,1.414), (1,1,1.414)]
    res = []
    for dx, dy, cost in dirs:
        nx, ny = x + dx, y + dy
        if 0 <= nx < GRID_SIZE and 0 <= ny < GRID_SIZE:
            res.append((nx, ny, cost))
    return res

# ==========================================
# 3. ALGORITMA PATHFINDING
# ==========================================

def run_algorithm(algo_type, grid, start, target):
    pq = []
    g_score = {start: 0}
    explored = 0

    if algo_type == "A*":
        heapq.heappush(pq, (heuristic(start, target), start))
    else:
        heapq.heappush(pq, (0, start))

    while pq:
        current_cost, u = heapq.heappop(pq)
        explored += 1

        if u == target:
            return g_score[u], explored

        for nx, ny, move_cost in get_neighbors(u[0], u[1]):
            tile = grid[ny][nx]
            if tile in [2, 3, 4] and (nx, ny) != target:
                continue

            penalty = 50 if tile == 1 else 0
            tentative_g = g_score[u] + move_cost + penalty

            if (nx, ny) not in g_score or tentative_g < g_score[(nx, ny)]:
                g_score[(nx, ny)] = tentative_g
                if algo_type == "A*":
                    f_score = tentative_g + heuristic((nx, ny), target)
                    heapq.heappush(pq, (f_score, (nx, ny)))
                else:
                    heapq.heappush(pq, (tentative_g, (nx, ny)))

    return 0, explored

# ==========================================
# 4. ENGINE SEQUENTIAL PATHFINDING
# ==========================================

def simulate_sequential(grid, start, troop_type, algo_type):
    grid_copy = np.copy(grid)
    pos = start
    total_len = 0
    total_expl = 0

    while True:
        target = find_nearest_target(grid_copy, pos, troop_type)
        if not target: break

        cost, expl = run_algorithm(algo_type, grid_copy, pos, target)

        if cost > 0:
            total_len += cost
            total_expl += expl
            grid_copy[target[1]][target[0]] = 0
            pos = target
        else:
            break

    return total_len, total_expl

# ==========================================
# 5. SATU RUN + UKUR WAKTU & MEMORY
# ==========================================

def run_single(grid, start, troop_type, algo_type):
    tracemalloc.start()
    t_start = time.perf_counter()

    cost, expl = simulate_sequential(grid, start, troop_type, algo_type)

    t_end = time.perf_counter()
    _, mem_peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()

    exec_time_ms = (t_end - t_start) * 1000
    mem_kb = mem_peak / 1024

    return cost, expl, exec_time_ms, mem_kb

# ==========================================
# 6. TAMPILKAN TABEL SUMMARY DI TERMINAL
# ==========================================

def print_summary_table(results):
    W = 104
    print("\n" + "=" * W)
    print(f"{'RINGKASAN HASIL EKSPERIMEN - ' + str(ITERATIONS) + 'x ITERASI (44x44 GRID)'.center(W)}")
    print("=" * W)

    header = f"{'Skenario':<22} {'Pasukan':<12} {'Algo':<10} {'Rata Waktu(ms)':<17} {'Std Dev(ms)':<14} {'Min(ms)':<10} {'Max(ms)':<10} {'Rata Mem(KB)':<14} {'Rata Node':<10}"
    print(header)
    print("-" * W)

    for key, data in results.items():
        map_name, troop, algo = key
        times  = data["times"]
        mems   = data["mems"]
        nodes  = data["nodes"]

        avg_t  = statistics.mean(times)
        std_t  = statistics.stdev(times) if len(times) > 1 else 0
        min_t  = min(times)
        max_t  = max(times)
        avg_m  = statistics.mean(mems)
        avg_n  = statistics.mean(nodes)

        print(
            f"{map_name:<22} {troop:<12} {algo:<10} "
            f"{avg_t:<17.3f} {std_t:<14.3f} {min_t:<10.3f} {max_t:<10.3f} "
            f"{avg_m:<14.2f} {avg_n:<10.0f}"
        )

    print("=" * W)

# ==========================================
# 7. BENCHMARKING UTAMA
# ==========================================

def run_benchmarks():
    maps = {
        "Open Map":        create_open_base(),
        "Medium Ring Base": create_medium_base(),
        "Complex War Base": create_complex_base()
    }
    troops     = ["Barbarian", "Giant", "Goblin"]
    algos      = ["Dijkstra", "A*"]
    start_pos  = (0, 22)

    # Simpan hasil per kombinasi
    results  = {}
    csv_data = [["Skenario", "Pasukan", "Algoritma", "Iterasi Ke-",
                 "Jarak Rute (Cost)", "Node Dicek", "Waktu (ms)", "Memory (KB)"]]

    print("=" * 80)
    label = f"MODE: {MODE.upper()} | {ITERATIONS}x ITERASI | 44x44 GRID"
    print(f"{label.center(80)}")
    print("=" * 80)

    for map_name, grid in maps.items():
        for troop in troops:
            for algo in algos:
                key = (map_name, troop, algo)
                results[key] = {"times": [], "mems": [], "nodes": [], "costs": []}

                print(f"  Merekam: {map_name} | {troop} | {algo} ({ITERATIONS}x) ... ", end="", flush=True)

                for i in range(1, ITERATIONS + 1):
                    cost, expl, t_ms, mem_kb = run_single(grid, start_pos, troop, algo)

                    results[key]["times"].append(t_ms)
                    results[key]["mems"].append(mem_kb)
                    results[key]["nodes"].append(expl)
                    results[key]["costs"].append(cost)

                    csv_data.append([map_name, troop, algo, i, cost, expl,
                                     round(t_ms, 3), round(mem_kb, 3)])

                print("Selesai! ✅")

    # Tampilkan tabel summary
    print_summary_table(results)

    # Ekspor ke CSV
    filename = f"raw_data_44x44_{ITERATIONS}x.csv"
    with open(filename, mode='w', newline='') as f:
        csv.writer(f).writerows(csv_data)

    print(f"\n📁 Data mentah diekspor ke: '{filename}' ({len(csv_data)-1} baris)")
    print("   Buka di Excel untuk grafik Line Chart / Scatter Plot.\n")

if __name__ == "__main__":
    run_benchmarks()