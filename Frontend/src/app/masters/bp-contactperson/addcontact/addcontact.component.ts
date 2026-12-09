
import { AfterViewInit, Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AddbranchComponent } from '../../branch/addbranch/addbranch.component';
import { ModalContentService } from 'src/app/_services/modal-content.service';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { BpContactpersonComponent } from '../bp-contactperson.component';
@Component({
  selector: 'app-addcontact',
  
  templateUrl: './addcontact.component.html',
  styleUrl: './addcontact.component.scss'
})
export class AddcontactComponent implements AfterViewInit {
  
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
    title : any = "Add Contact Person";
    model: any = { 
      
    };
    loading = false;
    returnUrl: string | undefined;
    @Input() branchList: any[];
    @ViewChild('f') ngForm: NgForm;
    @Input() itemId: any = { id: "", name:""};
    @Output() addContactPerson = new EventEmitter<any>();
    @Output() updateContactPerson = new EventEmitter<any>();
      gender_list:any =[
        {id:'Male', name:'Male'},
        {id:'Female', name:'Female'},
      ];
      email_group_list :any = [];
      country_list : any=[];
    types = "businesspartner";
    editMode = false;
    btnName: string;
  
    constructor(
      private route: ActivatedRoute,
      private router: Router,
      private modal: NgbModal,
      private modalService : ModalService,
      private apiService : ApiService,
      private parentComponent: BpContactpersonComponent,
      private modalContentService: ModalContentService,
      private http: HttpClient,
      public activeModal: NgbActiveModal,
      ) { }
      
    ngOnInit() {
      
      console.log("branchId:", this.itemId);
      this.model = this.itemId ;
      this.title = "Add Contact Person";
      console.log('title:',this.title)
      
    }
  
    ngAfterViewInit(): void {
      if(this.itemId?.id == "")
        {
          this.title = "Add Contact Person";
          this.btnName = "Save";
        }
        else {
          this.title = "Edit Contact Person";
          this.editMode = true;
          this.btnName = "Update";
         // this.getItemData(this.itemId?.id);
          
        }
  
      
     
    }
  
    
   getItemData(item_id)
   {
      this.apiService.get('businesspartner/'+item_id)
             .subscribe(
                 data => {
                  this.model = data.data;
                 }
                );
    }
  
   
    send() {    this.ngForm.onSubmit(undefined); }
    saveFormsubmit(f:NgForm) {
      let dataModel = this.model;
            console.log("dataModel:",dataModel)
            let itemId = this.model.id;
            this.activeModal.close();
        if(itemId == "")
          {
            this.selectedWarehouse.emit(dataModel);
           // this.parentComponent.addContactPerson(dataModel);

          }
          else 
          {
             
            this.parentComponent.updateContactPerson(dataModel);
          }
           
          
   }
  
      
    
  }
  