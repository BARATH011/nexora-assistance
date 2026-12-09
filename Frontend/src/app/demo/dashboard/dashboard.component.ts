import { Component, HostListener, Inject, Injector, Input, OnInit, ViewChild } from '@angular/core';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ApiService } from 'src/app/_services/api.service';
declare const AmCharts: any;
import { ApexMarkers, NgApexchartsModule } from 'ng-apexcharts';
import {
  ApexAxisChartSeries,
  ApexNonAxisChartSeries,
  ApexChart,
  ChartComponent,
  ApexDataLabels,
  ApexPlotOptions,
  ApexYAxis,
  ApexResponsive,
  ApexLegend,
  ApexStroke,
  ApexXAxis,
  ApexFill,
  ApexTooltip,
  ApexTitleSubtitle,
  ApexGrid,
} from 'ng-apexcharts';

import '../../../assets/charts/amchart/amcharts.js';
import '../../../assets/charts/amchart/gauge.js';
import '../../../assets/charts/amchart/serial.js';
import '../../../assets/charts/amchart/light.js';
import '../../../assets/charts/amchart/pie.min.js';
import '../../../assets/charts/amchart/ammap.min.js';
import '../../../assets/charts/amchart/usaLow.js';
import '../../../assets/charts/amchart/radar.js';
import '../../../assets/charts/amchart/worldLow.js';

import dataJson from 'src/fake-data/map_data';
import mapColor from 'src/fake-data/map-color-data.json';
import { Router } from '@angular/router';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { EnterpriseInsightsComponent } from 'src/app/enterprise-insights/enterprise-insights.component';
export type ChartOptions = {
  series: ApexAxisChartSeries | ApexNonAxisChartSeries;
  chart: ApexChart;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  yaxis: ApexYAxis;
  xaxis: ApexXAxis;
  fill: ApexFill;
  tooltip: ApexTooltip;
  stroke: ApexStroke;
  legend: ApexLegend;
  responsive: ApexResponsive[];
  colors: string[];
  labels: string[];
  title: ApexTitleSubtitle;
  grid: ApexGrid;
  markers: ApexMarkers;

};
interface Project {
  id: number;
  code: string;
  name: string;
}


