//our root app component
import { Component, ComponentFactoryResolver, Injector, TemplateRef, ViewChild, ViewContainerRef } from '@angular/core';
import { TabsComponent } from '../tabs/tabs.component';
import { Router } from '@angular/router';
import { RouteResolverService } from 'src/app/_services/route-resolver.service';
import { TabService } from 'src/app/_services/tab.service';
import { DepartmentsComponent } from 'src/app/masters/departments/departments.component';
import { BranchComponent } from 'src/app/masters/branch/branch.component';
import DashboardComponent from 'src/app/demo/dashboard/dashboard.component';
import { AddquoteComponent } from 'src/app/purchase/quotation/addquote/addquote.component';



@Component({
  selector: 'app-tab-content',
  // standalone: true,
  // imports: [],
  templateUrl: './tab-content.component.html',
  styleUrl: './tab-content.component.scss',
  providers:[TabsComponent]
})
export class TabContentComponent {
  @ViewChild('personEdit', { read: TemplateRef }) editPersonTemplate: TemplateRef<any>;
@ViewChild('about', { read: TemplateRef }) aboutTemplate: TemplateRef<any>;
  
  @ViewChild(TabsComponent) tabsComponent!: TabsComponent;

  ngAfterViewInit(): void {
    setTimeout(() => {
   //   this.tabsComponent.openTab('Branch', BranchComponent);
    //  this.tabsComponent.openTab('Dashboard', DashboardComponent);
    });
  }
  people = [
    {
      id: 1,
      name: 'Juri',
      surname: 'Strumpflohner',
      twitter: '@juristr'
    }
  ];
  @ViewChild('exampleTemplate') exampleTemplate!: TemplateRef<any>;

  constructor(private dynamicTabs: TabsComponent,

      private router: Router,
      public tabService: TabService,
      private routeResolverService: RouteResolverService,
      private componentFactoryResolver: ComponentFactoryResolver,
  
      private viewContainerRef: ViewContainerRef,
      private injector: Injector,
    ) { }
  

  // onEditPerson(person) {
  //   this.tabsComponent.openTab(
  //     `Editing ${person.name}`,
  //     this.editPersonTemplate,
  //     person,
  //     true
  //   );
  // }

  // async onOpenComp(comp:any)
  // {
  //   const component = await this.routeResolverService.getComponentFromRoutename(comp);
  //   if(comp=="department")
  //   {
      
  //   }
  //   this.tabsComponent.openTab(
  //     `Editing ${comp}`,
  //     component,
  //     '',
  //     true
  //   );
  // }

  // onAddPerson() {
  //   this.tabsComponent.openTab('New Person', this.editPersonTemplate, {}, true);
  // }

  // onPersonFormSubmit(dataModel) {
  //   if (dataModel.id > 0) {
  //     this.people = this.people.map(person => {
  //       if (person.id === dataModel.id) {
  //         return dataModel;
  //       } else {
  //         return person;
  //       }
  //     });
  //   } else {
  //     // create a new one
  //     dataModel.id = Math.round(Math.random() * 100);
  //     this.people.push(dataModel);
  //   }

  //   // close the tab
  //   this.tabsComponent.closeActiveTab();
  // }

  // onOpenAbout() {
  //   this.tabsComponent.openTab('About', this.aboutTemplate, {}, true);
  // }



  openTemplateTab(): void {
   // this.dynamicTabs.openTab('Example Tab', this.exampleTemplate, { exampleData: 'Hello!' });
  }

  openComponentTab(): void {
    //this.dynamicTabs.openTab('Departments', DepartmentsComponent);
   // this.dynamicTabs.openTab('Purchase Quotation', AddquoteComponent);
  }
}
