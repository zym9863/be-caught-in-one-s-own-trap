import { gsap } from 'gsap';

interface EchoMessage {
  id: string;
  text: string;
  timestamp: number;
  x: number;
  y: number;
}

export class EchoWallManager {
  private container: HTMLElement;
  private messages: EchoMessage[] = [];
  private maxMessages = 50;
  
  constructor(container: HTMLElement) {
    this.container = container;
    this.loadMessages();
    this.addDefaultMessages();
    this.setupEventListeners();
  }
  
  private setupEventListeners() {
    // 定期更新消息位置
    setInterval(() => {
      this.updateMessagePositions();
    }, 5000);
  }
  
  public addMessage(text: string): boolean {
    if (text.trim().length === 0 || text.length > 100) {
      return false;
    }
    
    const message: EchoMessage = {
      id: this.generateId(),
      text: text.trim(),
      timestamp: Date.now(),
      x: Math.random() * 80 + 10, // 10% - 90%
      y: Math.random() * 80 + 10  // 10% - 90%
    };
    
    this.messages.push(message);
    
    // 限制消息数量
    if (this.messages.length > this.maxMessages) {
      const oldestMessage = this.messages.shift();
      if (oldestMessage) {
        this.removeMessageElement(oldestMessage.id);
      }
    }
    
    this.createMessageElement(message);
    this.saveMessages();
    
    return true;
  }
  
  private createMessageElement(message: EchoMessage) {
    const messageEl = document.createElement('div');
    messageEl.className = 'echo-message';
    messageEl.textContent = message.text;
    messageEl.setAttribute('data-id', message.id);
    
    // 设置初始位置
    messageEl.style.left = `${message.x}%`;
    messageEl.style.top = `${message.y}%`;
    messageEl.style.opacity = '0';
    messageEl.style.transform = 'scale(0.5)';
    
    // 添加点击交互
    messageEl.addEventListener('click', () => {
      this.highlightMessage(messageEl);
    });
    
    this.container.appendChild(messageEl);
    
    // 淡入动画
    gsap.to(messageEl, {
      opacity: 1,
      scale: 1,
      duration: 0.8,
      ease: "back.out(1.7)",
      delay: Math.random() * 0.5
    });
    
    // 随机浮动动画
    this.animateMessage(messageEl);
  }
  
  private animateMessage(element: HTMLElement) {
    const duration = 8 + Math.random() * 4; // 8-12秒
    const deltaX = (Math.random() - 0.5) * 20; // ±10%
    const deltaY = (Math.random() - 0.5) * 20; // ±10%
    
    gsap.to(element, {
      x: deltaX + '%',
      y: deltaY + '%',
      duration: duration,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true,
      delay: Math.random() * 2
    });
    
    // 透明度波动
    gsap.to(element, {
      opacity: 0.3,
      duration: 3 + Math.random() * 2,
      ease: "power2.inOut",
      repeat: -1,
      yoyo: true,
      delay: Math.random() * 3
    });
  }
  
  private highlightMessage(element: HTMLElement) {
    // 短暂高亮效果
    gsap.timeline()
      .to(element, {
        scale: 1.2,
        opacity: 1,
        duration: 0.3,
        ease: "power2.out"
      })
      .to(element, {
        scale: 1,
        duration: 0.3,
        ease: "power2.out"
      });
    
    // 涟漪效果
    this.createRippleEffect(element);
  }
  
  private createRippleEffect(element: HTMLElement) {
    const ripple = document.createElement('div');
    ripple.style.position = 'absolute';
    ripple.style.borderRadius = '50%';
    ripple.style.background = 'rgba(168, 218, 220, 0.3)';
    ripple.style.transform = 'scale(0)';
    ripple.style.pointerEvents = 'none';
    ripple.style.width = '20px';
    ripple.style.height = '20px';
    ripple.style.left = '50%';
    ripple.style.top = '50%';
    ripple.style.marginLeft = '-10px';
    ripple.style.marginTop = '-10px';
    
    element.appendChild(ripple);
    
    gsap.to(ripple, {
      scale: 10,
      opacity: 0,
      duration: 1,
      ease: "power2.out",
      onComplete: () => {
        if (ripple.parentNode) {
          ripple.parentNode.removeChild(ripple);
        }
      }
    });
  }
  
