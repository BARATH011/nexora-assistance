
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from 'src/app/theme/shared/shared.module';
@Component({
  selector: 'app-add',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add.component.html',
  styleUrl: './add.component.scss'
})
export class AddComponent {
  [x: string]: any;
  @ViewChild('contentToDisplay', { static: true }) contentContainer: ElementRef;

  model: any = { 
    username : 'bala@gmail.com',
    password : '123456'
  };
  loading = false;
  returnUrl: string | undefined;

  empList: any = [{
      id:1,
      emp_name : 'Bala',
      email : 'bala@gmail.com',
      mobile : '9003723111',
      mobile_device_id : '123123123213'
    },
    {
      id:2,
      emp_name : 'Devi',
      email : 'devi@gmail.com',
      mobile : '8754837832',
      mobile_device_id : '123423423123123213'
    },
  ]

  departmentList: any = [{
    id:1,
    
    name : 'HR'
  },
  {
    id:2,
    name : 'Dev Ops'
  },
  {
    id:3,
    name : 'Sales'
  },
  {
    id:4,
    name : 'Admin'
  },
  {
    id:5,
    name : 'Support'
  }
]

  branchList: any = [{
    id:1,
    branch_code :'AAA001',
    branch_name : 'Covai'
  },
  {
    id:2,
    branch_code :'AAA002',
    branch_name : 'Erode'
  },
  {
    id:3,
    branch_code :'AAA003',
    branch_name : 'Salem'
  },
  {
    id:4,
    branch_code :'AAA004',
    branch_name : 'Namakkal'
  },
  {
    id:5,
    branch_code:'AAA005',
    branch_name : 'Madurai'
  }
]
  nativeElement: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
     
     ) { }
    
  ngOnInit() {
      
      // reset login status
    // this.logout();
    // this.authenticationService.logout();
      //this.router.navigate(['/login']);
      // get return url from route parameters or default to '/'
      this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
    // console.log('this.returnUrl:'+this.returnUrl);

    //this.model = {username:'taxprov', password:'123'};
  }

  onEmployeeChange(event: any) {
    // Handle the event here
   // this.contentToDisplay.nativeElement.innerHTML
    console.log(JSON.stringify(event.target.value)); // Access the selected value
    let empId = event.target.value
    for (var i = 0; i < this.empList.length; i++)
    {
      if (this.empList[i].id == empId) {
        let selectedEmployee = this.empList[i];
        this.model.emp_name = selectedEmployee.emp_name;
        this.model.email = selectedEmployee.email;
        this.model.mobile = selectedEmployee.mobile;
        this.model.mobile_device_id = selectedEmployee.mobile_device_id;
      }
    }
     
  }
  getContent() {
    return this['contentToDisplay'].nativeElement.innerHTML;
  }
}


