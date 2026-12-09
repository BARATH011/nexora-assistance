import { Component, ElementRef, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import * as XLSX from 'xlsx';
import { FormBuilder, FormGroup, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { DattaConfig } from 'src/app/app-config';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { SharedService } from 'src/app/shared/shared.service';
import { HttpClient } from '@angular/common/http';


@Component({
  selector: 'app-excel-upload',
  //standalone: true,
 // imports: [],
  templateUrl: './excel-upload.component.html',
  styleUrl: './excel-upload.component.scss'
})
export class ExcelUploadComponent {

  file: File | null = null;
  loading = false;
  settingsData: any = { PageName: '' , Query:''};


      constructor(private fb: FormBuilder,
        private route: ActivatedRoute,
        private router: Router,
        private modalService: ModalService,
        private apiService: ApiService,
        private mService: NgbModal,
        private toastr: ToastrService,
        private userAccessService: UserAccessService,
        private masterService: MasterdataService,
        private sharedService: SharedService,  // Inject the shared service
        private http: HttpClient
      ) { }



  page_list = [
    { page_name: 'items', page_list: 'Item List' },
    { page_name: 'vehicles', page_list: 'Vehicles' },
    { page_name: 'machines', page_list: 'Machines' },
    { page_name: 'businesspartners', page_list: 'Business Partner' },


  ];

  onOptionChange(event: Event) {
    const selectElement = event.target as HTMLSelectElement;
    const selectedValue = selectElement.value;
    this.settingsData.PageName = selectedValue;
    //alert(this.settingsData.PageName);

    this.settingsData.Query=`select * from ${this.settingsData.PageName}`;


  }

  onFileChange(event: any) {
    const target: DataTransfer = <DataTransfer>(event.target);
    if (target.files.length !== 1) throw new Error('Cannot upload multiple files');
    this.file = target.files[0];
  }

  upload() {
    if (!this.file) return;

    const reader: FileReader = new FileReader();
    reader.onload = (e: any) => {
      const bstr: string = e.target.result;
      const wb: XLSX.WorkBook = XLSX.read(bstr, { type: 'binary' });
      const wsname: string = wb.SheetNames[0];
      const ws: XLSX.WorkSheet = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws, { header: 1 });

          // Convert data to an array of objects
          const headers = data[0] as string[];
          const rows = data.slice(1);
          const formattedData = rows.map(row => {
            const obj: any = {};
            headers.forEach((header, index) => {
              obj[header] = row[index];
            });
            return obj;
          });


      this.apiService.post('settings/uploadexcel', { data :formattedData, tableName: this.settingsData.PageName  })
      .subscribe(
        data => {
         // Extract column names from the fetched data
         this.toastr.success('Data uploaded successfully');
         console.log('Upload response:', data);


        },
        error => {
          console.error('Error uploading data:', error);
          this.toastr.error('Failed to upload data' ); // Display error message


        }
      );
 };
    reader.readAsBinaryString(this.file);
  }




  getpagelist(){

  }

}
