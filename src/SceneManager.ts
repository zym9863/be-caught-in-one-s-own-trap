import * as THREE from 'three';
import { gsap } from 'gsap';

export class SceneManager {
  public scene!: THREE.Scene;
  public camera!: THREE.PerspectiveCamera;
  public renderer!: THREE.WebGLRenderer;
  public canvas: HTMLCanvasElement;
  
  // 雾效果
  private fogMaterial!: THREE.ShaderMaterial;
  private fogGeometry!: THREE.PlaneGeometry;
  private fogMesh!: THREE.Mesh;
  
  // 茧丝线
  private cocoonLines: THREE.Line[] = [];
  private cocoonGroup!: THREE.Group;
  
  // 粒子系统
  private particleSystem!: THREE.Points;
  private particleGeometry!: THREE.BufferGeometry;
  private particleMaterial!: THREE.PointsMaterial;
  
  // 鼠标控制
  private mouse = new THREE.Vector2();
  private raycaster = new THREE.Raycaster();
  
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.init();
    this.setupEventListeners();
  }
  
  private init() {
    // 创建场景
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0a);
    
    // 创建相机
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 0, 5);
    
    // 创建渲染器
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // 设置基础光照
    this.setupLighting();
    
    // 初始化场景元素
    this.createFogEffect();
    this.createCocoonStructure();
    this.createParticleSystem();
  }
  
  private setupLighting() {
    // 环境光
    const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
    this.scene.add(ambientLight);
    
    // 主光源
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);
    
    // 点光源（营造氛围）
    const pointLight = new THREE.PointLight(0x457b9d, 0.5, 20);
    pointLight.position.set(0, 0, 3);
    this.scene.add(pointLight);
  }
  
  private createFogEffect() {
    // 自定义雾效果shader
    const fogVertexShader = `
      varying vec2 vUv;
      varying vec3 vPosition;
      
      void main() {
        vUv = uv;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
    
    const fogFragmentShader = `
      uniform float time;
      uniform float opacity;
      varying vec2 vUv;
      varying vec3 vPosition;
      
      // 简单噪声函数
      float noise(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
      }
      
      void main() {
        vec2 st = vUv * 3.0;
        float n = noise(st + time * 0.1);
        float n2 = noise(st * 2.0 - time * 0.05);
        
        float alpha = n * n2 * opacity;
        alpha *= smoothstep(0.0, 0.3, length(vUv - 0.5));
        
        gl_FragColor = vec4(0.3, 0.4, 0.6, alpha * 0.3);
      }
    `;
    
    this.fogMaterial = new THREE.ShaderMaterial({
      vertexShader: fogVertexShader,
      fragmentShader: fogFragmentShader,
      uniforms: {
        time: { value: 0 },
        opacity: { value: 0 }
      },
      transparent: true,
      blending: THREE.AdditiveBlending
    });
    
    this.fogGeometry = new THREE.PlaneGeometry(20, 20);
    this.fogMesh = new THREE.Mesh(this.fogGeometry, this.fogMaterial);
    this.fogMesh.position.z = -2;
    this.scene.add(this.fogMesh);
  }
  
  private createCocoonStructure() {
    this.cocoonGroup = new THREE.Group();
    
    // 创建茧的丝线结构
    const radius = 3;
    const segments = 60;
    const layers = 20;
    
    for (let layer = 0; layer < layers; layer++) {
      const points = [];
      const layerRadius = radius * (1 - layer / layers * 0.3);
      const verticalOffset = (layer / layers - 0.5) * 4;
      
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        const x = Math.cos(angle) * layerRadius;
        const y = Math.sin(angle) * layerRadius + verticalOffset;
        const z = Math.sin(layer * 0.3) * 0.5;
        
        points.push(new THREE.Vector3(x, y, z));
      }
      
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        linewidth: 1
      });
      
      const line = new THREE.Line(geometry, material);
      this.cocoonLines.push(line);
      this.cocoonGroup.add(line);
    }
    
    this.scene.add(this.cocoonGroup);
  }
  
  private createParticleSystem() {
    const particleCount = 200;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
      
      velocities[i * 3] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.02;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.02;
    }
    
    this.particleGeometry = new THREE.BufferGeometry();
    this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particleGeometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    
    this.particleMaterial = new THREE.PointsMaterial({
      color: 0xa8dadc,
      size: 0.05,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    
    this.particleSystem = new THREE.Points(this.particleGeometry, this.particleMaterial);
    this.scene.add(this.particleSystem);
  }
  
  private setupEventListeners() {
    window.addEventListener('resize', this.onWindowResize.bind(this));
    this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.canvas.addEventListener('click', this.onMouseClick.bind(this));
  }
  
  private onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  
  private onMouseMove(event: MouseEvent) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    // 轻微的相机移动跟随鼠标
    const targetX = this.mouse.x * 0.5;
    const targetY = this.mouse.y * 0.5;
    
    gsap.to(this.camera.position, {
      x: targetX,
      y: targetY,
      duration: 1,
      ease: "power2.out"
    });
  }
  
  private onMouseClick(_event: MouseEvent) {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // 检测是否点击了雾效果
    const intersects = this.raycaster.intersectObject(this.fogMesh);
    if (intersects.length > 0) {
      this.disperseFog(intersects[0].point);
    }
  }
  
  private disperseFog(_point: THREE.Vector3) {
    // 在点击点创建一个局部的雾散效果
    const originalOpacity = this.fogMaterial.uniforms.opacity.value;
    
    gsap.to(this.fogMaterial.uniforms.opacity, {
      value: originalOpacity * 0.3,
      duration: 0.5,
      ease: "power2.out",
      yoyo: true,
      repeat: 1
    });
  }
  
  // 场景动画方法
  public showFog(intensity: number = 1) {
    gsap.to(this.fogMaterial.uniforms.opacity, {
      value: intensity,
      duration: 2,
      ease: "power2.inOut"
    });
  }
  
  public hideFog() {
    gsap.to(this.fogMaterial.uniforms.opacity, {
      value: 0,
      duration: 2,
      ease: "power2.inOut"
    });
  }
  
  public growCocoon() {
    this.cocoonLines.forEach((line, index) => {
      gsap.to(line.material, {
        opacity: 0.6,
        duration: 3,
        delay: index * 0.1,
        ease: "power2.inOut"
      });
    });
    
    // 旋转茧结构
    gsap.to(this.cocoonGroup.rotation, {
      y: Math.PI * 2,
      duration: 10,
      repeat: -1,
      ease: "none"
    });
  }
  
  public showParticles() {
    gsap.to(this.particleMaterial, {
      opacity: 0.8,
      duration: 2,
      ease: "power2.inOut"
    });
    
    // 粒子动画
    this.animateParticles();
  }
  
  public hideParticles() {
    gsap.to(this.particleMaterial, {
      opacity: 0,
      duration: 2,
      ease: "power2.inOut"
    });
  }
  
  private animateParticles() {
    const positions = this.particleGeometry.attributes.position.array as Float32Array;
    const velocities = this.particleGeometry.attributes.velocity.array as Float32Array;
    
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] += velocities[i];
      positions[i + 1] += velocities[i + 1];
      positions[i + 2] += velocities[i + 2];
      
      // 边界检查
      if (Math.abs(positions[i]) > 10) velocities[i] *= -1;
      if (Math.abs(positions[i + 1]) > 10) velocities[i + 1] *= -1;
      if (Math.abs(positions[i + 2]) > 5) velocities[i + 2] *= -1;
    }
    
    this.particleGeometry.attributes.position.needsUpdate = true;
  }
  
  public render(time: number) {
    // 更新shader时间
    this.fogMaterial.uniforms.time.value = time * 0.001;
    
    // 动画粒子
    if (this.particleMaterial.opacity > 0) {
      this.animateParticles();
    }
    
    // 渲染场景
    this.renderer.render(this.scene, this.camera);
  }
  
  public dispose() {
    window.removeEventListener('resize', this.onWindowResize.bind(this));
    this.canvas.removeEventListener('mousemove', this.onMouseMove.bind(this));
    this.canvas.removeEventListener('click', this.onMouseClick.bind(this));
    
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        if (object.material instanceof THREE.Material) {
          object.material.dispose();
        }
      }
    });
    
    this.renderer.dispose();
  }
}
