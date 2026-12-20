// A folder in memory, with the parts of the File System Access API the session uses.
let clock = 1;
const notFound = () => Object.assign(new Error('not found'), { name: 'NotFoundError' });
class FileH {
  kind = 'file';
  constructor(name) { this.name = name; this.data = new File([], name, { lastModified: clock++ }); }
  async getFile() { return this.data; }
  async createWritable() {
    const parts = [];
    return { write: async (d) => { parts.push(d); }, close: async () => { this.data = new File(parts, this.name, { lastModified: clock++ }); }, abort: async () => {} };
  }
}
export class DirH {
  kind = 'directory';
  constructor(name) { this.name = name; this.kids = new Map(); }
  async getFileHandle(n, { create = false } = {}) {
    let h = this.kids.get(n);
    if (!h) { if (!create) throw notFound(); h = new FileH(n); this.kids.set(n, h); }
    return h;
  }
  async getDirectoryHandle(n, { create = false } = {}) {
    let h = this.kids.get(n);
    if (!h) { if (!create) throw notFound(); h = new DirH(n); this.kids.set(n, h); }
    return h;
  }
  async removeEntry(n) { if (!this.kids.delete(n)) throw notFound(); }
  async *entries() { yield* this.kids.entries(); }
}
