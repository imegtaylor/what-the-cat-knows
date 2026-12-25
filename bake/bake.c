// Works out the light in a room, once, by following rays: gcc -O3 -march=native -ffast-math -fopenmp bake.c -o bake -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { return (V){x, y, z}; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V norm(V a) { float l = sqrtf(dot(a, a)); return l > 1e-20f ? mul(a, 1 / l) : v(0, 0, 1); }
typedef struct { V a, e1, e2; V alb; } Tri;
typedef struct { float lo[3], hi[3]; int32_t l, n; } Node;   // n>0: leaf of n triangles from l; else children l, l+1
typedef struct { float type, grp; V c, p, d; float r; float x[4]; } Light;
typedef struct { float cx, cy, z0, H, k, s; } Vol;
typedef struct { V p, c; float grp; } Bulb;
static Tri *T; static Node *N; static int nT, nN, nL, nVl, nB; static Light *L; static Vol *Vo; static Bulb *B; static float sky[13]; static int32_t *idx; static float *cen, *bb;
static inline uint32_t rn(uint32_t *s) { uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static inline float rf(uint32_t *s) { return (rn(s) >> 8) * (1.f / 16777216.f); }
static void bounds(int l, int n, float *lo, float *hi) { for (int k = 0; k < 3; k++) { lo[k] = 1e30f; hi[k] = -1e30f; } for (int i = l; i < l + n; i++) { float *b = bb + 6 * idx[i]; for (int k = 0; k < 3; k++) { if (b[k] < lo[k]) lo[k] = b[k]; if (b[k + 3] > hi[k]) hi[k] = b[k + 3]; } } }
static float area(float *lo, float *hi) { float x = hi[0] - lo[0], y = hi[1] - lo[1], z = hi[2] - lo[2]; return x * y + y * z + z * x; }
static void build(int q, int l, int n) {
  Node *o = N + q; bounds(l, n, o->lo, o->hi); if (n <= 4) { o->l = l; o->n = n; return; } float cl[3] = {1e30f, 1e30f, 1e30f}, ch[3] = {-1e30f, -1e30f, -1e30f}; for (int i = l; i < l + n; i++) for (int k = 0; k < 3; k++) { float c = cen[3 * idx[i] + k]; if (c < cl[k]) cl[k] = c; if (c > ch[k]) ch[k] = c; }
  float best = 1e30f; int ba = -1, bs = 0; enum { NBIN = 16 }; for (int a = 0; a < 3; a++) { float w = ch[a] - cl[a]; if (w < 1e-7f) continue; int cnt[NBIN] = {0}; float lo[NBIN][3], hi[NBIN][3]; for (int b = 0; b < NBIN; b++) for (int k = 0; k < 3; k++) { lo[b][k] = 1e30f; hi[b][k] = -1e30f; } for (int i = l; i < l + n; i++) { int b = (int)((cen[3 * idx[i] + a] - cl[a]) / w * NBIN * .9999f); cnt[b]++; float *x = bb + 6 * idx[i]; for (int k = 0; k < 3; k++) { if (x[k] < lo[b][k]) lo[b][k] = x[k]; if (x[k + 3] > hi[b][k]) hi[b][k] = x[k + 3]; } }
    float ra[NBIN]; int rc[NBIN]; float A[3] = {1e30f, 1e30f, 1e30f}, Z[3] = {-1e30f, -1e30f, -1e30f}; int c = 0; for (int b = NBIN - 1; b > 0; b--) { c += cnt[b]; for (int k = 0; k < 3; k++) { if (lo[b][k] < A[k]) A[k] = lo[b][k]; if (hi[b][k] > Z[k]) Z[k] = hi[b][k]; } rc[b] = c; ra[b] = c ? area(A, Z) : 0; } for (int k = 0; k < 3; k++) { A[k] = 1e30f; Z[k] = -1e30f; } c = 0; for (int b = 0; b < NBIN - 1; b++) { c += cnt[b]; for (int k = 0; k < 3; k++) { if (lo[b][k] < A[k]) A[k] = lo[b][k]; if (hi[b][k] > Z[k]) Z[k] = hi[b][k]; } if (!c || !rc[b + 1]) continue; float co = area(A, Z) * c + ra[b + 1] * rc[b + 1]; if (co < best) { best = co; ba = a; bs = b; } } }
  int m; if (ba < 0) m = n / 2; else { float w = ch[ba] - cl[ba]; int i = l, j = l + n - 1; while (i <= j) { int b = (int)((cen[3 * idx[i] + ba] - cl[ba]) / w * NBIN * .9999f); if (b <= bs) i++; else { int t = idx[i]; idx[i] = idx[j]; idx[j--] = t; } } m = i - l; if (m == 0 || m == n) m = n / 2; }
  int c = nN; nN += 2; o->l = c; o->n = 0; build(c, l, m); build(c + 1, l + m, n - m);
}
/** nearest hit; any: stop at the first */
static int hit(V o, V d, float *tm, int any, float *uo) {
  V id = v(1 / (fabsf(d.x) > 1e-12f ? d.x : 1e-12f), 1 / (fabsf(d.y) > 1e-12f ? d.y : 1e-12f), 1 / (fabsf(d.z) > 1e-12f ? d.z : 1e-12f)); int st[64], sp = 0, q = 0, best = -1; float t = *tm;
#define BOX(n, tn) ({ Node *_n = N + (n); float a = (_n->lo[0] - o.x) * id.x, b = (_n->hi[0] - o.x) * id.x, c = (_n->lo[1] - o.y) * id.y, e = (_n->hi[1] - o.y) * id.y, f = (_n->lo[2] - o.z) * id.z, g = (_n->hi[2] - o.z) * id.z; tn = fmaxf(fmaxf(fminf(a, b), fminf(c, e)), fmaxf(fminf(f, g), 0)); float tx = fminf(fminf(fmaxf(a, b), fmaxf(c, e)), fmaxf(f, g)); tn <= tx && tn < t; })
  float t0; if (!BOX(0, t0)) return -1;
  for (;;) { Node *n = N + q; if (n->n) { for (int i = n->l; i < n->l + n->n; i++) { Tri *r = T + i; V p = cross(d, r->e2); float det = dot(r->e1, p); if (fabsf(det) < 1e-12f) continue; float iv = 1 / det; V s = sub(o, r->a); float u = dot(s, p) * iv; if (u < 0 || u > 1) continue; V qv = cross(s, r->e1); float w = dot(d, qv) * iv; if (w < 0 || u + w > 1) continue; float h = dot(r->e2, qv) * iv; if (h > 1e-5f && h < t) { t = h; best = i; if (any) return i; } } if (!sp) break; q = st[--sp]; }
    else { float ta, tb; int a = BOX(n->l, ta), b = BOX(n->l + 1, tb); if (a && b) { if (ta < tb) { st[sp++] = n->l + 1; q = n->l; } else { st[sp++] = n->l; q = n->l + 1; } } else if (a) q = n->l; else if (b) q = n->l + 1; else { if (!sp) break; q = st[--sp]; } } }
  *tm = t; return best;
}
/** how much gets through the trees between two points */
static float through(V a, V d, float len) { float o = 0; for (int i = 0; i < nVl; i++) { Vol *w = Vo + i; float R = w->k * .97f * w->H / 2.12f, dx = a.x - w->cx, dy = a.y - w->cy, A = d.x * d.x + d.y * d.y, Bq = dx * d.x + dy * d.y, C = dx * dx + dy * dy - R * R, t0 = 0, t1 = len; if (A > 1e-9f) { float D = Bq * Bq - A * C; if (D <= 0) continue; D = sqrtf(D); t0 = fmaxf(t0, (-Bq - D) / A); t1 = fminf(t1, (-Bq + D) / A); } else if (C > 0) continue; if (t1 <= t0) continue; float dt = (t1 - t0) / 8; for (int k = 0; k < 8; k++) { V p = add(a, mul(d, t0 + dt * (k + .5f))); float f = (p.z - w->z0) / (w->H - w->z0); if (f < .02f || f > 1) continue; float Rf = w->k * (.92f * powf(1 - f, .8f) + .045f) * w->H / 2.12f, q = sqrtf((p.x - w->cx) * (p.x - w->cx) + (p.y - w->cy) * (p.y - w->cy)) / Rf; if (q < 1) o += dt * w->s * (q > .8f ? (1 - q) * 5 : 1); } } return expf(-o); }
static inline float vis(V p, V d, float len) { float t = len; if (hit(p, d, &t, 1, 0) >= 0) return 0; return nVl ? through(p, d, len) : 1; }
static inline V basis(V n, float x, float y, float z) { V a = fabsf(n.z) < .99f ? v(0, 0, 1) : v(1, 0, 0), t = norm(cross(a, n)), b = cross(n, t); return add(add(mul(t, x), mul(b, y)), mul(n, z)); }
static float ss(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
/** light straight from lamp i at p, facing n (sphere: from any side, leaning into S) */
static V direct(Light *l, V p, V n, uint32_t *s, int ball, V *dir) {
  int ty = (int)l->type; V z = v(0, 0, 0); if (ty == 3) { V d = mul(l->d, -1); d = norm(add(d, mul(norm(v(rf(s) - .5f, rf(s) - .5f, rf(s) - .5f)), l->r))); float nl = ball ? .25f : dot(n, d); if (nl <= 0) return z; *dir = d; return mul(l->c, nl * vis(add(p, mul(d, 1e-4f)), d, 1e3f)); }
  V q = l->p; if (ty == 4) { V a = basis(l->d, 1, 0, 0), b = cross(l->d, a); if (fabsf(l->d.z) < .5f) { a = norm(v(-l->d.y, l->d.x, 0)); b = v(0, 0, 1); } q = add(q, add(mul(a, (rf(s) * 2 - 1) * l->x[0]), mul(b, (rf(s) * 2 - 1) * l->x[1]))); } else if (l->r > 0) q = add(q, mul(norm(v(rf(s) - .5f, rf(s) - .5f, rf(s) - .5f)), l->r * cbrtf(rf(s))));
  V d = sub(q, p); float d2 = dot(d, d), D = sqrtf(d2); d = mul(d, 1 / D); float nl = ball ? .25f : dot(n, d); if (nl <= 0) return z; *dir = d; float k = 1 / (d2 + l->r * l->r * .35f + 1e-4f); if (ty == 1) k *= fmaxf(-dot(d, l->d), 0); if (ty == 2) { float w = -d.z; k *= ss(.78f, .88f, w) + ss(.50f, .62f, -w); } if (ty == 4) k = fmaxf(-dot(d, l->d), 0) * l->x[0] * l->x[1] * 4 / (3.14159f * fmaxf(d2, .01f)); if (ty == 5) { float w = -dot(d, l->d); k *= ss(l->x[0], l->x[1], w); } if (k * nl < 1e-7f) return z; return mul(l->c, k * nl * vis(p, d, D - 2e-3f)); }
typedef struct { V g[4]; } Quad;
static V skyc(V d) { float z = d.z; float *a = sky + 1, *b = sky + 4, *c = sky + 7; float t = z > 0 ? powf(z, .5f) : fminf(-z * 4, 1); float *q = z > 0 ? a : c; return v(b[0] + (q[0] - b[0]) * t, b[1] + (q[1] - b[1]) * t, b[2] + (q[2] - b[2]) * t); }
/** light arriving at p on a face n */
static void gather(V p, V n, int depth, int maxd, uint32_t *s, Quad *o, float *cdf, float tot) {
  for (int i = 0; i < nL; i++) { if (!depth && L[i].x[3] > .5f) continue; V d, c = direct(L + i, p, n, s, 0, &d); int g = (int)L[i].grp; o->g[g] = add(o->g[g], c); }
  if (nB) { int i; float w; if (cdf) { if (tot > 0) { float r = rf(s) * tot; int a = 0, b = nB - 1; while (a < b) { int m = (a + b) / 2; if (cdf[m] < r) a = m + 1; else b = m; } i = a; w = tot / fmaxf(cdf[i] - (i ? cdf[i - 1] : 0), 1e-12f); } else { i = -1; w = 0; } } else { i = rn(s) % nB; w = nB; } if (i >= 0) { V d = sub(B[i].p, p); float d2 = dot(d, d), D = sqrtf(d2); d = mul(d, 1 / D); float nl = dot(n, d); if (nl > 0) { int g = (int)B[i].grp; float k = nl / (d2 + .0008f) * w; if (!cdf) k = fminf(k, 900); o->g[g] = add(o->g[g], mul(B[i].c, k * vis(p, d, D - 4e-3f))); } } }
  if (depth >= maxd) return; float a = 6.28318f * rf(s), r = rf(s), q = sqrtf(r); V d = basis(n, q * cosf(a), q * sinf(a), sqrtf(1 - r)); float t = 1e3f; int h = hit(p, d, &t, 0, 0); float tr = nVl ? through(p, d, fminf(t, 30)) : 1; if (h < 0) { if (sky[0] >= 0) { int g = (int)sky[0]; o->g[g] = add(o->g[g], mul(skyc(d), tr)); } return; }
  Tri *x = T + h; V m = norm(cross(x->e1, x->e2)); if (dot(m, d) > 0) m = mul(m, -1); V hp = add(add(p, mul(d, t)), mul(m, 2e-4f)); Quad u; memset(&u, 0, sizeof u); gather(hp, m, depth + 1, maxd, s, &u, 0, 0); for (int g = 0; g < 4; g++) { o->g[g].x += u.g[g].x * x->alb.x * tr; o->g[g].y += u.g[g].y * x->alb.y * tr; o->g[g].z += u.g[g].z * x->alb.z * tr; }
}
int main(int c, char **a) {
  FILE *f = fopen(a[1], "rb"); int32_t h[10]; if (fread(h, 4, 10, f) != 10) return 1; nT = h[0]; int nS = h[1], nP = h[2]; nL = h[3]; nVl = h[4]; nB = h[5]; int spp = h[6], maxd = h[7], ps = h[8], nC = h[9]; float *t = malloc(nT * 48L), *S = malloc(nS * 24L + 4), *P = malloc(nP * 12L + 4); L = malloc(nL * 64 + 4); Vo = malloc(nVl * 24 + 4); B = malloc(nB * 28 + 4); size_t z = 0; z += fread(t, 48, nT, f); z += fread(S, 24, nS, f); z += fread(P, 12, nP, f); z += fread(L, 64, nL, f); z += fread(Vo, 24, nVl, f); z += fread(B, 28, nB, f); z += fread(sky, 4, 13, f); fclose(f);
  idx = malloc(nT * 4L); cen = malloc(nT * 12L); bb = malloc(nT * 24L); N = malloc(sizeof(Node) * (2L * nT + 8)); for (int i = 0; i < nT; i++) { idx[i] = i; for (int k = 0; k < 3; k++) { float x = t[12 * i + k], y = t[12 * i + 3 + k], w = t[12 * i + 6 + k]; bb[6 * i + k] = fminf(x, fminf(y, w)); bb[6 * i + 3 + k] = fmaxf(x, fmaxf(y, w)); cen[3 * i + k] = (bb[6 * i + k] + bb[6 * i + 3 + k]) / 2; } } nN = 1; build(0, 0, nT); T = malloc(sizeof(Tri) * (long)nT); for (int i = 0; i < nT; i++) { float *q = t + 12 * idx[i]; V A = v(q[0], q[1], q[2]); T[i] = (Tri){A, sub(v(q[3], q[4], q[5]), A), sub(v(q[6], q[7], q[8]), A), v(q[9], q[10], q[11])}; } fprintf(stderr, "tris %d nodes %d samples %d probes %d lights %d bulbs %d spp %d\n", nT, nN, nS, nP, nL, nB, spp);
  if (c > 3) { float lim = atof(a[3]); uint8_t *F = calloc(nC, 1);   // only: which corners have something else pressed close against them
#pragma omp parallel for schedule(dynamic, 256)
    for (int i = 0; i < nC; i++) { V p = v(S[6 * i], S[6 * i + 1], S[6 * i + 2]), n = v(S[6 * i + 3], S[6 * i + 4], S[6 * i + 5]); if (dot(n, n) < .1f) continue; n = norm(n); uint32_t s = 2654435761u * (i + 1) | 1; for (int k = 0; k < 4; k++) rn(&s); int near_[2] = {0, 0}, tiny[2] = {0, 0}; for (int e = 0; e < 2; e++) { V m = e ? mul(n, -1) : n, q = add(p, mul(m, 8e-4f)); for (int k = 0; k < 24; k++) { float g = 6.28318f * rf(&s), r = rf(&s) * .80f, w = sqrtf(r), t = .20f; V d = basis(m, w * cosf(g), w * sinf(g), sqrtf(1 - r)); if (hit(q, d, &t, 0, 0) >= 0) { if (t < .10f) near_[e]++; if (t < lim) tiny[e]++; } } } if (near_[0] > near_[1] + 6) tiny[0] = tiny[1]; F[i] = tiny[0]; }
    f = fopen(a[2], "wb"); fwrite(F, 1, nC, f); fclose(f); return 0; }
  float *O = calloc((size_t)nS * 12 + (size_t)nP * 48 + 4, 4); double t0 = omp_get_wtime(); long done = 0;
#pragma omp parallel
  { float *cdf = malloc(nB * 4 + 4);
#pragma omp for schedule(dynamic, 256)
    for (int i = 0; i < nS; i++) { V p = v(S[6 * i], S[6 * i + 1], S[6 * i + 2]), n = v(S[6 * i + 3], S[6 * i + 4], S[6 * i + 5]); if (dot(n, n) < .1f) continue; n = norm(n); uint32_t s = 2654435761u * (i + 1) | 1; for (int k = 0; k < 4; k++) rn(&s); if (i < nC) { float near_[2] = {0, 0}; int tiny[2] = {0, 0}; for (int e = 0; e < 2; e++) { V m = e ? mul(n, -1) : n, q = add(p, mul(m, 8e-4f)); for (int k = 0; k < 14; k++) { float a = 6.28318f * rf(&s), r = rf(&s) * .92f, w = sqrtf(r), t = .20f; V d = basis(m, w * cosf(a), w * sinf(a), sqrtf(1 - r)); if (hit(q, d, &t, 0, 0) >= 0) { near_[e] += 1 - t / .2f; if (t < .012f) tiny[e]++; } } } if (near_[0] > near_[1] * 1.25f + 2.2f) { n = mul(n, -1); tiny[0] = tiny[1]; } if (tiny[0] > 9) { O[12 * i] = -1; continue; }
      // a corner modelled inside out sees nothing at all: turn it round
      float L2[2]; for (int e = 0; e < 2; e++) { V m = e ? mul(n, -1) : n, q = add(p, mul(m, 8e-4f)); Quad o; memset(&o, 0, sizeof o); float tt = 0; for (int b = 0; b < nB; b++) { V d = sub(B[b].p, q); float d2 = dot(d, d), nl = dot(m, d) / sqrtf(d2); if (nl > 0) tt += nl / (d2 + .0008f) * (B[b].c.x + B[b].c.y); cdf[b] = tt; } for (int k = 0; k < 8; k++) gather(q, m, 0, maxd, &s, &o, cdf, tt); L2[e] = 0; for (int g = 0; g < 4; g++) L2[e] += o.g[g].x + o.g[g].y + o.g[g].z; } if (L2[0] < .04f * L2[1]) n = mul(n, -1); } p = add(p, mul(n, 8e-4f)); float tot = 0; for (int b = 0; b < nB; b++) { V d = sub(B[b].p, p); float d2 = dot(d, d), nl = dot(n, d) / sqrtf(d2); if (nl > 0) tot += nl / (d2 + .0008f) * (B[b].c.x + B[b].c.y); cdf[b] = tot; } Quad o; memset(&o, 0, sizeof o); for (int k = 0; k < spp; k++) gather(p, n, 0, maxd, &s, &o, cdf, tot); for (int g = 0; g < 4; g++) { O[12 * i + 3 * g] = o.g[g].x / spp; O[12 * i + 3 * g + 1] = o.g[g].y / spp; O[12 * i + 3 * g + 2] = o.g[g].z / spp; }
#pragma omp atomic
      done++; if (!(done & 262143)) fprintf(stderr, "%ld %.0fs\n", done, omp_get_wtime() - t0); }
#pragma omp for schedule(dynamic, 8)
    for (int i = 0; i < nP; i++) { V p = v(P[3 * i], P[3 * i + 1], P[3 * i + 2]); uint32_t s = 7919u * (i + 77) | 1; for (int k = 0; k < 4; k++) rn(&s); float *q = O + 12L * nS + 48L * i; int M = ps;
      // six faces of a cube, each lit as a surface would be, folded into average and lean
      static const float F[6][3] = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}}; for (int k = 0; k < 6; k++) { V n = v(F[k][0], F[k][1], F[k][2]); float tot = 0; for (int b = 0; b < nB; b++) { V d = sub(B[b].p, p); float d2 = dot(d, d), nl = dot(n, d) / sqrtf(d2); if (nl > 0) tot += nl / (d2 + .0008f) * (B[b].c.x + B[b].c.y); cdf[b] = tot; } Quad o; memset(&o, 0, sizeof o); for (int m = 0; m < M; m++) gather(p, n, 0, maxd, &s, &o, cdf, tot); for (int g = 0; g < 4; g++) for (int j = 0; j < 3; j++) { float e = (&o.g[g].x)[j] / M; q[g * 12 + j] += e / 6; q[g * 12 + 3 + (k / 2) * 3 + j] += (k & 1 ? -e : e) / 2; } } }
  }
  f = fopen(a[2], "wb"); fwrite(O, 4, (size_t)nS * 12 + (size_t)nP * 48, f); fclose(f); fprintf(stderr, "done %.0fs\n", omp_get_wtime() - t0); return 0;
}
