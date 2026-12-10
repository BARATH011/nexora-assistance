import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-add-sub-group-2',
  templateUrl: './add-sub-group-2.component.html',
  styleUrl: './add-sub-group-2.component.scss'
})
export class AddSubGroup2Component implements OnInit {

  @Input('title') title!: string;
  @Input() itemId: any = { id: '', is_active: 1 };
  @Input() onSaved: () => void;

  @ViewChild('f') ngForm: NgForm;

  model: any = {
    id: '',
    name: '',
    sub_group_1_id: '',
    is_active: 1
  };

  // For the cascading display: user picks item group -> filtered sub_group_1 loads
  selected_item_group_id: any = '';

  btnName = 'Save';
  loading = false;
  item_groups_list: any = [];
  sub_group_1_list: any = [];   // filtered by selected item group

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
      this.model = { id: '', name: '', sub_group_1_id: '', is_active: 1 };
    }
  }

  send() { this.ngForm.onSubmit(undefined); }

  loadItemGroups() {
    this.apiService.get('itemgroup').subscribe(
      data => { this.item_groups_list = data.data; },
      error => { console.error('Error loading item groups:', error); }
    );
  }

  // When user changes Item Group, reload Sub Group 1 list
  onItemGroupChange(item_group_id: any) {
    this.model.sub_group_1_id = '';   // reset child
    this.sub_group_1_list = [];
    if (!item_group_id) return;

    this.apiService.get('subgroup1/byitemgroup/' + item_group_id).subscribe(
      data => { this.sub_group_1_list = data.data; },
      error => { console.error('Error loading sub group 1:', error); }
    );
  }

getItemData(id: any) {
  this.apiService.get('subgroup2/' + id).subscribe(
    data => {
      this.model = data.data;

      if (this.model.sub_group_1_id) {
       
        this.apiService.get('subgroup1/' + this.model.sub_group_1_id).subscribe(
          sg1 => {
            this.selected_item_group_id = sg1.data.item_group_id;
          
            this.apiService.get('subgroup1/byitemgroup/' + this.selected_item_group_id).subscribe(
              data => {
                this.sub_group_1_list = data.data;
                
                setTimeout(() => {
                  this.model.sub_group_1_id = this.model.sub_group_1_id;
                }, 0);
              },
              error => {
                console.error('Error loading sub group 1 list:', error);
              }
            );
          },
          error => {
            console.error('Error loading sub group 1 data:', error);
          }
        );
      }
    },
    error => { console.error('Error loading sub group 2 data:', error); }
  );
}

  saveFormSubmit(f: NgForm) {
    if (!f.valid) return;

    if (!this.model.id) {
      this.saveItem(this.model);
    } else {
      this.updateItem(this.model);
    }
  }

  saveItem(model: any) {
    this.loading = true;
    this.apiService.post('subgroup2/add', model).subscribe(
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
        this.toastr.error('Failed to save Sub Group 2', 'Error');
      }
    );
  }

  updateItem(model: any) {
    this.loading = true;
    this.apiService.post('subgroup2/update/' + model.id, model).subscribe(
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
        this.toastr.error('Failed to update Sub Group 2', 'Error');
      }
    );
  }
}
