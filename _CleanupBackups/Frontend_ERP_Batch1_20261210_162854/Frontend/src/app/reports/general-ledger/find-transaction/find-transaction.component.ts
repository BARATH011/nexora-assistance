import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-transaction',
  templateUrl: './find-transaction.component.html',
  styleUrl: './find-transaction.component.scss'
})
export class FindTransactionComponent {
  loading = false;
  title: any = "Find Transaction";
  returnUrl: string | undefined;
  btnName = "New";

  tableHeaders = [
    { key: 'title', display: 'Title' },
    { key: 'url', display: 'URL' },
    { key: 'category', display: 'Category' },
    { key: 'type', display: 'Type' }
  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseTransaction(item)
    }
  ];

  @Input() method: any = "Single";
  @Output() selectedTransaction: EventEmitter<any> = new EventEmitter<any>();
  
  documentCategories: any = [];
  transactionList: any = [];
  filteredTransactions: any[] = [];
  search: any;
  selectedItems: number[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    public activeModal: NgbActiveModal
  ) {
    this.filteredTransactions = [];
  }

  ngOnInit() {
    if (this.method == "Single") {
      this.btnName = "New"
    }
    else if (this.method == "multipleSelect") {
      this.btnName = "Choose"
    }

    this.getAllTransactions();
  }

  onSubmitForm() {
    if (this.method == "Single") {
      this.openAddTransactionModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseTransaction();
    }
  }

  filterTransactions() {
    if (!this.search) {
      this.filteredTransactions = this.transactionList;
      return;
    }

    const searchTerm = this.search.toLowerCase();
    this.filteredTransactions = this.transactionList.filter(transaction =>
      transaction.title.toLowerCase().includes(searchTerm) ||
      transaction.url.toLowerCase().includes(searchTerm) ||
      transaction.category.toLowerCase().includes(searchTerm) ||
      transaction.type.toLowerCase().includes(searchTerm)
    );
  }

  getAllTransactions() {
    this.loading = true;
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          this.loading = false;

          console.log("data.document_category_list", data?.data.document_category_list);
          
          if (data?.data && data?.data.document_category_list) {
            this.documentCategories = data?.data.document_category_list;
          
            this.transactionList = this.extractAndFormatTransactions(data?.data.document_category_list);
            this.filteredTransactions = this.transactionList;
          }
        },
        error => {
          this.loading = false;
          this.toastr.error('Error loading transactions');
          console.error('Error loading transactions:', error);
        }
      );
  }

  private extractAndFormatTransactions(categories: any[]): any[] {
    const excludedTitles = [
     
      'Masters',
      'Items / Material',
      'Business Partner',
      'Fleet Maintenance',
      'Maintenance Carried Out',
      'Project Management',
      'Job Transmittal Sheet'
    ];

    let allTransactions: any[] = [];

    categories.forEach(category => {
      if (category.children && Array.isArray(category.children)) {
        // Filter out excluded titles from children and format them
        const filteredChildren = category.children
          .filter((child: any) => !excludedTitles.includes(child.title))
          .map((child: any) => ({
            ...child,
            category: category.name, // Add category name
            category_id: category.id // Add category ID
          }));
        
        allTransactions = [...allTransactions, ...filteredChildren];
      }
    });

    return allTransactions;
  }

  chooseTransaction(model?: any) {
    if (this.method === "Single" && model) {
      this.selectedTransaction.emit(model);
      this.activeModal.close();
    } else if (this.method === "multipleSelect") {
     
      
      if (this.selectedItems.length === 0) {
        alert('Please select at least one transaction.');
        return;
      }
      
      // const selectedTransactions = this.transactionList.filter((item: any) =>
      //   this.selectedItems.includes(item.id)
      // );

     const selectedTransactions = this.selectedItems;
    
      
      
      this.selectedTransaction.emit(selectedTransactions);
      this.activeModal.close();
    }
  }

  handleSelectedItems(selectedItems: any[]): void {
    this.selectedItems = selectedItems;
    console.log(" this.selectedItemstransaction",  this.selectedItems);
    
  }

  openAddTransactionModal() {
    // You can implement this method to open a modal for adding new transactions
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    // For now, just show a message since we don't have AddTransactionComponent
    this.toastr.info('Add transaction functionality would go here');
    
    // If you have an AddTransactionComponent, you would use:
    // const modalRef = this.modal.open(AddTransactionComponent, modalOptions);
    // modalRef.componentInstance.modelType = 'Model';
    // modalRef.componentInstance.modalRef = modalRef;
  }

  closeModal() {
    this.activeModal.close();
  }

  // Helper method to get category name by ID
  getCategoryName(categoryId: number): string {
    const category = this.documentCategories.find((cat: any) => cat.id === categoryId);
    return category ? category.name : 'Unknown Category';
  }
}