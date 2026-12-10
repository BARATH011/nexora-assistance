import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MastersRoutingModule } from './masters-routing.module';
import { MastersComponent } from './masters.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../theme/shared/shared.module';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { AddpartnerComponent } from './businesspartner/addpartner/addpartner.component';
import { DateFormatPipe } from '../_pipe/date-format.pipe';
import { FindbppComponent } from './bpproject/findbpp/findbpp.component';
import { BpContactpersonComponent } from './bp-contactperson/bp-contactperson.component';
import { AddcontactComponent } from './bp-contactperson/addcontact/addcontact.component';
import { FinditemComponent } from './items/finditem/finditem.component';
import { AddtaxgroupComponent } from './taxgroup/addtaxgroup/addtaxgroup.component';
import { TaxgroupComponent } from './taxgroup/taxgroup.component';
import { PaymentMeansComponent } from './payment-means/payment-means.component';
import { LocationComponent } from './location/location.component';
import { StatesComponent } from './states/states.component';
import { BranchComponent } from './branch/branch.component';
import { BusinesspartnerComponent } from './businesspartner/businesspartner.component';
import { FindcaComponent } from './accounts/findca/findca.component';
import { WarehousesComponent } from './warehouses/warehouses.component';
import { FindwhseComponent } from './warehouses/findwhse/findwhse.component';
import { BatchesSetupComponent } from './items/batches-setup/batches-setup.component';
import { ItemsComponent } from './items/items.component';
import { FindpartnerComponent } from './businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from './salesemp/salesemp.component';
import { UomgroupComponent } from './uomgroup/uomgroup.component';
import { TermreasonsComponent } from './termreasons/termreasons.component';
import { ShippingtypesComponent } from './shippingtypes/shippingtypes.component';
import { PaymenttermsComponent } from './paymentterms/paymentterms.component';
import { PricelistComponent } from './pricelist/pricelist.component';
import { PositionsComponent } from './positions/positions.component';
import { PeriodIndicatorComponent } from './period-indicator/period-indicator.component';
import { ListdepartComponent } from './departments/listdepart/listdepart.component';
import { ListbranchComponent } from './branch/listbranch/listbranch.component';
import { EmpstatusComponent } from './empstatus/empstatus.component';
import { ItemgroupComponent } from './itemgroup/itemgroup.component';
import { FreightSetupComponent } from './freight-setup/freight-setup.component';
import { FreightChargesComponent } from './freight-setup/freight-charges/freight-charges.component';
import { CostcentertypeComponent } from './costcenter/costcentertype/costcentertype.component';
import { FindcostcenterComponent } from './costcenter/findcostcenter/findcostcenter.component';
import { EmployeesComponent } from './employees/employees.component';
import { FindempComponent } from './employees/findemp/findemp.component';
import { AddbppComponent } from './bpproject/addbpp/addbpp.component';
import { SerialnoSetupComponent } from './items/serialno-setup/serialno-setup.component';
import { CreditCardComponent } from './credit-card/credit-card.component';
import { AddshippingComponent } from './shippingtypes/addshipping/addshipping.component';
import { AddtechnicalComponent } from './technical-specification/addtechnical/addtechnical.component';
import { AddshiftComponent } from './shift/addshift/addshift.component';
import { AddlabourComponent } from './labour-hour-rate/addlabour/addlabour.component';
import { AddcategoryComponent } from './machine-category/addcategory/addcategory.component';
import { AddreasonComponent } from './reasons/addreason/addreason.component';
import { ShiftComponent } from './shift/shift.component';
import { AddroutingComponent } from './comp-routing/addrouting/addrouting.component';
import { BpprojectComponent } from './bpproject/bpproject.component';
import { CostcenterComponent } from './costcenter/costcenter.component';
import { CurrencyComponent } from './currency/currency.component';
import { AddcurrencyComponent } from './currency/addcurrency/addcurrency.component';
import { ListLocationComponent } from './location/list-location/list-location.component';
import { ManufacturersComponent } from './manufacturers/manufacturers.component';
import { AddManufactureComponent } from './manufacturers/add-manufacture/add-manufacture.component';
import { PaymentBlockComponent } from './payment-block/payment-block.component';
import { ListPeriodComponent } from './period-indicator/list-period/list-period.component';
import { ListPositionComponent } from './positions/list-position/list-position.component';
import { ListTermreasonComponent } from './termreasons/list-termreason/list-termreason.component';
import { IndustryComponent } from './industry/industry.component';
import { AddIndustryComponent } from './industry/add-industry/add-industry.component';
import { AssetgroupComponent } from './assetgroup/assetgroup.component';
import { AddAssetgroupComponent } from './assetgroup/add-assetgroup/add-assetgroup.component';
import { AssetComponent } from './asset/asset.component';
import { AddAssetComponent } from './asset/add-asset/add-asset.component';
import { PayElementComponent } from './pay-element/pay-element.component';
import { AddPayelmComponent } from './pay-element/add-payelm/add-payelm.component';
import { LeavesComponent } from './leaves/leaves.component';
import { AddLeaveComponent } from './leaves/add-leave/add-leave.component';
import { FindLeaveComponent } from './leaves/find-leave/find-leave.component';
import { FindPayelmComponent } from './pay-element/find-payelm/find-payelm.component';

