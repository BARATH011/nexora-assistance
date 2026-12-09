// warehouse.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class WarehouseService {
  private dataListSubject = new BehaviorSubject<any[]>([]);
  private locationListSubject = new BehaviorSubject<any[]>([]);
  private stateListSubject = new BehaviorSubject<any[]>([]);
  private positionListSubject: any = new BehaviorSubject<any[]>([]);
  private departmentListSubject: any = new BehaviorSubject<any[]>([]);
  private empstatusListSubject: any = new BehaviorSubject<any[]>([]);
  private termreasonListSubject: any = new BehaviorSubject<any[]>([]);
  private costcentertypeListSubject: any = new BehaviorSubject<any[]>([]);
  private salesempListSubject: any = new BehaviorSubject<any[]>([]);
  private bpprojectListSubject: any = new BehaviorSubject<any[]>([]);
  private paymenttermListSubject: any = new BehaviorSubject<any[]>([]);
  private cccategoryListSubject: any = new BehaviorSubject<any[]>([]);
  private IncoTermsListSubject: any = new BehaviorSubject<any[]>([]);
  private PurchaseReasonListSubject: any = new BehaviorSubject<any[]>([]);
  constructor(private apiService: ApiService) { }

  setDataList(dataList: any[]): void {
    this.dataListSubject.next(dataList);
  }

  getDataList(): Observable<any[]> {
    return this.dataListSubject.asObservable();
  }

  setLocationList(dataList: any[]): void {
    this.locationListSubject.next(dataList);
  }

  getLocationList(): Observable<any[]> {
    return this.locationListSubject.asObservable();
  }

  setStateList(dataList: any[]): void {
    this.stateListSubject.next(dataList);
  }

  getStateList(): Observable<any[]> {
    return this.stateListSubject.asObservable();
  }

  setPositionList(dataList: any[]): void {
    this.positionListSubject.next(dataList);
  }

  getPositionList(): Observable<any[]> {
    return this.positionListSubject.asObservable();
  }

  setDepartmentList(dataList: any[]): void {
    this.departmentListSubject.next(dataList);
  }

  getDepartmentList(): Observable<any[]> {
    return this.departmentListSubject.asObservable();
  }

  setEmpstatusList(dataList: any[]): void {
    this.empstatusListSubject.next(dataList);
  }

  getEmpstatusList(): Observable<any[]> {
    return this.empstatusListSubject.asObservable();
  }

  setTermreasonList(dataList: any[]): void {
    this.termreasonListSubject.next(dataList);
  }

  getTermreasonList(): Observable<any[]> {
    return this.termreasonListSubject.asObservable();
  }

  setCostcentertypeList(dataList: any[]): void {
    this.costcentertypeListSubject.next(dataList);
  }

  getCostcentertypeList(): Observable<any[]> {
    return this.costcentertypeListSubject.asObservable();
  }

  setSalesempList(dataList: any[]): void {
    this.salesempListSubject.next(dataList);
  }

  getSalesempList(): Observable<any[]> {
    return this.salesempListSubject.asObservable();
  }

  getBpprojectList(): Observable<any[]> {
    return this.bpprojectListSubject.asObservable();
  }

  setBpprojectList(dataList: any[]): void {
    this.bpprojectListSubject.next(dataList);
  }

  getPaymenttermList(): Observable<any[]> {
    return this.paymenttermListSubject.asObservable();
  }

  setPaymenttermList(dataList: any[]): void {
    this.paymenttermListSubject.next(dataList);
  }

    getIncoTermsDataList(): Observable<any[]> {
    return this.IncoTermsListSubject.asObservable();
  }

  setIncoTermsDataList(dataList: any[]): void {
    this.IncoTermsListSubject.next(dataList);
  }

     setPurchaseReasonDataList(dataList: any[]): void {
    this.PurchaseReasonListSubject.next(dataList);
  }

  getPurchaseReasonDataList(): Observable<any[]> {
    return this.PurchaseReasonListSubject.asObservable();
  }

  getWarehousesByLocationId(parentComponent: any, location_id: any) {

    this.apiService.get('warehouses/getByLocationId/' + location_id)
      .subscribe(
        data => {
          parentComponent.warehouse_list = data.data;
        }
      );
  }

  setCCCategoryDataList(dataList: any[]): void {
    this.cccategoryListSubject.next(dataList);
  }

  getCCCategoryDataList(): Observable<any[]> {
    return this.cccategoryListSubject.asObservable();
  }
}
