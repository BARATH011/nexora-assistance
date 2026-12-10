import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { LoadingService } from 'src/app/_services/loading.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { PoDetailsComponent } from '../po-details/po-details.component';
@Component({
  selector: 'app-job-costing-reports',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './job-costing-reports.component.html',
  styleUrl: './job-costing-reports.component.scss'
})
export class JobCostingReportsComponent {

  imageUrl: any = "../../assets/images/cprofit_header.PNG";
  project_list: any = []

  purchaseOrders: any = [];

  filters: any = {
    // search:'',
    // startDate:'2024-01-01',
    // endDate:'2024-08-08',
    // status:'All'
  };
  rowBtnConfig = [

  ];

  tableHeaders = [
    { key: 'costcenter_code', display: 'Code' },
    { key: 'costcenter_name', display: 'Cost Name' },
    { key: 'budget_cost', display: 'Budget(A)' },
    { key: 'total_committed_cost', display: 'Total Committed Cost[PO/SO](B)' },
    { key: 'total_utilized_cost', display: 'Total Utilized Cost[P/S](C)' },
    { key: 'available_committed_cost', display: 'Available Committed Cost (D=B-C)' },
    { key: 'other_actual_cost', display: 'Other Actual Cost(E)' },
    { key: 'total_cost', display: 'Total Cost(F=B+E)' },
    { key: 'balance_budget', display: 'Balance Budget(G=A-F)' },

  ];
  selectedStatus: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
  dataList: any = [];
   fleet_details: any;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  enableFlg: number = 0;
  project_name: any;
  project: any = { code: '', name: '' };
  constructor(private apiService: ApiService,
    private fb: FormBuilder,
    private loadingService: LoadingService,
    private mService: NgbModal,
  ) {
    //let startDate = this.getStartOfMonth();

    //   let endDate = this.current_date.toISOString().slice(0, 10);
    this.filterForm = this.fb.group({

      search: [''],

      fleet_no: [''],
      type_id: [3],

    });
  }
  ngOnInit(): void {
    this.getDropdownData();
    //this.applyFilters(this.filterForm)
  }

  getStartOfMonth(): string {
    let currentDate = new Date();
    let startOfMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1, currentDate.getHours()).toISOString();

    return startOfMonthDate.slice(0, 10);
  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          this.project_list = data.data?.project_list;
          this.loadingService.hide();
        },
        error => {
          console.error(error);
        }
      );
  }




// Add these methods to your component
// toggleExpand(item: any) {
//   item.showChildren = !item.showChildren;
// }

toggleGroupExpand(item: any) {
  item.showGroupChildren = !item.showGroupChildren;
  console.log('Toggle clicked:', item.name, item.showGroupChildren, item.child);
}
toggleCostExpand(group: any) {
  group.showCostChildren = !group.showCostChildren;
    console.log('Cost group clicked:', group.group_code, group.showCostChildren, group.costDetails);
}

expandAll() {
  this.dataList.forEach(item => {
    item.showGroupChildren = true;
    if (item.child) {
      item.child.forEach(group => {
        group.showCostChildren = true;
      });
    }
  });
}

collapseAll() {
  this.dataList.forEach(item => {
    item.showGroupChildren = false;
    if (item.child) {
      item.child.forEach(group => {
        group.showCostChildren = false;
      });
    }
  });
}

// Modify your applyFilters method to transform the data
applyFilters(filterForm: FormGroup): void {
  const filters = filterForm.value;
  this.loadingService.show();

  this.apiService.post('reports/job-costing-reports', filters)
    .subscribe(
      data => {
        this.enableFlg = 1;
        this.fleet_details = data.project_details;

        // Transform data to nested structure
        this.dataList = this.transformData(data.data);
        this.loadingService.hide();
      },
      error => {
        console.error(error);
        this.loadingService.hide();
      }
    );
}

