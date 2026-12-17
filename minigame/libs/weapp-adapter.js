// 轻量微信小游戏 WebGL / Three.js 适配层（零外部依赖，兼容 iOS / Android 微信小游戏）
const mainCanvas = wx.createCanvas();
const sys = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
const pixelRatio = Math.min(sys.pixelRatio || 2, 2);
mainCanvas.width = Math.round(sys.windowWidth * pixelRatio);
mainCanvas.height = Math.round(sys.windowHeight * pixelRatio);

if (!mainCanvas.style) mainCanvas.style = {};
mainCanvas.addEventListener = mainCanvas.addEventListener || (() => {});
mainCanvas.removeEventListener = mainCanvas.removeEventListener || (() => {});

function createOffscreenCanvas() {
  const c = wx.createCanvas();
  if (!c.style) c.style = {};
  c.addEventListener = c.addEventListener || (() => {});
  c.removeEventListener = c.removeEventListener || (() => {});
  return c;
}

const doc = {
  createElement(tag) {
    if (tag === 'canvas') return createOffscreenCanvas();
    if (tag === 'img' || tag === 'image') return wx.createImage();
    return { style: {}, addEventListener() {}, removeEventListener() {} };
  },
  createElementNS(_ns, tag) {
    return this.createElement(tag);
  },
  getElementById() { return null; },
  body: { appendChild() {}, removeChild() {} }
};

const g = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;
g.window = g;
g.self = g;
g.document = doc;
g.devicePixelRatio = pixelRatio;
g.innerWidth = sys.windowWidth;
g.innerHeight = sys.windowHeight;
g.HTMLCanvasElement = mainCanvas.constructor;
g.HTMLImageElement = wx.createImage().constructor;
g.Image = function () { return wx.createImage(); };
g.navigator = g.navigator || { userAgent: 'WeChatMiniGame' };
g.addEventListener = g.addEventListener || (() => {});
g.removeEventListener = g.removeEventListener || (() => {});
if (!g.performance) {
  g.performance = { now: () => Date.now() };
}

export { mainCanvas, sys, pixelRatio, createOffscreenCanvas };
