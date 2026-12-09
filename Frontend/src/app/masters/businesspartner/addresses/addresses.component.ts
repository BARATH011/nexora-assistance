//  import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
// import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
// import { SharedModule } from 'src/app/theme/shared/shared.module';
// import { AddAddressComponent } from './add-address/add-address.component';
// import { ApiService } from 'src/app/_services/api.service';
// @Component({
//   selector: 'app-addresses',

//   templateUrl: './addresses.component.html',
//   styleUrl: './addresses.component.scss'
// })
// export class AddressesComponent implements OnInit {

//   @Input('title') title = '';
//   @Input('edit') editMode = false;
//   @Input() addresses: any[] = [];
//   //@Output() attachments_list = new EventEmitter<any>();
  
//   @Input('bp_id') bp_id: any = '';
//   @Input('type') type: any;
//   address_type: any = "";
//    @Output() addressesChanged = new EventEmitter<any[]>();
//   @Output() attachmentsChanged = new EventEmitter<any[]>();
//   // contactPersons: any[] = [];
//   newContactPerson: any = {}; // Initialize newContactPerson
//   constructor(
//     private modal: NgbModal,
//     private apiService: ApiService,
//   ) { }

//   ngOnInit(): void {
//     if (this.title == "Billing Address") {
//       this.address_type = "billing_address";
//     }
//     else if (this.title == "Shipping Address") {
//       this.address_type = "shipping_address";
//     }
//   }

//   openaddModel() {
//     let modalOptions: NgbModalOptions = {
//       backdrop: 'static',
//       keyboard: false,
//       size: 'md'
//     };

//     let modalRef = this.modal.open(AddAddressComponent, modalOptions);
//     modalRef.componentInstance.title = this.title;
//     modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
//       // Check if warehouse with the same id already exists in selected_whse
//       //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
//       this.addresses.push(item);
//       console.log("addresses:", this.addresses);
//       modalRef.close();
//     });
//   }

//   toggleDefault(event: any, item: any) {
//     this.addresses.forEach(person => {
//       person.is_default = false;
//     });
//     item.is_default = event.target.checked; // Update item.is_default with the new checkbox value
//   }


//   addContactPerson(contactPerson: any) {
//     console.log("contactPerson:", contactPerson)
//     this.addresses.push(contactPerson);
//     console.log("contactPerson:", this.addresses);
//     this.newContactPerson = {};
//   }
//   removeContactPerson(address_id: any, index: any) {

//     if (address_id == "") {
//       // this.addresses = this.addresses.filter(person => person.id !== address_id);
//       this.addresses.splice(index, 1);
//       this.addressesChanged.emit(this.addresses);
//     }
//     else {
//       this.apiService.post('businesspartner/deleteAddress', { address_id, address_type: this.address_type, bp_id: this.bp_id })
//         .subscribe(
//           data => {
//             this.addresses = data.data;
//             this.addressesChanged.emit(this.addresses);
//           }
//         );
//     }

//   }

  
//   updateAddress(updatedContactPerson: any) {
//     // const index = this.addresses.findIndex(person => person.id === updatedContactPerson.id);
//     // if (index !== -1) {
//     //   this.addresses[index] = updatedContactPerson;
//     // }
//     // this.addressesChanged.emit(this.addresses);
//     if (!updatedContactPerson) {
//       console.error('Invalid contact person data');
//       return;
//     }

//     let index = -1;

//     // First try to find by id
//     if (updatedContactPerson.id && updatedContactPerson.id !== "") {
//       index = this.addresses.findIndex(person => person.id === updatedContactPerson.id);
//     }

//     // If not found by id, try by uniqueid
//     if (index === -1 && updatedContactPerson.uniqueid && updatedContactPerson.uniqueid !== "") {
//       index = this.addresses.findIndex(person => person.uniqueid === updatedContactPerson.uniqueid);
//     }

//     if (index !== -1) {
//       // Update the existing item
//       this.addresses = [
//         ...this.addresses.slice(0, index),
//         updatedContactPerson,
//         ...this.addresses.slice(index + 1)
//       ];
//       console.log(`Updated contact person with ${updatedContactPerson.id ? 'id' : 'uniqueid'}: ${updatedContactPerson.id || updatedContactPerson.uniqueid}`);
//     } else {
//       console.warn('Contact person not found for update');
//       // Optionally add as new if not found
//       // this.addresses = [...this.addresses, updatedContactPerson];
//     }

//     this.addressesChanged.emit([...this.addresses]);
//   }

//   // Helper method to check if item should be updated
//   private shouldUpdateItem(item: any): boolean {
//     if (item.id && item.id !== "") {
//       // Check by id first (highest priority)
//       return this.addresses.some(person => person.id === item.id);
//     } else if (item.uniqueid && item.uniqueid !== "") {
//       // Fall back to uniqueid if no id
//       return this.addresses.some(person => person.uniqueid === item.uniqueid);
//     }
//     return false; // Neither id nor uniqueid exists
//   }

//   editContactPerson(itemId: any) {
//     let modalOptions: NgbModalOptions = {
//       backdrop: 'static',
//       keyboard: false,
//       size: 'md'
//     };