const COMPLETE_CUSTOMER_OUTSTANDING_IDS = [1, 21, 22, 23, 34, 35];

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [SharedModule, NgApexchartsModule, EnterpriseInsightsComponent],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export default class DashboardComponent implements OnInit {
  srcImage: any = "assets/images/dashboard.jpeg";
  @ViewChild('chart') chart: ChartComponent;
  // @Input('state') tabState :any; 
  barSimpleChart: Partial<ChartOptions>;
  areaAngleChart: Partial<ChartOptions>;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title: string;
  @Input('menuId') menuId!: number;
  years: number[] = [];
  months: string[] = [];
  monthList: any[] = [
    { id: 1, name: 'Jan' },
    { id: 2, name: 'Feb' },
    { id: 3, name: 'Mar' },
    { id: 4, name: 'Apr' },
    { id: 5, name: 'May' },
    { id: 6, name: 'Jun' },
    { id: 7, name: 'Jul' },
    { id: 8, name: 'Aug' },
    { id: 9, name: 'Sep' },
    { id: 10, name: 'Oct' },
    { id: 11, name: 'Nov' },
    { id: 12, name: 'Dec' },
  ];

  customerOutstandingHeaders: any[] = [
    {
      key: 'code',
      display: 'Customer / Vendor Code',
      format: 'view',
      width: '180px',
      onclick: (item: any) => this.viewBpHistory(item)
    },
    { key: 'name', display: 'Customer Name', width: '250px' },
    { key: 'contact_no', display: 'Contact Number', width: '150px' },
    { key: 'sales_employee', display: 'Sales Employee', width: '180px' },
    { key: 'branch_name', display: 'Branch', width: '180px' },
    {
      key: 'account_balance',
      display: 'Account Balance',
      format: 'numberFormat',
      width: '170px',
      cellClass: (row: any) => row.account_balance > 0 ? 'text-danger fw-bold' : 'text-success fw-bold'
    }
  ];

  vendorOutstandingHeaders: any[] = [
    {
      key: 'code',
      display: 'Vendor Code',
      format: 'view',
      width: '180px',
      onclick: (item: any) => this.viewBpHistory(item)
    },
    { key: 'name', display: 'Vendor Name', width: '250px' },
    { key: 'contact_no', display: 'Contact Number', width: '150px' },
    { key: 'sales_employee', display: 'Sales Employee', width: '180px' },
    { key: 'branch_name', display: 'Branch', width: '180px' },
    {
      key: 'account_balance',
      display: 'Account Balance',
      format: 'numberFormat',
      width: '170px',
      cellClass: (row: any) => row.account_balance > 0 ? 'text-danger fw-bold' : 'text-success fw-bold'
    }
  ];

  tableHeaders: any[] = this.customerOutstandingHeaders;


  projects: Project[] = [];

  selectedYear: number | null = null;
  selectedMonth: string | null = null;
  selectedProjectCode: string | null = "All";

  // Target & Achieved metrics
  yearlyTotalTarget: number = 0;
  yearlyTargetAchieved: number = 0;
  currentMonthTarget: number = 0;
  currentMonthAchieved: number = 0;

  // Purchase metrics
  yearlyPoTotal: number = 0;
  yearlyPoCount: number = 0;
  monthlyPoTotal: number = 0;
  monthlyPoCount: number = 0;

  // Purchase Consolidate Report metrics
  yearlyNetPurchase: number = 0;
  yearlyInvoiceCount: number = 0;
  monthlyNetPurchase: number = 0;
  monthlyInvoiceCount: number = 0;

  // Sales Enquiry breakdown metrics (Open & Closed)
  yearlyTotalEnquiryCount: number = 0;
  yearlyTotalEnquiryValue: number = 0;
  yearlyClosedEnquiryCount: number = 0;
  yearlyClosedEnquiryValue: number = 0;
  monthlyTotalEnquiryCount: number = 0;
  monthlyTotalEnquiryValue: number = 0;
  monthlyClosedEnquiryCount: number = 0;
  monthlyClosedEnquiryValue: number = 0;
  yearlyEnquiryTotal: number = 0;
  yearlyEnquiryCount: number = 0;
  monthlyEnquiryTotal: number = 0;
  monthlyEnquiryCount: number = 0;

  // Sales Quotation breakdown metrics (Open & Closed)
  yearlyTotalQuotationCount: number = 0;
  yearlyTotalQuotationValue: number = 0;
  yearlyClosedQuotationCount: number = 0;
  yearlyClosedQuotationValue: number = 0;
  monthlyTotalQuotationCount: number = 0;
  monthlyTotalQuotationValue: number = 0;
  monthlyClosedQuotationCount: number = 0;
  monthlyClosedQuotationValue: number = 0;
  yearlyQuotationTotal: number = 0;
  yearlyQuotationCount: number = 0;
  monthlyQuotationTotal: number = 0;
  monthlyQuotationCount: number = 0;

  // Sales Order breakdown metrics (Open & Closed)
  yearlyTotalOrderCount: number = 0;
  yearlyTotalOrderValue: number = 0;
  yearlyClosedOrderCount: number = 0;
  yearlyClosedOrderValue: number = 0;
  monthlyTotalOrderCount: number = 0;
  monthlyTotalOrderValue: number = 0;
  monthlyClosedOrderCount: number = 0;
  monthlyClosedOrderValue: number = 0;
  yearlyOrderTotal: number = 0;
  yearlyOrderCount: number = 0;
  monthlyOrderTotal: number = 0;
  monthlyOrderCount: number = 0;

  // Expense metrics
  yearlyMaterialExpense: number = 0;
  monthlyMaterialExpense: number = 0;
  yearlyJobcardCost: number = 0;
  monthlyJobcardCost: number = 0;

  // Expenditure Consolidate Report metrics (Purchase Expense & Direct Expense Overview)
  yearlyPurchaseExpense: number = 0;
  monthlyPurchaseExpense: number = 0;
  yearlyIndirectExpense: number = 0;
  monthlyIndirectExpense: number = 0;
  yearlyDirectExpense: number = 0;
  monthlyDirectExpense: number = 0;
  yearlyTotalExpenditure: number = 0;
  monthlyTotalExpenditure: number = 0;
  private rawExpenditureData: any = null;

  // Welcome Hero Banner properties
  loggedInUserName: string = 'Admin';
  currentFormattedDate: string = '';

  // Card Detail Modal State
  isDetailModalOpen: boolean = false;
  selectedCardDetail: any = null;
  activeModalTab: 'analytics' | 'records' = 'analytics';
  modalRecordsLoading: boolean = false;
  modalRecords: any[] = [];
  modalSearchTerm: string = '';
  modalStatusFilter: string = 'All';
  modalPage: number = 1;
  modalPageSize: number = 50;
  modalPageSizeOptions: number[] = [10, 25, 50, 100];

  private currentYearSalesData: any[] = [];
  private currentYearTargetsData: any[] = [];

  public topSuppliers: Array<{ vendor_id: number, name: string, total: number, percentage: number }> = [];
  areaSmoothChart: Partial<ChartOptions>;
  public showNoDataMessageBarChart: boolean = false;
  public showNoDataMessagePieChart: boolean = false;
  public piechartOptions: Partial<ChartOptions>;
  public chartOptions: Partial<ChartOptions> = {
    series: [],
    chart: {
      type: 'bar',
      height: 350,
    },
    plotOptions: {
      bar: {
        horizontal: true
      }
    },
    dataLabels: {
      enabled: false
    },
    xaxis: {
      categories: []
    }
  };

  public hasCompleteDashboardAccess: boolean = false;
  public currentUserId: number | null = null;
  public currentEmpId: number | null = null;
  public employeeTargetAchievedList: any[] = [];
  public isAdminOrUser21: boolean = false;
  public isUser1Or21: boolean = false;
  public hasCompleteCustomerOutstanding: boolean = false;
  public customerOutstanding: any[] = [];
  public customerOutstandingTableData: any[] = [];
  public selectedCustomerSalesEmployee: string = 'All';
  public selectedCustomerSalesEmployeeId: any = null;
  public customerSalesEmployeeOptions: string[] = [];
  public customerDueInfo: any[] = [];
  public vendorOutstanding: any[] = [];
  public vendorOutstandingTableData: any[] = [];

  ///Production Charts


  public showNoDataMessageItemWiseChart: boolean = false;
  public showNoDataMessageDailyChart: boolean = false;

  public itemWiseChartOptions: Partial<ChartOptions> = {
    series: [
      {
        name: "Issued Qty",
        data: [30, 40, 35, 50, 49, 60, 70, 91, 125, 65, 45, 80]
      },
      {
        name: "Consumed Qty",
        data: [25, 35, 30, 45, 42, 55, 65, 85, 110, 60, 40, 75]
      }
    ],
    chart: {
      height: 350,
      type: "line",
      zoom: {
        enabled: false
      }
    },
    dataLabels: {
      enabled: false
    },
    stroke: {
      curve: "straight",
      width: [2, 2]
    },
    markers: {
      size: 5,
    },
    xaxis: {
      categories: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    },
    tooltip: {
      y: {
        formatter: function (val) {
          return val + " units";
        }
      }
    },
    legend: {
      position: "top"
    }
  };

  public dailyChartOptions: Partial<ChartOptions> = {
    series: [
      {
        name: "Accepted Qty",
        data: [45, 52, 38, 24, 33, 26, 21, 20, 6, 8, 15, 10]
      },
      {
        name: "Rework Qty",
        data: [5, 3, 2, 4, 3, 2, 1, 2, 1, 0, 2, 1]
      },
      {
        name: "Rejected Qty",
        data: [2, 1, 1, 2, 1, 0, 0, 1, 0, 0, 1, 0]
      }
    ],
    chart: {
      height: 350,
      type: "line",
      zoom: {
        enabled: false
      }
    },
    dataLabels: {
      enabled: false
    },
    stroke: {
      curve: "smooth",
      width: [2, 2, 2]
    },
    markers: {
      size: 5,
    },
    xaxis: {
      categories: ["01 Jan", "02 Jan", "03 Jan", "04 Jan", "05 Jan", "06 Jan",
        "07 Jan", "08 Jan", "09 Jan", "10 Jan", "11 Jan", "12 Jan"]
    },
    tooltip: {
      y: {
        formatter: function (val) {
          return val + " units";
        }
      }
    },
    legend: {
      position: "top"
    },
    colors: ["#2E93fA", "#FF9800", "#F44336"]
  };

  public showNoDataMessageWIPChart: boolean = false;
  public showNoDataMessageMonthlyChart: boolean = false;

  // Work in Progress Chart Options
  public wipChartOptions: Partial<ChartOptions> = {
    series: [
      {
        name: 'Work in Progress',
        data: [120, 95, 150, 200, 175, 210, 190]
      }
    ],
    chart: {
      type: 'bar',
      height: 350,
      toolbar: {
        show: false
      }
    },
    plotOptions: {
      bar: {
        borderRadius: 4,
        horizontal: false,
        columnWidth: '55%',
      }
    },
    dataLabels: {
      enabled: false
    },
    stroke: {
      show: true,
      width: 2,
      colors: ['transparent']
    },
    xaxis: {
      categories: ['Assembly', 'Machining', 'Welding', 'Painting', 'Testing', 'Packaging', 'Quality Check'],
      title: {
        text: 'Production Stages'
      }
    },
    yaxis: {
      title: {
        text: 'Quantity (units)'
      }
    },
    fill: {
      opacity: 1
    },
    tooltip: {
      y: {
        formatter: function (val) {
          return val + " units";
        }
      }
    },
    colors: ['#3F51B5']
  };

  // Monthly Orders vs Finished Products Chart Options
  public monthlyChartOptions: Partial<ChartOptions> = {
    series: [
      {
        name: 'Orders Received',
        data: [250, 300, 350, 400, 320, 380, 410, 390, 420, 450, 400, 480]
      },
      {
        name: 'Finished Products',
        data: [200, 280, 300, 350, 300, 340, 380, 360, 400, 420, 380, 450]
      }
    ],
    chart: {
      type: 'bar',
      height: 350,
      stacked: false,
      toolbar: {
        show: false
      }
    },
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '55%',
        borderRadius: 4
      },
    },
    dataLabels: {
      enabled: false
    },
    stroke: {
      show: true,
      width: 2,
      colors: ['transparent']
    },
    xaxis: {
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      title: {
        text: 'Month'
      }
    },
    yaxis: {
      title: {
        text: 'Quantity (units)'
      }
    },
    fill: {
      opacity: 1
    },
    tooltip: {
      y: {
        formatter: function (val) {
          return val + " units";
        }
      }
    },
    colors: ['#4CAF50', '#FFC107'],
    legend: {
      position: 'top',
      horizontalAlign: 'center'
    }
  };


  constructor(
    private router: Router,
    private apiService: ApiService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private injector: Injector,
    private bpViewHandoff: BpViewHandoffService,
    private mService: NgbModal
  ) {
  }
  ngOnInit() {
    this.initUserData();
    this.checkAdminOrUser21Access();
    if (!this.hasCompleteDashboardAccess) {
      this.resetRestrictedMetricsToZero();
    }
    // this.initializeDropdownValues();
    // this.getProjectData();
    // this.loadTargetAndAchievementData();
    // if (this.hasCompleteDashboardAccess) {
    //   this.loadExpenditureConsolidateData();
    // }

    this.initializeDropdownValues();
    this.getProjectData();


    setTimeout(() => {
      const latlong = dataJson;

      const mapData = mapColor;

      const minBulletSize = 3;
      const maxBulletSize = 70;
      let min = Infinity;
      let max = -Infinity;
      let i;
      let value;
      for (i = 0; i < mapData.length; i++) {
        value = mapData[i].value;
        if (value < min) {
          min = value;
        }
        if (value > max) {
          max = value;
        }
      }

      const maxSquare = maxBulletSize * maxBulletSize * 2 * Math.PI;
      const minSquare = minBulletSize * minBulletSize * 2 * Math.PI;

      const images = [];
      for (i = 0; i < mapData.length; i++) {
        const dataItem = mapData[i];
        value = dataItem.value;

        let square =
          ((value - min) / (max - min)) * (maxSquare - minSquare) + minSquare;
        if (square < minSquare) {
          square = minSquare;
        }
        const size = Math.sqrt(square / (Math.PI * 8));
        const id = dataItem.code;

        images.push({
          type: 'circle',
          theme: 'light',
          width: size,
          height: size,
          color: dataItem.color,
          longitude: latlong[id].longitude,
          latitude: latlong[id].latitude,
          title: dataItem.name + '</br> [ ' + value + ' ]',
          value: value,
        });
      }

      // world-low chart
      AmCharts.makeChart('world-low', {
        type: 'map',
        projection: 'eckert6',

        dataProvider: {
          map: 'worldLow',
          images: images,
        },
        export: {
          enabled: true,
        },
      });

      const chartDatac = [
        {
          day: 'Mon',
          value: 60,
        },
        {
          day: 'Tue',
          value: 45,
        },
        {
          day: 'Wed',
          value: 70,
        },
        {
          day: 'Thu',
          value: 55,
        },
        {
          day: 'Fri',
          value: 70,
        },
        {
          day: 'Sat',
          value: 55,
        },
        {
          day: 'Sun',
          value: 70,
        },
      ];

      // widget-line-chart
      AmCharts.makeChart('widget-line-chart', {
        type: 'serial',
        addClassNames: true,
        defs: {
          filter: [
            {
              x: '-50%',
              y: '-50%',
              width: '200%',
              height: '200%',
              id: 'blur',
              feGaussianBlur: {
                in: 'SourceGraphic',
                stdDeviation: '30',
              },
            },
            {
              id: 'shadow',
              x: '-10%',
              y: '-10%',
              width: '120%',
              height: '120%',
              feOffset: {
                result: 'offOut',
                in: 'SourceAlpha',
                dx: '0',
                dy: '20',
              },
              feGaussianBlur: {
                result: 'blurOut',
                in: 'offOut',
                stdDeviation: '10',
              },
              feColorMatrix: {
                result: 'blurOut',
                type: 'matrix',
                values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .2 0',
              },
              feBlend: {
                in: 'SourceGraphic',
                in2: 'blurOut',
                mode: 'normal',
              },
            },
          ],
        },
        fontSize: 15,
        dataProvider: chartDatac,
        autoMarginOffset: 0,
        marginRight: 0,
        categoryField: 'day',
        categoryAxis: {
          color: '#fff',
          gridAlpha: 0,
          axisAlpha: 0,
          lineAlpha: 0,
          offset: -20,
          inside: true,
        },
        valueAxes: [
          {
            fontSize: 0,
            inside: true,
            gridAlpha: 0,
            axisAlpha: 0,
            lineAlpha: 0,
            minimum: 0,
            maximum: 100,
          },
        ],
        chartCursor: {
          valueLineEnabled: false,
          valueLineBalloonEnabled: false,
          cursorAlpha: 0,
          zoomable: false,
          valueZoomable: false,
          cursorColor: '#fff',
          categoryBalloonColor: '#51b4e6',
          valueLineAlpha: 0,
        },
        graphs: [
          {
            id: 'g1',
            type: 'line',
            valueField: 'value',
            lineColor: '#ffffff',
            lineAlpha: 1,
            lineThickness: 3,
            fillAlphas: 0,
            showBalloon: true,
            balloon: {
              drop: true,
              adjustBorderColor: false,
              color: '#ffffff',
              fillAlphas: 0.2,
              bullet: 'round',
              bulletBorderAlpha: 1,
              bulletSize: 5,
              hideBulletsCount: 50,
              lineThickness: 2,
              useLineColorForBulletBorder: true,
              valueField: 'value',
              balloonText: '<span style="font-size:18px;">[[value]]</span>',
            },
          },
        ],
      });
    }, 500);
  }

  //   getDeliveryDateClass(deliveryDate: string): string {
  //   if (!deliveryDate) return '';

  //   const delivery = new Date(deliveryDate);
  //   const today = new Date();

  //   delivery.setHours(0, 0, 0, 0);
  //   today.setHours(0, 0, 0, 0);

  //   const timeDiff = delivery.getTime() - today.getTime();
  //   const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

  //   console.log(`Delivery: ${deliveryDate}, Days Diff: ${daysDiff}`);

  //   if (daysDiff < 0) {
  //     return 'blinking-red';
  //   } else if (daysDiff <= 2) {
  //     return 'blinking-green';
  //   } else if (daysDiff <= 7) {
  //     return 'blinking-orange';
  //   }

  //   return '';
  // }
  getDeliveryDateClass(deliveryDate: string): string {
    if (!deliveryDate) return '';

    const delivery = new Date(deliveryDate);
    const today = new Date();

    delivery.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const timeDiff = delivery.getTime() - today.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));


    if (daysDiff < 0) {
      return 'blinking-red';
    } else if (daysDiff >= 6 && daysDiff <= 7) {
      return 'blinking-green';
    } else if (daysDiff >= 1 && daysDiff <= 5) {
      return 'blinking-orange';
    }

    return '';
  }


  initUserData(): void {
    try {
      const empDetailsStr = localStorage.getItem('empDetails');
      const currentUserStr = localStorage.getItem('currentUser');
      const empDetails = empDetailsStr ? JSON.parse(empDetailsStr) : null;
      const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;

      this.loggedInUserName = empDetails?.name ||
        currentUser?.data?.user?.name ||
        currentUser?.data?.user?.username ||
        currentUser?.user?.name ||
        'Admin';
    } catch (e) {
      this.loggedInUserName = 'Admin';
    }

    const now = new Date();
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    this.currentFormattedDate = now.toLocaleDateString('en-US', options);
  }

  checkAdminOrUser21Access(): void {
    try {
      const currentUserStr = localStorage.getItem('currentUser');
      const empDetailsStr = localStorage.getItem('empDetails');
      const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
      const empDetails = empDetailsStr ? JSON.parse(empDetailsStr) : null;

      const userId = Number(currentUser?.data?.user?.id || currentUser?.id);
      const isSuperUser = currentUser?.data?.user?.is_super_user === 1 || currentUser?.data?.user?.is_super_user === true;
      this.currentUserId = userId || null;
      this.currentEmpId = Number(empDetails?.id || currentUser?.data?.user?.emp_id || currentUser?.user?.emp_id) || null;

      // Complete dashboard data access is exclusively for user IDs: 1, 21, 34, 35 (or superuser)
      const FULL_ACCESS_IDS = [1, 21, 34, 35];
      this.hasCompleteDashboardAccess = FULL_ACCESS_IDS.includes(userId) || isSuperUser;
      this.isAdminOrUser21 = this.hasCompleteDashboardAccess;
      this.isUser1Or21 = this.hasCompleteDashboardAccess;
      this.hasCompleteCustomerOutstanding = COMPLETE_CUSTOMER_OUTSTANDING_IDS.includes(userId) || this.hasCompleteDashboardAccess;
    } catch (e) {
      this.hasCompleteDashboardAccess = false;
      this.isAdminOrUser21 = false;
      this.isUser1Or21 = false;
      this.hasCompleteCustomerOutstanding = false;
    }
  }

  canViewCardDetails(cardType: string): boolean {
    if (this.hasCompleteDashboardAccess) return true;
    return ['enquiry', 'quotation', 'order', 'sales'].includes(cardType);
  }

  canDisplayCard(cardType: string): boolean {
    if (this.hasCompleteDashboardAccess) return true;
    return ['enquiry', 'quotation', 'order', 'sales'].includes(cardType);
  }

  get visibleSalesCards(): any[] {
    if (this.hasCompleteDashboardAccess) {
      return this.sales;
    }
    return this.sales.filter((s: any) => ['enquiry', 'quotation', 'order', 'sales'].includes(s.type));
  }

  resetRestrictedMetricsToZero(): void {
    // Note: Sales Target vs Achieved metrics are enabled for all employees and must not be zeroed out.

    this.yearlyPoTotal = 0;
    this.yearlyPoCount = 0;
    this.monthlyPoTotal = 0;
    this.monthlyPoCount = 0;
    this.yearlyNetPurchase = 0;
    this.monthlyNetPurchase = 0;
    this.yearlyInvoiceCount = 0;
    this.monthlyInvoiceCount = 0;

    this.yearlyMaterialExpense = 0;
    this.monthlyMaterialExpense = 0;
    this.yearlyJobcardCost = 0;
    this.monthlyJobcardCost = 0;

    this.yearlyPurchaseExpense = 0;
    this.monthlyPurchaseExpense = 0;
    this.yearlyIndirectExpense = 0;
    this.monthlyIndirectExpense = 0;
    this.yearlyDirectExpense = 0;
    this.monthlyDirectExpense = 0;
    this.yearlyTotalExpenditure = 0;
    this.monthlyTotalExpenditure = 0;
    this.rawExpenditureData = null;

    const restrictedCards = ['purchase', 'expense'];
    this.sales.forEach((s: any) => {
      if (restrictedCards.includes(s.type)) {
        s.amount = '0.00';
      }
    });

    this.vendorOutstanding = [];
    this.vendorOutstandingTableData = [];
  }

  resetOverviewMetricsToZero(): void {
    this.yearlyTotalEnquiryCount = 0;
    this.yearlyTotalEnquiryValue = 0;
    this.yearlyClosedEnquiryCount = 0;
    this.yearlyClosedEnquiryValue = 0;
    this.monthlyTotalEnquiryCount = 0;
    this.monthlyTotalEnquiryValue = 0;
    this.monthlyClosedEnquiryCount = 0;
    this.monthlyClosedEnquiryValue = 0;
    this.yearlyEnquiryTotal = 0;
    this.yearlyEnquiryCount = 0;
    this.monthlyEnquiryTotal = 0;
    this.monthlyEnquiryCount = 0;

    this.yearlyTotalQuotationCount = 0;
    this.yearlyTotalQuotationValue = 0;
    this.yearlyClosedQuotationCount = 0;
    this.yearlyClosedQuotationValue = 0;
    this.monthlyTotalQuotationCount = 0;
    this.monthlyTotalQuotationValue = 0;
    this.monthlyClosedQuotationCount = 0;
    this.monthlyClosedQuotationValue = 0;
    this.yearlyQuotationTotal = 0;
    this.yearlyQuotationCount = 0;
    this.monthlyQuotationTotal = 0;
    this.monthlyQuotationCount = 0;

    this.yearlyTotalOrderCount = 0;
    this.yearlyTotalOrderValue = 0;
    this.yearlyClosedOrderCount = 0;
    this.yearlyClosedOrderValue = 0;
    this.monthlyTotalOrderCount = 0;
    this.monthlyTotalOrderValue = 0;
    this.monthlyClosedOrderCount = 0;
    this.monthlyClosedOrderValue = 0;
    this.yearlyOrderTotal = 0;
    this.yearlyOrderCount = 0;
    this.monthlyOrderTotal = 0;
    this.monthlyOrderCount = 0;

    this.yearlyPoTotal = 0;
    this.yearlyPoCount = 0;
    this.monthlyPoTotal = 0;
    this.monthlyPoCount = 0;
    this.yearlyNetPurchase = 0;
    this.monthlyNetPurchase = 0;
    this.yearlyInvoiceCount = 0;
    this.monthlyInvoiceCount = 0;

    this.yearlyMaterialExpense = 0;
    this.monthlyMaterialExpense = 0;
    this.yearlyJobcardCost = 0;
    this.monthlyJobcardCost = 0;

    this.yearlyPurchaseExpense = 0;
    this.monthlyPurchaseExpense = 0;
    this.yearlyIndirectExpense = 0;
    this.monthlyIndirectExpense = 0;
    this.yearlyDirectExpense = 0;
    this.monthlyDirectExpense = 0;
    this.yearlyTotalExpenditure = 0;
    this.monthlyTotalExpenditure = 0;
    this.rawExpenditureData = null;

    this.sales.forEach((s: any) => {
      s.amount = '0.00';
    });

    this.vendorOutstanding = [];
    this.vendorOutstandingTableData = [];
  }

  updateCustomerOutstandingTableData(): void {
    this.buildCustomerSalesEmployeeOptions();
    const canViewAllCustomerOutstanding = this.isUser1Or21 || this.hasCompleteCustomerOutstanding || COMPLETE_CUSTOMER_OUTSTANDING_IDS.includes(this.currentUserId || 0);

    this.customerOutstandingTableData = (this.customerOutstanding || [])
      .filter((item: any) => {
        if (item.account_balance === null || item.account_balance === undefined) return false;
        // In customer outstanding, only customers should come
        if (item.partner_type && item.partner_type !== 'Customer') return false;
        const bal = parseFloat(item.account_balance);
        if (isNaN(bal)) return false;
        const rounded = Math.round(bal * 100) / 100;
        if (Math.abs(rounded) < 0.01) return false;
        // Negative balance customers (green values) should only be shown for users with complete customer outstanding access
        if (!canViewAllCustomerOutstanding && rounded < 0) return false;
        return true;
      })
      .filter((item: any) => this.matchesCustomerSalesEmployee(item))
      .map((item: any, index: number) => {
        const rawBal = parseFloat(item.account_balance) || 0;
        const roundedBal = Math.round(rawBal * 100) / 100;
        return {
          ...item,
          sno: index + 1,
          code: item.code || '—',
          name: item.name || '—',
          partner_type: item.partner_type || 'Customer',
          contact_no: item.contact_no || '—',
          sales_employee: item.sales_employee || '—',
          branch_name: item.branch_name || '—',
          account_balance: Object.is(roundedBal, -0) ? 0 : roundedBal
        };
      });
  }

  updateVendorOutstandingTableData(): void {
    if (!this.isUser1Or21) {
      this.vendorOutstandingTableData = [];
      return;
    }
    this.vendorOutstandingTableData = (this.vendorOutstanding || [])
      .filter((item: any) => {
        if (item.account_balance === null || item.account_balance === undefined) return false;
        const bal = parseFloat(item.account_balance);
        if (isNaN(bal)) return false;
        const rounded = Math.round(bal * 100) / 100;
        return Math.abs(rounded) >= 0.01;
      })
      .map((item: any, index: number) => {
        const rawBal = parseFloat(item.account_balance) || 0;
        const roundedBal = Math.round(rawBal * 100) / 100;
        return {
          ...item,
          sno: index + 1,
          code: item.code || '—',
          name: item.name || '—',
          partner_type: item.partner_type || 'Supplier',
          contact_no: item.contact_no || '—',
          sales_employee: item.sales_employee || '—',
          branch_name: item.branch_name || '—',
          account_balance: Object.is(roundedBal, -0) ? 0 : roundedBal
        };
      });
  }

  buildCustomerSalesEmployeeOptions(): void {
    const names = new Set<string>();
    (this.customerOutstanding || []).forEach((item: any) => {
      if (item.partner_type && item.partner_type !== 'Customer') return;
      const bal = parseFloat(item.account_balance);
      if (isNaN(bal) || Math.abs(Math.round(bal * 100) / 100) < 0.01) return;
      names.add(item.sales_employee || '—');
    });
    this.customerSalesEmployeeOptions = Array.from(names).sort((a, b) => a.localeCompare(b));
  }

  private normalizeName(value: any): string {
    return String(value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  private matchesCustomerSalesEmployee(item: any): boolean {
    if (this.selectedCustomerSalesEmployee === 'All') return true;

    const rowId = item.sales_employee_id ?? item.sales_emp_id;
    if (this.selectedCustomerSalesEmployeeId && rowId !== undefined && rowId !== null && rowId !== ''
      && Number(rowId) === Number(this.selectedCustomerSalesEmployeeId)) {
      return true;
    }

    const selected = this.normalizeName(this.selectedCustomerSalesEmployee);
    const row = this.normalizeName(item.sales_employee);
    return !!row && (row === selected || row.includes(selected) || selected.includes(row));
  }

  async openCustomerSalesEmployeeModal(): Promise<void> {
    const { FindempComponent } = await import('src/app/masters/employees/findemp/findemp.component');
    const modalRef = this.mService.open(FindempComponent, { keyboard: false, size: 'xl' });
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((employee: any) => {
      if (employee && employee.id) {
        this.selectedCustomerSalesEmployeeId = employee.id;
        console.log('Selected employee:', employee, 'Sample row:', this.customerOutstanding?.[0]);
        this.onCustomerSalesEmployeeChange(employee.name);
      }
      modalRef.close();
    });
  }

  clearCustomerSalesEmployee(): void {
    this.selectedCustomerSalesEmployeeId = null;
    this.onCustomerSalesEmployeeChange('All');
  }

  onCustomerSalesEmployeeChange(value: string): void {
    this.selectedCustomerSalesEmployee = value || 'All';
    this.updateCustomerOutstandingTableData();
  }

  getCustomerOutstandingTableData(): any[] {
    return this.customerOutstandingTableData;
  }

  getCustomerDueTableData(): any[] {
    return this.customerOutstandingTableData;
  }

  getVendorOutstandingTableData(): any[] {
    return this.vendorOutstandingTableData;
  }

  async viewBpHistory(item: any): Promise<void> {
    const bpId = item?.id || item?.customer_id || item?.vendor_id;
    if (!bpId) return;

    this.bpViewHandoff.set({
      bp_id: bpId,
      openTab: 'history'
    });

    sessionStorage.setItem('bp_open_tab', 'history');

    try {
      const { AddpartnerComponent } = await import('src/app/masters/businesspartner/addpartner/addpartner.component');
      this.tabService.changeMenuType(
        'Edit Business Partner',
        AddpartnerComponent,
        'masters/businesspartner/edit',
        bpId,
        18
      );
    } catch (err) {
      console.error('Error navigating to Business Partner Edit:', err);
      this.router.navigate(['/masters/businesspartner/edit', bpId]);
    }
  }

  getDeliveryDateStatus(deliveryDate: string): string {
    if (!deliveryDate) return 'normal';

    const delivery = new Date(deliveryDate);
    const today = new Date();

    delivery.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const timeDiff = delivery.getTime() - today.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

    if (daysDiff < 0) {
      return 'overdue';
    } else if (daysDiff <= 2) {
      return 'urgent';
    } else if (daysDiff <= 7) {
      return 'warning';
    }

    return 'normal';
  }

  getProjectData() {
    this.loadingService.show();
    this.apiService.get('bpproject').subscribe(
      response => {
        this.projects = response.data;

        if (this.selectedYear === null && this.years.length > 0) {
          this.selectedYear = this.years[0];
        }
        if (!this.selectedMonth) {
          this.selectedMonth = 'All';
        }

        if (!this.selectedProjectCode && this.projects.length > 0) {
          this.selectedProjectCode = 'All';
        }

        this.triggerApi();
      },
      error => {
        this.loadingService.hide();
        console.error('Error fetching projects:', error);
      }
    );
  }


  ////////Trigger API///////
  // triggerApi() {

  //   const payload = {
  //     year: this.selectedYear,
  //     month: this.selectedMonth,
  //     projectCode: this.selectedProjectCode
  //   };


  //   this.apiService.post('dashboardData', payload).subscribe(
  //     response => {
  //       console.log('API response:', response);
  //       if (response.data) {

  //         const totalJobcardCost = parseFloat(response.data.total_jobcard_cost) || 0;
  //         const materialExpenseTotal = parseFloat(response.data.material_expense_total) || 0;
  //         const poTotal = parseFloat(response.data.po_total) || 0;

  //         this.sales[0].amount = `OMR ${poTotal.toFixed(2)}`; 
  //         this.sales[1].amount = `OMR ${materialExpenseTotal.toFixed(2)}`; 
  //         this.sales[2].amount = `OMR ${totalJobcardCost.toFixed(2)}`; 

  //         if (response.data.project_by_po) {
  //           const projectData = response.data.project_by_po;

  //           if (projectData.length === 0) {
  //             console.warn('No projects found for the given criteria.');
  //             this.chartOptions = { 
  //               series: [],
  //               chart: {
  //                 type: 'bar',
  //                 height: 350,
  //               },
  //               plotOptions: {
  //                 bar: {
  //                   horizontal: true,
  //                   columnWidth: '70%',
  //                 }
  //               },
  //               dataLabels: {
  //                 enabled: false,
  //               },
  //               xaxis: {
  //                 categories: [], 
  //               },
  //             };
  //           } else {

  //             this.chartOptions = {
  //               series: [{
  //                 name: 'Project Contributions',
  //                 data: projectData.map(project => project.total)
  //               }],
  //               chart: {
  //                 type: 'bar',
  //                 height: 350,
  //               },
  //               plotOptions: {
  //                 bar: {
  //                   horizontal: true,
  //                   columnWidth: '70%',
  //                 }
  //               },
  //               dataLabels: {
  //                 enabled: false,
  //               },
  //               xaxis: {
  //                 categories: projectData.map(project => project.name),
  //               },
  //             };
  //           }
  //         } else {
  //           console.warn('Invalid API response structure. Expected project_by_po to be present.');
  //         }}  if (response.data.top_ten_suppliers) {
  //          const suppliers = response.data.top_ten_suppliers;
  //          this.topSuppliers = suppliers;
  //          this.piechartOptions = {
  //            series: suppliers.map(supplier => supplier.total), 
  //            chart: {
  //              width: 580,
  //              type: 'pie',
  //            },
  //            labels: suppliers.map(supplier => ` ${supplier.name}`), 
  //            responsive: [
  //              {
  //                breakpoint: 480,
  //                options: {
  //                  chart: {
  //                    width: 200,
  //                  },
  //                  legend: {
  //                    position: 'bottom',
  //                  },
  //                },
  //              },
  //            ],
  //          };

  //        }else {
  //         console.warn('API response does not contain data.');
  //       }
  //     },
  //     error => {
  //       console.error('Error triggering API:', error);
  //     }
  //   );
  // }




  ///////charts/////

  triggerApi() {
    let userId: any = null;
    try {
      const currentUser = localStorage.getItem('currentUser');
      if (currentUser) {
        userId = JSON.parse(currentUser)?.data?.user?.id;
      }
    } catch (e) { }

    const payload = {
      year: this.selectedYear,
      month: this.selectedMonth,
      projectCode: this.selectedProjectCode,
      userId: userId
    };
    this.loadingService.show();
    this.apiService.post('dashboardData', payload)
      .subscribe({
        next: (response) => {

          console.log('API response:', response);
          if (response.data) {
            if (response.data.user_emp_id) {
              this.currentEmpId = Number(response.data.user_emp_id);
            }
            if (response.data.has_complete_dashboard_access !== undefined) {
              this.hasCompleteDashboardAccess = !!response.data.has_complete_dashboard_access;
              this.isAdminOrUser21 = this.hasCompleteDashboardAccess;
              this.isUser1Or21 = this.hasCompleteDashboardAccess;
            } else {
              if (response.data.is_admin_or_user_21 !== undefined) {
                this.isAdminOrUser21 = !!response.data.is_admin_or_user_21;
              }
              if (response.data.is_user_1_or_21 !== undefined) {
                this.isUser1Or21 = !!response.data.is_user_1_or_21;
              }
            }
            if (response.data.has_complete_customer_outstanding !== undefined) {
              this.hasCompleteCustomerOutstanding = !!response.data.has_complete_customer_outstanding;
            } else {
              this.hasCompleteCustomerOutstanding = COMPLETE_CUSTOMER_OUTSTANDING_IDS.includes(Number(userId || this.currentUserId)) || this.hasCompleteDashboardAccess;
            }

                        // Employee Monthly Sales, Targets and Expenditure — from dashboardData only
            this.currentYearSalesData = response.data.employee_monthly_sales_report || [];
            this.currentYearTargetsData = response.data.employee_targets || [];
            this.rawExpenditureData = response.data.expenditure_consolidate || null;

            this.computeAchievedMetrics();
            this.computeTargetMetrics();
            this.buildEmployeeTargetAchievedList();

            if (this.hasCompleteDashboardAccess) {
              this.computeExpenditureMetrics();
            } else {
              this.resetExpenditureMetrics();
            }

            // Always assign Top Boxes metrics (Sales Enquiry, Sales Quotation, Sales Order)
            // For full access users: company-wide totals; for other users: their named document totals
            this.yearlyTotalEnquiryCount = parseInt(response.data.yearly_total_enquiry_count, 10) || 0;
            this.yearlyTotalEnquiryValue = parseFloat(response.data.yearly_total_enquiry_value) || 0;
            this.yearlyClosedEnquiryCount = parseInt(response.data.yearly_closed_enquiry_count, 10) || 0;
            this.yearlyClosedEnquiryValue = parseFloat(response.data.yearly_closed_enquiry_value) || 0;
            this.monthlyTotalEnquiryCount = parseInt(response.data.monthly_total_enquiry_count, 10) || 0;
            this.monthlyTotalEnquiryValue = parseFloat(response.data.monthly_total_enquiry_value) || 0;
            this.monthlyClosedEnquiryCount = parseInt(response.data.monthly_closed_enquiry_count, 10) || 0;
            this.monthlyClosedEnquiryValue = parseFloat(response.data.monthly_closed_enquiry_value) || 0;
            this.yearlyEnquiryTotal = this.yearlyTotalEnquiryValue;
            this.yearlyEnquiryCount = this.yearlyTotalEnquiryCount;
            this.monthlyEnquiryTotal = this.monthlyTotalEnquiryValue;
            this.monthlyEnquiryCount = this.monthlyTotalEnquiryCount;

            this.yearlyTotalQuotationCount = parseInt(response.data.yearly_total_quotation_count, 10) || 0;
            this.yearlyTotalQuotationValue = parseFloat(response.data.yearly_total_quotation_value) || 0;
            this.yearlyClosedQuotationCount = parseInt(response.data.yearly_closed_quotation_count, 10) || 0;
            this.yearlyClosedQuotationValue = parseFloat(response.data.yearly_closed_quotation_value) || 0;
            this.monthlyTotalQuotationCount = parseInt(response.data.monthly_total_quotation_count, 10) || 0;
            this.monthlyTotalQuotationValue = parseFloat(response.data.monthly_total_quotation_value) || 0;
            this.monthlyClosedQuotationCount = parseInt(response.data.monthly_closed_quotation_count, 10) || 0;
            this.monthlyClosedQuotationValue = parseFloat(response.data.monthly_closed_quotation_value) || 0;
            this.yearlyQuotationTotal = this.yearlyTotalQuotationValue;
            this.yearlyQuotationCount = this.yearlyTotalQuotationCount;
            this.monthlyQuotationTotal = this.monthlyTotalQuotationValue;
            this.monthlyQuotationCount = this.monthlyTotalQuotationCount;

            this.yearlyTotalOrderCount = parseInt(response.data.yearly_total_order_count, 10) || 0;
            this.yearlyTotalOrderValue = parseFloat(response.data.yearly_total_order_value) || 0;
            this.yearlyClosedOrderCount = parseInt(response.data.yearly_closed_order_count, 10) || 0;
            this.yearlyClosedOrderValue = parseFloat(response.data.yearly_closed_order_value) || 0;
            this.monthlyTotalOrderCount = parseInt(response.data.monthly_total_order_count, 10) || 0;
            this.monthlyTotalOrderValue = parseFloat(response.data.monthly_total_order_value) || 0;
            this.monthlyClosedOrderCount = parseInt(response.data.monthly_closed_order_count, 10) || 0;
            this.monthlyClosedOrderValue = parseFloat(response.data.monthly_closed_order_value) || 0;
            this.yearlyOrderTotal = this.yearlyTotalOrderValue;
            this.yearlyOrderCount = this.yearlyTotalOrderCount;
            this.monthlyOrderTotal = this.monthlyTotalOrderValue;
            this.monthlyOrderCount = this.monthlyTotalOrderCount;

            // Set amounts for enquiry, quotation, and order cards
            const enquiryCard = this.sales.find((s: any) => s.type === 'enquiry');
            if (enquiryCard) enquiryCard.amount = `${this.yearlyTotalEnquiryValue.toFixed(3)}`;
            const quotationCard = this.sales.find((s: any) => s.type === 'quotation');
            if (quotationCard) quotationCard.amount = `${this.yearlyTotalQuotationValue.toFixed(3)}`;
            const orderCard = this.sales.find((s: any) => s.type === 'order');
            if (orderCard) orderCard.amount = `${this.yearlyTotalOrderValue.toFixed(3)}`;

            // Customer outstanding is available to all users
            if (response.data.customer_outstanding) {
              this.customerOutstanding = response.data.customer_outstanding;
              this.customerDueInfo = this.customerOutstanding;
            } else if (response.data.customer_due_info) {
              this.customerOutstanding = response.data.customer_due_info;
              this.customerDueInfo = this.customerOutstanding;
            }
            this.updateCustomerOutstandingTableData();

            // Sales Target vs Achieved metrics (provided directly for employees)
            if (response.data.yearly_target !== undefined) {
              this.yearlyTotalTarget = parseFloat(response.data.yearly_target) || 0;
            }
            if (response.data.monthly_target !== undefined) {
              this.currentMonthTarget = parseFloat(response.data.monthly_target) || 0;
            }
            if (response.data.yearly_achieved !== undefined) {
              this.yearlyTargetAchieved = parseFloat(response.data.yearly_achieved) || 0;
            }
            if (response.data.monthly_achieved !== undefined) {
              this.currentMonthAchieved = parseFloat(response.data.monthly_achieved) || 0;
            }
            const salesCard = this.sales.find((s: any) => s.type === 'sales');
            if (salesCard) {
              salesCard.amount = `${this.yearlyTargetAchieved.toFixed(3)}`;
            }

            // If non-full-access user: ensure restricted metrics (cards 5, 6, vendor outstanding) remain 0
            if (!this.hasCompleteDashboardAccess) {
              this.resetRestrictedMetricsToZero();
              this.chartOptions = {
                series: [],
                chart: {
                  type: 'bar',
                  height: 350,
                },
                plotOptions: {
                  bar: {
                    horizontal: true,
                    columnWidth: '70%',
                  }
                },
                dataLabels: {
                  enabled: false,
                },
                xaxis: {
                  categories: [],
                },
              };
              // this.showNoDataMessageBarChart = true;
              // this.loadTargetAndAchievementData();
              // return;

              this.showNoDataMessageBarChart = true;
              return;
            }

            // Full access users: process purchase, direct expenses, project bar chart, vendor outstanding
            const totalJobcardCost = parseFloat(response.data.total_jobcard_cost) || 0;
            const materialExpenseTotal = parseFloat(response.data.material_expense_total) || 0;
            const poTotal = parseFloat(response.data.po_total) || 0;

            const purchaseCard = this.sales.find((s: any) => s.type === 'purchase');
            if (purchaseCard) purchaseCard.amount = `${poTotal.toFixed(3)}`;
            const expenseCard = this.sales.find((s: any) => s.type === 'expense');
            if (expenseCard) expenseCard.amount = `${materialExpenseTotal.toFixed(3)}`;

            this.yearlyPoTotal = parseFloat(response.data.yearly_po_total ?? response.data.po_total) || 0;
            this.yearlyPoCount = parseInt(response.data.yearly_po_count, 10) || 0;
            this.monthlyPoTotal = parseFloat(response.data.monthly_po_total) || 0;
            this.monthlyPoCount = parseInt(response.data.monthly_po_count, 10) || 0;

            this.yearlyMaterialExpense = parseFloat(response.data.yearly_material_expense ?? response.data.material_expense_total) || 0;
            this.monthlyMaterialExpense = parseFloat(response.data.monthly_material_expense) || 0;

            this.yearlyJobcardCost = parseFloat(response.data.yearly_jobcard_cost ?? response.data.total_jobcard_cost) || 0;
            this.monthlyJobcardCost = parseFloat(response.data.monthly_jobcard_cost) || 0;

            // Purchase Consolidate metrics
            this.yearlyNetPurchase = parseFloat(response.data.yearly_net_purchase) || 0;
            this.yearlyInvoiceCount = parseInt(response.data.yearly_invoice_count, 10) || 0;
            this.monthlyNetPurchase = parseFloat(response.data.monthly_net_purchase) || 0;
            this.monthlyInvoiceCount = parseInt(response.data.monthly_invoice_count, 10) || 0;

            this.updateSalesIcons(response.data);

            if (this.hasCompleteDashboardAccess && response.data.vendor_outstanding) {
              this.vendorOutstanding = response.data.vendor_outstanding;
            } else {
              this.vendorOutstanding = [];
            }
            this.updateVendorOutstandingTableData();
            // Bar Chart Data
            if (response.data.project_by_po) {
              const projectData = response.data.project_by_po;

              if (projectData.length === 0) {
                console.warn('No projects found for the given criteria.');
                this.chartOptions = {
                  series: [],
                  chart: {
                    type: 'bar',
                    height: 350,
                  },
                  plotOptions: {
                    bar: {
                      horizontal: true,
                      columnWidth: '70%',
                    }
                  },
                  dataLabels: {
                    enabled: false,
                  },
                  xaxis: {
                    categories: [],
                  },
                };
                this.showNoDataMessageBarChart = true;
              } else {
                this.showNoDataMessageBarChart = false;
                this.chartOptions = {
                  series: [{
                    name: 'Project Wise PO',
                    data: projectData.map(project => parseFloat(project.total).toFixed(3))
                  }],
                  chart: {
                    type: 'bar',
                    height: 350,
                  },
                  plotOptions: {
                    bar: {
                      horizontal: true,
                      columnWidth: '70%',
                    }
                  },
                  dataLabels: {
                    enabled: false,
                  },
                  xaxis: {
                    categories: projectData.map(project => project.name),
                  },
                };
              }
            } else {
              console.warn('Invalid API response structure. Expected project_by_po to be present.');
            }

            // Pie Chart Data & Top 10 Suppliers (Commented out per user request without affecting other logic)
            /*
            if (response.data.top_ten_suppliers) {
              const suppliers = response.data.top_ten_suppliers;
              this.topSuppliers = suppliers;

              if (suppliers.length === 0) {
                this.showNoDataMessagePieChart = true;
                this.piechartOptions = {
                  series: [],
                  chart: {
                    width: 580,
                    type: 'pie',
                  },
                  labels: [],
                  responsive: [
                    {
                      breakpoint: 480,
                      options: {
                        chart: {
                          width: 200,
                        },
                        legend: {
                          position: 'bottom',
                        },
                      },
                    },
                  ],
                };
              } else {
                this.showNoDataMessagePieChart = false;
                this.piechartOptions = {
                  series: suppliers.map(supplier => Number(supplier.total.toFixed(3))),
                  chart: {
                    width: 580,
                    type: 'pie',
                  },
                  labels: suppliers.map(supplier => ` ${supplier.name}`),
                  responsive: [
                    {
                      breakpoint: 480,
                      options: {
                        chart: {
                          width: 200,
                        },
                        legend: {
                          position: 'bottom',
                        },
                      },
                    },
                  ],
                };
              }
            } else {
              console.warn('API response does not contain data.');
              this.showNoDataMessagePieChart = true;
            }
            */
            this.loadingService.hide();
          }
        },
        error: (error) => {
          console.error('Error generating PDF:', error);
          // Handle error (show toast/message)
        },
        complete: () => {
          this.loadingService.hide();
        }
      });

  }

  //   getCustomerDueTableData(): any[] {
  //   return this.customerDueInfo.map((customerDue, index) => {
  //     const isOverdue = this.isOverdue(customerDue.delivery_date);
  //     return {
  //       ...customerDue,
  //       sno: index + 1,
  //       status: isOverdue ? 'Overdue' : 'Upcoming',
  //       statusClass: isOverdue ? 'badge bg-danger blinking-red-row' : 'badge bg-success',
  //       total: this.formatNumber(customerDue.total),
  //       rowClass: isOverdue ? 'blinking-red-row' : ''
  //     };
  //   });
  // }


  formatNumber(value: number): string {
    return value.toFixed(3);
  }

  isOverdue(deliveryDate: string): boolean {
    if (!deliveryDate) return false;

    const delivery = new Date(deliveryDate);
    const today = new Date();


    delivery.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return delivery < today;
  }

  getRowClass(deliveryDate: string): string {
    return this.isOverdue(deliveryDate) ? 'blinking-red' : '';
  }

  updateSalesIcons(data: any) {
    const purchaseCard = this.sales.find((s: any) => s.type === 'purchase');
    if (purchaseCard) {
      purchaseCard.icon = data?.poTotalRise === 'up' ? 'icon-arrow-up text-c-green' : 'icon-arrow-down text-c-red';
    }
    const expenseCard = this.sales.find((s: any) => s.type === 'expense');
    if (expenseCard) {
      expenseCard.icon = data?.materialExpenseTotalRise === 'up' ? 'icon-arrow-up text-c-green' : 'icon-arrow-down text-c-red';
    }
  }


  getCurrentMonthNumber(): number {
    return new Date().getMonth() + 1; // 1-12
  }

  getMonthName(monthNum: number): string {
    const found = this.monthList.find(m => m.id === monthNum);
    return found ? found.name : '';
  }

  get monthTargetLabel(): string {
    if (this.selectedMonth && this.selectedMonth !== 'All') {
      const mId = parseInt(this.selectedMonth, 10);
      const name = this.getMonthName(mId);
      return name ? `${name} Target` : 'Month Target';
    }
    const currentName = this.getMonthName(this.getCurrentMonthNumber());
    return `Current Month Target (${currentName})`;
  }

  get monthAchievedLabel(): string {
    if (this.selectedMonth && this.selectedMonth !== 'All') {
      const mId = parseInt(this.selectedMonth, 10);
      const name = this.getMonthName(mId);
      return name ? `${name} Achieved` : 'Month Achieved';
    }
    const currentName = this.getMonthName(this.getCurrentMonthNumber());
    return `Current Month Achieved (${currentName})`;
  }

  get currentMonthBadgeText(): string {
    if (this.selectedMonth && this.selectedMonth !== 'All') {
      const mId = parseInt(this.selectedMonth, 10);
      const name = this.getMonthName(mId);
      return name ? name.toUpperCase() : 'MONTHLY';
    }
    const currentName = this.getMonthName(this.getCurrentMonthNumber());
    return currentName ? `${currentName.toUpperCase()} (CURR)` : 'MONTHLY';
  }

  get isYearlyTargetAchieved(): boolean {
    if (this.yearlyTotalTarget <= 0) {
      return this.yearlyTargetAchieved > 0;
    }
    return this.yearlyTargetAchieved >= this.yearlyTotalTarget;
  }

  get yearlyAchievementPercentage(): string {
    if (this.yearlyTotalTarget <= 0) {
      return this.yearlyTargetAchieved > 0 ? '100%' : '0%';
    }
    const pct = (this.yearlyTargetAchieved / this.yearlyTotalTarget) * 100;
    return `${pct.toFixed(1)}%`;
  }

  get isCurrentMonthTargetAchieved(): boolean {
    if (this.currentMonthTarget <= 0) {
      return this.currentMonthAchieved > 0;
    }
    return this.currentMonthAchieved >= this.currentMonthTarget;
  }

  get isMonthlyTargetAchieved(): boolean {
    return this.isCurrentMonthTargetAchieved;
  }

  get currentMonthAchievementPercentage(): string {
    if (this.currentMonthTarget <= 0) {
      return this.currentMonthAchieved > 0 ? '100%' : '0%';
    }
    const pct = (this.currentMonthAchieved / this.currentMonthTarget) * 100;
    return `${pct.toFixed(1)}%`;
  }

  get selectedFYLabel(): string {
    const y = this.selectedYear ? Number(this.selectedYear) : new Date().getFullYear();
    return `FY ${y}-${y + 1}`;
  }

  formatCurrency(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(Number(val))) {
      return '0.00';
    }
    // 'OMR ' prefix commented out per user request (target & report values are not OMR)
    // return 'OMR ' + Number(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return Number(val).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  loadTargetAndAchievementData(): void {
    const currentYear = new Date().getFullYear();
    const year = this.selectedYear ? Number(this.selectedYear) : currentYear;

    const fromDate = `${year}-04-01`;
    const toDate = `${year + 1}-03-31`;

    const isFullAccess = this.hasCompleteDashboardAccess;
    const empId = this.currentEmpId;

    const salesPayload: any = {
      fromDate: fromDate,
      toDate: toDate,
      sales_employee_id: (isFullAccess || !empId) ? 'All' : empId,
      branch_id: 'All'
    };

    // 1. Fetch Employee Monthly Sales Report
    this.apiService.post('reports/employee-monthly-sales-report', salesPayload).subscribe({
      next: (res: any) => {
        let sales = res?.data || [];
        if (!isFullAccess && empId) {
          sales = sales.filter((s: any) => Number(s.sales_emp_id) === Number(empId));
        }
        this.currentYearSalesData = sales;
        this.computeAchievedMetrics();
        this.buildEmployeeTargetAchievedList();
      },
      error: (err: any) => {
        console.error('Error fetching employee monthly sales report for dashboard:', err);
        this.currentYearSalesData = [];
        this.yearlyTargetAchieved = 0;
        this.currentMonthAchieved = 0;
        this.buildEmployeeTargetAchievedList();
      }
    });

    // 2. Fetch Employee Targets
    const targetUrl = 'target' + (!isFullAccess && empId ? `?employee_id=${empId}` : '');
    this.apiService.get(targetUrl).subscribe({
      next: (res: any) => {
        let allTargets = res?.data || [];
        if (!isFullAccess && empId) {
          allTargets = allTargets.filter((t: any) => Number(t.employee_id) === Number(empId));
        }
        const fyString = `${year}-${year + 1}`;
        const yearStr = String(year);

        // Filter active targets for the selected financial year
        this.currentYearTargetsData = allTargets.filter((t: any) => {
          if (t.is_active === 0 || t.is_deleted === 1) return false;
          if (!t.financial_year) return false;
          const fy = String(t.financial_year).trim();
          return fy === fyString || fy === yearStr || fy.startsWith(yearStr) || fy.includes(yearStr);
        });

        // Fallback: if no targets matched the specific FY string, but targets exist
        if (this.currentYearTargetsData.length === 0 && allTargets.length > 0) {
          const activeTargets = allTargets.filter((t: any) => t.is_active !== 0 && t.is_deleted !== 1);
          const matchedByDate = activeTargets.filter((t: any) => t.start_date && String(t.start_date).startsWith(yearStr));
          if (matchedByDate.length > 0) {
            this.currentYearTargetsData = matchedByDate;
          } else {
            this.currentYearTargetsData = activeTargets;
          }
        }

        this.computeTargetMetrics();
        this.buildEmployeeTargetAchievedList();
      },
      error: (err: any) => {
        console.error('Error fetching employee targets for dashboard:', err);
        this.currentYearTargetsData = [];
        this.yearlyTotalTarget = 0;
        this.currentMonthTarget = 0;
        this.buildEmployeeTargetAchievedList();
      }
    });
  }

  computeTargetMetrics(): void {
    if ((!this.currentYearTargetsData || this.currentYearTargetsData.length === 0) && (this.yearlyTotalTarget > 0 || this.currentMonthTarget > 0)) {
      return;
    }
    // Yearly Total Target
    this.yearlyTotalTarget = this.currentYearTargetsData.reduce((sum: number, t: any) => {
      const annual = parseFloat(t.annual_target) || 0;
      if (annual > 0) return sum + annual;
      const baseMonthly = parseFloat(t.monthly_target) || 0;
      return sum + (baseMonthly * 12);
    }, 0);

    // Active Month Target
    let activeMonth = this.getCurrentMonthNumber();
    if (this.selectedMonth && this.selectedMonth !== 'All') {
      const parsed = parseInt(this.selectedMonth, 10);
      if (!isNaN(parsed) && parsed >= 1 && parsed <= 12) {
        activeMonth = parsed;
      }
    }

    const monthKeyMap: { [key: number]: string } = {
      1: 'jan_target',
      2: 'feb_target',
      3: 'mar_target',
      4: 'apr_target',
      5: 'may_target',
      6: 'jun_target',
      7: 'jul_target',
      8: 'aug_target',
      9: 'sep_target',
      10: 'oct_target',
      11: 'nov_target',
      12: 'dec_target'
    };
    const targetKey = monthKeyMap[activeMonth];

    this.currentMonthTarget = this.currentYearTargetsData.reduce((sum: number, t: any) => {
      const mVal = parseFloat(t[targetKey]);
      if (!isNaN(mVal) && mVal > 0) return sum + mVal;
      const baseM = parseFloat(t.monthly_target);
      if (!isNaN(baseM) && baseM > 0) return sum + baseM;
      const annual = parseFloat(t.annual_target);
      if (!isNaN(annual) && annual > 0) return sum + (annual / 12);
      return sum;
    }, 0);
  }

  computeAchievedMetrics(): void {
    if ((!this.currentYearSalesData || this.currentYearSalesData.length === 0) && (this.yearlyTargetAchieved > 0 || this.currentMonthAchieved > 0)) {
      return;
    }
    // Yearly Total Achieved (overall total sales)
    this.yearlyTargetAchieved = this.currentYearSalesData.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.total_sales) || 0);
    }, 0);

    // Active Month Achieved
    let activeMonth = this.getCurrentMonthNumber();
    if (this.selectedMonth && this.selectedMonth !== 'All') {
      const parsed = parseInt(this.selectedMonth, 10);
      if (!isNaN(parsed) && parsed >= 1 && parsed <= 12) {
        activeMonth = parsed;
      }
    }

    const salesMonthKeyMap: { [key: number]: string } = {
      1: 'jan_sales',
      2: 'feb_sales',
      3: 'mar_sales',
      4: 'apr_sales',
      5: 'may_sales',
      6: 'jun_sales',
      7: 'jul_sales',
      8: 'aug_sales',
      9: 'sep_sales',
      10: 'oct_sales',
      11: 'nov_sales',
      12: 'dec_sales'
    };
    const salesKey = salesMonthKeyMap[activeMonth];

    this.currentMonthAchieved = this.currentYearSalesData.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item[salesKey]) || 0);
    }, 0);
  }

  buildEmployeeTargetAchievedList(): void {
    const monthKeyMap: { [key: number]: string } = {
      1: 'jan_target', 2: 'feb_target', 3: 'mar_target', 4: 'apr_target',
      5: 'may_target', 6: 'jun_target', 7: 'jul_target', 8: 'aug_target',
      9: 'sep_target', 10: 'oct_target', 11: 'nov_target', 12: 'dec_target'
    };
    const salesMonthKeyMap: { [key: number]: string } = {
      1: 'jan_sales', 2: 'feb_sales', 3: 'mar_sales', 4: 'apr_sales',
      5: 'may_sales', 6: 'jun_sales', 7: 'jul_sales', 8: 'aug_sales',
      9: 'sep_sales', 10: 'oct_sales', 11: 'nov_sales', 12: 'dec_sales'
    };

    let activeMonth = this.getCurrentMonthNumber();
    if (this.selectedMonth && this.selectedMonth !== 'All') {
      const parsed = parseInt(this.selectedMonth, 10);
      if (!isNaN(parsed) && parsed >= 1 && parsed <= 12) {
        activeMonth = parsed;
      }
    }
    const targetKey = monthKeyMap[activeMonth];
    const salesKey = salesMonthKeyMap[activeMonth];

    const empMap = new Map<number, any>();

    (this.currentYearTargetsData || []).forEach((t: any) => {
      const empId = Number(t.employee_id);
      if (!empId) return;

      const annualTarget = parseFloat(t.annual_target) || (parseFloat(t.monthly_target) * 12) || 0;
      let mTarget = parseFloat(t[targetKey]);
      if (isNaN(mTarget) || mTarget <= 0) {
        mTarget = parseFloat(t.monthly_target) || (annualTarget / 12) || 0;
      }

      empMap.set(empId, {
        employee_id: empId,
        employee_name: t.employee_name || 'N/A',
        emp_no: t.emp_no || '',
        branch_name: t.branch_name || '',
        department_name: t.department_name || '',
        yearly_target: annualTarget,
        yearly_achieved: 0,
        yearly_pct: 0,
        month_target: mTarget,
        month_achieved: 0,
        month_pct: 0
      });
    });

    (this.currentYearSalesData || []).forEach((s: any) => {
      const empId = Number(s.sales_emp_id);
      if (!empId) return;

      const yAchieved = parseFloat(s.total_sales) || 0;
      const mAchieved = parseFloat(s[salesKey]) || 0;

      if (empMap.has(empId)) {
        const item = empMap.get(empId);
        item.yearly_achieved += yAchieved;
        item.month_achieved += mAchieved;
        if (!item.branch_name && s.branch_name) item.branch_name = s.branch_name;
        if ((!item.employee_name || item.employee_name === 'N/A') && s.employee_name) {
          item.employee_name = s.employee_name;
        }
      } else {
        empMap.set(empId, {
          employee_id: empId,
          employee_name: s.employee_name || 'N/A',
          emp_no: '',
          branch_name: s.branch_name || '',
          department_name: '',
          yearly_target: 0,
          yearly_achieved: yAchieved,
          yearly_pct: 0,
          month_target: 0,
          month_achieved: mAchieved,
          month_pct: 0
        });
      }
    });

    const list: any[] = [];
    empMap.forEach((val) => {
      val.yearly_pct = val.yearly_target > 0
        ? parseFloat(((val.yearly_achieved / val.yearly_target) * 100).toFixed(1))
        : (val.yearly_achieved > 0 ? 100 : 0);

      val.month_pct = val.month_target > 0
        ? parseFloat(((val.month_achieved / val.month_target) * 100).toFixed(1))
        : (val.month_achieved > 0 ? 100 : 0);

      list.push(val);
    });

    list.sort((a, b) => (a.employee_name || '').localeCompare(b.employee_name || ''));
    this.employeeTargetAchievedList = list;
  }

  updateMonthlyMetrics(): void {
    this.computeTargetMetrics();
    this.computeAchievedMetrics();
    this.buildEmployeeTargetAchievedList();
    if (this.hasCompleteDashboardAccess) {
      this.computeExpenditureMetrics();
    }
  }

  loadExpenditureConsolidateData(): void {
    if (!this.hasCompleteDashboardAccess) {
      this.resetExpenditureMetrics();
      return;
    }
    const currentYear = new Date().getFullYear();
    const year = this.selectedYear ? Number(this.selectedYear) : currentYear;

    const payload = {
      financialYear: `${year}-${year + 1}`,
      startDate: `${year}-04-01`,
      endDate: `${year + 1}-03-31`,
      branch_id: 'All',
      periodType: 'monthly'
    };

    this.apiService.post('reports/getExpenditureConsolidate', payload).subscribe({
      next: (res: any) => {
        this.rawExpenditureData = res?.data || null;
        this.computeExpenditureMetrics();
      },
      error: (err: any) => {
        console.error('Error loading expenditure consolidate report for dashboard:', err);
        this.rawExpenditureData = null;
        this.resetExpenditureMetrics();
      }
    });
  }

  computeExpenditureMetrics(): void {
    if (!this.rawExpenditureData) {
      this.resetExpenditureMetrics();
      return;
    }

    const data = this.rawExpenditureData;
    const monthColumns: any[] = data.monthColumns || [];
    const purchaseSubtotal = data.purchaseExpenses?.subtotal || {};
    const directSubtotal = data.directExpenses?.subtotal || {};
    const indirectSubtotal = data.indirectExpenses?.subtotal || {};
    const grandTotal = data.grandTotal || {};

    // Yearly Totals
    this.yearlyPurchaseExpense = parseFloat(purchaseSubtotal.total) || 0;
    this.yearlyDirectExpense = parseFloat(directSubtotal.total) || 0;
    this.yearlyIndirectExpense = parseFloat(indirectSubtotal.total) || 0;
    this.yearlyTotalExpenditure = parseFloat(grandTotal.total) || 0;

    // Active Month Target (1-12)
    let activeMonth = this.getCurrentMonthNumber();
    if (this.selectedMonth && this.selectedMonth !== 'All') {
      const parsed = parseInt(this.selectedMonth, 10);
      if (!isNaN(parsed) && parsed >= 1 && parsed <= 12) {
        activeMonth = parsed;
      }
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const activeMonthName = monthNames[activeMonth - 1].toLowerCase();

    // Find the corresponding column in monthColumns
    const matchedCol = monthColumns.find((c: any) => {
      const label = (c.label || '').toLowerCase();
      const key = (c.key || '').toLowerCase();
      return label.startsWith(activeMonthName) || key.startsWith(activeMonthName);
    });

    const colKey = matchedCol ? matchedCol.key : null;

    if (colKey) {
      this.monthlyPurchaseExpense = parseFloat(purchaseSubtotal[colKey]) || 0;
      this.monthlyDirectExpense = parseFloat(directSubtotal[colKey]) || 0;
      this.monthlyIndirectExpense = parseFloat(indirectSubtotal[colKey]) || 0;
      this.monthlyTotalExpenditure = parseFloat(grandTotal[colKey]) || 0;
    } else {
      this.monthlyPurchaseExpense = 0;
      this.monthlyDirectExpense = 0;
      this.monthlyIndirectExpense = 0;
      this.monthlyTotalExpenditure = 0;
    }

    // Update sales cards amount for display
    const purchaseCard = this.sales.find((s: any) => s.type === 'purchase');
    if (purchaseCard) purchaseCard.amount = this.yearlyPurchaseExpense.toFixed(2);

    const expenseCard = this.sales.find((s: any) => s.type === 'expense');
    if (expenseCard) expenseCard.amount = this.yearlyIndirectExpense.toFixed(2);
  }

  resetExpenditureMetrics(): void {
    this.yearlyPurchaseExpense = 0;
    this.monthlyPurchaseExpense = 0;
    this.yearlyIndirectExpense = 0;
    this.monthlyIndirectExpense = 0;
    this.yearlyDirectExpense = 0;
    this.monthlyDirectExpense = 0;
    this.yearlyTotalExpenditure = 0;
    this.monthlyTotalExpenditure = 0;
  }

  getPurchaseDirectRatio(period: 'yearly' | 'monthly'): number {
    const p = period === 'yearly' ? this.yearlyPurchaseExpense : this.monthlyPurchaseExpense;
    const d = period === 'yearly' ? this.yearlyDirectExpense : this.monthlyDirectExpense;
    const total = p + d;
    if (total <= 0) return 0;
    return Math.min(100, Math.round((p / total) * 100));
  }

  getPurchaseIndirectRatio(period: 'yearly' | 'monthly'): number {
    const p = period === 'yearly' ? this.yearlyPurchaseExpense : this.monthlyPurchaseExpense;
    const i = period === 'yearly' ? this.yearlyIndirectExpense : this.monthlyIndirectExpense;
    const total = p + i;
    if (total <= 0) return 0;
    return Math.min(100, Math.round((p / total) * 100));
  }

  getIndirectExpenseShare(period: 'yearly' | 'monthly'): string {
    const i = period === 'yearly' ? this.yearlyIndirectExpense : this.monthlyIndirectExpense;
    const total = period === 'yearly' ? this.yearlyTotalExpenditure : this.monthlyTotalExpenditure;
    if (total <= 0) return i > 0 ? '100%' : '0%';
    const pct = (i / total) * 100;
    return `${pct.toFixed(1)}%`;
  }

  getIndirectShareNumeric(period: 'yearly' | 'monthly'): number {
    const shareStr = this.getIndirectExpenseShare(period);
    const parsed = parseFloat(shareStr);
    return isNaN(parsed) ? 0 : Math.min(100, Math.max(0, parsed));
  }

  getDirectExpenseShare(period: 'yearly' | 'monthly'): string {
    const d = period === 'yearly' ? this.yearlyDirectExpense : this.monthlyDirectExpense;
    const total = period === 'yearly' ? this.yearlyTotalExpenditure : this.monthlyTotalExpenditure;
    if (total <= 0) return d > 0 ? '100%' : '0%';
    const pct = (d / total) * 100;
    return `${pct.toFixed(1)}%`;
  }

  initializeDropdownValues() {
    const currentYear = new Date().getFullYear();
    this.years = Array.from({ length: 10 }, (_, i) => currentYear - i);
    if (!this.selectedYear && this.years.length > 0) {
      this.selectedYear = this.years[0];
    }

    this.months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
  }

  // Custom Dropdown States
  isYearDropdownOpen = false;
  isMonthDropdownOpen = false;
  isProjectDropdownOpen = false;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.custom-filter-dropdown')) {
      this.closeAllDropdowns();
    }
  }

  toggleYearDropdown(event?: Event) {
    if (event) event.stopPropagation();
    this.isYearDropdownOpen = !this.isYearDropdownOpen;
    this.isMonthDropdownOpen = false;
    this.isProjectDropdownOpen = false;
  }

  toggleMonthDropdown(event?: Event) {
    if (event) event.stopPropagation();
    this.isMonthDropdownOpen = !this.isMonthDropdownOpen;
    this.isYearDropdownOpen = false;
    this.isProjectDropdownOpen = false;
  }

  toggleProjectDropdown(event?: Event) {
    if (event) event.stopPropagation();
    this.isProjectDropdownOpen = !this.isProjectDropdownOpen;
    this.isYearDropdownOpen = false;
    this.isMonthDropdownOpen = false;
  }

  closeAllDropdowns() {
    this.isYearDropdownOpen = false;
    this.isMonthDropdownOpen = false;
    this.isProjectDropdownOpen = false;
  }

  // selectYear(year: number, event?: Event) {
  //   if (event) event.stopPropagation();
  //   this.selectedYear = year;
  //   this.isYearDropdownOpen = false;
  //   this.triggerApi();
  //   this.loadTargetAndAchievementData();
  //   this.loadExpenditureConsolidateData();
  // }

  selectYear(year: number, event?: Event) {
    if (event) event.stopPropagation();

    this.selectedYear = year;
    this.isYearDropdownOpen = false;
    this.triggerApi();
  }

  selectMonth(monthId: any, event?: Event) {
    if (event) event.stopPropagation();
    this.selectedMonth = String(monthId);
    this.isMonthDropdownOpen = false;
    this.triggerApi();
    this.updateMonthlyMetrics();
  }

  selectProject(projectId: any, event?: Event) {
    if (event) event.stopPropagation();
    this.selectedProjectCode = String(projectId);
    this.isProjectDropdownOpen = false;
    this.triggerApi();
  }

  getSelectedMonthName(): string {
    if (!this.selectedMonth || this.selectedMonth === 'All') return 'All Months';
    const found = this.monthList.find((m: any) => String(m.id) === String(this.selectedMonth));
    return found ? found.name : 'All Months';
  }

  getSelectedProjectName(): string {
    if (!this.selectedProjectCode || this.selectedProjectCode === 'All') return 'All Projects';
    const found = this.projects.find((p: any) => String(p.id) === String(this.selectedProjectCode));
    return found ? found.name : 'All Projects';
  }

  isMonthSelected(id: any): boolean {
    return String(this.selectedMonth) === String(id);
  }

  isProjectSelected(id: any): boolean {
    return String(this.selectedProjectCode) === String(id);
  }

  projectSearchTerm: string = '';

  get filteredProjects(): Project[] {
    if (!this.projects || this.projects.length === 0) return [];
    if (!this.projectSearchTerm || !this.projectSearchTerm.trim()) return this.projects;
    const term = this.projectSearchTerm.trim().toLowerCase();
    return this.projects.filter((p: Project) =>
      (p.name && p.name.toLowerCase().includes(term)) ||
      (p.code && p.code.toLowerCase().includes(term))
    );
  }

  // onYearChange(event: Event) {
  //   this.selectedYear = +((event.target as HTMLSelectElement).value);
  //   console.log('Selected Year:', this.selectedYear);
  //   this.triggerApi();
  //   this.loadTargetAndAchievementData();
  // }

  onYearChange(event: Event) {
  this.selectedYear = +((event.target as HTMLSelectElement).value);
  console.log('Selected Year:', this.selectedYear);
  this.triggerApi();
}

  onMonthChange(event: Event) {
    this.selectedMonth = (event.target as HTMLSelectElement).value;
    console.log('Selected Month:', this.selectedMonth);
    this.triggerApi();
    this.updateMonthlyMetrics();
  }

  onProjectChange(event: Event) {
    const selectedProjectId = (event.target as HTMLSelectElement).value;
    this.selectedProjectCode = selectedProjectId;
    console.log('Selected Project ID:', this.selectedProjectCode);
    this.triggerApi();
  }


  sales = [
    {
      type: 'enquiry',
      title: 'Sales Enquiry Overview',
      icon: 'icon-help-circle',
      amount: '0',
      percentage: '',
      progress: '',
      class: 'overview-card-clean',
      design: 'col-12 col-lg-6',
    },
    {
      type: 'quotation',
      title: 'Sales Quotation Overview',
      icon: 'icon-file-text',
      amount: '0',
      percentage: '',
      progress: '',
      class: 'overview-card-clean',
      design: 'col-12 col-lg-6',
    },
    {
      type: 'order',
      title: 'Sales Order Overview',
      icon: 'icon-check-circle',
      amount: '0',
      percentage: '',
      progress: '',
      class: 'overview-card-clean',
      design: 'col-12 col-lg-6',
    },
    {
      type: 'sales',
      title: 'Sales Overview',
      icon: 'icon-target',
      amount: '0',
      percentage: '36%',
      progress: 2,
      class: 'overview-card-clean',
      design: 'col-12 col-lg-6',
    },
    {
      type: 'purchase',
      title: 'Purchase Expense Overview',
      icon: 'icon-shopping-cart',
      amount: '0',
      percentage: '67%',
      progress: '',
      class: 'overview-card-clean',
      design: 'col-12 col-lg-6',
    },
    {
      type: 'expense',
      title: 'Indirect Expense Overview',
      icon: 'icon-pie-chart',
      amount: '0',
      percentage: '80%',
      progress: 3,
      class: 'overview-card-clean',
      design: 'col-12 col-lg-6',
    },
  ];

  card = [
    {
      design: 'border-bottom',
      number: '235',
      text: 'Total Customer',
      icon: 'icon-users text-c-green',
    },
    {
      number: '26',
      text: 'TOTAL LOCATIONS',
      icon: 'icon-map-pin text-c-blue',
    },
  ];

  social_card = [
    {
      design: 'col-md-12',
      icon: 'fab fa-facebook-f text-primary',
      amount: '12,281',
      percentage: '+7.2%',
      color: 'text-c-green',
      target: '35,098',
      progress: 60,
      duration: '3,539',
      progress2: 45,
    },
    {
      design: 'col-md-6',
      icon: 'fab fa-twitter text-c-blue',
      amount: '11,200',
      percentage: '+6.2%',
      color: 'text-c-purple',
      target: '34,185',
      progress: 40,
      duration: '4,567',
      progress2: 70,
    },
    {
      design: 'col-md-6',
      icon: 'fab fa-google-plus-g text-c-red',
      amount: '10,500',
      percentage: '+5.9%',
      color: 'text-c-blue',
      target: '25,998',
      progress: 80,
      duration: '7,753',
      progress2: 50,
    },
  ];

  progressing = [
    {
      number: '5',
      amount: '384',
      progress: 70,
    },
    {
      number: '4',
      amount: '145',
      progress: 35,
    },
    {
      number: '3',
      amount: '24',
      progress: 25,
    },
    {
      number: '2',
      amount: '1',
      progress: 10,
    },
    {
      number: '1',
      amount: '0',
      progress: 0,
    },
  ];

  tables = [
    {
      src: 'assets/images/user/avatar-1.jpg',
      title: 'Isabella Christensen',
      text: 'Lorem Ipsum is simply dummy',
      time: '11 MAY 12:56',
      color: 'text-c-green',
    },
    {
      src: 'assets/images/user/avatar-2.jpg',
      title: 'Ida Jorgensen',
      text: 'Lorem Ipsum is simply',
      time: '11 MAY 10:35',
      color: 'text-c-red',
    },
    {
      src: 'assets/images/user/avatar-3.jpg',
      title: 'Mathilda Andersen',
      text: 'Lorem Ipsum is simply dummy',
      time: '9 MAY 17:38',
      color: 'text-c-green',
    },
    {
      src: 'assets/images/user/avatar-1.jpg',
      title: 'Karla Soreness',
      text: 'Lorem Ipsum is simply',
      time: '19 MAY 12:56',
      color: 'text-c-red',
    },
    {
      src: 'assets/images/user/avatar-2.jpg',
      title: 'Albert Andersen',
      text: 'Lorem Ipsum is',
      time: '21 July 12:56',
      color: 'text-c-green',
    },
  ];

  redirect() {
    this.router.navigate(['/items']);
  }

  // Interactive animation and 3D Flip Card State for individual sub-boxes
  flippedStatCards: { [key: string]: boolean } = {};

  isStatCardFlipped(cardId: string): boolean {
    return !!this.flippedStatCards[cardId];
  }

  toggleStatCardFlip(event: MouseEvent, cardId: string): void {
    event.stopPropagation();
    this.flippedStatCards[cardId] = !this.flippedStatCards[cardId];
  }

  getAverageTicket(val: any, count: any): string {
    const numVal = Number(val);
    const numCount = Number(count);
    if (!numCount || numCount <= 0 || !numVal || isNaN(numVal)) return '₹0';
    const avg = Math.round(numVal / numCount);
    return this.formatCurrency(avg);
  }

  getShareRatio(part: any, total: any): string {
    const numPart = Number(part);
    const numTotal = Number(total);
    if (!numTotal || numTotal <= 0 || !numPart || isNaN(numPart)) return '0.0';
    return ((numPart / numTotal) * 100).toFixed(1);
  }

  getDifference(val1: any, val2: any): string {
    const diff = Math.round((Number(val1) || 0) - (Number(val2) || 0));
    const prefix = diff > 0 ? '+₹' : (diff < 0 ? '-₹' : '₹');
    return prefix + Math.abs(diff).toLocaleString('en-IN');
  }

  onStatCardClick(event: MouseEvent): void {
    event.stopPropagation();
    const target = event.currentTarget as HTMLElement;
    if (target) {
      target.classList.remove('stat-card-clicked');
      void target.offsetWidth; // Force reflow to re-trigger CSS keyframe animation
      target.classList.add('stat-card-clicked');
      setTimeout(() => {
        target.classList.remove('stat-card-clicked');
      }, 600);
    }
  }

  openCardByType(cardType: string, initialTab: 'analytics' | 'records' = 'records'): void {
    const sale = this.sales.find((s: any) => s.type === cardType) || { type: cardType, title: cardType };
    this.openCardDetailModal(sale, initialTab);
  }

  get purchaseExpenseSharePct(): number {
    const total = (this.yearlyPurchaseExpense || 0) + (this.yearlyDirectExpense || 0) + (this.yearlyIndirectExpense || 0);
    if (total <= 0) return 0;
    return Math.min(100, Math.round(((this.yearlyPurchaseExpense || 0) / total) * 100));
  }

  get directExpenseSharePct(): number {
    const total = (this.yearlyPurchaseExpense || 0) + (this.yearlyDirectExpense || 0) + (this.yearlyIndirectExpense || 0);
    if (total <= 0) return 0;
    return Math.min(100, Math.round(((this.yearlyDirectExpense || 0) / total) * 100));
  }

  get indirectExpenseSharePct(): number {
    const total = (this.yearlyPurchaseExpense || 0) + (this.yearlyDirectExpense || 0) + (this.yearlyIndirectExpense || 0);
    if (total <= 0) return 0;
    const rem = 100 - this.purchaseExpenseSharePct - this.directExpenseSharePct;
    return Math.max(0, Math.min(100, rem));
  }

  // Card Detail Modal Methods
  openCardDetailModal(sale: any, initialTab: 'analytics' | 'records' = 'analytics') {
    if (!this.canViewCardDetails(sale?.type)) return;
    this.selectedCardDetail = sale;
    this.activeModalTab = initialTab;
    this.modalSearchTerm = '';
    this.modalStatusFilter = 'All';
    this.modalPage = 1;
    this.isDetailModalOpen = true;
    this.fetchCardDetailRecords(sale.type);
  }

  closeCardDetailModal() {
    this.isDetailModalOpen = false;
    this.selectedCardDetail = null;
    this.modalRecords = [];
    this.modalRecordsLoading = false;
  }

  setModalTab(tab: 'analytics' | 'records') {
    this.activeModalTab = tab;
  }

  fetchCardDetailRecords(cardType: string) {
    this.modalRecordsLoading = true;
    const payload = {
      cardType,
      year: this.selectedYear,
      month: this.selectedMonth,
      projectCode: this.selectedProjectCode,
      userId: this.currentUserId
    };

    this.apiService.post('dashboardCardDetails', payload).subscribe({
      next: (response: any) => {
        this.modalRecords = response?.data || [];
        this.modalRecordsLoading = false;
      },
      error: (err: any) => {
        console.error('Failed to load card records:', err);
        this.modalRecords = [];
        this.modalRecordsLoading = false;
      }
    });
  }

  get filteredModalRecords(): any[] {
    let list = this.modalRecords || [];

    if (this.modalStatusFilter !== 'All') {
      list = list.filter(r => r.status === this.modalStatusFilter);
    }

    if (this.modalSearchTerm && this.modalSearchTerm.trim()) {
      const q = this.modalSearchTerm.toLowerCase().trim();
      list = list.filter(r =>
        (r.doc_no && r.doc_no.toLowerCase().includes(q)) ||
        (r.customer_code && r.customer_code.toLowerCase().includes(q)) ||
        (r.customer_name && r.customer_name.toLowerCase().includes(q)) ||
        (r.party_name && r.party_name.toLowerCase().includes(q)) ||
        (r.executive_name && r.executive_name.toLowerCase().includes(q)) ||
        (r.status && r.status.toLowerCase().includes(q))
      );
    }

    return list;
  }

  getModalDocNoHeader(): string {
    if (!this.selectedCardDetail) return 'Document No';
    switch (this.selectedCardDetail.type) {
      case 'enquiry': return 'Enquiry No';
      case 'quotation': return 'Quotation No';
      case 'order': return 'Order No';
      case 'sales': return 'Invoice No';
      case 'purchase': return 'Invoice No';
      case 'expense': return 'Journal / Voucher No';
      default: return 'Document No';
    }
  }

  getModalPartyCodeHeader(): string {
    if (!this.selectedCardDetail) return 'Customer Code';
    switch (this.selectedCardDetail.type) {
      case 'purchase': return 'Vendor Code';
      case 'expense': return 'GL Account Code';
      default: return 'Customer Code';
    }
  }

  getModalPartyNameHeader(): string {
    if (!this.selectedCardDetail) return 'Customer Name';
    switch (this.selectedCardDetail.type) {
      case 'purchase': return 'Vendor Name';
      case 'expense': return 'GL Account / Description';
      default: return 'Customer Name';
    }
  }

  hasExecutiveColumn(): boolean {
    if (!this.selectedCardDetail) return false;
    return this.selectedCardDetail.type !== 'purchase' && this.selectedCardDetail.type !== 'expense';
  }

  get modalRangeStart(): number {
    if (!this.paginatedModalRecords.length) { return 0; }
    return (Number(this.modalPage || 1) - 1) * Number(this.modalPageSize || 0) + 1;
  }

  get modalRangeEnd(): number {
    if (!this.paginatedModalRecords.length) { return 0; }
    return this.modalRangeStart + this.paginatedModalRecords.length - 1;
  }

  onModalPageSizeChange(event?: any) {
    if (event?.target?.value) {
      this.modalPageSize = Number(event.target.value);
    }
    this.modalPage = 1;
  }

  get paginatedModalRecords(): any[] {
    if (this.modalPage > this.totalModalPages) {
      this.modalPage = this.totalModalPages;
    }
    const start = (this.modalPage - 1) * this.modalPageSize;
    return this.filteredModalRecords.slice(start, start + this.modalPageSize);
  }

  get totalModalPages(): number {
    return Math.ceil(this.filteredModalRecords.length / this.modalPageSize) || 1;
  }

  firstModalPage() {
    this.modalPage = 1;
  }

  prevModalPage() {
    if (this.modalPage > 1) {
      this.modalPage--;
    }
  }

  nextModalPage() {
    if (this.modalPage < this.totalModalPages) {
      this.modalPage++;
    }
  }

  lastModalPage() {
    this.modalPage = this.totalModalPages;
  }

  setModalPage(p: number) {
    this.modalPage = p;
  }

  async navigateToModule(route: string) {
    const title = this.getModalTabTitle();
    this.closeCardDetailModal();

    const viewMode = this.tabService.getUserMenuView();
    const slashKey = route.startsWith('/') ? route : '/' + route;
    const cleanKey = route.startsWith('/') ? route.substring(1) : route;

    if (viewMode === 'tabview') {
      try {
        const { RouteResolverService } = await import('src/app/_services/route-resolver.service');
        const resolver = this.injector.get(RouteResolverService);

        let component = await resolver.getComponentFromRoute(cleanKey);
        if (!component) {
          component = await resolver.getComponentFromRoute(slashKey);
        }

        if (!component) {
          switch (this.selectedCardDetail?.type) {
            case 'enquiry': {
              const { EnquiryComponent } = await import('../../sales/enquiry/enquiry.component');
              component = EnquiryComponent;
              break;
            }
            case 'quotation': {
              const { QuotationComponent } = await import('../../sales/quotation/quotation.component');
              component = QuotationComponent;
              break;
            }
            case 'order': {
              const { OrdersComponent } = await import('../../sales/orders/orders.component');
              component = OrdersComponent;
              break;
            }
            case 'sales': {
              const { EmployeeMonthlySalesReportComponent } = await import('../../reports/employee-monthly-sales-report/employee-monthly-sales-report.component');
              component = EmployeeMonthlySalesReportComponent;
              break;
            }
            case 'purchase': {
              const { ExpenditureConsolidateReportComponent } = await import('../../reports/expenditure-consolidate-report/expenditure-consolidate-report.component');
              component = ExpenditureConsolidateReportComponent;
              break;
            }
            case 'expense': {
              const { ExpenditureConsolidateReportComponent } = await import('../../reports/expenditure-consolidate-report/expenditure-consolidate-report.component');
              component = ExpenditureConsolidateReportComponent;
              break;
            }
          }
        }

        if (component) {
          this.tabService.addTabToDynamicTabs(title, component, slashKey);
          return;
        }
      } catch (err) {
        console.error('Error navigating in dynamic tabview:', err);
      }
    }

    this.router.navigateByUrl(slashKey);
  }

  getModalModuleRoute(): string {
    if (!this.selectedCardDetail) return '';
    switch (this.selectedCardDetail.type) {
      case 'enquiry': return 'sales/enquiry';
      case 'quotation': return 'sales/quotation';
      case 'order': return 'sales/orders';
      case 'sales': return 'reports/employee-monthly-sales-report';
      case 'purchase': return 'reports/expenditure-consolidate-report';
      case 'expense': return 'reports/expenditure-consolidate-report';
      default: return '';
    }
  }

  getModalTabTitle(): string {
    if (!this.selectedCardDetail) return '';
    switch (this.selectedCardDetail.type) {
      case 'enquiry': return 'Sales Enquiry';
      case 'quotation': return 'Sales Quotation';
      case 'order': return 'Sales Orders';
      case 'sales': return 'Employee Monthly Sales Report';
      case 'purchase': return 'Expenditure Consolidate Report';
      case 'expense': return 'Expenditure Consolidate Report';
      default: return this.selectedCardDetail.title || '';
    }
  }

  getYearlyRatioPercentage(): number {
    if (!this.selectedCardDetail) return 0;
    const type = this.selectedCardDetail.type;
    if (type === 'enquiry') {
      return this.yearlyTotalEnquiryCount ? Math.min(100, Math.round((this.yearlyClosedEnquiryCount / this.yearlyTotalEnquiryCount) * 100)) : 0;
    }
    if (type === 'quotation') {
      return this.yearlyTotalQuotationCount ? Math.min(100, Math.round((this.yearlyClosedQuotationCount / this.yearlyTotalQuotationCount) * 100)) : 0;
    }
    if (type === 'order') {
      return this.yearlyTotalOrderCount ? Math.min(100, Math.round((this.yearlyClosedOrderCount / this.yearlyTotalOrderCount) * 100)) : 0;
    }
    if (type === 'sales') {
      return this.yearlyTotalTarget ? Math.min(100, Math.round((this.yearlyTargetAchieved / this.yearlyTotalTarget) * 100)) : 0;
    }
    return 100;
  }

  getMonthlyRatioPercentage(): number {
    if (!this.selectedCardDetail) return 0;
    const type = this.selectedCardDetail.type;
    if (type === 'enquiry') {
      return this.monthlyTotalEnquiryCount ? Math.min(100, Math.round((this.monthlyClosedEnquiryCount / this.monthlyTotalEnquiryCount) * 100)) : 0;
    }
    if (type === 'quotation') {
      return this.monthlyTotalQuotationCount ? Math.min(100, Math.round((this.monthlyClosedQuotationCount / this.monthlyTotalQuotationCount) * 100)) : 0;
    }
    if (type === 'order') {
      return this.monthlyTotalOrderCount ? Math.min(100, Math.round((this.monthlyClosedOrderCount / this.monthlyTotalOrderCount) * 100)) : 0;
    }
    if (type === 'sales') {
      return this.currentMonthTarget ? Math.min(100, Math.round((this.currentMonthAchieved / this.currentMonthTarget) * 100)) : 0;
    }
    return 100;
  }

  // =========================================================================
  // Executive Overview Cards - Front-face Detailed Performance Helpers
  // =========================================================================
  getEnquiryRatio(period: 'yearly' | 'monthly'): number {
    if (period === 'yearly') {
      return this.yearlyTotalEnquiryCount ? Math.min(100, Math.round((this.yearlyClosedEnquiryCount / this.yearlyTotalEnquiryCount) * 100)) : 0;
    }
    return this.monthlyTotalEnquiryCount ? Math.min(100, Math.round((this.monthlyClosedEnquiryCount / this.monthlyTotalEnquiryCount) * 100)) : 0;
  }

  getEnquiryPendingCount(period: 'yearly' | 'monthly'): number {
    return period === 'yearly'
      ? Math.max(0, this.yearlyTotalEnquiryCount - this.yearlyClosedEnquiryCount)
      : Math.max(0, this.monthlyTotalEnquiryCount - this.monthlyClosedEnquiryCount);
  }

  getQuotationRatio(period: 'yearly' | 'monthly'): number {
    if (period === 'yearly') {
      return this.yearlyTotalQuotationCount ? Math.min(100, Math.round((this.yearlyClosedQuotationCount / this.yearlyTotalQuotationCount) * 100)) : 0;
    }
    return this.monthlyTotalQuotationCount ? Math.min(100, Math.round((this.monthlyClosedQuotationCount / this.monthlyTotalQuotationCount) * 100)) : 0;
  }

  getQuotationPendingCount(period: 'yearly' | 'monthly'): number {
    return period === 'yearly'
      ? Math.max(0, this.yearlyTotalQuotationCount - this.yearlyClosedQuotationCount)
      : Math.max(0, this.monthlyTotalQuotationCount - this.monthlyClosedQuotationCount);
  }

  getOrderRatio(period: 'yearly' | 'monthly'): number {
    if (period === 'yearly') {
      return this.yearlyTotalOrderCount ? Math.min(100, Math.round((this.yearlyClosedOrderCount / this.yearlyTotalOrderCount) * 100)) : 0;
    }
    return this.monthlyTotalOrderCount ? Math.min(100, Math.round((this.monthlyClosedOrderCount / this.monthlyTotalOrderCount) * 100)) : 0;
  }

  getOrderPendingCount(period: 'yearly' | 'monthly'): number {
    return period === 'yearly'
      ? Math.max(0, this.yearlyTotalOrderCount - this.yearlyClosedOrderCount)
      : Math.max(0, this.monthlyTotalOrderCount - this.monthlyClosedOrderCount);
  }

  getSalesRatio(period: 'yearly' | 'monthly'): number {
    if (period === 'yearly') {
      return this.yearlyTotalTarget ? Math.min(100, Math.round((this.yearlyTargetAchieved / this.yearlyTotalTarget) * 100)) : 0;
    }
    return this.currentMonthTarget ? Math.min(100, Math.round((this.currentMonthAchieved / this.currentMonthTarget) * 100)) : 0;
  }

  getSalesPendingAmount(period: 'yearly' | 'monthly'): number {
    return period === 'yearly'
      ? Math.max(0, this.yearlyTotalTarget - this.yearlyTargetAchieved)
      : Math.max(0, this.currentMonthTarget - this.currentMonthAchieved);
  }

  getPurchaseMonthlyShare(): number {
    return this.yearlyNetPurchase ? Math.min(100, Math.round((this.monthlyNetPurchase / this.yearlyNetPurchase) * 100)) : 0;
  }

  getPurchaseAvgPerInvoice(period: 'yearly' | 'monthly'): number {
    if (period === 'yearly') {
      return this.yearlyInvoiceCount ? (this.yearlyNetPurchase / this.yearlyInvoiceCount) : 0;
    }
    return this.monthlyInvoiceCount ? (this.monthlyNetPurchase / this.monthlyInvoiceCount) : 0;
  }

  getExpenseTotal(period: 'yearly' | 'monthly'): number {
    if (period === 'yearly') {
      return (Number(this.yearlyMaterialExpense) || 0) + (Number(this.yearlyJobcardCost) || 0);
    }
    return (Number(this.monthlyMaterialExpense) || 0) + (Number(this.monthlyJobcardCost) || 0);
  }

  getExpenseMaterialRatio(period: 'yearly' | 'monthly'): number {
    const total = this.getExpenseTotal(period);
    if (!total) return 0;
    const material = period === 'yearly' ? (Number(this.yearlyMaterialExpense) || 0) : (Number(this.monthlyMaterialExpense) || 0);
    return Math.min(100, Math.round((material / total) * 100));
  }

  formatCompact(val: any): string {
    if (val === null || val === undefined || isNaN(Number(val))) {
      return '0';
    }
    const n = Number(val);
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';

    if (abs >= 1000000000) {
      return sign + (abs / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B';
    }
    if (abs >= 1000000) {
      const dec = abs < 10000000 ? 2 : 1;
      return sign + (abs / 1000000).toFixed(dec).replace(/\.?0+$/, '') + 'M';
    }
    if (abs >= 10000) {
      return sign + (abs / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    }
    if (abs >= 1000) {
      return sign + Math.round(abs).toLocaleString('en-US');
    }
    return sign + (abs % 1 === 0 ? abs.toString() : abs.toFixed(2).replace(/\.?0+$/, ''));
  }

  formatCompactDiff(val1: any, val2: any): string {
    const diff = (Number(val1) || 0) - (Number(val2) || 0);
    const prefix = diff > 0 ? '+' : (diff < 0 ? '-' : '');
    return prefix + this.formatCompact(Math.abs(diff));
  }

  getAverageTicketNumber(val: any, count: any): number {
    const num = Number(val) || 0;
    const cnt = Number(count) || 0;
    return cnt > 0 ? num / cnt : 0;
  }
}
