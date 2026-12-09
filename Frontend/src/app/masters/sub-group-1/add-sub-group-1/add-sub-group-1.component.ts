import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-add-sub-group-1',
  templateUrl: './add-sub-group-1.component.html',
  styleUrl: './add-sub-group-1.component.scss'
})
export class AddSubGroup1Component implements OnInit {

  @Input('title') title!: string;
  @Input() itemId: any = { id: '', is_active: 1 };
  @Input() onSaved: () => void;

  @ViewChild('f') ngForm: NgForm;

  model: any = {
    id: '',
    name: '',
    item_group_id: '',
    is_active: 1
  };

  btnName = 'Save';
  loading = false;
  item_groups_list: any = [];

  constructor(
    private apiService: ApiService,
    private modalService: ModalService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
  ) { }

  ngOnInit() {
    this.loadItemGroups();

    if (this.itemId?.id) {
      this.btnName = 'Update';
      this.getItemData(this.itemId.id);
    } else {
      this.model = { id: '', name: '', item_group_id: '', is_active: 1 };
    }
  }

  send() { this.ngForm.onSubmit(undefined); }

  loadItemGroups() {
    this.apiService.get('itemgroup').subscribe(
      data => { this.item_groups_list = data.data; },
      error => { console.error('Error loading item groups:', error); }
    );
  }

  getItemData(id: any) {
    this.apiService.get('subgroup1/' + id).subscribe(
      data => { this.model = data.data; },
      error => { console.error('Error loading sub group 1 data:', error); }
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
    this.apiService.post('subgroup1/add', model).subscribe(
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
        this.toastr.error('Failed to save Sub Group 1', 'Error');
      }
    );
  }

  updateItem(model: any) {
    this.loading = true;
    this.apiService.post('subgroup1/update/' + model.id, model).subscribe(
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
        this.toastr.error('Failed to update Sub Group 1', 'Error');
      }
    );
  }
}
