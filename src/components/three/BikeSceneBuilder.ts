import * as THREE from 'three';
import type { BikeArchetype, BikePartId, ColorOption } from '../../types.ts';
import {
  createBrushedMetalTexture,
  createCarbonWeaveTexture,
  createRotorTexture,
  createTireTreadTexture,
} from './textures.ts';

export interface BuiltBikeAssembly {
  root: THREE.Group;
  parts: Record<BikePartId, THREE.Group>;
  explodeOffsets: Record<BikePartId, THREE.Vector3>;
  basePositions: Record<BikePartId, THREE.Vector3>;
  frameMaterial: THREE.MeshPhysicalMaterial;
  accentMaterial: THREE.MeshStandardMaterial;
  wheelsToSpin: THREE.Group[];
  disposables: Array<{ dispose: () => void }>;
  applyColor: (color: ColorOption) => void;
  setHighlight: (partId: BikePartId | null) => void;
}

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);

function createTubeSegment(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radiusStart: number,
  radiusEnd: number,
  material: THREE.Material,
  radialSegments = 16
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radiusEnd, radiusStart, len, radialSegments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function tagPart(group: THREE.Group, partId: BikePartId) {
  group.userData.partId = partId;
  group.traverse((child) => {
    child.userData.partId = partId;
  });
}

/**
 * Generates an articulated, realistic procedural 3D mountain bike assembly
 * tailored to its discipline archetype (XC, Trail, Enduro, DH, Hardtail, E-MTB).
 */
export function buildMountainBike(
  archetype: BikeArchetype,
  initialColor: ColorOption,
  renderer?: THREE.WebGLRenderer
): BuiltBikeAssembly {
  const disposables: Array<{ dispose: () => void }> = [];
  const register = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const carbon = createCarbonWeaveTexture(renderer);
  const brushed = createBrushedMetalTexture(renderer);
  const tread = createTireTreadTexture(renderer);
  const rotorTex = createRotorTexture(renderer);
  register(carbon.map);
  register(carbon.bumpMap);
  register(brushed);
  register(tread);
  register(rotorTex);

  // Archetype proportions
  const isDH = archetype === 'dh';
  const isEnduro = archetype === 'enduro';
  const isHardtail = archetype === 'hardtail';
  const isEMTB = archetype === 'emtb';
  const isXC = archetype === 'xc';

  const wheelRadiusFront = isXC ? 0.37 : 0.385;
  const wheelRadiusRear = isDH || isEnduro ? 0.36 : wheelRadiusFront;
  const tireTubeRadius = isDH || isEnduro ? 0.044 : isXC ? 0.032 : 0.038;
  const wheelbase = isDH ? 1.38 : isEnduro ? 1.32 : isXC ? 1.22 : 1.27;
  const headAngleDeg = isDH ? 62.5 : isEnduro ? 63.5 : isXC ? 67.0 : 65.0;
  const headAngleRad = THREE.MathUtils.degToRad(headAngleDeg);

  // Core shared anchors
  const rearAxle = new THREE.Vector3(-wheelbase * 0.48, wheelRadiusRear, 0);
  const frontAxle = new THREE.Vector3(wheelbase * 0.52, wheelRadiusFront, 0);
  const bb = new THREE.Vector3(-0.08, wheelRadiusRear - (isXC ? 0.045 : 0.03), 0);
  const seatCluster = new THREE.Vector3(-0.26, 0.84, 0);
  const headBottom = new THREE.Vector3(
    frontAxle.x - Math.cos(headAngleRad) * (isDH ? 0.38 : 0.33),
    frontAxle.y + Math.sin(headAngleRad) * (isDH ? 0.38 : 0.33),
    0
  );
  const headTop = new THREE.Vector3(
    headBottom.x - Math.cos(headAngleRad) * (isDH ? 0.14 : 0.13),
    headBottom.y + Math.sin(headAngleRad) * (isDH ? 0.14 : 0.13),
    0
  );

  // Materials
  const frameMaterial = register(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialColor.hex),
      bumpMap: initialColor.finish === 'brushed' ? brushed : carbon.bumpMap,
      bumpScale: initialColor.finish === 'brushed' ? 0.008 : 0.006,
      metalness: initialColor.metalness,
      roughness: initialColor.roughness,
      clearcoat: initialColor.finish === 'gloss' ? 0.95 : initialColor.finish === 'satin' ? 0.45 : 0.15,
      clearcoatRoughness: initialColor.finish === 'gloss' ? 0.08 : 0.25,
    })
  );

  const accentMaterial = register(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialColor.accentHex),
      roughness: 0.28,
      metalness: 0.55,
    })
  );

  const matteBlackMat = register(
    new THREE.MeshStandardMaterial({
      color: 0x1e2024,
      roughness: 0.62,
      metalness: 0.18,
    })
  );

  const tireMat = register(
    new THREE.MeshStandardMaterial({
      color: 0x202226,
      bumpMap: tread,
      bumpScale: 0.018,
      roughness: 0.88,
      metalness: 0.04,
    })
  );

  const chromeMat = register(
    new THREE.MeshStandardMaterial({
      color: 0xd4d8de,
      roughness: 0.18,
      metalness: 0.94,
    })
  );

  const stanchionMat = register(
    new THREE.MeshStandardMaterial({
      color: isDH || isEnduro ? 0xc89535 : 0x222529,
      roughness: 0.14,
      metalness: 0.92,
    })
  );

  const rotorMat = register(
    new THREE.MeshStandardMaterial({
      map: rotorTex,
      roughness: 0.24,
      metalness: 0.92,
    })
  );

  const root = new THREE.Group();
  root.name = 'mountain-bike';

  const parts: Record<BikePartId, THREE.Group> = {
    frame: new THREE.Group(),
    fork: new THREE.Group(),
    shock: new THREE.Group(),
    wheels: new THREE.Group(),
    drivetrain: new THREE.Group(),
    brakes: new THREE.Group(),
    cockpit: new THREE.Group(),
    saddle: new THREE.Group(),
  };

  Object.entries(parts).forEach(([key, grp]) => {
    grp.name = `part-${key}`;
    root.add(grp);
  });

  // ── 1. FRAME (Hydroformed Front & Rear Triangles) ─────────────────────────
  const downTubeCurve = new THREE.CatmullRomCurve3([
    bb.clone().add(new THREE.Vector3(0.02, 0.02, 0)),
    new THREE.Vector3(
      THREE.MathUtils.lerp(bb.x, headBottom.x, 0.42),
      THREE.MathUtils.lerp(bb.y, headBottom.y, 0.34),
      0
    ),
    headBottom.clone().add(new THREE.Vector3(-0.01, 0.02, 0)),
  ]);
  const downTubeRadius = isEMTB ? 0.048 : isDH || isEnduro ? 0.036 : 0.028;
  const downTubeGeo = register(new THREE.TubeGeometry(downTubeCurve, 28, downTubeRadius, 18, false));
  const downTube = new THREE.Mesh(downTubeGeo, frameMaterial);
  downTube.castShadow = true;
  downTube.receiveShadow = true;
  parts.frame.add(downTube);

  if (isEMTB) {
    // Sculpted integrated downtube battery spine plate
    const batteryBox = new THREE.Mesh(
      register(new THREE.BoxGeometry(0.62, 0.055, 0.078)),
      matteBlackMat
    );
    batteryBox.position.copy(bb).lerp(headBottom, 0.5).add(new THREE.Vector3(0.015, -0.022, 0));
    batteryBox.rotation.z = Math.atan2(headBottom.y - bb.y, headBottom.x - bb.x);
    parts.frame.add(batteryBox);

    // Mid-drive motor housing
    const motorMesh = new THREE.Mesh(
      register(new THREE.CylinderGeometry(0.088, 0.088, 0.115, 24)),
      matteBlackMat
    );
    motorMesh.rotation.x = Math.PI / 2;
    motorMesh.position.copy(bb).add(new THREE.Vector3(0.015, 0.01, 0));
    motorMesh.castShadow = true;
    parts.frame.add(motorMesh);
  }

  // Top tube
  const topTubeCurve = new THREE.CatmullRomCurve3([
    seatCluster.clone().add(new THREE.Vector3(0, -0.04, 0)),
    new THREE.Vector3(0.05, isDH ? 0.8 : 0.84, 0),
    headTop.clone().add(new THREE.Vector3(-0.02, -0.02, 0)),
  ]);
  const topTube = new THREE.Mesh(
    register(new THREE.TubeGeometry(topTubeCurve, 24, isXC ? 0.021 : 0.026, 16, false)),
    frameMaterial
  );
  topTube.castShadow = true;
  parts.frame.add(topTube);

  // Accent stripe near seat cluster
  const accentCollar = new THREE.Mesh(
    register(new THREE.CylinderGeometry(0.032, 0.032, 0.045, 18)),
    accentMaterial
  );
  accentCollar.position.copy(seatCluster).add(new THREE.Vector3(0, -0.04, 0));
  accentCollar.rotation.z = THREE.MathUtils.degToRad(14);
  parts.frame.add(accentCollar);

  // Seat tube + BB shell + Head tube
  const seatTube = createTubeSegment(bb, seatCluster, 0.027, 0.024, frameMaterial);
  register(seatTube.geometry);
  parts.frame.add(seatTube);

  const bbShell = new THREE.Mesh(
    register(new THREE.CylinderGeometry(0.042, 0.042, 0.092, 24)),
    matteBlackMat
  );
  bbShell.rotation.x = Math.PI / 2;
  bbShell.position.copy(bb);
  parts.frame.add(bbShell);

  const headTube = createTubeSegment(headBottom, headTop, 0.033, 0.031, frameMaterial);
  register(headTube.geometry);
  parts.frame.add(headTube);

  // Rear stays (chainstays + seatstays)
  const stayOffsetZ = 0.072;
  [-1, 1].forEach((side) => {
    const axleSide = rearAxle.clone().setZ(side * stayOffsetZ);
    const bbSide = bb.clone().setZ(side * 0.045);
    const upperPivot = seatCluster.clone().add(new THREE.Vector3(0.02, -0.17, side * 0.042));

    const cs = createTubeSegment(bbSide, axleSide, 0.017, 0.013, frameMaterial, 12);
    register(cs.geometry);
    parts.frame.add(cs);

    const ss = createTubeSegment(
      isHardtail ? seatCluster.clone().add(new THREE.Vector3(0, -0.05, side * 0.025)) : upperPivot,
      axleSide,
      0.014,
      0.012,
      frameMaterial,
      12
    );
    register(ss.geometry);
    parts.frame.add(ss);
  });

  // ── 2. REAR SHOCK (omitted on Hardtail) ───────────────────────────────────
  if (!isHardtail) {
    const shockStart = new THREE.Vector3(-0.22, 0.67, 0);
    const shockEnd = new THREE.Vector3(0.04, 0.56, 0);
    const shockBody = createTubeSegment(shockStart, shockEnd, 0.024, 0.021, matteBlackMat, 18);
    register(shockBody.geometry);
    parts.shock.add(shockBody);

    const shockMid = shockStart.clone().lerp(shockEnd, 0.55);
    if (isDH || isEnduro) {
      // Actual helical coil spring via TubeGeometry!
      const springPts: THREE.Vector3[] = [];
      const dir = shockEnd.clone().sub(shockStart).normalize();
      const perpA = new THREE.Vector3(0, 0, 1);
      const perpB = new THREE.Vector3().crossVectors(dir, perpA).normalize();
      const turns = 6;
      const samples = 64;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const angle = t * turns * Math.PI * 2;
        const p = shockStart
          .clone()
          .lerp(shockEnd, 0.22 + t * 0.58)
          .addScaledVector(perpA, Math.cos(angle) * 0.036)
          .addScaledVector(perpB, Math.sin(angle) * 0.036);
        springPts.push(p);
      }
      const springGeo = register(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 80, 0.0085, 8, false)
      );
      const springMesh = new THREE.Mesh(springGeo, isDH ? accentMaterial : chromeMat);
      springMesh.castShadow = true;
      parts.shock.add(springMesh);
    } else {
      const airSleeve = createTubeSegment(
        shockStart.clone().lerp(shockEnd, 0.16),
        shockMid,
        0.032,
        0.03,
        stanchionMat,
        18
      );
      register(airSleeve.geometry);
      parts.shock.add(airSleeve);
    }

    // CNC Rocker Link
    const linkGeo = register(new THREE.BoxGeometry(0.11, 0.036, 0.098));
    const link = new THREE.Mesh(linkGeo, accentMaterial);
    link.position.copy(shockStart).add(new THREE.Vector3(-0.02, 0.01, 0));
    link.rotation.z = -0.35;
    link.castShadow = true;
    parts.shock.add(link);
  }

  // ── 3. FRONT SUSPENSION FORK ──────────────────────────────────────────────
  const forkOffsetZ = 0.068;
  const forkDir = new THREE.Vector3().subVectors(headTop, headBottom).normalize();
  const forkMid = frontAxle.clone().addScaledVector(forkDir, isDH ? 0.27 : 0.25);

  [-1, 1].forEach((side) => {
    const axleSide = frontAxle.clone().setZ(side * forkOffsetZ);
    const lowerTop = forkMid.clone().setZ(side * forkOffsetZ);
    const crownTop = isDH
      ? headTop.clone().add(new THREE.Vector3(0.02, 0.04, side * forkOffsetZ))
      : headBottom.clone().add(new THREE.Vector3(0.02, -0.02, side * forkOffsetZ));

    const lower = createTubeSegment(axleSide, lowerTop, 0.024, 0.027, matteBlackMat, 16);
    register(lower.geometry);
    parts.fork.add(lower);

    const stanchion = createTubeSegment(lowerTop, crownTop, 0.0185, 0.0185, stanchionMat, 16);
    register(stanchion.geometry);
    parts.fork.add(stanchion);
  });

  // Fork lower crown & arch bridge
  const lowerCrown = new THREE.Mesh(
    register(new THREE.BoxGeometry(0.055, 0.034, forkOffsetZ * 2 + 0.052)),
    matteBlackMat
  );
  lowerCrown.position.copy(headBottom).add(new THREE.Vector3(0.02, -0.02, 0));
  lowerCrown.rotation.z = headAngleRad - Math.PI / 2;
  parts.fork.add(lowerCrown);

  if (isDH) {
    const upperCrown = new THREE.Mesh(
      register(new THREE.BoxGeometry(0.052, 0.028, forkOffsetZ * 2 + 0.05)),
      matteBlackMat
    );
    upperCrown.position.copy(headTop).add(new THREE.Vector3(0.02, 0.03, 0));
    upperCrown.rotation.z = headAngleRad - Math.PI / 2;
    parts.fork.add(upperCrown);
  }

  // Electric-green anodized compression dial
  const dialCap = new THREE.Mesh(
    register(new THREE.CylinderGeometry(0.02, 0.02, 0.018, 12)),
    accentMaterial
  );
  dialCap.position.copy(isDH ? headTop : headBottom).add(new THREE.Vector3(0.02, 0.025, forkOffsetZ));
  parts.fork.add(dialCap);

  // ── 4. WHEELS & TIRES (with InstancedMesh Spokes) ─────────────────────────
  const wheelsToSpin: THREE.Group[] = [];
  const spokeGeo = register(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 6));
  const spokeMat = register(
    new THREE.MeshStandardMaterial({ color: 0xadb4bd, roughness: 0.25, metalness: 0.9 })
  );

  const buildWheel = (center: THREE.Vector3, outerRadius: number, isRear: boolean) => {
    const wheelGrp = new THREE.Group();
    wheelGrp.position.copy(center);

    // Knobby Tire
    const tireGeo = register(
      new THREE.TorusGeometry(outerRadius - tireTubeRadius, tireTubeRadius, 22, 64)
    );
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    wheelGrp.add(tire);

    // Deep Aero Carbon Rim
    const rimRadius = outerRadius - tireTubeRadius * 1.95;
    const rimGeo = register(new THREE.TorusGeometry(rimRadius, 0.019, 14, 64));
    const rim = new THREE.Mesh(rimGeo, matteBlackMat);
    rim.castShadow = true;
    wheelGrp.add(rim);

    // Machined Hub Shell
    const hub = new THREE.Mesh(
      register(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 20)),
      chromeMat
    );
    hub.rotation.x = Math.PI / 2;
    wheelGrp.add(hub);

    // 28 Instanced Stainless Spokes
    const spokeCount = 28;
    const spokes = new THREE.InstancedMesh(spokeGeo, spokeMat, spokeCount);
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const side = i % 2 === 0 ? 1 : -1;
      const start = new THREE.Vector3(0, 0, side * 0.042);
      const end = new THREE.Vector3(
        Math.cos(a) * rimRadius,
        Math.sin(a) * rimRadius,
        0
      );
      const dir = end.clone().sub(start);
      const len = dir.length();
      _pos.copy(start).addScaledVector(dir, 0.5);
      _quat.setFromUnitVectors(up, dir.normalize());
      _scale.set(1, len, 1);
      _mat4.compose(_pos, _quat, _scale);
      spokes.setMatrixAt(i, _mat4);
    }
    spokes.instanceMatrix.needsUpdate = true;
    spokes.computeBoundingSphere();
    wheelGrp.add(spokes);

    parts.wheels.add(wheelGrp);
    wheelsToSpin.push(wheelGrp);

    // Brake Rotor (mounted in brakes part group so exploded view separates cleanly)
    const rotorSize = isDH ? 0.115 : isRear ? 0.095 : 0.105;
    const rotor = new THREE.Mesh(
      register(new THREE.CylinderGeometry(rotorSize, rotorSize, 0.005, 32)),
      rotorMat
    );
    rotor.rotation.x = Math.PI / 2;
    rotor.position.copy(center).setZ(-0.062);
    parts.brakes.add(rotor);

    // 4-Piston Hydraulic Caliper
    const caliper = new THREE.Mesh(
      register(new THREE.BoxGeometry(0.056, 0.036, 0.034)),
      accentMaterial
    );
    caliper.position.copy(center).add(new THREE.Vector3(isRear ? -0.055 : -0.068, rotorSize - 0.015, -0.064));
    caliper.rotation.z = isRear ? 0.55 : 0.35;
    caliper.castShadow = true;
    parts.brakes.add(caliper);
  };

  buildWheel(frontAxle, wheelRadiusFront, false);
  buildWheel(rearAxle, wheelRadiusRear, true);

  // ── 5. DRIVETRAIN (Cassette, Chainring, Cranks, Pedals, Derailleur, Chain)
  const cassetteRadii = [0.096, 0.082, 0.069, 0.057, 0.046];
  cassetteRadii.forEach((r, idx) => {
    const cog = new THREE.Mesh(
      register(new THREE.CylinderGeometry(r, r, 0.006, 28)),
      idx === 0 ? accentMaterial : chromeMat
    );
    cog.rotation.x = Math.PI / 2;
    cog.position.copy(rearAxle).setZ(0.046 + idx * 0.008);
    parts.drivetrain.add(cog);
  });

  // Chainring
  const chainring = new THREE.Mesh(
    register(new THREE.TorusGeometry(0.068, 0.012, 10, 32)),
    matteBlackMat
  );
  chainring.position.copy(bb).setZ(0.064);
  parts.drivetrain.add(chainring);

  // Crank arms + flat CNC pedals
  [-1, 1].forEach((side) => {
    const angle = side > 0 ? -0.25 : Math.PI - 0.25;
    const armLen = 0.172;
    const endPos = new THREE.Vector3(
      bb.x + Math.cos(angle) * armLen,
      bb.y + Math.sin(angle) * armLen,
      side * 0.088
    );
    const arm = createTubeSegment(
      bb.clone().setZ(side * 0.072),
      endPos,
      0.015,
      0.012,
      matteBlackMat,
      10
    );
    register(arm.geometry);
    parts.drivetrain.add(arm);

    const pedal = new THREE.Mesh(
      register(new THREE.BoxGeometry(0.095, 0.016, 0.092)),
      chromeMat
    );
    pedal.position.copy(endPos).add(new THREE.Vector3(0, 0, side * 0.048));
    parts.drivetrain.add(pedal);
  });

  // Derailleur cage
  const derMesh = new THREE.Mesh(
    register(new THREE.BoxGeometry(0.036, 0.11, 0.024)),
    matteBlackMat
  );
  derMesh.position.copy(rearAxle).add(new THREE.Vector3(0.02, -0.09, 0.076));
  derMesh.rotation.z = -0.3;
  parts.drivetrain.add(derMesh);

  // Upper & lower chain spans
  const upperChain = createTubeSegment(
    bb.clone().add(new THREE.Vector3(0, 0.068, 0.064)),
    rearAxle.clone().add(new THREE.Vector3(0, 0.056, 0.064)),
    0.0045,
    0.0045,
    chromeMat,
    8
  );
  register(upperChain.geometry);
  parts.drivetrain.add(upperChain);

  const lowerChain = createTubeSegment(
    bb.clone().add(new THREE.Vector3(0, -0.068, 0.064)),
    rearAxle.clone().add(new THREE.Vector3(0.02, -0.115, 0.064)),
    0.0045,
    0.0045,
    chromeMat,
    8
  );
  register(lowerChain.geometry);
  parts.drivetrain.add(lowerChain);

  // ── 6. COCKPIT (Stem, Handlebars, Grips, Brake Levers) ────────────────────
  const stemBase = headTop.clone().addScaledVector(forkDir, 0.038);
  const barCenter = stemBase.clone().add(new THREE.Vector3(0.055, 0.018, 0));

  const stem = createTubeSegment(stemBase, barCenter, 0.018, 0.016, matteBlackMat, 12);
  register(stem.geometry);
  parts.cockpit.add(stem);

  const barCurve = new THREE.CatmullRomCurve3([
    barCenter.clone().add(new THREE.Vector3(-0.045, 0.028, -0.39)),
    barCenter.clone().add(new THREE.Vector3(-0.01, 0.012, -0.18)),
    barCenter.clone(),
    barCenter.clone().add(new THREE.Vector3(-0.01, 0.012, 0.18)),
    barCenter.clone().add(new THREE.Vector3(-0.045, 0.028, 0.39)),
  ]);
  const handlebar = new THREE.Mesh(
    register(new THREE.TubeGeometry(barCurve, 32, 0.0155, 12, false)),
    matteBlackMat
  );
  handlebar.castShadow = true;
  parts.cockpit.add(handlebar);

  // Grips
  [-1, 1].forEach((side) => {
    const grip = createTubeSegment(
      barCenter.clone().add(new THREE.Vector3(-0.032, 0.023, side * 0.27)),
      barCenter.clone().add(new THREE.Vector3(-0.048, 0.029, side * 0.4)),
      0.019,
      0.019,
      matteBlackMat,
      12
    );
    register(grip.geometry);
    parts.cockpit.add(grip);

    const ring = createTubeSegment(
      barCenter.clone().add(new THREE.Vector3(-0.031, 0.022, side * 0.268)),
      barCenter.clone().add(new THREE.Vector3(-0.033, 0.023, side * 0.282)),
      0.0205,
      0.0205,
      accentMaterial,
      12
    );
    register(ring.geometry);
    parts.cockpit.add(ring);
  });

  // ── 7. SEATPOST & SADDLE ──────────────────────────────────────────────────
  const postTop = seatCluster.clone().add(new THREE.Vector3(-0.068, 0.24, 0));
  const seatpost = createTubeSegment(seatCluster, postTop, 0.016, 0.015, matteBlackMat, 14);
  register(seatpost.geometry);
  parts.saddle.add(seatpost);

  const saddleGeo = register(new THREE.BoxGeometry(0.24, 0.028, 0.135));
  const saddle = new THREE.Mesh(saddleGeo, matteBlackMat);
  saddle.position.copy(postTop).add(new THREE.Vector3(-0.015, 0.022, 0));
  saddle.scale.set(1, 0.72, 0.88);
  saddle.castShadow = true;
  parts.saddle.add(saddle);

  // Tag every part for fast raycast highlighting
  (Object.keys(parts) as BikePartId[]).forEach((id) => tagPart(parts[id], id));

  const explodeOffsets: Record<BikePartId, THREE.Vector3> = {
    frame: new THREE.Vector3(0, 0, 0),
    fork: new THREE.Vector3(0.32, 0.08, 0),
    shock: new THREE.Vector3(0, 0.22, 0.24),
    wheels: new THREE.Vector3(0, -0.26, 0),
    drivetrain: new THREE.Vector3(0, -0.05, 0.34),
    brakes: new THREE.Vector3(-0.05, 0.0, -0.34),
    cockpit: new THREE.Vector3(0.18, 0.34, 0),
    saddle: new THREE.Vector3(-0.18, 0.38, 0),
  };

  const basePositions: Record<BikePartId, THREE.Vector3> = {
    frame: new THREE.Vector3(),
    fork: new THREE.Vector3(),
    shock: new THREE.Vector3(),
    wheels: new THREE.Vector3(),
    drivetrain: new THREE.Vector3(),
    brakes: new THREE.Vector3(),
    cockpit: new THREE.Vector3(),
    saddle: new THREE.Vector3(),
  };

  const applyColor = (color: ColorOption) => {
    frameMaterial.color.set(color.hex);
    frameMaterial.metalness = color.metalness;
    frameMaterial.roughness = color.roughness;
    frameMaterial.clearcoat =
      color.finish === 'gloss' ? 0.95 : color.finish === 'satin' ? 0.45 : 0.15;
    frameMaterial.clearcoatRoughness = color.finish === 'gloss' ? 0.08 : 0.25;
    accentMaterial.color.set(color.accentHex);
    frameMaterial.needsUpdate = true;
  };

  const originalOpacityMap = new WeakMap<THREE.Material, number>();
  const setHighlight = (selected: BikePartId | null) => {
    (Object.keys(parts) as BikePartId[]).forEach((id) => {
      const grp = parts[id];
      const dim = selected !== null && selected !== id;
      grp.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = (child as THREE.Mesh).material;
          if (m instanceof THREE.MeshStandardMaterial) {
            if (!originalOpacityMap.has(m)) originalOpacityMap.set(m, m.opacity);
            if (!dim && selected === id) {
              m.emissive.setHex(0x5c1f04);
              m.emissiveIntensity = 0.55;
            } else {
              m.emissive.setHex(0x000000);
              m.emissiveIntensity = 0;
            }
          }
        }
      });
    });
  };

  return {
    root,
    parts,
    explodeOffsets,
    basePositions,
    frameMaterial,
    accentMaterial,
    wheelsToSpin,
    disposables,
    applyColor,
    setHighlight,
  };
}
