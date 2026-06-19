// Group confirmed duplicate pairs into clusters using a union-find
// (disjoint-set) structure with path compression and union by rank. Duplicate
// relationships are treated as transitive: if A~B and B~C then A, B and C all
// belong to the same cluster.

class UnionFind {
  constructor(n) {
    this.parent = new Array(n);
    this.rank = new Array(n).fill(0);
    for (let i = 0; i < n; i++) this.parent[i] = i;
  }

  find(x) {
    let root = x;
    while (this.parent[root] !== root) root = this.parent[root];
    // path compression
    while (this.parent[x] !== root) {
      const next = this.parent[x];
      this.parent[x] = root;
      x = next;
    }
    return root;
  }

  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;
    if (this.rank[ra] < this.rank[rb]) {
      this.parent[ra] = rb;
    } else if (this.rank[ra] > this.rank[rb]) {
      this.parent[rb] = ra;
    } else {
      this.parent[rb] = ra;
      this.rank[ra]++;
    }
  }
}

/**
 * Build clusters from duplicate pairs.
 * @param {number} n total number of items (indices 0..n-1)
 * @param {Array<[number, number]>} pairs confirmed duplicate index pairs
 * @returns {number[][]} array of clusters, each a sorted array of indices
 */
export function clusterPairs(n, pairs) {
  const uf = new UnionFind(n);
  for (const [a, b] of pairs) uf.union(a, b);

  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const root = uf.find(i);
    let g = groups.get(root);
    if (!g) {
      g = [];
      groups.set(root, g);
    }
    g.push(i);
  }
  return [...groups.values()].map((g) => g.sort((a, b) => a - b));
}
