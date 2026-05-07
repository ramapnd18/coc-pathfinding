import heapq

def dijkstra(grid, start, target, get_neighbors):
    pq = []
    g_score = {start: 0}
    explored = 0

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
                heapq.heappush(pq, (tentative_g, (nx, ny)))

    return 0, explored
