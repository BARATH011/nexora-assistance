import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddHeadsComponent } from './add-heads/add-heads.component';


@Component({
  selector: 'app-cost-heads',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './cost-heads.component.html',
  styleUrl: './cost-heads.component.scss'
})
export class CostHeadsComponent {

  rowBtnConfig = [

  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'is_active', display: 'Select', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
    { key: 'name', display: 'Cost Head' },
    { key: 'cost_type', display: 'Cost Type' },

  ];
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  cost_type_list:any[] = ['Cost Center', 'Profit Center', 'Both']
  public userPermissions: any = {};
  public buttonConfig: any = {};
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  selectedItems: Set<number> = new Set<number>();
  selectall: boolean;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
    // Configure button visibility based on user permissions
    // this.configureButtons();

    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  configureButtons() {

    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }


    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        },
        // delete: {
        //   name: 'Delete',
        //   onclickevent: (row) => this.deleteRow(row),
        //   visible: this.userPermissions?.canDelete || false
        // }
      ];
    }

  }

  getAll() {
    this.loadingService.show();
    this.apiService.get('costheads')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          console.error('Error fetching data:', error);
          this.loadingService.hide();
        }
      );
  }
  addNew() {
    this.modalRef = this.modalService.showStaticModal('md', 'Add ' + this.title, AddHeadsComponent);
  }
  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('md', 'Edit ' + this.title, AddHeadsComponent);
    this.modalRef.componentInstance.itemId = item;
  }

  saveItem(model: any) {
    this.zone.run(() => {
      this.loadingService.show();
      this.apiService.post('costheads/add', { name: model.name })
        .subscribe(
          data => {
            this.loadingService.hide();
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              this.dataList = data.data;
              this.cdr.detectChanges();
              this.modalService.close();
            } else {
              this.toastr.error(data.message, 'Error');
            }
          },
          error => {
            this.loadingService.hide();
            this.toastr.error('Failed to add division', 'Error');
          }
        );
    });
  }

  updateItem() {
    
    this.loadingService.show();
    this.apiService.post('costheads/updateAll', { data : this.dataList })
      .subscribe(
        data => {
          this.loadingService.hide();
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.cdr.detectChanges();
            this.modalService.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error => {
          this.loadingService.hide();
          this.toastr.error('Failed to update division', 'Error');
        }
      );
  }


   toggleselectAll(value: boolean) {
    this.selectall = value;
    console.log('Checked selectall:', this.selectall);
    
 
    const selectAllRecursive = (nodes: any[]) => {
      nodes.forEach(node => {
        if (value) {
          this.selectedItems.add(node.id);
        } else {
          this.selectedItems.delete(node.id);
        }
        
    
        if (node.children && node.children.length > 0) {
          selectAllRecursive(node.children);
        }
      });
    };
    
    selectAllRecursive(this.dataList);
    console.log('Checked values:', this.selectedItems);
  }

  toggleLock(event: any, itemId: number, list:any): void {
    if (event.target.checked) {
      this.selectedItems.add(itemId);

      list.selected =true;


    } else {
      this.selectedItems.delete(itemId);

      list.selected =false;


    }

    console.log('Checked values:', this.selectedItems);
  }

  isChecked(itemId: number): boolean {
    return this.selectedItems.has(itemId);
  }
}

