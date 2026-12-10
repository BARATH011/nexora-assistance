import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-add-pay-period',
  //standalone: true,
  //imports: [],
  templateUrl: './add-pay-period.component.html',
  styleUrl: './add-pay-period.component.scss',
  providers: [DatePipe],
})
export class AddPayPeriodComponent {
  // title : any = "";
  model = {
    id: '',
    pay_period_code: '',
    name: '',
    from_date: '',
    to_date: '',
    pay_month: '',
    no_of_workingdays: null,
    is_active: 1,
  };

  // Error messages
  dateError: string | null = null;
  btnName = 'Save';
  loading = false;
  returnUrl: string | undefined;
  @Input() branchList: any[];
  @Input() itemId: any = { id: '', branch_code: '', branch_name: '' };
  @Input('title') title!: string;
  @Input() state: any;

  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('menuId') menuId!: number;
  branchComonent: any;
  @ViewChild('f') ngForm: NgForm;
  // private menuId = 115; // The ID for this menu
  public userPermissions: any = {};
  readonlyFlg: boolean = false;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,

    private toastr: ToastrService,
    private masterService: MasterdataService,
    private datePipe: DatePipe,
    public activeModal: NgbActiveModal,
    private userAccessService: UserAccessService,
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;

    console.log('branchId:', this.itemId);
    if (this.itemId?.id == '') {
      // this.title = 'Add ' + this.title;
      this.btnName = 'Save';
      this.readonlyFlg = false;
    } else {
      // this.title = 'Edit ' + this.title;
      this.btnName = 'Update';
      this.readonlyFlg = true;
      this.getItemData(this.itemId?.id);
    }
    //  this.model = this.itemId ;
  }

  getItemData(item_id: any) {
    this.apiService.get('payperiod/' + item_id).subscribe((data) => {
      this.model = data.data;
    });
  }
  send() {
    this.ngForm.onSubmit(undefined);
  }
  saveBranchFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log('dataModel:', dataModel);
    let itemId = this.model.id;
    if (itemId == '') {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  // Custom validation for From Date <= To Date
  validateDates(form: NgForm) {
    const { from_date, to_date } = this.model;

    if (from_date && to_date) {
      const fromDate = new Date(from_date);
      const toDate = new Date(to_date);

      if (fromDate > toDate) {
        this.dateError = 'From Date should be earlier than or equal to To Date';
        form.controls['from_date'].setErrors({ incorrect: true });
        form.controls['to_date'].setErrors({ incorrect: true });
      } else {
        this.dateError = null;
        form.controls['from_date'].setErrors(null);
        form.controls['to_date'].setErrors(null);

        // Calculate the month of "From Date" and set it as Pay Month
        this.model.pay_month = this.datePipe.transform(fromDate, 'MMMM');

        // Calculate the number of days between "From Date" and "To Date"
        const diffTime = Math.abs(toDate.getTime() - fromDate.getTime());
        this.model.no_of_workingdays = Math.ceil(
          diffTime / (1000 * 60 * 60 * 24),
        );
      }
    }
  }

  saveItem(model: any) {
    this.apiService.post('payperiod/add', model).subscribe((data) => {
      if (data.status == 'success') {
        this.toastr.success(data.message, 'Success');
        this.masterService.setDataList(data.data);
        //this.modalService.close();
        this.activeModal.close();
      } else {
        this.toastr.error(data.message, 'Error');
      }
    });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService
      .post('payperiod/update/' + itemId, model)
      .subscribe((data) => {
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setDataList(data.data);
          //this.modalService.close();
          this.activeModal.close();
        } else {
          this.toastr.error(data.message, 'Error');
        }
      });
  }
}
