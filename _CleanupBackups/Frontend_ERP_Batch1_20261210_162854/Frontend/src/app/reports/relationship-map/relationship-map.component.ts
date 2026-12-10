import { Component, OnInit, AfterViewInit, HostListener, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import interact from 'interactjs';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

interface Node {
  parent_id: any;
  id: string;
  type: string;
  data_id: any;
  data_name: any;
  data_date: any;
  data_amount: any;
  collapsed?: boolean;
  x?: any;
  y?: any;
}

interface Line {
  startId: string;
  endId: string;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  elbow?: boolean;
}

interface Group {
  id: string;
  type: string;
  nodes: Node[];
  relationships: { startId: string, endId: string }[];
  collapsed: boolean;
  x?: any;
  y?: any;
}

@Component({
  selector: 'app-relationship-map',
  //standalone: true,
  //imports: [SharedModule],
  templateUrl: './relationship-map.component.html',
  styleUrls: ['./relationship-map.component.scss']
})
export class RelationshipMapComponent implements OnInit, AfterViewInit {
  groups: Group[] = [];
  lines: Line[] = [];
  title: any = "Route Map";
  scale = 1;
  mapWidth = 0;
  mapHeight = 0;
  btnName: any = "Ok";
  loading = false;
  returnUrl: string | undefined;
  //@Input() groupDefinitions:Group[] = [];
  @Input() base_type: any;
  @Input() base_id: any;
  @Input() type: any;
  // groupDefinitions: Group[] = [];
  // groupDefinitions: Group[] = [
  //     // {
  //     //   id: 'bp',
  //     //   type: 'Business Partners',
  //     //   nodes: [
  //     //     { id: 'bp1', type: 'Business Partner', data: { id: '111', name: 'Vendor1' }, collapsed: false, x: 0, y: 0 }
  //     //   ],
  //     //   x: 0,
  //     //   y: 0,
  //     //   collapsed: false
  //     // },
  //     {
  //       id: 'pi',
  //       type: 'Purhcase Indent',
  //       nodes: [
  //         { id: 'pi1', type: 'Purhcase Indent', data: {  id: '3', date: '25.07.24', amount: 'OMR 129.98' }, collapsed: false, x: 0, y: 0 }
  //       ],
  //       x: 0,
  //       y: 0,
  //       collapsed: false
  //     },
  //     {
  //       id: 'pr',
  //       type: 'Purchase Request',
  //       nodes: [
  //         { id: 'pr1', type: 'Purchase Request', data: { id: '3', date: '25.07.24', amount: 'OMR 129.98' }, collapsed: false, x: 0, y: 0 }
  //       ],
  //       x: 250,
  //       y: 0,
  //       collapsed: false
  //     },
  //     {
  //       id: 'pq',
  //       type: 'Purchase Quotation',
  //       nodes: [
  //         { id: 'pq1', type: 'Purchase Quotation', data: { id: '1', date: '25.07.24', amount: 'OMR 80.00' }, collapsed: false, x: 0, y: 0 },
  //      //   { id: 'pq2', type: 'Purchase Quotation', data: { id: '2', date: '25.07.24', amount: 'OMR 50.00' }, collapsed: false, x: 0, y: 0 }
  //       ],
  //       x: 500,
  //       y: 0,
  //       collapsed: false
  //     },
  //     {
  //       id: 'po',
  //       type: 'Purchase Order',
  //       nodes: [
  //         { id: 'po1', type: 'Purchase Order', data: { id: '3', date: '25.07.24', amount: 'OMR 80.00' }, collapsed: false, x: 0, y: 0 }
  //       ],
  //       x: 750,
  //       y: 0,
  //       collapsed: false
  //     },
  //     {
  //       id: 'grpo',
  //       type: 'Goods Receipt PO',
  //       nodes: [
  //         { id: 'grpo1', type: 'Goods Receipt PO', data: { id: '7', date: '25.07.24', amount: 'OMR 30.00' }, collapsed: false, x: 0, y: 0 },
  //         { id: 'grpo2', type: 'Goods Receipt PO', data: { id: '8', date: '25.07.24', amount: 'OMR 50.00' }, collapsed: false, x: 0, y: 0 }
  //       ],
  //       x: 1000,
  //       y: 0,
  //       collapsed: false
  //     },
  //     {
  //       id: 'api',
  //       type: 'A/P Invoice',
  //       nodes: [
  //         { id: 'api1', type: 'A/P Invoice', data: { id: '2', date: '25.07.24', amount: 'OMR 80.00' }, collapsed: false, x: 0, y: 0 }
  //       ],
  //       x: 1250,
  //       y: 0,
  //       collapsed: false
  //     }
  //   ];

  groupDefinitions: Group[] = [];
  constructor(
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private modalService: ModalService,
  ) { }

  ngOnInit(): void {
    console.log("base_type:", this.base_type);
    console.log("base_id:", this.base_id);
    this.getItemData(this.base_type, this.base_id, this.type);
  }

  getItemData(base_type: any, base_id: any, type: any): void {
    let url: any;
    if (type == "purchase") {
      url = 'reports/relationshipMapPurchase';
    }
    else if (type == "sales") {
      url = 'reports/relationshipMapSales';
    }
    else if (type == "service") {
      url = 'reports/relationshipMapService';
    }
    this.apiService.post(url, { base_type, base_id })
      .subscribe(
        data => {
          if (data && data.data) {
            this.groupDefinitions = data.data;
            this.groups = this.groupDefinitions; // Set groups
            this.lines = data.relationship;
            // Hide groups with no documents (e.g. no Enquiry for this order)
            this.groups = this.groupDefinitions.filter(g => g.id === 'bp' || (g.nodes && g.nodes.length));
            this.lines = data.relationship;

            // Layout: BP centred on top, document groups in one evenly spaced row
            const COL_W = 250, NODE_W = 200, BP_W = 400;
            const bp = this.groups.find(g => g.id === 'bp');
            const docGroups = this.groups.filter(g => g.id !== 'bp');
            const maxNodes = Math.max(1, ...docGroups.map(g => g.nodes.length));
            const rowWidth = (Math.max(docGroups.length, 1) - 1) * COL_W + NODE_W;
            const contentWidth = Math.max(rowWidth, BP_W);
            const rowY = 190 + maxNodes * 55;

            docGroups.forEach((g, i) => { g.x = (contentWidth - rowWidth) / 2 + i * COL_W; g.y = rowY; });
            if (bp) { bp.x = (contentWidth - BP_W) / 2; bp.y = 0; }

            // Map size + shrink to fit the modal width so nothing goes outside
            this.mapWidth = contentWidth + 40;
            this.mapHeight = 220 + maxNodes * 110;
            const avail = document.querySelector('.relationship-map')?.parentElement?.clientWidth || 0;
            this.scale = avail && this.mapWidth > avail ? Math.max(0.5, avail / this.mapWidth) : 1;

            // Connector from Business Partner to the first document group
            const bpNode = bp?.nodes[0];
            const firstGroup = docGroups[0];
            if (bpNode && firstGroup) {
              const bpLines = firstGroup.nodes.map(n => ({ startId: bpNode.id, endId: n.id }));
              this.lines = [...bpLines, ...this.lines];
            }
            //this.lines = [
            //  { startId: 'pi7', endId: 'pe7' },
            // { startId: 'pi1', endId: 'pe2' },
            // { startId: 'pe7', endId: 'pq1' },
            // { startId: 'pe7', endId: 'pq2' },
            // { startId: 'pq1', endId: 'po1' },
            // { startId: 'pq2', endId: 'po1' },
            // { startId: 'po1', endId: 'pr1' },
            // { startId: 'po1', endId: 'pr1' },
            // { startId: 'pr1', endId: 'piv1' },
            // { startId: 'pe7', endId: 'pq3' },
            // { startId: 'pq3', endId: 'po1' },
            //];

            // Flatten relationships from all groups to initialize the lines
            // this.lines = this.groups.reduce((acc, group) => acc.concat(group.relationships), [] as Line[]);

            // this.updateLines(); // Update lines after setting groups
           console.log('Groups:', this.groups);
            this.groups.forEach(group => {
              console.log('Nodes:', group.nodes);
              group.nodes.forEach(node => this.makeDraggable(node.id));
            });

            // Force a small delay to ensure DOM update before drawing lines
            setTimeout(() => {
              this.updateLines(); // Update lines after DOM is updated
            }, 0); // A minimal timeout to allow DOM updates
          } else {
            console.warn('Unexpected data format:', data);
          }
        },
        error => {
          console.error('Error fetching relationship map data:', error);
          // Optionally, show an error message to the user or perform other error handling
        }
      );
  }

  ngAfterViewInit(): void {
    // this.initializeGroups(this.base_type, this.base_id);
    this.groups.forEach(group => {
      group.nodes.forEach(node => this.makeDraggable(node.id));
    });
    this.updateLines();
  }


  initializeGroups(base_type, base_id): void {


    this.groups = this.groupDefinitions;

    this.lines = [
      { startId: 'pi1', endId: 'pe1' },
      { startId: 'pi1', endId: 'pe2' },
      // { startId: 'bp1', endId: 'pr1' },
      // { startId: 'pr1', endId: 'pq1' },
      // { startId: 'pr1', endId: 'pq2' },
      // { startId: 'pq1', endId: 'po1' },
      // { startId: 'pq2', endId: 'po1' },
      // { startId: 'po1', endId: 'grpo1' },
      // { startId: 'po1', endId: 'grpo2' },
      // { startId: 'grpo1', endId: 'api1' },
      // { startId: 'grpo2', endId: 'api1' },
    ];


  }


  makeDraggable(id: string): void {
    interact(`#${id}`).draggable({
      listeners: {
        start: (event) => {
          const target = event.target as HTMLElement;
          if (!target.hasAttribute('data-x')) {
            // Initialize `data-x` and `data-y` with the current position
            const rect = target.getBoundingClientRect();
            const x = parseFloat(target.style.left || '0');
            const y = parseFloat(target.style.top || '0');

            target.setAttribute('data-x', x.toString());
            target.setAttribute('data-y', y.toString());
          }
        },
        move: (event) => {
          const target = event.target as HTMLElement;
          const x = (parseFloat(target.getAttribute('data-x') || '0') + event.dx / this.scale) || 0;
          const y = (parseFloat(target.getAttribute('data-y') || '0') + event.dy / this.scale) || 0;

          // target.style.left = `${x}px`;
          //  target.style.top = `${y}px`;
          target.style.transform = `translate(${x}px, ${y}px)`;
          // console.log("x:",x,"--y:",y)
          target.setAttribute('data-x', x.toString());
          target.setAttribute('data-y', y.toString());

          this.updateLines();
        },
        end: () => {
          this.updateLines();
        }
      },
      // modifiers: [
      //   interact.modifiers.restrictRect({
      //     restriction: 'parent',
      //     endOnly: true
      //   })
      // ]
    });
  }



  updateLines(): void {
    this.lines = this.lines.map(line => this.createLine(line.startId, line.endId));
  }

  // createLine(startId: string, endId: string): Line {
  //   const startNode = document.getElementById(startId);
  //   const endNode = document.getElementById(endId);

  //   if (!startNode || !endNode) {
  //     return { startId, endId };
  //   }

  //   const svgRect = document.querySelector('.connections')?.getBoundingClientRect() || { left: 0, top: 0 };
  //   const startRect = startNode.getBoundingClientRect();
  //   const endRect = endNode.getBoundingClientRect();

  //   const x1 = startRect.right - svgRect.left; // Right side of the start node
  //   const y1 = startRect.top + (startRect.height / 2) - svgRect.top;
  //   const x2 = endRect.left - svgRect.left; // Left side of the end node
  //   const y2 = endRect.top + (endRect.height / 2) - svgRect.top;

  //   return { startId, endId, x1, y1, x2, y2 };
  // }


  createLine(startId: string, endId: string): Line {
    const startNode = document.getElementById(startId);
    const endNode = document.getElementById(endId);

    if (!startNode || !endNode) {
      return { startId, endId };
    }

    const svgRect = document.querySelector('.connections')?.getBoundingClientRect() || { left: 0, top: 0 };
    const startRect = startNode.getBoundingClientRect();
    const endRect = endNode.getBoundingClientRect();

    // Calculate if the line should be horizontal or vertical
    const horizontal = endRect.left > startRect.right;
    const vertical = endRect.top < startRect.bottom;

    const s = this.scale || 1; // positions are measured on screen, the map may be scaled
    let x1, y1, x2, y2;
    let elbow = false;

    if (horizontal) {
      x1 = (startRect.right - svgRect.left) / s;
      y1 = (startRect.top + (startRect.height / 2) - svgRect.top) / s;
      x2 = (endRect.left - svgRect.left) / s;
      y2 = (endRect.top + (endRect.height / 2) - svgRect.top) / s;
    } else {
      // vertical (Business Partner -> first document): elbow connector
      elbow = true;
      x1 = (startRect.left + (startRect.width / 2) - svgRect.left) / s;
      y1 = (startRect.bottom - svgRect.top) / s;
      x2 = (endRect.left + (endRect.width / 2) - svgRect.left) / s;
      y2 = (endRect.top - svgRect.top) / s;
    }

    return { startId, endId, x1, y1, x2, y2, elbow };
  }



  toggleCollapse(node: Node): void {
    node.collapsed = !node.collapsed;
    this.updateLines();
  }

  objectKeys = Object.keys;

  @HostListener('window:resize')
  onResize(): void {
    this.updateLines();
  }

  closeModal() {
    this.activeModal.close();

  }

  openViewModel(document_type: any, node: Node) {
    let document_id = node.parent_id;
    this.modalService.viewDocument(document_type, document_id);
  }
}
