package com.discordwebsite.backend.snake;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;

/**
 * Pure grid Snake simulation. No Spring types. The room loop owns ticking.
 */
public final class SnakeEngine {

    public static final int START_LENGTH = 3;
    public static final int INPUT_QUEUE_SIZE = 2;
    public static final int SPAWN_PROTECT_TICKS = 10;
    public static final int FOOD_SCORE = 10;
    public static final int BONUS_SCORE = 30;
    public static final int BONUS_GROWTH = 3;
    public static final int BONUS_INTERVAL_TICKS = 40;
    public static final int BONUS_LIFETIME_TICKS = 25;
    public static final int TIMED_TICKS_NORMAL = 750; // 90s at 120ms
    public static final int MAX_ROUND_TICKS = 2000;
    public static final int MAX_DEATH_FOOD = 18;

    public enum Mode {
        LAST_STANDING,
        TIMED;

        public static Mode parse(String raw) {
            if (raw == null) {
                return LAST_STANDING;
            }
            String value = raw.trim().toUpperCase().replace('-', '_');
            if ("TIMED".equals(value) || "HIGHEST_SCORE".equals(value)) {
                return TIMED;
            }
            return LAST_STANDING;
        }
    }

    public enum DeathReason {
        WALL,
        SELF,
        BODY,
        HEAD_ON,
        DISCONNECT,
        AFK
    }

    public static final class Food {
        public final int x;
        public final int y;
        public final boolean bonus;
        public int ttl;

        Food(int x, int y, boolean bonus, int ttl) {
            this.x = x;
            this.y = y;
            this.bonus = bonus;
            this.ttl = ttl;
        }
    }

    public static final class KillEvent {
        public final String victimId;
        public final String victimName;
        public final String killerId;
        public final String killerName;
        public final DeathReason reason;
        public final int tick;

        KillEvent(String victimId, String victimName, String killerId, String killerName, DeathReason reason, int tick) {
            this.victimId = victimId;
            this.victimName = victimName;
            this.killerId = killerId;
            this.killerName = killerName;
            this.reason = reason;
            this.tick = tick;
        }
    }

    public static final class Snake {
        public final String id;
        public String name;
        public final ArrayDeque<SnakeCell> body = new ArrayDeque<>();
        public SnakeDirection direction = SnakeDirection.RIGHT;
        public final ArrayDeque<QueuedTurn> queue = new ArrayDeque<>();
        public boolean alive = true;
        public int score;
        public int kills;
        public int spawnProtect;
        public int growth;
        public int lastSeq;
        public DeathReason deathReason;
        public String killedBy;
        public int deathTick = -1;

        Snake(String id, String name) {
            this.id = id;
            this.name = name;
        }

        public SnakeCell head() {
            return body.peekFirst();
        }

        public int length() {
            return body.size();
        }
    }

    public record QueuedTurn(SnakeDirection direction, int seq) {
    }

    public static final class TickReport {
        public final List<KillEvent> deaths = new ArrayList<>();
        public boolean finished;
        public String winnerId;
        public boolean draw;
    }

    private final int cols;
    private final int rows;
    private final Mode mode;
    private final int timedTicks;
    private final Random random;
    private final Map<String, Snake> snakes = new LinkedHashMap<>();
    private final List<Food> foods = new ArrayList<>();
    private final List<KillEvent> feed = new ArrayList<>();
    private int tick;
    private boolean started;
    private boolean finished;
    private String winnerId;
    private boolean draw;
    private int nextBonusTick = BONUS_INTERVAL_TICKS;
    private boolean naturalSpawns = true;

    public SnakeEngine(int cols, int rows, Mode mode, Random random) {
        this(cols, rows, mode, random, mode == Mode.TIMED ? TIMED_TICKS_NORMAL : MAX_ROUND_TICKS);
    }

    public SnakeEngine(int cols, int rows, Mode mode, Random random, int timedTicks) {
        if (cols < 8 || rows < 8) {
            throw new IllegalArgumentException("Grid is too small.");
        }
        this.cols = cols;
        this.rows = rows;
        this.mode = mode == null ? Mode.LAST_STANDING : mode;
        this.random = random == null ? new Random() : random;
        this.timedTicks = Math.max(1, timedTicks);
    }

    public static int[] gridForPlayers(int players) {
        if (players <= 2) {
            return new int[] {24, 18};
        }
        if (players <= 4) {
            return new int[] {28, 21};
        }
        if (players <= 6) {
            return new int[] {32, 24};
        }
        return new int[] {36, 27};
    }

