// Mikroskop STN z pliku stn-calibre-3d (src/engine/stnMicroscopeModel.ts): siedem modułów z wektorami rozsunięcia.
import * as THREE from '../vendor/three.module.js';
import { createStnLetterNShape, createStnLetterSShape, createStnTridentShape, } from './logoShapes.js';
// Wykończenie w kolorach Eventora.
const FINISH = {
    chassisColor: 0xffffff,
    chassisRoughness: 0.42,
    chassisMetalness: 0.05,
    baseColor: 0x1c2857,
    accentBrassColor: 0x93a3ff,
    chromeColor: 0xe5eaff,
    stageColor: 0x0f1a3a,
    crestRingColor: 0x93a3ff,
};
const OPTICAL_Z = 0.28;
function tagModuleRecursive(obj, moduleId) {
    obj.userData.moduleId = moduleId;
    obj.traverse((child) => {
        child.userData.moduleId = moduleId;
    });
}
function createRoundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const hw = w / 2;
    const hh = h / 2;
    s.moveTo(-hw + r, -hh);
    s.lineTo(hw - r, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + r);
    s.lineTo(hw, hh - r);
    s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - r);
    s.lineTo(-hw, -hh + r);
    s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return s;
}
/**
 * Builds an authentic C-Arm compound research microscope spine silhouette in the YZ plane
 * (shape X maps to world Z, shape Y maps to world Y after rotating around Y).
 */
function createCArmProfileShape() {
    const s = new THREE.Shape();
    // Bottom base attachment footprint (z: -0.68 .. -0.22, y: 0.22)
    s.moveTo(-0.68, 0.22);
    s.lineTo(-0.20, 0.22);
    // Inner concave front curve rising smoothly behind the condenser and stage
    s.bezierCurveTo(-0.22, 0.52, -0.34, 0.85, -0.34, 1.24);
    s.bezierCurveTo(-0.34, 1.56, -0.18, 1.78, 0.08, 1.82);
    // Underside of upper optical cantilever supporting the revolving nosepiece at OPTICAL_Z (0.28)
    s.lineTo(0.42, 1.82);
    s.quadraticCurveTo(0.50, 1.82, 0.50, 1.92);
    s.lineTo(0.50, 2.04);
    s.quadraticCurveTo(0.50, 2.12, 0.40, 2.12);
    // Upper flat platform where the binocular head dovetail sits cleanly
    s.lineTo(-0.18, 2.12);
    // Outer sweeping sculptural dorsal arch of the Leica/Zeiss-style C-Arm
    s.bezierCurveTo(-0.56, 2.12, -0.78, 1.74, -0.78, 1.22);
    s.bezierCurveTo(-0.78, 0.72, -0.74, 0.42, -0.68, 0.22);
    s.closePath();
    return s;
}
/**
 * Builds the ergonomic trapezoidal base outline in XZ.
 */
function createBaseFootprintShape() {
    const s = new THREE.Shape();
    // Front rounded optical base (z = +0.76) tapering neatly to wide rear counterweight (z = -0.80)
    s.moveTo(-0.52, 0.72);
    s.quadraticCurveTo(0, 0.82, 0.52, 0.72);
    s.quadraticCurveTo(0.64, 0.68, 0.64, 0.50);
    s.lineTo(0.68, -0.62);
    s.quadraticCurveTo(0.68, -0.80, 0.48, -0.80);
    s.lineTo(-0.48, -0.80);
    s.quadraticCurveTo(-0.68, -0.80, -0.68, -0.62);
    s.lineTo(-0.64, 0.50);
    s.quadraticCurveTo(-0.64, 0.68, -0.52, 0.72);
    s.closePath();
    return s;
}
/**
 * Creates a smooth 3D helical curve for the microscopic DNA specimen on the glass slide.
 */
function createMiniHelixCurve(radius, length, turns, phase) {
    const pts = [];
    const samples = 48;
    for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const x = (t - 0.5) * length;
        const a = t * turns * Math.PI * 2 + phase;
        pts.push(new THREE.Vector3(x, Math.sin(a) * radius, Math.cos(a) * radius));
    }
    return new THREE.CatmullRomCurve3(pts);
}
/**
 * Builds the complete 7-assembly photorealistic STN GUMed Research Compound Microscope.
 */
