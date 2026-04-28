import numpy as np
import heapq
import time
import math
import csv

GRID_SIZE = 44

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
    dirs = [(0,-1,1), (0,1,1), (-1,0,1), (1,0,1), (-1,-1,1.414), (1,-1,1.414), (-1,1,1.414), (1,1,1.414)]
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
# 5. BENCHMARKING (REKAM PER ITERASI)
# ==========================================

def run_benchmarks():
    maps = {
        "Open Map": create_open_base(),
        "Medium Ring Base": create_medium_base(),
        "Complex War Base": create_complex_base()
    }
    troops = ["Barbarian", "Giant", "Goblin"]
    algos = ["Dijkstra", "A*"]
    start_pos = (0, 22)
    
    iterations = 100 # Eksekusi 100 kali

    # HEADER BARU UNTUK DATA MENTAH
    csv_data = [["Skenario", "Pasukan", "Algoritma", "Iterasi Ke-", "Jarak Rute (Cost)", "Node Dicek", "Waktu (ms)"]]

    print("="*80)
    print(f"{'MENGUMPULKAN DATA MENTAH 100x ITERASI (44x44 GRID)'.center(80)}")
    print("="*80)

    for map_name, grid in maps.items():
        for troop in troops:
            for algo in algos:
                
                print(f"Merekam: {map_name} | {troop} | {algo} (100 Iterasi) ... ", end="", flush=True)
                
                for i in range(1, iterations + 1):
                    t_start = time.perf_counter()
                    cost, expl = simulate_sequential(grid, start_pos, troop, algo)
                    t_end = time.perf_counter()
                    
                    exec_time_ms = round((t_end - t_start) * 1000, 3)
                    
                    # SIMPAN SETIAP ITERASI KE DALAM ARRAY CSV
                    csv_data.append([map_name, troop, algo, i, cost, expl, exec_time_ms])
                
                print("Selesai! ✅")

    # Ekspor ke CSV
    filename = "raw_data_44x44_100x.csv"
    with open(filename, mode='w', newline='') as file:
        writer = csv.writer(file)
        writer.writerows(csv_data)
        
    print("="*80)
    print(f"🎉 SUKSES! {len(csv_data)-1} baris data mentah berhasil diekspor ke '{filename}'")
    print("Buka file tersebut di Excel untuk membuat grafik Line Chart atau Scatter Plot.")

if __name__ == "__main__":
    run_benchmarks()