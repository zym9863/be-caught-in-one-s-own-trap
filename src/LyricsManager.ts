import { gsap } from 'gsap';
import { SceneManager } from './SceneManager';

interface LyricLine {
  time: number;
  text: string;
  action?: 'fog' | 'cocoon' | 'particles' | 'clear';
}

export class LyricsManager {
  private sceneManager: SceneManager;
  private lyricsElement: HTMLElement;
  private currentTime = 0;
  private isPlaying = false;
  private currentLyricIndex = 0;
  
  private lyrics: LyricLine[] = [
    { time: 0, text: "游走于谎言之中构建起来的朦胧", action: 'fog' },
    { time: 5000, text: "伪装坚强只是想逃避现实的冷漠" },
    { time: 10000, text: "是我作茧自缚", action: 'cocoon' },
    { time: 15000, text: "任由着回忆吞噬" },
    { time: 20000, text: "相信你 多轻浮的吻", action: 'particles' },
    { time: 25000, text: "还是会为你心跳不止" },
    { time: 30000, text: "想要挣脱 这无形的枷锁" },
    { time: 35000, text: "却发现越陷越深", action: 'cocoon' },
    { time: 40000, text: "在这寂静的夜里", action: 'clear' },
    { time: 45000, text: "只有月光见证着我的眼泪" }
  ];
  
  private startTime = 0;
  
  constructor(sceneManager: SceneManager, lyricsElement: HTMLElement) {
    this.sceneManager = sceneManager;
    this.lyricsElement = lyricsElement;
  }
  
  public start() {
    this.isPlaying = true;
    this.startTime = Date.now();
    this.currentTime = 0;
    this.currentLyricIndex = 0;
    this.update();
  }
  
  public pause() {
    this.isPlaying = false;
  }
  
  public resume() {
    this.isPlaying = true;
    this.startTime = Date.now() - this.currentTime;
    this.update();
  }
  
  public stop() {
    this.isPlaying = false;
    this.currentTime = 0;
    this.currentLyricIndex = 0;
    this.hideLyrics();
  }
  
  private update() {
    if (!this.isPlaying) return;
    
    this.currentTime = Date.now() - this.startTime;
    
    // 检查是否需要显示新的歌词
    if (this.currentLyricIndex < this.lyrics.length) {
      const currentLyric = this.lyrics[this.currentLyricIndex];
      
      if (this.currentTime >= currentLyric.time) {
        this.showLyric(currentLyric);
        this.executeSceneAction(currentLyric.action);
        this.currentLyricIndex++;
      }
    }
    
    // 检查是否已经播放完毕
    if (this.currentLyricIndex >= this.lyrics.length && 
        this.currentTime > this.lyrics[this.lyrics.length - 1].time + 5000) {
      this.onComplete();
      return;
    }
    
    requestAnimationFrame(() => this.update());
  }
  
  private showLyric(lyric: LyricLine) {
    // 淡出当前歌词
    gsap.to(this.lyricsElement, {
      opacity: 0,
      duration: 0.5,
      onComplete: () => {
        // 更新歌词文本
        this.lyricsElement.textContent = lyric.text;
        this.lyricsElement.classList.add('show');
        
        // 淡入新歌词
        gsap.to(this.lyricsElement, {
          opacity: 1,
          duration: 1,
          ease: "power2.out"
        });
      }
    });
  }
  
  private hideLyrics() {
    this.lyricsElement.classList.remove('show');
    gsap.to(this.lyricsElement, {
      opacity: 0,
      duration: 0.5
    });
  }
  
  private executeSceneAction(action?: string) {
    if (!action) return;
    
    switch (action) {
      case 'fog':
        this.sceneManager.showFog(0.8);
        break;
        
      case 'cocoon':
        this.sceneManager.hideFog();
        setTimeout(() => {
          this.sceneManager.growCocoon();
        }, 1000);
        break;
        
      case 'particles':
        this.sceneManager.hideParticles();
        setTimeout(() => {
          this.sceneManager.showParticles();
        }, 500);
        break;
        
      case 'clear':
        this.sceneManager.hideFog();
        this.sceneManager.hideParticles();
        break;
    }
  }
  
  private onComplete() {
    this.isPlaying = false;
    this.hideLyrics();
    
    // 通知体验完成
    const event = new CustomEvent('lyricsComplete');
    window.dispatchEvent(event);
  }
  
  public getCurrentTime(): number {
    return this.currentTime;
  }
  
  public getDuration(): number {
    if (this.lyrics.length === 0) return 0;
    return this.lyrics[this.lyrics.length - 1].time + 5000;
  }
  
  public getProgress(): number {
    const duration = this.getDuration();
    if (duration === 0) return 0;
    return Math.min(this.currentTime / duration, 1);
  }
}
