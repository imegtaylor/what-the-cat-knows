// Growing the coat: a skin with a few numbers at every point (which way, how long, what colour) becomes millions of single hairs.
#pragma once
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <omp.h>
#define K 7                      // points along one hair
typedef struct { float x, y, z; } v3;
static inline v3 V(float x, float y, float z) { v3 a = { x, y, z }; return a; }
static inline v3 ad(v3 a, v3 b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline v3 sb(v3 a, v3 b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline v3 ml(v3 a, float k) { return V(a.x * k, a.y * k, a.z * k); }
static inline v3 ma(v3 a, v3 b, float k) { return V(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k); }
static inline float dt(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline v3 cr(v3 a, v3 b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float ln3(v3 a) { return sqrtf(dt(a, a)); }
static inline v3 nm(v3 a) { return ml(a, 1.f / (ln3(a) + 1e-12f)); }
static inline v3 lp(v3 a, v3 b, float k) { return V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static inline float mx(float a, float b, float k) { return a + (b - a) * k; }
typedef struct { uint64_t s; } Rng;
static inline uint32_t rn(Rng *r) { uint64_t o = r->s; r->s = o * 6364136223846793005ULL + 1442695040888963407ULL; uint32_t x = (uint32_t)(((o >> 18u) ^ o) >> 27u), t = (uint32_t)(o >> 59u); return (x >> t) | (x << ((-t) & 31)); }
static inline float ru(Rng *r) { return (rn(r) >> 8) * (1.f / 16777216.f); }
static inline float rg(Rng *r) { float u = ru(r) + 1e-7f, v = ru(r); return sqrtf(-2.f * logf(u)) * cosf(6.2831853f * v); }
static inline Rng seed(uint64_t k) { k += 0x9e3779b97f4a7c15ULL; k = (k ^ (k >> 30)) * 0xbf58476d1ce4e5b9ULL; k = (k ^ (k >> 27)) * 0x94d049bb133111ebULL; Rng r = { k ^ (k >> 31) }; rn(&r); return r; }
static inline float hs(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) * (1.f / 16777216.f); }
static inline float vn(v3 p) { float fx = floorf(p.x), fy = floorf(p.y), fz = floorf(p.z); int x = (int)fx, y = (int)fy, z = (int)fz; float a = p.x - fx, b = p.y - fy, c = p.z - fz; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  float q0 = mx(mx(hs(x, y, z), hs(x + 1, y, z), a), mx(hs(x, y + 1, z), hs(x + 1, y + 1, z), a), b), q1 = mx(mx(hs(x, y, z + 1), hs(x + 1, y, z + 1), a), mx(hs(x, y + 1, z + 1), hs(x + 1, y + 1, z + 1), a), b); return mx(q0, q1, c) * 2 - 1; }
typedef struct { uint16_t p[K][3]; int8_t n[3]; uint8_t part; uint8_t c0[3], c1[3]; uint16_t w; uint8_t ty, tone; } Hair;   // 56 bytes
typedef struct { char m[4]; int32_t n; float lo[3], sc; float hi[3]; int32_t k; float pad[6]; } Head;                             // 64 bytes
// numbers at every point of the skin
enum { aP = 0, aN = 3, aT = 6, aL = 9, aLF, aLT, aCA, aCB = aCA + 3, aSM = aCB + 3, aWM, aDN, aCL, aCS, aFR, aUN, aWD, aPT, aDR, NA };
typedef struct { int nv, nf; float *a; int32_t *f; } Mesh;
static Mesh loadmesh(const char *fn) { Mesh m = { 0 }; FILE *f = fopen(fn, "rb"); if (!f) { fprintf(stderr, "no %s\n", fn); exit(1); } int32_t h[4]; if (fread(h, 4, 4, f) != 4 || h[0] != 0x48534d46 || h[3] != NA) { fprintf(stderr, "bad mesh %s (%d numbers, want %d)\n", fn, h[3], NA); exit(1); } m.nv = h[1]; m.nf = h[2]; m.a = malloc(4L * NA * m.nv); m.f = malloc(12L * m.nf); if (fread(m.a, 4 * NA, m.nv, f) != (size_t)m.nv || fread(m.f, 12, m.nf, f) != (size_t)m.nf) { fprintf(stderr, "short mesh\n"); exit(1); } fclose(f); return m; }
static inline v3 g3(const float *a, int i) { return V(a[i], a[i + 1], a[i + 2]); }
typedef struct { v3 P[K]; v3 N; float L, tone, hue, s; } Guide;
typedef struct { Guide *g; int n; int *st, *id; int d[3]; float lo[3], c; } Grid;
/** root, flow and lean -> a curve that starts up out of the skin and lies down along the flow */
static inline void curve(v3 p, v3 N, v3 T, float L, float a0, float a1, float side, float droop, v3 *P) { v3 S = cr(N, T); P[0] = p; for (int k = 1; k < K; k++) { float t = (k - .5f) / (K - 1), u = powf(t, .62f), a = a0 + (a1 - a0) * u; v3 d = ad(ad(ml(T, cosf(a)), ml(N, sinf(a))), ml(S, side * t)); d.z -= droop * t; p = ma(p, nm(d), L / (K - 1)); P[k] = p; } }
static inline v3 along(const Guide *g, float t) { float x = t * (K - 1); int i = (int)x; if (i > K - 2) i = K - 2; return lp(g->P[i], g->P[i + 1], x - i); }
static void gridof(Grid *G, const float *lo, const float *hi, float c) { G->c = c; long n = 1; for (int i = 0; i < 3; i++) { G->lo[i] = lo[i] - c; G->d[i] = (int)((hi[i] - lo[i]) / c) + 3; n *= G->d[i]; } G->st = calloc(n + 1, 4); G->id = malloc(4L * G->n); int *cn = malloc(4L * G->n); for (int i = 0; i < G->n; i++) { v3 p = G->g[i].P[0]; int q[3] = { (int)((p.x - G->lo[0]) / c), (int)((p.y - G->lo[1]) / c), (int)((p.z - G->lo[2]) / c) }; cn[i] = q[0] + G->d[0] * (q[1] + G->d[1] * q[2]); G->st[cn[i] + 1]++; } for (long i = 0; i < n; i++) G->st[i + 1] += G->st[i]; int *at = malloc(4L * n); memcpy(at, G->st, 4L * n); for (int i = 0; i < G->n; i++) G->id[at[cn[i]]++] = i; free(at); free(cn); }
static inline const Guide *near(const Grid *G, v3 p, v3 N) { const float c = G->c; int q[3] = { (int)((p.x - G->lo[0]) / c), (int)((p.y - G->lo[1]) / c), (int)((p.z - G->lo[2]) / c) }; const Guide *b = 0; float bd = 1e9f; for (int z = q[2] - 1; z <= q[2] + 1; z++) for (int y = q[1] - 1; y <= q[1] + 1; y++) for (int x = q[0] - 1; x <= q[0] + 1; x++) { if (x < 0 || y < 0 || z < 0 || x >= G->d[0] || y >= G->d[1] || z >= G->d[2]) continue; int k = x + G->d[0] * (y + G->d[1] * z); for (int j = G->st[k]; j < G->st[k + 1]; j++) { const Guide *g = &G->g[G->id[j]]; v3 d = sb(p, g->P[0]); float e = dt(d, d) * (1 + 3.f * (1 - dt(N, g->N))) * g->s; if (e < bd) { bd = e; b = g; } } } return b; }
typedef struct { double *C; const Mesh *m; double tot; } Pick;
static Pick picker(const Mesh *m, int mode) { Pick p = { malloc(8L * m->nf), m, 0 }; for (int i = 0; i < m->nf; i++) { const float *a = m->a + NA * m->f[3 * i], *b = m->a + NA * m->f[3 * i + 1], *c = m->a + NA * m->f[3 * i + 2]; float ar = .5f * ln3(cr(sb(g3(b, 0), g3(a, 0)), sb(g3(c, 0), g3(a, 0)))), d = (a[aDN] + b[aDN] + c[aDN]) / 3, s = (a[aCS] + b[aCS] + c[aCS]) / 3; p.tot += ar * (mode ? (d > .01f ? 1 / (s * s) : 0) : d); p.C[i] = p.tot; } return p; }
static inline double fr1(double x) { return x - floor(x); }
static inline void at(const Pick *P, Rng *r, float *o, long k) { double q = ((double)rn(r) + rn(r) * (1. / 4294967296.)) / 4294967296., u_ = ru(r), v_ = ru(r); if (k >= 0) { q = fr1(.5 + (k + 1) * .8191725133961645 + (q - .5) * .004); u_ = fr1(.5 + (k + 1) * .6710436067037893 + (u_ - .5) * .06); v_ = fr1(.5 + (k + 1) * .5497004779019703 + (v_ - .5) * .06); } q *= P->tot; int lo = 0, hi = P->m->nf - 1; while (lo < hi) { int m = (lo + hi) >> 1; if (P->C[m] < q) lo = m + 1; else hi = m; } float u = u_, v = v_; if (u + v > 1) { u = 1 - u; v = 1 - v; } const int32_t *f = P->m->f + 3 * lo; const float *a = P->m->a + NA * f[0], *b = P->m->a + NA * f[1], *c = P->m->a + NA * f[2]; for (int i = 0; i < NA; i++) o[i] = a[i] + (b[i] - a[i]) * u + (c[i] - a[i]) * v; if (a[aPT] != b[aPT] || a[aPT] != c[aPT]) o[aPT] = a[aPT]; }
static inline v3 flow(const float *a, v3 N, v3 p, float k, float sc) { v3 T = g3(a, aT); T = nm(ma(T, N, -dt(T, N))); float an = k * (.60f * vn(ml(p, 55.f / sc)) + .34f * vn(ml(ad(p, V(3, 1, 7)), 150.f / sc)) + .16f * vn(ml(ad(p, V(9, 4, 2)), 420.f / sc))); v3 S = cr(N, T); return ad(ml(T, cosf(an)), ml(S, sinf(an))); }
static uint8_t q8(float x) { x = sqrtf(cl(x, 0, 1)) * 255.f + .5f; return (uint8_t)x; }
/** the coat: undercoat, middle hairs and guard hairs, gathered into fine locks, the locks into bigger ones */
static int groom(const char *in, const char *out, int n, float s1, float s2, float scale, int sd, const char *xf) {
  Mesh M = loadmesh(in); Pick pk = picker(&M, 0), pg = picker(&M, 1); double area = 0; for (int i = 0; i < M.nf; i++) { const float *a = M.a + NA * M.f[3 * i], *b = M.a + NA * M.f[3 * i + 1], *c = M.a + NA * M.f[3 * i + 2]; if (a[aDN] > .01f) area += .5f * ln3(cr(sb(g3(b, 0), g3(a, 0)), sb(g3(c, 0), g3(a, 0)))); }
  float lo[3] = { 1e9, 1e9, 1e9 }, hi[3] = { -1e9, -1e9, -1e9 }; for (int i = 0; i < M.nv; i++) for (int j = 0; j < 3; j++) { float x = M.a[NA * i + j]; if (x < lo[j]) lo[j] = x; if (x > hi[j]) hi[j] = x; }
  Grid G[2]; float sp[2] = { s2, s1 }; for (int l = 0; l < 2; l++) { int m = (int)(pg.tot / (sp[l] * sp[l]) * 1.15); if (m < 8) m = 8; G[l].n = m; G[l].g = malloc(sizeof(Guide) * (long)m);
    #pragma omp parallel for schedule(static)
    for (int i = 0; i < m; i++) { Rng r = seed(i * 7919ULL + l * 104729ULL + sd); float a[NA]; at(&pg, &r, a, i); Guide *g = &G[l].g[i]; v3 p = g3(a, 0), N = nm(g3(a, aN)), T = flow(a, N, p, 1.f + .3f * l, scale); g->N = N; g->tone = rg(&r); g->hue = rg(&r); g->s = expf(.35f * rg(&r)); g->L = a[aL] * expf((l ? .13f : .10f) * rg(&r)); float cs = a[aCS]; curve(p, N, T, g->L, a[aLF] * (1 + .16f * rg(&r)), a[aLT] * (1 + .35f * rg(&r)), (l ? .26f : .20f) * rg(&r), a[aDR], g->P);
      if (l) { const Guide *b = near(&G[0], p, N); if (b) { float k_ = .42f * a[aCL]; v3 o = sb(p, b->P[0]); for (int k = 1; k < K; k++) { float t = (float)k / (K - 1), w = k_ * powf(t, 1.35f); v3 q = ad(along(b, cl(t * g->L / b->L, 0, 1)), ml(o, 1 - .55f * w)); g->P[k] = lp(g->P[k], q, w); } g->tone = .75f * g->tone + .55f * b->tone; g->hue = .8f * g->hue + .5f * b->hue; } } (void)cs; }
    float cmax = 0; for (int i = 0; i < M.nv; i++) if (M.a[NA * i + aDN] > .01f && M.a[NA * i + aCS] > cmax) cmax = M.a[NA * i + aCS]; gridof(&G[l], lo, hi, sp[l] * cmax * 1.35f); }
  Hair *H = malloc(sizeof(Hair) * (long)n); float blo[3], bhi[3]; for (int j = 0; j < 3; j++) { blo[j] = lo[j] - .07f * scale; bhi[j] = hi[j] + .07f * scale; } float ex = 0; for (int j = 0; j < 3; j++) if (bhi[j] - blo[j] > ex) ex = bhi[j] - blo[j]; const float qs = ex / 65535.f, iq = 1 / qs; double cover = 0;
  #pragma omp parallel for schedule(static) reduction(+:cover)
  for (int i = 0; i < n; i++) { Rng r = seed(i * 2654435761ULL + 77 + sd); float a[NA]; at(&pk, &r, a, i); v3 p = g3(a, 0), N = nm(g3(a, aN)), T = flow(a, N, p, 1.25f, scale); float u = ru(&r), un = a[aUN]; int ty = u < un ? 0 : u < 1 - .13f ? 1 : 2; const float fr = a[aFR];
    const Guide *g = near(&G[1], p, N), *b = g ? 0 : near(&G[0], p, N); if (!g) g = b; float gl = g ? g->L : a[aL]; float L = gl * (ty == 0 ? mx(.38f, .70f, ru(&r)) : ty == 1 ? mx(.72f, 1.04f, sqrtf(ru(&r))) : mx(.94f, 1.10f, ru(&r)));
    int fly = ru(&r) < .034f * fr; v3 P[K]; float a0 = a[aLF] * (1 + (ty == 0 ? .30f : .17f) * rg(&r)) + (fly ? .25f : 0), a1 = a[aLT] * (1 + .5f * rg(&r)) + (ty == 0 ? .10f : 0) + (fly ? .45f * ru(&r) : 0); { v3 S = cr(N, T); float j = (ty == 0 ? .34f : ty == 1 ? .17f : .12f) * rg(&r) * (.5f + .5f * fr); T = nm(ad(T, ml(S, j))); } curve(p, N, T, L, a0, a1, (ty == 0 ? .50f : .22f) * rg(&r) * fr, a[aDR], P);
    if (g) { float c = (ty == 0 ? .46f : ty == 1 ? .74f : .66f) * cl(a[aCL], 0, 1.25f) * mx(.62f, 1.08f, ru(&r)); if (fly) c *= .15f; if (c > .93f) c = .93f; v3 o = sb(p, g->P[0]); for (int k = 1; k < K; k++) { float t = (float)k / (K - 1), w = c * powf(t, .95f); v3 q = ad(along(g, cl(t * L / g->L, 0, 1)), ml(o, 1 - .62f * w)); if (t * L > g->L) q = ma(q, nm(sb(g->P[K - 1], g->P[K - 2])), t * L - g->L); P[k] = lp(P[k], q, w); } }
    { v3 d = nm(sb(P[K - 1], P[0])), X = nm(cr(d, N)), Y = cr(X, d); float am = (ty == 0 ? .00034f : ty == 1 ? .00017f : .00010f) * fr * scale * mx(.5f, 1.5f, ru(&r)), wl = (ty == 0 ? .0036f : .0085f) * scale * mx(.7f, 1.4f, ru(&r)), f1 = 6.2832f * ru(&r), f2 = 6.2832f * ru(&r), c1 = rg(&r) * .030f * L * fr, c2 = rg(&r) * .030f * L * fr; for (int k = 1; k < K; k++) { float t = (float)k / (K - 1), s = t * L / wl * 6.2832f, e = ss(0, .35f, t); P[k] = ad(P[k], ad(ml(X, am * e * sinf(s + f1) + c1 * t * t), ml(Y, am * e * sinf(s * 1.13f + f2) + c2 * t * t))); } }
    Hair *h = &H[i]; for (int k = 0; k < K; k++) { float q[3] = { P[k].x, P[k].y, P[k].z }; for (int j = 0; j < 3; j++) h->p[k][j] = (uint16_t)cl((q[j] - blo[j]) * iq + .5f, 0, 65535); } h->n[0] = (int8_t)(N.x * 127); h->n[1] = (int8_t)(N.y * 127); h->n[2] = (int8_t)(N.z * 127); h->part = (uint8_t)(a[aPT] + .5f);
    float sm = cl(a[aSM] + .13f * rg(&r) + .05f * (g ? g->tone : 0), 0, 1), wm = ss(.30f, .70f, a[aWM] + .10f * rg(&r) + .05f * (g ? g->hue : 0)), c[3], wh[3] = { .93f, .865f, .765f }, br = expf(.085f * rg(&r) + .038f * (g ? g->tone : 0) - (ty == 2 ? .10f : 0) + (ty == 0 ? .05f : 0)), hu = .045f * rg(&r) + .035f * (g ? g->hue : 0); sm = ss(.12f, .88f, sm);
    for (int j = 0; j < 3; j++) { float o = mx(a[aCA + j], a[aCB + j], sm); o *= 1 + hu * (j == 0 ? -.35f : j == 1 ? .8f : 1.5f); c[j] = mx(o, wh[j], wm) * br; } float cream[3] = { .95f, .80f, .58f }, ro = ty == 0 ? .62f : .46f; for (int j = 0; j < 3; j++) { h->c0[j] = q8(mx(c[j], mx(cream[j], .97f * wh[j], wm), ro * (1 - .35f * sm))); h->c1[j] = q8(c[j] * (ty == 2 ? .94f : 1)); }
    float wd = (ty == 0 ? 21.f : ty == 1 ? 32.f : 43.f) * mx(.82f, 1.18f, ru(&r)) * a[aWD]; h->w = (uint16_t)cl(wd * 100, 1, 65535); h->ty = ty; h->tone = (uint8_t)(ru(&r) * 255); cover += wd * 1e-6 * L * .62; }
  if (xf) { FILE *f = fopen(xf, "rb"); int32_t m = 0; if (f && fread(&m, 4, 1, f) == 1) for (int i = 0; i < m && i < n; i++) { float q[K * 3 + 8]; if (fread(q, 4, K * 3 + 8, f) != K * 3 + 8) break; Hair *h = &H[i]; for (int k = 0; k < K; k++) for (int j = 0; j < 3; j++) h->p[k][j] = (uint16_t)cl((q[3 * k + j] - blo[j]) * iq + .5f, 0, 65535); for (int j = 0; j < 3; j++) { h->n[j] = (int8_t)(q[K * 3 + j] * 127); h->c0[j] = h->c1[j] = q8(q[K * 3 + 3 + j]); } h->w = (uint16_t)cl(q[K * 3 + 6] * 100, 1, 65535); h->ty = (uint8_t)q[K * 3 + 7]; h->part = 0; h->tone = 128; } if (f) fclose(f); }
  Head hd = { "HAIR", n, { blo[0], blo[1], blo[2] }, qs, { bhi[0], bhi[1], bhi[2] }, K, { (float)(cover / area), (float)area } }; FILE *f = fopen(out, "wb"); fwrite(&hd, sizeof hd, 1, f); fwrite(H, sizeof(Hair), n, f); fclose(f); printf("%s: %d hairs, %d and %d locks, skin %.0f cm2, %.0f hairs per cm2, covers %.1f times\n", out, n, G[1].n, G[0].n, area * 1e4, n / (area * 1e4), cover / area); return 0;
}
