import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NexoraAiChatbotService } from 'src/app/nexora-ai-chatbot/nexora-ai-chatbot.service';
import { NexoraAiChatbotComponent } from 'src/app/nexora-ai-chatbot/nexora-ai-chatbot.component';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-database-connections',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './database-connections.component.html',
  styleUrls: ['./database-connections.component.scss']
})
export class DatabaseConnectionsComponent implements OnInit {
  @Input() tabId?: any;
  @Input() state?: any;
  @Input() itemId?: any;
  @Input() title?: any;
  @Input() menuId?: any;

  connections: any[] = [];
  selectedConnectionId: number | null = null;
  searchText = '';
  isLoading = false;
  isSaving = false;
  showAddForm = false;
  viewMode: 'grid' | 'table' = 'grid';
  statusMessage = '';
  statusType: 'success' | 'error' = 'success';

  newConn: any = {
    connection_name: '',
    db_server: 'localhost\\SQLEXPRESS',
    db_port: 1433,
    db_name: '',
    db_user: 'sa',
    db_password: '',
    domain_pack: 'energy-fitness',
    is_default: false
  };

  constructor(
    private chatService: NexoraAiChatbotService,
    private tabService: TabService
  ) {}

  ngOnInit(): void {
    this.selectedConnectionId = this.chatService.selectedConnectionId;
    this.loadConnections();
  }

  get filteredConnections(): any[] {
    const q = this.searchText.trim().toLowerCase();
    if (!q) return this.connections;
    return this.connections.filter(c =>
      (c.connection_name || '').toLowerCase().includes(q) ||
      (c.db_name || '').toLowerCase().includes(q) ||
      (c.db_server || '').toLowerCase().includes(q)
    );
  }

  isLocalServer(server: string | undefined): boolean {
    const s = (server || '').toLowerCase();
    return s.includes('localhost') || s.includes('127.0.0.1') || s.includes('sqlexpress');
  }

  get activeConnectionsCount(): number {
    return this.connections.filter(c => c.is_active !== false && c.is_active !== 0).length;
  }

  get localConnectionsCount(): number {
    return this.connections.filter(c => this.isLocalServer(c.db_server)).length;
  }

  get selectedConnectionName(): string {
    const found = this.connections.find(c => c.id === this.selectedConnectionId);
    return found?.connection_name || 'Workspace Default';
  }

  loadConnections(): void {
    this.isLoading = true;
    this.chatService.getDbConnections().subscribe({
      next: (res) => {
        this.isLoading = false;
        this.connections = res?.connections || [];
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  selectConnection(conn: any, notify = true): void {
    if (Number(this.selectedConnectionId) === Number(conn.id)) {
      this.selectedConnectionId = null;
      this.chatService.setSelectedConnection(null);
      if (notify) {
        this.showStatus('success', 'Switched back to default workspace database (nexora_assistance_db).');
      }
      return;
    }
    this.selectedConnectionId = conn.id;
    this.chatService.setSelectedConnection(conn.id);
    if (notify) {
      this.showStatus('success', `Active chatbot database set to "${conn.connection_name}" (${conn.db_name}).`);
    }
  }

  testConnection(conn: any): void {
    this.chatService.testDbConnection(conn.id).subscribe({
      next: (res) => this.showStatus('success', res?.message || `Connected to ${conn.db_name} successfully.`),
      error: (err) => this.showStatus('error', err?.error?.message || `Failed to connect to ${conn.db_name}.`)
    });
  }

  saveConnection(): void {
    if (!this.newConn.connection_name || !this.newConn.db_server || !this.newConn.db_name || !this.newConn.db_user) {
      this.showStatus('error', 'Please fill Connection Name, Server, Database Name, and DB User.');
      return;
    }
    this.isSaving = true;
    this.chatService.createDbConnection(this.newConn).subscribe({
      next: (res) => {
        this.isSaving = false;
        if (res?.connection) {
          this.selectConnection(res.connection, false);
          this.showStatus('success', `Database "${res.connection.connection_name}" added and selected.`);
          this.showAddForm = false;
          this.newConn = {
            connection_name: '',
            db_server: 'localhost\\SQLEXPRESS',
            db_port: 1433,
            db_name: '',
            db_user: 'sa',
            db_password: '',
            domain_pack: 'energy-fitness',
            is_default: false
          };
          this.loadConnections();
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.showStatus('error', err?.error?.message || 'Failed to add database connection.');
      }
    });
  }

  deleteConnection(conn: any): void {
    this.chatService.deleteDbConnection(conn.id).subscribe({
      next: () => {
        if (Number(this.selectedConnectionId) === Number(conn.id)) {
          this.selectedConnectionId = null;
          this.chatService.setSelectedConnection(null);
        }
        this.showStatus('success', `Removed "${conn.connection_name}".`);
        this.loadConnections();
      },
      error: () => this.showStatus('error', 'Failed to remove database connection.')
    });
  }

  openChatbot(): void {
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
      if (this.statusMessage === msg) {
        this.statusMessage = '';
      }
    }, 4500);
  }
}
