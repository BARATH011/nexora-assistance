import { Component, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { AuthService } from 'src/app/_services/auth.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-view-authorization',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-authorization.component.html',
  styleUrl: './view-authorization.component.scss'
})
export class ViewAuthorizationComponent {
  @Input() document_id: any;
  @Input() document_type: any;
  authData: any;
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  modalRef: any;
  btnName: any = "Ok"
  title: any = "View Approval Details";
  
tableHeaders = [ 
  //{key:'id', display:'#' },
  {key:'stage_name', display:'Stage Name'},
  {key:'authorizer_name', display:'Authorizer Name'},
  {key:'comments', display:'Comments' },
  {key:'authorized_date', display:'Authorized Date', format:'dateFormat'},
  {key:'status', display:'Status'},
];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private authService: AuthService,
    public activeModal: NgbActiveModal,
  ) { }


  ngOnInit() {

    this.getAuthorizerDetails(this.document_id, this.document_type);
  }

  getAuthorizerDetails(document_id: any, document_type: any) {
    this.apiService.post('approvalinbox/getAuthorizerDetails', { document_id, document_type })
      .subscribe(
        data => {
          this.authData = data.data;

        }
      );
  }

  closeModel() {
    this.activeModal.close();
  }
}
