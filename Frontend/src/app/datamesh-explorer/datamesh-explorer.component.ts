import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NexoraAiChatbotService } from 'src/app/nexora-ai-chatbot/nexora-ai-chatbot.service';
import { NexoraAiChatbotComponent } from 'src/app/nexora-ai-chatbot/nexora-ai-chatbot.component';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-datamesh-explorer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './datamesh-explorer.component.html',
  styleUrls: ['./datamesh-explorer.component.scss']
})
export class DatameshExplorerComponent implements OnInit {
  @Input() tabId?: any;
  @Input() state?: any;
  @Input() itemId?: any;
  @Input() title?: any;
  @Input() menuId?: any;

  connections: any[] = [];
  selectedConnId: number | null = null;
  objects: any[] = [];
  expandedObjectId: number | null = null;

  searchText = '';
  typeFilter = 'ALL';
  roleFilter = 'ALL';
  domainFilter = 'ALL';

  isLoadingConnections = false;
  isLoadingObjects = false;
  isIndexing = false;
  statusMessage = '';
  statusType: 'success' | 'error' = 'success';

  constructor(
    private chatService: NexoraAiChatbotService,
    private tabService: TabService
  ) {}

  ngOnInit(): void {
    this.loadConnections();
  }

  get selectedConnection(): any {
    return this.connections.find(c => Number(c.id) === Number(this.selectedConnId)) || null;
  }

  get domains(): string[] {
    const set = new Set<string>();
    for (const o of this.objects) {
      if (o.domain) set.add(o.domain);
    }
    return Array.from(set).sort();
  }

  get factCount(): number {
    return this.objects.filter(o => o.role === 'FACT').length;
  }

  get dimensionCount(): number {
    return this.objects.filter(o => o.role === 'DIMENSION').length;
  }

  get totalColumnsCount(): number {
    return this.objects.reduce((sum, o) => sum + (Array.isArray(o.columns) ? o.columns.length : 0), 0);
  }

  get filteredObjects(): any[] {
    const q = this.searchText.trim().toLowerCase();
    return this.objects.filter(o => {
      if (this.typeFilter !== 'ALL' && o.object_type !== this.typeFilter) return false;
      if (this.roleFilter !== 'ALL' && o.role !== this.roleFilter) return false;
      if (this.domainFilter !== 'ALL' && o.domain !== this.domainFilter) return false;
      if (!q) return true;
      return (o.object_name || '').toLowerCase().includes(q)
        || (o.domain || '').toLowerCase().includes(q)
        || (o.process || '').toLowerCase().includes(q);
    });
  }

  loadConnections(): void {
    this.isLoadingConnections = true;
    this.chatService.getDbConnections().subscribe({
      next: (res) => {
        this.isLoadingConnections = false;
        this.connections = (res?.connections || []).map((c: any) => ({ ...c, id: Number(c.id) }));
        if (this.connections.length > 0) {
          const preferred = this.chatService.selectedConnectionId
            ? this.connections.find(c => c.id === Number(this.chatService.selectedConnectionId))
            : null;
          this.selectedConnId = (preferred || this.connections[0]).id;
          this.loadObjects();
        }
      },
      error: () => {
        this.isLoadingConnections = false;
      }
    });
  }

  onConnectionSelect(): void {
    this.expandedObjectId = null;
    this.loadObjects();
  }

  loadObjects(): void {
    if (!this.selectedConnId) return;
    this.isLoadingObjects = true;
    this.chatService.getDbConnectionObjects(this.selectedConnId).subscribe({
      next: (res) => {
        this.isLoadingObjects = false;
        this.objects = (res?.objects || []).map((o: any) => {
          let parsedCols = [];
          try { parsedCols = JSON.parse(o.columns_json || '[]'); } catch (_e) { parsedCols = []; }
          return { ...o, columns: parsedCols };
        });
      },
      error: () => {
        this.isLoadingObjects = false;
        this.objects = [];
      }
    });
  }

  runIndexing(): void {
    if (!this.selectedConnId) return;
    this.isIndexing = true;
    this.chatService.indexDbConnection(this.selectedConnId).subscribe({
      next: (res) => {
        this.isIndexing = false;
        this.objects = (res?.objects || []).map((o: any) => {
          let parsedCols = [];
          try { parsedCols = JSON.parse(o.columns_json || '[]'); } catch (_e) { parsedCols = []; }
          return { ...o, columns: parsedCols };
        });
        this.showStatus('success', `Indexed ${this.objects.length} table(s)/view(s) from ${this.selectedConnection?.db_name || 'database'}.`);
      },
      error: (err) => {
        this.isIndexing = false;
        this.showStatus('error', err?.error?.message || 'Failed to index database schema.');
      }
    });
  }

  toggleExpand(obj: any): void {
    this.expandedObjectId = this.expandedObjectId === obj.id ? null : obj.id;
  }

  openChatbotForDb(): void {
    if (this.selectedConnId) {
      this.chatService.setSelectedConnection(this.selectedConnId);
    }
    const menuView = this.tabService.getUserMenuView();
    if (menuView === 'tabview') {
      this.tabService.addTabToDynamicTabs('Nexora Assistance', NexoraAiChatbotComponent, '/nexora-assistance', 0, 0);
    } else {
      this.chatService.openChat(true);
    }
  }

  private showStatus(type: 'success' | 'error', msg: string): void {
    this.statusType = type;
    this.statusMessage = msg;
    setTimeout(() => {
      if (this.statusMessage === msg) this.statusMessage = '';
    }, 4500);
  }
}
