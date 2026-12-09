// angular import
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { TabService } from 'src/app/_services/tab.service';
@Component({
  selector: 'app-nav-left',
  templateUrl: './nav-left.component.html',
  styleUrls: ['./nav-left.component.scss'],
})
export class NavLeftComponent {

  dropdownItems = [
    { id: 1, name: 'Material Management', url:'material/receipt'},
    { id: 2, name: 'Sales / AR', url:'sales/invoice' },
    { id: 3, name: 'Purchase / AP', url:'purchase/invoice' },
    // Add more items as needed
  ];

  constructor(private router: Router,
     public tabService: TabService,
  ) {}
  
  onItemSelected(item: any) {
    console.log('Selected item:', item);
    // Perform navigation or other actions based on the selected item
    this.tabService.changeMenuType( item.title, '', item.url, 0, item.id )
    //this.router.navigate([`${item.url}`]);
  }
}
