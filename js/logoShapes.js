import * as THREE from '../vendor/three.module.js';
/**
 * Exact 2D vector shape of the STN Trident + Central Serif 'T' + Bolster & Tang.
 * Normalized to outer logo radius = 1.0, scaled by `scale`.
 */
export function createStnTridentShape(scale = 1) {
    const s = scale;
    const shape = new THREE.Shape();
    // Start at bottom-left of lower handle tang (flush with outer bezel edge)
    shape.moveTo(-0.048 * s, -0.985 * s);
    shape.lineTo(0.048 * s, -0.985 * s);
    shape.lineTo(0.048 * s, -0.752 * s);
    // Right bolster with subtle rounded bottom corner
    shape.lineTo(0.114 * s, -0.752 * s);
    shape.quadraticCurveTo(0.138 * s, -0.752 * s, 0.138 * s, -0.728 * s);
    shape.lineTo(0.138 * s, -0.624 * s);
    // Right crossbar underside & subtle flared base corner
    shape.lineTo(0.706 * s, -0.624 * s);
    shape.lineTo(0.674 * s, -0.544 * s);
    // Right outer prong shaft up to barbed harpoon tip
    shape.lineTo(0.674 * s, 0.376 * s);
    shape.lineTo(0.760 * s, 0.302 * s); // sharp outer barb tip
    shape.quadraticCurveTo(0.692 * s, 0.525 * s, 0.594 * s, 0.772 * s); // swept spear blade to needle apex
    // Inner vertical edge of right prong down to crossbar
    shape.lineTo(0.594 * s, -0.544 * s);
    shape.lineTo(0.044 * s, -0.544 * s);
    // Central 'T' vertical stem & right hanging bracketed serif
    shape.lineTo(0.044 * s, 0.442 * s);
    shape.lineTo(0.214 * s, 0.442 * s);
    shape.quadraticCurveTo(0.262 * s, 0.442 * s, 0.284 * s, 0.370 * s);
    shape.lineTo(0.284 * s, 0.506 * s);
    // Top edge of 'T' & left hanging bracketed serif
    shape.lineTo(-0.284 * s, 0.506 * s);
    shape.lineTo(-0.284 * s, 0.370 * s);
    shape.quadraticCurveTo(-0.262 * s, 0.442 * s, -0.214 * s, 0.442 * s);
    shape.lineTo(-0.044 * s, 0.442 * s);
    // Central 'T' left stem down to left crossbar
    shape.lineTo(-0.044 * s, -0.544 * s);
    shape.lineTo(-0.594 * s, -0.544 * s);
    // Left outer prong inner edge up to needle apex
    shape.lineTo(-0.594 * s, 0.772 * s);
    shape.quadraticCurveTo(-0.692 * s, 0.525 * s, -0.760 * s, 0.302 * s); // swept blade to outer barb
    shape.lineTo(-0.674 * s, 0.376 * s);
    // Left outer prong shaft down to flared corner & bolster
    shape.lineTo(-0.674 * s, -0.544 * s);
    shape.lineTo(-0.706 * s, -0.624 * s);
    shape.lineTo(-0.138 * s, -0.624 * s);
    shape.lineTo(-0.138 * s, -0.728 * s);
    shape.quadraticCurveTo(-0.138 * s, -0.752 * s, -0.114 * s, -0.752 * s);
    shape.lineTo(-0.048 * s, -0.752 * s);
    shape.closePath();
    return shape;
}
/**
 * Classical serif letter 'S' positioned in the left trident bay.
 * Constructed via a high-precision variable-width calligraphic spine with crisp serif terminals,
 * guaranteeing smooth curves and zero bevel self-intersections.
 */
