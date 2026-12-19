// Ablation for the report: what do the Away state and the belongings cue buy, at the board's frame rate?
//   g++ -std=c++17 -O2 -I../seatsaver_cam sim_ablation.cpp -o ablation && ./ablation > ../../tests/sim_ablation.json
// Every policy runs the real seat_logic.h on the same noisy detections (same seeds); only the timers or cues change.
//   trip_bag / trip_nobag : customer sits 2 min, leaves for 1-10 min (evenly spaced, same trips for every policy), comes back (wrong if released meanwhile)
//   blocked               : customer really leaves and takes everything (minutes until released)
// Noise: 15% missed persons, plus bursts (half of the time, 5 s each on average) that drop a further 70%, so about 45%
// are missed overall; box jitter; bags missed in 25% of frames. "miss" below is the base rate, "overall" includes bursts.
#include <cstdio>
#include <cstring>
#include <random>
#include <vector>
#include "seat_logic.h"
using namespace seat;

static Zone zone() {
    Zone z; memset(z.id, 0, sizeof(z.id)); strncpy(z.id, "T1", 7);
    z.poly = {{0.03f, 0.07f}, {0.47f, 0.07f}, {0.47f, 0.48f}, {0.03f, 0.48f}}; return z;
}
struct Noise {
    std::mt19937 rng; std::uniform_real_distribution<float> U{0, 1}; std::normal_distribution<float> J{0, 0.006f};
    bool burst = false; float miss, toggle;
    // Bursts last 5 s on average at every frame rate (toggle chance per second is fixed, not per frame).
    Noise(int seed, float m, double fps) : rng(seed), miss(m), toggle((float)(0.2 / fps)) {}
    std::vector<Detection> frame(bool person, bool bag, bool seesBags) {
        std::vector<Detection> d;
        if (U(rng) < toggle) burst = !burst;
        if (person && U(rng) >= miss && !(burst && U(rng) < 0.7f)) {
            float x = 0.2f + J(rng), y = 0.25f + J(rng);
            d.push_back({PERSON, 60 + (int)(U(rng) * 35), {x - 0.06f, y - 0.2f, x + 0.06f, y + 0.1f}});
        }
        if (bag && U(rng) > 0.25f && seesBags) d.push_back({BACKPACK, 55, {0.3f, 0.35f, 0.36f, 0.42f}});
        return d;
    }
};
struct Policy { const char *name; uint32_t noItems, withItems; bool seesBags; };

int main() {
    const int RUNS = 1000; const double SIT = 120;
    const Policy P[] = {
        {"no_away_state", 0, 0, true},                    // released as soon as 30 s of absence is reached
        {"one_timer_5min_no_bags", 300000, 600000, false},
        {"one_timer_10min", 600000, 600000, true},
        {"seatsaver", 300000, 600000, true},
    };
    const double FPS[] = {10.0, 5.2, 2.0, 1.0};
    auto trip = [&](const Policy &p, double fps, float miss, int seed, bool bag) {
        SeatLogic s; s.cfg.leaveNoItemsMs = p.noItems; s.cfg.abandonAfterMs = p.withItems; s.setZones({zone()});
        Noise n(seed, miss, fps); double out = 60 + (seed % RUNS + 0.5) / RUNS * 540; bool rel = false;
        for (long k = 0; k / fps < SIT + out + 20; k++) {
            double t = k / fps; bool here = t < SIT || t >= SIT + out;
            for (auto &c : s.update(n.frame(here, bag, p.seesBags), (uint32_t)(t * 1000) + 1)) rel |= c.to == ABANDONED;
        }
        return rel;
    };
    auto gone = [&](const Policy &p, double fps, float miss, int seed) {
        SeatLogic s; s.cfg.leaveNoItemsMs = p.noItems; s.cfg.abandonAfterMs = p.withItems; s.setZones({zone()});
        Noise n(seed, miss, fps);
        for (long k = 0; k / fps < SIT + 900; k++) {
            double t = k / fps;
            for (auto &c : s.update(n.frame(t < SIT, false, p.seesBags), (uint32_t)(t * 1000) + 1)) if (c.to == ABANDONED && t >= SIT) return t - SIT;
        }
        return -1.0;
    };
    std::printf("{\n  \"runs\": %d,\n  \"policies_at_5.2fps\": [\n", RUNS);
    for (int i = 0; i < 4; i++) {
        int wb = 0, wn = 0, never = 0; double bl = 0;
        for (int r = 0; r < RUNS; r++) {
            wb += trip(P[i], 5.2, 0.15f, 20000 + r, true); wn += trip(P[i], 5.2, 0.15f, 30000 + r, false);
            double g = gone(P[i], 5.2, 0.15f, 40000 + r); if (g < 0) never++; else bl += g / 60;
        }
        std::printf("    {\"policy\": \"%s\", \"wrong_bag_pct\": %.1f, \"wrong_nobag_pct\": %.1f, \"blocked_min\": %.2f, \"never_released\": %d}%s\n",
                    P[i].name, 100.0 * wb / RUNS, 100.0 * wn / RUNS, bl / (RUNS - never), never, i < 3 ? "," : "");
    }
    // Seated for 30 min without moving away: how often does the table wrongly leave Occupied?
    std::printf("  ],\n  \"seated_30min_false_away_pct\": [\n");
    const float MISS[] = {0.15f, 0.45f, 0.70f, 0.85f};
    for (int f = 0; f < 4; f++) for (int m = 0; m < 4; m++) {
        int fa = 0, rel = 0, never = 0; double sit = 0;
        for (int r = 0; r < RUNS; r++) {
            SeatLogic s; s.setZones({zone()}); Noise n(50000 + r, MISS[m], FPS[f]); bool a = false, ab = false; double at = -1;
            for (long k = 0; k / FPS[f] < 1800; k++) {
                double t = k / FPS[f];
                for (auto &c : s.update(n.frame(true, false, true), (uint32_t)(t * 1000) + 1)) {
                    a |= c.to == AWAY; ab |= c.to == ABANDONED; if (c.to == OCCUPIED && at < 0) at = t;
                }
            }
            fa += a; rel += ab; if (at < 0) never++; else sit += at;
        }
        std::printf("    {\"fps\": %.1f, \"miss\": %.2f, \"overall_miss\": %.3f, \"false_away_pct\": %.1f, \"released_pct\": %.1f, \"mean_sit_to_occupied_s\": %.1f, \"never_occupied\": %d}%s\n",
                    FPS[f], MISS[m], MISS[m] + 0.35 * (1 - MISS[m]), 100.0 * fa / RUNS, 100.0 * rel / RUNS, never < RUNS ? sit / (RUNS - never) : -1.0, never, f * 4 + m < 15 ? "," : "");
    }
    std::printf("  ]\n}\n");
}
