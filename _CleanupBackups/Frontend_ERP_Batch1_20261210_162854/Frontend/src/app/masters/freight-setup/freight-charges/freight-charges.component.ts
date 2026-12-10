// import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
// import { NgForm } from '@angular/forms';
// import { ActivatedRoute, Router } from '@angular/router';
// import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { ToastrService } from 'ngx-toastr';
// import { ApiService } from 'src/app/_services/api.service';
// import { MasterdataService } from 'src/app/_services/masterdata.service';
// import { ModalService } from 'src/app/_services/modal.service';
// import { TabService } from 'src/app/_services/tab.service';
// import { SharedModule } from 'src/app/theme/shared/shared.module';

// @Component({
//   selector: 'app-freight-charges',
//   // standalone: true,
//   // imports: [SharedModule],
//   templateUrl: './freight-charges.component.html',
//   styleUrl: './freight-charges.component.scss'
// })
// export class FreightChargesComponent {

//   title: any = "Freight Charges";

//   btnName: any = "Ok";
//   loading = false;
//   returnUrl: string | undefined;
//   @Input() freight_charges: any[] = [];
//   @Input() module_type:any = 'purchase';

//   @Output() freightCharges = new EventEmitter<any>();
//   tax_group_list: any = []
//   @ViewChild('f') ngForm: NgForm;
//   total_amount: any;
//   total_tax_amount: any;
//   total_gross_amount: any;
//   default_tax_code: string;
//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private modalService: ModalService,
//     private apiService: ApiService,
//     private mService: NgbModal,
//     private cdr: ChangeDetectorRef,
//     private zone: NgZone,
//     private toastr: ToastrService,
//     private masterService: MasterdataService,
//     private activeModel: NgbActiveModal,
//      private tabService: TabService,
//   ) { }

//   ngOnInit() {
//     console.log("freight_charges:", this.freight_charges);
//      this.default_tax_code = this.tabService.getDefaultTaxCode(this.module_type) || '';
//     this.getDropdownData()
//     if (this.freight_charges.length == 0) {
//       // this.getItemData(this.itemId?.id);
//       this.btnName = "Save";
//       // this.freight_charges = [
//       //     {id:'', freight_id:'', freight_name:'Custom Duty', remarks:'', net_amount:''},
//       //     {id:'', freight_id:'', freight_name:'Transport Charges', remarks:'', net_amount:''},
//       //   ];
//       this.getFreightData();
//     }
//     else {

//       this.btnName = "Update";
//       this.updateTotal();
//     }
   
//   }

//   send() {
//     const payload = {
//       freight_charges: this.freight_charges,
//       freight_tax_amount: this.total_tax_amount,
//       freight_amount: this.total_amount
//   };
//     this.freightCharges.emit(payload);
//     this.activeModel.close();
//   }

//   onInputChange(event: any, index: number, field: string) {
//     //let val = event.target.value
//     //this.freight_charges[index][field] = val;
//     this.updateTotal();
//   }

//   getTaxRate(code: any) {
//     const uom = this.tax_group_list.find(item => item.id == code);
//     return uom ? uom.rate_percentage : 0;
//   }


//   onchangeTaxcode(value: any, index: number, field: string) {
//     console.log('items:', value);
//     this.freight_charges[index]['tax_rate'] = this.getTaxRate(value);

//     console.log('items:', value);
//     //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
//     //this.updateGrandTotal();
//     this.updateTotal();
//   }

