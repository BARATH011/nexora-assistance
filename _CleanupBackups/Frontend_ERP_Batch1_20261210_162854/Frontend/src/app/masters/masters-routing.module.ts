import { ExchangeRateComponent } from './exchange-rate/exchange-rate.component';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MastersComponent } from './masters.component';
import { UsersComponent } from './users/users.component';
import { BranchComponent } from './branch/branch.component';
import { ItemsComponent } from './items/items.component';
import { ItemgroupComponent } from './itemgroup/itemgroup.component';
import { UomgroupComponent } from './uomgroup/uomgroup.component';
import { ShippingtypesComponent } from './shippingtypes/shippingtypes.component';
import { DepartmentsComponent } from './departments/departments.component';
import { BusinesspartnerComponent } from './businesspartner/businesspartner.component';
import { WarehousesComponent } from './warehouses/warehouses.component';
import { PaymenttermsComponent } from './paymentterms/paymentterms.component';
import { AddComponent } from '../users/add/add.component';
import { EmployeesComponent } from './employees/employees.component';
import { AccountsComponent } from './accounts/accounts.component';
import { TaxgroupComponent } from './taxgroup/taxgroup.component';
import { LocationComponent } from './location/location.component';
import { ApprovedVendorComponent } from './approved-vendor/approved-vendor.component';
import { PricelistComponent } from './pricelist/pricelist.component';
import { DocumentNumberingComponent } from './document-numbering/document-numbering.component';
import { FreightSetupComponent } from './freight-setup/freight-setup.component';
import { CountryComponent } from './country/country.component';
import { BanksComponent } from './banks/banks.component';
import { CompanyDetailsComponent } from './company-details/company-details.component';
import { TechnicalSpecificationComponent } from './technical-specification/technical-specification.component';
import { ShiftComponent } from './shift/shift.component';
import { ReasonsComponent } from './reasons/reasons.component';
import { LabourHourRateComponent } from './labour-hour-rate/labour-hour-rate.component';
import { MachineCategoryComponent } from './machine-category/machine-category.component';
import { MachinesComponent } from './machines/machines.component';
import { OperationsComponent } from './operations/operations.component';
import { CompRoutingComponent } from './comp-routing/comp-routing.component';
import { AddroutingComponent } from './comp-routing/addrouting/addrouting.component';
import { BpprojectComponent } from './bpproject/bpproject.component';
import { CostcenterComponent } from './costcenter/costcenter.component';
import { CurrencyComponent } from './currency/currency.component';
import { ListLocationComponent } from './location/list-location/list-location.component';
import { ManufacturersComponent } from './manufacturers/manufacturers.component';
import { PaymentBlockComponent } from './payment-block/payment-block.component';
import { ListPeriodComponent } from './period-indicator/list-period/list-period.component';
import { ListPositionComponent } from './positions/list-position/list-position.component';
import { ListTermreasonComponent } from './termreasons/list-termreason/list-termreason.component';
import { IndustryComponent } from './industry/industry.component';
import { AssetgroupComponent } from './assetgroup/assetgroup.component';
import { AssetComponent } from './asset/asset.component';
import { AdditemComponent } from './items/additem/additem.component';
import { AddpartnerComponent } from './businesspartner/addpartner/addpartner.component';
import { AddempComponent } from './employees/addemp/addemp.component';
import { PayElementComponent } from './pay-element/pay-element.component';
import { AddPayelmComponent } from './pay-element/add-payelm/add-payelm.component';
import { LeavesComponent } from './leaves/leaves.component';
import { AddLeaveComponent } from './leaves/add-leave/add-leave.component';
import { PayPeriodComponent } from './pay-period/pay-period.component';
import { AddPayPeriodComponent } from './pay-period/add-pay-period/add-pay-period.component';
import { PayrollSetupComponent } from './payroll-setup/payroll-setup.component';
import { HolidaysComponent } from './holidays/holidays.component';
import { AddHolidayComponent } from './holidays/add-holiday/add-holiday.component';
import { DivisionsComponent } from './divisions/divisions.component';
import { UomConversionComponent } from './uom-conversion/uom-conversion.component';
import { AddConversionComponent } from './uom-conversion/add-conversion/add-conversion.component';
import { AddexchangeRateComponent } from './exchange-rate/addexchange-rate/addexchange-rate/addexchange-rate.component';
import { EmployeeTypeComponent } from './employee-type/employee-type.component';
import { AddbranchComponent } from './branch/addbranch/addbranch.component';
import { IncoTermsComponent } from './inco-terms/inco-terms.component';
import { PurchaseReasonComponent } from './purchase-reason/purchase-reason.component';
import { AddPurchaseReasonComponent } from './purchase-reason/add-purchase-reason/add-purchase-reason.component';
import { HsnCodeComponent } from './hsn-code/hsn-code.component';
import { SubGroup1Component } from './sub-group-1/sub-group-1.component';
import { AddSubGroup1Component } from './sub-group-1/add-sub-group-1/add-sub-group-1.component';
import { SubGroup2Component } from './sub-group-2/sub-group-2.component';
import { AddSubGroup2Component } from './sub-group-2/add-sub-group-2/add-sub-group-2.component';
import { BranchDetailsComponent } from './branch-details/branch-details.component';
import { AddBranchComponent } from './branch-details/add-branch/add-branch.component';
import { SourceComponent } from './source/source.component';
import { AddCityComponent } from './city/add-city/add-city.component';
import { CityComponent } from './city/city.component';
import { AddEnquiryProductCodeComponent } from './enquiry-product-code/add-enquiry-product-code/add-enquiry-product-code.component';
import { EnquiryProductCodeComponent } from './enquiry-product-code/enquiry-product-code.component';
import { AddSubGroup3Component } from './sub-group-3/add-sub-group-3/add-sub-group-3.component';
import { SubGroup3Component } from './sub-group-3/sub-group-3.component';
import { TargetComponent } from './target/target.component';
import { AddTargetComponent } from './target/add-target/add-target.component';