// Helper function to create nested structure
private transformData(data: any[]): any[] {
  return data.map(category => {
    // Group items by group_code
    const groupsMap = new Map();

    category.child.forEach(item => {
      const groupCode = item.group_code;
      if (!groupsMap.has(groupCode)) {
        groupsMap.set(groupCode, {
          group_code: groupCode,
          group_name: item.group_name,
          showGroupChildren: false,
          details: []
        });
      }
      groupsMap.get(groupCode).details.push(item);
    });

    return {
      ...category,
      showChildren: false,
      groups: Array.from(groupsMap.values())
    };
  });
}

  // applyFilters(filterForm: FormGroup): void {
  //   const filters = filterForm.value;

  //   this.loadingService.show();
  //   this.apiService.post('reports/job-costing-reports', filters)
  //     .subscribe(
  //       data => {
  //         this.enableFlg = 1;
  //         this.dataList = data.data;
  //         this.fleet_details = data.project_details;
  //         this.loadingService.hide();
  //       },
  //       error => {
  //         console.error(error);
  //         this.loadingService.hide();
  //       }
  //     );
  // }


  // toggleExpand(item: any) {
  //   item.showChildren = !item.showChildren;
  // }

  toggleWchild(whse: any) {
    whse.showWchild = !whse.showWchild;
  }

  // expandAll() {
  //   this.dataList.forEach(item => {
  //     item.showChildren = item.whse ? false : true;
  //     if (item.warehouses) {
  //       // item.showWchild = true;
  //       item.warehouses.forEach(detail => detail.showWchild = true);
  //     }
  //     if (item.warehouses.details) {
  //       item.details.forEach(detail => detail.expanded = true);
  //     }
  //   });
  // }

  // collapseAll() {
  //   this.dataList.forEach(item => {
  //     item.showChildren = false;
  //     if (item.warehouses) {
  //       // item.showWchild = false;
  //       item.warehouses.forEach(detail => detail.showWchild = false);
  //     }
  //     if (item.warehouses?.details) {
  //       item.warehouses?.details.forEach(detail => detail.expanded = false);
  //     }
  //   });
  // }
  viewDocument(item: any, document_type) {
  }
  viewItemsDetails(item: any) {
    // const modalOptions: NgbModalOptions = {
    //   backdrop: 'static',
    //   keyboard: false,
    //   size:'xl'
    // };

    // const modalRef = this.mService.open(ViewItemComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.itemId = item;
  }

  onBasedChange(event: any) {
    //this.filterChanged.emit({ status: this.selectedStatus });
  }

  exportToExcel(): void {


    // Filter the dataList to include only the selected keys in tableHeaders
    const filteredData = this.dataList.map(item => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const keys = header.key.split('.'); // Handle nested keys
        row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
      });
      return row;
    });

    // Create a worksheet with the filtered data
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(filteredData);

    // Generate the workbook
    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };

    // Write the workbook to an Excel buffer
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

    // Save the Excel file
    this.saveAsExcelFile(excelBuffer, 'VehicleEquipmentReport');
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }

  print(): void {
    const printContents = document.getElementById('poTable').outerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  }


  printPreview(): void {
    // Find the section to print
    const section = document.getElementById('printSection');
    const imageUrl = this.imageUrl;  // Assuming imageUrl is already set in the component

    if (section) {
      // Remove the 'hide' class to show the section for printing
      section.classList.remove('hide');

      // Create a new window for printing
      const printWindow = window.open('', '', 'height=600,width=800');
      const printContents = section.outerHTML;

      // Clone the section and add the image dynamically
      const clonedSection = section.cloneNode(true) as HTMLElement;
      const image = new Image();
      image.src = imageUrl;
      image.alt = 'Header Image';
      image.className = 'header-image'; // Apply your styles if needed
      image.onload = () => {
        // Add content to the new print window
        printWindow.document.write('<html><head><title>Print Preview</title>');
        printWindow.document.write(`<style>body { font-family: Arial, sans-serif;  }
         .report-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
              border:1px solid #000!important;
            }

            .report-table th,
            .report-table td {
              text-align: center;
              padding: 8px;
              border:1px solid #000!important;
            }
              .header-image {
            display: block;
            margin: 0 auto;
            width: 100%;
            max-width: 200px;
            height: auto;
          }

        </style>`); // Optional: Add custom styles
        printWindow.document.write('</head><body>');
        // Inject the image into the print window
        //    printWindow.document.write('<img src="' + imageUrl + '" alt="Header Image" class="header-image" />');
        printWindow.document.write(clonedSection.outerHTML); // Include the cloned section

        // printWindow.document.write(printContents); // Print the section content
        printWindow.document.write('</body></html>');

        // Wait for the window content to load, then trigger the print
        printWindow.document.close(); // Close the document stream
        printWindow.focus(); // Focus on the print window to ensure it shows up
        printWindow.print(); // Trigger the print dialog

        // After printing, add the 'hide' class back to the section
        section.classList.add('hide');
      };

      image.onerror = () => {
        console.error('Image failed to load.');
      };
    }
  }

  async exportToPDF(): Promise<void> {
    const filters = this.filterForm.value;

    // Define a number formatter
    const numberFormatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });

    // Flatten the data structure and filter the data based on table headers
    const flattenedData = [];
    let grandTotal = {}; // To keep track of grand totals
    const categoryTotals = []; // To store subtotals for each category
    let i = 1;

    this.dataList.forEach((category) => {
      const row: any = { 'Category': category.name };
      flattenedData.push(row);

      // Initialize category subtotal
      let categorySubtotal = {};
      this.tableHeaders.forEach(header => {
        categorySubtotal[header.display] = 0;
      });

      category.child.forEach((item) => {
        const row: any = {};
        this.tableHeaders.forEach(header => {
          const keys = header.key.split('.'); // Handle nested keys
          const value = keys.reduce((acc, key) => acc && acc[key], item) || 0;

          // Format numbers where applicable
          row[header.display] = typeof value === 'number' ? numberFormatter.format(value) : value;

          // Sum up values for the category
          if (typeof value === 'number') {
            categorySubtotal[header.display] =
              (categorySubtotal[header.display] || 0) + value;

            // Update grand total
            grandTotal[header.display] =
              (grandTotal[header.display] || 0) + value;
          }
        });

        // Add a category name field for clarity in the table
        row['Category'] = i++;
        flattenedData.push(row);
      });

      // Append category subtotal row
      const subtotalRow = { Category: `${category.name} - Subtotal` };
      this.tableHeaders.forEach(header => {
        if (header.display == 'Code' || header.display == 'Cost Name') {
          subtotalRow[header.display] = '';
        }
        else {
          subtotalRow[header.display] = numberFormatter.format(categorySubtotal[header.display] || 0);
        }

      });
      flattenedData.push(subtotalRow);
      categoryTotals.push(subtotalRow);
    });

    // Add grand total row at the end
    const grandTotalRow = { Category: 'Grand Total' };
    this.tableHeaders.forEach(header => {
      if (header.display == 'Code' || header.display == 'Cost Name') {
        grandTotalRow[header.display] = '';
      }
      else {
        grandTotalRow[header.display] = numberFormatter.format(grandTotal[header.display] || 0);
      }

    });
    flattenedData.push(grandTotalRow);

    // Define filename and title
    const title = 'Job Costing - Reports';
    const filename = 'DetailsofJobCostingReports.pdf';

    // Initialize jsPDF
    const doc = new jsPDF('l', 'mm', 'a4');
    const imageUrl = 'assets/images/cprofit_header.PNG';

    // Add Header Image
    const headerImage = await this.fetchBase64(imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;

    // Add header image at the top
    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    // Add title below the header
    let startY = imageHeight + 10;
    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY += 10;

    // Step 5: Add Custom HTML Table Data (Fleet Details Table)
    const fleetDetailsTable = [
      ['Project No', this.fleet_details?.project_code || 'N/A'],
      ['Project', this.fleet_details?.project_name || 'N/A'],
      ['Start Date', this.formatDate(this.fleet_details?.document_date) || 'N/A'],
      ['Exp.End Date', this.formatDate(this.fleet_details?.document_date) || 'N/A'],
      ['Contract Value', this.fleet_details?.contract_value || 'N/A'],
      ['Total Contract Value', this.fleet_details?.contract_value || 'N/A'],
    ];

    // Add the Fleet Details Table
    (doc as any).autoTable({
      startY: startY,
      head: [],
      body: fleetDetailsTable,
      theme: 'grid',
      styles: { fontSize: 6, overflow: 'linebreak' },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 40 },
        1: { cellWidth: 80 },
      },
    });

    // Step 6: Move StartY to below the Fleet Details Table
    const fleetDetailsEndY = (doc as any).lastAutoTable.finalY;
    startY = fleetDetailsEndY + 10;


    // Format the dates if needed based on the filters
    flattenedData.map(row => {
      if (filters.type_id == "3") {
        row.purchase_date = this.formatDate(row.purchase_date); // Format purchase_date
      } else {
        row.last_calibration_date = this.formatDate(row.last_calibration_date); // Format last_calibration_date
        row.installation_date = this.formatDate(row.installation_date); // Format installation_date
        row.last_recondition_date = this.formatDate(row.last_recondition_date); // Format last_recondition_date
      }
    });

    // Define table columns and rows
    const tableColumns = ["Category", ...this.tableHeaders.map(header => header.display)];
    const tableRows = flattenedData.map(row => tableColumns.map(column => row[column] || ""));

    // Define column styles for autoTable
    // Define column styles for autoTable
    const columnStyles = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap', halign: (i === 0 || i === 1 || i === 2) ? 'left' : 'right' }; // Align numeric columns to the right
    }


    // Add the table using autoTable
    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      startY: startY,
      styles: { fontSize: 6, overflow: 'linebreak' },
      columnStyles: columnStyles,
      theme: 'grid',
    });

    // Save the PDF
    doc.save(filename);
  }



  // async exportToPDF(): Promise<void> {
  //   const filters = this.filterForm.value;

  //   // Flatten the data structure and filter the data based on table headers
  //   const flattenedData = [];
  //   let i =1;
  //   this.dataList.forEach((category) => {
  //     const row: any = { 'Category' : category.name};
  //     flattenedData.push(row);

  //     category.child.forEach((item) => {
  //       const row: any = {};
  //       this.tableHeaders.forEach(header => {
  //         const keys = header.key.split('.'); // Handle nested keys
  //         row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
  //       });
  //       // Add a category name field for clarity in the table
  //       row["Category"] = i++;
  //       flattenedData.push(row);
  //     });
  //   });

  //   // Define filename and title
  //   const title = 'Job Costing - Reports';
  //   const filename = 'DetailsofJobCostingReports.pdf';

  //   // Initialize jsPDF
  //   const doc = new jsPDF('l', 'mm', 'a4');
  //   const imageUrl = 'assets/images/cprofit_header.PNG';

  //   // Add Header Image
  //   const headerImage = await this.fetchBase64(imageUrl);
  //   const pageWidth = doc.internal.pageSize.getWidth();
  //   const imageHeight = 40;

  //   // Add header image at the top
  //   doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

  //   // Add title below the header
  //   let startY = imageHeight + 10;
  //   doc.setFontSize(14);
  //   doc.text(title, 10, startY);
  //   startY += 10;

  //   // Format the dates if needed based on the filters
  //   flattenedData.map(row => {
  //     if (filters.type_id == "3") {
  //       row.purchase_date = this.formatDate(row.purchase_date); // Format purchase_date
  //     } else {
  //       row.last_calibration_date = this.formatDate(row.last_calibration_date); // Format last_calibration_date
  //       row.installation_date = this.formatDate(row.installation_date); // Format installation_date
  //       row.last_recondition_date = this.formatDate(row.last_recondition_date); // Format last_recondition_date
  //     }
  //   });

  //   // Define table columns and rows
  //   const tableColumns = ["Category", ...this.tableHeaders.map(header => header.display)];
  //   const tableRows = flattenedData.map(row => tableColumns.map(column => row[column] || ""));

  //   // Define column styles for autoTable
  //   const columnStyles = {};
  //   for (let i = 0; i < tableColumns.length; i++) {
  //     columnStyles[i] = { cellWidth: 'wrap' };
  //   }

  //   // Add the table using autoTable
  //   (doc as any).autoTable({
  //     head: [tableColumns],
  //     body: tableRows,
  //     startY: startY,
  //     styles: { fontSize: 6, overflow: 'linebreak' },
  //     columnStyles: columnStyles,
  //     theme: 'grid',
  //   });

  //   // Save the PDF
  //   doc.save(filename);
  // }


  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short', // Abbreviated month name (e.g., "Dec")
      day: '2-digit',
    };
    return date.toLocaleDateString('en-US', options); // Customize the locale and options as needed
  }

  async fetchBase64(url: string): Promise<string> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

