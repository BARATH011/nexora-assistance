import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, of } from 'rxjs';
import { DattaConfig } from 'src/app/app-config';

export interface ChatMetric {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface MessageVersion {
  id?: string;
  version: number;
  content: string;
  table?: any;
  keyMetrics?: any;
  suggestions?: string[];
  options?: any[];
  intent?: string;
  generatedQuery?: string | null;
  isGreeting?: boolean;
  replyChain?: any[];
  isCurrent?: boolean;
}

export interface ConversationItem {
  id: string;
  title: string;
  isPinned: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  messageCount?: number;
  lastSnippet?: string;
  _editing?: boolean;
  _editTitle?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tableData?: any[];
  tableColumns?: string[];
  tableTitle?: string;
  keyMetrics?: ChatMetric[];
  suggestions?: string[];
  options?: { label: string; value: string; [key: string]: any }[];
  table?: {
    title?: string;
    columns: string[];
    rows: any[];
    pagination?: {
      total: number;
      page: number;
      pageSize: number;
      hasMore?: boolean;
    };
    truncated?: boolean;
    truncatedMessage?: string | null;
  };
  timestamp: Date;
  isLoading?: boolean;
  didYouMean?: string;
  generatedQuery?: string | null;
  _sqlCopied?: boolean;
  _sqlCollapsed?: boolean;
  _copied?: boolean;
  _exporting?: boolean;
  _pageState?: {
    page: number;
    pageSize: number;
    total: number;
    isLoading: boolean;
    isServerPaged: boolean;
  };
  version?: number;
  versions?: MessageVersion[];
  currentVersionIndex?: number;
  feedback?: 'thumbs_up' | 'thumbs_down' | 'none' | null;
  isGreeting?: boolean;
  intent?: string;
  _editing?: boolean;
  _editText?: string;
  _isAnimating?: boolean;
  _displayedContent?: string;
  _animatedOnce?: boolean;
}

export interface ParsedIntent {
  intent: string;
  apiEndpoint?: string;
  payload?: any;
  correctedQuery?: string;
  suggestions?: string[];
  requiresMoreInfo?: boolean;
  missingFields?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class NexoraAiChatbotService {

  private baseUrl = DattaConfig.apiUrl;
  public selectedConnectionId: number | null = (() => {
    const saved = localStorage.getItem('nexora_selected_connection_id');
    return saved && !isNaN(Number(saved)) ? Number(saved) : null;
  })();
  private selectedConnectionSubject = new BehaviorSubject<number | null>(this.selectedConnectionId);
  public selectedConnection$ = this.selectedConnectionSubject.asObservable();
  private openChatSubject = new Subject<boolean>();
  public openChat$ = this.openChatSubject.asObservable();
  private promptTriggerSubject = new Subject<string>();
  public promptTrigger$ = this.promptTriggerSubject.asObservable();
  private pendingPrompt: string | null = null;

  setSelectedConnection(id: number | null): void {
    this.selectedConnectionId = id ? Number(id) : null;
    if (this.selectedConnectionId) {
      localStorage.setItem('nexora_selected_connection_id', String(this.selectedConnectionId));
    } else {
      localStorage.removeItem('nexora_selected_connection_id');
    }
    this.selectedConnectionSubject.next(this.selectedConnectionId);
  }

  openChat(fullScreen: boolean = false): void {
    this.openChatSubject.next(fullScreen);
  }

  triggerPrompt(prompt: string): void {
    if (!prompt) return;
    this.pendingPrompt = prompt;
    this.promptTriggerSubject.next(prompt);
  }

  consumePendingPrompt(): string | null {
    const p = this.pendingPrompt;
    this.pendingPrompt = null;
    return p;
  }

  // ─── Module keyword map ────────────────────────────────────────────────────
  private readonly INTENT_MAP: { keywords: string[]; intent: string; endpoint?: string; label: string }[] = [
    { keywords: ['customer aging', 'customer age', 'aging report', 'customer due', 'cust aging'], intent: 'customer_aging', endpoint: 'reports/getCustomerAging', label: 'Customer Aging' },
    { keywords: ['balance sheet'], intent: 'balance_sheet', endpoint: 'reports/getBalanceSheet', label: 'Balance Sheet' },
    { keywords: ['profit loss', 'profit & loss', 'p&l', 'income statement'], intent: 'profit_loss', endpoint: 'reports/getProfitLossStatement', label: 'Profit & Loss Statement' },
    { keywords: ['trial balance'], intent: 'trial_balance', endpoint: 'reports/getTrialBalance', label: 'Trial Balance' },
    { keywords: ['general ledger', 'gl report', 'ledger report'], intent: 'general_ledger', endpoint: 'reports/getGeneralLedgerReport', label: 'General Ledger' },
    { keywords: ['expenditure', 'expense report', 'expenditure consolidate'], intent: 'expenditure', endpoint: 'reports/getExpenditure', label: 'Expenditure Consolidate' },
    { keywords: ['branchwise expenditure', 'expenditure branchwise'], intent: 'expenditure_branchwise', endpoint: 'reports/getExpenditureBranchwise', label: 'Expenditure Branch-wise Consolidate' },
    { keywords: ['customer balance', 'account balance', 'balance of'], intent: 'account_balance', label: 'Customer Balance' },
    { keywords: ['pending sales order', 'pending so', 'pending orders'], intent: 'pending_orders', label: 'Pending Sales Orders' },
    { keywords: ['pending purchase order', 'pending po'], intent: 'pending_purchase_orders', label: 'Pending Purchase Orders' },
    { keywords: ['stock of', 'available stock', 'item stock'], intent: 'stock_level', label: 'Stock of Item' },
    { keywords: ['employee sales', 'sales of employee'], intent: 'employee_sales', label: 'Employee Sales' },
    { keywords: ['incoming payment', 'customer collections'], intent: 'incoming_payments', label: 'Incoming Payments' }
  ];

  // Common misspelling map for Did-You-Mean
  private readonly SPELL_CORRECTIONS: { [key: string]: string } = {
    'ageing': 'aging', 'agign': 'aging',
    'costomer': 'customer', 'cusotmer': 'customer', 'custmor': 'customer',
    'invioce': 'invoice', 'inovice': 'invoice', 'invioces': 'invoices',
    'purchas': 'purchase', 'purches': 'purchase', 'purhcase': 'purchase',
    'suplier': 'supplier', 'supplir': 'supplier',
    'recivable': 'receivable', 'recievable': 'receivable', 'recievables': 'receivables',
    'ballance': 'balance', 'balalnce': 'balance', 'balence': 'balance',
    'stok': 'stock', 'sotck': 'stock', 'stocl': 'stock',
    'reprot': 'report', 'repotr': 'report', 'rport': 'report',
    'paymnet': 'payment', 'paymant': 'payment', 'payemnt': 'payment',
    'ledgr': 'ledger', 'legder': 'ledger',
    'journel': 'journal', 'jounral': 'journal', 'jornal': 'journal',
    'genral': 'general', 'genearl': 'general',
    'detaled': 'detailed', 'detaield': 'detailed', 'detaild': 'detailed',
    'enquiry': 'inquiry', 'enquery': 'inquiry', 'enqiry': 'inquiry',
    'employe': 'employee', 'empoyee': 'employee', 'emloyee': 'employee',
    'expnditure': 'expenditure', 'expenditur': 'expenditure', 'expentiture': 'expenditure',
    'proffit': 'profit', 'profi': 'profit', 'prfit': 'profit',
    'loos': 'loss', 'losse': 'loss',
    'invetory': 'inventory', 'inventoy': 'inventory', 'invntory': 'inventory',
    'warehous': 'warehouse', 'waerhouse': 'warehouse',
    'quatation': 'quotation', 'quotaion': 'quotation', 'qutation': 'quotation',
    'movemnet': 'movement', 'mvmt': 'movement', 'movment': 'movement',
    'conslidate': 'consolidate', 'consolidted': 'consolidated', 'consoldate': 'consolidate',
    'balnce sheet': 'balance sheet', 'balence sheet': 'balance sheet',
  };

  private getHeaders(): HttpHeaders {
    const headersObj: Record<string, string> = {
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'x-database': localStorage.getItem('db_name') || '',
      'Content-Type': 'application/json'
    };
    if (this.selectedConnectionId) {
      headersObj['x-chatbot-connection-id'] = String(this.selectedConnectionId);
    }
    return new HttpHeaders(headersObj);
  }

  /**
   * Fix common spelling mistakes in the user query
   */
  correctSpelling(query: string): { corrected: string; wasChanged: boolean } {
    let corrected = query.toLowerCase().trim();
    let wasChanged = false;

    Object.entries(this.SPELL_CORRECTIONS).forEach(([wrong, right]) => {
      if (corrected.includes(wrong)) {
        corrected = corrected.replace(new RegExp(wrong, 'gi'), right);
        wasChanged = true;
      }
    });

    return { corrected, wasChanged };
  }

  /**
   * Levenshtein distance for fuzzy matching
   */
  private levenshtein(a: string, b: string): number {
    const m = a.length, n = b.length;
    const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0)
    );
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  /**
   * Parse the user's natural language query into a structured intent
   */
  parseQuery(rawQuery: string): ParsedIntent {
    const { corrected, wasChanged } = this.correctSpelling(rawQuery);
    const lower = corrected.toLowerCase();

    // --- Greeting ---
    if (/^(hi|hello|hey|good\s*(morning|evening|afternoon)|greetings|howdy)/i.test(lower)) {
      return {
        intent: 'greeting',
        correctedQuery: wasChanged ? corrected : undefined,
        suggestions: ['Balance of a customer', 'Pending sales orders', 'Trial balance last month', 'Customer aging']
      };
    }

    // --- Help / List modules ---
    if (/help|what can you do|modules|features|available reports/i.test(lower)) {
      return { intent: 'help', correctedQuery: wasChanged ? corrected : undefined };
    }

    // --- Business Partner Account Balance / Receivable ---
    if (/(?:account\s*balance|balance|how\s*much.*owe|outstanding|due)/i.test(lower) &&
        !/(?:balance\s*sheet|trial\s*balance|stock\s*balance)/i.test(lower)) {
      const payload = this.extractPayload(lower, 'customer_receivable');
      return {
        intent: 'customer_receivable',
        apiEndpoint: 'reports/getCustomerReceviableAging',
        payload,
        correctedQuery: wasChanged ? corrected : undefined,
        suggestions: ['Balance of a customer', 'Pending sales orders', 'Customer aging']
      };
    }

    // --- Match intent by keywords ---
    let bestMatch: { intent: ParsedIntent; score: number } | null = null;

    for (const item of this.INTENT_MAP) {
      for (const kw of item.keywords) {
        if (lower.includes(kw)) {
          const payload = this.extractPayload(lower, item.intent);
          return {
            intent: item.intent,
            apiEndpoint: item.endpoint,
            payload,
            correctedQuery: wasChanged ? corrected : undefined,
            suggestions: this.getRelatedSuggestions(item.intent),
            requiresMoreInfo: this.needsMoreInfo(payload, item.intent),
            missingFields: this.getMissingFields(payload, item.intent)
          };
        }
        // Fuzzy match for keywords with distance <= 2
        const dist = this.levenshtein(lower, kw);
        const score = 1 - dist / Math.max(lower.length, kw.length);
        if (score > 0.75 && (!bestMatch || score > bestMatch.score)) {
          bestMatch = {
            score,
            intent: {
              intent: item.intent,
              apiEndpoint: item.endpoint,
              correctedQuery: kw,
              suggestions: this.getRelatedSuggestions(item.intent)
            }
          };
        }
      }
    }

    // Did you mean (fuzzy)
    if (bestMatch && bestMatch.score > 0.75) {
      return {
        intent: 'did_you_mean',
        correctedQuery: bestMatch.intent.correctedQuery,
        suggestions: bestMatch.intent.suggestions,
        payload: { possibleIntent: bestMatch.intent }
      };
    }

    return {
      intent: 'unknown',
      suggestions: ['Customer aging report', 'Purchase invoice report', 'Sales order report', 'Balance sheet', 'Stock movement report']
    };
  }

