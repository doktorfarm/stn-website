import * as THREE from '../vendor/three.module.js';
function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    return [canvas, ctx];
}
function configureTexture(tex, isColor, maxAnisotropy, repeatX = 1, repeatY = 1) {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX !== 1 || repeatY !== 1) {
        tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
}
/**
 * Anisotropic fine satin brushed metal maps for surgical steel, anodized bezel & brass.
 */
function createBrushedMetalMaps(maxAnisotropy) {
    const size = 512;
    const [bCanvas, bCtx] = makeCanvas(size, size);
    const [rCanvas, rCtx] = makeCanvas(size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#4c4c4c';
    rCtx.fillRect(0, 0, size, size);
    let seed = 2027;
    const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < size; y++) {
        const lum = Math.floor(112 + rand() * 34);
        bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
        bCtx.fillRect(0, y, size, 1);
        const rLum = Math.floor(60 + rand() * 48);
        rCtx.fillStyle = `rgb(${rLum},${rLum},${rLum})`;
        rCtx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 600; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const w = 40 + rand() * 160;
        const alpha = 0.06 + rand() * 0.12;
        bCtx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
        bCtx.fillRect(x, y, w, 1);
    }
    return {
        bump: configureTexture(new THREE.CanvasTexture(bCanvas), false, maxAnisotropy, 2, 2),
        roughness: configureTexture(new THREE.CanvasTexture(rCanvas), false, maxAnisotropy, 2, 2),
    };
}
/**
 * Precision laboratory micrometer knurling bump map for the outer medallion edge.
 */
