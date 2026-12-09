import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { AuthService } from 'src/app/_services/auth.service';
import { MessagingService } from 'src/app/_services/messaging.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';

type SceneIntensity = 'cinematic' | 'hyperdrive' | 'calm';
type RobotState = 'idle' | 'username' | 'verified' | 'privacy' | 'peeking' | 'authenticated';

@Component({
  selector: 'app-auth-signin',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './auth-signin.component.html',
  styleUrls: ['./auth-signin.component.scss'],
})
export default class AuthSigninComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('neuralCanvas') neuralCanvasRef?: ElementRef<HTMLCanvasElement>;
  @ViewChild('authCard') authCardRef?: ElementRef<HTMLElement>;
  @ViewChild('robotSvg') robotSvgRef?: ElementRef<SVGElement>;

  model: any = { username: '', password: '', db_name: 'login_db', rememberMe: true };
  loading = false;
  returnUrl: string;
  message: any;
  db_type: string = 'nexora_assistance_db';
  showPassword = false;
  company_list: any = [];
  currentYear: number = new Date().getFullYear();

  // UI state for inline feedback
  validationError = '';
  isShaking = false;
  progressPercent = 0;
  submitStageText = 'Sign In ->';

  // Scene + robot UI state
  isPlaying = true;
  sceneIntensity: SceneIntensity = 'cinematic';
  robotState: RobotState = 'idle';
  robotAnim: '' | 'nod' | 'celebrate' = '';
  eyeTransform = 'translate(0px, 0px)';

  private animFrameId: number | null = null;
  private robotAnimTimer: any = null;
  private resizeHandler = () => this.setupCanvas();
  private mouseMoveHandler = (e: MouseEvent) => {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
    this.updateRobotEyes();
  };

  private ctx: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private nodes: any[] = [];
  private packets: any[] = [];
  private mouse = { x: -9999, y: -9999 };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService,
    private authService: AuthService,
    private messagingService: MessagingService,
    private apiService: ApiService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    localStorage.removeItem('jwt');
    localStorage.clear();
    this.getDatabase();
  }

  ngAfterViewInit(): void {
    this.initNeuralCanvas();
  }

  ngOnDestroy(): void {
    if (this.robotAnimTimer) {
      clearTimeout(this.robotAnimTimer);
    }
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('mousemove', this.mouseMoveHandler);
  }

  /* ---------------- Scene controls ---------------- */

  toggleScene(): void {
    this.isPlaying = !this.isPlaying;
  }

  setSceneIntensity(mode: SceneIntensity): void {
    this.sceneIntensity = mode;
  }

  private getSpeedMultiplier(): number {
    if (this.sceneIntensity === 'hyperdrive') return 2.4;
    if (this.sceneIntensity === 'calm') return 0.45;
    return 1;
  }

  /* ---------------- Robot reactions ---------------- */

  get robotStatusText(): string {
    switch (this.robotState) {
      case 'privacy': return 'NEXORA-01 // PRIVACY SHIELD';
      case 'peeking': return 'NEXORA-01 // VISIBILITY ON';
      case 'verified': return 'NEXORA-01 // USER VERIFIED';
      case 'authenticated': return 'NEXORA-01 // ENGINE v4.2 LIVE';
      default: return 'NEXORA-01 // READY';
    }
  }

  get robotSpeech(): string {
    switch (this.robotState) {
      case 'username': return 'Enter your Techconz Nexora operator username.';
      case 'verified': return 'Operator username verified! Select your Workspace Database & sign in.';
      case 'privacy': return 'Engaging Privacy Shield - your password is protected!';
      case 'peeking': return 'Password visibility enabled - ensure workspace privacy.';
      case 'authenticated': return 'Authenticated! Nexora Assistance ERP Copilot is online.';
      default: return 'Welcome to Nexora Assistance. Enter your workspace credentials to begin.';
    }
  }

  get mouthPath(): string {
    switch (this.robotState) {
      case 'privacy': return 'M176 165 L204 165';
      case 'verified': return 'M172 162 Q190 173 208 162';
      case 'authenticated': return 'M170 161 Q190 176 210 161';
      default: return 'M174 164 Q190 170 206 164';
    }
  }

  private playRobotAnim(anim: 'nod' | 'celebrate'): void {
    this.robotAnim = '';
    if (this.robotAnimTimer) clearTimeout(this.robotAnimTimer);
    setTimeout(() => {
      this.robotAnim = anim;
      this.robotAnimTimer = setTimeout(() => (this.robotAnim = ''), 900);
    }, 0);
  }

  private updateRobotEyes(): void {
    if (this.robotState === 'privacy') return;
    const svg = this.robotSvgRef?.nativeElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.5;
    const centerY = rect.top + rect.height * 0.28;
    const dx = this.mouse.x - centerX;
    const dy = this.mouse.y - centerY;
    const angle = Math.atan2(dy, dx);
    const distance = Math.min(Math.hypot(dx, dy) / 36, 4.5);
    const offsetX = Math.cos(angle) * distance;
    const offsetY = Math.sin(angle) * distance;
    this.eyeTransform = `translate(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px)`;
  }

  onUsernameFocus(): void {
    if (this.robotState !== 'verified') {
      this.robotState = 'username';
    }
  }

  onUsernameInput(e: Event): void {
    const value = ((e.target as HTMLInputElement).value || '').trim();
    if (value.length >= 3 && this.robotState !== 'verified') {
      this.robotState = 'verified';
      this.playRobotAnim('nod');
    } else if (value.length < 3) {
      this.robotState = 'username';
    }
  }

  onPasswordFocus(): void {
    this.robotState = this.showPassword ? 'peeking' : 'privacy';
  }

  onPasswordBlur(): void {
    this.robotState = 'idle';
  }

  /* ---------------- Card spotlight ---------------- */

  onCardMouseMove(e: MouseEvent): void {
    const card = this.authCardRef?.nativeElement;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    card.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  }

  /* ---------------- Background canvas ---------------- */

  private initNeuralCanvas(): void {
    const canvas = this.neuralCanvasRef?.nativeElement;
    if (!canvas) return;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) return;
    this.setupCanvas();
    window.addEventListener('resize', this.resizeHandler);
    window.addEventListener('mousemove', this.mouseMoveHandler);
    this.animFrameId = requestAnimationFrame(() => this.renderCanvas());
  }

  private setupCanvas(): void {
    const canvas = this.neuralCanvasRef?.nativeElement;
    if (!canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    canvas.width = this.width * dpr;
    canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nodeCount = Math.min(Math.floor((this.width * this.height) / 24000), 62);
    this.nodes = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: (Math.random() - 0.5) * 0.32,
      r: 1.4 + Math.random() * 1.4,
      cyan: Math.random() > 0.65,
    }));

    this.packets = Array.from({ length: 14 }, () => this.createPacket());
  }

  private createPacket(): any {
    const gridStep = 72;
    const horizontal = Math.random() > 0.5;
    return {
      horizontal,
      x: horizontal ? -40 : Math.floor((Math.random() * this.width) / gridStep) * gridStep,
      y: horizontal ? Math.floor((Math.random() * this.height) / gridStep) * gridStep : -40,
      speed: 1.1 + Math.random() * 1.4,
      len: 36 + Math.random() * 42,
      cyan: Math.random() > 0.45,
    };
  }

  private renderCanvas(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // Paused: keep the last frame, just keep the loop alive
    if (!this.isPlaying) {
      this.animFrameId = requestAnimationFrame(() => this.renderCanvas());
      return;
    }

    const mult = this.getSpeedMultiplier();

    ctx.clearRect(0, 0, this.width, this.height);

    const gridStep = 72;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.035)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= this.width; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y <= this.height; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    for (let i = 0; i < this.packets.length; i++) {
      const p = this.packets[i];
      const color = p.cyan ? '6, 182, 212' : '99, 102, 241';
      const grad = p.horizontal
        ? ctx.createLinearGradient(p.x - p.len, p.y, p.x, p.y)
        : ctx.createLinearGradient(p.x, p.y - p.len, p.x, p.y);
      grad.addColorStop(0, `rgba(${color}, 0)`);
      grad.addColorStop(1, `rgba(${color}, 0.55)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (p.horizontal) {
        ctx.moveTo(p.x - p.len, p.y);
        ctx.lineTo(p.x, p.y);
        p.x += p.speed * mult;
        if (p.x - p.len > this.width) this.packets[i] = this.createPacket();
      } else {
        ctx.moveTo(p.x, p.y - p.len);
        ctx.lineTo(p.x, p.y);
        p.y += p.speed * mult;
        if (p.y - p.len > this.height) this.packets[i] = this.createPacket();
      }
      ctx.stroke();
    }

    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i];
      a.x += a.vx * mult;
      a.y += a.vy * mult;
      if (a.x < 0 || a.x > this.width) a.vx *= -1;
      if (a.y < 0 || a.y > this.height) a.vy *= -1;

      for (let j = i + 1; j < this.nodes.length; j++) {
        const b = this.nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 145) {
          const alpha = (1 - dist / 145) * 0.16;
          ctx.strokeStyle = `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      const mDist = Math.hypot(a.x - this.mouse.x, a.y - this.mouse.y);
      if (mDist < 170) {
        const mAlpha = (1 - mDist / 170) * 0.35;
        ctx.strokeStyle = `rgba(6, 182, 212, ${mAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(this.mouse.x, this.mouse.y);
        ctx.stroke();
      }

      ctx.fillStyle = a.cyan ? 'rgba(6, 182, 212, 0.55)' : 'rgba(129, 140, 248, 0.5)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }

    this.animFrameId = requestAnimationFrame(() => this.renderCanvas());
  }

  /* ---------------- Login logic (unchanged) ---------------- */

  onDbTypeChange(event: Event) {
    const selectedValue = (event.target as HTMLSelectElement).value;
    this.db_type = selectedValue;
    localStorage.setItem('db_name', this.db_type);
  }

  getDatabase() {
    this.authService.getDatabase().subscribe((data) => {
      this.company_list = data.data || [];
      if (this.company_list.length > 0) {
        this.db_type = this.company_list[0].id;
        localStorage.setItem('db_name', this.db_type);
      }
    });
  }

  private triggerShake(msg: string): void {
    this.validationError = msg;
    this.isShaking = false;
    setTimeout(() => {
      this.isShaking = true;
      setTimeout(() => (this.isShaking = false), 400);
    }, 0);
  }

  login(f: NgForm) {
    const username = (this.model.username || '').trim();
    const password = this.model.password || '';

    if (!username) {
      this.triggerShake('Please enter your Nexora username to continue.');
      return;
    }
    if (!password) {
      this.triggerShake('Please enter your workspace password.');
      return;
    }

    this.validationError = '';
    this.loading = true;
    this.progressPercent = 42;
    this.submitStageText = 'Verifying credentials...';
    localStorage.setItem('db_name', this.db_type);

    const payload = {
      ...this.model,
      db_type: this.db_type
    };

    this.loadingService.show();

    this.authService.login(payload).subscribe(
      (data) => {
        this.loadingService.hide();
        if (data.status == 'success') {
          this.progressPercent = 100;
          this.submitStageText = 'Nexora Assistance Ready';
          this.robotState = 'authenticated';
          this.playRobotAnim('celebrate');

          localStorage.setItem('currentUser', JSON.stringify(data));
          localStorage.setItem('jwt', data.token);
          const today = new Date();
          const year = today.getFullYear();
          const month = String(today.getMonth() + 1).padStart(2, '0');
          const day = String(today.getDate()).padStart(2, '0');
          localStorage.setItem('loginDate', `${year}-${month}-${day}`);

          localStorage.setItem('default_tax_code', data.tax_code);
          localStorage.setItem('default_sales_tax_code', data.sales_tax_code);
          localStorage.setItem('default_company_id', data.company_id);
          localStorage.setItem('enable_branch', data.enable_branch);
          localStorage.setItem('enable_product_image', data.enable_product_image);
          localStorage.setItem('purchase_account_enabled', '1');
          localStorage.setItem('db_name', this.db_type);
          localStorage.setItem('localCurrency', JSON.stringify(data.appCurrency));
          localStorage.setItem('empDetails', JSON.stringify(data.empDetails));
          localStorage.setItem('company_info', JSON.stringify(data.company_info));
          const userMenuView = data.user_view;
          localStorage.setItem('userMenuView', userMenuView);
          this.userAccessService.setUserPermissions(data.data.user?.userAccess);

          this.messagingService.requestPermission();
          this.messagingService.receiveMessaging();
          this.message = this.messagingService.getToken().subscribe((token) => {
            if (token) {
              this.saveTokenToServer(data.data.user?.id, token);
            }
          });

          if (userMenuView == 'tabview') {
            this.router.navigate(['/dynamic-tabs']);
          } else {
            this.router.navigate(['/dashboard']);
          }

          this.toastr.success(data.message, 'Success');
        } else {
          this.loading = false;
          this.progressPercent = 0;
          this.submitStageText = 'Sign In ->';
          this.triggerShake(data.message || 'Invalid credentials. Please try again.');
          this.toastr.error(data.message, 'Error');
        }
      },
      (err) => {
        this.loadingService.hide();
        this.loading = false;
        this.progressPercent = 0;
        this.submitStageText = 'Sign In ->';
        const errMsg = err?.error?.message || 'Unable to sign in. Please check your credentials.';
        this.triggerShake(errMsg);
        this.toastr.error(errMsg, 'Error');
      }
    );
  }

  saveTokenToServer(userId: string, token: string) {
    this.apiService.post('save-token', { userId, token }).subscribe(
      (response) => console.log('Token saved successfully', response),
      (error) => console.error('Error saving token', error)
    );
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
    const pwdFocused = document.activeElement === document.getElementById('passwordInput');
    if (this.showPassword) {
      this.robotState = 'peeking';
    } else {
      this.robotState = pwdFocused ? 'privacy' : 'idle';
    }
  }
}