  /**
   * Extract date range, customer name, and other params from query
   */
  extractPayload(query: string, intent: string): any {
    const payload: any = {};

    // Extract dates — support: "from X to Y", "between X and Y", "1 june to 16 october", "June 1 to Oct 16"
    const dateRangePatterns = [
      /(?:from\s+)?(\d{1,2}[\s\-\/]\w+[\s\-\/]\d{2,4})\s+(?:to|till|until|-)\s+(\d{1,2}[\s\-\/]\w+[\s\-\/]\d{2,4})/i,
      /(?:from\s+)?(\w+\s+\d{1,2}(?:,?\s*\d{4})?)\s+(?:to|till|until|-)\s+(\w+\s+\d{1,2}(?:,?\s*\d{4})?)/i,
      /(?:from\s+)?(\d{4}-\d{2}-\d{2})\s+(?:to|till|until|-)\s+(\d{4}-\d{2}-\d{2})/i,
      /(?:from\s+)?(\d{1,2}\/\d{1,2}\/\d{2,4})\s+(?:to|till|-)\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
    ];

    for (const pattern of dateRangePatterns) {
      const match = query.match(pattern);
      if (match) {
        payload.fromDate = this.parseDate(match[1]);
        payload.toDate = this.parseDate(match[2]);
        break;
      }
    }

    // Single month/year
    const monthYearMatch = query.match(/(?:for|in|of)\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i);
    if (monthYearMatch && !payload.fromDate) {
      const month = monthYearMatch[1];
      const year = monthYearMatch[2];
      const d = new Date(`${month} 1, ${year}`);
      const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      payload.fromDate = d.toISOString().slice(0, 10);
      payload.toDate = lastDay.toISOString().slice(0, 10);
    }

    // Extract customer/supplier/partner name
    let bpCandidate: string | null = null;

    // Pattern 1: "... Alageasan business partner ..." or "... Alageasan customer ..."
    const beforeBpMatch = query.match(/(?:i\s*want\s*(?:the\s*)?|show\s*(?:me\s*)?(?:the\s*)?|get\s*(?:the\s*)?|find\s*(?:the\s*)?)?([a-z0-9][a-z0-9\s&\-\.]{2,30}?)\s+(?:business\s*partner|bp|customer|supplier|vendor|client)\b/i);
    if (beforeBpMatch && beforeBpMatch[1]) {
      const candidate = beforeBpMatch[1].replace(/^(?:i\s*want\s*(?:the\s*)?|the\s+|a\s+|an\s+)/i, '').trim();
      if (candidate.length > 2 && !['all', 'each', 'every', 'my', 'our'].includes(candidate.toLowerCase())) {
        bpCandidate = candidate;
      }
    }

    // Pattern 2: "for X", "of X", "customer X"
    if (!bpCandidate) {
      const bpMatch = query.match(/(?:of|for|customer|supplier|vendor|partner|client)\s+([a-z0-9][a-z0-9\s&\-\.]{2,40}?)(?:\s+(?:from|between|report|aging|invoice|account|balance)\b|$)/i);
      if (bpMatch && bpMatch[1]) {
        const candidate = bpMatch[1].replace(/^(?:the\s+|a\s+|an\s+)/i, '').trim();
        if (candidate.length > 2 && !['the', 'all', 'each', 'every', 'business partner'].includes(candidate.toLowerCase())) {
          bpCandidate = candidate;
        }
      }
    }

    if (bpCandidate) {
      payload.businessPartnerName = bpCandidate;
    }

    // Fallback date range: current month
    if (!payload.fromDate) {
      const today = new Date();
      payload.fromDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
      payload.toDate = today.toISOString().slice(0, 10);
    }

    // Intent-specific
    if (intent === 'customer_aging' || intent === 'supplier_aging' || intent === 'customer_receivable') {
      payload.intervalType = 'Days';
      payload.intervals = [30, 60, 90, 120, 150];
      payload.dateType = 'invoice_date';
      payload.agingDate = new Date().toISOString().slice(0, 10);
      payload.businessPartnerID = [];
      payload.branch_showroom_id = null;
      payload.sales_emp_id = null;
    }

    return payload;
  }

