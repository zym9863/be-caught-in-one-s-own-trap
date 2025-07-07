import './style.css';
import { SceneManager } from './SceneManager';
import { LyricsManager } from './LyricsManager';
import { EchoWallManager } from './EchoWallManager';
import { AudioManager } from './AudioManager';
import { gsap } from 'gsap';

class App {
  private sceneManager?: SceneManager;
  private lyricsManager?: LyricsManager;
  private echoWallManager?: EchoWallManager;
  private audioManager?: AudioManager;
  
  // DOM 元素
  private startScreen!: HTMLElement;
  private experienceScreen!: HTMLElement;
  private echoScreen!: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private lyricsElement!: HTMLElement;
  private echoWall!: HTMLElement;
  private progressBar!: HTMLElement;
  
  // 控制元素
  private pauseBtn!: HTMLElement;
  private volumeBtn!: HTMLElement;
  private messageInput!: HTMLTextAreaElement;
  private submitBtn!: HTMLElement;
  
  // 状态
  private isPaused = false;
  private isMuted = false;
  
  constructor() {
    this.init();
  }
  
  private init() {
    this.getDOMElements();
    this.setupEventListeners();
    this.showStartScreen();
  }
  
  private getDOMElements() {
    this.startScreen = document.getElementById('startScreen')!;
    this.experienceScreen = document.getElementById('experienceScreen')!;
    this.echoScreen = document.getElementById('echoScreen')!;
    this.canvas = document.getElementById('canvas') as HTMLCanvasElement;
    this.lyricsElement = document.getElementById('lyrics')!;
    this.echoWall = document.getElementById('echoWall')!;
    this.progressBar = document.getElementById('progressBar')!;
    
    this.pauseBtn = document.getElementById('pauseBtn')!;
    this.volumeBtn = document.getElementById('volumeBtn')!;
    this.messageInput = document.getElementById('messageInput') as HTMLTextAreaElement;
    this.submitBtn = document.getElementById('submitMessage')!;
  }
  
