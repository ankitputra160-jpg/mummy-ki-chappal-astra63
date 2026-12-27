import * as THREE from 'three';

/**
 * Procedural PBR Texture & Sculpted Geometry Factory
 * Generates crisp albedo, roughness, and bump maps plus reusable sculpted geometries
 * (zero external assets, zero 404s, 100% original).
 */
export const AssetFactory = {
  createMarblePBR() {
    const size = 512;
    const colC = document.createElement('canvas');
    const rghC = document.createElement('canvas');
    colC.width = rghC.width = size;
    colC.height = rghC.height = size;

    const cCtx = colC.getContext('2d');
    const rCtx = rghC.getContext('2d');

    // Warm sand-ivory marble base (avoids HDR white blowout under bloom)
    cCtx.fillStyle = '#ddd0bc';
    cCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#484848'; // satin-glossy roughness (~0.28)
    rCtx.fillRect(0, 0, size, size);

    // Organic marble veins
    for (let i = 0; i < 24; i++) {
      cCtx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.48)' : 'rgba(176,152,126,0.22)';
      cCtx.lineWidth = 1.5 + (i % 3);
      cCtx.beginPath();
      let x = (i * 89) % size;
      let y = (i * 53) % size;
      cCtx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += Math.sin(i * 1.7 + s) * 42;
        y += 38;
        cCtx.lineTo(x, y);
      }
      cCtx.stroke();
    }

    // Tile grout lines (rougher matte grout)
    const step = 128;
    cCtx.strokeStyle = 'rgba(128, 104, 82, 0.36)';
    cCtx.lineWidth = 4;
    rCtx.strokeStyle = '#d8d8d8';
    rCtx.lineWidth = 5;
    for (let i = 0; i <= size; i += step) {
      cCtx.beginPath(); cCtx.moveTo(i, 0); cCtx.lineTo(i, size); cCtx.stroke();
      cCtx.beginPath(); cCtx.moveTo(0, i); cCtx.lineTo(size, i); cCtx.stroke();
      rCtx.beginPath(); rCtx.moveTo(i, 0); rCtx.lineTo(i, size); rCtx.stroke();
      rCtx.beginPath(); rCtx.moveTo(0, i); rCtx.lineTo(size, i); rCtx.stroke();
    }

    const map = new THREE.CanvasTexture(colC);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(6, 6);
    map.colorSpace = THREE.SRGBColorSpace;

    const roughnessMap = new THREE.CanvasTexture(rghC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(6, 6);

    return { map, roughnessMap };
  },

  createDesiRugPBR() {
    const w = 512;
    const h = 384;
    const c = document.createElement('canvas');
    const b = document.createElement('canvas');
    c.width = b.width = w;
    c.height = b.height = h;
    const ctx = c.getContext('2d');
    const bCtx = b.getContext('2d');

    // Deep Mughal crimson base
    const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 280);
    grad.addColorStop(0, '#9e1b32');
    grad.addColorStop(1, '#6d0f22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    // Woven horizontal thread texture for bump & richness
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, w, 1);
      bCtx.fillStyle = y % 6 === 0 ? '#9c9c9c' : '#646464';
      bCtx.fillRect(0, y, w, 1);
    }

    // Ornate golden & saffron borders
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 14;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    ctx.strokeStyle = '#f77f00';
    ctx.lineWidth = 5;
    ctx.strokeRect(30, 30, w - 60, h - 60);

    // Corner paisley/lotus motifs
    const corners = [[52, 52], [w - 52, 52], [52, h - 52], [w - 52, h - 52]];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Center embroidered mandala medallion
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = '#4f0918';
    ctx.beginPath();
    ctx.moveTo(0, -112);
    ctx.lineTo(156, 0);
    ctx.lineTo(0, 112);
    ctx.lineTo(-156, 0);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#00f5d4';
    ctx.stroke();

    // Inner petals
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#ff9f1c';
      ctx.beginPath();
      ctx.ellipse(0, -48, 10, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.restore();

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(b);
    return { map, bumpMap };
  },

  createWoodTexture(base = '#7a4424', grain = '#4b2610') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = grain;
      ctx.globalAlpha = 0.18 + (i % 4) * 0.06;
      ctx.lineWidth = 1.5 + (i % 3);
      ctx.beginPath();
      const y = (i * 7.2) % 256;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  createFabricTexture(base = '#d97724', accent = '#b55612') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = accent;
    for (let y = 0; y < 256; y += 6) {
      for (let x = (y % 12 === 0 ? 0 : 3); x < 256; x += 6) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  createWallTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#dfc7b3');
    g.addColorStop(0.72, '#cfaf95');
    g.addColorStop(0.73, '#9a6e4c'); // wainscoting trim
    g.addColorStop(1, '#b68d6d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  createFamilyPhotoTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fef6e4';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(14, 14, 228, 134);
    // Cute stylized family silhouettes
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(82, 74, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(64, 96, 36, 52);
    ctx.fillStyle = '#1d3557';
    ctx.beginPath(); ctx.arc(174, 70, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(154, 94, 40, 54);
    ctx.fillStyle = '#00a8e8';
    ctx.beginPath(); ctx.arc(128, 92, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(114, 110, 28, 38);
    ctx.fillStyle = '#2b1d3a';
    ctx.font = 'bold 14px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FAMILY PORTRAIT', 128, 174);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  /**
   * Sculpted Metallic Indian Steel Thali via LatheGeometry
   */
  createSteelThaliGeometry() {
    const pts = [
      new THREE.Vector2(0.001, -0.02),
      new THREE.Vector2(0.28, -0.02),
      new THREE.Vector2(0.36, 0.04),
      new THREE.Vector2(0.42, 0.06),
      new THREE.Vector2(0.43, 0.08),
      new THREE.Vector2(0.35, 0.065),
      new THREE.Vector2(0.27, 0.005),
      new THREE.Vector2(0.001, 0.005),
    ];
    const geo = new THREE.LatheGeometry(pts, 24);
    geo.rotateX(Math.PI / 2); // face forward as a handheld shield/plate
    return geo;
  },

  /**
   * Sculpted curved Hawai Chappal Sole Geometry (ExtrudeGeometry + Bevel)
   */
  createChappalSoleGeometry() {
    const shape = new THREE.Shape();
    // Contoured kidney-bean sandal footprint centered near (0,0)
    shape.moveTo(-0.16, -0.44);
    shape.bezierCurveTo(-0.26, -0.25, -0.24, 0.05, -0.26, 0.25);
    shape.bezierCurveTo(-0.27, 0.44, -0.06, 0.50, 0.08, 0.47);
    shape.bezierCurveTo(0.24, 0.43, 0.26, 0.20, 0.22, 0.02);
    shape.bezierCurveTo(0.19, -0.16, 0.22, -0.36, 0.14, -0.44);
    shape.bezierCurveTo(0.05, -0.50, -0.08, -0.49, -0.16, -0.44);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
      curveSegments: 18,
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    return geo;
  },

  /**
   * Sculpted arched Y-Strap Geometry (TubeGeometry)
   */
  createChappalStrapGeometries() {
    const curveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.03, -0.26),
      new THREE.Vector3(-0.04, 0.17, -0.08),
      new THREE.Vector3(-0.18, 0.06, 0.14),
    ]);
    const curveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.03, -0.26),
      new THREE.Vector3(0.08, 0.17, -0.08),
      new THREE.Vector3(0.17, 0.06, 0.14),
    ]);
    return [
      new THREE.TubeGeometry(curveL, 14, 0.034, 8, false),
      new THREE.TubeGeometry(curveR, 14, 0.034, 8, false),
    ];
  },

  /**
   * Sculpted Turned-Wood Belan (Rolling Pin) via LatheGeometry
   */
  createBelanGeometry() {
    const pts = [
      new THREE.Vector2(0.001, -0.68),
      new THREE.Vector2(0.055, -0.66),
      new THREE.Vector2(0.068, -0.56),
      new THREE.Vector2(0.052, -0.46),
      new THREE.Vector2(0.135, -0.41),
      new THREE.Vector2(0.155, -0.20),
      new THREE.Vector2(0.160, 0.0),
      new THREE.Vector2(0.155, 0.20),
      new THREE.Vector2(0.135, 0.41),
      new THREE.Vector2(0.052, 0.46),
      new THREE.Vector2(0.068, 0.56),
      new THREE.Vector2(0.055, 0.66),
      new THREE.Vector2(0.001, 0.68),
    ];
    const geo = new THREE.LatheGeometry(pts, 20);
    geo.rotateZ(Math.PI / 2);
    return geo;
  },

  /**
   * Sculpted 3-Tier Steel Tiffin via LatheGeometry
   */
  createTiffinBodyGeometry() {
    const pts = [
      new THREE.Vector2(0.001, -0.34),
      new THREE.Vector2(0.30, -0.34),
      new THREE.Vector2(0.31, -0.14),
      new THREE.Vector2(0.28, -0.12), // tier seam 1
      new THREE.Vector2(0.31, -0.10),
      new THREE.Vector2(0.31, 0.09),
      new THREE.Vector2(0.28, 0.11), // tier seam 2
      new THREE.Vector2(0.31, 0.13),
      new THREE.Vector2(0.31, 0.30),
      new THREE.Vector2(0.33, 0.32), // lid lip
      new THREE.Vector2(0.29, 0.36),
      new THREE.Vector2(0.001, 0.37),
    ];
    return new THREE.LatheGeometry(pts, 24);
  },
};
