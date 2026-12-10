import {
  Component, OnInit, AfterViewInit, OnDestroy, ViewChild, ElementRef,
  AfterViewChecked, ChangeDetectorRef, Input, HostListener
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { Subscription } from 'rxjs';
import { NexoraAiChatbotService, ChatMessage, ParsedIntent, ConversationItem } from './nexora-ai-chatbot.service';

export interface ChatbotThemeConfig {
  themeId: 'indigo' | 'sapphire' | 'emerald' | 'amber' | 'violet';
  surfaceMode: 'light' | 'dark';
  bubbleRadius: 'curved' | 'rounded' | 'crisp';
  enableGlow: boolean;                      // legacy, unused by new UI
  fontSize: 'compact' | 'standard' | 'large';
  wallpaper: 'none' | 'dots' | 'grid';
  headerStyle: 'gradient' | 'frosted';      // legacy, unused by new UI
}

@Component({
  selector: 'app-nexora-ai-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './nexora-ai-chatbot.component.html',
  styleUrls: ['./nexora-ai-chatbot.component.scss']
})
export class NexoraAiChatbotComponent implements OnInit, AfterViewInit, AfterViewChecked, OnDestroy {
  @Input() tabId?: any;

  // Passed in by the ERP tab host; declared only so Angular stops throwing NG0303.
  // Not used by the chatbot logic.
  @Input() menuId?: any;
  @Input() state?: any;
  @Input() itemId?: any;
  @Input() title?: any;

  get isEmbeddedTab(): boolean {
    return this.tabId !== undefined && this.tabId !== null;
  }

  @ViewChild('chatBody') chatBody!: ElementRef<HTMLDivElement>;
  @ViewChild('userInput') userInputEl!: ElementRef<HTMLTextAreaElement>;

  isOpen = false;
  isMinimized = false;
  userMessage = '';
  messages: ChatMessage[] = [];
  isTyping = false;
  private shouldScroll = false;
  private userScrolledUp = false;
  private activeAnimationTimer: any = null;
  private activeAnimatingMsg: ChatMessage | null = null;
  private pendingDidYouMean: ParsedIntent | null = null;
  isFullScreen = false;
  conversationId = 'conv_' + Math.random().toString(36).substring(2, 9);

  // Scroll toggle and restore state
  showScrollToggle = false;
  isAtTop = true;
  savedScrollTop = 0;
  private isFirstOpen = true;

  // Phase 7: History, Actions, and Share state
  showHistory = false;
  conversations: ConversationItem[] = [];
  isLoadingConversations = false;
  historySearchQuery = '';
  editingConvId: string | null = null;
  editConvTitle = '';
  toastMessage: string | null = null;
  private toastTimeout: any = null;
  isReadOnlyShared = false;
  sharedChatTitle = '';

  // Theme & Appearance Customization State
  showThemePicker = false;
  themeConfig: ChatbotThemeConfig = {
    themeId: 'indigo',
    surfaceMode: 'light',
    bubbleRadius: 'curved',
    enableGlow: false,
    fontSize: 'standard',
    wallpaper: 'none',
    headerStyle: 'gradient'
  };

  readonly availableThemes = [
    { id: 'indigo', name: 'Royal Indigo', desc: 'Executive clarity & precision', hex: '#4f46e5' },
    { id: 'sapphire', name: 'Sapphire Blue', desc: 'Classic enterprise azure', hex: '#2563eb' },
    { id: 'emerald', name: 'Emerald Slate', desc: 'Financial ledger & growth', hex: '#059669' },
    { id: 'amber', name: 'Amber Gold', desc: 'High-contrast executive warmth', hex: '#d97706' },
    { id: 'violet', name: 'Obsidian Violet', desc: 'Modern signature Nexora violet', hex: '#7c3aed' }
  ];

  // Multi-DB Connection state
  dbConnections: any[] = [];
  selectedConnectionId: number | null = null;
  showDbModal = false;
  isSavingDb = false;
  newDbConn: any = {
    connection_name: '',
    db_server: 'localhost\\SQLEXPRESS',
    db_port: 1433,
    db_name: '',
    db_user: 'sa',
    db_password: '',
    is_default: false
  };

  // Fullscreen sidebar + department filter
  fullscreenSidebarOpen = false;
  activeModule = 'All';
  readonly erpModules = ['All', 'Sales', 'Purchase', 'Accounts', 'Inventory', 'Reports', 'Business Partners'];

  private readonly moduleKeywords: Record<string, string[]> = {
    'Sales': ['sale', 'order', 'quotation', 'invoice', 'target', 'enquir'],
    'Purchase': ['purchase', 'supplier', 'vendor'],
    'Accounts': ['balance', 'outstanding', 'aging', 'ledger', 'receivable', 'payment', 'collection', 'trial', 'profit', 'loss'],
    'Inventory': ['stock', 'item', 'warehouse', 'inventory'],
    'Reports': ['report', 'trial', 'profit', 'balance sheet', 'ledger', 'statement'],
    'Business Partners': ['customer', 'vendor', 'supplier', 'partner', 'debtor']
  };

  // Quick-action example question chips built from real data
  quickSuggestions: string[] = [
    'Top 10 customers by outstanding',
    'Pending sales orders',
    'Closing stock report',
    'Total sales this month'
  ];

  constructor(
    private chatService: NexoraAiChatbotService,
    private cdr: ChangeDetectorRef
  ) { }

  private openChatSub?: Subscription;
  private promptSub?: Subscription;
  private connSub?: Subscription;

  ngOnInit(): void {
    this.loadThemeConfig();
    this.selectedConnectionId = this.chatService.selectedConnectionId;
    if (this.isEmbeddedTab) {
      this.isOpen = true;
      this.isFullScreen = true;
      this.isMinimized = false;
      this.isFirstOpen = false;
      this.addWelcomeMessage();
      this.loadQuickSuggestions();
      this.loadConversations();
      this.loadDbConnections();
      this.connSub = this.chatService.selectedConnection$.subscribe((connId) => {
        if (this.selectedConnectionId !== connId) {
          this.selectedConnectionId = connId;
          this.resetChatForConnectionSwitch();
        }
      });
      const pending = this.chatService.consumePendingPrompt();
      if (pending) {
        setTimeout(() => this.sendMessage(pending), 150);
      }
      this.promptSub = this.chatService.promptTrigger$.subscribe((p) => {
        if (p) {
          this.chatService.consumePendingPrompt();
          this.sendMessage(p);
        }
      });
      return;
    }
    this.checkForSharedLink();
    this.addWelcomeMessage();
    this.loadQuickSuggestions();
    this.loadConversations();
    this.loadDbConnections();
    this.openChatSub = this.chatService.openChat$.subscribe((fullScreen) => {
      this.openChat(fullScreen);
    });
  }

  checkForSharedLink(): void {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      let shareToken = urlParams.get('chatbot_share');
      if (!shareToken && window.location.hash.includes('chatbot_share=')) {
        const hashQuery = window.location.hash.split('?')[1] || '';
        const hashParams = new URLSearchParams(hashQuery);
        shareToken = hashParams.get('chatbot_share');
      }

      if (shareToken) {
        this.isOpen = true;
        this.isReadOnlyShared = true;
        this.chatService.getShare(shareToken).subscribe({
          next: (res) => {
            if (res && res.snapshot) {
              const snap = res.snapshot;
              this.sharedChatTitle = res.share?.title || snap.conversation?.title || 'Shared ERP Report';
              const rawMsgs = snap.messages || [];
              if (rawMsgs.length > 0) {
                this.messages = rawMsgs.map((m: any) => ({
                  id: m.id || this.genId(),
                  role: m.role,
                  content: m.content,
                  table: m.table,
                  keyMetrics: m.keyMetrics,
                  timestamp: new Date(m.createdAt || new Date()),
                  version: m.version || 1,
                  _animatedOnce: true,
                  _isAnimating: false
                }));
              }
              this.showToast('Viewing shared conversation (Read-only)');
              this.cdr.detectChanges();
            }
          },
          error: (err) => {
            if (err?.status === 410) {
              this.showToast('This share link has expired or been revoked.');
            } else {
              this.showToast('Unable to load shared chat.');
            }
          }
        });
      }
    } catch (e) { }
  }

  loadQuickSuggestions(): void {
    this.chatService.getQuickSuggestions().subscribe({
      next: (res) => {
        if (res && res.suggestions && res.suggestions.length > 0) {
          this.quickSuggestions = res.suggestions;
          // Update welcome message suggestions on welcome screen
          if (this.messages.length > 0 && this.messages[0].role === 'assistant' && !this.messages[0].table) {
            this.messages[0].suggestions = [...this.quickSuggestions];
          }
          this.cdr.detectChanges();
        }
      },
      error: () => {
        // Keep default clean generic chips
      }
    });
  }

  ngAfterViewInit(): void {
    if (this.chatBody?.nativeElement) {
      this.chatBody.nativeElement.addEventListener('scroll', this.onScroll, { passive: true });
    }
    this.updateScrollToggleState();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
    this.updateScrollToggleState();
  }

  ngOnDestroy(): void {
    this.openChatSub?.unsubscribe();
    this.promptSub?.unsubscribe();
    this.connSub?.unsubscribe();
    this.stopTypingAnimation(true);
    if (this.chatBody?.nativeElement) {
      this.chatBody.nativeElement.removeEventListener('scroll', this.onScroll);
    }
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
  }

  private onScroll = (): void => {
    if (!this.chatBody?.nativeElement) return;
    const el = this.chatBody.nativeElement;
    this.savedScrollTop = el.scrollTop;
    const distanceFromBottom = el.scrollHeight - (el.scrollTop + el.clientHeight);
    this.userScrolledUp = distanceFromBottom > 48;
    const hasScrollableContent = el.scrollHeight > (el.clientHeight + 20);
    const atTop = el.scrollTop <= 24;

    if (this.showScrollToggle !== hasScrollableContent || this.isAtTop !== atTop) {
      this.showScrollToggle = hasScrollableContent;
      this.isAtTop = atTop;
      this.cdr.detectChanges();
    }
  };

  updateScrollToggleState(): void {
    if (!this.chatBody?.nativeElement) return;
    const el = this.chatBody.nativeElement;
    const hasScrollableContent = el.scrollHeight > (el.clientHeight + 20);
    const atTop = el.scrollTop <= 24;

    if (this.showScrollToggle !== hasScrollableContent || this.isAtTop !== atTop) {
      setTimeout(() => {
        this.showScrollToggle = hasScrollableContent;
        this.isAtTop = atTop;
        this.cdr.detectChanges();
      }, 0);
    }
  }

  onScrollToggleClick(): void {
    if (!this.chatBody?.nativeElement) return;
    const el = this.chatBody.nativeElement;
    if (this.isAtTop) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private restoreScrollPosition(): void {
    const target = this.savedScrollTop;
    setTimeout(() => {
      if (this.chatBody?.nativeElement) {
        this.chatBody.nativeElement.scrollTo({ top: target, behavior: 'auto' });
        this.updateScrollToggleState();
      }
      requestAnimationFrame(() => {
        if (this.chatBody?.nativeElement) {
          this.chatBody.nativeElement.scrollTo({ top: target, behavior: 'auto' });
          this.updateScrollToggleState();
        }
      });
    }, 0);
  }

  openChat(fullScreen: boolean = false): void {
    if (!this.isOpen) {
      this.isOpen = true;
    }
    if (fullScreen) {
      this.isFullScreen = true;
    }
    this.isMinimized = false;
    if (this.isFirstOpen) {
      this.isFirstOpen = false;
      this.shouldScroll = true;
    } else {
      this.restoreScrollPosition();
    }
    this.cdr.detectChanges();
    setTimeout(() => this.userInputEl?.nativeElement.focus(), 100);
  }

  toggleChat(): void {
    if (this.isOpen && this.chatBody?.nativeElement) {
      this.savedScrollTop = this.chatBody.nativeElement.scrollTop;
    }
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.isMinimized = false;
      if (this.isFirstOpen) {
        this.isFirstOpen = false;
        this.shouldScroll = true;
      } else {
        this.restoreScrollPosition();
      }
      setTimeout(() => this.userInputEl?.nativeElement.focus(), 100);
    }
  }

  minimizeChat(event?: MouseEvent): void {
    if (event) event.stopPropagation();
    if (!this.isMinimized && this.chatBody?.nativeElement) {
      this.savedScrollTop = this.chatBody.nativeElement.scrollTop;
    }
    this.isMinimized = !this.isMinimized;
    if (!this.isMinimized) {
      this.restoreScrollPosition();
    }
  }

  onHeaderClick(): void {
    if (this.isMinimized) {
      this.isMinimized = false;
      this.restoreScrollPosition();
    }
  }

  closeChat(event?: MouseEvent): void {
    if (event) event.stopPropagation();
    if (this.chatBody?.nativeElement) {
      this.savedScrollTop = this.chatBody.nativeElement.scrollTop;
    }
    this.isOpen = false;
    this.isMinimized = false;
  }

  toggleFullScreen(): void {
    this.isFullScreen = !this.isFullScreen;
    this.shouldScroll = true;
  }

  clearChat(): void {
    this.startNewChat();
  }

  /**
   * Helper: Build personalised greeting adapted to time of day, user name, and motivating line.
   */
  buildGreeting(userName: string): string {
    const hour = new Date().getHours();
    let timeGreeting = 'Good morning';
    if (hour >= 12 && hour < 17) {
      timeGreeting = 'Good afternoon';
    } else if (hour >= 17) {
      timeGreeting = 'Good evening';
    }

    const motivatingLines = [
      'Every number you check today brings clarity to tomorrow’s decisions.',
      'Small, accurate steps lead to big results. Let’s make today count.',
      'Clarity precedes mastery. Let’s uncover your key business numbers.',
      'Great businesses are built on accurate insights and timely decisions.',
      'Your focus shapes the day. What financial truth shall we uncover today?',
      'Precision today ensures confidence and success tomorrow.',
      'Every insight today paves the road to a more profitable tomorrow.',
      'Smart actions start with reliable facts. Let’s make today count.'
    ];

    const motivatingLine = motivatingLines[Math.floor(Math.random() * motivatingLines.length)];

    return `${timeGreeting}, ${userName}! 👋\n${motivatingLine}\n\nI'm Nexora Chatbot. Tell me what you need, like a customer's balance, enquiries, aging, sales or targets, and I'll fetch the details for you.`;
  }

  /**
   * Extract logged-in user's capitalized first name from localStorage (same as top-right avatar).
   */
  private getLoggedInUserName(): string {
    try {
      const raw = localStorage.getItem('currentUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        const fullName = parsed?.data?.user?.name || parsed?.name || '';
        const firstName = fullName.trim().split(' ')[0];
        if (firstName) {
          return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
        }
      }
    } catch (e) { }
    return 'there';
  }

  clearInput(): void {
    this.userMessage = '';
    if (this.userInputEl?.nativeElement) {
      this.userInputEl.nativeElement.value = '';
      this.userInputEl.nativeElement.style.height = 'auto';
    }
  }

  autoResizeInput(): void {
    const el = this.userInputEl?.nativeElement;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 104) + 'px';
  }

  get isAnimatingResponse(): boolean {
    return Boolean(this.activeAnimatingMsg && this.activeAnimatingMsg._isAnimating);
  }

  getVisibleContent(msg: ChatMessage): string {
    if (!msg) return '';
    if (msg._isAnimating && msg._displayedContent !== undefined) {
      return msg._displayedContent;
    }
    return msg.content || '';
  }

  stopTypingAnimation(revealFull = true): void {
    if (this.activeAnimationTimer) {
      clearTimeout(this.activeAnimationTimer);
      this.activeAnimationTimer = null;
    }
    if (this.activeAnimatingMsg) {
      this.activeAnimatingMsg._isAnimating = false;
      this.activeAnimatingMsg._animatedOnce = true;
      if (revealFull) {
        this.activeAnimatingMsg._displayedContent = this.activeAnimatingMsg.content;
      }
      this.activeAnimatingMsg = null;
    }
    this.isTyping = false;
    this.cdr.detectChanges();
  }

  private startTypewriterAnimation(msg: ChatMessage): void {
    if (!msg || msg.role !== 'assistant' || msg._animatedOnce) return;

    const fullText = String(msg.content || '');
    const prefersReducedMotion = typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!fullText || prefersReducedMotion) {
      msg._isAnimating = false;
      msg._animatedOnce = true;
      msg._displayedContent = fullText;
      this.shouldScroll = !this.userScrolledUp;
      this.cdr.detectChanges();
      return;
    }

    // Cancel any previous running animation cleanly so consecutive messages never collide
    this.stopTypingAnimation(true);

    const tokens = fullText.match(/\S+\s*/g) || [fullText];
    const totalTokens = tokens.length;
    const stepSize = totalTokens > 160 ? 3 : (totalTokens > 80 ? 2 : 1);

    msg._isAnimating = true;
    msg._animatedOnce = true;
    msg._displayedContent = '';
    this.activeAnimatingMsg = msg;

    let idx = 0;
    const tick = () => {
      if (!msg._isAnimating) return;
      idx = Math.min(idx + stepSize, totalTokens);
      msg._displayedContent = this.closeOpenMarkdown(tokens.slice(0, idx).join(''));

      if (!this.userScrolledUp) {
        this.scrollToBottom();
      }
      this.cdr.detectChanges();

      if (idx >= totalTokens) {
        msg._isAnimating = false;
        msg._displayedContent = fullText;
        this.activeAnimatingMsg = null;
        this.activeAnimationTimer = null;
        if (!this.userScrolledUp) {
          this.shouldScroll = true;
        }
        this.cdr.detectChanges();
        return;
      }

      const lastToken = tokens[idx - 1] || '';
      const baseDelay = totalTokens > 120 ? 14 : 24;
      const punctuationPause = /[.!?]\s*$/.test(lastToken) ? 28 : 0;
      const jitter = Math.floor(Math.random() * 14);
      this.activeAnimationTimer = setTimeout(tick, baseDelay + punctuationPause + jitter);
    };

    this.activeAnimationTimer = setTimeout(tick, 18);
  }

  private closeOpenMarkdown(partial: string): string {
    let out = partial;
    const fenceMatches = out.match(/```/g);
    if (fenceMatches && fenceMatches.length % 2 === 1) {
      out += '\n```';
    }
    const boldMatches = out.match(/\*\*/g);
    if (boldMatches && boldMatches.length % 2 === 1) {
      out += '**';
    }
    const inlineCodeMatches = out.replace(/```[\s\S]*?```/g, '').match(/`/g);
    if (inlineCodeMatches && inlineCodeMatches.length % 2 === 1) {
      out += '`';
    }
    return out;
  }

  isLatestAssistantMessage(msg: ChatMessage): boolean {
    if (!msg || msg.role !== 'assistant') return false;
    for (let i = this.messages.length - 1; i >= 0; i--) {
      if (this.messages[i].role === 'assistant') {
        return this.messages[i].id === msg.id;
      }
    }
    return false;
  }

  private addWelcomeMessage(): void {
    const userName = this.getLoggedInUserName();
    const welcome: ChatMessage = {
      id: this.genId(),
      role: 'assistant',
      content: this.buildGreeting(userName),
      suggestions: this.quickSuggestions,
      timestamp: new Date(),
      isGreeting: true,
      intent: 'GREETING',
      _animatedOnce: true,
      _isAnimating: false
    };
    this.messages.push(welcome);
  }

  sendMessage(text?: string): void {
    const msg = (text || this.userMessage).trim();
    if (!msg) return;
    this.clearInput();

    // If there's a pending did-you-mean confirmation
    if (this.pendingDidYouMean) {
      const confirmWords = ['yes', 'yeah', 'yep', 'sure', 'ok', 'okay', 'correct'];
      const denyWords = ['no', 'nope', 'nah', 'not'];
      const lower = msg.toLowerCase();

      if (confirmWords.some(w => lower.includes(w))) {
        const intent = this.pendingDidYouMean;
        this.pendingDidYouMean = null;
        this.pushUserMessage(msg);
        this.dispatchIntent(intent.payload?.possibleIntent);
        return;
      } else if (denyWords.some(w => lower.includes(w))) {
        this.pendingDidYouMean = null;
        this.pushUserMessage(msg);
        this.addBotMessage("No problem! Please rephrase your question and I'll try my best to help. 😊", this.quickSuggestions);
        return;
      }
    }

    this.pushUserMessage(msg);
    this.processMessage(msg);
  }

  onOptionClick(opt: any): void {
    if (!opt) return;
    this.clearInput();

    if (opt.type === 'entity_choice' || opt.pendingSpec) {
      const displayLabel = opt.label || opt.code || opt.value || 'Selected';
      this.pushUserMessage(displayLabel);
      this.processEntityChoice(opt);
    } else {
      this.sendMessage(opt.value || opt.label);
    }
  }

  private processEntityChoice(opt: any): void {
    this.isTyping = true;
    this.shouldScroll = true;

    // Loading indicator
    const loadingId = this.genId();
    this.messages.push({
      id: loadingId,
      role: 'assistant',
      content: `⏳ Fetching details from **Nexora Chatbot**...`,
      timestamp: new Date(),
      isLoading: true
    });
    this.shouldScroll = true;
    this.cdr.detectChanges();

    const payload = {
      type: 'entity_choice',
      entity: opt.entity,
      code: opt.code || opt.value,
      pendingSpec: opt.pendingSpec,
      label: opt.label
    };

    this.chatService.askChatbot(payload, this.conversationId).subscribe({
      next: (response: any) => {
        this.isTyping = false;
        this.messages = this.messages.filter(m => m.id !== loadingId);

        if (response?.conversationId) {
          this.conversationId = response.conversationId;
        }

        const followUpSuggestions = (response?.suggestions && response.suggestions.length)
          ? response.suggestions
          : undefined;

        const botMsg: ChatMessage = {
          id: response?.messageId || this.genId(),
          role: 'assistant',
          content: response?.reply || 'Here is what I found:',
          table: response?.table,
          keyMetrics: response?.keyMetrics,
          generatedQuery: response?.generatedQuery || null,
          options: response?.options,
          suggestions: followUpSuggestions,
          timestamp: new Date(),
          version: 1,
          currentVersionIndex: 0,
          versions: [{
            version: 1,
            content: response?.reply || 'Here is what I found:',
            table: response?.table,
            keyMetrics: response?.keyMetrics,
            generatedQuery: response?.generatedQuery || null,
            suggestions: followUpSuggestions
          }]
        };
        this.messages.push(botMsg);

        // Refresh recent entity chips in the row above the input box
        this.loadQuickSuggestions();
        this.loadConversations();

        this.userScrolledUp = false;
        this.startTypewriterAnimation(botMsg);
      },
      error: () => {
        this.isTyping = false;
        this.messages = this.messages.filter(m => m.id !== loadingId);
        this.addBotMessage(
          `I couldn't fetch that right now. Please try again.`,
          this.quickSuggestions
        );
        this.shouldScroll = true;
        this.cdr.detectChanges();
      }
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!this.isTyping && !this.isAnimatingResponse) {
        this.sendMessage();
      }
    }
  }

  private pushUserMessage(text: string): ChatMessage {
    this.userScrolledUp = false;
    const msg: ChatMessage = {
      id: this.genId(),
      role: 'user',
      content: text,
      timestamp: new Date(),
      version: 1,
      currentVersionIndex: 0,
      versions: [{
        version: 1,
        content: text
      }]
    };
    this.messages.push(msg);
    this.shouldScroll = true;
    return msg;
  }

  private processMessage(raw: string): void {
    const trimmed = raw.trim();
    if (!trimmed) return;

    // Quick client-side check for greetings
    if (/^(hi|hello|hey|good\s*(morning|evening|afternoon)|greetings|howdy)$/i.test(trimmed)) {
      this.isTyping = false;
      const userName = this.getLoggedInUserName();
      this.addBotMessage(
        this.buildGreeting(userName),
        this.quickSuggestions
      );
      return;
    }



    this.isTyping = true;
    this.shouldScroll = true;

    // Loading indicator
    const loadingId = this.genId();
    this.messages.push({
      id: loadingId,
      role: 'assistant',
      content: `⏳ Fetching details from **Nexora Chatbot**...`,
      timestamp: new Date(),
      isLoading: true
    });
    this.shouldScroll = true;
    this.cdr.detectChanges();

    // Call Backend Data-Retrieval Engine
    this.chatService.askChatbot(trimmed, this.conversationId).subscribe({
      next: (response: any) => {
        this.isTyping = false;
        this.messages = this.messages.filter(m => m.id !== loadingId);

        if (response?.conversationId) {
          this.conversationId = response.conversationId;
        }

        // Attach server userMessageId to last user message if returned
        if (response?.userMessageId) {
          const userMsgs = this.messages.filter(m => m.role === 'user');
          if (userMsgs.length > 0) {
            userMsgs[userMsgs.length - 1].id = response.userMessageId;
          }
        }

        const followUpSuggestions = (response?.suggestions && response.suggestions.length)
          ? response.suggestions
          : undefined;

        const botMsg: ChatMessage = {
          id: response?.messageId || this.genId(),
          role: 'assistant',
          content: response?.reply || 'Here is what I found:',
          table: response?.table,
          keyMetrics: response?.keyMetrics,
          generatedQuery: response?.generatedQuery || null,
          options: response?.options,
          suggestions: followUpSuggestions,
          timestamp: new Date(),
          version: 1,
          currentVersionIndex: 0,
          versions: [{
            version: 1,
            content: response?.reply || 'Here is what I found:',
            table: response?.table,
            keyMetrics: response?.keyMetrics,
            generatedQuery: response?.generatedQuery || null,
            suggestions: followUpSuggestions
          }]
        };
        this.messages.push(botMsg);

        // Refresh recent entity chips in the row above the input box
        this.loadQuickSuggestions();
        this.loadConversations();

        this.userScrolledUp = false;
        this.startTypewriterAnimation(botMsg);
      },
      error: () => {
        this.isTyping = false;
        this.messages = this.messages.filter(m => m.id !== loadingId);
        this.addBotMessage(
          `I couldn't fetch that right now. Please try again.`,
          this.quickSuggestions
        );
        this.shouldScroll = true;
        this.cdr.detectChanges();
      }
    });
  }

  private dispatchIntent(parsed: ParsedIntent): void {
    if (!parsed) return;

    // Announce spelling correction first
    if (parsed.correctedQuery) {
      this.addBotMessage(`🔤 I noticed a possible typo. Interpreting as: *"${parsed.correctedQuery}"*`);
    }

    switch (parsed.intent) {
      case 'greeting':
        this.isTyping = false;
        this.addBotMessage(
          `Hello! 👋 Great to see you. I'm **Nexora Chatbot** — your smart EFS assistant.\n\nHere are some things you can ask me:`,
          parsed.suggestions
        );
        break;

      case 'help':
        this.isTyping = false;
        this.showHelpMessage();
        break;

      case 'did_you_mean':
        this.isTyping = false;
        this.pendingDidYouMean = parsed;
        const intentLabel = this.chatService.getIntentLabel(parsed.payload?.possibleIntent?.intent || '');
        this.addBotMessage(
          `🤔 Did you mean: **"${intentLabel}"**?\n\nReply **Yes** to fetch it, or **No** to try a different query.`,
          parsed.suggestions
        );
        break;

      case 'unknown':
        this.isTyping = false;
        this.addBotMessage(
          `🤖 I didn't quite understand that. Could you rephrase? Here are some things I can help with:`,
          parsed.suggestions || this.quickSuggestions
        );
        break;

      default:
        if (parsed.apiEndpoint) {
          this.fetchReportData(parsed);
        } else {
          this.isTyping = false;
          this.addBotMessage(`I understood your request but couldn't map it to a report. Try rephrasing!`, this.quickSuggestions);
        }
        break;
    }

    this.shouldScroll = true;
    this.cdr.detectChanges();
  }

  private fetchReportData(parsed: ParsedIntent): void {
    const label = this.chatService.getIntentLabel(parsed.intent);
    const fromDate = parsed.payload?.fromDate || 'N/A';
    const toDate = parsed.payload?.toDate || 'N/A';
    const bpName = parsed.payload?.businessPartnerName;

    // Loading placeholder message
    const loadingId = this.genId();
    this.messages.push({
      id: loadingId,
      role: 'assistant',
      content: `⏳ Fetching **${label}**${bpName ? ` for *${bpName}*` : ''} from **${fromDate}** to **${toDate}**...`,
      timestamp: new Date(),
      isLoading: true
    });
    this.shouldScroll = true;
    this.cdr.detectChanges();

    this.chatService.callReportApi(parsed.apiEndpoint!, parsed.payload)
      .subscribe({
        next: (response: any) => {
          this.isTyping = false;
          // Remove loading msg
          this.messages = this.messages.filter(m => m.id !== loadingId);

          const raw = response?.data || response?.result || response || [];
          const dataArray: any[] = Array.isArray(raw) ? raw : [];

          if (dataArray.length === 0) {
            this.addBotMessage(
              `📭 No data found for **${label}**${bpName ? ` — *${bpName}*` : ''} between **${fromDate}** and **${toDate}**.\n\nTry adjusting your date range or customer name.`,
              parsed.suggestions
            );
          } else {
            const { columns, rows } = this.chatService.formatTableData(dataArray, parsed.intent);
            const summaryText = this.generateSummary(dataArray, parsed.intent, label, fromDate, toDate, bpName);

            const botMsg: ChatMessage = {
              id: this.genId(),
              role: 'assistant',
              content: summaryText,
              tableData: rows.slice(0, 50),
              tableColumns: columns,
              tableTitle: label,
              suggestions: parsed.suggestions,
              timestamp: new Date()
            };
            this.messages.push(botMsg);
            this.startTypewriterAnimation(botMsg);
          }
          if (!this.userScrolledUp) {
            this.shouldScroll = true;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.isTyping = false;
          this.messages = this.messages.filter(m => m.id !== loadingId);
          this.addBotMessage(
            `❌ Failed to fetch **${label}**. Please check your connection or try again.\n\n*Technical: ${err?.error?.message || err?.message || 'Unknown error'}*`,
            this.quickSuggestions
          );
          this.shouldScroll = true;
          this.cdr.detectChanges();
        }
      });
  }

  private generateSummary(data: any[], intent: string, label: string, from: string, to: string, bpName?: string): string {
    let summary = `✅ Here is the **${label}**`;
    if (bpName) summary += ` for *${bpName}*`;
    summary += ` (${from} → ${to}).\n\n`;
    summary += `📊 **${data.length}** record${data.length !== 1 ? 's' : ''} found.`;

    // Intent-specific summaries
    if (intent === 'customer_aging' || intent === 'supplier_aging') {
      const totalDue = data.reduce((s, r) => s + (parseFloat(r.balance_due) || 0), 0);
      const totalCollected = data.reduce((s, r) => s + (parseFloat(r.collected_amount) || 0), 0);
      summary += `\n💰 Total Balance Due: **${this.formatNum(totalDue)}**`;
      if (totalCollected > 0) summary += ` | Collected: **${this.formatNum(totalCollected)}**`;
    } else if (intent === 'gp_report') {
      const totalGP = data.reduce((s, r) => s + (parseFloat(r.gross_profit) || 0), 0);
      summary += `\n📈 Total Gross Profit: **${this.formatNum(totalGP)}**`;
    }

    if (data.length > 50) summary += `\n\n⚠️ Showing first **50** records.`;
    return summary;
  }

  private formatNum(n: number): string {
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private showHelpMessage(): void {
    const grouped = `
I can help you with your Nexora ERP data across these capability areas:

• **Customers and vendors**: Account balances, customer aging, top debtors, and customers with balance above an amount. (e.g. *"Balance of a customer"*, *"Customer aging"*)
• **Sales and purchase orders**: Pending sales orders, pending purchase orders, sales totals, and purchase spend. (e.g. *"Pending sales orders"*, *"Pending purchase orders"*)
• **Inventory & Stock**: Available stock of an item across warehouses. (e.g. *"Stock of IC2021ELITE"*, *"Available stock of an item"*)
• **Accounts and financial reports**: The six enabled reports (Trial Balance, Profit and Loss, Balance Sheet, Expenditure Consolidate, Expenditure Branch-wise Consolidate, General Ledger), plus incoming payments and collections. (e.g. *"Trial balance last month"*, *"Profit and loss statement"*, *"Balance sheet as of today"*, *"General ledger"*)
• **Employees and targets**: Sales by employee and salesperson financial year targets. (e.g. *"Sales of VinothKumar this month"*, *"My target"*)
• **Business counts**: Order, invoice, quotation, enquiry, user, and employee counts. (e.g. *"How many sales orders"*, *"Employees count"*)
    `.trim();

    this.addBotMessage(grouped, ['Balance of a customer', 'Pending sales orders', 'Trial balance last month']);
  }

  private addBotMessage(content: string, suggestions?: string[]): void {
    const botMsg: ChatMessage = {
      id: this.genId(),
      role: 'assistant',
      content,
      suggestions,
      timestamp: new Date()
    };
    this.messages.push(botMsg);
    this.userScrolledUp = false;
    this.startTypewriterAnimation(botMsg);
  }

  private scrollToBottom(): void {
    try {
      if (this.chatBody?.nativeElement) {
        this.chatBody.nativeElement.scrollTop = this.chatBody.nativeElement.scrollHeight;
        this.savedScrollTop = this.chatBody.nativeElement.scrollTop;
      }
    } catch (e) { }
  }

  formatMessage(content: string): string {
    if (!content) return '';
    // Escape raw HTML first to prevent broken markup during progressive reveal
    let text = String(content)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Extract fenced code blocks before inline formatting
    const codeBlocks: string[] = [];
    text = text.replace(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g, (_m, lang, code) => {
      const idx = codeBlocks.length;
      const langBadge = lang ? `<span class="cb-code-lang">${lang}</span>` : '';
      codeBlocks.push(`<pre class="cb-code-block">${langBadge}<code>${code.replace(/^\n+|\n+$/g, '')}</code></pre>`);
      return `@@CODEBLOCK_${idx}@@`;
    });

    // Extract inline code
    const inlineCodes: string[] = [];
    text = text.replace(/`([^`\n]+)`/g, (_m, code) => {
      const idx = inlineCodes.length;
      inlineCodes.push(`<code class="cb-inline-code">${code}</code>`);
      return `@@INLINECODE_${idx}@@`;
    });

    // Process block elements line by line (headings, lists, markdown tables)
    const lines = text.split('\n');
    const outLines: string[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Markdown table detection
      if (/^\s*\|.+\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:\-\|]+\|\s*$/.test(lines[i + 1])) {
        const headerCells = line.trim().slice(1, -1).split('|').map(c => c.trim());
        i += 2; // skip header + separator
        const bodyRows: string[][] = [];
        while (i < lines.length && /^\s*\|.+\|\s*$/.test(lines[i])) {
          bodyRows.push(lines[i].trim().slice(1, -1).split('|').map(c => c.trim()));
          i++;
        }
        const thead = `<thead><tr>${headerCells.map(h => `<th>${this.formatInline(h)}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${bodyRows.map(r => `<tr>${r.map(c => `<td>${this.formatInline(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
        outLines.push(`<div class="cb-md-table-wrap"><table class="cb-md-table">${thead}${tbody}</table></div>`);
        continue;
      }

      // Headings
      const h3 = line.match(/^###\s+(.+)$/);
      if (h3) { outLines.push(`<h4 class="cb-md-h3">${this.formatInline(h3[1])}</h4>`); i++; continue; }
      const h2 = line.match(/^##\s+(.+)$/);
      if (h2) { outLines.push(`<h3 class="cb-md-h2">${this.formatInline(h2[1])}</h3>`); i++; continue; }
      const h1 = line.match(/^#\s+(.+)$/);
      if (h1) { outLines.push(`<h2 class="cb-md-h1">${this.formatInline(h1[1])}</h2>`); i++; continue; }

      // Bullet list items (•, -, *)
      const ul = line.match(/^\s*(?:•|-|\*)\s+(.+)$/);
      if (ul) {
        outLines.push(`<div class="cb-md-li"><span class="cb-md-bullet">•</span><span>${this.formatInline(ul[1])}</span></div>`);
        i++;
        continue;
      }

      // Numbered list items
      const ol = line.match(/^\s*(\d+)\.\s+(.+)$/);
      if (ol) {
        outLines.push(`<div class="cb-md-li"><span class="cb-md-num">${ol[1]}.</span><span>${this.formatInline(ol[2])}</span></div>`);
        i++;
        continue;
      }

      if (line.trim() === '') {
        outLines.push('<div class="cb-md-spacer"></div>');
      } else {
        outLines.push(`<div class="cb-md-p">${this.formatInline(line)}</div>`);
      }
      i++;
    }

    let html = outLines.join('');
    html = html.replace(/@@INLINECODE_(\d+)@@/g, (_m, idx) => inlineCodes[Number(idx)] || '');
    html = html.replace(/@@CODEBLOCK_(\d+)@@/g, (_m, idx) => codeBlocks[Number(idx)] || '');
    return html;
  }

  private formatInline(text: string): string {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
  }

  getFriendlyColumn(col: string): string {
    return this.chatService.getFriendlyColumnName(col);
  }

  formatCellValue(val: any): string {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'number') {
      if (Number.isInteger(val) && val < 10000 && val > -10000) return val.toString();
      return val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    if (typeof val === 'string') {
      // Match ISO date string (e.g. 2026-10-17 or 2026-10-17T...)
      const dateMatch = val.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (dateMatch) {
        const y = parseInt(dateMatch[1], 10);
        const m = parseInt(dateMatch[2], 10) - 1;
        const d = parseInt(dateMatch[3], 10);
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${String(d).padStart(2, '0')}-${months[m]}-${y}`;
      }
      return val;
    }
    return String(val);
  }

  isNumericCol(col: string): boolean {
    const numericCols = ['balance_due', 'doc_total', 'aging_1', 'aging_2', 'aging_3', 'aging_4', 'aging_5',
      'collected_amount', 'debit_amount', 'credit_amount', 'closing_balance', 'opening_balance',
      'quantity', 'unit_price', 'line_total', 'tax_amount', 'gross_profit', 'total_amount',
      'Available Quantity', 'Stock Value', 'Account Balance', 'Total Sales', 'Invoices', 'Outstanding Balance'];
    return numericCols.includes(col);
  }

  isTotalRow(row: any): boolean {
    if (!row) return false;
    return Object.values(row).some(v =>
      typeof v === 'string' && /^total(\s*\([^\)]+\))?:?$/i.test(v.trim())
    );
  }

  getTableDataRows(msg: ChatMessage): any[] {
    const rawRows = (msg.table ? msg.table.rows : msg.tableData) || [];
    return rawRows.filter(r => !this.isTotalRow(r));
  }

  getTableTotalRow(msg: ChatMessage): any | null {
    const rawRows = (msg.table ? msg.table.rows : msg.tableData) || [];
    return rawRows.find(r => this.isTotalRow(r)) || null;
  }

  getTableColumns(msg: ChatMessage): string[] {
    return (msg.table ? msg.table.columns : msg.tableColumns) || [];
  }

  getPaginationState(msg: ChatMessage) {
    if (!msg._pageState) {
      const hasServerPagination = !this.isReadOnlyShared && !!msg.id && !!msg.table?.pagination;
      const total = hasServerPagination
        ? (msg.table?.pagination?.total ?? 0)
        : this.getTableDataRows(msg).length;
      const pageSize = hasServerPagination
        ? (msg.table?.pagination?.pageSize ?? 10)
        : 10;
      const page = hasServerPagination
        ? (msg.table?.pagination?.page ?? 1)
        : 1;

      msg._pageState = {
        page,
        pageSize,
        total,
        isLoading: false,
        isServerPaged: hasServerPagination
      };
    }
    return msg._pageState;
  }

  getPagedRows(msg: ChatMessage): any[] {
    const state = this.getPaginationState(msg);
    if (state.isServerPaged) {
      // In server-side pagination, the backend already returned the current page rows
      return this.getTableDataRows(msg);
    } else {
      // Client-side pagination (e.g. read-only shared snapshot or full table answers)
      const dataRows = this.getTableDataRows(msg);
      if (dataRows.length <= 10 && state.pageSize === 10) {
        return dataRows;
      }
      const start = (state.page - 1) * state.pageSize;
      return dataRows.slice(start, start + state.pageSize);
    }
  }

  getTotalPages(msg: ChatMessage): number {
    const state = this.getPaginationState(msg);
    return Math.max(1, Math.ceil(state.total / state.pageSize));
  }

  getShowingText(msg: ChatMessage): string {
    const state = this.getPaginationState(msg);
    if (state.total === 0) return 'Showing 0 of 0';
    const start = (state.page - 1) * state.pageSize + 1;
    const end = Math.min(state.page * state.pageSize, state.total);
    return `Showing ${start}-${end} of ${state.total}`;
  }

  shouldShowPagination(msg: ChatMessage): boolean {
    const state = this.getPaginationState(msg);
    return state.total > 10;
  }

  setPage(msg: ChatMessage, targetPage: number): void {
    const state = this.getPaginationState(msg);
    const totalPages = this.getTotalPages(msg);
    if (targetPage < 1 || targetPage > totalPages || targetPage === state.page || state.isLoading) {
      return;
    }

    if (state.isServerPaged && msg.id) {
      state.isLoading = true;
      this.chatService.getMessagePage(msg.id, targetPage, state.pageSize).subscribe({
        next: (res) => {
          state.isLoading = false;
          if (res?.table) {
            msg.table = res.table;
            state.page = res.pagination?.page || targetPage;
            state.total = res.pagination?.total ?? state.total;
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          state.isLoading = false;
          this.showToast('Failed to load page');
          this.cdr.detectChanges();
        }
      });
    } else {
      state.page = targetPage;
      this.cdr.detectChanges();
    }
  }

  onPageSizeChange(msg: ChatMessage, newSize: any): void {
    const size = parseInt(newSize, 10);
    if (isNaN(size) || size < 1) return;
    const state = this.getPaginationState(msg);
    state.pageSize = size;
    state.page = 1;

    if (state.isServerPaged && msg.id) {
      state.isLoading = true;
      this.chatService.getMessagePage(msg.id, 1, size).subscribe({
        next: (res) => {
          state.isLoading = false;
          if (res?.table) {
            msg.table = res.table;
            state.page = 1;
            state.total = res.pagination?.total ?? state.total;
          }
          this.cdr.detectChanges();
        },
        error: () => {
          state.isLoading = false;
          this.showToast('Failed to change page size');
          this.cdr.detectChanges();
        }
      });
    } else {
      this.cdr.detectChanges();
    }
  }

  getPageNumbers(msg: ChatMessage): (number | string)[] {
    const state = this.getPaginationState(msg);
    const currentPage = state.page;
    const totalPages = this.getTotalPages(msg);

    if (totalPages <= 5) {
      const pages: number[] = [];
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    const pages: (number | string)[] = [];
    if (currentPage <= 3) {
      for (let i = 1; i <= Math.min(3, totalPages); i++) pages.push(i);
      if (totalPages > 4) pages.push('...');
      else if (totalPages === 4) pages.push(4);
      pages.push(totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1);
      pages.push('...');
      for (let i = totalPages - 2; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      pages.push('...');
      pages.push(currentPage - 1);
      pages.push(currentPage);
      pages.push(currentPage + 1);
      pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  }

  copyTableToClipboard(msg: ChatMessage): void {
    const state = this.getPaginationState(msg);
    if (state.isServerPaged && msg.id) {
      msg._exporting = true;
      this.chatService.exportMessageTable(msg.id).subscribe({
        next: (res) => {
          msg._exporting = false;
          const table = res?.table || msg.table;
          const cols = table?.columns || this.getTableColumns(msg);
          const rows = table?.rows || [];
          const totalRow = this.getTableTotalRow(msg);
          this.executeCopyTsv(msg, cols, rows, totalRow);
          if (res?.truncated) {
            this.showToast('Exported first 5,000 rows');
          }
        },
        error: (err) => {
          msg._exporting = false;
          this.showToast('Failed to copy table: ' + (err?.error?.error || err.message));
        }
      });
    } else {
      const cols = this.getTableColumns(msg);
      const rows = this.getTableDataRows(msg);
      const totalRow = this.getTableTotalRow(msg);
      this.executeCopyTsv(msg, cols, rows, totalRow);
    }
  }

  private executeCopyTsv(msg: ChatMessage, cols: string[], rows: any[], totalRow?: any): void {
    if (!cols.length) return;
    const allRows = totalRow ? [...rows.filter(r => !this.isTotalRow(r)), totalRow] : rows;
    const headers = cols.map(c => this.getFriendlyColumn(c)).join('\t');
    const rowLines = allRows.map(r => cols.map(c => this.formatCellValue(r[c])).join('\t'));
    const tsv = [headers, ...rowLines].join('\r\n');

    const done = () => {
      msg._copied = true;
      this.cdr.detectChanges();
      setTimeout(() => {
        msg._copied = false;
        this.cdr.detectChanges();
      }, 2000);
    };

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(tsv).then(done).catch(() => {
        this.fallbackCopyText(tsv);
        done();
      });
    } else {
      this.fallbackCopyText(tsv);
      done();
    }
  }

  private fallbackCopyText(text: string): void {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } catch (e) { }
    document.body.removeChild(textarea);
  }

  exportTableToExcel(msg: ChatMessage): void {
    const state = this.getPaginationState(msg);
    if (state.isServerPaged && msg.id) {
      msg._exporting = true;
      this.chatService.exportMessageTable(msg.id).subscribe({
        next: (res) => {
          msg._exporting = false;
          const table = res?.table || msg.table;
          const cols = table?.columns || this.getTableColumns(msg);
          const rows = table?.rows || [];
          const totalRow = this.getTableTotalRow(msg);
          this.executeExportXlsx(msg, cols, rows, totalRow);
          if (res?.truncated) {
            this.showToast('Exported first 5,000 rows');
          }
        },
        error: (err) => {
          msg._exporting = false;
          this.showToast('Failed to export table: ' + (err?.error?.error || err.message));
        }
      });
    } else {
      const cols = this.getTableColumns(msg);
      const rows = this.getTableDataRows(msg);
      const totalRow = this.getTableTotalRow(msg);
      this.executeExportXlsx(msg, cols, rows, totalRow);
    }
  }

  private toExcelCell(val: any, col: string): { v: any; fmt?: string; num: boolean } {
    if (val === null || val === undefined || val === '') return { v: '', num: false };
    if (typeof val === 'number' && isFinite(val)) {
      const fmt = Number.isInteger(val) ? (this.isNumericCol(col) ? '#,##0' : '0') : '#,##0.00';
      return { v: val, fmt, num: true };
    }
    if (typeof val === 'string') {
      // "₹6,22,436.98 Dr" -> real number 622436.98 shown with ₹ and Dr/Cr via number format
      const m = val.trim().match(/^(-)?\s*(₹)?\s*(-)?([\d,]+(?:\.\d+)?)\s*(Dr|Cr)?$/i);
      if (m && (m[2] || m[5] || this.isNumericCol(col))) {
        const n = parseFloat(m[4].replace(/,/g, ''));
        if (!isNaN(n)) {
          const neg = !!(m[1] || m[3]);
          const sym = '';
          const suf = m[5] ? ` "${m[5].charAt(0).toUpperCase()}${m[5].charAt(1).toLowerCase()}"` : '';
          return { v: neg ? -n : n, fmt: `${sym}#,##0.00${suf}`, num: true };
        }
      }
    }
    return { v: this.formatCellValue(val), num: false };
  }

  private async executeExportXlsx(msg: ChatMessage, cols: string[], rows: any[], totalRow?: any): Promise<void> {
    if (!cols.length) return;
    try {
      const NAVY = 'FF1F3864';      // header band
      const TITLE_BLUE = 'FF1F4E79'; // title text
      const TOTAL_FILL = 'FFF2F2F2';
      const FONT = 'Calibri';

      const allRows = totalRow ? [...rows.filter(r => !this.isTotalRow(r)), totalRow] : rows;
      const totFlags = allRows.map(r => this.isTotalRow(r));
      const dataCount = totFlags.filter(f => !f).length;

      const rawTitle = String(msg.tableTitle || msg.table?.title || 'Data Export');
      const sheetName = rawTitle.replace(/[\\\/\?\*\[\]:]/g, ' ').trim().slice(0, 31) || 'Data';

      const headers = cols.map(c => String(this.getFriendlyColumn(c)));
      const parsed = allRows.map(r => cols.map(c => this.toExcelCell(r[c], c)));
      const colIsNum = cols.map((_, j) => {
        let nums = 0, texts = 0;
        parsed.forEach(row => { if (row[j].num) nums++; else if (row[j].v !== '') texts++; });
        return nums > 0 && nums >= texts;
      });
      const colIsCenter = headers.map((h, j) =>
        colIsNum[j] && /^(rank|sr\.?\s*no\.?|s\.?\s*no\.?|sl\.?\s*no\.?|#)$/i.test(h.trim()));

      // Key metrics line (like the "Period | Branch" line in the ERP reports)
      const metrics: string[] = ((msg as any).keyMetrics || [])
        .filter((k: any) => k && k.label && k.value !== undefined && k.value !== null && k.value !== '')
        .map((k: any) => `${k.label}: ${k.value}`);
      const hasMetrics = metrics.length > 0;
      const hdrRowNo = hasMetrics ? 5 : 4;

      const ExcelJS: any = await import('exceljs');
      const wb = new (ExcelJS.default || ExcelJS).Workbook();
      wb.creator = 'Nexora Chatbot';
      wb.created = new Date();

      const freeze = dataCount > 20;
      const ws = wb.addWorksheet(sheetName, {
        views: [{ showGridLines: true, ...(freeze ? { state: 'frozen', ySplit: hdrRowNo } : {}) }],
        pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
      });

      const alignFor = (j: number) =>
        colIsCenter[j]
          ? { vertical: 'middle', horizontal: 'center' }
          : colIsNum[j]
            ? { vertical: 'middle', horizontal: 'right', indent: 1 }
            : { vertical: 'middle', horizontal: 'left', indent: 1 };

      // Title + info lines (left un-merged so long text flows across empty cells)
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const now = new Date();
      const pad = (x: number) => String(x).padStart(2, '0');
      const stamp = `${pad(now.getDate())}-${months[now.getMonth()]}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

      ws.getCell(1, 1).value = rawTitle.toUpperCase();
      ws.getCell(1, 1).font = { name: FONT, size: 14, bold: true, color: { argb: TITLE_BLUE } };
      ws.getCell(1, 1).alignment = { vertical: 'middle', horizontal: 'left' };
      ws.getRow(1).height = 24;

      ws.getCell(2, 1).value = `Generated on ${stamp}  |  ${dataCount} record${dataCount !== 1 ? 's' : ''}`;
      ws.getCell(2, 1).font = { name: FONT, size: 11, color: { argb: 'FF000000' } };
      ws.getCell(2, 1).alignment = { vertical: 'middle', horizontal: 'left' };
      ws.getRow(2).height = 18;

      if (hasMetrics) {
        ws.getCell(3, 1).value = metrics.join('  |  ');
        ws.getCell(3, 1).font = { name: FONT, size: 11, color: { argb: 'FF000000' } };
        ws.getCell(3, 1).alignment = { vertical: 'middle', horizontal: 'left' };
        ws.getRow(3).height = 18;
      }

      // Header band
      const hdr = ws.getRow(hdrRowNo);
      hdr.height = 22;
      headers.forEach((h, j) => {
        const cell = hdr.getCell(j + 1);
        cell.value = h;
        cell.font = { name: FONT, size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
        cell.alignment = { ...alignFor(j), wrapText: true };
      });

      // Data rows + total row
      parsed.forEach((prow, i) => {
        const row = ws.getRow(hdrRowNo + 1 + i);
        const isTot = totFlags[i];
        row.height = isTot ? 20 : 18;
        prow.forEach((p, j) => {
          const cell = row.getCell(j + 1);
          cell.value = p.v;
          if (p.fmt) cell.numFmt = p.fmt;
          cell.font = { name: FONT, size: 10, bold: isTot, color: { argb: 'FF000000' } };
          cell.alignment = alignFor(j);
          if (isTot) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_FILL } };
            cell.border = {
              top: { style: 'thin', color: { argb: 'FF808080' } },
              bottom: { style: 'thin', color: { argb: 'FF808080' } }
            };
          }
        });
      });

      // Auto-fit column widths
      headers.forEach((h, j) => {
        let max = h.length;
        parsed.forEach(row => {
          const p = row[j];
          const len = typeof p.v === 'number'
            ? p.v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).length + 4
            : String(p.v ?? '').length;
          if (len > max) max = len;
        });
        ws.getColumn(j + 1).width = Math.min(Math.max(max + 4, colIsCenter[j] ? 9 : 13), 50);
      });

      ws.pageSetup.printTitlesRow = `${hdrRowNo}:${hdrRowNo}`;

      const cleanTitle = rawTitle.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
      const today = new Date().toISOString().slice(0, 10);
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cleanTitle}_${today}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      this.showToast('Failed to export Excel file');
    }
  }

  private escapeCsvCell(val: any): string {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  }

  // ═══════════════════════════════════════════════════════════════════
  // Phase 7: History Panel Management
  // ═══════════════════════════════════════════════════════════════════

  startNewChat(): void {
    this.messages = [];
    this.conversationId = 'conv_' + Math.random().toString(36).substring(2, 9);
    this.isReadOnlyShared = false;
    this.showHistory = false;
    this.showThemePicker = false;
    this.savedScrollTop = 0;
    this.isFirstOpen = true;
    this.addWelcomeMessage();
    this.loadQuickSuggestions();
    this.showToast('Started new chat');
    this.cdr.detectChanges();
  }

  toggleHistoryPanel(): void {
    if (!this.showHistory && this.chatBody?.nativeElement) {
      this.savedScrollTop = this.chatBody.nativeElement.scrollTop;
    }
    this.showHistory = !this.showHistory;
    if (this.showHistory) {
      this.showThemePicker = false;
      this.loadConversations();
    } else {
      this.restoreScrollPosition();
    }
  }

  loadConversations(): void {
    this.isLoadingConversations = true;
    this.chatService.getConversations().subscribe({
      next: (res) => {
        this.isLoadingConversations = false;
        this.conversations = res?.conversations || [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoadingConversations = false;
        this.cdr.detectChanges();
      }
    });
  }

  selectConversation(conv: ConversationItem): void {
    if (this.conversationId === conv.id && this.messages.length > 1) {
      this.showHistory = false;
      this.restoreScrollPosition();
      return;
    }

    this.clearInput();
    this.conversationId = conv.id;
    this.isReadOnlyShared = false;
    this.showHistory = false;
    this.isTyping = true;

    this.chatService.getConversation(conv.id).subscribe({
      next: (res) => {
        this.isTyping = false;
        if (res && res.messages && res.messages.length > 0) {
          this.stopTypingAnimation(false);
          this.messages = res.messages.map((m: any) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            table: m.table,
            keyMetrics: m.keyMetrics,
            generatedQuery: m.generatedQuery || m.spec?.generatedQuery || null,
            suggestions: m.suggestions || null,
            intent: m.intent,
            timestamp: new Date(m.createdAt || new Date()),
            version: m.version || 1,
            feedback: m.feedback || null,
            isGreeting: m.intent === 'GREETING',
            _animatedOnce: true,
            _isAnimating: false,
            currentVersionIndex: m.currentVersionIndex !== undefined ? m.currentVersionIndex : 0,
            versions: m.versions || [{
              id: m.id,
              version: m.version || 1,
              content: m.content,
              table: m.table,
              keyMetrics: m.keyMetrics,
              suggestions: m.suggestions || null
            }]
          }));
        } else {
          this.messages = [];
          this.addWelcomeMessage();
        }
        this.shouldScroll = true;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isTyping = false;
        this.showToast('Failed to load chat');
        this.cdr.detectChanges();
      }
    });
  }

  togglePin(conv: ConversationItem, event: MouseEvent): void {
    event.stopPropagation();
    const nextPin = !conv.isPinned;
    conv.isPinned = nextPin;
    this.chatService.updateConversation(conv.id, { isPinned: nextPin }).subscribe({
      next: () => {
        this.showToast(nextPin ? 'Chat pinned to top' : 'Chat unpinned');
        this.loadConversations();
      },
      error: () => {
        conv.isPinned = !nextPin;
        this.showToast('Failed to update pin');
        this.cdr.detectChanges();
      }
    });
  }

  contextMenu: { visible: boolean; x: number; y: number; conv: ConversationItem | null } = {
    visible: false,
    x: 0,
    y: 0,
    conv: null
  };

  openConvContextMenu(event: MouseEvent, conv: ConversationItem): void {
    event.preventDefault();
    event.stopPropagation();
    const menuWidth = 200;
    const menuHeight = 148;
    const maxX = Math.max(8, window.innerWidth - menuWidth - 8);
    const maxY = Math.max(8, window.innerHeight - menuHeight - 8);
    this.contextMenu = {
      visible: true,
      x: Math.min(event.clientX, maxX),
      y: Math.min(event.clientY, maxY),
      conv
    };
    this.cdr.detectChanges();
  }

  closeConvContextMenu(): void {
    if (!this.contextMenu.visible) return;
    this.contextMenu = { visible: false, x: 0, y: 0, conv: null };
    this.cdr.detectChanges();
  }

  runContextAction(action: 'pin' | 'rename' | 'delete', event?: Event): void {
    if (event) event.stopPropagation();
    const conv = this.contextMenu.conv;
    this.closeConvContextMenu();
    if (!conv) return;
    const syntheticEvent = (event || { stopPropagation: () => {} }) as MouseEvent;
    if (action === 'pin') {
      this.togglePin(conv, syntheticEvent);
    } else if (action === 'rename') {
      this.startRename(conv, syntheticEvent);
    } else if (action === 'delete') {
      this.deleteConv(conv, syntheticEvent);
    }
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.contextMenu.visible) {
      this.closeConvContextMenu();
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.contextMenu.visible) return;
    const key = event.key;
    if (key === 'Escape') {
      event.preventDefault();
      this.closeConvContextMenu();
    } else if (key === 'p' || key === 'P') {
      event.preventDefault();
      this.runContextAction('pin');
    } else if (key === 'r' || key === 'R') {
      event.preventDefault();
      this.runContextAction('rename');
    } else if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault();
      this.runContextAction('delete');
    }
  }

  startRename(conv: ConversationItem, event: MouseEvent): void {
    event.stopPropagation();
    this.editingConvId = conv.id;
    this.editConvTitle = conv.title || '';
  }

  saveRename(conv: ConversationItem, event?: Event): void {
    if (event) event.stopPropagation();
    const newTitle = (this.editConvTitle || '').trim();
    if (!newTitle) {
      this.editingConvId = null;
      return;
    }
    const oldTitle = conv.title;
    conv.title = newTitle;
    this.editingConvId = null;

    this.chatService.updateConversation(conv.id, { title: newTitle }).subscribe({
      next: () => {
        this.showToast('Chat renamed');
        this.cdr.detectChanges();
      },
      error: () => {
        conv.title = oldTitle;
        this.showToast('Failed to rename chat');
        this.cdr.detectChanges();
      }
    });
  }

  cancelRename(event?: Event): void {
    if (event) event.stopPropagation();
    this.editingConvId = null;
    this.editConvTitle = '';
  }

  deleteConv(conv: ConversationItem, event: MouseEvent): void {
    event.stopPropagation();

    Swal.fire({
      title: 'Delete chat?',
      text: `Delete chat "${conv.title}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'Cancel',
      customClass: {
        container: 'nexora-swal-container'
      }
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.chatService.deleteConversation(conv.id).subscribe({
        next: () => {
          this.conversations = this.conversations.filter(c => c.id !== conv.id);
          if (this.conversationId === conv.id) {
            this.startNewChat();
          } else {
            this.showToast('Chat deleted');
          }
          this.cdr.detectChanges();
        },
        error: () => {
          this.showToast('Failed to delete chat');
          this.cdr.detectChanges();
        }
      });
    });
  }

  get todayConversations(): ConversationItem[] {
    return this.filterConversationsByGroup('Today');
  }

  get yesterdayConversations(): ConversationItem[] {
    return this.filterConversationsByGroup('Yesterday');
  }

  get earlierConversations(): ConversationItem[] {
    return this.filterConversationsByGroup('Earlier');
  }

  private filterConversationsByGroup(group: 'Today' | 'Yesterday' | 'Earlier'): ConversationItem[] {
    const query = (this.historySearchQuery || '').trim().toLowerCase();
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayMidnight = todayMidnight - (24 * 60 * 60 * 1000);

    return this.conversations
      .filter(c => {
        if (query) {
          const matchesTitle = (c.title || '').toLowerCase().includes(query);
          const matchesSnippet = (c.lastSnippet || '').toLowerCase().includes(query);
          if (!matchesTitle && !matchesSnippet) return false;
        }

        const rawDate = c.updatedAt || c.createdAt;
        const d = new Date(rawDate);
        const itemMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

        if (group === 'Today') {
          return itemMidnight >= todayMidnight;
        } else if (group === 'Yesterday') {
          return itemMidnight === yesterdayMidnight;
        } else {
          return itemMidnight < yesterdayMidnight;
        }
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) {
          return a.isPinned ? -1 : 1;
        }
        const bTime = new Date(b.updatedAt || b.createdAt).getTime();
        const aTime = new Date(a.updatedAt || a.createdAt).getTime();
        return bTime - aTime;
      });
  }

  // ═══════════════════════════════════════════════════════════════════
  // Phase 7: Message Hover Actions & Versioning
  // ═══════════════════════════════════════════════════════════════════

  loadDbConnections(): void {
    this.chatService.getDbConnections().subscribe({
      next: (res) => {
        this.dbConnections = (res?.connections || []).map((c: any) => ({ ...c, id: Number(c.id) }));
        if (this.chatService.selectedConnectionId) {
          this.selectedConnectionId = Number(this.chatService.selectedConnectionId);
        }
      },
      error: () => {
        this.dbConnections = [];
      }
    });
  }

  private resetChatForConnectionSwitch(): void {
    this.messages = [];
    this.conversationId = 'conv_' + Math.random().toString(36).substring(2, 9);
    this.isReadOnlyShared = false;
    this.showHistory = false;
    this.savedScrollTop = 0;
    this.addWelcomeMessage();
    this.loadQuickSuggestions();
    this.loadConversations();
    this.cdr.detectChanges();
  }

  onConnectionChange(): void {
    this.chatService.setSelectedConnection(this.selectedConnectionId ? Number(this.selectedConnectionId) : null);
    this.resetChatForConnectionSwitch();
    const active = this.dbConnections.find(c => Number(c.id) === Number(this.selectedConnectionId));
    if (active) {
      this.showToast(`Switched DB to ${active.connection_name} (${active.db_name})`);
    }
  }

  saveNewDbConnection(): void {
    if (!this.newDbConn.connection_name || !this.newDbConn.db_server || !this.newDbConn.db_name || !this.newDbConn.db_user) {
      this.showToast('Please fill Connection Name, Server, Database, and User');
      return;
    }
    this.isSavingDb = true;
    this.chatService.createDbConnection(this.newDbConn).subscribe({
      next: (res) => {
        this.isSavingDb = false;
        if (res?.connection) {
          this.showToast(`Added ${res.connection.connection_name}`);
          this.selectedConnectionId = res.connection.id;
          this.chatService.selectedConnectionId = res.connection.id;
          this.newDbConn = {
            connection_name: '',
            db_server: 'localhost\\SQLEXPRESS',
            db_port: 1433,
            db_name: '',
            db_user: 'sa',
            db_password: '',
            is_default: false
          };
          this.loadDbConnections();
        }
      },
      error: (err) => {
        this.isSavingDb = false;
        this.showToast(err?.error?.message || 'Failed to save DB connection');
      }
    });
  }

  testDbConnectionItem(id: number): void {
    this.chatService.testDbConnection(id).subscribe({
      next: (res) => this.showToast(res?.message || 'Connection successful'),
      error: (err) => this.showToast(err?.error?.message || 'Connection failed')
    });
  }

  removeDbConnectionItem(id: number): void {
    this.chatService.deleteDbConnection(id).subscribe({
      next: () => {
        if (Number(this.selectedConnectionId) === Number(id)) {
          this.selectedConnectionId = null;
          this.chatService.selectedConnectionId = null;
        }
        this.loadDbConnections();
        this.showToast('Connection removed');
      }
    });
  }

  copyGeneratedQuery(msg: ChatMessage): void {
    if (!msg?.generatedQuery) return;
    this.copyTextToClipboard(msg.generatedQuery);
    msg._sqlCopied = true;
    this.cdr.detectChanges();
    setTimeout(() => {
      msg._sqlCopied = false;
      this.cdr.detectChanges();
    }, 2000);
  }

  copyMessageContent(msg: ChatMessage): void {
    if ((msg.table && msg.table.rows && msg.table.rows.length) || (msg.tableData && msg.tableData.length)) {
      this.copyTableToClipboard(msg);
      this.showToast('Table copied (tab-separated for Excel)');
    } else {
      const clean = (msg.content || '').replace(/<[^>]*>?/gm, '');
      this.copyTextToClipboard(clean);
      this.showToast('Message copied to clipboard');
    }
  }

  startEditMessage(msg: ChatMessage): void {
    msg._editing = true;
    msg._editText = msg.content;
  }

  cancelEditMessage(msg: ChatMessage): void {
    msg._editing = false;
    msg._editText = '';
  }

  submitEditMessage(msg: ChatMessage, event?: Event): void {
    if (event) event.preventDefault();
    const newText = (msg._editText || '').trim();
    if (!newText || newText === msg.content) {
      msg._editing = false;
      return;
    }

    // Find the paired assistant message right after the user message
    const idx = this.messages.findIndex(m => m === msg);
    let assistantMsg: ChatMessage | null = null;
    if (idx !== -1 && idx + 1 < this.messages.length && this.messages[idx + 1].role === 'assistant') {
      assistantMsg = this.messages[idx + 1];
    }

    if (!msg.versions || msg.versions.length === 0) {
      const existingReplyChain = assistantMsg ? [{
        id: assistantMsg.id,
        role: 'assistant' as const,
        content: assistantMsg.content,
        table: assistantMsg.table,
        keyMetrics: assistantMsg.keyMetrics,
        suggestions: assistantMsg.suggestions,
        intent: assistantMsg.intent,
        version: assistantMsg.version || 1,
        isCurrent: true,
        createdAt: new Date()
      }] : [];

      msg.versions = [{
        id: msg.id,
        version: msg.version || 1,
        content: msg.content,
        replyChain: existingReplyChain
      }];
    }

    msg._editing = false;
    this.isTyping = true;
    this.clearInput();
    this.showToast('Re-running question...');

    this.chatService.editMessage(msg.id, newText).subscribe({
      next: (res) => {
        this.isTyping = false;
        const newVer = res.version || (msg.version || 1) + 1;
        msg.version = newVer;
        msg.content = newText;
        const newUserId = res.userMessageId || msg.id;
        msg.id = newUserId;

        const newReplyObj = {
          id: res.messageId || this.genId(),
          role: 'assistant' as const,
          content: res.reply,
          table: res.table,
          keyMetrics: res.keyMetrics,
          generatedQuery: res.generatedQuery || null,
          suggestions: res.suggestions,
          intent: res.intent,
          version: 1,
          isCurrent: true,
          createdAt: new Date()
        };

        msg.versions?.push({
          id: newUserId,
          version: newVer,
          content: newText,
          replyChain: [newReplyObj]
        });
        msg.currentVersionIndex = (msg.versions?.length || 1) - 1;

        // Move the edited question & its new reply to the end so it appears as the latest turn
        const msgIdx = this.messages.indexOf(msg);
        if (msgIdx !== -1) {
          this.messages.splice(msgIdx, 1);
        }
        if (assistantMsg) {
          const aIdx = this.messages.indexOf(assistantMsg);
          if (aIdx !== -1) {
            this.messages.splice(aIdx, 1);
          }
          assistantMsg.content = res.reply;
          assistantMsg.table = res.table;
          assistantMsg.keyMetrics = res.keyMetrics;
          assistantMsg.generatedQuery = res.generatedQuery || null;
          assistantMsg.suggestions = res.suggestions;
          assistantMsg.intent = res.intent;
          assistantMsg.id = newReplyObj.id;
          assistantMsg.timestamp = new Date();
          assistantMsg.versions = [newReplyObj];
          assistantMsg.currentVersionIndex = 0;
          assistantMsg._animatedOnce = false;
          this.messages.push(msg, assistantMsg);
          this.startTypewriterAnimation(assistantMsg);
        } else {
          const addedMsg: ChatMessage = {
            ...newReplyObj,
            timestamp: new Date(),
            currentVersionIndex: 0,
            versions: [newReplyObj]
          };
          this.messages.push(msg, addedMsg);
          this.startTypewriterAnimation(addedMsg);
        }

        this.loadConversations();
        this.showToast('Question updated & answered');
        this.shouldScroll = true;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isTyping = false;
        this.showToast('Failed to edit question');
        this.cdr.detectChanges();
      }
    });
  }

  regenerateMessage(msg: ChatMessage): void {
    if (this.isTyping) return;
    this.isTyping = true;
    this.clearInput();
    this.showToast('Regenerating answer...');

    if (!msg.versions || msg.versions.length === 0) {
      msg.versions = [{
        id: msg.id,
        version: msg.version || 1,
        content: msg.content,
        table: msg.table,
        keyMetrics: msg.keyMetrics,
        suggestions: msg.suggestions,
        intent: msg.intent,
        isCurrent: true
      }];
    }

    this.chatService.regenerateMessage(msg.id).subscribe({
      next: (res) => {
        this.isTyping = false;
        const newVer = res.version || (msg.version || 1) + 1;
        msg.version = newVer;
        msg.content = res.reply;
        msg.table = res.table;
        msg.keyMetrics = res.keyMetrics;
        msg.generatedQuery = res.generatedQuery || null;
        msg.suggestions = res.suggestions;
        msg.intent = res.intent;
        msg.id = res.messageId || msg.id;

        const newReply = {
          id: res.messageId || msg.id,
          version: newVer,
          content: res.reply,
          table: res.table,
          keyMetrics: res.keyMetrics,
          generatedQuery: res.generatedQuery || null,
          suggestions: res.suggestions,
          intent: res.intent,
          isCurrent: true
        };

        msg.versions?.push(newReply);
        msg.currentVersionIndex = (msg.versions?.length || 1) - 1;

        // Sync with active user version's replyChain
        const idx = this.messages.findIndex(m => m === msg);
        if (idx > 0 && this.messages[idx - 1].role === 'user') {
          const userMsg = this.messages[idx - 1];
          const currUserVer = userMsg.versions?.[userMsg.currentVersionIndex || 0];
          if (currUserVer) {
            currUserVer.replyChain = msg.versions;
          }
        }

        this.showToast('Answer regenerated');
        this.userScrolledUp = false;
        msg._animatedOnce = false;
        this.startTypewriterAnimation(msg);
      },
      error: () => {
        this.isTyping = false;
        this.showToast('Failed to regenerate answer');
        this.cdr.detectChanges();
      }
    });
  }

  switchVersion(msg: ChatMessage, delta: number): void {
    this.clearInput();
    if (!msg.versions || msg.versions.length <= 1) return;
    const curr = msg.currentVersionIndex ?? (msg.versions.length - 1);
    const target = curr + delta;
    if (target < 0 || target >= msg.versions.length) return;

    msg.currentVersionIndex = target;
    const selectedVersion = msg.versions[target];

    if (msg.role === 'user') {
      msg.content = selectedVersion.content;
      if (selectedVersion.id) {
        msg.id = selectedVersion.id;
      }

      // Switch the paired assistant message right after this user message!
      const idx = this.messages.findIndex(m => m === msg);
      if (idx !== -1 && idx + 1 < this.messages.length && this.messages[idx + 1].role === 'assistant') {
        const assistantMsg = this.messages[idx + 1];
        const replyChain = selectedVersion.replyChain || [];
        if (replyChain.length > 0) {
          const activeReplyIdx = replyChain.findIndex((r: any) => r.isCurrent);
          const chosenReply = activeReplyIdx >= 0 ? replyChain[activeReplyIdx] : replyChain[replyChain.length - 1];
          assistantMsg.content = chosenReply.content;
          assistantMsg.table = chosenReply.table;
          assistantMsg.keyMetrics = chosenReply.keyMetrics;
          assistantMsg.suggestions = chosenReply.suggestions;
          assistantMsg.intent = chosenReply.intent;
          assistantMsg.id = chosenReply.id;
          assistantMsg.versions = replyChain;
          assistantMsg.currentVersionIndex = activeReplyIdx >= 0 ? activeReplyIdx : replyChain.length - 1;
          assistantMsg._isAnimating = false;
          assistantMsg._animatedOnce = true;
          assistantMsg._displayedContent = chosenReply.content;
        }
      }

      // Persist active version on the backend so reloads/history reopenings keep this version!
      if (selectedVersion.id) {
        this.chatService.setActiveVersion(selectedVersion.id).subscribe({ error: () => { } });
      }
    } else if (msg.role === 'assistant') {
      msg.content = selectedVersion.content;
      msg.table = selectedVersion.table;
      msg.keyMetrics = selectedVersion.keyMetrics;
      msg.suggestions = selectedVersion.suggestions;
      msg.intent = selectedVersion.intent;
      msg._isAnimating = false;
      msg._animatedOnce = true;
      msg._displayedContent = selectedVersion.content;
      if (selectedVersion.id) {
        msg.id = selectedVersion.id;
        this.chatService.setActiveVersion(selectedVersion.id).subscribe({ error: () => { } });
      }
    }

    this.cdr.detectChanges();
  }

  shareMessage(msg: ChatMessage): void {
    const title = (msg.content || 'Nexora ERP Insights').replace(/<[^>]*>?/gm, '').slice(0, 50);
    this.chatService.createShare({
      conversationId: this.conversationId,
      messageId: msg.id,
      title
    }).subscribe({
      next: (res) => {
        if (res && res.token) {
          const shareUrl = `${window.location.origin}${window.location.pathname}?chatbot_share=${res.token}`;
          this.copyTextToClipboard(shareUrl);
          this.showToast('Share link copied to clipboard!');
        } else {
          this.showToast('Failed to create share link');
        }
      },
      error: () => {
        this.showToast('Failed to create share link');
      }
    });
  }

  toggleFeedback(msg: ChatMessage, type: 'thumbs_up' | 'thumbs_down'): void {
    const newFeedback = msg.feedback === type ? 'none' : type;
    msg.feedback = newFeedback;

    this.chatService.saveFeedback(msg.id, newFeedback).subscribe({
      next: () => {
        if (newFeedback !== 'none') {
          this.showToast(newFeedback === 'thumbs_up' ? 'Helpful feedback saved 👍' : 'Feedback recorded 👎');
        }
        this.cdr.detectChanges();
      },
      error: () => {
        msg.feedback = null;
        this.showToast('Could not save feedback');
        this.cdr.detectChanges();
      }
    });
  }

  showToast(msg: string): void {
    this.toastMessage = msg;
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = setTimeout(() => {
      this.toastMessage = null;
      this.cdr.detectChanges();
    }, 2500);
    this.cdr.detectChanges();
  }

  copyTextToClipboard(text: string): void {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => this.fallbackCopyText(text));
    } else {
      this.fallbackCopyText(text);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // Theme & Appearance Customizer Methods
  // ═══════════════════════════════════════════════════════════════════

  toggleThemePicker(): void {
    if (!this.showThemePicker && this.chatBody?.nativeElement) {
      this.savedScrollTop = this.chatBody.nativeElement.scrollTop;
    }
    this.showThemePicker = !this.showThemePicker;
    if (this.showThemePicker) {
      this.showHistory = false;
    } else {
      this.restoreScrollPosition();
    }
  }

  selectTheme(themeId: any): void {
    this.themeConfig = { ...this.themeConfig, themeId };
    this.saveThemeConfig();
    this.showToast(`Applied ${this.getThemeName(themeId)}`);
    this.cdr.detectChanges();
  }

  setBubbleRadius(radius: 'curved' | 'rounded' | 'crisp'): void {
    this.themeConfig = { ...this.themeConfig, bubbleRadius: radius };
    this.saveThemeConfig();
    this.cdr.detectChanges();
  }

  toggleGlowEffect(): void {
    const nextGlow = !this.themeConfig.enableGlow;
    this.themeConfig = { ...this.themeConfig, enableGlow: nextGlow };
    this.saveThemeConfig();
    this.showToast(nextGlow ? 'Ambient neon glow enabled' : 'Neon glow disabled');
    this.cdr.detectChanges();
  }

  setFontSize(size: 'compact' | 'standard' | 'large'): void {
    this.themeConfig = { ...this.themeConfig, fontSize: size };
    this.saveThemeConfig();
    this.cdr.detectChanges();
  }

  setWallpaper(wallpaper: 'none' | 'dots' | 'grid'): void {
    this.themeConfig = { ...this.themeConfig, wallpaper };
    this.saveThemeConfig();
    this.cdr.detectChanges();
  }

  setHeaderStyle(headerStyle: 'gradient' | 'frosted'): void {
    this.themeConfig = { ...this.themeConfig, headerStyle };
    this.saveThemeConfig();
    this.cdr.detectChanges();
  }

  resetThemeDefaults(): void {
    this.themeConfig = {
      themeId: 'indigo',
      surfaceMode: 'light',
      bubbleRadius: 'curved',
      enableGlow: false,
      fontSize: 'standard',
      wallpaper: 'none',
      headerStyle: 'gradient'
    };
    this.saveThemeConfig();
    this.showToast('Theme reset to default');
    this.cdr.detectChanges();
  }

  private loadThemeConfig(): void {
    try {
      const saved = localStorage.getItem('nexora_chatbot_theme_settings');
      if (saved) {
        const merged: any = { ...this.themeConfig, ...JSON.parse(saved) };
        if (!this.availableThemes.some(t => t.id === merged.themeId)) merged.themeId = 'indigo';
        if (!['none', 'dots', 'grid'].includes(merged.wallpaper)) merged.wallpaper = 'none';
        if (!['light', 'dark'].includes(merged.surfaceMode)) merged.surfaceMode = 'light';
        this.themeConfig = merged as ChatbotThemeConfig;
      }
    } catch (e) { }
  }

  private saveThemeConfig(): void {
    try {
      localStorage.setItem('nexora_chatbot_theme_settings', JSON.stringify(this.themeConfig));
    } catch (e) { }
  }

  getThemeName(themeId: string): string {
    const t = this.availableThemes.find(x => x.id === themeId);
    return t ? t.name : themeId;
  }

  setSurfaceMode(mode: 'light' | 'dark'): void {
    this.themeConfig = { ...this.themeConfig, surfaceMode: mode };
    this.saveThemeConfig();
    this.cdr.detectChanges();
  }

  toggleFullscreenSidebar(): void {
    this.fullscreenSidebarOpen = !this.fullscreenSidebarOpen;
  }

  selectErpModule(mod: string): void {
    this.activeModule = mod;
  }

  /** Presentational only: narrows the welcome quick-queries by department. Falls back to all if nothing matches. */
  getFilteredSuggestions(msg: ChatMessage): string[] {
    const all = msg.suggestions || [];
    if (!msg.isGreeting || this.activeModule === 'All') return all;
    const keys = this.moduleKeywords[this.activeModule] || [];
    const matched = all.filter(s => keys.some(k => s.toLowerCase().includes(k)));
    return matched.length ? matched : all;
  }

  /** Recent conversations for the fullscreen rail (reuses existing grouping / search / pin sort). */
  get sidebarConversations(): ConversationItem[] {
    return [
      ...this.todayConversations,
      ...this.yesterdayConversations,
      ...this.earlierConversations
    ].slice(0, 15);
  }

  trackById(index: number, msg: ChatMessage): string {
    return msg.id;
  }

  private genId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}