  private updateMessagePositions() {
    const messageElements = this.container.querySelectorAll('.echo-message');
    
    messageElements.forEach((element) => {
      const messageId = element.getAttribute('data-id');
      const message = this.messages.find(m => m.id === messageId);
      
      if (message) {
        // 轻微调整位置，避免重叠
        const newX = Math.max(10, Math.min(90, message.x + (Math.random() - 0.5) * 10));
        const newY = Math.max(10, Math.min(90, message.y + (Math.random() - 0.5) * 10));
        
        message.x = newX;
        message.y = newY;
        
        gsap.to(element, {
          left: `${newX}%`,
          top: `${newY}%`,
          duration: 2 + Math.random() * 2,
          ease: "power2.inOut"
        });
      }
    });
  }
  
  private removeMessageElement(messageId: string) {
    const element = this.container.querySelector(`[data-id="${messageId}"]`);
    if (element) {
      gsap.to(element, {
        opacity: 0,
        scale: 0.5,
        duration: 0.5,
        ease: "power2.in",
        onComplete: () => {
          if (element.parentNode) {
            element.parentNode.removeChild(element);
          }
        }
      });
    }
  }
  
  public loadMessages() {
    try {
      const saved = localStorage.getItem('echoWallMessages');
      if (saved) {
        const parsedMessages = JSON.parse(saved);
        
        // 只加载最近的消息（24小时内）
        const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
        this.messages = parsedMessages.filter((msg: EchoMessage) => 
          msg.timestamp > oneDayAgo
        );
        
        // 渲染现有消息
        this.messages.forEach(message => {
          setTimeout(() => {
            this.createMessageElement(message);
          }, Math.random() * 2000);
        });
      }
    } catch (error) {
      console.warn('Failed to load echo wall messages:', error);
      this.messages = [];
    }
  }
  
  private saveMessages() {
    try {
      localStorage.setItem('echoWallMessages', JSON.stringify(this.messages));
    } catch (error) {
      console.warn('Failed to save echo wall messages:', error);
    }
  }
  
  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
  
  public getMessageCount(): number {
    return this.messages.length;
  }
  
  public clear() {
    this.messages = [];
    this.container.innerHTML = '';
    localStorage.removeItem('echoWallMessages');
  }
  
  private addDefaultMessages() {
    // 只有在没有现有消息时才添加默认消息
    if (this.messages.length === 0) {
      const defaultMessages = [
        "有些束缚是自己给自己的...",
        "原来我也会为了一个人变得不像自己",
        "明知道是错的，却还是义无反顾",
        "那些说过的永远，都成了过眼云烟",
        "我在等一个不可能的答案",
        "有时候放手，比拥有更需要勇气",
        "爱过才知道心痛的滋味",
        "我们都是自己故事里的主角",
        "成长就是把哭声调成静音",
        "愿你被这世界温柔以待",
        "孤独是一个人的狂欢",
        "时间会冲淡一切，包括回忆",
        "每个人心里都有一座城",
        "有些话，适合埋在心里",
        "原来，告别是这样简单的事"
      ];
      
      const now = Date.now();
      const oneHourAgo = now - 60 * 60 * 1000;
      
      // 随机选择一些默认消息
      const selectedMessages = defaultMessages
        .sort(() => Math.random() - 0.5)
        .slice(0, 8)
        .map((text, index) => ({
          id: `default_${index}`,
          text,
          timestamp: oneHourAgo + index * 5 * 60 * 1000, // 每5分钟间隔
          x: Math.random() * 80 + 10,
          y: Math.random() * 80 + 10
        }));
      
      this.messages = selectedMessages;
      
      // 渲染默认消息
      selectedMessages.forEach((message, index) => {
        setTimeout(() => {
          this.createMessageElement(message);
        }, index * 200);
      });
    }
  }
}