  private parseDate(raw: string): string {
    try {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);

      // Try "1 june 2024" or "june 1 2024" style — add current year if missing
      const withYear = raw + (raw.match(/\d{4}/) ? '' : ` ${new Date().getFullYear()}`);
      const d2 = new Date(withYear);
      if (!isNaN(d2.getTime())) return d2.toISOString().slice(0, 10);
    } catch { }
    return new Date().toISOString().slice(0, 10);
  }

  private needsMoreInfo(payload: any, intent: string): boolean {
    if (['customer_aging', 'supplier_aging', 'purchase_invoice', 'sales_order'].includes(intent)) {
      // We have defaults — no blocking needed, but can inform
      return false;
    }
    return false;
  }

  private getMissingFields(payload: any, intent: string): string[] {
    return [];
  }

  private getRelatedSuggestions(intent: string): string[] {
    const map: { [key: string]: string[] } = {
      'customer_aging': ['Balance of a customer', 'Pending sales orders', 'Trial balance last month'],
      'balance_sheet': ['Profit and loss statement', 'Trial balance for last month', 'General ledger', 'Expenditure consolidate report'],
      'trial_balance': ['Profit and loss statement', 'Balance sheet as of today', 'General ledger'],
      'profit_loss': ['Trial balance for last month', 'Balance sheet as of today', 'Expenditure consolidate report'],
      'general_ledger': ['Trial balance for last month', 'Balance sheet as of today', 'Profit and loss statement'],
      'expenditure': ['Expenditure branch-wise consolidate report', 'Profit and loss statement', 'Trial balance for last month'],
      'incoming_payments': ['Balance of a customer', 'Customer aging', 'Pending sales orders']
    };
    return map[intent] || ['Balance of a customer', 'Pending sales orders', 'Trial balance last month'];
  }