const routes: Routes = [

  { path: '', component: MastersComponent },
  { path: 'users', component: UsersComponent },
  { path: 'branch', component: BranchComponent },
  { path: 'items', component: ItemsComponent },
  { path: 'items/add', component: AdditemComponent },
  { path: 'items/edit/:id', component: AdditemComponent },
  { path: 'itemgroups', component: ItemgroupComponent },
  { path: 'sub-group-1/add', component: AddSubGroup1Component },
  { path: 'sub-group-2/add', component: AddSubGroup2Component },
  { path: 'sub-group-1', component: SubGroup1Component },
  { path: 'sub-group-2', component: SubGroup2Component },
    { path: 'sub-group-3/add', component: AddSubGroup3Component },
  { path: 'sub-group-3', component: SubGroup3Component },
 
  { path: 'uomgroups', component: UomgroupComponent },
  { path: 'shippingtypes', component: ShippingtypesComponent },
  { path: 'departments', component: DepartmentsComponent },
  { path: 'hsn-code', component: HsnCodeComponent },
  { path: 'businesspartner', component: BusinesspartnerComponent },
  { path: 'businesspartner/add', component: AddpartnerComponent },
  { path: 'businesspartner/edit/:id', component: AddpartnerComponent },
  { path: 'paymentterms', component: PaymenttermsComponent },
  { path: 'warehouses', component: WarehousesComponent },
  { path: 'users/add', component: AddComponent },
  { path: 'chartsaccounts', component: AccountsComponent },
  { path: 'employees', component: EmployeesComponent },
  { path: 'employees/add', component: AddempComponent },
  { path: 'employees/edit/:id', component: AddempComponent },
  { path: 'taxgroups', component: TaxgroupComponent },
  { path: 'locations', component: ListLocationComponent },
  { path: 'approved-vendor', component: ApprovedVendorComponent },
  { path: 'pricelist', component: PricelistComponent },
  { path: 'document-numbering', component: DocumentNumberingComponent },
  { path: 'freight-setup', component: FreightSetupComponent },
  { path: 'country', component: CountryComponent },
  { path: 'banks', component: BanksComponent },
  { path: 'company-details', component: CompanyDetailsComponent },


  { path: 'bp-project', component: BpprojectComponent },
  { path: 'costcenter', component: CostcenterComponent },
  { path: 'currency', component: CurrencyComponent },
  { path: 'manufactures', component: ManufacturersComponent },
  { path: 'payment-blocks', component: PaymentBlockComponent },
  { path: 'period-indicator', component: ListPeriodComponent },
  { path: 'positions', component: ListPositionComponent },
  { path: 'term-reasons', component: ListTermreasonComponent },
  { path: 'industry', component: IndustryComponent },

  { path: 'source', component: SourceComponent },

  { path: 'asset-groups', component: AssetgroupComponent },
  { path: 'assets', component: AssetComponent },


  { path: 'tech-specification', component: TechnicalSpecificationComponent },
  { path: 'shift', component: ShiftComponent },
  { path: 'reasons', component: ReasonsComponent },
  { path: 'labour-hour-rate', component: LabourHourRateComponent },
  { path: 'machine-category', component: MachineCategoryComponent },
  { path: 'operations', component: OperationsComponent },
  { path: 'machines', component: MachinesComponent },
  { path: 'comp-routing', component: CompRoutingComponent },
  { path: 'comp-routing/add', component: AddroutingComponent },
  { path: 'comp-routing/edit/:id', component: AddroutingComponent },

  { path: 'pay-elements', component: PayElementComponent },
  { path: 'pay-elements/add', component: AddPayelmComponent },
  { path: 'pay-elements/edit/:id', component: AddPayelmComponent },

  { path: 'leaves', component: LeavesComponent },
  { path: 'leaves/add', component: AddLeaveComponent },
  { path: 'leaves/edit/:id', component: AddLeaveComponent },

  { path: 'pay-period', component: PayPeriodComponent },
  { path: 'pay-period/add', component: AddPayPeriodComponent },
  { path: 'pay-period/edit/:id', component: AddPayPeriodComponent },

  { path: 'payroll-setup', component: PayrollSetupComponent },

  { path: 'holidays', component: HolidaysComponent },
  { path: 'holidays/add', component: AddHolidayComponent },
  { path: 'holidays/edit/:id', component: AddHolidayComponent },

  { path: 'divisions', component: DivisionsComponent },

  { path: 'exchange-rate', component: ExchangeRateComponent },
  { path: 'exchange-rate/add', component: AddexchangeRateComponent },
  { path: 'exchange-rate/edit/:id', component: AddexchangeRateComponent },

  { path: 'uom-conversion', component: UomConversionComponent },
  { path: 'uom-conversion/add', component: AddConversionComponent },
  { path: 'uom-conversion/edit/:id', component: AddConversionComponent },

  { path: 'inco-terms', component: IncoTermsComponent },
  { path: 'inco-terms/add', component: AddbranchComponent },
  { path: 'inco-terms/edit/:id', component: AddbranchComponent },


  { path: 'purchase-reason', component: PurchaseReasonComponent },
  { path: 'purchase-reason/add', component: AddPurchaseReasonComponent },
  { path: 'purchase-reason/edit/:id', component: AddPurchaseReasonComponent },

  { path: 'employee-type', component: EmployeeTypeComponent },

  { path: 'branch-details', component: BranchDetailsComponent },
  { path: 'branch-details/add', component: AddBranchComponent },
  { path: 'branch-details/edit/:id', component: AddBranchComponent },

    { path: 'enquiry-product-code', component: EnquiryProductCodeComponent },
  { path: 'add-enquiry-product-code', component: AddEnquiryProductCodeComponent },
  
  { path: 'city', component: CityComponent },
  { path: 'add-city', component: AddCityComponent },
  { path: 'target', component: TargetComponent },
  { path: 'target/add', component: AddTargetComponent },
  { path: 'target/edit/:id', component: AddTargetComponent },

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MastersRoutingModule { }