calculateSubtotal(childArray: any[], field: string): number {
  let total = 0;

  for (const group of childArray) {
    if (Array.isArray(group.costDetails)) {
      total += group.costDetails.reduce((sum, detail) => {
        return sum + (parseFloat(detail[field]) || 0);
      }, 0);
    }
  }

  return total;
}


  calculateGrandTotal(dataList: any[], field: string): number {
    return dataList.reduce((grandSum, item) => {
      const childSum = this.calculateSubtotal(item.child || [], field);
      return grandSum + childSum;
    }, 0);
  }

  getProjectName() {
    const uom = this.project_list?.find(item => item.id == this.filterForm.get('search').value);
    this.project_name = uom ? uom.name : '';
  }


  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "bp_project") {
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      // modalRef.componentInstance.overall_amount = this.model.total;
      //  modalRef.componentInstance.status_id = 'All';

      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let project_id = item.id;
        this.filterForm.patchValue({
          search: project_id
        });
        this.project = item;


        modalRef.close();
      });
    }
  }


  viewCommittedDetails(item) {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    modalRef = this.mService.open(PoDetailsComponent, modalOptions);
    modalRef.componentInstance.project_id = item.project_id;
    modalRef.componentInstance.cost_center_id = item.costcenter_id;

    //modalRef.componentInstance.payment_means = this.model.payment_means || {};
    // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    //   let project_id = item.id;
    //   this.filterForm.patchValue({
    //     search: project_id
    //   });
    //   this.project = item;


    //   modalRef.close();
    // });
  }
}
