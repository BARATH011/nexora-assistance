import { Component, Input } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ModalService } from '../_services/modal.service';
import { ApiService } from '../_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { SharedModule } from '../theme/shared/shared.module';

@Component({
  selector: 'app-view-logs',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-logs.component.html',
  styleUrl: './view-logs.component.scss'
})
export class ViewLogsComponent {
  @Input() document_id: any;
  @Input() document_type: any;
  @Input() title: any = "View Logs";
  loading = false;
  btnName = "Ok";
  returnUrl: string | undefined;
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'action', display: 'Action' },
    { key: 'description', display: 'Description' },
    { key: 'created_at', display: 'Date', format: 'dateFormat' },
    { key: 'created_user', display: 'Action By' },
  ];
  dataList: any;

  constructor(
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.getAll(this.document_type, this.document_id);
  }

  getAll(document_type, document_id) {
    this.apiService.get(`${document_type}/logs/${document_id}`)
      .subscribe({
        next: data => {
          this.dataList = data.data;
        },
        error: error => {
          console.error('Error fetching document logs:', error);
          this.toastr.error('Failed to load logs', 'Error');
        }
      });
  }


  closeModal() {
    this.activeModal.close();

  }
}
