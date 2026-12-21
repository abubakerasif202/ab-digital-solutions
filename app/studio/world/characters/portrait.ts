import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

function surfaces(root: THREE.Object3D) {
  const parts: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
  root.traverse(node => {
    if (node instanceof THREE.SkinnedMesh && node.material instanceof THREE.MeshStandardMaterial) parts.push(node);
  });
  return parts;
}

/** Geometry only. Keep the original skeleton, textures, pose and animation clock. */
export async function attachPortrait(root: THREE.Object3D, url: string) {
  const base = surfaces(root);
  const { scene } = await new GLTFLoader().loadAsync(url);
  const fine = surfaces(scene);
  const original = base.map(mesh => mesh.geometry);
  const extra = fine.find(mesh => mesh.material.name === "Tailoring");
  const replacements = base.map(mesh => fine.find(part => part.material.name === mesh.material.name));
  for (const part of fine) {
    part.skeleton.dispose();
    part.material.dispose();
  }
  if (!extra || !base.length || replacements.some(part => !part) || fine.length !== base.length+1) {
    fine.forEach(part => part.geometry.dispose());
    throw Error("Incompatible Studio portrait");
  }
  const detail = base[0].clone(false);
  detail.geometry = extra.geometry;
  detail.material = new THREE.MeshStandardMaterial({ vertexColors:true, side:THREE.DoubleSide, roughness:.48 });
  detail.skeleton = base[0].skeleton;
  detail.userData.studioOcclusion = false;
  detail.visible = false;
  base[0].parent!.add(detail);
  const show = (near: boolean) => {
    if (detail.visible === near) return;
    detail.visible = near;
    base.forEach((mesh,index) => { mesh.geometry = near ? replacements[index]!.geometry : original[index]; });
  };
  return { show, dispose() {
    show(false);
    detail.removeFromParent();
    detail.material.dispose();
    fine.forEach(part => part.geometry.dispose());
  } };
}

export function portraitRange(root: THREE.Object3D, url: string, invalidate: () => void) {
  let model: Awaited<ReturnType<typeof attachPortrait>> | undefined;
  let pending = false, disposed = false, near = false;
  const position = new THREE.Vector3();
  const head = root.getObjectByName("Bip01_Head");
  return {
    update(camera: THREE.Camera, enabled: boolean) {
      if (!head || disposed) return;
      near = enabled && head.getWorldPosition(position).distanceToSquared(camera.position) < (near ? 10.24 : 6.25);
      model?.show(near);
      if (!near || pending || model) return;
      pending = true;
      void attachPortrait(root,url).then(value => {
        if (disposed) { value.dispose(); return; }
        model = value;
        model.show(near);
        invalidate();
      }).catch(() => { if (!disposed) console.warn("Studio portrait unavailable",url); });
    },
    dispose() { disposed = true; model?.dispose(); },
  };
}