//     let modalRef = this.modal.open(AddAddressComponent, modalOptions);
//     modalRef.componentInstance.itemId = itemId;
//     modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
//       // Check if warehouse with the same id already exists in selected_whse
//       //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
//       //  this.addresses.push(item);
//       // Check if we should update or add new
//       const isUpdate = this.shouldUpdateItem(item);

//       if (isUpdate) {
//         this.updateAddress(item);
//       } else {
//         // Add new item
//         this.addresses = [...this.addresses, item];
//       }

//       console.log("contactPerson2:", this.addresses);
//       modalRef.close();
//     });
//   }
// }


import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { AddAddressComponent } from './add-address/add-address.component';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-addresses',
  templateUrl: './addresses.component.html',
  styleUrl: './addresses.component.scss'
})
export class AddressesComponent implements OnInit {

  @Input('title') title = '';
  @Input('edit') editMode = false;
  @Input() addresses: any[] = [];
  
  @Input('bp_id') bp_id: any = '';
  @Input('type') type: any;
  address_type: any = "";
  
  @Output() addressesChanged = new EventEmitter<any[]>();
  @Output() attachmentsChanged = new EventEmitter<any[]>();
  @Output() addBothAddresses = new EventEmitter<any>(); // Output for both addresses
  
  constructor(
    private modal: NgbModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    if (this.title == "Billing Address") {
      this.address_type = "billing_address";
    } else if (this.title == "Shipping Address") {
      this.address_type = "shipping_address";
    }
  }

openaddModel() {
  let modalOptions: NgbModalOptions = {
    backdrop: 'static',
    keyboard: false,
    size: 'md'
  };

  let modalRef = this.modal.open(AddAddressComponent, modalOptions);
  modalRef.componentInstance.title = this.title;
  
  // Handle single address addition
  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    // Check if this is an update or new add
    if (item.id && item.id !== "") {
      // This is an update - find and replace
      this.updateAddress(item);
    } else {
      // This is a new address - add to array
      this.addresses.push(item);
    }
    console.log("addresses:", this.addresses);
    this.addressesChanged.emit([...this.addresses]);
    modalRef.close();
  });
  
  // Handle both addresses addition (when checkbox is checked)
  modalRef.componentInstance.addBothAddresses.subscribe((addressData: any) => {
    // Emit to parent component (AddpartnerComponent)
    this.addBothAddresses.emit(addressData);
    modalRef.close();
  });
}

/**
 * Edit address - open modal with existing address data
 */
editContactPerson(addressItem: any) {
  let modalOptions: NgbModalOptions = {
    backdrop: 'static',
    keyboard: false,
    size: 'md'
  };

  let modalRef = this.modal.open(AddAddressComponent, modalOptions);
  modalRef.componentInstance.title = this.title;
  modalRef.componentInstance.itemId = addressItem; // Pass the entire address object
  modalRef.componentInstance.editMode = true; // Set edit mode to true
  
  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    // This is always an update in edit mode
    this.updateAddress(item);
    console.log("Updated addresses:", this.addresses);
    this.addressesChanged.emit([...this.addresses]);
    modalRef.close();
  });
}

/**
 * Update address - find by ID and replace
 */
updateAddress(updatedAddress: any) {
  if (!updatedAddress || !updatedAddress.id) {
    console.error('Invalid address data or missing ID');
    return;
  }

  const index = this.addresses.findIndex(addr => addr.id === updatedAddress.id);
  
  if (index !== -1) {
    // Update the existing item
    this.addresses[index] = { ...updatedAddress };
    console.log(`Updated address with id: ${updatedAddress.id}`);
    this.toastr.success('Address updated successfully', 'Success');
  } else {
    console.warn('Address not found for update, adding as new');
    this.addresses.push(updatedAddress);
  }

  this.addressesChanged.emit([...this.addresses]);
}
  /**
   * Toggle default address
   */
  toggleDefault(event: any, item: any) {
    this.addresses.forEach(addr => {
      addr.is_default = false;
    });
    item.is_default = event.target.checked;
    this.addressesChanged.emit([...this.addresses]);
  }

  /**
   * Remove address
   */
  removeContactPerson(address_id: any, index: any) {
    if (address_id == "" || !address_id) {
      // Remove locally added address
      this.addresses.splice(index, 1);
      this.addressesChanged.emit([...this.addresses]);
      this.toastr.success('Address removed successfully', 'Success');
    } else {
      // Remove from database
      this.apiService.post('businesspartner/deleteAddress', { 
        address_id, 
        address_type: this.address_type, 
        bp_id: this.bp_id 
      }).subscribe(
        data => {
          this.addresses = data.data || [];
          this.addressesChanged.emit([...this.addresses]);
          this.toastr.success('Address deleted successfully', 'Success');
        },
        error => {
          console.error('Error deleting address:', error);
          this.toastr.error('Error deleting address', 'Error');
        }
      );
    }
  }



  /**
   * Helper method to check if item should be updated
   */
  private shouldUpdateItem(item: any): boolean {
    if (item.id && item.id !== "") {
      // Check by id first (highest priority)
      return this.addresses.some(addr => addr.id === item.id);
    } else if (item.uniqueid && item.uniqueid !== "") {
      // Fall back to uniqueid if no id
      return this.addresses.some(addr => addr.uniqueid === item.uniqueid);
    }
    return false; // Neither id nor uniqueid exists
  }
}