// dynamic-tables.component.ts
import { Component, ElementRef, Input, OnInit, ViewChild } from '@angular/core';
import { ApiService } from 'src/app/_services/api.service';
import { DattaConfig } from 'src/app/app-config';

interface TableData {
  id: number;
  name: string;
  value: number;
  category: string;
}

interface TableSection {
  title: string;
  items: TableData[];
  emptyRows: number; // Add this
  isLast?: boolean; // Add this flag
}

@Component({
  selector: 'app-dynamic-tables',
  templateUrl: './dynamic-tables.component.html',
  styleUrls: ['./dynamic-tables.component.scss']
})
export class DynamicTablesComponent implements OnInit {
  tableSections: TableSection[] = [];
  readonly maxHeight = 900; // px
  readonly approximateRowHeight = 40; // px
  displayedData: TableData[] = [];
  emptyRows: any[] = [];
  readonly rowHeight = 40; // px - adjust based on your actual row height
  readonly tableHeight = 800; // px
  @Input() reportData:any = [];
    @ViewChild('content', { static: false }) content: ElementRef;
    fileUrl = DattaConfig.fileUrl;
      constructor(private apiService: ApiService,
        
      ) { }

  ngOnInit(): void {
    //const allData = this.generateSampleData(63);
    //this.createTableSections(allData);
    this.createTableSections(this.reportData.items);
    //this.prepareTableData(allData);
  }

  private generateSampleData(count: number): TableData[] {
    const data: TableData[] = [];
    for (let i = 1; i <= count; i++) {
      data.push({
        id: i,
        name: `Item ${i}`,
        value: Math.random() * 100,
        category: `Category ${Math.ceil(i / 10)}`

      });
    }
    return data;
  }

  // private createTableSections(data: TableData[]): void {
  //   let currentSection: TableData[] = [];
  //   let currentHeight = 0;
  //   let sectionIndex = 1;

  //   data.forEach(item => {
  //     if (currentHeight + this.approximateRowHeight > this.maxHeight) {
  //       this.tableSections.push({
  //         title: `Table ${sectionIndex++}`,
  //         items: [...currentSection]
  //       });
  //       currentSection = [];
  //       currentHeight = 0;
  //     }
  //     currentSection.push(item);
  //     currentHeight += this.approximateRowHeight;
  //   });

  //   // Add the last section if it has items
  //   if (currentSection.length > 0) {
  //     this.tableSections.push({
  //       title: `Table ${sectionIndex}`,
  //       items: currentSection
  //     });
  //   }
  // }

  sumof(val1: any, val2: any) {
    return parseFloat(val1) + parseFloat(val2);
  }

  getFilePath(filename) {
    return this.fileUrl + "" + filename;
  }

  private createTableSections(data: TableData[]): void {
    let currentSection: TableData[] = [];
    let currentHeight = 0;
    let sectionIndex = 1;
    const rowsPerTable = Math.floor(this.maxHeight / this.approximateRowHeight) - 1; // -1 for header row

    data.forEach(item => {
      if (currentSection.length >= rowsPerTable) {
        this.finalizeTableSection(currentSection, sectionIndex++, false);
        currentSection = [];
        currentHeight = 0;
      }

      currentSection.push(item);
      currentHeight += this.approximateRowHeight;
    });

    // Finalize the last section with isLast flag
    if (currentSection.length > 0) {
      this.finalizeTableSection(currentSection, sectionIndex, true);
    }
  }

  private finalizeTableSection(section: TableData[], index: number, isLast: boolean): void {
    const rowsPerTable = Math.floor(this.maxHeight / this.approximateRowHeight) - 1;
    const emptyRowsNeeded = Math.max(0, rowsPerTable - section.length);

    this.tableSections.push({
      title: `Table ${index}`,
      items: [...section],
      emptyRows: emptyRowsNeeded,
      isLast: isLast
    });
  }

  getTotalItems(): number {
    return this.tableSections.reduce((total, section) => total + section.items.length, 0);
  }

