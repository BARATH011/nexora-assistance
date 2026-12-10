import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { PdfViewerModule } from 'ng2-pdf-viewer';
import { DattaConfig } from 'src/app/app-config';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-view-attach',
  standalone: true,
  imports: [PdfViewerModule, CommonModule],
  templateUrl: './view-attach.component.html',
  styleUrl: './view-attach.component.scss'
})
export class ViewAttachComponent {
  fileUrl = DattaConfig.fileUrl;
  types = "items";
  title : any = "Add Business Partner";
  model: any = {
  
};
  loading = false;
   btnName="Ok";
  
  @Input() imageUrl:any;
  @Input() itemData:any = {};
  fileType: string;
  ngOnInit() {
    console.log("itemData",this.itemData)
    this.fileType = this.getFileType(this.itemData.filename);
  }

  getFileType(filename: string): string {
    const ext = filename.split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) return 'image';
    if (['pdf'].includes(ext)) return 'pdf';
    if (['xlsx', 'xls', 'csv'].includes(ext)) return 'excel';
    if (['ppt', 'pptx'].includes(ext)) return 'powerpoint';
    return 'unknown';
  }


  send(){
    //alert();
  }
}