    public int cols() {
        return cols;
    }

    public int rows() {
        return rows;
    }

    public Mode mode() {
        return mode;
    }

    public int tick() {
        return tick;
    }

    public boolean started() {
        return started;
    }

    public boolean finished() {
        return finished;
    }

    public String winnerId() {
        return winnerId;
    }

    public boolean draw() {
        return draw;
    }

    public List<Food> foods() {
        return Collections.unmodifiableList(foods);
    }

    public List<KillEvent> feed() {
        return Collections.unmodifiableList(feed);
    }

    public List<Snake> snakes() {
        return List.copyOf(snakes.values());
    }

    public Snake snake(String id) {
        return snakes.get(id);
    }

    public int aliveCount() {
        int count = 0;
        for (Snake snake : snakes.values()) {
            if (snake.alive) {
                count++;
            }
        }
        return count;
    }

    public void addPlayer(String id, String name) {
        if (started) {
            throw new IllegalStateException("Match already started.");
        }
        if (snakes.containsKey(id)) {
            return;
        }
        snakes.put(id, new Snake(id, name == null || name.isBlank() ? "Player" : name));
    }

    public void start() {
        if (started) {
            return;
        }
        if (snakes.size() < 1) {
            throw new IllegalStateException("Need at least one snake.");
        }
        started = true;
        List<Spawn> spawns = chooseSpawns(snakes.size());
        int index = 0;
        for (Snake snake : snakes.values()) {
            place(snake, spawns.get(index++));
        }
        refillFood();
    }

    public boolean queueDirection(String id, SnakeDirection direction, int seq) {
        Snake snake = snakes.get(id);
        if (snake == null || !snake.alive || direction == null || finished) {
            return false;
        }
        if (seq > 0 && seq <= snake.lastSeq) {
            return false;
        }
        SnakeDirection against = snake.queue.isEmpty()
                ? snake.direction
                : snake.queue.peekLast().direction();
        if (direction == against || direction.opposite(against)) {
            if (seq > 0) {
                snake.lastSeq = seq;
            }
            return false;
        }
        if (snake.queue.size() >= INPUT_QUEUE_SIZE) {
            return false;
        }
        snake.queue.addLast(new QueuedTurn(direction, seq));
        if (seq > 0) {
            snake.lastSeq = seq;
        }
        return true;
    }

    public TickReport kill(String id, DeathReason reason) {
        TickReport report = new TickReport();
        Snake snake = snakes.get(id);
        if (snake == null || !snake.alive || finished) {
            report.finished = finished;
            report.winnerId = winnerId;
            report.draw = draw;
            return report;
        }
        eliminate(snake, reason, null, report);
        afterDeaths();
        checkFinished(report);
        return report;
    }

    public TickReport tickOnce() {
        TickReport report = new TickReport();
        if (!started || finished) {
            report.finished = finished;
            report.winnerId = winnerId;
            report.draw = draw;
            return report;
        }
        tick++;
        decayBonus();

        Map<String, SnakeCell> nextHeads = new HashMap<>();
        Map<String, Boolean> eating = new HashMap<>();
        for (Snake snake : snakes.values()) {
            if (!snake.alive) {
                continue;
            }
            if (!snake.queue.isEmpty()) {
                snake.direction = snake.queue.removeFirst().direction();
            }
            SnakeCell next = snake.head().step(snake.direction);
            nextHeads.put(snake.id, next);
            eating.put(snake.id, foodAt(next.x(), next.y()) != null);
        }

        Map<String, Death> deaths = resolveCollisions(nextHeads, eating);
        for (Map.Entry<String, Death> entry : deaths.entrySet()) {
            Snake snake = snakes.get(entry.getKey());
            eliminate(snake, entry.getValue().reason, entry.getValue().killerId, report);
        }

        for (Snake snake : snakes.values()) {
            if (!snake.alive) {
                continue;
            }
            SnakeCell next = nextHeads.get(snake.id);
            snake.body.addFirst(next);
            Food food = takeFood(next.x(), next.y());
            if (food != null) {
                if (food.bonus) {
                    snake.growth += BONUS_GROWTH;
                    snake.score += BONUS_SCORE;
                } else {
                    snake.growth += 1;
                    snake.score += FOOD_SCORE;
                }
            }
            if (snake.growth > 0) {
                snake.growth--;
            } else {
                snake.body.removeLast();
            }
            if (snake.spawnProtect > 0) {
                snake.spawnProtect--;
            }
        }

        afterDeaths();
        if (naturalSpawns) {
            maybeSpawnBonus();
            refillFood();
        }
        checkFinished(report);
        return report;
    }