  private prepareTableData(data: TableData[]): void {
    this.displayedData = data;

    // Calculate how many empty rows we need
    const visibleRows = Math.floor(this.tableHeight / this.rowHeight);
    const emptyRowsNeeded = Math.max(0, visibleRows - data.length - 1); // -1 for header row

    this.emptyRows = Array(emptyRowsNeeded).fill(null);
  }

  
  public getHtmlContent(): string {
    const contentHtml = this.content.nativeElement.innerHTML;
    const styles = `
        <style>
          .invoice-container {
    font-family: Arial, sans-serif, Helvetica, Calibri;
    font-size: 15px;
    width: 80%;
    margin: 0 auto;
    //border: 1px solid #000;
    padding: 10px;
}

.header {
     text-align: center;
    margin-bottom: 5px;
}
.header img {
    width: 100%;
    
}
.header-image{
    height:120px;
}
.text-left {
    text-align: left;
}

.text-right {
    text-align: right;
}

.text-center {
    text-align: center;
}

.company-info {
    width: 50%;
}

.doc-info {
    width: 50%;
    text-align: right;
}

.contact-info {
    border-bottom: 1px solid #000;
    padding-bottom: 10px;
    margin-bottom: 10px;
}
 /* Base Table Styles */
table {
    width: 100%;
    border-collapse: collapse;
}

/* General .table Styles */
.table, .item-table {
    width: 100%;
    border-collapse: collapse;
    _margin-bottom: 10px;
}

.table .inner-table td, .table .inner-table th{
    border: none;
}

/* Borders and Cell Padding */
.table td, 
.table th, 
.item-table td, 
.item-table th {
    padding: 2px;
    text-align: left;
    border: 1px solid #000;
}
 
/* Specific Styles for .table */
.table th {
    background-color: #f2f2f2;
    border: 1px solid #000!important;
}

.table-bottom-highlight th,
.table-bottom-highlight td {
    border-bottom: 2px solid rgb(146, 200, 240);
}

/* Specific Styles for .item-table */
.item-table tbody td {
    border-left: 1px solid #000; /* Left border */
    border-right: 1px solid #000; /* Right border */
}

/* Ensure the last row has a bottom border */
.item-table tbody tr:last-child td {
    border-bottom: 1px solid #000;
}

/* Footer Styling */
.table tfoot td {
    font-weight: bold;
}
.table-outer-border {
    border: 1px solid #000;
}

table td p{
    padding:0px!important;
   margin:0px;
}

.footer-info {
    border-bottom: 1px solid #000;
    padding-bottom: 10px;
    margin-bottom: 10px;
}

.signature {
    display: flex;
    justify-content: space-between;
    margin-top: 20px;
}

.signature p {
    margin: 0;
}

.sign-area {
    width: 100%;
    display: flex;
    justify-content: space-between;
    margin-top: 10px;
}
     .tables-container {
     font-family: Arial, sans-serif, Helvetica, Calibri;
      font-size: 15px;
      width: 70%;
      margin: 0 auto;
      //border: 1px solid #000;
      padding: 10px;
  }
  
  .table-section {
    margin-bottom: 40px;
  }
  
  .table-section h2 {
    color: #333;
    margin-bottom: 10px;
  }
  
  .table-container {
    height: 800px;
    overflow-y: auto;
    margin-bottom: 20px;
    border: 1px solid #ddd;
  }
  
  table {
    width: 100%;
    border-collapse: collapse;
  }
  
  th, td {
    border: 1px solid #ddd;
    padding: 8px;
    text-align: left;
  }
  
  th {
    background-color: #f2f2f2;
    position: sticky;
    top: 0;
  }

  
.empty-row {
  height: 20px; /* Match your row height */
}

.empty-row td {
  border: 1px solid #eee; /* Lighter border for empty rows */
}

.footer-row {
  background-color: #f2f2f2;
  font-weight: bold;
  position: sticky;
  bottom: 0;
}

 
tfoot {
  position: sticky;
  bottom: 0;
  background-color: white;
}
        </style>
      `;
    return `
        <html>
          <head>${styles}</head>
          <body>${contentHtml}</body>
        </html>
      `;
    //return this.content.nativeElement.innerHTML;
  }

  public generatePDF(): void {
    const htmlContent = this.getHtmlContent();

    this.apiService.put('common/generatePDF', { html: htmlContent }, { responseType: 'blob' }).subscribe(response => {
      const blob = new Blob([response], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      link.download =    'download.pdf';
     // let icurrent_date = this.reportData?.order_no  + "-" + this.current_date.toISOString().slice(0, 10);
     // link.download = 'purchase-order-' + icurrent_date + '.pdf';
      link.click();
      window.URL.revokeObjectURL(url);
    });
  }
}