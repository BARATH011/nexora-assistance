import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ProjectmanangementRoutingModule } from './projectmanangement-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../theme/shared/shared.module';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';


@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    NgbModule,
    ProjectmanangementRoutingModule
  ]
})
export class ProjectmanangementModule { }