//   getFreightData() {
//     this.apiService.get('freightsetup')
//       .subscribe(
//         data => {
//           const dataList = data.data;
//           this.freight_charges = []; // Ensure freight_charges is an empty array
//  const defaultTaxCode = this.tax_group_list.find(tax => tax.id === 9);
//  console.log("defaultTaxCode", defaultTaxCode)
//         const defaultTaxCodeId = defaultTaxCode ? defaultTaxCode.id : this.default_tax_code;
// console.log("defaultTaxCodeId", defaultTaxCodeId)
//           dataList.forEach((items, index) => {
//             // Initialize each element in freight_charges as an empty object before setting properties
//             this.freight_charges[index] = {
//               id: '',
//               freight_id: items.id,
//               freight_name: items.name,
//               remarks: "",
//               // tax_rate:this.getTaxRate(this.default_tax_code),
//                tax_rate: this.getTaxRate(defaultTaxCodeId),
//               // tax_code: this.default_tax_code,
//                tax_code: defaultTaxCode,
//               tax_amount: items.tax_amount,
//               net_amount: "",
//               gross_amount:'',
//               revenue_account_id:items.revenue_account_id,
//               expense_account_id:items.expense_account_id,
//               input_taxgroup_id:items.input_taxgroup_id,
//               output_taxgroup_id:items.output_taxgroup_id,
//               input_gl_account_id:items.input_gl_account_id,
//               output_gl_account_id:items.output_gl_account_id
//             };
//           });


//         },
//         error => {
//           // Handle error here if needed
//           console.error('Error fetching freight data', error);
//         }
//       );
//   }


//   updateTotal(): void {
//     this.freight_charges.forEach(item => {
//       let tax_code = (item.tax_code) ;
//       //const tax_rate = this.getTaxRate(tax_code);
//       const tax_rate = parseFloat(item.tax_rate) || this.getTaxRate(tax_code);
//       item.tax_rate = tax_rate;
//       const net_amount = parseFloat(item.net_amount) || 0;
//       const tax_amount = net_amount * (tax_rate / 100)
//       item.tax_amount = tax_amount;

//       item.gross_amount = net_amount + tax_amount;

//     });

//     let total_amount = this.freight_charges.reduce((sum, item) => {
//       const itemTotal = parseFloat(item.net_amount) || 0;
//       console.log(`Item total: ${itemTotal}`);
//       return sum + itemTotal;
//     }, 0);

//     this.total_amount = total_amount;

//     let total_tax_amount = this.freight_charges.reduce((sum, item) => {
//       const itemTotal = parseFloat(item.tax_amount) || 0;
//       console.log(`Item total: ${itemTotal}`);
//       return sum + itemTotal;
//     }, 0);
//     this.total_tax_amount = total_tax_amount;

//     let total_gross_amount = this.freight_charges.reduce((sum, item) => {
//       const itemTotal = parseFloat(item.gross_amount) || 0;
//       console.log(`Item total: ${itemTotal}`);
//       return sum + itemTotal;
//     }, 0);
//     this.total_gross_amount = total_gross_amount;
//   }

//   getDropdownData() {
//     this.apiService.get('common/getDropdownData')
//       .subscribe(
//         data => {
//           //  console.log(data.message);
//           var dataList = data.data;
//           if(this.module_type == "purchase")
//           this.tax_group_list = dataList?.input_taxgroup_list;
//           else if(this.module_type == "sales")
//           this.tax_group_list = dataList?.output_taxgroup_list;

//         });
//   }

// }


import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-freight-charges',
  templateUrl: './freight-charges.component.html',
  styleUrl: './freight-charges.component.scss'
})
export class FreightChargesComponent {

  title: any = "Freight Charges";

  btnName: any = "Ok";
  loading = false;
  returnUrl: string | undefined;
  @Input() freight_charges: any[] = [];
  @Input() module_type: any = 'purchase';
  @Input() existing_freight_total: number = 0;

  @Output() freightCharges = new EventEmitter<any>();
  tax_group_list: any = []
  @ViewChild('f') ngForm: NgForm;
  total_amount: any;
  total_tax_amount: any;
  total_gross_amount: any;
  default_tax_code: string;
  
