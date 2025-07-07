export class AudioManager {
  private audioContext?: AudioContext;
  private oscillator?: OscillatorNode;
  private gainNode?: GainNode;
  
  constructor() {
    this.initAudioContext();
  }
  
  private async initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.gainNode = this.audioContext.createGain();
      this.gainNode.connect(this.audioContext.destination);
      this.gainNode.gain.value = 0.1; // 低音量
    } catch (error) {
      console.warn('Audio context initialization failed:', error);
    }
  }
  
  public async playAmbientTone(frequency = 200, duration = 1000) {
    if (!this.audioContext || !this.gainNode) return;
    
    try {
      // 确保音频上下文是激活的
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      
      this.oscillator = this.audioContext.createOscillator();
      this.oscillator.type = 'sine';
      this.oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
      
      // 创建包络
      const envelope = this.audioContext.createGain();
      envelope.gain.setValueAtTime(0, this.audioContext.currentTime);
      envelope.gain.linearRampToValueAtTime(0.3, this.audioContext.currentTime + 0.1);
      envelope.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);
      
      this.oscillator.connect(envelope);
      envelope.connect(this.gainNode);
      
      this.oscillator.start();
      this.oscillator.stop(this.audioContext.currentTime + duration / 1000);
      
    } catch (error) {
      console.warn('Audio playback failed:', error);
    }
  }
  
  public setVolume(volume: number) {
    if (this.gainNode) {
      this.gainNode.gain.value = Math.max(0, Math.min(1, volume));
    }
  }
  
  public mute() {
    this.setVolume(0);
  }
  
  public unmute() {
    this.setVolume(0.1);
  }
  
  public dispose() {
    if (this.oscillator) {
      try {
        this.oscillator.stop();
        this.oscillator.disconnect();
      } catch (error) {
        // 忽略已停止的振荡器错误
      }
    }
    
    if (this.audioContext) {
      this.audioContext.close();
    }
  }
}
