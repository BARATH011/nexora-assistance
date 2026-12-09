import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { TabService } from 'src/app/_services/tab.service';

interface FaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  open: boolean;
}

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './faq.component.html',
  styleUrl: './faq.component.scss'
})
export class FaqComponent {
  // Inputs passed by the dynamic-tabs host
  @Input() menuId: any;
  @Input() tabId: any;
  @Input() state: any;
  @Input() itemId: any;
  @Input() title: any;

  // Access rights (from user menu access)
  canList = false;
  canAdd = false;
  canEdit = false;
  accessLoaded = false;

  constructor(
    private apiService: ApiService,
    private tabService: TabService,
    private toastr: ToastrService
  ) {
    this.loadAccess();
    this.loadFaqs();
  }

  private loadAccess() {
    const user: any = this.tabService.getUserDetails();
    const email = user?.email;
    if (email == 'bala@gmail.com' || email == 'mani@gmail.com' || email == 'superadmin@gmail.com') {
      this.canList = true;
      this.canAdd = true;
      this.canEdit = true;
      this.accessLoaded = true;
      return;
    }
    if (!user?.id) {
      this.accessLoaded = true;
      return;
    }
    this.apiService.get('usersmenuaccess/menuSortingAccess/' + user.id).subscribe(
      (res: any) => {
        const a = res?.faq_access;
        this.canList = !!a?.is_list;
        this.canAdd = !!a?.is_addnew;
        this.canEdit = !!a?.is_edit;
        this.accessLoaded = true;
      },
      () => {
        this.accessLoaded = true;
      }
    );
  }

  loadFaqs() {
    this.apiService.get('faq').subscribe(
      (res: any) => {
        this.faqs = (res?.data || []).map((f: any) => ({
          id: f.id,
          category: f.category || '',
          question: f.question,
          answer: f.answer,
          open: true
        }));
      },
      () => { this.faqs = []; }
    );
  }

  searchText = '';
  selectedCategory = '';
  sortOrder: 'default' | 'az' | 'za' = 'default';
  showForm = false;
  editingId: number | null = null;
  form = { question: '', answer: '', category: '' };

  faqs: FaqItem[] = [];

  get categoryList(): string[] {
    const set = new Set(this.faqs.map(f => f.category).filter(c => !!c));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  get filteredFaqs(): FaqItem[] {
    const t = this.searchText.trim().toLowerCase();
    let list = this.faqs;

    if (this.selectedCategory) {
      list = list.filter(f => f.category === this.selectedCategory);
    }

    if (t) {
      list = list.filter(f =>
        f.question.toLowerCase().includes(t) ||
        f.answer.toLowerCase().includes(t) ||
        f.category.toLowerCase().includes(t)
      );
    }

    if (this.sortOrder === 'az') {
      list = [...list].sort((a, b) => a.question.localeCompare(b.question));
    } else if (this.sortOrder === 'za') {
      list = [...list].sort((a, b) => b.question.localeCompare(a.question));
    }

    return list;
  }

  clearFilters() {
    this.searchText = '';
    this.selectedCategory = '';
    this.sortOrder = 'default';
  }

  toggle(item: FaqItem) {
    item.open = !item.open;
  }

  openAdd() {
    this.editingId = null;
    this.form = { question: '', answer: '', category: '' };
    this.showForm = true;
  }

  openEdit(item: FaqItem) {
    this.editingId = item.id;
    this.form = { question: item.question, answer: item.answer, category: item.category };
    this.showForm = true;
  }

  save() {
    if (!this.form.question.trim() || !this.form.answer.trim()) return;
    this.apiService.post('faq/save', { id: this.editingId, ...this.form }).subscribe(
      (res: any) => {
        if (res?.status === 'success') {
          this.toastr.success(res.message, 'Success');
          this.cancel();
          this.loadFaqs();
        } else {
          this.toastr.error(res?.message || 'Save failed', 'Error');
        }
      },
      () => this.toastr.error('Save failed', 'Error')
    );
  }

  cancel() {
    this.showForm = false;
    this.editingId = null;
  }

  remove(item: FaqItem) {
    if (confirm('Delete this FAQ?')) {
      this.apiService.post('faq/delete/' + item.id, {}).subscribe(
        (res: any) => {
          if (res?.status === 'success') {
            this.toastr.success(res.message, 'Success');
            this.loadFaqs();
          } else {
            this.toastr.error(res?.message || 'Delete failed', 'Error');
          }
        },
        () => this.toastr.error('Delete failed', 'Error')
      );
    }
  }
}