  // ✅ NIL tax code ID - always use this for purchase
  private readonly NIL_TAX_CODE_ID = '9';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private activeModel: NgbActiveModal,
    private tabService: TabService,
  ) { }

  ngOnInit() {
    console.log("freight_charges:", this.freight_charges);
    
    // ✅ ALWAYS use NIL tax code for purchase
    this.default_tax_code = this.NIL_TAX_CODE_ID;
    
    this.getDropdownData();
    
    if (this.freight_charges.length == 0) {
      this.btnName = "Save";
      this.getFreightData();
    } else {
      this.btnName = "Update";
      // ✅ Force NIL tax code on existing freight charges
      this.freight_charges.forEach(item => {
        item.tax_code = this.NIL_TAX_CODE_ID;
        item.tax_rate = 0;
        item.tax_amount = 0;
      });

      const sumOfRows = this.freight_charges.reduce(
        (s, i) => s + (parseFloat(i.net_amount) || 0), 0
      );
      if (sumOfRows === 0 && this.existing_freight_total > 0) {
        this.prefillMissingBreakdown();
      }

      this.updateTotal();
    }
  }

  send() {
    const payload = {
      freight_charges: this.freight_charges,
      freight_tax_amount: this.total_tax_amount,
      freight_amount: this.total_amount
    };
    this.freightCharges.emit(payload);
    this.activeModel.close();
  }

  onInputChange(event: any, index: number, field: string) {
    this.updateTotal();
  }

  getTaxRate(code: any) {
    // ✅ Always return 0 for NIL tax
    if (code === this.NIL_TAX_CODE_ID) {
      return 0;
    }
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : 0;
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    // ✅ Force NIL tax code - don't allow changes
    this.freight_charges[index]['tax_code'] = this.NIL_TAX_CODE_ID;
    this.freight_charges[index]['tax_rate'] = 0;
    this.updateTotal();
  }

  getFreightData() {
    this.apiService.get('freightsetup')
      .subscribe(
        data => {
          const dataList = data.data;
          this.freight_charges = [];
          
          dataList.forEach((items, index) => {
            this.freight_charges[index] = {
              id: '',
              freight_id: items.id,
              freight_name: items.name,
              remarks: "",
              // ✅ ALWAYS use NIL tax code
              tax_code: this.NIL_TAX_CODE_ID,
              tax_rate: 0,
              tax_amount: 0,
              net_amount: "",
              gross_amount: '',
              revenue_account_id: items.revenue_account_id,
              expense_account_id: items.expense_account_id,
              input_taxgroup_id: items.input_taxgroup_id,
              output_taxgroup_id: items.output_taxgroup_id,
              input_gl_account_id: items.input_gl_account_id,
              output_gl_account_id: items.output_gl_account_id
            };
          });
          
          if (this.existing_freight_total > 0) {
            this.prefillMissingBreakdown();
          }

          this.updateTotal();
        },
        error => {
          console.error('Error fetching freight data', error);
        }
      );
  }

  private prefillMissingBreakdown(): void {
    const target =
      this.freight_charges.find(i => (i.freight_name || '').toLowerCase().includes('other')) ||
      this.freight_charges[this.freight_charges.length - 1];
    if (target) {
      target.net_amount = this.existing_freight_total;
    }
  }

  updateTotal(): void {
    this.freight_charges.forEach(item => {
      // ✅ Force NIL tax - tax_rate is always 0
      item.tax_code = this.NIL_TAX_CODE_ID;
      item.tax_rate = 0;
      const net_amount = parseFloat(item.net_amount) || 0;
      // ✅ Tax amount is always 0
      item.tax_amount = 0;
      // Gross amount = net amount (no tax)
      item.gross_amount = net_amount;
    });

    let total_amount = this.freight_charges.reduce((sum, item) => {
      const itemTotal = parseFloat(item.net_amount) || 0;
      return sum + itemTotal;
    }, 0);

    this.total_amount = total_amount;
    this.total_tax_amount = 0;
    this.total_gross_amount = total_amount;
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          if (this.module_type == "purchase") {
            this.tax_group_list = dataList?.input_taxgroup_list;
          } else if (this.module_type == "sales") {
            this.tax_group_list = dataList?.output_taxgroup_list;
          }
        });
  }
}