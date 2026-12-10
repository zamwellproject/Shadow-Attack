/* Lightweight asset loader with caching and sprite-sheet frame drawing.
   Sprite sheet convention: fixed-size cells, animations described in
   src/js/data/characters.js. */
(function (global) {
  "use strict";
  class AssetManager {
    constructor() {
      this.images = new Map();
      this.pending = new Map();
    }
    image(path) {
      if (!path) return Promise.reject(new Error("Asset path is required."));
      if (this.images.has(path)) return Promise.resolve(this.images.get(path));
      if (this.pending.has(path)) return this.pending.get(path);
      const task = new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          this.images.set(path, img);
          this.pending.delete(path);
          resolve(img);
        };
        img.onerror = () => {
          this.pending.delete(path);
          reject(new Error("Failed to load asset: " + path));
        };
        img.src = path;
      });
      this.pending.set(path, task);
      return task;
    }
    async drawFrame(ctx, path, options) {
      const img = await this.image(path);
      const o = Object.assign({
        sx: 0, sy: 0, sw: img.width, sh: img.height,
        dx: 0, dy: 0, dw: img.width, dh: img.height
      }, options || {});
      ctx.drawImage(img, o.sx, o.sy, o.sw, o.sh, o.dx, o.dy, o.dw, o.dh);
    }
    clear() {
      this.images.clear();
      this.pending.clear();
    }
  }
  global.SHADOW_ASSETS = global.SHADOW_ASSETS || new AssetManager();
})(window);
