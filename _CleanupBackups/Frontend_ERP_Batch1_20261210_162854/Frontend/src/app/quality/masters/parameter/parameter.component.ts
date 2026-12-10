import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddParameterComponent } from './add-parameter/add-parameter.component';


@Component({
  selector: 'app-parameter',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './parameter.component.html',
  styleUrl: './parameter.component.scss'
})
export class ParameterComponent {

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
    { key: 'parameter_type', display: 'Parameter Type' },
    { key: 'category', display: 'General / Special' },
    { key: 'parameter_name', display: 'Parameter Name' },
   // { key: 'uom_id', display: 'UOM' }, 
    { key: 'remarks', display: 'Remarks' }
];

  dataList: any = [];
  modalRef: any;
  loading = false;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  @Input() itemId: any = { id: '' };
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;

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
  ) {}

  ngOnInit() {
    this.getAll();
  }

  getAll() {
    this.loadingService.show();
    this.apiService.get('parameter')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error(error);
        }
      );
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Parameter', AddParameterComponent);
  }

  editItem(item: any) {
    this.modalRef = this.modalService.showStaticModal('lg', 'Edit Parameter', AddParameterComponent);
    this.modalRef.componentInstance.itemId = item;
  }
}