function createFlutedBumpMap(maxAnisotropy) {
    const size = 512;
    const [canvas, ctx] = makeCanvas(size, size);
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, size, size);
    const ribs = 92;
    const ribW = size / ribs;
    for (let i = 0; i < ribs; i++) {
        const x = i * ribW;
        const grad = ctx.createLinearGradient(x, 0, x + ribW, 0);
        grad.addColorStop(0.0, '#181818');
        grad.addColorStop(0.3, '#d6d6d6');
        grad.addColorStop(0.65, '#f2f2f2');
        grad.addColorStop(1.0, '#181818');
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, ribW, size);
    }
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, size, 72);
    ctx.fillRect(0, size - 72, size, 72);
    return configureTexture(new THREE.CanvasTexture(canvas), false, maxAnisotropy, 3, 1);
}
function createBrassPlaqueTexture(maxAnisotropy) {
    const [canvas, ctx] = makeCanvas(512, 160);
    const grad = ctx.createLinearGradient(0, 0, 512, 160);
    grad.addColorStop(0, '#93a3ff');
    grad.addColorStop(0.5, '#e5eaff');
    grad.addColorStop(1, '#93a3ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);
    // Subtle horizontal brushed brass grain
    for (let y = 0; y < 160; y += 2) {
        ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,14,6,0.06)';
        ctx.fillRect(0, y, 512, 1);
    }
    // Fine engraved hairline frame
    ctx.strokeStyle = 'rgba(10, 38, 48, 0.72)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 488, 136);
    // Engraved crisp dark-brown academic typography
    ctx.fillStyle = '#0f1a3a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 36px "Mona Sans", sans-serif';
    ctx.fillText('STN  ·  GUMed', 256, 62);
    ctx.font = '600 17px "Mona Sans", sans-serif';
    ctx.fillStyle = '#0f1a3a';
    ctx.fillText('PONAD 50 LAT HISTORII  ·  GDAŃSK', 256, 112);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
}
function createPowderCoatMaps(maxAnisotropy) {
    const size = 512;
    const [bCanvas, bCtx] = makeCanvas(size, size);
    const [rCanvas, rCtx] = makeCanvas(size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#707070';
    rCtx.fillRect(0, 0, size, size);
    // Fine industrial satin powder-coat stipple (micro orange-peel texture on Zeiss/Leica cast aluminum)
    let seed = 9187;
    const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 24000; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const rad = 0.8 + rand() * 1.9;
        const bv = Math.floor(96 + rand() * 68);
        bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.48)`;
        bCtx.beginPath();
        bCtx.arc(x, y, rad, 0, Math.PI * 2);
        bCtx.fill();
        const rv = Math.floor(86 + rand() * 58);
        rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.45)`;
        rCtx.fillRect(x, y, rad * 1.4, rad * 1.4);
    }
    return {
        bump: configureTexture(new THREE.CanvasTexture(bCanvas), false, maxAnisotropy, 5, 5),
        roughness: configureTexture(new THREE.CanvasTexture(rCanvas), false, maxAnisotropy, 5, 5),
    };
}
function createVernierScaleTexture(maxAnisotropy) {
    const [canvas, ctx] = makeCanvas(512, 96);
    ctx.fillStyle = '#c8cfd8';
    ctx.fillRect(0, 0, 512, 96);
    // Subtle brushed aluminum grain
    for (let y = 0; y < 96; y += 2) {
        ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,25,32,0.06)';
        ctx.fillRect(0, y, 512, 1);
    }
    // Precision 0..70 mm laser-etched ticks
    ctx.strokeStyle = '#15191f';
    ctx.fillStyle = '#15191f';
    ctx.font = '600 18px "Mona Sans", sans-serif';
    ctx.textAlign = 'center';
    const pad = 26;
    const usable = 512 - pad * 2;
    const totalTicks = 70;
    for (let i = 0; i <= totalTicks; i++) {
        const x = pad + (i / totalTicks) * usable;
        const isMajor = i % 10 === 0;
        const isMid = i % 5 === 0;
        const len = isMajor ? 34 : isMid ? 24 : 15;
        ctx.lineWidth = isMajor ? 2.2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, len);
        ctx.stroke();
        if (isMajor) {
            ctx.fillText(String(i), x, 58);
        }
    }
    ctx.font = '500 13px "Mona Sans", sans-serif';
    ctx.fillStyle = '#333c48';
    ctx.fillText('mm · XY VERNIER · STN GUMed', 256, 82);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
}
function createFocusDialScaleTexture(maxAnisotropy) {
    const [canvas, ctx] = makeCanvas(1024, 128);
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#93a3ff');
    grad.addColorStop(0.5, '#e5eaff');
    grad.addColorStop(1, '#7d8fff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 128);
    // Fine micrometer ticks (50 divisions, 2 µm per division)
    ctx.strokeStyle = '#0f1a3a';
    ctx.fillStyle = '#0f1a3a';
    ctx.font = '600 22px "Mona Sans", sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 50; i++) {
        const x = (i / 50) * 1024;
        const isMajor = i % 5 === 0;
        ctx.lineWidth = isMajor ? 3 : 1.6;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, isMajor ? 48 : 28);
        ctx.stroke();
        if (isMajor) {
            ctx.fillText(String(i), x + 10, 78);
        }
    }
    ctx.font = '600 16px "Mona Sans", sans-serif';
    ctx.fillStyle = '#0f1a3a';
    ctx.fillText('1 DIV = 2 µm  ·  STN FINE FOCUS', 512, 112);
    return configureTexture(new THREE.CanvasTexture(canvas), true, maxAnisotropy, 1, 1);
}
function createObjectiveLabelTexture(magText, specText, bandHex, maxAnisotropy) {
    const [canvas, ctx] = makeCanvas(512, 256);
    // Satin chrome barrel surface
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#cfd7e0');
    grad.addColorStop(0.5, '#e5ebf2');
    grad.addColorStop(1, '#cfd7e0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    // Authentic ISO enamel color band across upper barrel
    ctx.fillStyle = bandHex;
    ctx.fillRect(0, 34, 512, 42);
    // Subtle dark border lines around ISO band
    ctx.fillStyle = 'rgba(15, 20, 28, 0.45)';
    ctx.fillRect(0, 32, 512, 3);
    ctx.fillRect(0, 76, 512, 3);
    // Laser-etched objective optical specifications repeated twice around barrel circumference
    ctx.fillStyle = '#141920';
    ctx.textAlign = 'center';
    for (const cx of [128, 384]) {
        ctx.font = '700 28px "Mona Sans", sans-serif';
        ctx.fillText(magText, cx, 134);
        ctx.font = '600 18px "Mona Sans", sans-serif';
        ctx.fillStyle = '#2d3748';
        ctx.fillText(specText, cx, 174);
        ctx.font = '500 14px "Mona Sans", sans-serif';
        ctx.fillText('STN GUMed · PLAN', cx, 208);
        ctx.fillStyle = '#141920';
    }
    return configureTexture(new THREE.CanvasTexture(canvas), true, maxAnisotropy, 1, 1);
}
// Etykieta preparatu: strona wpisuje na niej wybrane koło naukowe.
function createSlideLabel(maxAnisotropy) {
    const [canvas, ctx] = makeCanvas(768, 520);
    const texture = configureTexture(new THREE.CanvasTexture(canvas), true, maxAnisotropy);
    const write = (text) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 768, 520);
        ctx.fillStyle = '#2b45e6';
        ctx.fillRect(0, 0, 768, 104);
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.font = '700 50px "Mona Sans", sans-serif';
        ctx.fillText('STN GUMed', 40, 55);
        ctx.fillStyle = '#0f1a3a';
        let size = 92, lines;
        do {
            size -= 6;
            ctx.font = `700 ${size}px "Mona Sans", sans-serif`;
            lines = [''];
            for (const w of text.split(' ')) {
                const l = lines.at(-1), n = l ? l + ' ' + w : w;
                if (l && ctx.measureText(n).width > 690)
                    lines.push(w);
                else
                    lines[lines.length - 1] = n;
            }
        } while (size > 34 && (lines.length * size * 1.12 > 370 || lines.some((l) => ctx.measureText(l).width > 690)));
        lines.forEach((l, i) => ctx.fillText(l, 40, 312 + (i - (lines.length - 1) / 2) * size * 1.12));
        texture.needsUpdate = true;
    };
    write('Studenckie Koła Naukowe');
    return { texture, write };
}
export function createTextures(maxAnisotropy) {
    const brushed = createBrushedMetalMaps(maxAnisotropy), powder = createPowderCoatMaps(maxAnisotropy);
    const label = createSlideLabel(maxAnisotropy);
    return {
        brushedBump: brushed.bump, flutedBump: createFlutedBumpMap(maxAnisotropy),
        powderCoatBump: powder.bump, powderCoatRoughness: powder.roughness,
        brassPlaque: createBrassPlaqueTexture(maxAnisotropy),
        vernierScale: createVernierScaleTexture(maxAnisotropy), focusDialScale: createFocusDialScaleTexture(maxAnisotropy),
        slideLabel: label.texture, writeLabel: label.write,
        objectiveLabels: [
            createObjectiveLabelTexture('40× / 0.65', '∞ / 0.17', '#255da8', maxAnisotropy),
            createObjectiveLabelTexture('10× / 0.25', '∞ / 0.17', '#c48625', maxAnisotropy),
            createObjectiveLabelTexture('4× / 0.10', '∞ / —', '#a32a32', maxAnisotropy),
            createObjectiveLabelTexture('100× / 1.25', 'OIL ∞/0.17', '#e5e0d5', maxAnisotropy),
        ],
    };
}
