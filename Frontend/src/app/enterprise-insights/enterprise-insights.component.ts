import { Component, OnDestroy, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';
import { NexoraAiChatbotService } from 'src/app/nexora-ai-chatbot/nexora-ai-chatbot.service';
import { NexoraAiChatbotComponent } from 'src/app/nexora-ai-chatbot/nexora-ai-chatbot.component';
import { DatabaseConnectionsComponent } from 'src/app/database-connections/database-connections.component';
import { DatameshExplorerComponent } from 'src/app/datamesh-explorer/datamesh-explorer.component';

export interface InsightGroup {
  id: string;
  title: string;
  description: string;
  badge: string;
  dashboardCountLabel: string;
  accent: string;
  icon: string;
  highlightMetric?: string;
  highlightLabel?: string;
}

export interface InsightGroupDetail {
  groupId: string;
  title: string;
  kpis: { label: string; value: string; highlight?: boolean }[];
  chatbotPrompts: string[];
}

@Component({
  selector: 'app-enterprise-insights',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './enterprise-insights.component.html',
  styleUrls: ['./enterprise-insights.component.scss']
})
export class EnterpriseInsightsComponent implements OnInit, OnDestroy {
  @Input() tabId?: any;
  @Input() state?: any;
  @Input() itemId?: any;
  @Input() title?: any;
  @Input() menuId?: any;
  private connSub?: Subscription;

  private baseUrl = DattaConfig.apiUrl;

  branches: { id: number; name: string }[] = [];
  selectedBranchId = 'all';
  groups: InsightGroup[] = [];
  groupDetailsMap: Record<string, InsightGroupDetail> = {};
  selectedGroup: InsightGroup | null = null;
  groupDetail: InsightGroupDetail | null = null;

  aiQuestion = '';
  isCollapsed = false;
  isLoading = false;
  isLoadingDetail = false;
  errorMessage = '';

  readonly quickAiPrompts: string[] = [
    'Total sales this month',
    'Top 10 customers by outstanding',
    'Pending sales orders',
    'Closing stock report'
  ];

  constructor(
    private http: HttpClient,
    private tabService: TabService,
    private chatService: NexoraAiChatbotService
  ) {}

  ngOnInit(): void {
    this.loadOverview();
    this.connSub = this.chatService.selectedConnection$.subscribe(() => {
      this.loadOverview();
    });
  }

  ngOnDestroy(): void {
    this.connSub?.unsubscribe();
  }

  private getAuthHeaders(): HttpHeaders {
    const token = localStorage.getItem('jwt') || localStorage.getItem('token') || '';
    const db = localStorage.getItem('db_name') || localStorage.getItem('database') || localStorage.getItem('tenant') || '';
    let headers = new HttpHeaders();
    if (token) headers = headers.set('Authorization', `Bearer ${token}`);
    if (db) headers = headers.set('x-database', db);
    if (this.chatService.selectedConnectionId) {
      headers = headers.set('x-chatbot-connection-id', String(this.chatService.selectedConnectionId));
    }
    return headers;
  }

  loadOverview(): void {
    this.isLoading = true;
    this.errorMessage = '';
    const headers = this.getAuthHeaders();
    const bParam = encodeURIComponent(this.selectedBranchId);
    const url = `${this.baseUrl}nexora-insights/overview?branchId=${bParam}`;

    forkJoin({
      overview: this.http.get<any>(url, { headers }),
      executive: this.http.get<any>(`${this.baseUrl}nexora-insights/group/executive?branchId=${bParam}`, { headers }).pipe(catchError(() => of(null))),
      sales: this.http.get<any>(`${this.baseUrl}nexora-insights/group/sales?branchId=${bParam}`, { headers }).pipe(catchError(() => of(null))),
      purchase: this.http.get<any>(`${this.baseUrl}nexora-insights/group/purchase?branchId=${bParam}`, { headers }).pipe(catchError(() => of(null))),
      inventory: this.http.get<any>(`${this.baseUrl}nexora-insights/group/inventory?branchId=${bParam}`, { headers }).pipe(catchError(() => of(null))),
      finance: this.http.get<any>(`${this.baseUrl}nexora-insights/group/finance?branchId=${bParam}`, { headers }).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ overview, executive, sales, purchase, inventory, finance }) => {
        this.isLoading = false;
        this.branches = overview?.branches || [];
        this.groups = overview?.groups || [];
        this.groupDetailsMap = {};
        for (const d of [executive, sales, purchase, inventory, finance]) {
          if (d?.groupId) {
            this.groupDetailsMap[d.groupId] = {
              groupId: d.groupId,
              title: d.title,
              kpis: d.kpis || [],
              chatbotPrompts: d.chatbotPrompts || []
            };
          }
        }
        if (this.selectedGroup) {
          this.openGroup(this.selectedGroup);
        }
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Unable to load AI Insights right now.';
      }
    });
  }

  getKpiValue(groupId: string, index: number, fallback = '—'): string {
    return this.groupDetailsMap[groupId]?.kpis?.[index]?.value ?? fallback;
  }

  getDomainDetail(groupId: string): InsightGroupDetail | null {
    return this.groupDetailsMap[groupId] || null;
  }

  onBranchChange(): void {
    this.loadOverview();
  }

  openGroup(group: InsightGroup): void {
    this.selectedGroup = group;
    this.isLoadingDetail = true;
    this.groupDetail = null;
    const url = `${this.baseUrl}nexora-insights/group/${encodeURIComponent(group.id)}?branchId=${encodeURIComponent(this.selectedBranchId)}`;
    this.http.get<any>(url, { headers: this.getAuthHeaders() }).subscribe({
      next: (res) => {
        this.isLoadingDetail = false;
        this.groupDetail = {
          groupId: res.groupId,
          title: res.title,
          kpis: res.kpis || [],
          chatbotPrompts: res.chatbotPrompts || []
        };
      },
      error: () => {
        this.isLoadingDetail = false;
      }
    });
  }

  closeGroupDetail(): void {
    this.selectedGroup = null;
    this.groupDetail = null;
  }

  askCustomQuestion(): void {
    const q = this.aiQuestion.trim();
    if (!q) {
      this.openNexoraAssistance();
      return;
    }
    this.aiQuestion = '';
    this.openNexoraAssistance(q);
  }

  get activeBranchLabel(): string {
    if (this.selectedBranchId === 'all') return 'All Branches';
    const found = this.branches.find(b => String(b.id) === String(this.selectedBranchId));
    return found?.name || 'Selected Branch';
  }

  get activeDatabaseLabel(): string {
    return localStorage.getItem('db_name') || localStorage.getItem('database') || localStorage.getItem('tenant') || 'Workspace';
  }

  openWorkspaceScreen(screen: 'databases' | 'datamesh'): void {
    const menuView = this.tabService.getUserMenuView();
    if (screen === 'databases') {
      if (menuView === 'tabview') {
        this.tabService.addTabToDynamicTabs('Database', DatabaseConnectionsComponent, '/database-connections', 0, 0);
      }
      return;
    }
    if (menuView === 'tabview') {
      this.tabService.addTabToDynamicTabs('DataMesh', DatameshExplorerComponent, '/datamesh-explorer', 0, 0);
    }
  }

  openNexoraAssistance(prompt?: string): void {
    if (prompt) {
      this.chatService.triggerPrompt(prompt);
    }
    const menuView = this.tabService.getUserMenuView();
    if (menuView === 'tabview') {
      this.tabService.addTabToDynamicTabs(
        'Nexora Assistance',
        NexoraAiChatbotComponent,
        '/nexora-assistance',
        0,
        0
      );
    } else {
      this.chatService.openChat(true);
    }
  }
}
