export interface ObjectPoolOptions<T> {
  create: () => T;
  reset?: (item: T) => void;
  onRelease?: (item: T) => void;
  dispose?: (item: T) => void;
  maxSize?: number;
}

/**
 * Reusable generic object pool to avoid runtime allocations and GC spikes
 * for particles, shockwaves, projectiles, and floating combat labels.
 */
export class ObjectPool<T> {
  private readonly pool: T[] = [];
  private readonly active = new Set<T>();
  private readonly options: ObjectPoolOptions<T>;

  constructor(options: ObjectPoolOptions<T>) {
    this.options = options;
  }

  get activeCount(): number {
    return this.active.size;
  }

  get pooledCount(): number {
    return this.pool.length;
  }

  prewarm(count: number): void {
    const max = this.options.maxSize ?? Infinity;
    const target = Math.min(count, max);
    while (this.pool.length < target) {
      const item = this.options.create();
      this.options.onRelease?.(item);
      this.pool.push(item);
    }
  }

  acquire(): T {
    const item = this.pool.length > 0 ? this.pool.pop()! : this.options.create();
    this.options.reset?.(item);
    this.active.add(item);
    return item;
  }

  release(item: T): void {
    if (!this.active.delete(item)) return;
    this.options.onRelease?.(item);
    const max = this.options.maxSize ?? Infinity;
    if (this.pool.length < max) {
      this.pool.push(item);
    } else {
      this.options.dispose?.(item);
    }
  }

  releaseAll(): void {
    for (const item of Array.from(this.active)) {
      this.release(item);
    }
  }

  forEachActive(fn: (item: T) => void): void {
    for (const item of Array.from(this.active)) {
      fn(item);
    }
  }

  dispose(): void {
    this.releaseAll();
    if (this.options.dispose) {
      for (const item of this.pool) {
        this.options.dispose(item);
      }
    }
    this.pool.length = 0;
  }
}
