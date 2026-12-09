// import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
// import { AccountTreeNode, TreeNode } from '../_interface/tree-node';
// import { CommonModule } from '@angular/common';
 

// @Component({
//   selector: 'app-tree-node',
 
//   templateUrl: './tree-node.component.html',
//   styleUrl: './tree-node.component.scss'
// })
// export class TreeNodeComponent {
//  // @Input() treeData: TreeNode[];
//  @Input() treeData: AccountTreeNode[];
// 	@Input() searchText: string;
//  // @Output() nodeSelected: EventEmitter<TreeNode> = new EventEmitter<TreeNode>();
//  @Output() nodeSelected: EventEmitter<AccountTreeNode> = new EventEmitter<AccountTreeNode>();

// @ViewChild("myLabel") lab;
// 	arrow :string = "caret";
//    public term : string = "";
// 	activeNode : AccountTreeNode;
// 	status :boolean = false;
//   @Input() node: AccountTreeNode;
//   highlightedNode: any = null; // Track highlighted node
//   // @Input() node1: TreeNode = {
//   //   name: 'Root',
//   //   children: [
//   //     {
//   //       name: 'Child 1',
//   //       children: [
//   //         { name: 'Grandchild 1' },
//   //         { name: 'Grandchild 2' }
//   //       ]
//   //     },
//   //     {
//   //       name: 'Child 2'
//   //     }
//   //   ]
//   // };
//   //@Input() testInput : string;
//   constructor() { }

   

//   ngOnInit() {
//   }

//   toggleChild(node: AccountTreeNode) {
  	
//   	/*this.status = !this.status;
//   	if(this.status)
//   	this.activeNode = node;
//   	else
//   	{
//   		this.activeNode = [];
//   	}*/
//   	this.activeNode = node;
//     node.showChildren = !node.showChildren;
    
//   }
//   highlightNode(node: any): void {
//     this.highlightedNode = node; // Set the highlighted node
//   }

//   removeHighlight(node: any): void {
//     if (this.highlightedNode === node) {
//       this.highlightedNode = null; // Remove the highlighted node
//     }
//   }
//   selectedNode(node:AccountTreeNode){
   
// //    this.highlightedNode = null; // Remove the highlighted node
//   //  this.highlightedNode = node;
//     this.nodeSelected.emit(node);
    
//    // console.log('selected Node:',node);
    
//   }
// }

// app-tree-node.component.ts
// app-tree-node.component.ts
import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AccountTreeNode } from '../_interface/tree-node';

@Component({
  selector: 'app-tree-node',

  templateUrl: './tree-node.component.html',
  styleUrls: ['./tree-node.component.scss']
})
export class TreeNodeComponent implements OnChanges {
  @Input() treeData: AccountTreeNode[];
  @Input() searchTerm: string = '';
  @Input() isRootNode: boolean = true;
  @Output() nodeSelected: EventEmitter<AccountTreeNode> = new EventEmitter<AccountTreeNode>();

  displayTreeData: AccountTreeNode[];
  highlightedNode: AccountTreeNode = null;
  private originalTreeData: AccountTreeNode[];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['treeData']) {
      // Store the original tree data for filtering
      this.originalTreeData = this.treeData;
     
      
      this.displayTreeData = this.treeData;

    }
    
    if (changes['searchTerm'] || changes['treeData']) {
      this.filterTreeData();
    }
  }

  // Filter tree data based on search term
  // filterTreeData(): void {
  //   if (!this.searchTerm) {
  //     // If no search term, show the original tree
  //     this.displayTreeData = this.originalTreeData || this.treeData;
  //     return;
  //   }

  //   const searchTermLower = this.searchTerm.toLowerCase();
    
  //   // Deep clone the original tree data to avoid modifying the original
  //   const filterTree = (nodes: AccountTreeNode[]): AccountTreeNode[] => {
  //     return nodes
  //       .map(node => ({ ...node })) // Create a shallow copy of the node
  //       .filter(node => {
  //         // Check if this node matches the search
  //         const nodeMatches = node.account_name.toLowerCase().includes(searchTermLower);
          
  //         // If node has children, recursively filter them
  //         if (node.children && node.children.length > 0) {
  //           node.children = filterTree(node.children);
  //           // Keep the node if it matches or if any of its children match
  //           return nodeMatches || node.children.length > 0;
  //         }
          
  //         // If no children, just check if the node matches
  //         return nodeMatches;
  //       });
  //   };

  //   this.displayTreeData = filterTree(this.originalTreeData || this.treeData);
  // }

  filterTreeData(): void {
  if (!this.searchTerm) {
    // If no search term, show the original tree
    this.displayTreeData = this.originalTreeData || this.treeData;
    return;
  }

  const searchTermLower = this.searchTerm.toLowerCase();
  
  // Deep clone the original tree data to avoid modifying the original
  const filterTree = (nodes: AccountTreeNode[]): AccountTreeNode[] => {
    return nodes
      .map(node => ({ ...node })) // Create a shallow copy of the node
      .filter(node => {
        // Check if this node matches the search by account_name OR account_no
        const nodeMatches = 
          node.account_name.toLowerCase().includes(searchTermLower) ||
          (node.account_no && node.account_no.toString().toLowerCase().includes(searchTermLower));
        
        // If node has children, recursively filter them
        if (node.children && node.children.length > 0) {
          node.children = filterTree(node.children);
          // Keep the node if it matches or if any of its children match
          return nodeMatches || node.children.length > 0;
        }
        
        // If no children, just check if the node matches
        return nodeMatches;
      });
  };

  this.displayTreeData = filterTree(this.originalTreeData || this.treeData);
}

  // Highlight matching text in search results
  highlightMatches(text: string): string {
    if (!this.searchTerm) return text;
    
    const pattern = new RegExp(`(${this.searchTerm})`, 'gi');
    return text.replace(pattern, '<mark>$1</mark>');
  }

  // Handle search input changes
  onSearchChange(): void {
    this.filterTreeData();
  }

  // Clear search term
  clearSearch(): void {
    this.searchTerm = '';
    this.filterTreeData();
  }

  toggleChild(node: AccountTreeNode): void {
    node.showChildren = !node.showChildren;
  }

  highlightNode(node: AccountTreeNode): void {
    this.highlightedNode = node;
  }

  removeHighlight(node: AccountTreeNode): void {
    if (this.highlightedNode === node) {
      this.highlightedNode = null;
    }
  }

  selectedNode(node: AccountTreeNode): void {

    
    this.nodeSelected.emit(node);
  }
}