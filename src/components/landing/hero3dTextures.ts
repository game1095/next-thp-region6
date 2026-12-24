import * as THREE from "three";

/**
 * High-DPI Procedural CanvasTextures harmonized with landing.md v3.2
 * (Warm Cream #FAF8F5, Postal Red #FF3B30, Sunshine #FFD43B, Sky Pop #38BDF8, Ink #18181B).
 * 100% self-contained (zero external image/font fetches — Intranet-safe).
 */

/**
 * Crisp 2K Red main facade sign:
 * "สำนักงานไปรษณีย์เขต 6" / "REGIONAL POSTAL BUREAU (REGION 6)"
 */
export function createMainSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 768;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Rich Thailand Post crimson gradient with subtle top specular warmth
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#FF4136");
    grad.addColorStop(0.55, "#F03227");
    grad.addColorStop(1, "#D9261C");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft diagonal glass-like highlight sheen across top-left
    const sheen = ctx.createLinearGradient(0, 0, canvas.width * 0.65, canvas.height * 0.65);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.03)");
    sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Crisp warm-cream double architectural border
    ctx.strokeStyle = "rgba(255,253,248,0.45)";
    ctx.lineWidth = 12;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    // Main Thai title (razor-sharp 2x typography)
    ctx.fillStyle = "#FFFDF8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(24,24,27,0.28)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 6;
    ctx.font =
      '800 172px "Prompt", "IBM Plex Sans Thai", "Leelawadee UI", "Sarabun", sans-serif';
    ctx.fillText("สำนักงานไปรษณีย์เขต 6", canvas.width / 2, 294);

    // Sunshine yellow accent divider (#FFD43B)
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#FFD43B";
    ctx.fillRect(canvas.width / 2 - 310, 422, 620, 12);

    // English subtitle
    ctx.shadowColor = "rgba(24,24,27,0.22)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "rgba(255,253,248,0.96)";
    ctx.font =
      '700 68px "Inter", "IBM Plex Sans Thai", -apple-system, sans-serif';
    ctx.fillText("REGIONAL POSTAL BUREAU (REGION 6)", canvas.width / 2, 536);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp 2x top warm-cream recessed panel with Thailand Post winged-envelope emblem
 */
export function createLogoPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 440;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#F8F3EA");
    grad.addColorStop(0.18, "#FFFDF8");
    grad.addColorStop(1, "#FAF6EE");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft top architectural recess shadow
    ctx.fillStyle = "rgba(24,24,27,0.06)";
    ctx.fillRect(0, 0, canvas.width, 22);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 12;

    // Postal Red upper wing (#FF3B30)
    ctx.fillStyle = "#FF3B30";
    ctx.beginPath();
    ctx.moveTo(cx - 236, cy - 70);
    ctx.lineTo(cx + 182, cy - 70);
    ctx.lineTo(cx + 120, cy - 24);
    ctx.lineTo(cx - 180, cy - 24);
    ctx.closePath();
    ctx.fill();

    // Postal Royal Blue wing (#2563EB)
    ctx.fillStyle = "#2563EB";
    ctx.beginPath();
    ctx.moveTo(cx - 148, cy - 12);
    ctx.lineTo(cx + 216, cy - 12);
    ctx.lineTo(cx + 154, cy + 34);
    ctx.lineTo(cx - 94, cy + 34);
    ctx.closePath();
    ctx.fill();

    // Lower Postal Red tail (#FF3B30)
    ctx.fillStyle = "#FF3B30";
    ctx.beginPath();
    ctx.moveTo(cx - 66, cy + 46);
    ctx.lineTo(cx + 140, cy + 46);
    ctx.lineTo(cx + 86, cy + 84);
    ctx.lineTo(cx - 24, cy + 84);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Thai National Flag (ธงไตรรงค์) tuned to vibrant fabric contrast
 */
export function createThaiFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const h = canvas.height;
    const unit = h / 6;

    ctx.fillStyle = "#EF2D24"; // Vibrant Red
    ctx.fillRect(0, 0, canvas.width, unit);

    ctx.fillStyle = "#FFFDF8"; // Warm White
    ctx.fillRect(0, unit, canvas.width, unit);

    ctx.fillStyle = "#1E3A8A"; // Deep Royal Navy
    ctx.fillRect(0, unit * 2, canvas.width, unit * 2);

    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(0, unit * 4, canvas.width, unit);

    ctx.fillStyle = "#EF2D24";
    ctx.fillRect(0, unit * 5, canvas.width, unit);

    // Subtle fabric border sheen
    ctx.strokeStyle = "rgba(24,24,27,0.16)";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm Sunlit Stone Courtyard Plaza with crisp parking bays, entrance approach runner & crosswalk
 */
export function createCourtyardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Warm sunlit travertine-cream courtyard gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#E7DFD2");
    grad.addColorStop(0.45, "#EFE8DB");
    grad.addColorStop(1, "#F8F4EC");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Warm stone paver lines
    ctx.strokeStyle = "rgba(120, 108, 92, 0.09)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= canvas.width; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 96) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Subtle warmer central approach carpet leading toward entrance steps
    ctx.fillStyle = "rgba(255, 253, 248, 0.55)";
    ctx.fillRect(438, 460, 148, 360);

    // Crisp white painted parking bay markings
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 6;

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
    ctx.moveTo(436, 560);
    ctx.lineTo(436, 820);
    ctx.moveTo(588, 560);
    ctx.lineTo(588, 820);
    ctx.stroke();

    // Clean sunshine crosswalk bars at entrance approach
    ctx.fillStyle = "rgba(255, 212, 59, 0.58)";
    for (let cx = 456; cx <= 556; cx += 24) {
      ctx.fillRect(cx, 578, 12, 36);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}