import { PayPeriodComponent } from './pay-period/pay-period.component';
import { AddPayPeriodComponent } from './pay-period/add-pay-period/add-pay-period.component';
import { PayrollSetupComponent } from './payroll-setup/payroll-setup.component';

import { HolidaysComponent } from './holidays/holidays.component';
import { AddHolidayComponent } from './holidays/add-holiday/add-holiday.component';
import { FindPayPeriodComponent } from './pay-period/find-pay-period/find-pay-period.component';
import { AddDivisionComponent } from './divisions/add-division/add-division.component';
import { FindDivisionComponent } from './divisions/find-division/find-division.component';
import { MachinesComponent } from './machines/machines.component';
import { CompanyDetailsComponent } from './company-details/company-details.component';
import { AddCompanyComponent } from './company-details/add-company/add-company.component';
import { ChangeCompanyComponent } from './company-details/change-company/change-company.component';

import { QuillModule } from 'ngx-quill';
import { AddressesComponent } from './businesspartner/addresses/addresses.component';
import { AddAddressComponent } from './businesspartner/addresses/add-address/add-address.component';
import { UomConversionComponent } from './uom-conversion/uom-conversion.component';
import { AddConversionComponent } from './uom-conversion/add-conversion/add-conversion.component';
import { CostcentercategoryComponent } from './costcenter/costcentercategory/costcentercategory.component';
import { ViewDownPaymentComponent } from './down-payment/view-down-payment/view-down-payment.component';
import { DownPaymentComponent } from './down-payment/down-payment.component';
import { ExchangeRateComponent } from './exchange-rate/exchange-rate.component';
import { AddexchangeRateComponent } from './exchange-rate/addexchange-rate/addexchange-rate/addexchange-rate.component';
import { IncoTermsComponent } from './inco-terms/inco-terms.component';
import { AddIncoTermsComponent } from './inco-terms/add-inco-terms/add-inco-terms.component';
import { PurchaseReasonComponent } from './purchase-reason/purchase-reason.component';
import { AddPurchaseReasonComponent } from './purchase-reason/add-purchase-reason/add-purchase-reason.component';
import { AddBpGroupComponent } from './bp-group/add-bp-group/add-bp-group.component';
import { BpGroupComponent } from './bp-group/bp-group.component';
import { HsnCodeComponent } from './hsn-code/hsn-code.component';
import { AddHsnCodeComponent } from './hsn-code/add-hsn-code/add-hsn-code.component';
import { FindHsnCodeComponent } from './hsn-code/find-hsn-code/find-hsn-code.component';
import { BatchesSelectionComponent } from './items/batches-selection/batches-selection.component';
import { SerialnoSelectionComponent } from './items/serialno-selection/serialno-selection.component';
import { SubGroup1Component } from './sub-group-1/sub-group-1.component';
import { BranchDetailsComponent } from './branch-details/branch-details.component';
import { SourceComponent } from './source/source.component';
import { AddSourceComponent } from './source/add-source/add-source.component';
import { AddCityComponent } from './city/add-city/add-city.component';
import { CityComponent } from './city/city.component';
import { AddEnquiryProductCodeComponent } from './enquiry-product-code/add-enquiry-product-code/add-enquiry-product-code.component';
import { EnquiryProductCodeComponent } from './enquiry-product-code/enquiry-product-code.component';
import { SubGroup3Component } from './sub-group-3/sub-group-3.component';
import { TargetComponent } from './target/target.component';
import { AddTargetComponent } from './target/add-target/add-target.component';
import { CarryForwardTargetComponent } from './target/carry-forward-target/carry-forward-target.component';
import { NewFinancialYearModalComponent } from './target/new-financial-year-modal/new-financial-year-modal.component';