export function buildStnMicroscopeAssembly(textures, isSoftwareGl) {
    const root = new THREE.Group();
    root.name = 'STNGumedMicroscopeRoot';
    const geometriesToDispose = [];
    const materialsToDispose = [];
    const trackGeo = (g) => {
        geometriesToDispose.push(g);
        return g;
    };
    const trackMat = (m) => {
        materialsToDispose.push(m);
        return m;
    };
    // --- Shared Realistic Industrial & Optical PBR Materials (ZERO emissive glow) ---
    const initPal = FINISH;
    const chassisMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: initPal.chassisColor,
        metalness: initPal.chassisMetalness,
        roughness: initPal.chassisRoughness,
        bumpMap: textures.powderCoatBump,
        bumpScale: 0.0055,
        roughnessMap: textures.powderCoatRoughness,
        clearcoat: 0.18,
        clearcoatRoughness: 0.36,
    }));
    const baseMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: initPal.baseColor,
        metalness: 0.50,
        roughness: 0.44,
        bumpMap: textures.powderCoatBump,
        bumpScale: 0.006,
        roughnessMap: textures.powderCoatRoughness,
        clearcoat: 0.14,
        clearcoatRoughness: 0.40,
    }));
    const stageMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: initPal.stageColor,
        metalness: 0.65,
        roughness: 0.34,
        bumpMap: textures.brushedBump,
        bumpScale: 0.0025,
        anisotropy: 0.5,
    }));
    const brassMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: initPal.accentBrassColor,
        metalness: 0.94,
        roughness: 0.22,
        bumpMap: textures.brushedBump,
        bumpScale: 0.0025,
        anisotropy: 0.65,
    }));
    const knurledBrassMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: initPal.accentBrassColor,
        metalness: 0.92,
        roughness: 0.26,
        bumpMap: textures.flutedBump,
        bumpScale: 0.016,
    }));
    const chromeMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: initPal.chromeColor,
        metalness: 0.96,
        roughness: 0.14,
        bumpMap: textures.brushedBump,
        bumpScale: 0.0018,
        anisotropy: 0.7,
    }));
    const knurledDarkMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: 0x28335a,
        metalness: 0.68,
        roughness: 0.38,
        bumpMap: textures.flutedBump,
        bumpScale: 0.018,
    }));
    const rubberMat = trackMat(new THREE.MeshStandardMaterial({
        color: 0x0f1a3a,
        metalness: 0.02,
        roughness: 0.88,
    }));
    const opticalBaffleMat = trackMat(new THREE.MeshStandardMaterial({
        color: 0x07080a,
        metalness: 0.05,
        roughness: 0.96,
    }));
    // Real multi-coated Anti-Reflective (AR) laboratory optical glass with subtle emerald/violet sheen
    const opticalGlassMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: 0xe6f2ff,
        metalness: 0.0,
        roughness: 0.03,
        transmission: isSoftwareGl ? 0 : 0.93,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 1.0,
        ior: 1.52,
        thickness: 0.16,
        attenuationColor: new THREE.Color(0xc2dcf5),
        attenuationDistance: 3.6,
        iridescence: 0.85,
        iridescenceIOR: 1.38,
        iridescenceThicknessMinimum: 220,
        iridescenceThicknessMaximum: 420,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        depthWrite: false,
    }));
    const slideGlassMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: 0xe4f1fb,
        metalness: 0.02,
        roughness: 0.06,
        transparent: true,
        opacity: 0.44,
        ior: 1.52,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        depthWrite: false,
    }));
    const crestRingMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: initPal.crestRingColor,
        metalness: 0.76,
        roughness: 0.24,
        clearcoat: 0.45,
        clearcoatRoughness: 0.16,
    }));
    const crestNavyMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: 0x0f1a3a,
        metalness: 0.28,
        roughness: 0.36,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
    }));
    const crestSilverMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: 0xf4f7fb,
        metalness: 0.94,
        roughness: 0.14,
        clearcoat: 0.35,
    }));
    const brassPlaqueMat = trackMat(new THREE.MeshPhysicalMaterial({
        map: textures.brassPlaque,
        metalness: 0.86,
        roughness: 0.28,
        clearcoat: 0.3,
    }));
    const slideLabelMat = trackMat(new THREE.MeshStandardMaterial({
        map: textures.slideLabel, emissiveMap: textures.slideLabel, emissive: 0xffffff, emissiveIntensity: 0.3,
        metalness: 0.02,
        roughness: 0.86,
    }));
    const dnaCobaltMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: 0x2b45e6,
        metalness: 0.25,
        roughness: 0.18,
        clearcoat: 0.85,
    }));
    const dnaCrimsonMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.20,
        roughness: 0.20,
        clearcoat: 0.85,
    }));
    // Laser-etched objective barrel sleeves with authentic ISO magnification & color bands
    const objectiveSleeveMats = textures.objectiveLabels.map((tex) => trackMat(new THREE.MeshPhysicalMaterial({
        map: tex,
        metalness: 0.88,
        roughness: 0.18,
        bumpMap: textures.brushedBump,
        bumpScale: 0.0012,
        clearcoat: 0.35,
        clearcoatRoughness: 0.14,
    })));
    const focusDialScaleMat = trackMat(new THREE.MeshPhysicalMaterial({
        map: textures.focusDialScale,
        metalness: 0.90,
        roughness: 0.24,
        bumpMap: textures.brushedBump,
        bumpScale: 0.0015,
    }));
    const vernierScaleMat = trackMat(new THREE.MeshPhysicalMaterial({
        map: textures.vernierScale,
        metalness: 0.84,
        roughness: 0.24,
        clearcoat: 0.25,
    }));
    // Reusable machined stainless hex socket cap screw geometry for micro-mechanical realism
    const hexBoltGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 6));
    const addHexBolt = (parent, x, y, z, rx = 0, ry = 0, rz = 0) => {
        const bolt = new THREE.Mesh(hexBoltGeo, chromeMat);
        bolt.position.set(x, y, z);
        bolt.rotation.set(rx, ry, rz);
        parent.add(bolt);
    };
    // Helper to register each of the 7 explodable modules
    const modules = [];
    const registerModule = (id, basePos, explodeDelta, explodeRot = [0, 0, 0]) => {
        const group = new THREE.Group();
        group.name = `Module_${id}`;
        group.position.set(...basePos);
        root.add(group);
        modules.push({
            id,
            group,
            basePos: new THREE.Vector3(...basePos),
            explodeDelta: new THREE.Vector3(...explodeDelta),
            explodeRot: new THREE.Euler(...explodeRot),
        });
        return group;
    };
    // =========================================================================
    // MODULE 7: Weighted Laboratory Base & Köhler Field Illuminator
    // =========================================================================
    const modBase = registerModule('illuminator-base', [0, 0, 0], [0, -0.38, 0]);
    {
        // 4 rubber isolation feet sitting flush at y = 0
        const footGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.036, 24));
        const footCoords = [
            [-0.48, 0.52],
            [0.48, 0.52],
            [-0.52, -0.64],
            [0.52, -0.64],
        ];
        for (const [fx, fz] of footCoords) {
            const foot = new THREE.Mesh(footGeo, rubberMat);
            foot.position.set(fx, 0.018, fz);
            foot.castShadow = true;
            foot.receiveShadow = true;
            modBase.add(foot);
        }
        // Heavy cast base body (y = 0.036 -> 0.236)
        const baseShape = createBaseFootprintShape();
        const baseBodyGeo = trackGeo(new THREE.ExtrudeGeometry(baseShape, {
            depth: 0.165,
            bevelEnabled: true,
            bevelThickness: 0.028,
            bevelSize: 0.026,
            bevelSegments: 4,
            curveSegments: 24,
        }));
        baseBodyGeo.rotateX(Math.PI / 2);
        const baseBody = new THREE.Mesh(baseBodyGeo, baseMat);
        baseBody.position.y = 0.228;
        baseBody.castShadow = true;
        baseBody.receiveShadow = true;
        modBase.add(baseBody);
        // Subtle brass trim rail wrapping the lower base shoulder
        const trimRingGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.014, 0.014));
        const frontTrim = new THREE.Mesh(trimRingGeo, brassMat);
        frontTrim.position.set(0, 0.072, 0.725);
        modBase.add(frontTrim);
        // Stepped circular Köhler field illuminator collector housing centered on OPTICAL_Z
        const collectorPts = [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.28, 0.0),
            new THREE.Vector2(0.26, 0.068),
            new THREE.Vector2(0.21, 0.088),
            new THREE.Vector2(0.185, 0.088),
            new THREE.Vector2(0.185, 0.035),
            new THREE.Vector2(0.0, 0.035),
        ];
        const collectorGeo = trackGeo(new THREE.LatheGeometry(collectorPts, 48));
        const collectorMesh = new THREE.Mesh(collectorGeo, chassisMat);
        collectorMesh.position.set(0, 0.225, OPTICAL_Z);
        collectorMesh.castShadow = true;
        collectorMesh.receiveShadow = true;
        modBase.add(collectorMesh);
        // Satin-brass knurled field diaphragm ring around collector lens
        const collectorRingGeo = trackGeo(new THREE.TorusGeometry(0.198, 0.018, 14, 48));
        collectorRingGeo.rotateX(Math.PI / 2);
        const collectorRing = new THREE.Mesh(collectorRingGeo, knurledBrassMat);
        collectorRing.position.set(0, 0.302, OPTICAL_Z);
        modBase.add(collectorRing);
        // Optical collector glass lens (realistic physical refraction, zero emissive glow)
        const collectorLensGeo = trackGeo(new THREE.SphereGeometry(0.195, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.38));
        const collectorLens = new THREE.Mesh(collectorLensGeo, opticalGlassMat);
        collectorLens.position.set(0, 0.145, OPTICAL_Z);
        collectorLens.renderOrder = 4;
        modBase.add(collectorLens);
        // Dark recessed optical reflector cup underneath the collector glass
        const cupGeo = trackGeo(new THREE.CylinderGeometry(0.175, 0.13, 0.04, 32));
        const cupMesh = new THREE.Mesh(cupGeo, chromeMat);
        cupMesh.position.set(0, 0.245, OPTICAL_Z);
        modBase.add(cupMesh);
        // Engraved brushed-brass commemorative nameplate on the front apron ("STN · GUMed · PONAD 50 LAT HISTORII")
        const plaqueGroup = new THREE.Group();
        plaqueGroup.position.set(0, 0.245, 0.67);
        plaqueGroup.rotation.x = 0.44;
        const plaquePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.16, 0.018)), brassMat);
        plaquePlate.castShadow = true;
        plaqueGroup.add(plaquePlate);
        const plaqueFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.53, 0.145)), brassPlaqueMat);
        plaqueFace.position.z = 0.010;
        plaqueGroup.add(plaqueFace);
        modBase.add(plaqueGroup);
        // Side rotary illumination dimmer dial in knurled brass (right side of base)
        const dimmerGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.065, 32));
        dimmerGeo.rotateZ(Math.PI / 2);
        const dimmerMesh = new THREE.Mesh(dimmerGeo, knurledBrassMat);
        dimmerMesh.position.set(0.67, 0.135, 0.14);
        dimmerMesh.castShadow = true;
        modBase.add(dimmerMesh);
        // Realistic rear laboratory power switch & recessed IEC mains module on rear base apron
        const powerPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.10, 0.02)), stageMat);
        powerPlate.position.set(0, 0.13, -0.81);
        modBase.add(powerPlate);
        const rockerSwitch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.045, 0.028)), rubberMat);
        rockerSwitch.position.set(0.06, 0.13, -0.822);
        rockerSwitch.rotation.x = 0.22;
        modBase.add(rockerSwitch);
        const iecSocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.055, 0.015)), opticalBaffleMat);
        iecSocket.position.set(-0.055, 0.13, -0.818);
        modBase.add(iecSocket);
        addHexBolt(modBase, -0.115, 0.13, -0.822, Math.PI / 2);
        addHexBolt(modBase, 0.115, 0.13, -0.822, Math.PI / 2);
        tagModuleRecursive(modBase, 'illuminator-base');
    }
    // =========================================================================
    // MODULE 6: Sculpted C-Arm Frame, Coaxial Focus Knobs & 3D STN GUMed Crest
    // =========================================================================
    const modChassis = registerModule('chassis-arm', [0, 0, 0], [0, 0, -0.36]);
    {
        // Main sculpted C-Arm spine extruded along X and rotated so profile lies cleanly in YZ
        const armShape = createCArmProfileShape();
        const armGeo = trackGeo(new THREE.ExtrudeGeometry(armShape, {
            depth: 0.34,
            bevelEnabled: true,
            bevelThickness: 0.032,
            bevelSize: 0.026,
            bevelSegments: 5,
            curveSegments: 28,
        }));
        // Center extrusion on local Z=0, then rotateY(-PI/2) so shape +X -> world +Z, shape +Y -> world +Y
        armGeo.translate(0, 0, -0.17);
        armGeo.rotateY(-Math.PI / 2);
        const armMesh = new THREE.Mesh(armGeo, chassisMat);
        armMesh.castShadow = true;
        armMesh.receiveShadow = true;
        modChassis.add(armMesh);
        // Precision machined vertical steel dovetail focusing rail mounted on the front face of the lower spine
        const railGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.94, 0.075));
        const railMesh = new THREE.Mesh(railGeo, chromeMat);
        railMesh.position.set(0, 0.94, -0.255);
        railMesh.castShadow = true;
        modChassis.add(railMesh);
        // Fine brass rack teeth strip along center of focusing rail + 4 stainless mounting bolts
        const rackGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.88, 0.028));
        const rackMesh = new THREE.Mesh(rackGeo, knurledBrassMat);
        rackMesh.position.set(0, 0.94, -0.212);
        modChassis.add(rackMesh);
        for (const [bx, by] of [
            [-0.062, 1.34],
            [0.062, 1.34],
            [-0.062, 0.54],
            [0.062, 0.54],
        ]) {
            addHexBolt(modChassis, bx, by, -0.214, Math.PI / 2);
        }
        // Twin Coaxial Coarse & Fine Focus Knobs with real laser-engraved 2µm micrometer vernier drum
        const coarsePts = [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.168, 0.0),
            new THREE.Vector2(0.178, 0.018),
            new THREE.Vector2(0.178, 0.082),
            new THREE.Vector2(0.155, 0.098),
            new THREE.Vector2(0.0, 0.098),
        ];
        const coarseGeo = trackGeo(new THREE.LatheGeometry(coarsePts, 48));
        coarseGeo.rotateZ(-Math.PI / 2);
        const finePts = [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.108, 0.0),
            new THREE.Vector2(0.114, 0.015),
            new THREE.Vector2(0.114, 0.088),
            new THREE.Vector2(0.096, 0.104),
            new THREE.Vector2(0.0, 0.104),
        ];
        const fineGeo = trackGeo(new THREE.LatheGeometry(finePts, 40));
        fineGeo.rotateZ(-Math.PI / 2);
        const vernierDrumGeo = trackGeo(new THREE.CylinderGeometry(0.1155, 0.1155, 0.056, 48, 1, true));
        vernierDrumGeo.rotateZ(-Math.PI / 2);
        const knobShaftGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 24));
        knobShaftGeo.rotateZ(Math.PI / 2);
        const knobShaft = new THREE.Mesh(knobShaftGeo, chromeMat);
        knobShaft.position.set(0, 0.68, -0.50);
        modChassis.add(knobShaft);
        for (const side of [-1, 1]) {
            const knobCluster = new THREE.Group();
            knobCluster.position.set(side * 0.20, 0.68, -0.50);
            if (side === -1)
                knobCluster.rotation.y = Math.PI;
            const coarseKnob = new THREE.Mesh(coarseGeo, knurledDarkMat);
            coarseKnob.castShadow = true;
            knobCluster.add(coarseKnob);
            const brassCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.142, 0.012, 12, 40)), brassMat);
            brassCollar.rotation.y = Math.PI / 2;
            brassCollar.position.x = 0.096;
            knobCluster.add(brassCollar);
            const fineKnob = new THREE.Mesh(fineGeo, knurledBrassMat);
            fineKnob.position.x = 0.094;
            fineKnob.castShadow = true;
            knobCluster.add(fineKnob);
            // Engraved 0..50 (2µm) micrometer scale ring wrapped around the fine focus drum
            const vernierBand = new THREE.Mesh(vernierDrumGeo, focusDialScaleMat);
            vernierBand.position.x = 0.132;
            knobCluster.add(vernierBand);
            const endCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.064, 0.064, 0.014, 28)), chromeMat);
            endCap.rotation.z = Math.PI / 2;
            endCap.position.x = 0.200;
            knobCluster.add(endCap);
            modChassis.add(knobCluster);
        }
        // Inlaid 3D STN GUMed Academic Crest Medallion mounted proudly on BOTH sides of the C-Arm!
        const crestScale = 0.185;
        const tridentShape = createStnTridentShape(crestScale);
        const sShape = createStnLetterSShape(crestScale);
        const nShape = createStnLetterNShape(crestScale);
        const logoExtrude = {
            depth: 0.010,
            bevelEnabled: true,
            bevelThickness: 0.0025,
            bevelSize: 0.0018,
            bevelSegments: 3,
            curveSegments: 18,
        };
        const tridentGeo = trackGeo(new THREE.ExtrudeGeometry(tridentShape, logoExtrude));
        const sGeo = trackGeo(new THREE.ExtrudeGeometry(sShape, logoExtrude));
        const nGeo = trackGeo(new THREE.ExtrudeGeometry(nShape, logoExtrude));
        const crestRingGeo = trackGeo(new THREE.TorusGeometry(0.93 * crestScale, 0.08 * crestScale, 14, 56));
        const crestDiscGeo = trackGeo(new THREE.CircleGeometry(0.87 * crestScale, 48));
        const crestRimBrassGeo = trackGeo(new THREE.TorusGeometry(1.03 * crestScale, 0.03 * crestScale, 12, 56));
        for (const side of [-1, 1]) {
            const crestGroup = new THREE.Group();
            crestGroup.position.set(side * 0.204, 1.44, -0.54);
            crestGroup.rotation.y = side * (Math.PI / 2);
            const brassFrame = new THREE.Mesh(crestRimBrassGeo, brassMat);
            crestGroup.add(brassFrame);
            const blueRing = new THREE.Mesh(crestRingGeo, crestRingMat);
            blueRing.position.z = 0.004;
            crestGroup.add(blueRing);
            const navyDisc = new THREE.Mesh(crestDiscGeo, crestNavyMat);
            navyDisc.position.z = 0.002;
            crestGroup.add(navyDisc);
            const tridentMesh = new THREE.Mesh(tridentGeo, crestSilverMat);
            tridentMesh.position.z = 0.004;
            crestGroup.add(tridentMesh);
            const sMesh = new THREE.Mesh(sGeo, crestSilverMat);
            sMesh.position.z = 0.004;
            crestGroup.add(sMesh);
            const nMesh = new THREE.Mesh(nGeo, crestSilverMat);
            nMesh.position.z = 0.004;
            crestGroup.add(nMesh);
            modChassis.add(crestGroup);
        }
        // Upper optical tube mounting ring on top of the C-arm cantilever (y = 2.12, z = OPTICAL_Z)
        const upperCollarGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.255, 0.055, 48));
        const upperCollar = new THREE.Mesh(upperCollarGeo, chromeMat);
        upperCollar.position.set(0, 2.13, OPTICAL_Z);
        modChassis.add(upperCollar);
        tagModuleRecursive(modChassis, 'chassis-arm');
    }
    // =========================================================================
    // MODULE 5: Abbe Optical Condenser & Iris Diaphragm
    // =========================================================================
    const modCondenser = registerModule('condenser', [0, 0.72, OPTICAL_Z], [0, -0.26, 0.28]);
    {
        const condPts = [
            new THREE.Vector2(0.0, -0.15),
            new THREE.Vector2(0.15, -0.15),
            new THREE.Vector2(0.18, -0.11),
            new THREE.Vector2(0.215, -0.08),
            new THREE.Vector2(0.215, 0.03),
            new THREE.Vector2(0.185, 0.075),
            new THREE.Vector2(0.15, 0.105),
            new THREE.Vector2(0.125, 0.105),
            new THREE.Vector2(0.125, 0.04),
            new THREE.Vector2(0.0, 0.04),
        ];
        const condGeo = trackGeo(new THREE.LatheGeometry(condPts, 48));
        const condMesh = new THREE.Mesh(condGeo, knurledDarkMat);
        condMesh.castShadow = true;
        condMesh.receiveShadow = true;
        modCondenser.add(condMesh);
        // Satin-brass iris diaphragm aperture ring
        const irisRingGeo = trackGeo(new THREE.CylinderGeometry(0.222, 0.222, 0.042, 48));
        const irisRing = new THREE.Mesh(irisRingGeo, knurledBrassMat);
        irisRing.position.y = -0.02;
        modCondenser.add(irisRing);
        // Small protruding brass aperture adjustment lever
        const leverGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.014, 0.16, 12));
        leverGeo.rotateZ(Math.PI / 2);
        const lever = new THREE.Mesh(leverGeo, brassMat);
        lever.position.set(0.24, -0.02, 0.08);
        lever.rotation.y = -0.35;
        modCondenser.add(lever);
        const leverKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 14, 14)), brassMat);
        leverKnob.position.set(0.31, -0.02, 0.105);
        modCondenser.add(leverKnob);
        // Domed borosilicate Abbe top lens
        const condLensGeo = trackGeo(new THREE.SphereGeometry(0.128, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45));
        const condLens = new THREE.Mesh(condLensGeo, opticalGlassMat);
        condLens.position.y = 0.038;
        condLens.renderOrder = 4;
        modCondenser.add(condLens);
        // Rear structural carrier arm attaching cleanly to the vertical focus rail
        const carrierGeo = trackGeo(new THREE.BoxGeometry(0.19, 0.075, 0.36));
        const carrier = new THREE.Mesh(carrierGeo, chassisMat);
        carrier.position.set(0, -0.04, -0.32);
        carrier.castShadow = true;
        modCondenser.add(carrier);
        tagModuleRecursive(modCondenser, 'condenser');
    }
    // =========================================================================
    // MODULE 4: Mechanical XY Specimen Stage & Coaxial Micrometer Controls
    // =========================================================================
    const modStage = registerModule('mechanical-stage', [0, 1.04, OPTICAL_Z], [0, -0.02, 0.56]);
    {
        // Precision milled square anodized aluminum stage with circular central condenser hole
        const stageShape = createRoundedRectShape(0.94, 0.84, 0.075);
        const apertureHole = new THREE.Path();
        apertureHole.absarc(0, 0.02, 0.155, 0, Math.PI * 2, true);
        stageShape.holes.push(apertureHole);
        const stageGeo = trackGeo(new THREE.ExtrudeGeometry(stageShape, {
            depth: 0.044,
            bevelEnabled: true,
            bevelThickness: 0.008,
            bevelSize: 0.008,
            bevelSegments: 3,
            curveSegments: 24,
        }));
        stageGeo.rotateX(Math.PI / 2);
        const stagePlate = new THREE.Mesh(stageGeo, stageMat);
        stagePlate.position.set(0, 0.024, -0.02);
        stagePlate.castShadow = true;
        stagePlate.receiveShadow = true;
        modStage.add(stagePlate);
        // Subtle brass rim ring inside the central optical aperture
        const apertureRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.156, 0.008, 12, 48)), brassMat);
        apertureRim.rotation.x = Math.PI / 2;
        apertureRim.position.set(0, 0.026, 0);
        modStage.add(apertureRim);
        // Rear sturdy stage support bracket connecting back to the C-arm focus rail
        const stageBracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.11, 0.24)), chassisMat);
        stageBracket.position.set(0, -0.04, -0.44);
        stageBracket.castShadow = true;
        modStage.add(stageBracket);
        // Brushed stainless-steel slide guide rail & curved spring retainer clip on top of the stage
        const guideBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.018, 0.045)), chromeMat);
        guideBar.position.set(0, 0.036, -0.155);
        guideBar.castShadow = true;
        modStage.add(guideBar);
        const clipCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.34, 0.042, -0.14),
            new THREE.Vector3(-0.36, 0.046, 0.06),
            new THREE.Vector3(-0.31, 0.042, 0.12),
        ]);
        const clipMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(clipCurve, 20, 0.010, 8, false)), chromeMat);
        modStage.add(clipMesh);
        const rightClipCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.34, 0.042, -0.14),
            new THREE.Vector3(0.36, 0.046, 0.06),
            new THREE.Vector3(0.31, 0.042, 0.12),
        ]);
        const rightClipMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(rightClipCurve, 20, 0.010, 8, false)), chromeMat);
        modStage.add(rightClipMesh);
        // Laser-etched aluminum XY millimeter Vernier scale plate mounted cleanly on front edge of stage
        const vernierPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.006, 0.115)), vernierScaleMat);
        vernierPlate.position.set(0, 0.032, 0.305);
        modStage.add(vernierPlate);
        // 4 machined stainless hex socket cap screws anchoring the stage surface
        for (const [sx, sz] of [
            [-0.39, -0.34],
            [0.39, -0.34],
            [-0.39, 0.32],
            [0.39, 0.32],
        ]) {
            addHexBolt(modStage, sx, 0.033, sz);
        }
        // Hanging coaxial XY micrometer translation rod with twin knurled brass drums on right flank
        const xyRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 16)), chromeMat);
        xyRod.position.set(0.42, -0.21, 0.16);
        modStage.add(xyRod);
        const drumX = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.085, 28)), knurledBrassMat);
        drumX.position.set(0.42, -0.25, 0.16);
        drumX.castShadow = true;
        modStage.add(drumX);
        const drumY = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.085, 28)), knurledDarkMat);
        drumY.position.set(0.42, -0.35, 0.16);
        drumY.castShadow = true;
        modStage.add(drumY);
        tagModuleRecursive(modStage, 'mechanical-stage');
    }
    // =========================================================================
    // MODULE 3: Glass Specimen Slide with Miniature 3D DNA Double Helix
    // =========================================================================
    const modSlide = registerModule('specimen-slide', [0, 1.078, OPTICAL_Z], [0, 0.24, 1.06], [0.18, 0, 0]);
    const dnaSpecimenGroup = new THREE.Group();
    {
        // Standard 75×25mm proportion beveled borosilicate glass microscope slide
        const slideMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.016, 0.24)), slideGlassMat);
        slideMesh.renderOrder = 3;
        modSlide.add(slideMesh);
        // Subtle metallic glass edge highlight framing the slide cleanly
        const slideOutline = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.684, 0.004, 0.244)), chromeMat);
        slideOutline.position.y = -0.007;
        modSlide.add(slideOutline);
        // Frosted academic paper specimen label ("STN · GUMed · SKN · 50+ LAT") on left end
        const labelMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.31, 0.005, 0.21)), slideLabelMat);
        labelMesh.position.set(-0.175, 0.0105, 0);
        modSlide.add(labelMesh);
        // Thin square optical coverslip centered on the optical axis
        const coverslip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.006, 0.20)), opticalGlassMat);
        coverslip.position.set(0.14, 0.014, 0);
        coverslip.renderOrder = 5;
        modSlide.add(coverslip);
        // Precision brass specimen ring & miniature 3D DNA Double Helix model under examination
        const wellRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.088, 0.006, 10, 36)), brassMat);
        wellRing.rotation.x = Math.PI / 2;
        wellRing.position.set(0.14, 0.012, 0);
        modSlide.add(wellRing);
        dnaSpecimenGroup.position.set(0.14, 0.048, 0);
        const dnaLen = 0.165;
        const dnaR = 0.028;
        const strandA = createMiniHelixCurve(dnaR, dnaLen, 1.85, 0);
        const strandB = createMiniHelixCurve(dnaR, dnaLen, 1.85, Math.PI);
        dnaSpecimenGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(strandA, 48, 0.0055, 8, false)), dnaCobaltMat));
        dnaSpecimenGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(strandB, 48, 0.0055, 8, false)), brassMat));
        const rungGeo = trackGeo(new THREE.CylinderGeometry(0.003, 0.003, dnaR * 1.9, 8));
        for (let i = 0; i < 9; i++) {
            const t = (i + 0.5) / 9;
            const x = (t - 0.5) * (dnaLen * 0.88);
            const a = t * 1.85 * Math.PI * 2;
            const rung = new THREE.Mesh(rungGeo, i % 2 === 0 ? dnaCrimsonMat : chromeMat);
            rung.position.set(x, 0, 0);
            rung.rotation.x = Math.PI / 2 - a;
            dnaSpecimenGroup.add(rung);
        }
        modSlide.add(dnaSpecimenGroup);
        tagModuleRecursive(modSlide, 'specimen-slide');
    }
    // =========================================================================
    // MODULE 2: Revolving Quadruple Nosepiece & 4 Color-Coded Objectives
    // =========================================================================
    const modNosepiece = registerModule('nosepiece', [0, 1.72, OPTICAL_Z], [0, 0.42, 0.34]);
    const turretSpinGroup = new THREE.Group();
    {
        // Upper dovetail flange mating cleanly into the underside of the C-Arm cantilever (y = 1.82)
        const mountStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 40)), chassisMat);
        mountStem.position.y = 0.06;
        mountStem.castShadow = true;
        modNosepiece.add(mountStem);
        // Slight authentic ergonomic tilt for the revolving nosepiece hub
        turretSpinGroup.position.set(0, -0.02, 0.03);
        turretSpinGroup.rotation.x = -0.14;
        modNosepiece.add(turretSpinGroup);
        // Knurled revolving turret disc via LatheGeometry
        const turretPts = [
            new THREE.Vector2(0.0, -0.075),
            new THREE.Vector2(0.24, -0.075),
            new THREE.Vector2(0.31, -0.045),
            new THREE.Vector2(0.31, 0.025),
            new THREE.Vector2(0.26, 0.055),
            new THREE.Vector2(0.0, 0.055),
        ];
        const turretDisc = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(turretPts, 48)), knurledDarkMat);
        turretDisc.castShadow = true;
        turretSpinGroup.add(turretDisc);
        const turretBrassRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.308, 0.011, 12, 48)), brassMat);
        turretBrassRim.rotation.x = Math.PI / 2;
        turretBrassRim.position.y = -0.012;
        turretSpinGroup.add(turretBrassRim);
        // 4 multi-stepped Plan-Achromat Objectives with real laser-etched magnification sleeves & AR lenses
        const objConfigs = [
            { angle: 0, lengthScale: 1.04, sleeveMat: objectiveSleeveMats[0] }, // 40× / 0.65 active
            { angle: Math.PI * 0.5, lengthScale: 0.90, sleeveMat: objectiveSleeveMats[1] }, // 10× / 0.25
            { angle: Math.PI, lengthScale: 0.78, sleeveMat: objectiveSleeveMats[2] }, // 4× / 0.10
            { angle: Math.PI * 1.5, lengthScale: 1.08, sleeveMat: objectiveSleeveMats[3] }, // 100× / 1.25 OIL
        ];
        const objBodyPts = [
            new THREE.Vector2(0.0, -0.34),
            new THREE.Vector2(0.038, -0.34),
            new THREE.Vector2(0.046, -0.30),
            new THREE.Vector2(0.068, -0.22),
            new THREE.Vector2(0.074, -0.18),
            new THREE.Vector2(0.074, 0.0),
            new THREE.Vector2(0.0, 0.0),
        ];
        const objBodyGeo = trackGeo(new THREE.LatheGeometry(objBodyPts, 36));
        const objSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.0752, 0.0752, 0.135, 36, 1, true));
        const objKnurlGeo = trackGeo(new THREE.CylinderGeometry(0.078, 0.078, 0.044, 36));
        const objLensGeo = trackGeo(new THREE.SphereGeometry(0.031, 20, 12));
        const objBaffleGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.015, 20));
        for (const cfg of objConfigs) {
            const holder = new THREE.Group();
            holder.rotation.y = cfg.angle;
            const barrel = new THREE.Group();
            barrel.position.set(0, -0.055, 0.155);
            barrel.rotation.x = 0.14;
            barrel.scale.set(1, cfg.lengthScale, 1);
            const chromeBarrel = new THREE.Mesh(objBodyGeo, chromeMat);
            chromeBarrel.castShadow = true;
            barrel.add(chromeBarrel);
            const knurlCollar = new THREE.Mesh(objKnurlGeo, knurledBrassMat);
            knurlCollar.position.y = -0.038;
            barrel.add(knurlCollar);
            // Wrapped engraved ISO color-band + magnification specification sleeve
            const engravedSleeve = new THREE.Mesh(objSleeveGeo, cfg.sleeveMat);
            engravedSleeve.position.y = -0.125;
            barrel.add(engravedSleeve);
            // Deep matte-black optical cavity baffle behind front lens for realistic lens depth
            const baffle = new THREE.Mesh(objBaffleGeo, opticalBaffleMat);
            baffle.position.y = -0.333;
            barrel.add(baffle);
            const frontLens = new THREE.Mesh(objLensGeo, opticalGlassMat);
            frontLens.position.y = -0.336;
            barrel.add(frontLens);
            holder.add(barrel);
            turretSpinGroup.add(holder);
        }
        tagModuleRecursive(modNosepiece, 'nosepiece');
    }
    // =========================================================================
    // MODULE 1: Binocular Observation Head & Dual 10× Eyepieces
    // =========================================================================
    const modHead = registerModule('ocular-head', [0, 2.15, OPTICAL_Z], [0, 0.88, 0.14], [-0.06, 0, 0]);
    {
        // Rotating precision dovetail ring sitting flush on top of C-Arm collar (y = 2.15)
        const dovetailGeo = trackGeo(new THREE.CylinderGeometry(0.225, 0.238, 0.085, 48));
        const dovetail = new THREE.Mesh(dovetailGeo, knurledDarkMat);
        dovetail.position.y = 0.042;
        dovetail.castShadow = true;
        modHead.add(dovetail);
        // Small satin-brass head locking thumbscrew on the right side
        const lockScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.075, 18)), knurledBrassMat);
        lockScrew.rotation.z = Math.PI / 2;
        lockScrew.position.set(0.25, 0.04, 0);
        modHead.add(lockScrew);
        // Sculpted 45° Siedentopf binocular prism housing
        const prismShape = new THREE.Shape();
        prismShape.moveTo(-0.24, 0.07);
        prismShape.lineTo(0.22, 0.07);
        prismShape.lineTo(0.46, 0.34);
        prismShape.quadraticCurveTo(0.48, 0.44, 0.36, 0.48);
        prismShape.lineTo(-0.08, 0.42);
        prismShape.quadraticCurveTo(-0.26, 0.38, -0.24, 0.07);
        prismShape.closePath();
        const prismGeo = trackGeo(new THREE.ExtrudeGeometry(prismShape, {
            depth: 0.42,
            bevelEnabled: true,
            bevelThickness: 0.028,
            bevelSize: 0.024,
            bevelSegments: 4,
            curveSegments: 20,
        }));
        prismGeo.translate(0, 0, -0.21);
        prismGeo.rotateY(-Math.PI / 2);
        const prismMesh = new THREE.Mesh(prismGeo, chassisMat);
        prismMesh.castShadow = true;
        prismMesh.receiveShadow = true;
        modHead.add(prismMesh);
        // Interpupillary distance bridge plate on front of prism housing
        const ipdPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.14, 0.04)), chromeMat);
        ipdPlate.position.set(0, 0.34, 0.36);
        ipdPlate.rotation.x = -0.68;
        modHead.add(ipdPlate);
        // Twin inclined 10× Widefield Eyepiece Tubes (left & right)
        const tubePts = [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.082, 0.0),
            new THREE.Vector2(0.082, 0.24),
            new THREE.Vector2(0.092, 0.26),
            new THREE.Vector2(0.092, 0.42),
            new THREE.Vector2(0.098, 0.46),
            new THREE.Vector2(0.078, 0.48),
            new THREE.Vector2(0.068, 0.44),
            new THREE.Vector2(0.068, 0.0),
        ];
        const tubeGeo = trackGeo(new THREE.LatheGeometry(tubePts, 32));
        const diopterGeo = trackGeo(new THREE.CylinderGeometry(0.096, 0.096, 0.055, 32));
        const eyecupGeo = trackGeo(new THREE.TorusGeometry(0.086, 0.018, 12, 32));
        eyecupGeo.rotateX(Math.PI / 2);
        const ocularLensGeo = trackGeo(new THREE.SphereGeometry(0.068, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42));
        for (const side of [-1, 1]) {
            const eyeGroup = new THREE.Group();
            eyeGroup.position.set(side * 0.155, 0.32, 0.30);
            // Inclined forward toward the researcher at an authentic 38° ergonomic viewing angle
            eyeGroup.rotation.x = 0.78;
            eyeGroup.rotation.z = side * -0.04;
            const tube = new THREE.Mesh(tubeGeo, knurledDarkMat);
            tube.castShadow = true;
            eyeGroup.add(tube);
            const chromeSleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.084, 0.084, 0.12, 28)), chromeMat);
            chromeSleeve.position.y = 0.10;
            eyeGroup.add(chromeSleeve);
            const diopterRing = new THREE.Mesh(diopterGeo, knurledBrassMat);
            diopterRing.position.y = 0.285;
            eyeGroup.add(diopterRing);
            const eyecup = new THREE.Mesh(eyecupGeo, rubberMat);
            eyecup.position.y = 0.475;
            eyeGroup.add(eyecup);
            // Deep matte-black optical cavity baffle underneath the AR-coated ocular glass
            const ocularBaffle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.066, 0.066, 0.02, 24)), opticalBaffleMat);
            ocularBaffle.position.y = 0.405;
            eyeGroup.add(ocularBaffle);
            const ocularLens = new THREE.Mesh(ocularLensGeo, opticalGlassMat);
            ocularLens.position.y = 0.40;
            ocularLens.renderOrder = 5;
            eyeGroup.add(ocularLens);
            modHead.add(eyeGroup);
        }
        tagModuleRecursive(modHead, 'ocular-head');
    }
    // =========================================================================
    // Vertical Optical Axis & Assembly Alignment Filaments (champagne-brass)
    // =========================================================================
    const axisMat = trackMat(new THREE.LineBasicMaterial({
        color: 0x93a3ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
    }));
    const axisPositions = new Float32Array(2 * 3 * 2); // 2 lines: optical axis + dorsal mount axis
    const axisGeo = trackGeo(new THREE.BufferGeometry());
    axisGeo.setAttribute('position', new THREE.BufferAttribute(axisPositions, 3));
    const axisLines = new THREE.LineSegments(axisGeo, axisMat);
    axisLines.frustumCulled = false;
    root.add(axisLines);
    const hitMeshes = modules.map((m) => m.group);
    // --- Public Methods ---
    const setExploded = (progress) => {
        const p = THREE.MathUtils.clamp(progress, 0, 1);
        // Smooth cubic ease-in-out feel on individual module displacements
        const eased = p * p * (3 - 2 * p);
        for (const mod of modules) {
            mod.group.position.set(mod.basePos.x + mod.explodeDelta.x * eased, mod.basePos.y + mod.explodeDelta.y * eased, mod.basePos.z + mod.explodeDelta.z * eased);
            mod.group.rotation.set(mod.explodeRot.x * eased, mod.explodeRot.y * eased, mod.explodeRot.z * eased);
        }
        // Update fine vertical champagne-brass optical axis line spanning base lens -> ocular head
        const posAttr = axisGeo.getAttribute('position');
        const lowY = 0.24 - 0.38 * eased;
        const highY = 2.48 + 0.88 * eased;
        // Line 1: Main vertical optical axis
        posAttr.setXYZ(0, 0, lowY, OPTICAL_Z);
        posAttr.setXYZ(1, 0, highY, OPTICAL_Z + 0.14 * eased);
        // Line 2: Horizontal stage-to-slide inspection axis
        posAttr.setXYZ(2, 0, 1.078 + 0.24 * eased, OPTICAL_Z - 0.36 * eased);
        posAttr.setXYZ(3, 0, 1.078 + 0.24 * eased, OPTICAL_Z + 1.06 * eased);
        posAttr.needsUpdate = true;
        axisMat.opacity = Math.min(0.42, eased * 0.52);
    };
    // Wyróżniona część wysuwa się ze złożonego mikroskopu, reszta stoi. Wołać po setExploded.
    const PULL = {
        'nosepiece': [0, -0.02, 0.62], 'chassis-arm': [0, 0, -0.62], 'illuminator-base': [0, -0.5, 0],
        'ocular-head': [0, 0.42, 0], 'specimen-slide': [0, -0.3, 1.2]
    };
    const setFocus = (weights) => {
        for (const mod of modules) {
            const w = weights[mod.id] || 0, by = PULL[mod.id];
            if (w && by) mod.group.position.add(new THREE.Vector3(...by).multiplyScalar(w));
            if (mod.id === 'specimen-slide') { // szkiełko staje przodem do widza i rośnie, żeby dało się przeczytać nazwę koła
                mod.group.rotation.x += 1.32 * w;
                mod.group.scale.setScalar(1 + 1.5 * w);
            }
        }
    };
    // Ruch helisy i rewolweru zależy od przewinięcia, więc w bezruchu nic się nie renderuje.
    const turn = (phase, explode) => {
        dnaSpecimenGroup.rotation.x = phase * 14;
        turretSpinGroup.rotation.y = Math.sin(phase * 9) * 0.6 * explode;
    };
    const dispose = () => {
        for (const g of geometriesToDispose)
            g.dispose();
        for (const m of materialsToDispose)
            m.dispose();
    };
    setExploded(0);
    return { root, modules, setExploded, setFocus, turn, chassis: [chassisMat], dispose };
}
