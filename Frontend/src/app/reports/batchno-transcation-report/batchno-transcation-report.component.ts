import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
 
import { SharedModule } from 'src/app/theme/shared/shared.module';
@Component({
  selector: 'app-batchno-transcation-report',
  
  templateUrl: './batchno-transcation-report.component.html',
  styleUrl: './batchno-transcation-report.component.scss'
})
export class BatchnoTranscationReportComponent {
 
     
    
    title:any = "Batch Number Transcations Reports";
    btnName:any ="Ok";
    loading = false;
    returnUrl: string | undefined;
    
    @Input() base_type:any;
    @Input() base_id:any;
    @Input() state: any;
    @Input('itemId') itemId!: number;
    @Input('tabId') tabId!: number;
    @Input('tabFlg') tabFlg!: number;
    
  serialNoItems: any = [];
  documentRows: any;
  selectedItems: any;
  item_list: any = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    
    private toastr: ToastrService,
    private mService: NgbModal,
    public activeModal: NgbActiveModal,
    private masterService: MasterdataService,
    private alertService: AlertService,
    ) { }
  
   

  ngOnInit() {
    
      this.getItemData(this.base_type, this.base_id);
   
  }

  getItemData(base_type: any, base_id:any)
    {
      this.apiService.post('reports/batchnoTranscationReport ', {base_type, base_id})
              .subscribe(
                  data => {
                  this.serialNoItems = data.data;
                 
                  }
                );
    }

  closeModal() {
    this.activeModal.close();
   
  }

  getItemName(item_id: any): string {
    if(item_id !='' && this.item_list)
    {
      const uom = this.item_list.find(item => item.id == item_id);
    return uom ? uom.name : '';
    }
    else return '';
  }
  
  toggleSelected(event: any, item: any, index:any) {
    this.serialNoItems.forEach(rowitem => rowitem.is_selected = false);
    item.is_selected = true;
    this.selectedItems = { ...item };
    
    
  }
  
  send(){
    this.activeModal.close();
  }
 
}