  private setupEventListeners() {
    // 开始按钮
    document.getElementById('startButton')?.addEventListener('click', () => {
      this.startExperience();
    });
    
    // 控制按钮
    this.pauseBtn.addEventListener('click', () => {
      this.togglePause();
    });
    
    this.volumeBtn.addEventListener('click', () => {
      this.toggleMute();
    });
    
    // 回响墙相关
    this.submitBtn.addEventListener('click', () => {
      this.submitMessage();
    });
    
    this.messageInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.submitMessage();
      }
    });
    
    // 返回开始界面
    document.getElementById('backToStart')?.addEventListener('click', () => {
      this.showStartScreen();
    });
    
    // 体验完成事件
    window.addEventListener('lyricsComplete', () => {
      this.showEchoScreen();
    });
    
    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && this.lyricsManager) {
        e.preventDefault();
        this.togglePause();
      }
    });
  }
  
  private showStartScreen() {
    this.startScreen.classList.remove('hidden');
    this.experienceScreen.classList.add('hidden');
    this.echoScreen.classList.add('hidden');
    
    // 清理之前的实例
    if (this.sceneManager) {
      this.sceneManager.dispose();
      this.sceneManager = undefined;
    }
    
    if (this.lyricsManager) {
      this.lyricsManager.stop();
      this.lyricsManager = undefined;
    }
    
    if (this.audioManager) {
      this.audioManager.dispose();
      this.audioManager = undefined;
    }
  }
  
  private startExperience() {
    // 切换到体验界面
    this.startScreen.classList.add('hidden');
    this.experienceScreen.classList.remove('hidden');
    
    // 初始化音频管理器
    this.audioManager = new AudioManager();
    
    // 初始化3D场景
    this.sceneManager = new SceneManager(this.canvas);
    
    // 初始化歌词管理器
    this.lyricsManager = new LyricsManager(this.sceneManager, this.lyricsElement);
    
    // 开始渲染循环
    this.startRenderLoop();
    
    // 播放开始音效
    this.audioManager.playAmbientTone(150, 2000);
    
    // 显示操作提示
    this.showInteractionHint();
    
    // 延迟开始歌词播放，让用户适应场景
    setTimeout(() => {
      this.lyricsManager?.start();
    }, 3000);
  }
  
  private startRenderLoop() {
    const animate = (time: number) => {
      if (this.sceneManager) {
        this.sceneManager.render(time);
        
        // 更新进度条
        if (this.lyricsManager) {
          const progress = this.lyricsManager.getProgress();
          this.progressBar.style.width = `${progress * 100}%`;
        }
        
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }
  
  private togglePause() {
    if (!this.lyricsManager) return;
    
    this.isPaused = !this.isPaused;
    
    if (this.isPaused) {
      this.lyricsManager.pause();
      this.pauseBtn.textContent = '▶️';
    } else {
      this.lyricsManager.resume();
      this.pauseBtn.textContent = '⏸️';
    }
  }
  
  private toggleMute() {
    this.isMuted = !this.isMuted;
    this.volumeBtn.textContent = this.isMuted ? '🔇' : '🔊';
    
    if (this.audioManager) {
      if (this.isMuted) {
        this.audioManager.mute();
      } else {
        this.audioManager.unmute();
      }
    }
  }
  
  private showEchoScreen() {
    // 切换到回响墙界面
    this.experienceScreen.classList.add('hidden');
    this.echoScreen.classList.remove('hidden');
    
    // 播放过渡音效
    this.audioManager?.playAmbientTone(300, 1500);
    
    // 初始化回响墙
    if (!this.echoWallManager) {
      this.echoWallManager = new EchoWallManager(this.echoWall);
    }
    
    // 聚焦到输入框
    setTimeout(() => {
      this.messageInput.focus();
    }, 500);
  }
  
  private submitMessage() {
    const message = this.messageInput.value.trim();
    
    if (message.length === 0) {
      this.showInputError('请输入一些感受...');
      return;
    }
    
    if (message.length > 100) {
      this.showInputError('感受太长了，请精简一下（最多100字）');
      return;
    }
    
    if (this.echoWallManager?.addMessage(message)) {
      this.messageInput.value = '';
      this.showSubmitSuccess();
    } else {
      this.showInputError('提交失败，请重试');
    }
  }
  
  private showInputError(message: string) {
    const originalPlaceholder = this.messageInput.placeholder;
    this.messageInput.placeholder = message;
    this.messageInput.style.borderColor = '#ff6b6b';
    
    setTimeout(() => {
      this.messageInput.placeholder = originalPlaceholder;
      this.messageInput.style.borderColor = '';
    }, 3000);
  }
  
  private showSubmitSuccess() {
    const originalText = this.submitBtn.textContent;
    this.submitBtn.textContent = '✓ 已投入';
    this.submitBtn.style.background = 'linear-gradient(45deg, #28a745, #20c997)';
    
    setTimeout(() => {
      this.submitBtn.textContent = originalText;
      this.submitBtn.style.background = '';
    }, 2000);
    
    // 创建成功提示动画
    this.createSuccessAnimation();
  }
  
  private createSuccessAnimation() {
    const particle = document.createElement('div');
    particle.style.position = 'fixed';
    particle.style.left = '50%';
    particle.style.bottom = '20%';
    particle.style.width = '4px';
    particle.style.height = '4px';
    particle.style.background = '#a8dadc';
    particle.style.borderRadius = '50%';
    particle.style.pointerEvents = 'none';
    particle.style.transform = 'translate(-50%, -50%)';
    particle.style.zIndex = '1000';
    
    document.body.appendChild(particle);
    
    gsap.to(particle, {
      y: -200,
      opacity: 0,
      scale: 3,
      duration: 2,
      ease: "power2.out",
      onComplete: () => {
        document.body.removeChild(particle);
      }
    });
  }
  
  private showInteractionHint() {
    // 创建提示元素
    const hint = document.createElement('div');
    hint.style.position = 'absolute';
    hint.style.top = '20%';
    hint.style.left = '50%';
    hint.style.transform = 'translateX(-50%)';
    hint.style.color = 'rgba(255, 255, 255, 0.8)';
    hint.style.fontSize = '1rem';
    hint.style.textAlign = 'center';
    hint.style.pointerEvents = 'none';
    hint.style.zIndex = '100';
    hint.style.opacity = '0';
    hint.innerHTML = `
      <div style="margin-bottom: 10px;">💫 移动鼠标探索空间</div>
      <div style="margin-bottom: 10px;">🖱️ 点击迷雾可以拨开</div>
      <div>⚡ 按空格键暂停/继续</div>
    `;
    
    this.experienceScreen.appendChild(hint);
    
    // 淡入动画
    gsap.to(hint, {
      opacity: 1,
      duration: 1,
      delay: 0.5
    });
    
    // 3秒后淡出
    gsap.to(hint, {
      opacity: 0,
      duration: 1,
      delay: 3,
      onComplete: () => {
        if (hint.parentNode) {
          hint.parentNode.removeChild(hint);
        }
      }
    });
  }
}

// 启动应用
new App();
