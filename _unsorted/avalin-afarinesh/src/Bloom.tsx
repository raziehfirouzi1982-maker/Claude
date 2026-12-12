import {useMemo, useEffect} from 'react';
import {useThree, useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
export const BloomFX: React.FC<{strength?: number; radius?: number; threshold?: number}> = ({strength = 1.2, radius = 0.6, threshold = 0.6}) => {
  const {gl, scene, camera, size} = useThree();
  const [composer, bloom] = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    const b = new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), strength, radius, threshold);
    c.addPass(b); c.addPass(new OutputPass());
    return [c, b];
  }, [gl, scene, camera]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size]);
  bloom.strength = strength; bloom.radius = radius; bloom.threshold = threshold;
  useFrame(() => { composer.render(); }, 1);
  return null;
};
