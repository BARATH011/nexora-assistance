import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NetworkStatusService } from 'src/app/_services/network-status.service';

@Component({
  selector: 'app-network-indicator',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './network-indicator.component.html',
  styleUrls: ['./network-indicator.component.scss']
})
export class NetworkIndicatorComponent {
  private readonly network = inject(NetworkStatusService);

  readonly online = this.network.online;
  readonly pingMs = this.network.pingMs;
  readonly level = this.network.level;
  readonly isMeasuring = this.network.isMeasuring;

  readonly activeBars = computed<number>(() => {
    switch (this.level()) {
      case 'excellent':
        return 4;
      case 'good':
        return 3;
      case 'fair':
        return 2;
      case 'poor':
        return 1;
      case 'offline':
      default:
        return 0;
    }
  });

  readonly tooltip = computed<string>(() => {
    if (!this.online() || this.pingMs() === null) {
      return 'No internet connection (click to test)';
    }
    return `Ping: ${this.pingMs()} ms (${this.level()}) - click to re-test`;
  });

  onRefresh(): void {
    this.network.measurePing();
  }
}