    public List<Map<String, Object>> snakeSnapshots() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Snake snake : snakes.values()) {
            List<List<Integer>> body = new ArrayList<>();
            for (SnakeCell cell : snake.body) {
                body.add(List.of(cell.x(), cell.y()));
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", snake.id);
            row.put("name", snake.name);
            row.put("alive", snake.alive);
            row.put("dir", snake.direction.name());
            row.put("score", snake.score);
            row.put("kills", snake.kills);
            row.put("length", snake.length());
            row.put("protect", snake.spawnProtect);
            row.put("body", body);
            list.add(row);
        }
        return list;
    }

    public List<Map<String, Object>> foodSnapshots() {
        List<Map<String, Object>> list = new ArrayList<>();
        for (Food food : foods) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("x", food.x);
            row.put("y", food.y);
            row.put("bonus", food.bonus);
            list.add(row);
        }
        return list;
    }

    public List<Map<String, Object>> feedSnapshots() {
        List<Map<String, Object>> list = new ArrayList<>();
        int from = Math.max(0, feed.size() - 8);
        for (int i = from; i < feed.size(); i++) {
            KillEvent event = feed.get(i);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("victimId", event.victimId);
            row.put("victimName", event.victimName);
            row.put("killerId", event.killerId == null ? "" : event.killerId);
            row.put("killerName", event.killerName == null ? "" : event.killerName);
            row.put("reason", event.reason.name());
            row.put("tick", event.tick);
            list.add(row);
        }
        return list;
    }

    /** Test helper: replace a snake body after start. Head is index 0. */
    void placeSnake(String id, List<SnakeCell> cells, SnakeDirection direction) {
        Snake snake = Objects.requireNonNull(snakes.get(id));
        snake.body.clear();
        snake.body.addAll(cells);
        snake.direction = direction;
        snake.queue.clear();
        snake.alive = true;
        snake.growth = 0;
        snake.spawnProtect = 0;
    }

    void clearFood() {
        foods.clear();
    }

    void addFood(int x, int y, boolean bonus) {
        foods.add(new Food(x, y, bonus, bonus ? BONUS_LIFETIME_TICKS : 0));
    }

    void setSpawnProtect(String id, int ticks) {
        snakes.get(id).spawnProtect = ticks;
    }

    void setNaturalSpawns(boolean enabled) {
        this.naturalSpawns = enabled;
    }

    private void place(Snake snake, Spawn spawn) {
        snake.body.clear();
        snake.direction = spawn.direction;
        snake.queue.clear();
        snake.alive = true;
        snake.spawnProtect = SPAWN_PROTECT_TICKS;
        snake.growth = 0;
        snake.deathReason = null;
        snake.killedBy = null;
        snake.deathTick = -1;
        SnakeCell head = spawn.head;
        snake.body.addLast(head);
        SnakeDirection back = opposite(spawn.direction);
        SnakeCell cursor = head;
        for (int i = 1; i < START_LENGTH; i++) {
            cursor = cursor.step(back);
            snake.body.addLast(cursor);
        }
    }

    private Map<String, Death> resolveCollisions(Map<String, SnakeCell> nextHeads, Map<String, Boolean> eating) {
        Map<String, Death> deaths = new HashMap<>();
        Set<String> occupied = occupiedAfterMoves(nextHeads, eating);

        Map<String, List<String>> headsByCell = new HashMap<>();
        for (Map.Entry<String, SnakeCell> entry : nextHeads.entrySet()) {
            Snake snake = snakes.get(entry.getKey());
            if (snake.spawnProtect > 0) {
                continue;
            }
            SnakeCell next = entry.getValue();
            headsByCell.computeIfAbsent(key(next.x(), next.y()), ignored -> new ArrayList<>()).add(snake.id);
        }

        for (Snake snake : snakes.values()) {
            if (!snake.alive) {
                continue;
            }
            SnakeCell next = nextHeads.get(snake.id);
            if (next.x() < 0 || next.y() < 0 || next.x() >= cols || next.y() >= rows) {
                deaths.put(snake.id, new Death(DeathReason.WALL, null));
            }
        }

        for (List<String> group : headsByCell.values()) {
            if (group.size() < 2) {
                continue;
            }
            for (String id : group) {
                if (!deaths.containsKey(id)) {
                    deaths.put(id, new Death(DeathReason.HEAD_ON, null));
                }
            }
        }

        // Head swap: A moves into B's current head while B moves into A's.
        List<Snake> live = snakes.values().stream().filter(snake -> snake.alive).toList();
        for (int i = 0; i < live.size(); i++) {
            for (int j = i + 1; j < live.size(); j++) {
                Snake a = live.get(i);
                Snake b = live.get(j);
                if (a.spawnProtect > 0 || b.spawnProtect > 0) {
                    continue;
                }
                SnakeCell aNext = nextHeads.get(a.id);
                SnakeCell bNext = nextHeads.get(b.id);
                if (aNext.equals(b.head()) && bNext.equals(a.head())) {
                    deaths.putIfAbsent(a.id, new Death(DeathReason.HEAD_ON, null));
                    deaths.putIfAbsent(b.id, new Death(DeathReason.HEAD_ON, null));
                }
            }
        }

        for (Snake snake : snakes.values()) {
            if (!snake.alive || deaths.containsKey(snake.id) || snake.spawnProtect > 0) {
                continue;
            }
            SnakeCell next = nextHeads.get(snake.id);
            String occupant = occupantAt(occupied, next, snake.id, nextHeads, eating);
            if (occupant == null) {
                continue;
            }
            if (occupant.equals(snake.id)) {
                deaths.put(snake.id, new Death(DeathReason.SELF, null));
            } else {
                deaths.put(snake.id, new Death(DeathReason.BODY, occupant));
            }
        }
        return deaths;
    }

    private Set<String> occupiedAfterMoves(Map<String, SnakeCell> nextHeads, Map<String, Boolean> eating) {
        Set<String> occupied = new HashSet<>();
        for (Snake snake : snakes.values()) {
            if (!snake.alive) {
                for (SnakeCell cell : snake.body) {
                    occupied.add(key(cell.x(), cell.y()));
                }
                continue;
            }
            boolean grow = Boolean.TRUE.equals(eating.get(snake.id)) || snake.growth > 0;
            int skipTail = grow ? 0 : 1;
            int index = 0;
            int size = snake.body.size();
            for (SnakeCell cell : snake.body) {
                if (index++ >= size - skipTail) {
                    break;
                }
                occupied.add(key(cell.x(), cell.y()));
            }
        }
        return occupied;
    }

    private String occupantAt(
            Set<String> occupied,
            SnakeCell next,
            String moverId,
            Map<String, SnakeCell> nextHeads,
            Map<String, Boolean> eating
    ) {
        if (!occupied.contains(key(next.x(), next.y()))) {
            return null;
        }
        for (Snake snake : snakes.values()) {
            boolean grow = snake.alive && (Boolean.TRUE.equals(eating.get(snake.id)) || snake.growth > 0);
            int skipTail = snake.alive && !grow ? 1 : 0;
            int index = 0;
            int size = snake.body.size();
            for (SnakeCell cell : snake.body) {
                if (index++ >= size - skipTail) {
                    break;
                }
                if (cell.equals(next)) {
                    return snake.id;
                }
            }
        }
        return moverId;
    }

    private void eliminate(Snake snake, DeathReason reason, String killerId, TickReport report) {
        if (!snake.alive) {
            return;
        }
        snake.alive = false;
        snake.deathReason = reason;
        snake.killedBy = killerId;
        snake.deathTick = tick;
        snake.queue.clear();
        if (killerId != null) {
            Snake killer = snakes.get(killerId);
            if (killer != null && killer.alive) {
                killer.kills++;
            }
        }
        dropFood(snake);
        KillEvent event = new KillEvent(
                snake.id,
                snake.name,
                killerId,
                killerId == null ? null : snakes.get(killerId) == null ? null : snakes.get(killerId).name,
                reason,
                tick
        );
        feed.add(event);
        report.deaths.add(event);
    }

    private void dropFood(Snake snake) {
        int dropped = 0;
        for (SnakeCell cell : snake.body) {
            if (dropped >= MAX_DEATH_FOOD) {
                break;
            }
            if (foodAt(cell.x(), cell.y()) == null && inBounds(cell.x(), cell.y())) {
                foods.add(new Food(cell.x(), cell.y(), false, 0));
                dropped++;
            }
        }
        snake.body.clear();
    }

    private void afterDeaths() {
        // Bodies of the dead are already converted to food.
    }

    private void checkFinished(TickReport report) {
        if (finished) {
            report.finished = true;
            report.winnerId = winnerId;
            report.draw = draw;
            return;
        }
        int alive = aliveCount();
        boolean timeUp = tick >= timedTicks || tick >= MAX_ROUND_TICKS;
        if (mode == Mode.LAST_STANDING && started && snakes.size() >= 2 && alive <= 1) {
            if (alive == 1) {
                winnerId = snakes.values().stream().filter(snake -> snake.alive).findFirst().map(snake -> snake.id).orElse(null);
                finished = true;
            } else {
                finishLastTick();
            }
        } else if (mode == Mode.LAST_STANDING && started && alive == 0) {
            finishByScore();
        } else if ((mode == Mode.TIMED && timeUp) || (mode == Mode.LAST_STANDING && timeUp)) {
            finishByScore();
        } else if (mode == Mode.TIMED && alive == 0) {
            finishByScore();
        }
        report.finished = finished;
        report.winnerId = winnerId;
        report.draw = draw;
    }

    private void finishLastTick() {
        int lastTick = tick;
        List<Snake> diedNow = snakes.values().stream()
                .filter(snake -> snake.deathTick == lastTick)
                .toList();
        if (diedNow.isEmpty()) {
            finishByScore();
            return;
        }
        diedNow = new ArrayList<>(diedNow);
        diedNow.sort(Comparator.comparingInt((Snake snake) -> snake.score).reversed()
                .thenComparing(Comparator.comparingInt(Snake::length).reversed()));
        Snake best = diedNow.get(0);
        boolean tied = diedNow.size() > 1 && diedNow.get(1).score == best.score;
        if (tied) {
            draw = true;
            winnerId = null;
        } else {
            winnerId = best.id;
        }
        finished = true;
    }

    private void finishByScore() {
        List<Snake> ranked = new ArrayList<>(snakes.values());
        ranked.sort(Comparator.comparingInt((Snake snake) -> snake.score).reversed()
                .thenComparing(Comparator.comparingInt(Snake::length).reversed())
                .thenComparing(snake -> snake.alive ? 0 : 1));
        if (ranked.isEmpty()) {
            draw = true;
            finished = true;
            return;
        }
        Snake best = ranked.get(0);
        boolean tied = ranked.size() > 1
                && ranked.get(1).score == best.score
                && ranked.get(1).length() == best.length();
        if (tied) {
            draw = true;
            winnerId = null;
        } else {
            winnerId = best.id;
        }
        finished = true;
    }

    public List<Snake> rankings() {
        List<Snake> ranked = new ArrayList<>(snakes.values());
        ranked.sort(Comparator
                .comparing((Snake snake) -> snake.alive ? 0 : 1)
                .thenComparing(Comparator.comparingInt((Snake snake) -> snake.deathTick).reversed())
                .thenComparing(Comparator.comparingInt((Snake snake) -> snake.score).reversed())
                .thenComparing(Comparator.comparingInt(Snake::length).reversed()));
        return ranked;
    }

    private void refillFood() {
        int target = 2 + Math.max(1, snakes.size());
        int regular = 0;
        for (Food food : foods) {
            if (!food.bonus) {
                regular++;
            }
        }
        int guard = 0;
        while (regular < target && guard++ < 200) {
            SnakeCell cell = randomEmptyCell();
            if (cell == null) {
                break;
            }
            foods.add(new Food(cell.x(), cell.y(), false, 0));
            regular++;
        }
    }

    private void maybeSpawnBonus() {
        boolean hasBonus = foods.stream().anyMatch(food -> food.bonus);
        if (hasBonus || tick < nextBonusTick) {
            return;
        }
        SnakeCell cell = randomEmptyCell();
        if (cell != null) {
            foods.add(new Food(cell.x(), cell.y(), true, BONUS_LIFETIME_TICKS));
        }
        nextBonusTick = tick + BONUS_INTERVAL_TICKS;
    }

    private void decayBonus() {
        foods.removeIf(food -> {
            if (!food.bonus) {
                return false;
            }
            food.ttl--;
            return food.ttl <= 0;
        });
    }

    private Food foodAt(int x, int y) {
        for (Food food : foods) {
            if (food.x == x && food.y == y) {
                return food;
            }
        }
        return null;
    }

    private Food takeFood(int x, int y) {
        for (int i = 0; i < foods.size(); i++) {
            Food food = foods.get(i);
            if (food.x == x && food.y == y) {
                foods.remove(i);
                return food;
            }
        }
        return null;
    }

    private SnakeCell randomEmptyCell() {
        List<SnakeCell> empty = new ArrayList<>();
        Set<String> blocked = new HashSet<>();
        for (Snake snake : snakes.values()) {
            for (SnakeCell cell : snake.body) {
                blocked.add(key(cell.x(), cell.y()));
            }
        }
        for (Food food : foods) {
            blocked.add(key(food.x, food.y));
        }
        for (int y = 0; y < rows; y++) {
            for (int x = 0; x < cols; x++) {
                if (!blocked.contains(key(x, y))) {
                    empty.add(new SnakeCell(x, y));
                }
            }
        }
        if (empty.isEmpty()) {
            return null;
        }
        return empty.get(random.nextInt(empty.size()));
    }

    private List<Spawn> chooseSpawns(int count) {
        List<Spawn> candidates = new ArrayList<>();
        int margin = 2;
        // Top edge facing down, bottom facing up, left facing right, right facing left.
        for (int x = margin + 1; x < cols - margin - 1; x += 3) {
            candidates.add(new Spawn(new SnakeCell(x, margin), SnakeDirection.DOWN));
            candidates.add(new Spawn(new SnakeCell(x, rows - 1 - margin), SnakeDirection.UP));
        }
        for (int y = margin + 3; y < rows - margin - 3; y += 3) {
            candidates.add(new Spawn(new SnakeCell(margin, y), SnakeDirection.RIGHT));
            candidates.add(new Spawn(new SnakeCell(cols - 1 - margin, y), SnakeDirection.LEFT));
        }
        Collections.shuffle(candidates, random);
        List<Spawn> chosen = new ArrayList<>();
        for (Spawn candidate : candidates) {
            if (chosen.size() >= count) {
                break;
            }
            if (spawnFits(candidate, chosen)) {
                chosen.add(candidate);
            }
        }
        int fallback = 0;
        while (chosen.size() < count) {
            int x = 3 + (fallback * 4) % Math.max(1, cols - 6);
            int y = 3 + (fallback / 4) * 3;
            if (y >= rows - 3) {
                y = 3;
            }
            chosen.add(new Spawn(new SnakeCell(x, y), SnakeDirection.RIGHT));
            fallback++;
        }
        return chosen;
    }

    private boolean spawnFits(Spawn spawn, List<Spawn> chosen) {
        if (!bodyFits(spawn)) {
            return false;
        }
        for (Spawn other : chosen) {
            if (Math.abs(other.head.x() - spawn.head.x()) + Math.abs(other.head.y() - spawn.head.y()) < 6) {
                return false;
            }
        }
        return true;
    }

    private boolean bodyFits(Spawn spawn) {
        SnakeCell cursor = spawn.head;
        SnakeDirection back = opposite(spawn.direction);
        for (int i = 0; i < START_LENGTH; i++) {
            if (!inBounds(cursor.x(), cursor.y())) {
                return false;
            }
            cursor = cursor.step(back);
        }
        SnakeCell ahead = spawn.head.step(spawn.direction);
        return inBounds(ahead.x(), ahead.y());
    }

    public boolean spawnIsSafe(String id) {
        Snake snake = snakes.get(id);
        if (snake == null || snake.body.isEmpty()) {
            return false;
        }
        for (SnakeCell cell : snake.body) {
            if (!inBounds(cell.x(), cell.y())) {
                return false;
            }
        }
        SnakeCell ahead = snake.head().step(snake.direction);
        if (!inBounds(ahead.x(), ahead.y())) {
            return false;
        }
        for (Snake other : snakes.values()) {
            if (other.id.equals(id)) {
                continue;
            }
            for (SnakeCell cell : other.body) {
                for (SnakeCell mine : snake.body) {
                    if (cell.equals(mine)) {
                        return false;
                    }
                }
                if (Math.abs(cell.x() - snake.head().x()) + Math.abs(cell.y() - snake.head().y()) < 3) {
                    return false;
                }
            }
        }
        return true;
    }

    private boolean inBounds(int x, int y) {
        return x >= 0 && y >= 0 && x < cols && y < rows;
    }

    private static String key(int x, int y) {
        return x + ":" + y;
    }

    private static SnakeDirection opposite(SnakeDirection direction) {
        return switch (direction) {
            case UP -> SnakeDirection.DOWN;
            case DOWN -> SnakeDirection.UP;
            case LEFT -> SnakeDirection.RIGHT;
            case RIGHT -> SnakeDirection.LEFT;
        };
    }

    private record Spawn(SnakeCell head, SnakeDirection direction) {
    }

    private record Death(DeathReason reason, String killerId) {
    }
}
