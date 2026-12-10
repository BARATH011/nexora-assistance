// add-sub-group-3/add-sub-group-3.component.ts
import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-add-sub-group-3',
  templateUrl: './add-sub-group-3.component.html',
  styleUrl: './add-sub-group-3.component.scss'
})
export class AddSubGroup3Component implements OnInit {

  @Input('title') title!: string;
  @Input() itemId: any = { id: '', is_active: 1 };
  @Input() onSaved: () => void;

  @ViewChild('f') ngForm: NgForm;

  model: any = {
    id: '',
    name: '',
    sub_group_2_id: '',
    is_active: 1
  };

  // Cascading selections
  selected_item_group_id: any = '';
  selected_sub_group_1_id: any = '';

  btnName = 'Save';
  loading = false;
  
  // Dropdown lists
  item_groups_list: any = [];
  sub_group_1_list: any = [];
  sub_group_2_list: any = [];

  constructor(
    private apiService: ApiService,
    private modalService: ModalService,
    private toastr: ToastrService,
  ) { }

  ngOnInit() {
    this.loadItemGroups();

    if (this.itemId?.id) {
      this.btnName = 'Update';
      this.getItemData(this.itemId.id);
    } else {
      this.model = { id: '', name: '', sub_group_2_id: '', is_active: 1 };
      this.resetCascading();
    }
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  resetCascading() {
    this.selected_item_group_id = '';
    this.selected_sub_group_1_id = '';
    this.sub_group_1_list = [];
    this.sub_group_2_list = [];
  }

  loadItemGroups() {
    this.apiService.get('itemgroup').subscribe(
      data => { 
        this.item_groups_list = data.data; 
      },
      error => { 
        console.error('Error loading item groups:', error);
        this.toastr.error('Failed to load Item Groups', 'Error');
      }
    );
  }

  // When Item Group changes
  onItemGroupChange(item_group_id: any) {
    this.selected_sub_group_1_id = '';
    this.model.sub_group_2_id = '';
    this.sub_group_1_list = [];
    this.sub_group_2_list = [];
    
    if (!item_group_id) return;

    this.apiService.get('subgroup1/byitemgroup/' + item_group_id).subscribe(
      data => { 
        this.sub_group_1_list = data.data; 
      },
      error => { 
        console.error('Error loading sub group 1:', error);
        this.toastr.error('Failed to load Sub Group 1', 'Error');
      }
    );
  }

  // When Sub Group 1 changes
  onSubGroup1Change(sub_group_1_id: any) {
    this.model.sub_group_2_id = '';
    this.sub_group_2_list = [];
    
    if (!sub_group_1_id) return;

    this.apiService.get('subgroup2/bysubgroup1/' + sub_group_1_id).subscribe(
      data => { 
        this.sub_group_2_list = data.data; 
      },
      error => { 
        console.error('Error loading sub group 2:', error);
        this.toastr.error('Failed to load Sub Group 2', 'Error');
      }
    );
  }

  getItemData(id: any) {
    this.apiService.get('subgroup3/' + id).subscribe(
      data => {
        this.model = data.data;

        if (this.model.sub_group_2_id) {
          // First get sub_group_2 to find its sub_group_1_id
          this.apiService.get('subgroup2/' + this.model.sub_group_2_id).subscribe(
            sg2 => {
              this.selected_sub_group_1_id = sg2.data.sub_group_1_id;
              
              // Then get sub_group_1 to find its item_group_id
              this.apiService.get('subgroup1/' + this.selected_sub_group_1_id).subscribe(
                sg1 => {
                  this.selected_item_group_id = sg1.data.item_group_id;
                  
                  // Load the cascading dropdowns in order
                  this.loadCascadingData();
                },
                error => {
                  console.error('Error loading sub group 1 data:', error);
                  this.toastr.error('Failed to load Sub Group 1 data', 'Error');
                }
              );
            },
            error => {
              console.error('Error loading sub group 2 data:', error);
              this.toastr.error('Failed to load Sub Group 2 data', 'Error');
            }
          );
        }
      },
      error => { 
        console.error('Error loading sub group 3 data:', error);
        this.toastr.error('Failed to load Sub Group 3 data', 'Error');
      }
    );
  }

  loadCascadingData() {
    // Load Sub Group 1 list based on Item Group
    if (this.selected_item_group_id) {
      this.apiService.get('subgroup1/byitemgroup/' + this.selected_item_group_id).subscribe(
        data => {
          this.sub_group_1_list = data.data;
          
          // Load Sub Group 2 list based on Sub Group 1
          if (this.selected_sub_group_1_id) {
            this.apiService.get('subgroup2/bysubgroup1/' + this.selected_sub_group_1_id).subscribe(
              data => {
                this.sub_group_2_list = data.data;
                
                // Set the selected values after dropdowns are populated
                setTimeout(() => {
                  this.model.sub_group_2_id = this.model.sub_group_2_id;
                }, 0);
              },
              error => {
                console.error('Error loading sub group 2 list:', error);
              }
            );
          }
        },
        error => {
          console.error('Error loading sub group 1 list:', error);
        }
      );
    }
  }

  saveFormSubmit(f: NgForm) {
    if (!f.valid) {
      Object.keys(f.controls).forEach(key => {
        f.controls[key].markAsTouched();
      });
      return;
    }

    if (!this.model.id) {
      this.saveItem(this.model);
    } else {
      this.updateItem(this.model);
    }
  }

  saveItem(model: any) {
    this.loading = true;
    this.apiService.post('subgroup3/add', model).subscribe(
      data => {
        this.loading = false;
        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          if (this.onSaved) this.onSaved();
          this.modalService.close();
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('Failed to save Sub Group 3', 'Error');
        console.error('Save error:', error);
      }
    );
  }

  updateItem(model: any) {
    this.loading = true;
    this.apiService.post('subgroup3/update/' + model.id, model).subscribe(
      data => {
        this.loading = false;
        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          if (this.onSaved) this.onSaved();
          this.modalService.close();
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error => {
        this.loading = false;
        this.toastr.error('Failed to update Sub Group 3', 'Error');
        console.error('Update error:', error);
      }
    );
  }
}