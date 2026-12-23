import * as THREE from "three";

/**
 * Procedural CanvasTextures harmonized with landing.md v3.2
 * (Warm Cream #FAF8F5, Postal Red #FF3B30, Sunshine #FFD43B, Sky Pop #38BDF8, Ink #18181B).
 * 100% self-contained (zero external image/font fetches — Intranet-safe).
 */

/**
 * Red main facade sign:
 * "สำนักงานไปรษณีย์เขต 6" / "REGIONAL POSTAL BUREAU (REGION 6)"
 */
export function createMainSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Vibrant landing.md brand-postal red (#FF3B30 -> #E53228)
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#FF3B30");
    grad.addColorStop(1, "#E53228");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle crisp warm-white inner border
    ctx.strokeStyle = "rgba(255,253,248,0.38)";
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

    // Main Thai title (Prompt stack)
    ctx.fillStyle = "#FFFDF8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(24,24,27,0.22)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 3;
    ctx.font =
      '800 84px "Prompt", "IBM Plex Sans Thai", "Leelawadee UI", "Sarabun", sans-serif';
    ctx.fillText("สำนักงานไปรษณีย์เขต 6", canvas.width / 2, 146);

    // Sunshine yellow accent divider (#FFD43B)
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#FFD43B";
    ctx.fillRect(canvas.width / 2 - 150, 208, 300, 6);

    // English subtitle
    ctx.shadowColor = "rgba(24,24,27,0.18)";
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = "rgba(255,253,248,0.95)";
    ctx.font =
      '700 34px "Inter", "IBM Plex Sans Thai", -apple-system, sans-serif';
    ctx.fillText("REGIONAL POSTAL BUREAU (REGION 6)", canvas.width / 2, 266);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Top warm-cream recessed panel with Thailand Post winged-envelope emblem
 */
export function createLogoPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // landing.md warm cream shell (#FFFDF8)
    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft top architectural recess shadow
    ctx.fillStyle = "rgba(24,24,27,0.06)";
    ctx.fillRect(0, 0, canvas.width, 14);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 6;

    // Postal Red upper wing (#FF3B30)
    ctx.fillStyle = "#FF3B30";
    ctx.beginPath();
    ctx.moveTo(cx - 115, cy - 34);
    ctx.lineTo(cx + 88, cy - 34);
    ctx.lineTo(cx + 58, cy - 12);
    ctx.lineTo(cx - 88, cy - 12);
    ctx.closePath();
    ctx.fill();

    // Postal Royal Blue / Sky wing (#2563EB)
    ctx.fillStyle = "#2563EB";
    ctx.beginPath();
    ctx.moveTo(cx - 72, cy - 6);
    ctx.lineTo(cx + 106, cy - 6);
    ctx.lineTo(cx + 76, cy + 16);
    ctx.lineTo(cx - 46, cy + 16);
    ctx.closePath();
    ctx.fill();

    // Lower Postal Red tail (#FF3B30)
    ctx.fillStyle = "#FF3B30";
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy + 22);
    ctx.lineTo(cx + 68, cy + 22);
    ctx.lineTo(cx + 42, cy + 40);
    ctx.lineTo(cx - 12, cy + 40);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Thai National Flag (ธงไตรรงค์) tuned to landing.md crisp postal palette
 */
export function createThaiFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 342;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const h = canvas.height;
    const unit = h / 6;

    ctx.fillStyle = "#FF3B30"; // Postal Red
    ctx.fillRect(0, 0, canvas.width, unit);

    ctx.fillStyle = "#FFFDF8"; // Warm Paper White
    ctx.fillRect(0, unit, canvas.width, unit);

    ctx.fillStyle = "#253B80"; // Rich Royal Navy
    ctx.fillRect(0, unit * 2, canvas.width, unit * 2);

    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(0, unit * 4, canvas.width, unit);

    ctx.fillStyle = "#FF3B30";
    ctx.fillRect(0, unit * 5, canvas.width, unit);

    // Tactile ink outline trim
    ctx.strokeStyle = "rgba(24,24,27,0.28)";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm Cream Paper sunlit courtyard plaza (#FAF8F5 / #EFE9DD) with crisp white parking stripes
 */
export function createCourtyardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Warm sunlit cream-stone gradient matching landing.md #FAF8F5 canvas
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#E8E1D5");
    grad.addColorStop(0.45, "#EFE9DE");
    grad.addColorStop(1, "#F7F3EA");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft editorial warm tile grid lines
    ctx.strokeStyle = "rgba(24, 24, 27, 0.065)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= canvas.width; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Crisp white painted parking bay markings
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 7;

    // Horizontal apron line in front of building
    ctx.beginPath();
    ctx.moveTo(76, 560);
    ctx.lineTo(948, 560);
    ctx.stroke();

    // Left & right parking bay dividers
    const parkingXs = [150, 235, 320, 405, 619, 704, 789, 874];
    for (const px of parkingXs) {
      ctx.beginPath();
      ctx.moveTo(px, 435);
      ctx.lineTo(px, 560);
      ctx.stroke();
    }

    // Center entrance approach lane lines
    ctx.beginPath();
    ctx.moveTo(435, 560);
    ctx.lineTo(435, 790);
    ctx.moveTo(589, 560);
    ctx.lineTo(589, 790);
    ctx.stroke();

    // Subtle sunshine crosswalk bars at entrance approach
    ctx.fillStyle = "rgba(255, 212, 59, 0.45)";
    for (let cx = 456; cx <= 556; cx += 24) {
      ctx.fillRect(cx, 578, 12, 34);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