  /**
   * Nexora Chatbot: Natural language data-retrieval engine
   * POST /api/chatbot/ask
   */
  askChatbot(messageOrPayload: string | any, conversationId?: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/ask`;
    const body: any = typeof messageOrPayload === 'string'
      ? { message: messageOrPayload, conversationId }
      : { ...messageOrPayload, conversationId };
    if (this.selectedConnectionId) {
      body.connectionId = this.selectedConnectionId;
    }
    return this.http.post<any>(url, body, { headers: this.getHeaders() });
  }

  getDbConnections(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}nexora-connections`, { headers: this.getHeaders() });
  }

  createDbConnection(payload: any): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}nexora-connections`, payload, { headers: this.getHeaders() });
  }

  testDbConnection(id: number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}nexora-connections/${id}/test`, {}, { headers: this.getHeaders() });
  }

  deleteDbConnection(id: number): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}nexora-connections/${id}`, { headers: this.getHeaders() });
  }

  indexDbConnection(id: number): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}nexora-connections/${id}/index`, {}, { headers: this.getHeaders() });
  }

  getDbConnectionObjects(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}nexora-connections/${id}/objects`, { headers: this.getHeaders() });
  }

  /**
   * Phase 6: Fetch dynamic quick suggestion chips based on user's recent entities or real active entities
   * GET /api/chatbot/suggestions/recent
   */
  getQuickSuggestions(): Observable<{ suggestions: string[] }> {
    const url = `${this.baseUrl}chatbot/suggestions/recent`;
    return this.http.get<{ suggestions: string[] }>(url, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Fetch all conversations for the authenticated user
   * GET /api/chatbot/conversations
   */
  getConversations(): Observable<{ conversations: ConversationItem[] }> {
    const url = `${this.baseUrl}chatbot/conversations`;
    return this.http.get<{ conversations: ConversationItem[] }>(url, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Fetch conversation details and active messages
   * GET /api/chatbot/conversations/:id
   */
  getConversation(id: string): Observable<{ conversation: ConversationItem; messages: any[] }> {
    const url = `${this.baseUrl}chatbot/conversations/${encodeURIComponent(id)}`;
    return this.http.get<{ conversation: ConversationItem; messages: any[] }>(url, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Create a new conversation
   * POST /api/chatbot/conversations
   */
  createConversation(title?: string): Observable<ConversationItem> {
    const url = `${this.baseUrl}chatbot/conversations`;
    const body: any = { title };
    if (this.selectedConnectionId) {
      body.connectionId = this.selectedConnectionId;
    }
    return this.http.post<ConversationItem>(url, body, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Rename or pin/unpin conversation
   * PATCH /api/chatbot/conversations/:id
   */
  updateConversation(id: string, updates: { title?: string; isPinned?: boolean }): Observable<any> {
    const url = `${this.baseUrl}chatbot/conversations/${encodeURIComponent(id)}`;
    return this.http.patch<any>(url, updates, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Soft delete a conversation
   * DELETE /api/chatbot/conversations/:id
   */
  deleteConversation(id: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/conversations/${encodeURIComponent(id)}`;
    return this.http.delete<any>(url, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Edit a message (versioned edit)
   * POST /api/chatbot/messages/:id/edit
   */
  editMessage(id: string, message: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/messages/${encodeURIComponent(id)}/edit`;
    return this.http.post<any>(url, { message, connectionId: this.selectedConnectionId }, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Regenerate a message response
   * POST /api/chatbot/messages/:id/regenerate
   */
  regenerateMessage(id: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/messages/${encodeURIComponent(id)}/regenerate`;
    return this.http.post<any>(url, { connectionId: this.selectedConnectionId }, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Create a read-only share snapshot
   * POST /api/chatbot/shares
   */
  createShare(payload: { conversationId: string; messageId?: string; title?: string; expiresInHours?: number }): Observable<any> {
    const url = `${this.baseUrl}chatbot/shares`;
    return this.http.post<any>(url, payload, { headers: this.getHeaders() });
  }

  /**
   * Phase 7: Get read-only share link snapshot
   * GET /api/chatbot/shares/:token
   */
  getShare(token: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/shares/${encodeURIComponent(token)}`;
    return this.http.get<any>(url, { headers: this.getHeaders() });
  }

  /**
   * Submit thumbs up / down feedback
   * POST /api/chatbot/messages/:id/feedback
   */
  saveFeedback(id: string, feedback: 'thumbs_up' | 'thumbs_down' | 'none', notes?: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/messages/${encodeURIComponent(id)}/feedback`;
    return this.http.post<any>(url, { feedback, notes }, { headers: this.getHeaders() });
  }

  /**
   * Set active version of a message
   * POST /api/chatbot/messages/:id/version
   */
  setActiveVersion(id: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/messages/${encodeURIComponent(id)}/version`;
    return this.http.post<any>(url, {}, { headers: this.getHeaders() });
  }

  /**
   * Fetch table page for message
   * POST /api/chatbot/messages/:id/page
   */
  getMessagePage(id: string, page: number, pageSize: number): Observable<any> {
    const url = `${this.baseUrl}chatbot/messages/${encodeURIComponent(id)}/page`;
    return this.http.post<any>(url, { page, pageSize }, { headers: this.getHeaders() });
  }

  /**
   * Export all rows for message table
   * POST /api/chatbot/messages/:id/export
   */
  exportMessageTable(id: string): Observable<any> {
    const url = `${this.baseUrl}chatbot/messages/${encodeURIComponent(id)}/export`;
    return this.http.post<any>(url, {}, { headers: this.getHeaders() });
  }

  /**
   * Universal AI Question Answering API
   * Handles any kind of question with typos, fuzzy search, and rich answers
   */
  askAi(query: string): Observable<any> {
    const url = `${this.baseUrl}nexoraai/ask`;
    return this.http.post<any>(url, { query }, { headers: this.getHeaders() });
  }

  /**
   * Call the backend API for a given intent/endpoint
   */
  callReportApi(endpoint: string, payload: any): Observable<any> {
    const url = this.baseUrl + endpoint;
    return this.http.post<any>(url, payload, { headers: this.getHeaders() });
  }

  /**
   * Get all available module suggestions
   */
  getAllModules(): string[] {
    return this.INTENT_MAP.map(i => i.label);
  }

  /**
   * Find the intent label for display
   */
  getIntentLabel(intent: string): string {
    return this.INTENT_MAP.find(i => i.intent === intent)?.label || intent;
  }

  /**
   * Generate a formatted summary of table data for display
   */
  formatTableData(data: any[], intent: string): { columns: string[]; rows: any[] } {
    if (!data || data.length === 0) return { columns: [], rows: [] };

    const sample = data[0];
    let columns: string[] = [];
    let rows: any[] = data;

    if (intent === 'customer_aging' || intent === 'supplier_aging') {
      columns = ['card_name', 'balance_due', 'aging_1', 'aging_2', 'aging_3', 'aging_4', 'aging_5'];
      columns = columns.filter(c => sample.hasOwnProperty(c) || c === 'card_name');
    } else {
      // Generic: take first 8 keys
      columns = Object.keys(sample).filter(k =>
        !['id', '_id', 'showChildren', 'documents', 'opening_balance_collected'].includes(k)
      ).slice(0, 8);
    }

    return { columns, rows };
  }

  /**
   * Friendly column name mapping
   */
  getFriendlyColumnName(col: string): string {
    const map: { [key: string]: string } = {
      'card_name': 'Customer Name', 'card_code': 'Code', 'doc_num': 'Doc No',
      'doc_date': 'Date', 'doc_total': 'Total', 'balance_due': 'Balance Due',
      'collected_amount': 'Collected', 'aging_1': '0-30 Days', 'aging_2': '31-60 Days',
      'aging_3': '61-90 Days', 'aging_4': '91-120 Days', 'aging_5': '>120 Days',
      'invoice_date': 'Invoice Date', 'due_date': 'Due Date', 'supplier_name': 'Supplier',
      'item_name': 'Item', 'item_code': 'Item Code', 'quantity': 'Qty',
      'unit_price': 'Unit Price', 'line_total': 'Line Total', 'tax_amount': 'Tax',
      'branch_name': 'Branch', 'warehouse_name': 'Warehouse', 'status': 'Status',
      'doc_entry': 'Entry', 'ref_num': 'Ref No', 'remarks': 'Remarks',
      'debit_amount': 'Debit', 'credit_amount': 'Credit', 'closing_balance': 'Closing Balance',
      'opening_balance': 'Opening Balance', 'period': 'Period', 'year': 'Year',
    };
    return map[col] || col.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  constructor(private http: HttpClient) {}
}