export function createStnLetterSShape(scale = 1) {
    const s = scale;
    // Smooth S-curve centerline matching the classical serif proportions of the STN logo
    const spinePoints = [
        new THREE.Vector2(-0.228 * s, 0.205 * s), // top-right terminal
        new THREE.Vector2(-0.295 * s, 0.264 * s), // upper arch right
        new THREE.Vector2(-0.398 * s, 0.266 * s), // upper crown
        new THREE.Vector2(-0.492 * s, 0.195 * s), // upper-left shoulder
        new THREE.Vector2(-0.502 * s, 0.088 * s), // upper-left inflection
        new THREE.Vector2(-0.412 * s, 0.005 * s), // diagonal waist upper
        new THREE.Vector2(-0.292 * s, -0.068 * s), // diagonal waist lower
        new THREE.Vector2(-0.206 * s, -0.175 * s), // lower-right belly
        new THREE.Vector2(-0.222 * s, -0.312 * s), // lower-right curve
        new THREE.Vector2(-0.326 * s, -0.402 * s), // lower foot
        new THREE.Vector2(-0.448 * s, -0.396 * s), // lower-left curve
        new THREE.Vector2(-0.518 * s, -0.328 * s), // bottom-left terminal
    ];
    const curve = new THREE.SplineCurve(spinePoints);
    const samples = 84;
    const leftSide = [];
    const rightSide = [];
    for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const p = curve.getPoint(t);
        const tangent = curve.getTangent(t).normalize();
        // Normal pointing to the left of tangent
        const normal = new THREE.Vector2(-tangent.y, tangent.x);
        // Classical calligraphic thick/thin modulation:
        // thinner on horizontal arches (top & bottom), fuller through the central spine & outer cheeks
        const horizontalFactor = Math.abs(tangent.x);
        const endTaper = Math.sin(Math.min(1, t * 7.5) * (Math.PI / 2)) *
            Math.sin(Math.min(1, (1 - t) * 7.5) * (Math.PI / 2));
        const baseHalfW = (0.015 + 0.0145 * (1 - horizontalFactor * 0.52) + 0.006 * Math.sin(t * Math.PI)) * s;
        const halfW = baseHalfW * (0.78 + 0.22 * endTaper);
        leftSide.push(p.clone().addScaledVector(normal, halfW));
        rightSide.push(p.clone().addScaledVector(normal, -halfW));
    }
    // Sculpt classical sharp beak serifs at the top-right (t=0) and bottom-left (t=1) terminals
    const shape = new THREE.Shape();
    // Top-right serif beak: rightSide[0] is outer-top, leftSide[0] is inner-bottom
    const topLeft0 = leftSide[0];
    const topRight0 = rightSide[0];
    const topBeakOuter = new THREE.Vector2(-0.198 * s, 0.222 * s);
    const topBeakTip = new THREE.Vector2(-0.214 * s, 0.148 * s);
    shape.moveTo(topRight0.x, topRight0.y);
    shape.lineTo(topBeakOuter.x, topBeakOuter.y);
    shape.lineTo(topBeakTip.x, topBeakTip.y);
    shape.lineTo(topLeft0.x, topLeft0.y);
    for (let i = 1; i <= samples; i++) {
        shape.lineTo(leftSide[i].x, leftSide[i].y);
    }
    // Bottom-left serif beak: leftSide[samples] is outer-bottom, rightSide[samples] is inner-top
    const botBeakOuter = new THREE.Vector2(-0.546 * s, -0.344 * s);
    const botBeakTip = new THREE.Vector2(-0.526 * s, -0.268 * s);
    shape.lineTo(botBeakOuter.x, botBeakOuter.y);
    shape.lineTo(botBeakTip.x, botBeakTip.y);
    for (let i = samples; i >= 0; i--) {
        shape.lineTo(rightSide[i].x, rightSide[i].y);
    }
    shape.closePath();
    return shape;
}
/**
 * Classical high-contrast serif letter 'N' positioned in the right trident bay.
 * Matches the slender vertical stems, bold diagonal stroke, and crisp bracketed serifs.
 */
export function createStnLetterNShape(scale = 1) {
    const s = scale;
    const shape = new THREE.Shape();
    // Start at bottom-left serif foot
    shape.moveTo(0.132 * s, -0.422 * s);
    shape.lineTo(0.228 * s, -0.422 * s);
    shape.lineTo(0.228 * s, -0.405 * s);
    shape.quadraticCurveTo(0.194 * s, -0.402 * s, 0.192 * s, -0.365 * s);
    // Up inner edge of left stem to underside of diagonal
    shape.lineTo(0.192 * s, 0.148 * s);
    // Down-right along lower edge of bold diagonal to bottom apex
    shape.lineTo(0.464 * s, -0.422 * s);
    shape.lineTo(0.494 * s, -0.422 * s);
    // Up outer edge of right stem to top-right serif
    shape.lineTo(0.494 * s, 0.228 * s);
    shape.quadraticCurveTo(0.496 * s, 0.264 * s, 0.528 * s, 0.268 * s);
    shape.lineTo(0.528 * s, 0.285 * s);
    // Across top-right serif
    shape.lineTo(0.432 * s, 0.285 * s);
    shape.lineTo(0.432 * s, 0.268 * s);
    shape.quadraticCurveTo(0.466 * s, 0.264 * s, 0.468 * s, 0.228 * s);
    // Down inner edge of right stem to upper edge of diagonal
    shape.lineTo(0.468 * s, -0.258 * s);
    // Up-left along upper edge of bold diagonal to top of left stem
    shape.lineTo(0.214 * s, 0.285 * s);
    // Across top-left serif
    shape.lineTo(0.132 * s, 0.285 * s);
    shape.lineTo(0.132 * s, 0.268 * s);
    shape.quadraticCurveTo(0.164 * s, 0.264 * s, 0.166 * s, 0.228 * s);
    // Down outer edge of left stem to bottom-left serif
    shape.lineTo(0.166 * s, -0.365 * s);
    shape.quadraticCurveTo(0.164 * s, -0.402 * s, 0.132 * s, -0.405 * s);
    shape.closePath();
    return shape;
}
