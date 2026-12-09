import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class MasterdataService {
  selectedYear: number | null = null;

  private dataListSubject = new BehaviorSubject<any[]>([]);
  private bpListSubject: any = new BehaviorSubject<any[]>([]);
  private userListSubject: any = new BehaviorSubject<any[]>([]);
  private departmentListSubject: any = new BehaviorSubject<any[]>([]);
  private employeeTypeListSubject: any = new BehaviorSubject<any[]>([]);
  private branchListSubject: any = new BehaviorSubject<any[]>([]);
  private incotermListSubject: any = new BehaviorSubject<any[]>([]);
  private PurchaseReasonListSubject: any = new BehaviorSubject<any[]>([]);
  private shippingListSubject: any = new BehaviorSubject<any[]>([]);
  private taxgroupListSubject: any = new BehaviorSubject<any[]>([]);
  private docnumListSubject: any = new BehaviorSubject<any[]>([]);
  private countryListSubject: any = new BehaviorSubject<any[]>([]);
  private manufactureListSubject: any = new BehaviorSubject<any[]>([]);
  private positionsListSubject: any = new BehaviorSubject<any[]>([]);
  private termreasonListSubject: any = new BehaviorSubject<any[]>([]);
  private costcenterListSubject: any = new BehaviorSubject<any[]>([]);
  private projectListSubject: any = new BehaviorSubject<any[]>([]);
  private industryListSubject: any = new BehaviorSubject<any[]>([]);
  private currencyListSubject: any = new BehaviorSubject<any[]>([]);
  private exchangerateListSubject: any = new BehaviorSubject<any[]>([]);
  private bankListSubject: any = new BehaviorSubject<any[]>([]);
  private accounttypeListSubject: any = new BehaviorSubject<any[]>([]);
  private techSpecListSubject: any = new BehaviorSubject<any[]>([]);
  private uomListSubject: any = new BehaviorSubject<any[]>([]);
  private activityListSubject: any = new BehaviorSubject<any[]>([]);
  private vcategoryListSubject: any = new BehaviorSubject<any[]>([]);
  private checklistListSubject: any = new BehaviorSubject<any[]>([]);
  private vehicleListSubject: any = new BehaviorSubject<any[]>([]);
  private machineListSubject: any = new BehaviorSubject<any[]>([]);
  private itemsListSubject: any = new BehaviorSubject<any[]>([]);
  private shiftListSubject: any = new BehaviorSubject<any[]>([]);
  private reasonListSubject: any = new BehaviorSubject<any[]>([]);
  private LabourhourDataListSubject: any = new BehaviorSubject<any[]>([]);
  private equipmentdataListSubject: any = new BehaviorSubject<any[]>([]);
  private preturnListSubject: any = new BehaviorSubject<any[]>([]);
  private pinvoiceListSubject: any = new BehaviorSubject<any[]>([]);
  private pindentListSubject: any = new BehaviorSubject<any[]>([]);
  private pcomparequoteListSubject: any = new BehaviorSubject<any[]>([]);
  private pcreditListSubject: any = new BehaviorSubject<any[]>([]);
  private penquiryListSubject: any = new BehaviorSubject<any[]>([]);
  private precepitListSubject: any = new BehaviorSubject<any[]>([]);
  private porderListSubject: any = new BehaviorSubject<any[]>([]);
  private pquoteListSubject: any = new BehaviorSubject<any[]>([]);
  private prequestListSubject: any = new BehaviorSubject<any[]>([]);

  private senquiryListSubject: any = new BehaviorSubject<any[]>([]);
  private squotationListSubject: any = new BehaviorSubject<any[]>([]);
  private sorderListSubject: any = new BehaviorSubject<any[]>([]);

  private sdeliveryListSubject: any = new BehaviorSubject<any[]>([]);
  private sqouteListSubject: any = new BehaviorSubject<any[]>([]);
  private sinvoiceListSubject: any = new BehaviorSubject<any[]>([]);
  private screditListSubject: any = new BehaviorSubject<any[]>([]);
  private sreturnListSubject: any = new BehaviorSubject<any[]>([]);
  private screditmemoListSubject: any = new BehaviorSubject<any[]>([]);
  private sretutnListSubject: any = new BehaviorSubject<any[]>([]);
  private uomconvertListSubject: any = new BehaviorSubject<any[]>([]);
  private operationDataListSubject: any = new BehaviorSubject<any[]>([]);
  private workOrderDataListSubject: any = new BehaviorSubject<any[]>([]);
  private JobworkOrderDataListSubject: any = new BehaviorSubject<any[]>([]);
  private productionIndentDataListSubject: any = new BehaviorSubject<any[]>([]);
  private dataCCcategoryListSubject: any = new BehaviorSubject<any[]>([]);
  private jwmrdListSubject: any = new BehaviorSubject<any[]>([]);
private MaterialRecepitListSubject: any = new BehaviorSubject<any[]>([]);
  private jwodListSubject: any = new BehaviorSubject<any[]>([]);

  private jwddListSubject: any = new BehaviorSubject<any[]>([]);

  private incomingpayListSubject: any = new BehaviorSubject<any[]>([]);
  private outgoingpayListSubject: any = new BehaviorSubject<any[]>([]);
  private paymentChkListSubject: any = new BehaviorSubject<any[]>([]);
  private padvanceListSubject: any = new BehaviorSubject<any[]>([]);
  private salesadvanceListSubject: any = new BehaviorSubject<any[]>([]);
  private compRoutListSubject: any = new BehaviorSubject<any[]>([]);
  private glaccountDetermination: any = new BehaviorSubject<any[]>([]);
  private costprofitcenterListSubject: any = new BehaviorSubject<any[]>([]);
private dataMIListSubject: any = new BehaviorSubject<any[]>([]);
  private distributeruleListSubject: any = new BehaviorSubject<any[]>([]);
  private leaveAppListSubject: any = new BehaviorSubject<any[]>([]);
  private bpgroupListSubject: any = new BehaviorSubject<any[]>([]);
  private LandCostDataListSubject: any = new BehaviorSubject<any[]>([]);

  private sourceDataListSubject: any = new BehaviorSubject<any[]>([]);

  private hsnCodeListSubject = new BehaviorSubject<any[]>([]);

  private enquiryProductCodeDataList = new BehaviorSubject<any[]>([]);

  private cityDataList = new BehaviorSubject<any[]>([]);

  private reloadItemsSource = new Subject<void>();
  private copyToDeliverySeedSubject: BehaviorSubject<{ sourceOrderId: number; sourceOrderNo: string } | null> =
  new BehaviorSubject<{ sourceOrderId: number; sourceOrderNo: string } | null>(null);
  private copyToInvoiceSeedSubject: BehaviorSubject<{ sourceDeliveryId: number; sourceDeliveryNo: string; data?: any } | null> =
  new BehaviorSubject<{ sourceDeliveryId: number; sourceDeliveryNo: string; data?: any } | null>(null);
  constructor() {}

  reloadItems$ = this.reloadItemsSource.asObservable();

  reloadItemsList() {
    this.reloadItemsSource.next();
  }

  setDataList(dataList: any[]): void {
    this.dataListSubject.next(dataList);
  }

  getDataList(): Observable<any[]> {
    return this.dataListSubject.asObservable();
  }

  setItemsDataList(dataList: any[]): void {
    this.itemsListSubject.next(dataList);
  }

  clearItemsDataList(): void {
    this.itemsListSubject.next([]);
  }

  getItemsDataList(): Observable<any[]> {
    return this.itemsListSubject.asObservable();
  }

  setshiftDataList(dataList: any[]): void {
    this.shiftListSubject.next(dataList);
  }

  getshiftDataList(): Observable<any[]> {
    return this.shiftListSubject.asObservable();
  }

  setreasonDataList(dataList: any[]): void {
    this.reasonListSubject.next(dataList);
  }

  getreasonDataList(): Observable<any[]> {
    return this.reasonListSubject.asObservable();
  }

  setequipmentdataList(dataList: any[]): void {
    this.equipmentdataListSubject.next(dataList);
  }

  getequipmentdataList(): Observable<any[]> {
    return this.equipmentdataListSubject.asObservable();
  }

  setLabourhourDataList(dataList: any[]): void {
    this.LabourhourDataListSubject.next(dataList);
  }
  getLabourhourDataList(): Observable<any[]> {
    return this.LabourhourDataListSubject.asObservable();
  }

  setBPDataList(dataList: any[]): void {
    this.bpListSubject.next(dataList);
  }

  getBPDataList(): Observable<any[]> {
    return this.bpListSubject.asObservable();
  }

  setUserDataList(dataList: any[]): void {
    this.userListSubject.next(dataList);
  }

  getUserDataList(): Observable<any[]> {
    return this.userListSubject.asObservable();
  }

  setDepartmentDataList(dataList: any[]): void {
    this.departmentListSubject.next(dataList);
  }

  setEmployeeTypeDataList(dataList: any[]): void {
    this.employeeTypeListSubject.next(dataList);
  }

  getDepartmentDataList(): Observable<any[]> {
    return this.departmentListSubject.asObservable();
  }
  getEmployeeTypeDataList(): Observable<any[]> {
    return this.employeeTypeListSubject.asObservable();
  }

  setBranchDataList(dataList: any[]): void {
    this.branchListSubject.next(dataList);
  }

  getBranchDataList(): Observable<any[]> {
    return this.branchListSubject.asObservable();
  }
  setIncoTermsDataList(dataList: any[]): void {
    this.incotermListSubject.next(dataList);
  }

  getIncoTermsDataList(): Observable<any[]> {
    return this.incotermListSubject.asObservable();
  }

  setPurchaseReasonDataList(dataList: any[]): void {
    this.PurchaseReasonListSubject.next(dataList);
  }

  getPurchaseReasonDataList(): Observable<any[]> {
    return this.PurchaseReasonListSubject.asObservable();
  }

  setShippingDataList(dataList: any[]): void {
    this.shippingListSubject.next(dataList);
  }

  getShippingDataList(): Observable<any[]> {
    return this.shippingListSubject.asObservable();
  }

  setTaxGroupDataList(dataList: any[]): void {
    this.taxgroupListSubject.next(dataList);
  }

  getTaxGroupDataList(): Observable<any[]> {
    return this.taxgroupListSubject.asObservable();
  }

  setBpGroupDataList(dataList: any[]): void {
    this.bpgroupListSubject.next(dataList);
  }

  getBpGroupDataList(): Observable<any[]> {
    return this.bpgroupListSubject.asObservable();
  }

  setDocNumDataList(dataList: any[]): void {
    this.docnumListSubject.next(dataList);
  }

  getDocNumDataList(): Observable<any[]> {
    return this.docnumListSubject.asObservable();
  }

  setCountryDataList(dataList: any[]): void {
    this.countryListSubject.next(dataList);
  }

  getCountryDataList(): Observable<any[]> {
    return this.countryListSubject.asObservable();
  }

  setManufactureDataList(dataList: any[]): void {
    this.manufactureListSubject.next(dataList);
  }

  getManufactureDataList(): Observable<any[]> {
    return this.manufactureListSubject.asObservable();
  }

  setPositionsDataList(dataList: any[]): void {
    this.positionsListSubject.next(dataList);
  }

  getPositionsDataList(): Observable<any[]> {
    return this.positionsListSubject.asObservable();
  }

  setTermreasonDataList(dataList: any[]): void {
    this.termreasonListSubject.next(dataList);
  }

  getTermreasonDataList(): Observable<any[]> {
    return this.termreasonListSubject.asObservable();
  }

  setCostcenterDataList(dataList: any[]): void {
    this.costcenterListSubject.next(dataList);
  }

  getCostcenterDataList(): Observable<any[]> {
    return this.costcenterListSubject.asObservable();
  }

  setProjectDataList(dataList: any[]): void {
    this.projectListSubject.next(dataList);
  }

  getProjectDataList(): Observable<any[]> {
    return this.projectListSubject.asObservable();
  }

  setIndustryDataList(dataList: any[]): void {
    this.industryListSubject.next(dataList);
  }

  getIndustryDataList(): Observable<any[]> {
    return this.industryListSubject.asObservable();
  }

  setCurrencyDataList(dataList: any[]): void {
    this.currencyListSubject.next(dataList);
  }

  getCurrencyDataList(): Observable<any[]> {
    return this.currencyListSubject.asObservable();
  }

  setExchangerateDataList(dataList: any[]): void {
    this.exchangerateListSubject.next(dataList);
  }

  getExchangerateDataList(): Observable<any[]> {
    return this.exchangerateListSubject.asObservable();
  }

  setBankDataList(dataList: any[]): void {
    this.bankListSubject.next(dataList);
  }

  getBankDataList(): Observable<any[]> {
    return this.bankListSubject.asObservable();
  }

  setAccountTypeDataList(dataList: any[]): void {
    this.accounttypeListSubject.next(dataList);
  }

  getAccountTypeDataList(): Observable<any[]> {
    return this.accounttypeListSubject.asObservable();
  }

  setTechSpecDataList(dataList: any[]): void {
    this.techSpecListSubject.next(dataList);
  }

  getTechSpecDataList(): Observable<any[]> {
    return this.techSpecListSubject.asObservable();
  }

  setUomDataList(dataList: any[]): void {
    this.uomListSubject.next(dataList);
  }

  getUomDataList(): Observable<any[]> {
    return this.uomListSubject.asObservable();
  }

  setActivityDataList(dataList: any[]): void {
    this.activityListSubject.next(dataList);
  }

  getActivityDataList(): Observable<any[]> {
    return this.activityListSubject.asObservable();
  }

  setVCategoryDataList(dataList: any[]): void {
    this.vcategoryListSubject.next(dataList);
  }

  getVCategoryDataList(): Observable<any[]> {
    return this.vcategoryListSubject.asObservable();
  }

  setChecklistDataList(dataList: any[]): void {
    this.checklistListSubject.next(dataList);
  }

  getChecklistDataList(): Observable<any[]> {
    return this.checklistListSubject.asObservable();
  }

  setVehicleDataList(dataList: any[]): void {
    this.vehicleListSubject.next(dataList);
  }

  getVehicleDataList(): Observable<any[]> {
    return this.vehicleListSubject.asObservable();
  }

  setMachineDataList(dataList: any[]): void {
    this.machineListSubject.next(dataList);
  }

  getMachineDataList(): Observable<any[]> {
    return this.machineListSubject.asObservable();
  }

  setPcomparequoteDataList(dataList: any[]): void {
    this.pcomparequoteListSubject.next(dataList);
  }

  getPcomparequoteDataList(): Observable<any[]> {
    return this.pcomparequoteListSubject.asObservable();
  }

  setPcreditDataList(dataList: any[]): void {
    this.pcreditListSubject.next(dataList);
  }

  getPcreditDataList(): Observable<any[]> {
    return this.pcreditListSubject.asObservable();
  }
  setPenquiryDataList(dataList: any[]): void {
    this.penquiryListSubject.next(dataList);
  }

  getPenquiryDataList(): Observable<any[]> {
    return this.penquiryListSubject.asObservable();
  }
  setPrecepitDataList(dataList: any[]): void {
    this.precepitListSubject.next(dataList);
  }

  getPrecepitDataList(): Observable<any[]> {
    return this.precepitListSubject.asObservable();
  }
  setPinvoiveDataList(dataList: any[]): void {
    this.pinvoiceListSubject.next(dataList);
  }

  getPinvoiveDataList(): Observable<any[]> {
    return this.pinvoiceListSubject.asObservable();
  }

  setPindentDataList(dataList: any[]): void {
    this.pindentListSubject.next(dataList);
  }

  getPindentDataList(): Observable<any[]> {
    return this.pindentListSubject.asObservable();
  }
  setPorderDataList(dataList: any[]): void {
    this.porderListSubject.next(dataList);
  }

  getPorderDataList(): Observable<any[]> {
    return this.porderListSubject.asObservable();
  }

  setPquoteDataList(dataList: any[]): void {
    this.pquoteListSubject.next(dataList);
  }

  getPquoteDataList(): Observable<any[]> {
    return this.pquoteListSubject.asObservable();
  }

  setPrequestDataList(dataList: any[]): void {
    this.prequestListSubject.next(dataList);
  }

  getPrequestDataList(): Observable<any[]> {
    return this.prequestListSubject.asObservable();
  }
  setPreturnDataList(dataList: any[]): void {
    this.preturnListSubject.next(dataList);
  }

  getPreturnDataList(): Observable<any[]> {
    return this.preturnListSubject.asObservable();
  }

  setSdeliveryDataList(dataList: any[]): void {
    this.sdeliveryListSubject.next(dataList);
  }

  getSdeliveryDataList(): Observable<any[]> {
    return this.sdeliveryListSubject.asObservable();
  }

  setSquoteDataList(dataList: any[]): void {
    this.sqouteListSubject.next(dataList);
  }

  getSquoteDataList(): Observable<any[]> {
    return this.sqouteListSubject.asObservable();
  }

  setSinvoiceDataList(dataList: any[]): void {
    this.sinvoiceListSubject.next(dataList);
  }

  getSinvpoiceDataList(): Observable<any[]> {
    return this.sinvoiceListSubject.asObservable();
  }
  setScreditDataList(dataList: any[]): void {
    this.screditListSubject.next(dataList);
  }

  getScreditDataList(): Observable<any[]> {
    return this.screditListSubject.asObservable();
  }
  //  setSreturnDataList(dataList: any[]): void {
  //     this.sreturnListSubject.next(dataList);
  //   }

  //   getSreturnDataList(): Observable<any[]> {
  //     return this.sreturnListSubject.asObservable();
  //   }

  setScreditmemoDataList(dataList: any[]): void {
    this.screditmemoListSubject.next(dataList);
  }

  getScreditmemoDataList(): Observable<any[]> {
    return this.screditmemoListSubject.asObservable();
  }

  setSreturnDataList(dataList: any[]): void {
    this.sretutnListSubject.next(dataList);
  }

  getSreturnDataList(): Observable<any[]> {
    return this.sretutnListSubject.asObservable();
  }

  setSenquiryDataList(dataList: any[]): void {
    this.senquiryListSubject.next(dataList);
  }

  getSenquiryDataList(): Observable<any[]> {
    return this.senquiryListSubject.asObservable();
  }
  setSquotationDataList(dataList: any[]): void {
    this.squotationListSubject.next(dataList);
  }

  getSquotationDataList(): Observable<any[]> {
    return this.squotationListSubject.asObservable();
  }

  setSorderDataList(dataList: any[]): void {
    this.sorderListSubject.next(dataList);
  }

  getSorderDataList(): Observable<any[]> {
    return this.sorderListSubject.asObservable();
  }

  setUomConvertDataList(dataList: any[]): void {
    this.uomconvertListSubject.next(dataList);
  }
  getUomConvertDataList(): Observable<any[]> {
    return this.uomconvertListSubject.asObservable();
  }

  setOperationDataList(dataList: any[]): void {
    this.operationDataListSubject.next(dataList);
  }
  getOperationDataList(): Observable<any[]> {
    return this.operationDataListSubject.asObservable();
  }
  //getWorkOrderDataList

  setWorkOrderDataList(dataList: any[]): void {
    this.workOrderDataListSubject.next(dataList);
  }
  getWorkOrderDataList(): Observable<any[]> {
    return this.workOrderDataListSubject.asObservable();
  }

  setJobWorkOrderDataList(dataList: any[]): void {
    this.JobworkOrderDataListSubject.next(dataList);
  }
  getJobWorkOrderDataList(): Observable<any[]> {
    return this.JobworkOrderDataListSubject.asObservable();
  }

  //getproductionIdentDataList

  setproductionIdentDataList(dataList: any[]): void {
    this.productionIndentDataListSubject.next(dataList);
  }
  getproductionIdentDataList(): Observable<any[]> {
    return this.productionIndentDataListSubject.asObservable();
  }

  setCCCategoryDataList(dataList: any[]): void {
    this.dataCCcategoryListSubject.next(dataList);
  }

  getCCCategoryDataList(): Observable<any[]> {
    return this.dataCCcategoryListSubject.asObservable();
  }

  setJWMRDataList(dataList: any[]): void {
    this.jwmrdListSubject.next(dataList);
  }

  getJWMRDataList(): Observable<any[]> {
    return this.jwmrdListSubject.asObservable();
  }

  setJWODataList(dataList: any[]) {
    this.jwodListSubject.next(dataList);
  }

  getJWODataList(): Observable<any[]> {
    return this.jwodListSubject.asObservable();
  }

  setJWdDataList(dataList: any[]) {
    this.jwddListSubject.next(dataList);
  }

  getJWdDataList(): Observable<any[]> {
    return this.jwddListSubject.asObservable();
  }

  setIncomingDataList(dataList: any[]): void {
    this.incomingpayListSubject.next(dataList);
  }

  getIncomingDataList(): Observable<any[]> {
    return this.incomingpayListSubject.asObservable();
  }

  setOutgoingDataList(dataList: any[]): void {
    this.outgoingpayListSubject.next(dataList);
  }

  getOutgoingDataList(): Observable<any[]> {
    return this.outgoingpayListSubject.asObservable();
  }

  setpaymentChkDataList(dataList: any[]): void {
    this.paymentChkListSubject.next(dataList);
  }

  getpaymentChkDataList(): Observable<any[]> {
    return this.paymentChkListSubject.asObservable();
  }

  setPurchaseAdvanceDataList(dataList: any[]): void {
    this.padvanceListSubject.next(dataList);
  }

  getPurchaseAdvanceDataList(): Observable<any[]> {
    return this.padvanceListSubject.asObservable();
  }

  setSalesAdvanceDataList(dataList: any[]): void {
    this.salesadvanceListSubject.next(dataList);
  }

  getSalesAdvanceDataList(): Observable<any[]> {
    return this.salesadvanceListSubject.asObservable();
  }

  setCompRoutDataList(dataList: any[]): void {
    this.compRoutListSubject.next(dataList);
  }

  getCompRoutDataList(): Observable<any[]> {
    return this.compRoutListSubject.asObservable();
  }

  setCostprofitcenterDataList(dataList: any[]): void {
    this.costprofitcenterListSubject.next(dataList);
  }

  getCostprofitcenterDataList(): Observable<any[]> {
    return this.costprofitcenterListSubject.asObservable();
  }

  setDistributeRuleDataList(dataList: any[]): void {
    this.distributeruleListSubject.next(dataList);
  }

  getDistributeRuleDataList(): Observable<any[]> {
    return this.distributeruleListSubject.asObservable();
  }

  setLeaveAppDataList(dataList: any[]): void {
    this.leaveAppListSubject.next(dataList);
  }

  getLeaveAppDataList(): Observable<any[]> {
    return this.leaveAppListSubject.asObservable();
  }

  setLeaveRejoinDataList(dataList: any[]): void {
    this.leaveAppListSubject.next(dataList);
  }

  getLeaveRejoinDataList(): Observable<any[]> {
    return this.leaveAppListSubject.asObservable();
  }

  setDAttendanceList(dataList: any[]): void {
    this.leaveAppListSubject.next(dataList);
  }

  getDAttendanceList(): Observable<any[]> {
    return this.leaveAppListSubject.asObservable();
  }

  setGlAccDeteDataList(dataList: any[]): void {
    this.glaccountDetermination.next(dataList);
  }

  getGlAccDeteDataList(): Observable<any[]> {
    return this.glaccountDetermination.asObservable();
  }

  setMAttendanceList(dataList: any[]): void {
    this.leaveAppListSubject.next(dataList);
  }

  getMAttendanceList(): Observable<any[]> {
    return this.leaveAppListSubject.asObservable();
  }
  setLandCostDataList(dataList: any[]): void {
    this.LandCostDataListSubject.next(dataList);
  }

  getLandCostDataList(): Observable<any[]> {
    return this.LandCostDataListSubject.asObservable();
  }

  setHsnCodeDataList(dataList: any[]): void {
    this.hsnCodeListSubject.next(dataList);
  }

  getHsnCodeDataList(): Observable<any[]> {
    return this.hsnCodeListSubject.asObservable();
  }

  setSourceDataList(data: any) {
    this.sourceDataListSubject.next(data);
  }

  getSourceDataList() {
    return this.sourceDataListSubject.asObservable();
  }

  setEnquiryProductCodeDataList(data: any[]) {
    this.enquiryProductCodeDataList.next(data);
  }

  getEnquiryProductCodeDataList() {
    return this.enquiryProductCodeDataList.asObservable();
  }

  setCityDataList(data: any[]) {
    this.cityDataList.next(data);
  }

  getCityDataList() {
    return this.cityDataList.asObservable();
  }

  // setCopyToDeliverySeed(seed: { sourceOrderId: number; sourceOrderNo: string } | null): void {
  // this.copyToDeliverySeedSubject.next(seed);
  // }

  // getCopyToDeliverySeed(): { sourceOrderId: number; sourceOrderNo: string } | null {
  // return this.copyToDeliverySeedSubject.getValue();
  // }

  // clearCopyToDeliverySeed(): void {
  // this.copyToDeliverySeedSubject.next(null);
  // }

  setMissueDataList(dataList: any[]): void {
    this.dataMIListSubject.next(dataList);
  }
  getMissueDataList(): Observable<any[]> {
    return this.dataMIListSubject.asObservable();
  }

  setMaterialRecepitList(dataList: any[]): void {
    this.MaterialRecepitListSubject.next(dataList);
  }

  getMaterialRecepitList(): Observable<any[]> {
    return this.MaterialRecepitListSubject.asObservable();
  }

  setCopyToInvoiceSeed(seed: { sourceDeliveryId: number; sourceDeliveryNo: string; data?: any } | null): void {
  this.copyToInvoiceSeedSubject.next(seed);
  }

  getCopyToInvoiceSeed(): { sourceDeliveryId: number; sourceDeliveryNo: string; data?: any } | null {
  return this.copyToInvoiceSeedSubject.getValue();
  }

  clearCopyToInvoiceSeed(): void {
  this.copyToInvoiceSeedSubject.next(null);
  }

  
}
