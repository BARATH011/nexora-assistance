import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { AddcategoryComponent } from './addcategory/addcategory.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
@Component({
  selector: 'app-machine-category',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './machine-category.component.html',
  styleUrl: './machine-category.component.scss'
})
export class MachineCategoryComponent {
  
    buttonConfig = {
      name: 'Add New',
      onclickevent: () => this.addNew()
    };
    rowBtnConfig = [
      {
        name: 'Edit',
        class: 'btn-primary',
        onclick: (item: any) => this.editItem(item)
      }
    ];
  
    tableHeaders = [
      // {key:'id', display:'#'},
      { key: 'code', display: 'Category Code' },
      { key: 'description', display: 'Description' },
      { key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive' },
    ];
    loading = false;
    returnUrl: string | undefined;
    dataList: any = [];
    modalRef: any;
    @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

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
      private loadingService: LoadingService 
    ) { }
  
    ngOnInit() {
      this.getAll();
      this.masterService.getDataList().subscribe(dataList => {
        this.dataList = dataList;
      });
    }
  
  
    getAll() {
      this.loadingService.show(); 
      this.apiService.get('machinecategory')
        .subscribe(
          data => {
            this.dataList = data.data;
            this.loadingService.hide(); 
            console.log('this.dataList:', JSON.stringify(this.dataList));
          },
          error => {
            console.error(error);
            this.loadingService.hide(); 
          }
        );
    }
    addNew() {
      this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddcategoryComponent);
    }
    editItem(item: any) {
      this.modalRef = this.modalService.showStaticModal('lg', 'Edit Item', AddcategoryComponent);
      this.modalRef.componentInstance.itemId = item;
    }
  
    saveItem(model: any) {
      this.loadingService.show(); 
      this.zone.run(() => {
        this.apiService.post('machinecategory/add', { name: model.name })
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
              console.error(error);
              this.toastr.error('Failed to add item.', 'Error');
            }
          );
      });
    }
  
    updateItem(model: any) {
      this.loadingService.show();
      let itemId = model.id;
      this.apiService.post('machinecategory/update/' + itemId, { name: model.name })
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
            console.error(error);
            this.toastr.error('Failed to update item.', 'Error');
          }
        );
    }
  }
  