@NgModule({
  declarations: [
    TargetComponent,
    AddTargetComponent,
    CarryForwardTargetComponent,
    NewFinancialYearModalComponent,
    UomConversionComponent,
    BranchDetailsComponent,
    // AddConversionComponent,
    HsnCodeComponent,
    AddHsnCodeComponent,
    DownPaymentComponent,
    ViewDownPaymentComponent,
    AddressesComponent,
    AddAddressComponent,
    CompanyDetailsComponent,
    AddCompanyComponent,
    ChangeCompanyComponent,
    MachinesComponent,
    FindDivisionComponent,
    AddDivisionComponent,
    AddHolidayComponent,
    HolidaysComponent,
    PayrollSetupComponent,
    AddPayPeriodComponent,
    FindPayPeriodComponent,
    PayPeriodComponent,
    LeavesComponent,
    AddLeaveComponent,
    FindLeaveComponent,
    PayElementComponent,
    AddPayelmComponent,
    FindPayelmComponent,
    AssetComponent,
    AddAssetComponent,
    AssetgroupComponent,
    AddAssetgroupComponent,
    IndustryComponent,
    AddIndustryComponent,
    ListTermreasonComponent,
    ListPositionComponent,
    ListPeriodComponent,
    PaymentBlockComponent,
    AddManufactureComponent,
    ManufacturersComponent,
    CurrencyComponent,
    AddcurrencyComponent,
    CostcenterComponent,
    BpprojectComponent,
    AddroutingComponent,
    ListLocationComponent,
    LocationComponent,
    StatesComponent,
    //BranchComponent,
    BusinesspartnerComponent,
    FindpartnerComponent,
    FindcaComponent,
    WarehousesComponent,
    FindwhseComponent,
    BatchesSetupComponent,
    BatchesSelectionComponent,
    SerialnoSelectionComponent,
    CreditCardComponent,
    SerialnoSetupComponent,
    ItemsComponent,
    SalesempComponent,
    UomgroupComponent,
    TermreasonsComponent,
    PaymenttermsComponent,
    PricelistComponent,
    PositionsComponent,
    PeriodIndicatorComponent,
    ListdepartComponent,
    ListbranchComponent,
    EmpstatusComponent,
    ItemgroupComponent,
   // SubGroup1Component,
    FreightSetupComponent,
    FreightChargesComponent,
    CostcentertypeComponent,
    CostcentercategoryComponent,
    FindcostcenterComponent,
    EmployeesComponent,
    FindempComponent,
    AddbppComponent,
    PaymentMeansComponent,
    MastersComponent,
    AddpartnerComponent,
    FindbppComponent,
    FinditemComponent,
    BpContactpersonComponent,
    AddcontactComponent,
    AddtaxgroupComponent,
    //TaxgroupComponent,
    AddshippingComponent,
    ExchangeRateComponent,
    AddexchangeRateComponent,
    DownPaymentComponent,
    AddexchangeRateComponent,
    ExchangeRateComponent,
    IncoTermsComponent,
    AddIncoTermsComponent,
    PurchaseReasonComponent,
    AddPurchaseReasonComponent,
    BpGroupComponent,
    AddBpGroupComponent,
    //DateFormatPipe,
    SourceComponent,
    AddSourceComponent,
        EnquiryProductCodeComponent,
    AddEnquiryProductCodeComponent,
    CityComponent,
    AddCityComponent,


  ],
  imports: [
    CommonModule,

    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    NgbModule,
    MastersRoutingModule,
    QuillModule.forRoot() // Initialize ngx-quill
  ],
  exports: [
    AddressesComponent,

    // other exports
    //DateFormatPipe // Export the custom pipe if you need it in other modules
  ]
})
export class MastersModule { }
