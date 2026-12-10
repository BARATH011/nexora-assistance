import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddcontactComponent } from './addcontact/addcontact.component';
import { ApiService } from 'src/app/_services/api.service';

@Component({
  selector: 'app-bp-contactperson',

  templateUrl: './bp-contactperson.component.html',
  styleUrl: './bp-contactperson.component.scss'
})
export class BpContactpersonComponent implements OnInit {
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input('bp_id') bp_id: any = '';

  @Input('edit') editMode = false;
  @Input('contactPersons') contactPersons = [];
  //@Output() attachments_list = new EventEmitter<any>();
  @Input('id') id: any = '';
  @Input('type') type: any;

  @Output() contactpersonsChanged = new EventEmitter<any[]>();
  @Output() attachmentsChanged = new EventEmitter<any[]>();
  // contactPersons: any[] = [];
  newContactPerson: any = {}; // Initialize newContactPerson
  constructor(
    private modal: NgbModal,
    private apiService: ApiService,
  ) { }

  ngOnInit(): void {
    // Initialize the component with any necessary data
    // this.contactPersons = [
    //   // Sample data for demonstration
    //   { id: 1, name: 'John Doe', email: 'john@example.com', phone: '123-456-7890' },
    //   { id: 2, name: 'Jane Smith', email: 'jane@example.com', phone: '098-765-4321' }
    // ];
  }

  openaddModel() {
    let modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    let modalRef = this.modal.open(AddcontactComponent, modalOptions);
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      // Check if warehouse with the same id already exists in selected_whse
      //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      this.contactPersons.push(item);
      console.log("contactPerson2:", this.contactPersons);
      modalRef.close();
    });
  }

  toggleDefault(event: any, item: any) {
    this.contactPersons.forEach(person => {
      person.is_default = false;
    });
    item.is_default = event.target.checked; // Update item.is_default with the new checkbox value
  }


  addContactPerson(contactPerson: any) {
    console.log("contactPerson:", contactPerson)
    this.contactPersons.push(contactPerson);
    console.log("contactPerson:", this.contactPersons);
    this.newContactPerson = {};
  }


  removeContactPerson(contact_person_id: any, index: any) {


    if (contact_person_id == "") {
      // this.contactPersons = this.contactPersons.filter(person => person.first_name !== contact_person.first_name);
      this.contactPersons.splice(index, 1);
      this.contactpersonsChanged.emit(this.contactPersons);
    }
    else {

      this.apiService.post('businesspartner/deleteContactperson', { contact_id: contact_person_id, bp_id: this.bp_id })
        .subscribe(
          data => {
            this.contactPersons = data.data;
            this.contactpersonsChanged.emit(this.contactPersons);
          }
        );
    }

  }

  updateContactPerson(updatedContactPerson: any) {
    // const index = this.contactPersons.findIndex(person => person.id === updatedContactPerson.id);
    // if (index !== -1) {
    //   this.contactPersons[index] = updatedContactPerson;
    // }
    //  this.contactpersonsChanged.emit(this.contactPersons);

    if (!updatedContactPerson) {
      console.error('Invalid contact person data');
      return;
    }

    let index = -1;

    // First try to find by id
    if (updatedContactPerson.id && updatedContactPerson.id !== "") {
      index = this.contactPersons.findIndex(person => person.id === updatedContactPerson.id);
    }

    // If not found by id, try by uniqueid
    if (index === -1 && updatedContactPerson.uniqueid && updatedContactPerson.uniqueid !== "") {
      index = this.contactPersons.findIndex(person => person.uniqueid === updatedContactPerson.uniqueid);
    }

    if (index !== -1) {
      // Update the existing item
      this.contactPersons = [
        ...this.contactPersons.slice(0, index),
        updatedContactPerson,
        ...this.contactPersons.slice(index + 1)
      ];
      console.log(`Updated contact person with ${updatedContactPerson.id ? 'id' : 'uniqueid'}: ${updatedContactPerson.id || updatedContactPerson.uniqueid}`);
    } else {
      console.warn('Contact person not found for update');
      // Optionally add as new if not found
      // this.addresses = [...this.addresses, updatedContactPerson];
    }

    this.contactpersonsChanged.emit([...this.contactPersons]);
  }

  // Helper method to check if item should be updated
  private shouldUpdateItem(item: any): boolean {
    if (item.id && item.id !== "") {
      // Check by id first (highest priority)
      return this.contactPersons.some(person => person.id === item.id);
    } else if (item.uniqueid && item.uniqueid !== "") {
      // Fall back to uniqueid if no id
      return this.contactPersons.some(person => person.uniqueid === item.uniqueid);
    }
    return false; // Neither id nor uniqueid exists
  }

  editContactPerson(itemId: any) {
    let modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    let modalRef = this.modal.open(AddcontactComponent, modalOptions);
    modalRef.componentInstance.itemId = itemId;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      // Check if warehouse with the same id already exists in selected_whse
      //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      // this.contactPersons.push(item);
      const isUpdate = this.shouldUpdateItem(item);

      if (isUpdate) {
        this.updateContactPerson(item);
      } else {
        // Add new item
        this.contactPersons = [...this.contactPersons, item];
      }
      console.log("contactPerson2:", this.contactPersons);
      modalRef.close();
    });
  }
}
