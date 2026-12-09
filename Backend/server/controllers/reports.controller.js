const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const User = require('../models/User');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const SalesOrderItems = require('../models/SalesOrderItems');
const SalesDeliveryItems = require('../models/SalesDeliveryItems');
const SalesDelivery = require('../models/SalesDelivery');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const Currency = require('../models/Currency');
const SerialnoSetup = require('../models/SerialnoSetup');
const PurchaseReceiptItems = require('../models/PurchaseReceiptItems');
const BatchesSetup = require('../models/BatchesSetup');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const PurchaseInvoiceItems = require('../models/PurchaseInvoiceItems');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseIndentItems = require('../models/PurchaseIndentItems');
const PurchaseEnquiryItems = require('../models/PurchaseEnquiryItems');
const PurchaseQuotationItems = require('../models/PurchaseQuotationItems');
const PurchaseEnquiry = require('../models/PurchaseEnquiry');
const PurchaseIndent = require('../models/PurchaseIndent');
const PurchaseQuotation = require('../models/PurchaseQuotation');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const PurchaseCreditmemo = require('../models/PurchaseCreditmemo');
const SalesEnquiryItems = require('../models/SalesEnquiryItems');
const SalesEnquiry = require('../models/SalesEnquiry');
const SalesQuotation = require('../models/SalesQuotation');
const SalesOrder = require('../models/SalesOrder');
const SalesInvoice = require('../models/SalesInvoice');
const SalesCredit = require('../models/SalesCredit');
const JournalEntry = require('../models/JournalEntry');
const MaintenanceCarriedOut = require('../models/MaintenanceCarriedOut');
const Jobcard = require('../models/Jobcard');
const Location = require('../models/Location');
const Vehicles = require('../models/Vehicles');
const Machine = require('../models/Machine');
const JobcardItems = require('../models/JobcardItems');
const JobCosting = require('../models/JobCosting');
const JobCostingDirect = require('../models/JobCostingDirect');
const JobCostingIndirect = require('../models/JobCostingIndirect');
const PayrollProcess = require('../models/PayrollProcess');
const FuelDistribute = require('../models/FuelDistribute');
const MaterialIssue = require('../models/MaterialIssue');
const WorkOrderItem = require('../models/WorkOrderItem');
const WorkOrderRouting = require('../models/WorkOrderRouting');
const JobWorkOrder = require('../models/JobWorkOrder');

const relationshipMapSales = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { base_type, base_id } = req.body;

      const dataMap = [
        { id: 'bp', type: 'Business Partners', nodes: [], x: 0, y: 0, collapsed: false },
        { id: 'se', type: 'Sales Enquiry', nodes: [], x: 0, y: 200, collapsed: false },
        { id: 'sq', type: 'Sales Quotation', nodes: [], x: 250, y: 200, collapsed: false },
        { id: 'so', type: 'Sales Orders', nodes: [], x: 500, y: 200, collapsed: false },
        { id: 'sd', type: 'Sales Delivery', nodes: [], x: 750, y: 200, collapsed: false },
        { id: 'siv', type: 'Sales Invoice', nodes: [], x: 1000, y: 200, collapsed: false },
        { id: 'scm', type: 'Sales Credit Memo', nodes: [], x: 1250, y: 200, collapsed: false }
      ];


      const relationships = [];

      let salesEnquiry = [];
      let salesQuotation = [];
      let salesOrder = [];
      let salesDelivery = [];
      let salesInvoice = [];
      let salesCredit = [];
      let businessPartner = [];

      const fetchRelationships = async (fetchFn, parentIds, req) => {
        if (parentIds.length > 0) {
          return await fetchFn(parentIds, req);
        }
        return [];
      };


      if (base_type === "sales_enquiry") {
        salesEnquiry = await fetchRelationships(SalesEnquiry.getRelationsshipById, [base_id], req);
        const salesEnquiryIds = salesEnquiry.map(item => item.parent_id);

        salesQuotation = await fetchRelationships(SalesQuotation.getRelationsshipByParentId, salesEnquiryIds, req);
        const salesQuotationIds = salesQuotation.map(item => item.parent_id);

        salesOrder = await fetchRelationships(SalesOrder.getRelationsshipByParentId, salesQuotationIds, req);
        const salesOrderIds = salesOrder.map(item => item.parent_id);

        salesDelivery = await fetchRelationships(SalesDelivery.getRelationsshipByParentId, salesOrderIds, req);
        const salesDeliveryIds = salesDelivery.map(item => item.parent_id);

        salesInvoice = await fetchRelationships(SalesInvoice.getRelationsshipByParentId, salesDeliveryIds, req);
        const salesInvoiceIds = salesInvoice.map(item => item.parent_id);

        salesCredit = await fetchRelationships(SalesCredit.getRelationsshipByParentId, salesInvoiceIds, req);
      }

      else if (base_type === "sales_quotation") {
        salesQuotation = await fetchRelationships(SalesQuotation.getRelationsshipById, [base_id], req);
        const salesQuotationIds = salesQuotation.map(item => item.parent_id);

        salesOrder = await fetchRelationships(SalesOrder.getRelationsshipByParentId, salesQuotationIds, req);
        const salesOrderIds = salesOrder.map(item => item.parent_id);

        salesDelivery = await fetchRelationships(SalesDelivery.getRelationsshipByParentId, salesOrderIds, req);
        const salesDeliveryIds = salesDelivery.map(item => item.parent_id);

        salesInvoice = await fetchRelationships(SalesInvoice.getRelationsshipByParentId, salesDeliveryIds, req);


        const salesEnquiryIds = salesQuotation.map(item => item.base_id);

        salesEnquiry = await fetchRelationships(SalesEnquiry.getRelationsshipById, salesEnquiryIds, req);

      }
      else if (base_type === "sales_order") {

        salesOrder = await fetchRelationships(SalesOrder.getRelationsshipById, [base_id], req);
        const salesOrderIds = salesOrder.map(item => item.parent_id);

        salesDelivery = await fetchRelationships(SalesDelivery.getRelationsshipByParentId, salesOrderIds, req);
        const salesDeliveryIds = salesDelivery.map(item => item.parent_id);

        salesInvoice = await fetchRelationships(SalesInvoice.getRelationsshipByParentId, salesDeliveryIds, req);

        const salesQuotationIds = salesOrder.map(item => item.base_id);

        salesQuotation = await fetchRelationships(SalesQuotation.getRelationsshipById, salesQuotationIds, req);

        const salesEnquiryIds = salesQuotation.map(item => item.base_id);

        salesEnquiry = await fetchRelationships(SalesEnquiry.getRelationsshipById, salesEnquiryIds, req);

      }
      else if (base_type === "sales_delivery") {

        salesDelivery = await fetchRelationships(SalesDelivery.getRelationsshipById, [base_id], req);
        const salesDeliveryIds = salesDelivery.map(item => item.parent_id);

        salesInvoice = await fetchRelationships(SalesInvoice.getRelationsshipByParentId, salesDeliveryIds, req);

        const salesOrderIds = salesDelivery.map(item => item.base_id);
        salesOrder = await fetchRelationships(SalesOrder.getRelationsshipById, salesOrderIds, req);

        const salesQuotationIds = salesOrder.map(item => item.base_id);

        salesQuotation = await fetchRelationships(SalesQuotation.getRelationsshipById, salesQuotationIds, req);

        const salesEnquiryIds = salesQuotation.map(item => item.base_id);

        salesEnquiry = await fetchRelationships(SalesEnquiry.getRelationsshipById, salesEnquiryIds, req);

      }
      else if (base_type === "sales_invoice") {
        salesInvoice = await fetchRelationships(SalesInvoice.getRelationsshipById, [base_id], req);

        const salesDeliveryIds = salesInvoice.map(item => item.base_id);
        salesDelivery = await fetchRelationships(SalesDelivery.getRelationsshipById, salesDeliveryIds, req);

        const salesOrderIds = salesDelivery.map(item => item.base_id);
        salesOrder = await fetchRelationships(SalesOrder.getRelationsshipById, salesOrderIds, req);

        const salesQuotationIds = salesOrder.map(item => item.base_id);

        salesQuotation = await fetchRelationships(SalesQuotation.getRelationsshipById, salesQuotationIds, req);

        const salesEnquiryIds = salesQuotation.map(item => item.base_id);

        salesEnquiry = await fetchRelationships(SalesEnquiry.getRelationsshipById, salesEnquiryIds, req);
      }
      else if (base_type === "sales_creditmemo") {

        salesCredit = await fetchRelationships(SalesCredit.getRelationsshipById, [base_id], req);

        const salesInvoiceIds = salesCredit.map(item => item.base_id);
        salesInvoice = await fetchRelationships(SalesInvoice.getRelationsshipById, salesInvoiceIds, req);

        const salesDeliveryIds = salesInvoice.map(item => item.base_id);
        salesDelivery = await fetchRelationships(SalesDelivery.getRelationsshipById, salesDeliveryIds, req);

        const salesOrderIds = salesDelivery.map(item => item.base_id);
        salesOrder = await fetchRelationships(SalesOrder.getRelationsshipById, salesOrderIds, req);

        const salesQuotationIds = salesOrder.map(item => item.base_id);

        salesQuotation = await fetchRelationships(SalesQuotation.getRelationsshipById, salesQuotationIds, req);

        const salesEnquiryIds = salesQuotation.map(item => item.base_id);

        salesEnquiry = await fetchRelationships(SalesEnquiry.getRelationsshipById, salesEnquiryIds, req);
      }

      const salesOrderIds1 = salesOrder.map(item => item.parent_id);
      console.log("salesOrderIds1:", salesOrderIds1);
      const po = await SalesOrder.getById(salesOrderIds1[0], req);
      console.log("po:", po)
      if (po) {
        const bp = await BusinessPartner.getById(po.customer_id, req);
        console.log("bp:", bp)
        businessPartner.push({
          id: 'bp' + bp.id,
          parent_id: bp.id,
          data_id: bp.code,
          data_name: bp.name,
        })
      }
      // Add similar logic for other base_type conditions
      dataMap[0].nodes = businessPartner;
      dataMap[1].nodes = salesEnquiry;
      dataMap[2].nodes = salesQuotation;
      dataMap[3].nodes = salesOrder;
      dataMap[4].nodes = salesDelivery;
      dataMap[5].nodes = salesInvoice;
      dataMap[6].nodes = salesCredit;

      const getNodes = (type) => dataMap.find(d => d.id === type)?.nodes || [];

      getNodes('po').forEach(order => {
        if (order.vendor_id) {
          relationships.push({
            startId: `bp${order.vendor_id}`,
            endId: `po${order.parent_id}`
          });
        }
      });

      const relationshipChain = [

        { from: 'se', to: 'sq', key: 'parent_id' },  // Enquiry → Quotation
        { from: 'sq', to: 'so', key: 'parent_id' },  // Quotation → Order
        { from: 'so', to: 'sd', key: 'parent_id' },  // Order → delivery
        { from: 'sd', to: 'siv', key: 'parent_id' }, // delivery → Invoice
        { from: 'siv', to: 'scm', key: 'parent_id' } // Invoice → Credit Memo
      ];

      relationshipChain.forEach(({ from, to, key }) => {
        getNodes(from).forEach(sourceDoc => {
          getNodes(to)
            .filter(targetDoc => targetDoc.base_id === sourceDoc[key])
            .forEach(targetDoc => {
              relationships.push({
                startId: `${from}${sourceDoc.parent_id}`,
                endId: `${to}${targetDoc.parent_id}`
              });
            });
        });
      });

      // dataMap[1].nodes.forEach(enquiry => {
      //   const quotations = dataMap[2].nodes.filter(quotation => quotation.base_id === enquiry.parent_id);
      //   quotations.forEach(quotation => {
      //     relationships.push({ startId: `se${enquiry.parent_id}`, endId: `sq${quotation.parent_id}` });

      //     const orders = dataMap[3].nodes.filter(order => order.base_id === quotation.parent_id);
      //     orders.forEach(order => {
      //       relationships.push({ startId: `sq${quotation.parent_id}`, endId: `so${order.parent_id}` });

      //       const deliveries = dataMap[4].nodes.filter(delivery => delivery.base_id === order.parent_id);
      //       deliveries.forEach(delivery => {
      //         relationships.push({ startId: `so${order.parent_id}`, endId: `sd${delivery.parent_id}` });

      //         const invoices = dataMap[5].nodes.filter(invoice => invoice.base_id === delivery.parent_id);
      //         invoices.forEach(invoice => {
      //           relationships.push({ startId: `sd${delivery.parent_id}`, endId: `siv${invoice.parent_id}` });

      //           const creditMemos = dataMap[6].nodes.filter(creditMemo => creditMemo.base_id === invoice.parent_id);
      //           creditMemos.forEach(creditMemo => {
      //             relationships.push({ startId: `siv${invoice.parent_id}`, endId: `scm${creditMemo.parent_id}` });
      //           });
      //         });
      //       });
      //     });
      //   });
      // });


      res.status(200).json({ status: 'success', data: dataMap, relationship: relationships });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const relationshipMapPurchase = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { base_type, base_id } = req.body;

      const dataMap = [
        { id: 'bp', type: 'Business Partners', nodes: [], x: 0, y: 0, collapsed: false },
        { id: 'pi', type: 'Purchase Indent', nodes: [], x: 0, y: 200, collapsed: false },
        { id: 'pe', type: 'Purchase Enquiry', nodes: [], x: 250, y: 200, collapsed: false },
        { id: 'pq', type: 'Purchase Quotation', nodes: [], x: 500, y: 200, collapsed: false },
        { id: 'po', type: 'Purchase Orders', nodes: [], x: 750, y: 200, collapsed: false },
        { id: 'pr', type: 'Purchase Receipt', nodes: [], x: 1000, y: 200, collapsed: false },
        { id: 'piv', type: 'Purchase Invoice', nodes: [], x: 1250, y: 200, collapsed: false },
        { id: 'pcm', type: 'Purchase Credit Memo', nodes: [], x: 1500, y: 200, collapsed: false }
      ];

      // const dataMap = [
      //   { id: 'bp', type: 'Business Partners', nodes: [],  x: 100, y: 0, collapsed: false },
      //   { id: 'pi', type: 'Purchase Indent', nodes: [],  x: 100, y: 50, collapsed: false },
      //   { id: 'pe', type: 'Purchase Enquiry', nodes: [],  x: 100, y: 100, collapsed: false },
      //   { id: 'pq', type: 'Purchase Quotation', nodes: [], x: 100, y: 150, collapsed: false },
      //   { id: 'po', type: 'Purchase Order', nodes: [], x: 100, y: 200, collapsed: false },
      //   { id: 'pr', type: 'Purchase Receipt', nodes: [],  x: 100, y: 250, collapsed: false },
      //   { id: 'piv', type: 'Purchase Invoice', nodes: [], x: 100, y: 300, collapsed: false },
      //   { id: 'pcm', type: 'Purchase Credit Memo', nodes: [], x: 100, y: 350, collapsed: false }
      // ];

      const relationships = [];
      let purchaseIndent = [];
      let purchaseEnquiry = [];
      let purchaseQuotation = [];
      let purchaseOrder = [];
      let purchaseReceipt = [];
      let purchaseInvoice = [];
      let purchaseCredit = [];
      let businessPartner = [];

      const fetchRelationships = async (fetchFn, parentIds, req) => {
        if (parentIds.length > 0) {
          return await fetchFn(parentIds, req);
        }
        return [];
      };

      if (base_type === "purchase_indent") {
        purchaseIndent = await PurchaseIndent.getRelationsshipById([base_id], req);
        if (purchaseIndent.length > 0) {
          const purchaseIndentIds = purchaseIndent.map(item => item.parent_id);

          purchaseEnquiry = await fetchRelationships(PurchaseEnquiry.getRelationsshipByParentId, purchaseIndentIds, req);
          if (purchaseEnquiry.length > 0) {
            const purchaseEnquiryIds = purchaseEnquiry.map(item => item.parent_id);

            purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipByParentId, purchaseEnquiryIds, req);
            if (purchaseQuotation.length > 0) {
              const purchaseQuotationIds = purchaseQuotation.map(item => item.parent_id);

              purchaseOrder = await fetchRelationships(PurchaseOrder.getRelationsshipByParentId, purchaseQuotationIds, req);
              if (purchaseOrder.length > 0) {
                const purchaseOrderIds = purchaseOrder.map(item => item.parent_id);

                purchaseReceipt = await fetchRelationships(PurchaseReceipt.getRelationsshipByParentId, purchaseOrderIds, req);
                if (purchaseReceipt.length > 0) {
                  const purchaseReceiptIds = purchaseReceipt.map(item => item.parent_id);

                  purchaseInvoice = await fetchRelationships(PurchaseInvoice.getRelationsshipByParentId, purchaseReceiptIds, req);
                  if (purchaseInvoice.length > 0) {
                    const purchaseInvoiceIds = purchaseInvoice.map(item => item.parent_id);

                    purchaseCredit = await fetchRelationships(PurchaseCreditmemo.getRelationsshipByParentId, purchaseInvoiceIds, req);
                  }
                }
              }
            }
          }
        }
      }
      else if (base_type === "purchase_enquiry") {
        console.log("purchase_enquiry-base_id:", base_id);
        purchaseEnquiry = await fetchRelationships(PurchaseEnquiry.getRelationsshipById, [base_id], req);
        if (purchaseEnquiry.length > 0) {
          const purchaseEnquiryIds = purchaseEnquiry.map(item => item.parent_id);
          console.log("purchase_enquiry-purchaseEnquiryIds:", purchaseEnquiryIds);
          purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipByParentId, purchaseEnquiryIds, req);
          if (purchaseQuotation.length > 0) {
            const purchaseQuotationIds = purchaseQuotation.map(item => item.parent_id);
            console.log("purchase_enquiry-purchaseQuotationIds:", purchaseQuotationIds);
            purchaseOrder = await fetchRelationships(PurchaseOrder.getRelationsshipByParentId, purchaseQuotationIds, req);
            if (purchaseOrder.length > 0) {

              const purchaseOrderIds = purchaseOrder.map(item => item.parent_id);
              console.log("purchase_enquiry-purchaseOrderIds:", purchaseOrderIds);
              purchaseReceipt = await fetchRelationships(PurchaseReceipt.getRelationsshipByParentId, purchaseOrderIds, req);
              if (purchaseReceipt.length > 0) {
                const purchaseReceiptIds = purchaseReceipt.map(item => item.parent_id);
                console.log("purchase_enquiry-purchaseReceiptIds:", purchaseReceiptIds);
                purchaseInvoice = await fetchRelationships(PurchaseInvoice.getRelationsshipByParentId, purchaseReceiptIds, req);
                if (purchaseInvoice.length > 0) {
                  const purchaseInvoiceIds = purchaseInvoice.map(item => item.parent_id);
                  console.log("purchase_enquiry-purchaseInvoiceIds:", purchaseInvoiceIds);
                  purchaseCredit = await fetchRelationships(PurchaseCreditmemo.getRelationsshipByParentId, purchaseInvoiceIds, req);

                }
              }
            }
          }
          const purchaseIndentIds = purchaseEnquiry.map(item => item.base_id);
          purchaseIndent = await PurchaseIndent.getRelationsshipById(purchaseIndentIds, req);
          console.log("purchase_enquiry-purchaseIndentIds:", purchaseIndentIds);
        }


      }

      else if (base_type === "purchase_quotation") {


        purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipById, [base_id], req);
        const purchaseQuotationIds = purchaseQuotation.map(item => item.parent_id);
        if (purchaseQuotationIds.length > 0) {
          purchaseOrder = await fetchRelationships(PurchaseOrder.getRelationsshipByParentId, purchaseQuotationIds, req);

          const purchaseOrderIds = purchaseOrder.map(item => item.parent_id);
          if (purchaseOrderIds.length > 0) {
            purchaseReceipt = await fetchRelationships(PurchaseReceipt.getRelationsshipByParentId, purchaseOrderIds, req);

            const purchaseReceiptIds = purchaseReceipt.map(item => item.parent_id);
            if (purchaseReceiptIds.length > 0) {
              purchaseInvoice = await fetchRelationships(PurchaseInvoice.getRelationsshipByParentId, purchaseReceiptIds, req);

              const purchaseInvoiceIds = purchaseInvoice.map(item => item.parent_id);
              if (purchaseInvoiceIds.length > 0) {
                purchaseCredit = await fetchRelationships(PurchaseCreditmemo.getRelationsshipByParentId, purchaseInvoiceIds, req);



              }
            }
          }
        }
        const purchaseEnquiryIds = purchaseQuotation.map(item => item.base_id);
        if (purchaseEnquiryIds.length > 0) {
          purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipByParentId, purchaseEnquiryIds, req);
          purchaseEnquiry = await fetchRelationships(PurchaseEnquiry.getRelationsshipById, purchaseEnquiryIds, req);


          const purchaseIndentIds = purchaseEnquiry.map(item => item.base_id);
          if (purchaseIndentIds.length > 0) {
            purchaseIndent = await PurchaseIndent.getRelationsshipById(purchaseIndentIds, req);
          }
        }
      }
      else if (base_type === "purchase_order") {

        purchaseOrder = await fetchRelationships(PurchaseOrder.getRelationsshipById, [base_id], req);
        const purchaseOrderIds = purchaseOrder.map(item => item.parent_id);
        if (purchaseOrderIds.length > 0) {
          purchaseReceipt = await fetchRelationships(PurchaseReceipt.getRelationsshipByParentId, purchaseOrderIds, req);
          const purchaseReceiptIds = purchaseReceipt.map(item => item.parent_id);
          if (purchaseReceiptIds.length > 0) {
            purchaseInvoice = await fetchRelationships(PurchaseInvoice.getRelationsshipByParentId, purchaseReceiptIds, req);
            const purchaseInvoiceIds = purchaseInvoice.map(item => item.parent_id);
            if (purchaseInvoiceIds.length > 0) {
              purchaseCredit = await fetchRelationships(PurchaseCreditmemo.getRelationsshipByParentId, purchaseInvoiceIds, req);



            }
          }
        }
        const purchaseQuotationIds = purchaseOrder.map(item => item.base_id);
        if (purchaseQuotationIds.length > 0) {
          purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipById, purchaseQuotationIds, req);


          const purchaseEnquiryIds = purchaseQuotation.map(item => item.base_id);
          if (purchaseEnquiryIds.length > 0) {
            purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipByParentId, purchaseEnquiryIds, req);
            purchaseEnquiry = await fetchRelationships(PurchaseEnquiry.getRelationsshipById, purchaseEnquiryIds, req);


            const purchaseIndentIds = purchaseEnquiry.map(item => item.base_id);
            if (purchaseIndentIds.length > 0) {
              purchaseIndent = await PurchaseIndent.getRelationsshipById(purchaseIndentIds, req);
            }
          }
        }

      }
      else if (base_type === "purchase_receipt") {
        purchaseReceipt = await fetchRelationships(PurchaseReceipt.getRelationsshipById, [base_id], req);
        const purchaseReceiptIds = purchaseReceipt.map(item => item.parent_id);
        if (purchaseReceiptIds.length > 0) {
          purchaseInvoice = await fetchRelationships(PurchaseInvoice.getRelationsshipByParentId, purchaseReceiptIds, req);
          const purchaseInvoiceIds = purchaseInvoice.map(item => item.parent_id);
          if (purchaseInvoiceIds.length > 0) {
            purchaseCredit = await fetchRelationships(PurchaseCreditmemo.getRelationsshipByParentId, purchaseInvoiceIds, req);


          }
        }

        const purchaseOrderIds = purchaseReceipt.map(item => item.base_id);
        if (purchaseOrderIds.length > 0) {
          purchaseOrder = await fetchRelationships(PurchaseOrder.getRelationsshipById, purchaseOrderIds, req);


          const purchaseQuotationIds = purchaseOrder.map(item => item.base_id);
          if (purchaseQuotationIds.length > 0) {
            purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipById, purchaseQuotationIds, req);


            const purchaseEnquiryIds = purchaseQuotation.map(item => item.base_id);
            if (purchaseEnquiryIds.length > 0) {
              purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipByParentId, purchaseEnquiryIds, req);
              purchaseEnquiry = await fetchRelationships(PurchaseEnquiry.getRelationsshipById, purchaseEnquiryIds, req);


              const purchaseIndentIds = purchaseEnquiry.map(item => item.base_id);
              if (purchaseIndentIds.length > 0) {
                purchaseIndent = await fetchRelationships(PurchaseIndent.getRelationsshipById, purchaseIndentIds, req);
              }
            }
          }
        }

      }
      else if (base_type === "purchase_invoice") {
        purchaseInvoice = await fetchRelationships(PurchaseInvoice.getRelationsshipById, [base_id], req);
        const purchaseInvoiceIds = purchaseInvoice.map(item => item.parent_id);

        purchaseCredit = await fetchRelationships(PurchaseCreditmemo.getRelationsshipByParentId, purchaseInvoiceIds, req);

        const purchaseReceiptIds = purchaseInvoice.map(item => item.base_id);
        purchaseReceipt = await fetchRelationships(PurchaseReceipt.getRelationsshipById, purchaseReceiptIds, req);


        const purchaseOrderIds = purchaseReceipt.map(item => item.base_id);
        purchaseOrder = await fetchRelationships(PurchaseOrder.getRelationsshipById, purchaseOrderIds, req);


        const purchaseQuotationIds = purchaseOrder.map(item => item.base_id);
        purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipById, purchaseQuotationIds, req);


        const purchaseEnquiryIds = purchaseQuotation.map(item => item.base_id);
        purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipByParentId, purchaseEnquiryIds, req);

        purchaseEnquiry = await fetchRelationships(PurchaseEnquiry.getRelationsshipById, purchaseEnquiryIds, req);


        const purchaseIndentIds = purchaseEnquiry.map(item => item.base_id);
        purchaseIndent = await fetchRelationships(PurchaseIndent.getRelationsshipById, purchaseIndentIds, req);

      }
      else if (base_type === "purchase_creditmemo") {


        purchaseCredit = await fetchRelationships(PurchaseCreditmemo.getRelationsshipById, [base_id], req);

        const purchaseInvoiceIds = purchaseCredit.map(item => item.base_id);
        purchaseInvoice = await fetchRelationships(PurchaseInvoice.getRelationsshipById, purchaseInvoiceIds, req);


        const purchaseReceiptIds = purchaseInvoice.map(item => item.base_id);
        purchaseReceipt = await fetchRelationships(PurchaseReceipt.getRelationsshipById, purchaseReceiptIds, req);


        const purchaseOrderIds = purchaseReceipt.map(item => item.base_id);
        purchaseOrder = await fetchRelationships(PurchaseOrder.getRelationsshipById, purchaseOrderIds, req);


        const purchaseQuotationIds = purchaseOrder.map(item => item.base_id);
        purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipById, purchaseQuotationIds, req);


        const purchaseEnquiryIds = purchaseQuotation.map(item => item.base_id);
        purchaseQuotation = await fetchRelationships(PurchaseQuotation.getRelationsshipByParentId, purchaseEnquiryIds, req);
        purchaseEnquiry = await fetchRelationships(PurchaseEnquiry.getRelationsshipById, purchaseEnquiryIds, req);


        const purchaseIndentIds = purchaseEnquiry.map(item => item.base_id);
        purchaseIndent = await fetchRelationships(PurchaseIndent.getRelationsshipById, purchaseIndentIds, req);

      }

      const purchaseOrderIds1 = purchaseOrder.map(item => item.parent_id);
      if (purchaseOrderIds1) {
        //console.log("purchaseOrderIds1", purchaseOrderIds1[0]);
        const po = await PurchaseOrder.getById(purchaseOrderIds1[0], req);
        console.log("po:", po)
        if (po) {
          const bp = await BusinessPartner.getById(po.vendor_id, req);
          // console.log("bp:", bp)
          businessPartner.push({
            id: 'bp' + bp.id,
            parent_id: bp.id,
            data_id: bp.code,
            data_name: bp.name,
          })
        }
      }
      // Add similar logic for other base_type conditions
      dataMap[0].nodes = businessPartner;
      dataMap[1].nodes = purchaseIndent;
      dataMap[2].nodes = purchaseEnquiry;
      dataMap[3].nodes = purchaseQuotation;
      dataMap[4].nodes = purchaseOrder;
      dataMap[5].nodes = purchaseReceipt;
      dataMap[6].nodes = purchaseInvoice;
      dataMap[7].nodes = purchaseCredit;
      //console.log("purchaseEnquiry:", purchaseEnquiry)
      //console.log("purchaseQuotation:", purchaseQuotation)
      // console.log("dataMap:", dataMap)
      const getNodes = (type) => dataMap.find(d => d.id === type)?.nodes || [];

      getNodes('po').forEach(order => {
        if (order.vendor_id) {
          relationships.push({
            startId: `bp${order.vendor_id}`,
            endId: `po${order.parent_id}`
          });
        }
      });

      const relationshipChain = [
        { from: 'pi', to: 'pe', key: 'parent_id' },  // Indent → Enquiry
        { from: 'pe', to: 'pq', key: 'parent_id' },  // Enquiry → Quotation
        { from: 'pq', to: 'po', key: 'parent_id' },  // Quotation → Order
        { from: 'po', to: 'pr', key: 'parent_id' },  // Order → Receipt
        { from: 'pr', to: 'piv', key: 'parent_id' }, // Receipt → Invoice
        { from: 'piv', to: 'pcm', key: 'parent_id' } // Invoice → Credit Memo
      ];

      relationshipChain.forEach(({ from, to, key }) => {
        getNodes(from).forEach(sourceDoc => {
          getNodes(to)
            .filter(targetDoc => targetDoc.base_id === sourceDoc[key])
            .forEach(targetDoc => {
              relationships.push({
                startId: `${from}${sourceDoc.parent_id}`,
                endId: `${to}${targetDoc.parent_id}`
              });
            });
        });
      });

      // Example of how to iterate through data and set relationships
      // dataMap[1].nodes.forEach(indent => {
      //   const enquiry = dataMap[2].nodes.find(enquiry => enquiry.base_id === indent.parent_id);
      //   if (enquiry) {
      //     relationships.push({ startId: `pi${indent.parent_id}`, endId: `pe${enquiry.parent_id}` });

      //     const quotations = dataMap[3].nodes.filter(quotation => quotation.base_id === enquiry.parent_id);
      //     quotations.forEach(quotation => {
      //       relationships.push({ startId: `pe${enquiry.parent_id}`, endId: `pq${quotation.parent_id}` });

      //       const order = dataMap[4].nodes.find(order => order.base_id === quotation.parent_id);
      //       if (order) {
      //         relationships.push({ startId: `pq${quotation.parent_id}`, endId: `po${order.parent_id}` });

      //         const receipts = dataMap[5].nodes.filter(receipt => receipt.base_id === order.parent_id);
      //         if (receipts) {
      //           receipts.forEach(receipt => {
      //             relationships.push({ startId: `po${order.parent_id}`, endId: `pr${receipt.parent_id}` });

      //             const invoice = dataMap[6].nodes.find(invoice => invoice.base_id === receipt.parent_id);
      //             if (invoice) {
      //               relationships.push({ startId: `pr${receipt.parent_id}`, endId: `piv${invoice.parent_id}` });

      //               const creditmemo = dataMap[7].nodes.find(creditmemo => creditmemo.base_id === invoice.parent_id);
      //               if (creditmemo) {
      //                 relationships.push({ startId: `piv${invoice.parent_id}`, endId: `pcm${creditmemo.parent_id}` });
      //               }
      //             }
      //           });
      //         }
      //       }
      //     });
      //   }
      // });

      //console.log("relationships:", relationships)

      res.status(200).json({ status: 'success', data: dataMap, relationship: relationships });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const serialnoTranscationReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      //let warehouse_id = req.body.warehouse_id;
      //ids = "All";
      const serialItems = await SerialnoSetup.getByBaseId(data.base_type, data.base_id, req);
      for (let index = 0; index < serialItems.length; index++) {
        const element = serialItems[index];
        if (data.base_type == "purchase_receipt") {
          const items = await PurchaseReceiptItems.getById(element.base_line_id, req);
          const itemsdetails = await Items.getById(items.item_id);
          items.item_name = itemsdetails.name;
          element.items = items;


          const doc_details = await PurchaseReceipt.getById(element.base_id, req);
          console.log("doc_details:", doc_details);
          //element.doc_details = doc_details;
          element.doc_no = "PR " + doc_details.receipt_no;
          element.doc_date = doc_details.receipt_date;
          element.vendor = await BusinessPartner.getById(doc_details.vendor_id, req);
          element.allocated = "";
          element.direction = "In";
        }

        // const  warehouses = await Stocks.getWarehouesByIds(element.item_id, warehouse_id);
        // if(warehouses.length > 0)
        // {
        //   for (let wi = 0; wi < warehouses.length; wi++) {
        //     const whelement = warehouses[wi];
        //     const  details = await Stocks.getStockDetailsById(element.item_id, whelement?.warehouse_id);
        //     whelement.details = details;

        //   }
        // }
        // element.warehouses = warehouses;

      }

      res.status(200).json({ status: 'success', data: serialItems });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const batchnoTranscationReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      //let warehouse_id = req.body.warehouse_id;
      //ids = "All";
      const serialItems = await BatchesSetup.getByBaseId(data.base_type, data.base_id, req);
      for (let index = 0; index < serialItems.length; index++) {
        const element = serialItems[index];
        if (data.base_type == "purchase_receipt") {
          const items = await PurchaseReceiptItems.getById(element.base_line_id, req);
          const itemsdetails = await Items.getById(items.item_id);
          items.item_name = itemsdetails.name;
          element.items = items;

          const doc_details = await PurchaseReceipt.getById(element.base_id, req);
          console.log("doc_details:", doc_details);
          //element.doc_details = doc_details;
          element.doc_no = "PR " + doc_details.receipt_no;
          element.doc_date = doc_details.receipt_date;
          element.vendor = await BusinessPartner.getById(doc_details.vendor_id, req);
          element.allocated = "";
          element.direction = "In";
        }

        // const  warehouses = await Stocks.getWarehouesByIds(element.item_id, warehouse_id, req);
        // if(warehouses.length > 0)
        // {
        //   for (let wi = 0; wi < warehouses.length; wi++) {
        //     const whelement = warehouses[wi];
        //     const  details = await Stocks.getStockDetailsById(element.item_id, whelement?.warehouse_id, req);
        //     whelement.details = details;

        //   }
        // }
        // element.warehouses = warehouses;

      }

      res.status(200).json({ status: 'success', data: serialItems });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getInvAuditReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let warehouse_id = req.body.warehouse_id;
      //ids = "All";
      const stocksItems = await Stocks.getItemsByIds(data, req);
      for (let index = 0; index < stocksItems.length; index++) {
        const element = stocksItems[index];
        const warehouses = await Stocks.getWarehouesByIds(element.item_id, warehouse_id, req);
        if (warehouses.length > 0) {
          for (let wi = 0; wi < warehouses.length; wi++) {
            const whelement = warehouses[wi];
            const details = await Stocks.getStockDetailsById(element.item_id, whelement?.warehouse_id, data.dateFrom, data.dateTo, req);
            whelement.details = details;

          }
        }
        element.warehouses = warehouses;

      }

      res.status(200).json({ status: 'success', data: stocksItems });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getPurhcaseOrderReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const start_date = req.body.startDate;
      const end_date = req.body.endDate;
      const supplier_id = req.body.supplier_id;
      const item_id = req.body.item_id;
      const location_id = req.body.location_id;
      const project_id = req.body.project_id;
      const type = req.body.type;
      const data = await PurchaseOrder.getPurchaseOrderReport(start_date, end_date, supplier_id, item_id, location_id, project_id, type, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getSalesOrderReport = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {

//       const dataFilter = req.body;
//       const data = await SalesOrder.getSalesOrderReport(dataFilter, req);
//        if (data && data.length > 0) {
//         data.forEach(order => {
//           // Initialize totals
//           let committedQty = 0;
//           let deliveryRemainingQty = 0;

//           // Check if order has items
//           if (order.items && Array.isArray(order.items)) {
//             order.items.forEach(item => {
//               // Only consider items where delivery_status = 1 (not delivered)
//               if (item.delivery_status === 1) {
//                 // Add quantity to committed quantity
//                 committedQty += parseFloat(item.quantity || 0);

//                 // Add remaining quantity for delivery
//                 deliveryRemainingQty += parseFloat(item.delivery_remaining_qty || item.remaining_qty || 0);
//               }

//             });
//           }

//           // Add calculated fields to the order
//           // order.committed_qty = committedQty;
//           order.committed_qty = deliveryRemainingQty;
//           order.delivery_remaining_qty = deliveryRemainingQty;
//         });
//       }
//       res.status(200).json({ status: 'success', data: data });

//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };
const getSalesOrderReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await SalesOrder.getSalesOrderReport(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesDelivery = await SalesDelivery.getById(id, req);
      const owner = await Employee.getById(salesDelivery.owner_id, req);
      const customer = await BusinessPartner.getById(salesDelivery.customer_id, req);
      const contactPersons = await BPContactPerson.getByBpId(salesDelivery.customer_id, req);
      customer.contactPersons = contactPersons;
      const bp_project = await BpProject.getById(salesDelivery.bp_project_id, req);
      salesDelivery.owner = owner;
      salesDelivery.customer = customer;
      salesDelivery.bp_project = bp_project;
      const items = await SalesDeliveryItems.getByDeliveryId(id, req);
      salesDelivery.items = items;
      const attachments_list = await Files.getByParentId('sales_delivery', id, req);
      salesDelivery.attachments_list = attachments_list;
      if (salesDelivery) {
        res.status(200).json({ status: 'success', data: salesDelivery });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales Delivery not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesOrderRegisterReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await SalesOrder.getSalesOrderRegisterReport(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesEnquiryBranchReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user?.id;
      const dataFilter = req.body;
      const data = await SalesEnquiry.getSalesEnquiryBranchReport(dataFilter, userId, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesQuotationBranchReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user?.id;
      const dataFilter = req.body;
      const data = await SalesQuotation.getSalesQuotationBranchReport(dataFilter, userId, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesOrderBranchReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user?.id;
      const dataFilter = req.body;
      const data = await SalesOrder.getSalesOrderBranchReport(dataFilter, userId, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesOrderConsolidateReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user?.id;
      const dataFilter = req.body;
      const data = await SalesOrder.getSalesOrderConsolidateReport(dataFilter, userId, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesInvoiceBranchReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user?.id;
      const dataFilter = req.body;
      const data = await SalesInvoice.getSalesInvoiceBranchReport(dataFilter, userId, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesCreditBranchReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user?.id;
      const dataFilter = req.body;
      const data = await SalesCredit.getSalesCreditBranchReport(dataFilter, userId, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getPurchaseCreditReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const userId = req.user?.id;
      const dataFilter = req.body;
      const data = await PurchaseCreditmemo.getPurchaseCreditReport(dataFilter, userId, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};




const getDropdownData = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const payment_terms_list = await PaymentTerm.getAllDropDown(req);
      const sales_emp_list = await Employee.getAllDropDown(req);
      const cost_center_list = await CostCenter.getAllDropDown(req);
      const uom_group_list = await UomGroup.getAllDropDown(req);
      const item_list = await Items.getAllDropDown(req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      const tax_group_list = await TaxGroups.getAllDropDown('Output Tax', req);
      const currency_list = await Currency.getAllDropDown(req);
      var data = {
        currency_list,
        warehouse_list,
        sales_emp_list,
        payment_terms_list,
        cost_center_list,
        uom_group_list,
        item_list,
        tax_group_list,
      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}

const getBalanceSheet = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;

      const data = await JournalEntry.getBalanceSheet(dataFilter, req);

      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getTrialBalance = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const data = await JournalEntry.getTrialBalance(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getProfitLossStatement = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const data = await JournalEntry.getProfitLossStatement(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFleetHistoryReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      let data;
      dataFilter.status = 'Closed';

      console.log(dataFilter.type);
      if (dataFilter.type == "Maintenance") {
        data = await MaintenanceCarriedOut.getFleetHistoryReport(dataFilter, req);
      }
      else if (dataFilter.type == "Jobcard") {
        data = await Jobcard.getFleetHistoryReport(dataFilter, req);
      }

      for (let index = 0; index < data?.records.length; index++) {
        const element = data.records[index];
        // const operator = await Employee.getById(element.operator_id, req);
        // if (operator) {
        //     operator.name = operator.last_name + " " + operator.first_name;
        // }
        // element.operator = operator;
        const location = await Location.getById(element.location_id, req);
        element.location = location;
        //const category = await VehicleCategory.getById(element.category_id, req);
        // element.category = category;

        const technician = await Employee.getById(element.technician_id, req);
        if (technician) {
          technician.name = technician.last_name + " " + technician.first_name;
        }
        element.technician = technician;

      }

      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getVehicleEquipmentReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      let data;
      if (dataFilter.type_id == 3) {
        data = await Vehicles.getFleetReport(dataFilter, req);
      }
      else if (dataFilter.type_id != 3) {
        data = await Machine.getFleetReport(dataFilter, req);
      }

      for (let index = 0; index < data?.records.length; index++) {
        const element = data.records[index];
        // const operator = await Employee.getById(element.operator_id);
        // if (operator) {
        //     operator.name = operator.last_name + " " + operator.first_name;
        // }
        // element.operator = operator;
        // const location = await Location.getById(element.location_id);
        // element.location = location;
        //const category = await VehicleCategory.getById(element.category_id);
        // element.category = category;

        // const technician = await Employee.getById(element.technician_id);
        // if (technician) {
        //     technician.name = technician.last_name + " " + technician.first_name;
        // }
        // element.technician = technician;

      }

      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getVehicleJobcardReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      let data;
      // if(dataFilter.type_id==3)
      // {
      //   data = await Jobcard.getVehicleJobcardReport(dataFilter);
      // }
      // else if(dataFilter.type_id != 3)
      // {
      //   data = await Jobcard.getVehicleJobcardReport(dataFilter);
      // }

      data = await Jobcard.getVehicleJobcardReport(dataFilter, req);
      for (let index = 0; index < data?.records.length; index++) {
        const element = data.records[index];

        // const operator = await Employee.getById(element.operator_id);
        // if (operator) {
        //     operator.name = operator.last_name + " " + operator.first_name;
        // }
        // element.operator = operator;
        const fleet = await Items.getById(element.vehicle_id, req);
        element.fleet_no = fleet.item_no;

        const location = await Location.getById(element.location_id, req);
        element.location = location;
        const jobcardItems = await JobcardItems.getByParentId(element.id, req);
        const part_name = jobcardItems.map(item => item.item_name).join(', ');

        element.parts = part_name;

        const technician = await Employee.getById(element.technician_id, req);
        if (technician) {
          technician.name = technician.last_name + " " + technician.first_name;
        }
        element.technician = technician;

      }

      const fleet_details = await Vehicles.getByRegNo(dataFilter.search, req);
      data.fleet_details = fleet_details;
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};




function groupByGroupCode(data) {
  const grouped = {};

  data.forEach(item => {
    const group = item.group_code;

    if (!grouped[group]) {
      grouped[group] = {
        group_code: group,
        costDetails: [],
        subtotal: {
          budget_cost: 0,
          total_committed_cost: 0,
          total_utilized_cost: 0,
          available_committed_cost: 0,
          other_actual_cost: 0,
          total_cost: 0,
          balance_budget: 0,
          progress_budget: 0,
          progress_utilized: 0
        },
        showCostChildren: false
      };
    }

    grouped[group].costDetails.push(item);

    // Add to subtotal
    grouped[group].subtotal.budget_cost += item.budget_cost || 0;
    grouped[group].subtotal.total_committed_cost += item.total_committed_cost || 0;
    grouped[group].subtotal.total_utilized_cost += item.total_utilized_cost || 0;
    grouped[group].subtotal.available_committed_cost += item.available_committed_cost || 0;
    grouped[group].subtotal.other_actual_cost += item.other_actual_cost || 0;
    grouped[group].subtotal.total_cost += item.total_cost || 0;
    grouped[group].subtotal.balance_budget += item.balance_budget || 0;
    grouped[group].subtotal.progress_budget += item.progress_budget || 0;
    grouped[group].subtotal.progress_utilized += item.progress_utilized || 0;
  });

  return Object.values(grouped);
}


const getJobCostingReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const project_details = await JobCosting.getByProjectId(dataFilter.search, req);
      const sales_delivery = await SalesDelivery.getSalesDeiveryByProject(project_details.project_id, req);
      const sales_order = await SalesOrder.getSalesOrderByProject(project_details.project_id, req);

      const deliveryAmt = parseFloat(sales_delivery?.total_amount) || 0;
      const orderAmt = parseFloat(sales_order?.total_amount) || 0;
      const progress_percent = orderAmt === 0 ? 0 : (deliveryAmt / orderAmt);

      const calcFields = async (element) => {
        const budget_cost = element.total_cost;
        element.budget_cost = budget_cost;
        element.progress_percent = progress_percent;
        element.progress_budget = budget_cost * progress_percent;
        const total_committed_cost = await PurchaseOrder.getPurhcaseOrderByProjectCostcenter(element.project_id, element.costcenter_id, req);
        const total_utilized_cost = await PurchaseInvoice.getPurhcaseInvoiceByProjectCostcenter(element.project_id, element.costcenter_id, req);
        const other_actual_cost = 0;

        element.total_committed_cost = total_committed_cost || 0;
        element.total_utilized_cost = total_utilized_cost || 0;
        element.available_committed_cost = total_committed_cost - total_utilized_cost;
        element.other_actual_cost = other_actual_cost;
        element.progress_utilized = total_utilized_cost + other_actual_cost;
        element.total_cost = total_committed_cost + other_actual_cost;
        element.balance_budget = budget_cost - element.total_cost;
      };

      const direct_cost_raw = await JobCostingDirect.getJobCostingReport(dataFilter, req);
      const indirect_cost_raw = await JobCostingIndirect.getJobCostingReport(dataFilter, req);

      for (const item of [...direct_cost_raw, ...indirect_cost_raw]) {
        await calcFields(item);
      }

      const data = [
        {
          name: 'Direct Cost',
          child: groupByGroupCode(direct_cost_raw),
          showGroupChildren: false
        },
        {
          name: 'In-Direct Cost',
          child: groupByGroupCode(indirect_cost_raw),
          showGroupChildren: false
        }
      ];

      res.status(200).json({ status: 'success', data, project_details });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getBankTransferReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const data = await PayrollProcess.getBankTransferReport(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



const getLPOYearlySummary = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const year = req.body.year;
      const location_id = req.body.location_id;
      const warehouse_id = req.body.warehouse_id;
      const project_id = req.body.project_id;
      const data = await PurchaseOrder.getLPOYearlySummary(year, location_id, warehouse_id, project_id, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getLPOMonthlySummary = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const year = req.body.year;
      const month = req.body.month;
      const data = await PurchaseOrder.getLPOMonthlySummary(year, month, req);
      // Get formatted data
      const transformedData = pivotData(data);
      //console.table(transformedData);

      res.status(200).json({ status: 'success', data: transformedData });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getSaleEnquiryMonthlySummary = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const year = req.body.year;
      const month = req.body.month;
      const data = await SalesEnquiry.getSaleEnquiryMonthlySummary(year, month, req);
      // Get formatted data
      //const transformedData = pivotData(data);
      //console.table(transformedData);

      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getSaleEnquiryMonthlyYearlySummary = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      // Destructure all fields coming from the frontend
      const { fromYear, toYear, month, year, groupBy } = req.body;

      console.log('➡️ Received Filters:', { fromYear, toYear, month, year, groupBy });

      // Pass the filters to your model function
      const data = await SalesEnquiry.getSaleEnquiryMonthlyYearlySummary({
        fromYear,
        toYear,
        month,
        year,
        groupBy
      }, req);

      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    console.error("❌ Error:", error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};
//  New Customer Aging Report
const getCustomerAging = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const {
        businessPartnerID,
        agingDate,
        intervalType,
        intervals,
        dateType,
        fromDate,
        toDate,
        branch_showroom_id,
        sales_emp_id,
        group_id
      } = req.body;


      console.log('➡️ Received Filters:', {
        businessPartnerID,
        agingDate,
        intervalType,
        intervals,
        dateType,
        fromDate,
        toDate,
        branch_showroom_id,
        sales_emp_id
      });

      const { invoices: rawData, openingBalances, invoicePayments, openingBalancePayments, summary } = await SalesInvoice.getCustomerAging(
        {
          businessPartnerID,
          agingDate,
          intervalType,
          intervals,
          dateType,
          fromDate,
          toDate,
          branch_showroom_id,
          sales_emp_id
        },
        req
      );

      // One row per customer, computed once in SQL (Recordset 5) instead of
      // being reconstructed client-side — this is the authoritative source
      // for debit/collected/closing/aging figures shown in the report.
      const summaryMap = {};
      (summary || []).forEach(row => {
        summaryMap[row.customer_code] = row;
      });

      const openingBalanceMap = {};
      (openingBalances || []).forEach(row => {
        openingBalanceMap[row.customer_code] = {
          opening_balance: Number(row.opening_balance) || 0,
          salesPerson: row.SalesPerson || null,
          branchName: row.BranchName || null
        };
      });

      const openingBalancePaymentMap = {};
      (openingBalancePayments || []).forEach(row => {
        openingBalancePaymentMap[row.customer_code] = {
          collected_amount: Number(row.opening_balance_collected) || 0,
          incoming_no: row.incoming_no || null,
          incoming_payment_id: row.incoming_payment_id || null
        };
      });

      const paymentMap = {};
      (invoicePayments || []).forEach(row => {
        paymentMap[row.invoice_id] = {
          collected_amount: Number(row.collected_amount) || 0,
          incoming_no: row.incoming_no || null,
          incoming_payment_id: row.incoming_payment_id || null
        };
      });


      console.log('🔍 Raw Data from SQL (first 3 rows):');
      console.table(rawData.slice(0, 3));

      const customersMap = {};


      rawData.forEach(item => {
        if (item.type === 'Opening Balance') {
          console.log('🔎 RAW Opening Balance row from SQL:', item);
        }
        const custKey = item.customer_code;

        if (!customersMap[custKey]) {
          const obPayment = openingBalancePaymentMap[item.customer_code] || null;
          const obInfo = openingBalanceMap[item.customer_code] || null;
          customersMap[custKey] = {
            businessPartnerID: item.businessPartnerID,
            customer_code: item.customer_code,
            customer_name: item.customer_name,
            opening_balance: obInfo ? obInfo.opening_balance : 0,
            SalesPerson: obInfo ? obInfo.salesPerson : null,
            BranchName: item.BranchName || (obInfo ? obInfo.branchName : null),
            opening_balance_collected: obPayment ? obPayment.collected_amount : 0,
            opening_incoming_no: obPayment ? obPayment.incoming_no : null,
            opening_incoming_payment_id: obPayment ? obPayment.incoming_payment_id : null,
            documents: []
          };
        }


        let debit_amount = 0;
        let credit_amount = 0;

        if (item.type === 'Invoice' || item.type === 'Opening Balance' || item.type === 'Outgoing Payment') {
          debit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Advance Payment' || item.type === 'Credit Memo') {
          credit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Incoming Payment (On Account)') {
          credit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Journal Entry') {
          const bal = Number(item.balance_due) || 0;
          debit_amount = bal > 0 ? bal : 0;
          credit_amount = bal < 0 ? Math.abs(bal) : 0;
        }

        const doc = {
          doc_id: item.id,
          doc_no: item.doc_no,
          doc_date: item.doc_date,
          posting_date: item.posting_date,
          due_date: item.due_date,
          customer_ref_no: item.customer_ref_no,
          customer_order_no: item.customer_order_no,
          type: item.type,
          doc_total: Number(item.doc_total) || 0,
          balance_due: Number(item.balance_due) || 0,
          debit_amount,
          credit_amount,
          credit_other_amount: (item.type === 'Credit Memo' || item.type === 'Journal Entry') ? credit_amount : 0,
          collected_amount: (item.type === 'Credit Memo' || item.type === 'Incoming Payment (On Account)' || item.type === 'Invoice')
            ? (Number(item.doc_total) || 0) - Math.abs(Number(item.balance_due) || 0)
            : (paymentMap[item.id]?.collected_amount || 0),
          incoming_no: paymentMap[item.id]?.incoming_no || null,
          incoming_payment_id: paymentMap[item.id]?.incoming_payment_id || null,
          no_of_days: Number(item.DateDiff) || 0,
          future_rem_balance: Number(item.future_rem_balance) || 0,
          aging_1: Number(item.aging_1) || 0,
          aging_2: Number(item.aging_2) || 0,
          aging_3: Number(item.aging_3) || 0,
          aging_4: Number(item.aging_4) || 0,
          aging_5: Number(item.aging_5) || 0,
          SalesPerson: item.SalesPerson,
          BranchName: item.BranchName,
          remarks: item.remarks
        };


        console.log('📄 Document Record:', {
          doc_no: doc.doc_no,
          balance_due: doc.balance_due,
          aging_1: doc.aging_1,
          aging_2: doc.aging_2,
          aging_3: doc.aging_3,
          aging_4: doc.aging_4,
          aging_5: doc.aging_5,
          SalesPerson: doc.SalesPerson,
          BranchName: doc.BranchName,
          remarks: doc.remarks
        });

        customersMap[custKey].documents.push(doc);
      });

      (openingBalances || []).forEach(row => {
        const custKey = row.customer_code;
        const branchMatches = !branch_showroom_id || String(row.BranchId) === String(branch_showroom_id);
        if (!customersMap[custKey] && branchMatches) {
          const opening_balance = Number(row.opening_balance) || 0;
          const obPayment = openingBalancePaymentMap[custKey] || null;
          const opening_balance_collected = obPayment ? obPayment.collected_amount : 0;
          if (opening_balance - opening_balance_collected !== 0) {
            customersMap[custKey] = {
              businessPartnerID: row.businessPartnerID,
              customer_code: row.customer_code,
              customer_name: row.customer_name,
              opening_balance,
              SalesPerson: row.SalesPerson || null,
              BranchName: row.BranchName || null,
              opening_balance_collected,
              opening_incoming_no: obPayment ? obPayment.incoming_no : null,
              opening_incoming_payment_id: obPayment ? obPayment.incoming_payment_id : null,
              documents: []
            };
          }
        }
      });

      // ============================================================
      // Split a customer whose Invoice documents were raised under
      // more than one distinct (Sales Employee, Branch) combo.
      // - The combo with the most invoices keeps the customer's real
      //   opening balance and ALL non-invoice documents (credit memo,
      //   advance payment, journal entry, opening balance row).
      // - Every other distinct combo becomes its own extra row,
      //   starting at zero opening balance, holding only its own
      //   invoice(s) - debit/credit/collected/closing balance and
      //   aging are tracked completely independently for that row.
      // - Customers with 0 or 1 distinct invoice combos pass through
      //   untouched - identical to previous behavior.
      // ============================================================
      // let splitRows = [];

      // Object.values(customersMap).forEach(customer => {
      //   const invoiceDocs = customer.documents.filter(d => d.type === 'Invoice');
      //   const nonInvoiceDocs = customer.documents.filter(d => d.type !== 'Invoice');

      //   const groups = {};
      //   const groupOrder = [];
      //   invoiceDocs.forEach(doc => {
      //     const key = `${doc.SalesPerson || ''}|||${doc.BranchName || ''}`;
      //     if (!groups[key]) {
      //       groups[key] = { docs: [] };
      //       groupOrder.push(key);
      //     }
      //     groups[key].docs.push(doc);
      //   });

      //   if (groupOrder.length <= 1) {
      //     if (invoiceDocs.length > 0 && invoiceDocs[0].BranchName) {
      //       customer.BranchName = invoiceDocs[0].BranchName;
      //     }
      //     splitRows.push(customer);
      //     return;
      //   }

      //   let primaryKey = groupOrder[0];
      //   groupOrder.forEach(key => {
      //     if (groups[key].docs.length > groups[primaryKey].docs.length) primaryKey = key;
      //   });

      //   const primaryBranchName = groups[primaryKey].docs[0]?.BranchName || customer.BranchName;
      //   splitRows.push({
      //     ...customer,
      //     BranchName: primaryBranchName,
      //     documents: [...nonInvoiceDocs, ...groups[primaryKey].docs]
      //   });

      //   groupOrder.forEach(key => {
      //     if (key === primaryKey) return;
      //     const groupBranchName = groups[key].docs[0]?.BranchName || customer.BranchName;
      //     splitRows.push({
      //       businessPartnerID: customer.businessPartnerID,
      //       customer_code: customer.customer_code,
      //       customer_name: customer.customer_name,
      //       opening_balance: 0,
      //       SalesPerson: customer.SalesPerson,
      //       BranchName: groupBranchName,
      //       opening_balance_collected: 0,
      //       opening_incoming_no: null,
      //       opening_incoming_payment_id: null,
      //       documents: groups[key].docs
      //     });
      //   });
      // });

      let splitRows = Object.values(customersMap);

      // Any customer the SQL summary flagged as non-zero but that has no line
      // items/opening-balance anchor in customersMap (e.g. their only activity
      // is outside the document types walked above) still needs a row.
      Object.keys(summaryMap).forEach(code => {
        if (!customersMap[code]) {
          const s = summaryMap[code];
          splitRows.push({
            businessPartnerID: null,
            customer_code: s.customer_code,
            customer_name: s.customer_name,
            opening_balance: Number(s.opening_balance) || 0,
            SalesPerson: s.sales_executive_bp || null,
            BranchName: s.BranchName || null,
            opening_balance_collected: 0,
            opening_incoming_no: null,
            opening_incoming_payment_id: null,
            documents: []
          });
        }
      });

      splitRows.forEach(customer => {
        customer.documents.sort((a, b) => {
          const dateA = new Date(a.doc_date || a.posting_date || a.due_date);
          const dateB = new Date(b.doc_date || b.posting_date || b.due_date);
          return dateA - dateB;
        });

        // Keep the original running balance chain — used only for each
        // document's own opening_balance in the expand/drill-down view.
        let runningBalance = (customer.opening_balance || 0) - (customer.opening_balance_collected || 0);
        customer.documents.forEach(doc => {
          doc.opening_balance = runningBalance;
          const net = (doc.debit_amount || 0) - (doc.credit_amount || 0);
          runningBalance += net;
        });

        // One row per customer: debit/collected/closing/aging figures come
        // straight from the SP's own summary (Recordset 5), computed once in
        // SQL from #lines/#opening — not reconstructed here or on the
        // frontend, which is what previously let a payment reconciled against
        // a DIFFERENT customer's documents (see getCustomerAging_new's IP
        // aging block) silently distort this customer's own totals.
        const s = summaryMap[customer.customer_code] || null;
        if (s) {
          customer.SalesPerson = s.sales_executive_bp || customer.SalesPerson;
          customer.invoice_sales_employee = s.invoice_sales_employee || '';
          customer.BranchName = s.BranchName || customer.BranchName;
          customer.opening_balance = Number(s.opening_balance) || 0;
          customer.closing_balance = Number(s.closing_balance) || 0;
          customer.totals = { debit_amount: Number(s.debit_amount) || 0, collected_amount: Number(s.collected_amount) || 0 };
          Object.keys(s).forEach(k => {
            if (k.startsWith('aging_')) customer.totals[k] = Number(s[k]) || 0;
          });
        } else {
          customer.closing_balance = 0;
          customer.totals = { debit_amount: 0, collected_amount: 0 };
        }
      });

      const customers = splitRows.filter(
        c => Math.abs(Number(c.closing_balance)) > 0.005
      );

      console.log('✅ Final grouped customers:', customers.length);
      console.log('📦 First customer sample:', JSON.stringify(customers[0], null, 2));

      res.status(200).json({ status: 'success', data: customers });
    });
  } catch (error) {
    console.error('❌ Error in getCustomerReceviableAging:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};




const getCustomerReceviableAging = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const {
        businessPartnerID,
        agingDate,
        intervalType,
        intervals,
        dateType,
        fromDate,
        toDate,
        branch_showroom_id,
        sales_emp_id,
        group_id
      } = req.body;

      console.log('➡️ Received Filters:', {
        businessPartnerID,
        agingDate,
        intervalType,
        intervals,
        dateType,
        fromDate,
        toDate,
        branch_showroom_id,
        sales_emp_id
      });

      // 🔹 Fetch data from model
      const { invoices: rawData, openingBalances, invoicePayments, openingBalancePayments } = await SalesInvoice.getCustomerReceviableAging(
        {
          businessPartnerID,
          agingDate,
          intervalType,
          intervals,
          dateType,
          fromDate,
          toDate,
          branch_showroom_id,
          sales_emp_id
        },
        req
      );

      // 🔹 Build a quick lookup: customer_code -> opening_balance
      const openingBalanceMap = {};
      (openingBalances || []).forEach(row => {
        openingBalanceMap[row.customer_code] = Number(row.opening_balance) || 0;
      });

      // 🔹 NEW: Build a quick lookup: customer_code -> in-period payment collected against BP Opening
      const openingBalancePaymentMap = {};
      (openingBalancePayments || []).forEach(row => {
        openingBalancePaymentMap[row.customer_code] = {
          collected_amount: Number(row.opening_balance_collected) || 0,
          incoming_no: row.incoming_no || null,
          incoming_payment_id: row.incoming_payment_id || null
        };
      });

      // 🔹 Build a quick lookup: invoice_id -> collected amount / incoming payment info
      const paymentMap = {};
      (invoicePayments || []).forEach(row => {
        paymentMap[row.invoice_id] = {
          collected_amount: Number(row.collected_amount) || 0,
          incoming_no: row.incoming_no || null,
          incoming_payment_id: row.incoming_payment_id || null
        };
      });

      // ✅ DEBUG: Print first few rows
      console.log('🔍 Raw Data from SQL (first 3 rows):');
      console.table(rawData.slice(0, 3)); // prints as table for easy view

      const customersMap = {};

      // rawData.forEach(item => {
      //   const custKey = item.customer_code;
      rawData.forEach(item => {
        if (item.type === 'Opening Balance') {
          console.log('🔎 RAW Opening Balance row from SQL:', item);
        }
        const custKey = item.customer_code;

        if (!customersMap[custKey]) {
          const obPayment = openingBalancePaymentMap[item.customer_code] || null;
          customersMap[custKey] = {
            businessPartnerID: item.businessPartnerID,
            customer_code: item.customer_code,
            customer_name: item.customer_name,
            opening_balance: openingBalanceMap[item.customer_code] || 0,
            opening_balance_collected: obPayment ? obPayment.collected_amount : 0,        // NEW
            opening_incoming_no: obPayment ? obPayment.incoming_no : null,                // NEW
            opening_incoming_payment_id: obPayment ? obPayment.incoming_payment_id : null,// NEW
            documents: []
          };
        }

        // 🔹 Derive debit / credit columns based on document type
        let debit_amount = 0;
        let credit_amount = 0;

        if (item.type === 'Invoice' || item.type === 'Opening Balance') {
          debit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Advance Payment' || item.type === 'Credit Memo') {
          credit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Incoming Payment (On Account)') {
          credit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Journal Entry') {
          const bal = Number(item.balance_due) || 0;
          debit_amount = bal > 0 ? bal : 0;
          credit_amount = bal < 0 ? Math.abs(bal) : 0;
        }

        const doc = {
          doc_id: item.id,
          doc_no: item.doc_no,
          doc_date: item.doc_date,
          posting_date: item.posting_date,
          due_date: item.due_date,
          customer_ref_no: item.customer_ref_no,
          customer_order_no: item.customer_order_no,
          type: item.type,
          doc_total: Number(item.doc_total) || 0,
          balance_due: Number(item.balance_due) || 0,
          debit_amount,
          credit_amount,
          collected_amount: (item.type === 'Credit Memo' || item.type === 'Incoming Payment (On Account)')
            ? (Number(item.doc_total) || 0) - Math.abs(Number(item.balance_due) || 0)
            : (paymentMap[item.id]?.collected_amount || 0),
          incoming_no: paymentMap[item.id]?.incoming_no || null,
          incoming_payment_id: paymentMap[item.id]?.incoming_payment_id || null,
          no_of_days: Number(item.DateDiff) || 0,
          future_rem_balance: Number(item.future_rem_balance) || 0,
          aging_1: Number(item.aging_1) || 0,
          aging_2: Number(item.aging_2) || 0,
          aging_3: Number(item.aging_3) || 0,
          aging_4: Number(item.aging_4) || 0,
          aging_5: Number(item.aging_5) || 0,
          SalesPerson: item.SalesPerson,
          BranchName: item.BranchName,
          remarks: item.remarks
        };

        // 🔹 Print each document’s values (for debugging)
        console.log('📄 Document Record:', {
          doc_no: doc.doc_no,
          balance_due: doc.balance_due,
          aging_1: doc.aging_1,
          aging_2: doc.aging_2,
          aging_3: doc.aging_3,
          aging_4: doc.aging_4,
          aging_5: doc.aging_5,
          SalesPerson: doc.SalesPerson,
          BranchName: doc.BranchName,
          remarks: doc.remarks
        });

        // ✅ Uncomment below when your SQL has correct dynamic aging columns
        /*
        if (Array.isArray(intervals) && intervals.length > 0) {
          let previous = 0;

          intervals.forEach(interval => {
            const key = `aging_${previous + 1}_${interval}`;
            doc[key] = Number(item[key]) || 0;
            previous = interval;
          });

          const lastKey = `aging_${intervals[intervals.length - 1]}_plus`;
          doc[lastKey] = Number(item[lastKey]) || 0;
        }
        */

        customersMap[custKey].documents.push(doc);
      });

      // 🔹 Compute running opening balance per document, per customer
      // Object.values(customersMap).forEach(customer => {
      //   customer.documents.sort((a, b) => {
      //     const dateA = new Date(a.doc_date || a.posting_date || a.due_date);
      //     const dateB = new Date(b.doc_date || b.posting_date || b.due_date);
      //     return dateA - dateB;
      //   });

      //   let runningBalance = (customer.opening_balance || 0) - (customer.opening_balance_collected || 0);
      //   customer.documents.forEach(doc => {
      //     doc.opening_balance = runningBalance;      // balance carried INTO this invoice
      //     runningBalance += doc.balance_due || 0;      // add this invoice, becomes next row's opening
      //   });
      // });

      // 🔹 Compute running opening balance per document, per customer
      Object.values(customersMap).forEach(customer => {
        customer.documents.sort((a, b) => {
          const dateA = new Date(a.doc_date || a.posting_date || a.due_date);
          const dateB = new Date(b.doc_date || b.posting_date || b.due_date);
          return dateA - dateB;
        });

        let runningBalance = (customer.opening_balance || 0) - (customer.opening_balance_collected || 0);
        customer.documents.forEach(doc => {
          doc.opening_balance = runningBalance;
          const net = (doc.debit_amount || 0) - (doc.credit_amount || 0);   // 🆕 use net, not balance_due
          runningBalance += net;
        });
      });

      const customers = Object.values(customersMap);

      console.log('✅ Final grouped customers:', customers.length);
      console.log('📦 First customer sample:', JSON.stringify(customers[0], null, 2));

      res.status(200).json({ status: 'success', data: customers });
    });
  } catch (error) {
    console.error('❌ Error in getCustomerReceviableAging:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// New Supplier Aging Report
const getSupplierAging = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const {
        businessPartnerID,
        agingDate,
        intervalType,
        intervals,
        dateType,
        fromDate,
        toDate,
        branch_showroom_id,
        sales_emp_id,
        group_id
      } = req.body;

      console.log('➡️ Received Supplier Aging Filters:', {
        businessPartnerID,
        agingDate,
        intervalType,
        intervals,
        dateType,
        fromDate,
        toDate,
        branch_showroom_id,
        sales_emp_id
      });

      const { invoices: rawData, openingBalances, invoicePayments, openingBalancePayments, summary } = await PurchaseInvoice.getSupplierAging(
        {
          businessPartnerID,
          agingDate,
          intervalType,
          intervals,
          dateType,
          fromDate,
          toDate,
          branch_showroom_id,
          sales_emp_id
        },
        req
      );

      const summaryMap = {};
      (summary || []).forEach(row => {
        summaryMap[row.customer_code] = row;
      });

      const openingBalanceMap = {};
      (openingBalances || []).forEach(row => {
        openingBalanceMap[row.customer_code] = {
          opening_balance: Number(row.opening_balance) || 0,
          salesPerson: row.SalesPerson || null,
          branchName: row.BranchName || null
        };
      });

      const openingBalancePaymentMap = {};
      (openingBalancePayments || []).forEach(row => {
        openingBalancePaymentMap[row.customer_code] = {
          collected_amount: Number(row.opening_balance_collected) || 0,
          incoming_no: row.incoming_no || row.outgoing_no || null,
          incoming_payment_id: row.incoming_payment_id || row.outgoing_payment_id || null
        };
      });

      const paymentMap = {};
      (invoicePayments || []).forEach(row => {
        paymentMap[row.invoice_id] = {
          collected_amount: Number(row.collected_amount) || 0,
          incoming_no: row.incoming_no || row.outgoing_no || null,
          incoming_payment_id: row.incoming_payment_id || row.outgoing_payment_id || null
        };
      });

      console.log('🔍 Supplier Raw Data from SQL (first 3 rows):');
      console.table(rawData.slice(0, 3));

      const customersMap = {};

      rawData.forEach(item => {
        if (item.type === 'Opening Balance') {
          console.log('🔎 RAW Opening Balance row from SQL:', item);
        }
        const custKey = item.customer_code;

        if (!customersMap[custKey]) {
          const obPayment = openingBalancePaymentMap[item.customer_code] || null;
          const obInfo = openingBalanceMap[item.customer_code] || null;
          customersMap[custKey] = {
            businessPartnerID: item.businessPartnerID,
            customer_code: item.customer_code,
            customer_name: item.customer_name,
            opening_balance: obInfo ? obInfo.opening_balance : 0,
            SalesPerson: obInfo ? obInfo.salesPerson : null,
            BranchName: item.BranchName || (obInfo ? obInfo.branchName : null),
            opening_balance_collected: obPayment ? obPayment.collected_amount : 0,
            opening_incoming_no: obPayment ? obPayment.incoming_no : null,
            opening_incoming_payment_id: obPayment ? obPayment.incoming_payment_id : null,
            documents: []
          };
        }

        let debit_amount = 0;
        let credit_amount = 0;

        // if (item.type === 'Invoice' || item.type === 'Opening Balance' || item.type === 'Incoming Payment') {
        //   debit_amount = Number(item.doc_total) || 0;
        // } else if (item.type === 'Advance Payment' || item.type === 'Credit Memo' || item.type === 'Outgoing Payment (On Account)') {
        if (item.type === 'Invoice' || item.type === 'Incoming Payment') {
          debit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Opening Balance') {
          // SP now returns Bp Opening with payable-positive sign (a ledger debit comes as a negative amount)
          const t = Number(item.doc_total) || 0;
          debit_amount = t > 0 ? t : 0;
          credit_amount = t < 0 ? Math.abs(t) : 0;
        } else if (item.type === 'Advance Payment' || item.type === 'Credit Memo' || item.type === 'Outgoing Payment (On Account)') {
          credit_amount = Number(item.doc_total) || 0;
        } else if (item.type === 'Journal Entry') {
          const bal = Number(item.balance_due) || 0;
          debit_amount = bal > 0 ? bal : 0;
          credit_amount = bal < 0 ? Math.abs(bal) : 0;
        }

        const doc = {
          doc_id: item.id,
          doc_no: item.doc_no,
          doc_date: item.doc_date,
          posting_date: item.posting_date,
          due_date: item.due_date,
          customer_ref_no: item.customer_ref_no,
          customer_order_no: item.customer_order_no,
          type: item.type,
          doc_total: Number(item.doc_total) || 0,
          balance_due: Number(item.balance_due) || 0,
          debit_amount,
          credit_amount,
          credit_other_amount: (item.type === 'Credit Memo' || item.type === 'Journal Entry') ? credit_amount : 0,
          collected_amount: (item.type === 'Credit Memo' || item.type === 'Outgoing Payment (On Account)' || item.type === 'Invoice')
            ? (Number(item.doc_total) || 0) - Math.abs(Number(item.balance_due) || 0)
            : (paymentMap[item.id]?.collected_amount || 0),
          incoming_no: paymentMap[item.id]?.incoming_no || null,
          incoming_payment_id: paymentMap[item.id]?.incoming_payment_id || null,
          no_of_days: Number(item.DateDiff) || 0,
          future_rem_balance: Number(item.future_rem_balance) || 0,
          aging_1: Number(item.aging_1) || 0,
          aging_2: Number(item.aging_2) || 0,
          aging_3: Number(item.aging_3) || 0,
          aging_4: Number(item.aging_4) || 0,
          aging_5: Number(item.aging_5) || 0,
          SalesPerson: item.SalesPerson,
          BranchName: item.BranchName,
          remarks: item.remarks
        };

        customersMap[custKey].documents.push(doc);
      });

      (openingBalances || []).forEach(row => {
        const custKey = row.customer_code;
        const branchMatches = !branch_showroom_id || String(row.BranchId) === String(branch_showroom_id);
        if (!customersMap[custKey] && branchMatches) {
          const opening_balance = Number(row.opening_balance) || 0;
          const obPayment = openingBalancePaymentMap[custKey] || null;
          const opening_balance_collected = obPayment ? obPayment.collected_amount : 0;
          if (opening_balance - opening_balance_collected !== 0) {
            customersMap[custKey] = {
              businessPartnerID: row.businessPartnerID,
              customer_code: row.customer_code,
              customer_name: row.customer_name,
              opening_balance,
              SalesPerson: row.SalesPerson || null,
              BranchName: row.BranchName || null,
              opening_balance_collected,
              opening_incoming_no: obPayment ? obPayment.incoming_no : null,
              opening_incoming_payment_id: obPayment ? obPayment.incoming_payment_id : null,
              documents: []
            };
          }
        }
      });

      let splitRows = Object.values(customersMap);

      Object.keys(summaryMap).forEach(code => {
        if (!customersMap[code]) {
          const s = summaryMap[code];
          splitRows.push({
            businessPartnerID: null,
            customer_code: s.customer_code,
            customer_name: s.customer_name,
            opening_balance: Number(s.opening_balance) || 0,
            SalesPerson: s.sales_executive_bp || null,
            BranchName: s.BranchName || null,
            opening_balance_collected: 0,
            opening_incoming_no: null,
            opening_incoming_payment_id: null,
            documents: []
          });
        }
      });

      splitRows.forEach(customer => {
        customer.documents.sort((a, b) => {
          const dateA = new Date(a.doc_date || a.posting_date || a.due_date);
          const dateB = new Date(b.doc_date || b.posting_date || b.due_date);
          return dateA - dateB;
        });

        let runningBalance = (customer.opening_balance || 0) - (customer.opening_balance_collected || 0);
        customer.documents.forEach(doc => {
          doc.opening_balance = runningBalance;
          const net = (doc.debit_amount || 0) - (doc.credit_amount || 0);
          runningBalance += net;
        });

        const s = summaryMap[customer.customer_code] || null;
        if (s) {
          customer.SalesPerson = s.sales_executive_bp || customer.SalesPerson;
          customer.invoice_sales_employee = s.invoice_sales_employee || '';
          customer.BranchName = s.BranchName || customer.BranchName;
          customer.opening_balance = Number(s.opening_balance) || 0;
          customer.closing_balance = Number(s.closing_balance) || 0;
          customer.totals = { debit_amount: Number(s.debit_amount) || 0, collected_amount: Number(s.collected_amount) || 0 };
          Object.keys(s).forEach(k => {
            if (k.startsWith('aging_')) customer.totals[k] = Number(s[k]) || 0;
          });
        } else {
          customer.closing_balance = 0;
          customer.totals = { debit_amount: 0, collected_amount: 0 };
        }
      });

      let customers = splitRows.filter(
        c => Math.abs(Number(c.closing_balance)) > 0.005
      );

      const pool = await getConnection(req);
      const bpGroupResult = await pool.request().query(`
        SELECT bp.id, bp.code, bp.group_id, grp.group_name,
               bp.selected_level1_id, bp.selected_level2_id, bp.selected_level3_id,
               bp.selected_level4_id, bp.selected_level5_id
        FROM businesspartners bp
        LEFT JOIN bp_group grp ON grp.id = bp.group_id
        WHERE bp.is_active = 1
      `);
      const bpById = {};
      const bpByCode = {};
      (bpGroupResult.recordset || []).forEach(row => {
        bpById[row.id] = row;
        if (row.code) bpByCode[row.code] = row;
      });

      customers = customers.map(c => {
        const bp = (c.businessPartnerID && bpById[c.businessPartnerID]) || bpByCode[c.customer_code] || null;
        return {
          ...c,
          group_id: bp?.group_id || null,
          group_name: bp?.group_name || '',
          _bp_group_ids: bp
            ? [
                bp.group_id,
                bp.selected_level1_id,
                bp.selected_level2_id,
                bp.selected_level3_id,
                bp.selected_level4_id,
                bp.selected_level5_id
              ]
                .filter(v => v !== null && v !== undefined)
                .map(String)
            : []
        };
      });

      if (group_id) {
        const targetGroupId = String(group_id);
        customers = customers.filter(c => c._bp_group_ids.includes(targetGroupId));
      }

      customers = customers.map(({ _bp_group_ids, ...rest }) => rest);

      console.log('✅ Final grouped suppliers:', customers.length);
      res.status(200).json({ status: 'success', data: customers });
    });
  } catch (error) {
    console.error('❌ Error in getSupplierAging:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSupplierReceviableAging = async (req, res) => {
  return getSupplierAging(req, res);
};




const getLPODailySummary = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const data = await PurchaseOrder.getLPODailySummary(startDate, endDate, req);
      // Get formatted data
      const transformedData = pivotData(data);
      // console.table(transformedData);
      res.status(200).json({ status: 'success', data: transformedData });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getdailywoItemReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      // console.log("startDate:",startDate);
      // console.log("endDate:",endDate);
      const data = await WorkOrderItem.getdailywoItemReport(startDate, endDate, req);
      // Get formatted data
      ////const transformedData = pivotData(data);
      //console.table(data);

      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
//getwodaily
const getwodaily = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const data = await WorkOrderRouting.getdailywoReport(startDate, endDate, req);
      // Get formatted data
      //const transformedData = pivotData(data);
      // console.table(transformedData);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
//getmaterialconsolidated
const getmaterialconsolidated = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const status = 1;
      const data = await PurchaseIndent.getmaterialconsolidated(startDate, endDate, req);
      // Get formatted data
      //const transformedData = pivotData(data);
      // console.table(transformedData);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const jobworkconsumptionreport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const status = 1;
      const data = await JobWorkOrder.jobworkconsumptionreport(startDate, endDate, req);
      // Get formatted data
      //const transformedData = pivotData(data);
      // console.table(transformedData);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const jobworkoutstandingreport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const status = 1;
      const data = await JobWorkOrder.jobworkoutstandingreport(startDate, endDate, req);
      // Get formatted data
      //const transformedData = pivotData(data);
      // console.table(transformedData);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getLPODetails = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const supplier_id = req.body.supplier_id;
      const location_id = req.body.location_id;
      const project_id = req.body.project_id;
      const data = await PurchaseOrder.getLPODetails(startDate, endDate, supplier_id, location_id, project_id, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFuelSummaryReports = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const from_date = req.body.startDate;
      const to_date = req.body.endDate;
      const vehicle_id = req.body.vehicle_id;
      const vehicle_type = req.body.vehicle_type;
      // const item_id = req.body.item_id;
      const fuel_type = req.body.fuel_type;
      const vehicle = await Vehicles.getById(vehicle_id, req);
      if (vehicle) {
        const items = await Items.getById(vehicle.vehicle_id, req);
        vehicle.fleet_no = items.item_no;
      }
      //const warehouse_id = vehicle.warehouse_id; //
      let data;
      if (vehicle_type == 'Tanker') {
        data = await FuelDistribute.getFuelSummaryReports(fuel_type, vehicle_id, from_date, to_date, req)
      }
      else if (vehicle_type == 'Vehicle') {
        data = await FuelDistribute.getVehicleFuelSummaryReports(fuel_type, vehicle_id, from_date, to_date, req)
      }


      res.status(200).json({ status: 'success', data: data, vehicle: vehicle });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSparepartsUsage = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const from_date = req.body.startDate;
      const to_date = req.body.endDate;
      const item_id = req.body.item_id;
      const fuel_type = req.body.fuel_type;

      const items = await Items.getById(item_id, req);
      let warehouse_id = 1;

      const data = await Stocks.getStockDetailsById(item_id, warehouse_id, from_date, to_date, req)
      for (let index = 0; index < data.length; index++) {
        const element = data[index];
        let items;
        if (element.document_type == "material_issue") {
          let doc_details;
          const materialIssue = await MaterialIssue.getById(element.document_id, req);
          if (materialIssue.issue_type == "Job Card") {
            const docData = await Jobcard.getById(materialIssue.document_id, req);
            if (docData) {
              doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.jobcard_no, vehicle_id: docData.vehicle_id }
            }
          }
          else if (materialIssue.issue_type == "Maintenance Carriedout") {
            const docData = await MaintenanceCarriedOut.getById(materialIssue.document_id, req);
            if (docData) {
              doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.carriedout_no, vehicle_id: docData.vehicle_id }
            }
          }
          else if (materialIssue.issue_type == "Fuel Distribution") {
            const docData = await FuelDistribute.getById(materialIssue.document_id, req);
            if (docData) {
              doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.fuel_distribute_no, vehicle_id: docData.vehicle_id }
            }
          }

          const vehicles = await Vehicles.getById(doc_details?.vehicle_id, req);
          if (vehicles) {
            items = await Items.getById(vehicles.vehicle_id, req)
          }
          element.fleet_no = items?.item_no || '';
        }
        // else if( element.document_type == "purchase_receipt")
        // {
        //   const purchaseReceipt = await PurchaseReceipt.getById(element.document_id, req);

        //   element.fleet_no = purchaseReceipt?.receipt_no || '';
        // }
        else {
          element.fleet_no = element.document
        }

      }

      res.status(200).json({ status: 'success', data: data, items: items });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// **Dynamic Pivot Function**
function pivotData(data) {
  const result = [];
  const summary = { Location: "Grand Total", Total: 0 };
  const branches = new Set();

  // Step 1: Find all unique branch IDs
  data.forEach(row => branches.add(row.branch_id));

  // Step 2: Group data by location
  const grouped = data.reduce((acc, row) => {

    if (!acc[row.Location]) {
      acc[row.Location] = { Location: row.Location };
      // Initialize all branch columns to 0
      branches.forEach(branch => acc[row.Location][`${branch}`] = 0);
      acc[row.Location]['Total'] = 0

    }

    const totalAmount = row.Total_Amount ? parseFloat(row.Total_Amount) : 0;


    acc[row.Location][`${row.branch_id}`] = parseFloat(totalAmount.toFixed(3));
    acc[row.Location]['Total'] += parseFloat(totalAmount.toFixed(3));

    summary[`${row.branch_id}`] = (summary[`${row.branch_id}`] || 0) + totalAmount;
    summary.Total += parseFloat(totalAmount.toFixed(3));

    return acc;
  }, {});

  // Step 3: Convert grouped object to array
  Object.values(grouped).forEach(row => result.push(row));

  // Step 4: Add Grand Total row
  Object.keys(summary).forEach(key => {
    if (key !== "Location") {
      summary[key] = parseFloat(summary[key].toFixed(3));
    }
  });
  result.push(summary);

  return result;
}



const getClosingStockReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const from_date = req.body.startDate;
      const to_date = req.body.endDate;
      const item_id = req.body.item_id;
      const warehouse_id = req.body.warehouse_id;
      const item_group_id = req.body.item_group_id;
      const data = await Stocks.getClosingStock(item_id, warehouse_id, item_group_id, from_date, to_date, req)
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getClosingStockBranchReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      try {
        const from_date = req.body.startDate;
        const to_date = req.body.endDate;
        const item_id = req.body.item_id;
        let warehouse_id = req.body.warehouse_id;
        const item_group_id = req.body.item_group_id;

        const parseIds = (v) =>
          String(v || '')
            .split(',')
            .map(s => s.trim())
            .filter(s => s && !isNaN(parseInt(s, 10)));

        // Always look up the employee's assigned warehouses (e.g. "3,5")
        let assignedIds = [];
        if (req.user?.id) {
          try {
            const user = await User.getById(req.user.id, req);
            const empId = user?.emp_id;
            if (empId) {
              const employee = await Employee.getById(empId, req);
              assignedIds = parseIds(employee?.warehouse_id);
            }
          } catch (e) {
            assignedIds = [];
          }
        }

        // Restricted employee: requested warehouses must be inside their assigned ones
        if (assignedIds.length > 0) {
          const requested = (!warehouse_id || warehouse_id === 'All') ? [] : parseIds(warehouse_id);
          const permitted = requested.filter(id => assignedIds.includes(id));
          warehouse_id = (permitted.length > 0 ? permitted : assignedIds).join(',');
        }

        const employeeWarehouseId = assignedIds.length ? assignedIds.join(',') : null;

        const data = await Stocks.getClosingStockBranch(item_id, warehouse_id, item_group_id, from_date, to_date, req, employeeWarehouseId);
        res.status(200).json({ status: 'success', data: data });
      } catch (err) {
        console.error('Closing stock branch report error:', err);
        res.status(500).json({ status: 'error', message: err.message });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getStockLedgerReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const from_date = req.body.startDate;
      const to_date = req.body.endDate;
      const item_id = req.body.item_id;
      const warehouse_id = req.body.warehouse_id;
      const voucher_name = req.body.voucher_name;

      const items = await Items.getById(item_id, req);

      const data = await Stocks.getStockLedger(item_id, warehouse_id, from_date, to_date, voucher_name, req)
      // for (let index = 0; index < data.length; index++) {
      //   const element = data[index];
      //   let items;
      //   if (element.document_type == "material_issue") {

      //     let doc_details;
      //     const materialIssue = await MaterialIssue.getById(element.document_id, req);
      //     if (materialIssue.issue_type == "Job Card") {
      //       const docData = await Jobcard.getById(materialIssue.document_id, req);
      //       if (docData) {
      //         doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.jobcard_no, vehicle_id: docData.vehicle_id }
      //       }
      //     }
      //     else if (materialIssue.issue_type == "Maintenance Carriedout") {
      //       const docData = await MaintenanceCarriedOut.getById(materialIssue.document_id, req);
      //       if (docData) {
      //         doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.carriedout_no, vehicle_id: docData.vehicle_id }
      //       }
      //     }
      //     else if (materialIssue.issue_type == "Fuel Distribution") {
      //       const docData = await FuelDistribute.getById(materialIssue.document_id, req);
      //       if (docData) {
      //         doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.fuel_distribute_no, vehicle_id: docData.vehicle_id }
      //       }
      //     }

      //     const vehicles = await Vehicles.getById(doc_details?.vehicle_id, req);
      //     if (vehicles) {
      //       items = await Items.getById(vehicles.vehicle_id, req)
      //     }
      //     element.fleet_no = items?.item_no || '';
      //     element.voucher_name = materialIssue.issue_type;
      //   }
      //   else if (element.document_type == "purchase_receipt") {
      //     // const purchaseReceipt = await PurchaseReceipt.getById(element.document_id, req);
      //     // element.fleet_no = purchaseReceipt?.receipt_no || '';
      //     element.voucher_name = "Purchase Receipt PO";
      //   }
      //   else if (element.document_type == "material_receipt") {
      //     element.voucher_name = "Material Receipt";
      //   }
      //   else if (element.document_type == "material_transfer") {
      //     element.voucher_name = "Material Transfer";
      //   }
      //   else {
      //     element.fleet_no = element.document
      //     element.voucher_name = element.document_type;
      //   }


      // }

      res.status(200).json({ status: 'success', data: data, items: items });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getMaterialPendingReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      //const dataFilter = req.body;
      const from_date = req.body.startDate;
      const to_date = req.body.endDate;
      const item_id = req.body.item_id;
      const supplier_id = req.body.supplier_id;
      const data = await PurchaseOrder.getMaterialPendingReport(item_id, supplier_id, from_date, to_date, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getVehicleExpenseReports = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      //const dataFilter = req.body;
      const selectedMonth = req.body.selectedMonth;
      const selectedYear = req.body.selectedYear;
      const vehicle_id = req.body.vehicle_id;
      const vehicle_category_id = req.body.vehicle_category_id;
      const data = await Jobcard.getVehicleExpenseReports(vehicle_id, vehicle_category_id, selectedMonth, selectedYear, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getVehicleHistoryReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      //const dataFilter = req.body;
      const start_date = req.body.start_date;
      const end_date = req.body.end_date;
      const vehicle_id = req.body.vehicle_id;

      const data = await Jobcard.getVehicleHistoryReport(vehicle_id, start_date, end_date, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getVehicleHistoryReportNew = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      //const dataFilter = req.body;
      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const type_id = req.body.type_id;
      const vehicle_id = req.body.vehicle_id;

      const data = await Jobcard.getVehicleHistoryReportNew(startDate, endDate, type_id, vehicle_id, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getJobcardDetailsReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      //const dataFilter = req.body;
      const start_date = req.body.startDate;
      const end_date = req.body.endDate;
      const vehicle_id = req.body.vehicle_id;
      const type_id = req.body.type_id;
      const data = await Jobcard.getJobcardDetailsReport(vehicle_id, start_date, end_date, type_id, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getPOReturnReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const start_date = req.body.startDate;
      const end_date = req.body.endDate;
      const supplier_id = req.body.supplier_id;
      const item_id = req.body.item_id;
      const location_id = req.body.location_id;
      const project_id = req.body.project_id;
      const data = await PurchaseOrder.getPOReturnReport(start_date, end_date, supplier_id, item_id, location_id, project_id, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesRegisterReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const start_date = req.body.startDate;
      const end_date = req.body.endDate;
      const supplier_id = req.body.supplier_id;

      const data = await SalesInvoice.getSalesRegisterReport(start_date, end_date, supplier_id, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getPurchaseRegisterReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const start_date = req.body.startDate;
      const end_date = req.body.endDate;
      const supplier_id = req.body.supplier_id;

      const data = await PurchaseInvoice.getPurchaseRegisterReport(start_date, end_date, supplier_id, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getGeneralLedgerReport = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const {
//         selectedPartners = [],
//         selectedAccounts = [],
//         fromDate,
//         toDate,
//         dateType ,
//         reconciliationStatus = 'All',
//         transaction_code,
//         transaction_id,
//         transaction_name
//       } = req.body;

//       const pool = await getConnection(req);

//       // First, get all transactions
//       let transactionsQuery = `
//         WITH AllTransactions AS (
//           ${getSalesInvoicesQuery()}
//           UNION ALL
//           ${getSalesCreditMemosQuery()}
//           UNION ALL
//           ${getSalesDeliveriesQuery()}
//           UNION ALL
//           ${getSalesAdvancePaymentsQuery()}
//           UNION ALL
//           ${getSalesReturnRequestsQuery()}
//           UNION ALL
//           ${getIncomingPaymentsQuery()}  
//           UNION ALL
//           ${getPurchaseInvoicesQuery()}
//           UNION ALL
//           ${getPurchaseCreditMemosQuery()}
//           UNION ALL
//           ${getPurchaseReceiptsQuery()}
//           UNION ALL
//           ${getPurchaseAdvancesQuery()}
//           UNION ALL
//           ${getPurchaseReturnsQuery()}
//           UNION ALL
//           ${getOutgoingPaymentsQuery()}  
//           UNION ALL
//           ${getJournalEntriesQuery()}
//         )
//         SELECT * FROM AllTransactions
//         WHERE 1=1
//       `;

//       if (transaction_code) {
//         const originCodes = getOriginCodes(transaction_code);
//         if (originCodes && originCodes.length > 0) {
//           if (originCodes.length === 1) {
//             transactionsQuery += ` AND origin = @origin`;
//           } else {
//             const placeholders = originCodes.map((_, index) => `@origin${index}`).join(', ');
//             transactionsQuery += ` AND origin IN (${placeholders})`;
//           }
//         }
//       }

//       const dateField = getDateField(dateType);
//       transactionsQuery += ` AND ${dateField} BETWEEN @fromDate AND @toDate`;

//       let request = pool.request()
//         .input("fromDate", sql.Date, fromDate)
//         .input("toDate", sql.Date, toDate);

//       if (transaction_code) {
//         const originCodes = getOriginCodes(transaction_code);
//         if (originCodes && originCodes.length > 0) {
//           if (originCodes.length === 1) {
//             request.input("origin", sql.NVarChar, originCodes[0]);
//           } else {
//             originCodes.forEach((code, index) => {
//               request.input(`origin${index}`, sql.NVarChar, code);
//             });
//           }
//         }
//       }

//       // Get transactions
//       const transactionsResult = await request.query(transactionsQuery);
//       let filteredResults = transactionsResult.recordset;
//       console.log("filteredResults:", filteredResults);

//       // Apply filters
//       if (selectedPartners && selectedPartners.length > 0) {
//         const validPartnerIds = selectedPartners
//           .filter(id => !isNaN(id) && id !== null && id !== '')
//           .map(id => parseInt(id));

//         filteredResults = filteredResults.filter(row =>
//           row.partnerId === null || validPartnerIds.includes(row.partnerId)
//         );
//       }

//       if (selectedAccounts && selectedAccounts.length > 0) {
//         const validAccountIds = selectedAccounts
//           .filter(id => !isNaN(id) && id !== null && id !== '')
//           .map(id => parseInt(id));

//         filteredResults = filteredResults.filter(row =>
//           row.accountId === null || validAccountIds.includes(row.accountId)
//         );
//       }

//       let categorizedResults;

//       // Determine categorization type based on what's provided
//       if (selectedAccounts && selectedAccounts.length > 0) {
//         // Categorize by accounts
//         categorizedResults = await categorizeByAccounts(filteredResults, pool);
//       } else if (selectedPartners && selectedPartners.length > 0) {
//         // Categorize by partners
//         categorizedResults = await categorizeByPartners(filteredResults, pool);
//       } else {
//         // Default: categorize by partners (or you can choose accounts as default)
//         categorizedResults = await categorizeByPartners(filteredResults, pool);
//       }

//       res.status(200).json({
//         status: 'success',
//         data: categorizedResults,
//         categorizationType: selectedAccounts.length > 0 ? 'accounts' : 
//                            selectedPartners.length > 0 ? 'partners' : 'partners' // default
//       });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


// const categorizeByPartners = async (transactions, pool) => {
//   // Filter out transactions without partnerId
//   const transactionsWithPartners = transactions.filter(row => 
//     row.partnerId !== null && row.partnerId !== undefined
//   );

//   console.log("Transactions with partners:", transactionsWithPartners.length);
//   console.log("Total transactions:", transactions.length);

//   if (transactionsWithPartners.length === 0) {
//     return [];
//   }

//   // Now get business partner details for all unique partner IDs
//   const uniquePartnerIds = [...new Set(transactionsWithPartners.map(row => row.partnerId).filter(id => id))];
//   console.log("uniquePartnerIds:", uniquePartnerIds);

//   let transactionsWithPartnerInfo = [...transactionsWithPartners];

//   if (uniquePartnerIds.length > 0) {
//     const partnerPlaceholders = uniquePartnerIds.map((_, index) => `@partnerId${index}`).join(', ');
//     const partnersQuery = `
//       SELECT 
//         bp.id AS partner_id,
//         bp.code AS partner_code,
//         bp.name AS partner_name
//       FROM businesspartners bp
//       WHERE bp.id IN (${partnerPlaceholders})
//     `;

//     const partnerRequest = pool.request();
//     uniquePartnerIds.forEach((partnerId, index) => {
//       partnerRequest.input(`partnerId${index}`, sql.Int, partnerId);
//     });

//     const partnersResult = await partnerRequest.query(partnersQuery);
//     const partnerMap = new Map();

//     partnersResult.recordset.forEach(partner => {
//       partnerMap.set(partner.partner_id, partner);
//     });

//     // Add partner info to transactions
//     transactionsWithPartnerInfo = transactionsWithPartnerInfo.map(transaction => {
//       const partnerInfo = partnerMap.get(transaction.partnerId);
//       return {
//         ...transaction,
//         partnerCode: partnerInfo?.partner_code || null,
//         partnerName: partnerInfo?.partner_name || transaction.partnerName || 'Unknown Partner'
//       };
//     });
//   }

//   // Helper function to round financial amounts and eliminate floating-point errors
//   const roundFinancial = (amount, decimals = 2) => {
//     if (amount === null || amount === undefined) return 0;
//     // If the amount is very close to zero, treat it as zero
//     if (Math.abs(amount) < 0.000001) return 0;
//     return Math.round(amount * Math.pow(10, decimals)) / Math.pow(10, decimals);
//   };

//   // Categorize by business partners
//   const partnerMap = new Map();

//   transactionsWithPartnerInfo.forEach(transaction => {
//     const partnerId = transaction.partnerId;
//     const partnerCode = transaction.partnerCode;
//     const partnerName = transaction.partnerName;

//     const partnerKey = partnerId ? `${partnerId}` : 'no-partner';

//     if (!partnerMap.has(partnerKey)) {
//       partnerMap.set(partnerKey, {
//         partnerId: partnerId,
//         partnerCode: partnerCode,
//         partnerName: partnerName,
//         isPartnerGroup: true,
//         transactionCount: 0,
//         totalDebit: 0,
//         totalCredit: 0,
//         netBalance: 0,
//         openingBalance: 0,
//         closingBalance: 0,
//         transactions: []
//       });
//     }

//     const partnerGroup = partnerMap.get(partnerKey);
//     partnerGroup.transactionCount++;

//     const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
//     const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

//     partnerGroup.totalDebit = roundFinancial(partnerGroup.totalDebit + debitAmount);
//     partnerGroup.totalCredit = roundFinancial(partnerGroup.totalCredit + creditAmount);
//     partnerGroup.netBalance = roundFinancial(partnerGroup.netBalance + (debitAmount - creditAmount));

//     partnerGroup.transactions.push({
//       ...transaction,
//       debitAmount: debitAmount,
//       creditAmount: creditAmount
//     });
//   });

//   // Convert to array and calculate cumulative balances for each partner group
//   const categorizedData = Array.from(partnerMap.values());

//   // Sort by partner name
//   categorizedData.sort((a, b) => (a.partnerName || '').localeCompare(b.partnerName || ''));

//   // Calculate cumulative balance for each transaction within partner groups
//   categorizedData.forEach(partnerGroup => {
//     let cumulativeBalance = roundFinancial(partnerGroup.openingBalance);

//     // Sort transactions by date within each partner group
//     partnerGroup.transactions.sort((a, b) => {
//       const dateA = new Date(a.postingDate || a.documentDate || a.dueDate);
//       const dateB = new Date(b.postingDate || b.documentDate || b.dueDate);
//       return dateA - dateB;
//     });

//     partnerGroup.transactions = partnerGroup.transactions.map(transaction => {
//       const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
//       const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

//       cumulativeBalance = roundFinancial(cumulativeBalance + debitAmount - creditAmount);

//       let displayAmount = 0;
//       let amountType = '';

//       if (debitAmount > 0) {
//         displayAmount = debitAmount;
//         amountType = 'Debit';
//       } else if (creditAmount > 0) {
//         displayAmount = creditAmount;
//         amountType = 'Credit';
//       }

//       return {
//         ...transaction,
//         debitAmount: debitAmount,
//         creditAmount: creditAmount,
//         debitCreditLC: displayAmount,
//         amountType: amountType,
//         cumulativeBalanceLC: cumulativeBalance
//       };
//     });

//     partnerGroup.closingBalance = roundFinancial(cumulativeBalance);
//     // Final rounding to ensure clean numbers
//     partnerGroup.totalDebit = roundFinancial(partnerGroup.totalDebit);
//     partnerGroup.totalCredit = roundFinancial(partnerGroup.totalCredit);
//     partnerGroup.netBalance = roundFinancial(partnerGroup.netBalance);
//   });

//   return categorizedData;
// };



// const categorizeByAccounts = async (transactions, pool) => {
//   // Filter out transactions without accountId
//   const transactionsWithAccounts = transactions.filter(row => 
//     row.accountId !== null && row.accountId !== undefined
//   );

//   console.log("Transactions with accounts:", transactionsWithAccounts.length);
//   console.log("Total transactions:", transactions.length);

//   if (transactionsWithAccounts.length === 0) {
//     return [];
//   }

//   // Now get account details for all unique account IDs
//   const uniqueAccountIds = [...new Set(transactionsWithAccounts.map(row => row.accountId).filter(id => id))];
//   console.log("uniqueAccountIds:", uniqueAccountIds);

//   let transactionsWithAccountInfo = [...transactionsWithAccounts];

//   if (uniqueAccountIds.length > 0) {
//     const accountPlaceholders = uniqueAccountIds.map((_, index) => `@accountId${index}`).join(', ');
//     const accountsQuery = `
//       SELECT 
//         acc.id AS account_id,
//         acc.account_no AS account_no,
//         acc.account_name AS account_name,
//         acc.level,
//         acc.parent_id,
//         parent_acc.id AS parent_account_id,
//         parent_acc.account_no AS parent_account_no,
//         parent_acc.account_name AS parent_account_name
//       FROM chart_accounts acc
//       LEFT JOIN chart_accounts parent_acc ON acc.parent_id = parent_acc.id
//       WHERE acc.id IN (${accountPlaceholders})
//     `;

//     const accountRequest = pool.request();
//     uniqueAccountIds.forEach((accountId, index) => {
//       accountRequest.input(`accountId${index}`, sql.Int, accountId);
//     });

//     const accountsResult = await accountRequest.query(accountsQuery);
//     const accountMap = new Map();

//     accountsResult.recordset.forEach(account => {
//       accountMap.set(account.account_id, account);
//     });

//     // Add account info to transactions
//     transactionsWithAccountInfo = transactionsWithAccountInfo.map(transaction => {
//       const accountInfo = accountMap.get(transaction.accountId);
//       return {
//         ...transaction,
//         accountNo: accountInfo?.account_no || null,
//         accountName: accountInfo?.account_name || null,
//         accountLevel: accountInfo?.level || null,
//         parentAccountId: accountInfo?.parent_account_id || null,
//         parentAccountNo: accountInfo?.parent_account_no || null,
//         parentAccountName: accountInfo?.parent_account_name || null
//       };
//     });
//   }

//   // Now get partner details for transactions that have partnerId
//   const transactionsWithPartnerIds = transactionsWithAccountInfo.filter(row => 
//     row.partnerId !== null && row.partnerId !== undefined
//   );
//   const uniquePartnerIds = [...new Set(transactionsWithPartnerIds.map(row => row.partnerId).filter(id => id))];

//   let transactionsWithPartnerInfo = [...transactionsWithAccountInfo];

//   if (uniquePartnerIds.length > 0) {
//     const partnerPlaceholders = uniquePartnerIds.map((_, index) => `@partnerId${index}`).join(', ');
//     const partnersQuery = `
//       SELECT 
//         bp.id AS partner_id,
//         bp.code AS partner_code,
//         bp.name AS partner_name
//       FROM businesspartners bp
//       WHERE bp.id IN (${partnerPlaceholders})
//     `;

//     const partnerRequest = pool.request();
//     uniquePartnerIds.forEach((partnerId, index) => {
//       partnerRequest.input(`partnerId${index}`, sql.Int, partnerId);
//     });

//     const partnersResult = await partnerRequest.query(partnersQuery);
//     const partnerMap = new Map();

//     partnersResult.recordset.forEach(partner => {
//       partnerMap.set(partner.partner_id, partner);
//     });

//     // Add partner info to transactions
//     transactionsWithPartnerInfo = transactionsWithAccountInfo.map(transaction => {
//       const partnerInfo = partnerMap.get(transaction.partnerId);
//       return {
//         ...transaction,
//         partnerCode: partnerInfo?.partner_code || null,
//         partnerName: partnerInfo?.partner_name || transaction.partnerName || ''
//       };
//     });
//   }

//   // Filter out transactions without parent account
//   const transactionsWithParentAccounts = transactionsWithPartnerInfo.filter(row => 
//     row.parentAccountId !== null && row.parentAccountId !== undefined
//   );

//   console.log("Transactions with parent accounts:", transactionsWithParentAccounts.length);

//   if (transactionsWithParentAccounts.length === 0) {
//     return [];
//   }

//   // Helper function to round financial amounts and eliminate floating-point errors
//   const roundFinancial = (amount, decimals = 2) => {
//     if (amount === null || amount === undefined) return 0;
//     // If the amount is very close to zero, treat it as zero
//     if (Math.abs(amount) < 0.000001) return 0;
//     return Math.round(amount * Math.pow(10, decimals)) / Math.pow(10, decimals);
//   };

//   // Categorize by parent accounts
//   const parentAccountMap = new Map();

//   transactionsWithParentAccounts.forEach(transaction => {
//     const parentAccountId = transaction.parentAccountId;
//     const parentAccountNo = transaction.parentAccountNo;
//     const parentAccountName = transaction.parentAccountName;

//     const parentAccountKey = parentAccountId ? `${parentAccountId}` : 'no-parent';

//     if (!parentAccountMap.has(parentAccountKey)) {
//       parentAccountMap.set(parentAccountKey, {
//         parentAccountId: parentAccountId,
//         parentAccountNo: parentAccountNo,
//         parentAccountName: parentAccountName,
//         isParentAccountGroup: true,
//         transactionCount: 0,
//         totalDebit: 0,
//         totalCredit: 0,
//         netBalance: 0,
//         openingBalance: 0,
//         closingBalance: 0,
//         transactions: []
//       });
//     }

//     const parentAccountGroup = parentAccountMap.get(parentAccountKey);
//     parentAccountGroup.transactionCount++;

//     const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
//     const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

//     parentAccountGroup.totalDebit = roundFinancial(parentAccountGroup.totalDebit + debitAmount);
//     parentAccountGroup.totalCredit = roundFinancial(parentAccountGroup.totalCredit + creditAmount);
//     parentAccountGroup.netBalance = roundFinancial(parentAccountGroup.netBalance + (debitAmount - creditAmount));

//     parentAccountGroup.transactions.push({
//       ...transaction,
//       debitAmount: debitAmount,
//       creditAmount: creditAmount
//     });
//   });

//   // Convert to array and calculate cumulative balances for each parent account group
//   const categorizedData = Array.from(parentAccountMap.values());

//   // Sort by account number
//   categorizedData.sort((a, b) => (a.parentAccountNo || '').localeCompare(b.parentAccountNo || ''));

//   // Calculate cumulative balance for each transaction within parent account groups
//   categorizedData.forEach(parentAccountGroup => {
//     let cumulativeBalance = roundFinancial(parentAccountGroup.openingBalance);

//     // Sort transactions by date within each parent account group
//     parentAccountGroup.transactions.sort((a, b) => {
//       const dateA = new Date(a.postingDate || a.documentDate || a.dueDate);
//       const dateB = new Date(b.postingDate || b.documentDate || b.dueDate);
//       return dateA - dateB;
//     });

//     parentAccountGroup.transactions = parentAccountGroup.transactions.map(transaction => {
//       const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
//       const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

//       cumulativeBalance = roundFinancial(cumulativeBalance + debitAmount - creditAmount);

//       let displayAmount = 0;
//       let amountType = '';

//       if (debitAmount > 0) {
//         displayAmount = debitAmount;
//         amountType = 'Debit';
//       } else if (creditAmount > 0) {
//         displayAmount = creditAmount;
//         amountType = 'Credit';
//       }

//       return {
//         ...transaction,
//         debitAmount: debitAmount,
//         creditAmount: creditAmount,
//         debitCreditLC: displayAmount,
//         amountType: amountType,
//         cumulativeBalanceLC: cumulativeBalance
//       };
//     });

//     parentAccountGroup.closingBalance = roundFinancial(cumulativeBalance);
//     // Final rounding to ensure clean numbers
//     parentAccountGroup.totalDebit = roundFinancial(parentAccountGroup.totalDebit);
//     parentAccountGroup.totalCredit = roundFinancial(parentAccountGroup.totalCredit);
//     parentAccountGroup.netBalance = roundFinancial(parentAccountGroup.netBalance);
//   });

//   return categorizedData;
// };




// const categorizeByAccounts = async (transactions, pool, fromDate) => {

//   const transactionsWithAccounts = transactions.filter(row => 
//     row.accountId !== null && row.accountId !== undefined
//   );

//   if (transactionsWithAccounts.length === 0) {
//     return [];
//   }


//   const uniqueAccountIds = [...new Set(transactionsWithAccounts.map(row => row.accountId).filter(id => id))];
//   let transactionsWithAccountInfo = [...transactionsWithAccounts];

//   if (uniqueAccountIds.length > 0) {
//     const accountPlaceholders = uniqueAccountIds.map((_, index) => `@accountId${index}`).join(', ');
//     const accountsQuery = `
//       SELECT 
//         acc.id AS account_id,
//         acc.account_no AS account_no,
//         acc.account_name AS account_name,
//         acc.parent_id,
//         parent_acc.account_no AS parent_account_no,
//         parent_acc.account_name AS parent_account_name
//       FROM chart_accounts acc
//       LEFT JOIN chart_accounts parent_acc ON acc.parent_id = parent_acc.id
//       WHERE acc.id IN (${accountPlaceholders})
//     `;

//     const accountRequest = pool.request();
//     uniqueAccountIds.forEach((accountId, index) => {
//       accountRequest.input(`accountId${index}`, sql.Int, accountId);
//     });

//     const accountsResult = await accountRequest.query(accountsQuery);
//     const accountMap = new Map();

//     accountsResult.recordset.forEach(account => {
//       accountMap.set(account.account_id, account);
//     });

//     // Add account info to transactions
//     transactionsWithAccountInfo = transactionsWithAccountInfo.map(transaction => {
//       const accountInfo = accountMap.get(transaction.accountId);
//       return {
//         ...transaction,
//         accountNo: accountInfo?.account_no || null,
//         accountName: accountInfo?.account_name || null,
//         parentAccountId: accountInfo?.parent_id || null,
//         parentAccountNo: accountInfo?.parent_account_no || null,
//         parentAccountName: accountInfo?.parent_account_name || null
//       };
//     });
//   }

//   // Get partner details for transactions that have partnerId
//   const transactionsWithPartnerIds = transactionsWithAccountInfo.filter(row => 
//     row.partnerId !== null && row.partnerId !== undefined
//   );
//   const uniquePartnerIds = [...new Set(transactionsWithPartnerIds.map(row => row.partnerId).filter(id => id))];

//   let transactionsWithPartnerInfo = [...transactionsWithAccountInfo];

//   if (uniquePartnerIds.length > 0) {
//     const partnerPlaceholders = uniquePartnerIds.map((_, index) => `@partnerId${index}`).join(', ');
//     const partnersQuery = `
//       SELECT 
//         bp.id AS partner_id,
//         bp.code AS partner_code,
//         bp.name AS partner_name
//       FROM businesspartners bp
//       WHERE bp.id IN (${partnerPlaceholders})
//     `;

//     const partnerRequest = pool.request();
//     uniquePartnerIds.forEach((partnerId, index) => {
//       partnerRequest.input(`partnerId${index}`, sql.Int, partnerId);
//     });

//     const partnersResult = await partnerRequest.query(partnersQuery);
//     const partnerMap = new Map();

//     partnersResult.recordset.forEach(partner => {
//       partnerMap.set(partner.partner_id, partner);
//     });

//     // Add partner info to transactions
//     transactionsWithPartnerInfo = transactionsWithAccountInfo.map(transaction => {
//       const partnerInfo = partnerMap.get(transaction.partnerId);
//       return {
//         ...transaction,
//         partnerCode: partnerInfo?.partner_code || null,
//         partnerName: partnerInfo?.partner_name || transaction.partnerName || ''
//       };
//     });
//   }

//   // Filter out transactions without parent account
//   const transactionsWithParentAccounts = transactionsWithPartnerInfo.filter(row => 
//     row.parentAccountId !== null && row.parentAccountId !== undefined
//   );

//   if (transactionsWithParentAccounts.length === 0) {
//     return [];
//   }

//   // Helper function to round financial amounts
//   const roundFinancial = (amount, decimals = 2) => {
//     if (amount === null || amount === undefined) return 0;
//     if (Math.abs(amount) < 0.000001) return 0;
//     return Math.round(amount * Math.pow(10, decimals)) / Math.pow(10, decimals);
//   };

//   // Calculate opening balances for each parent account (balance before fromDate)
//   const parentAccountOpeningBalances = new Map();
//   const uniqueParentAccountIds = [...new Set(transactionsWithParentAccounts.map(row => row.parentAccountId).filter(id => id))];

//   if (uniqueParentAccountIds.length > 0) {
//     const parentAccountPlaceholders = uniqueParentAccountIds.map((_, index) => `@parentAccountId${index}`).join(', ');

// const openingBalanceQuery = `
//   WITH AllTransactions AS (
//     ${getSalesInvoicesQuery()}
//     UNION ALL ${getSalesCreditMemosQuery()}
//     UNION ALL ${getSalesDeliveriesQuery()}
//     UNION ALL ${getSalesAdvancePaymentsQuery()}
//     UNION ALL ${getSalesReturnRequestsQuery()}
//     UNION ALL ${getIncomingPaymentsQuery()}  
//     UNION ALL ${getPurchaseInvoicesQuery()}
//     UNION ALL ${getPurchaseCreditMemosQuery()}
//     UNION ALL ${getPurchaseReceiptsQuery()}
//     UNION ALL ${getPurchaseAdvancesQuery()}
//     UNION ALL ${getPurchaseReturnsQuery()}
//     UNION ALL ${getOutgoingPaymentsQuery()}  
//     UNION ALL ${getJournalEntriesQuery()}
//   )
//   SELECT 
//     ca.parent_id AS parentAccountId,
//     SUM(t.debitAmount - t.creditAmount) AS openingBalance
//   FROM AllTransactions t
//   INNER JOIN chart_accounts ca ON t.accountId = ca.id
//   WHERE ca.parent_id IN (${parentAccountPlaceholders})
//     AND t.postingDate < @fromDate
//   GROUP BY ca.parent_id
// `;
//     const openingBalanceRequest = pool.request().input("fromDate", sql.Date, fromDate);
//     uniqueParentAccountIds.forEach((parentAccountId, index) => {
//       openingBalanceRequest.input(`parentAccountId${index}`, sql.Int, parentAccountId);
//     });

//     const openingBalanceResult = await openingBalanceRequest.query(openingBalanceQuery);
//     openingBalanceResult.recordset.forEach(row => {
//       parentAccountOpeningBalances.set(row.parentAccountId, roundFinancial(row.openingBalance || 0));
//     });
//   }

//   // Categorize by parent accounts
//   const parentAccountMap = new Map();

//   transactionsWithParentAccounts.forEach(transaction => {
//     const parentAccountId = transaction.parentAccountId;
//     const parentAccountNo = transaction.parentAccountNo;
//     const parentAccountName = transaction.parentAccountName;

//     if (!parentAccountMap.has(parentAccountId)) {
//       const openingBalance = parentAccountOpeningBalances.get(parentAccountId) || 0;

//       parentAccountMap.set(parentAccountId, {
//         parentAccountId: parentAccountId,
//         parentAccountNo: parentAccountNo,
//         parentAccountName: parentAccountName,
//         isParentAccountGroup: true,
//         transactionCount: 0,
//         totalDebit: 0,
//         totalCredit: 0,
//         netBalance: 0,
//         openingBalance: openingBalance,
//         closingBalance: 0,
//         transactions: []
//       });
//     }

//     const parentAccountGroup = parentAccountMap.get(parentAccountId);
//     parentAccountGroup.transactionCount++;

//     const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
//     const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

//     parentAccountGroup.totalDebit = roundFinancial(parentAccountGroup.totalDebit + debitAmount);
//     parentAccountGroup.totalCredit = roundFinancial(parentAccountGroup.totalCredit + creditAmount);
//     parentAccountGroup.netBalance = roundFinancial(parentAccountGroup.netBalance + (debitAmount - creditAmount));

//     parentAccountGroup.transactions.push({
//       ...transaction,
//       debitAmount: debitAmount,
//       creditAmount: creditAmount
//     });
//   });


//   const categorizedData = Array.from(parentAccountMap.values());


//   categorizedData.sort((a, b) => (a.parentAccountNo || '').localeCompare(b.parentAccountNo || ''));


// categorizedData.forEach(parentAccountGroup => {

//   let parentCumulativeBalance = roundFinancial(parentAccountGroup.openingBalance);

//   parentAccountGroup.transactions.forEach(transaction => {
//     const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
//     const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);
//     parentCumulativeBalance = roundFinancial(parentCumulativeBalance + debitAmount - creditAmount);
//   });

//   parentAccountGroup.closingBalance = roundFinancial(parentCumulativeBalance);

//   let childCumulativeBalance = roundFinancial(parentAccountGroup.closingBalance); 


//   parentAccountGroup.transactions.sort((a, b) => {
//     const dateA = new Date(a.postingDate || a.documentDate || a.dueDate);
//     const dateB = new Date(b.postingDate || b.documentDate || b.dueDate);
//     return dateA - dateB;
//   });

//   parentAccountGroup.transactions = parentAccountGroup.transactions.map(transaction => {
//     const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
//     const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

//     childCumulativeBalance = roundFinancial(childCumulativeBalance + debitAmount - creditAmount);

//     return {
//       ...transaction,
//       debitAmount: debitAmount,
//       creditAmount: creditAmount,
//       debitCreditLC: debitAmount > 0 ? debitAmount : -creditAmount,
//       amountType: debitAmount > 0 ? 'Debit' : 'Credit',
//       cumulativeBalanceLC: childCumulativeBalance  
//     };
//   });
// });
//   return categorizedData;
// };


const categorizeByAccounts = async (transactions, pool, fromDate) => {



  const transactionsWithAccounts = transactions.filter(row =>
    row.accountId !== null && row.accountId !== undefined
  );

  if (transactionsWithAccounts.length === 0) {
    console.log('No transactions with valid accountId found');
    return [];
  }

  const uniqueAccountIds = [...new Set(transactionsWithAccounts.map(row => row.accountId).filter(id => id))];
  let transactionsWithAccountInfo = [...transactionsWithAccounts];


  if (uniqueAccountIds.length > 0) {
    const accountPlaceholders = uniqueAccountIds.map((_, index) => `@accountId${index}`).join(', ');

    const accountsQuery = `
      SELECT 
        acc.id AS account_id,
        acc.account_no AS account_no,
        acc.account_name AS account_name,
        acc.parent_id AS parent_id,
        parent_acc.account_no AS parent_account_no,
        parent_acc.account_name AS parent_account_name
      FROM chart_accounts acc
      LEFT JOIN chart_accounts parent_acc ON acc.parent_id = parent_acc.id
      WHERE acc.id IN (${accountPlaceholders})
    `;

    const accountRequest = pool.request();
    uniqueAccountIds.forEach((accountId, index) => {
      accountRequest.input(`accountId${index}`, sql.Int, accountId);
    });

    const accountsResult = await accountRequest.query(accountsQuery);
    const accountMap = new Map();

    accountsResult.recordset.forEach(account => {
      accountMap.set(account.account_id, account);
    });

    // Add account info to transactions
    transactionsWithAccountInfo = transactionsWithAccountInfo.map(transaction => {
      const accountInfo = accountMap.get(transaction.accountId);
      return {
        ...transaction,
        accountNo: accountInfo?.account_no || null,
        accountName: accountInfo?.account_name || null,
        parentAccountId: accountInfo?.parent_id || null,
        parentAccountNo: accountInfo?.parent_account_no || null,
        parentAccountName: accountInfo?.parent_account_name || null
      };
    });
  }


  const transactionsWithParentAccounts = transactionsWithAccountInfo.filter(row =>
    row.parentAccountId !== null && row.parentAccountId !== undefined
  );

  if (transactionsWithParentAccounts.length === 0) {
    console.log('No transactions with parent accounts found');
    return [];
  }




  const transactionsWithPartnerIds = transactionsWithParentAccounts.filter(row =>
    row.partnerId !== null && row.partnerId !== undefined
  );
  const uniquePartnerIds = [...new Set(transactionsWithPartnerIds.map(row => row.partnerId).filter(id => id))];

  let transactionsWithPartnerInfo = [...transactionsWithParentAccounts];

  if (uniquePartnerIds.length > 0) {
    const partnerPlaceholders = uniquePartnerIds.map((_, index) => `@partnerId${index}`).join(', ');
    const partnersQuery = `
      SELECT 
        bp.id AS partner_id,
        bp.code AS partner_code,
        bp.name AS partner_name
      FROM businesspartners bp
      WHERE bp.id IN (${partnerPlaceholders})
    `;

    const partnerRequest = pool.request();
    uniquePartnerIds.forEach((partnerId, index) => {
      partnerRequest.input(`partnerId${index}`, sql.Int, partnerId);
    });

    const partnersResult = await partnerRequest.query(partnersQuery);
    const partnerMap = new Map();

    partnersResult.recordset.forEach(partner => {
      partnerMap.set(partner.partner_id, partner);
    });

    transactionsWithPartnerInfo = transactionsWithParentAccounts.map(transaction => {
      const partnerInfo = partnerMap.get(transaction.partnerId);
      return {
        ...transaction,
        partnerCode: partnerInfo?.partner_code || null,
        partnerName: partnerInfo?.partner_name || transaction.partnerName || ''
      };
    });
  }


  const roundFinancial = (amount, decimals = 3) => {
    if (amount === null || amount === undefined) return 0;
    if (Math.abs(amount) < 0.000001) return 0;
    return Math.round(amount * Math.pow(10, decimals)) / Math.pow(10, decimals);
  };


  const parentAccountOpeningBalances = new Map();
  const uniqueParentAccountIds = [...new Set(transactionsWithPartnerInfo.map(row => row.parentAccountId).filter(id => id))];

  console.log('Unique parent account IDs for opening balance:', uniqueParentAccountIds);

  if (uniqueParentAccountIds.length > 0) {

    const debugQuery = `
      -- Check journal entries before fromDate
      SELECT 
        'Journal Entry' as source,
        ca.parent_id AS parentAccountId,
        COUNT(*) as count,
        SUM(jea.debit) as total_debit,
        SUM(jea.credit) as total_credit,
        SUM(jea.debit - jea.credit) as net_balance
      FROM journal_entry_accounting jea
      INNER JOIN journal_entry je ON jea.journal_id = je.id
      INNER JOIN chart_accounts ca ON jea.gl_account_id = ca.id
      WHERE ca.parent_id IN (${uniqueParentAccountIds.map((_, i) => `@parentAccountId${i}`).join(', ')})
        AND je.posting_date < @fromDate
        AND je.is_active = 1
      GROUP BY ca.parent_id
      
      UNION ALL
      
      -- Check contra entries before fromDate  
      SELECT 
        'Contra Entry' as source,
        ca.parent_id AS parentAccountId,
        COUNT(*) as count,
        SUM(ca_entry.debit) as total_debit,
        SUM(ca_entry.credit) as total_credit,
        SUM(ca_entry.debit - ca_entry.credit) as net_balance
      FROM contra_accounting ca_entry
      INNER JOIN contra c ON ca_entry.contra_id = c.id
      INNER JOIN chart_accounts ca ON ca_entry.gl_account_id = ca.id
      WHERE ca.parent_id IN (${uniqueParentAccountIds.map((_, i) => `@parentAccountId${i}`).join(', ')})
        AND c.posting_date < @fromDate
        AND c.is_active = 1
      GROUP BY ca.parent_id
    `;

    const debugRequest = pool.request().input("fromDate", sql.Date, fromDate);
    uniqueParentAccountIds.forEach((parentAccountId, index) => {
      debugRequest.input(`parentAccountId${index}`, sql.Int, parentAccountId);
    });

    console.log('DEBUG: Checking transactions before fromDate...');
    const debugResult = await debugRequest.query(debugQuery);
    console.log('DEBUG Result:', debugResult.recordset);


    debugResult.recordset.forEach(row => {
      const currentBalance = parentAccountOpeningBalances.get(row.parentAccountId) || 0;
      const newBalance = roundFinancial(currentBalance + (row.net_balance || 0));
      parentAccountOpeningBalances.set(row.parentAccountId, newBalance);
    });


    parentAccountOpeningBalances.forEach((balance, parentAccountId) => {
      console.log(`Parent account ${parentAccountId} opening balance: ${balance}`);
    });


    uniqueParentAccountIds.forEach(parentAccountId => {
      if (!parentAccountOpeningBalances.has(parentAccountId)) {
        parentAccountOpeningBalances.set(parentAccountId, 0);
        console.log(`No opening balance found for parent account ${parentAccountId}, setting to 0`);
      }
    });
  }


  const parentAccountMap = new Map();

  transactionsWithPartnerInfo.forEach(transaction => {
    const parentAccountId = transaction.parentAccountId;
    const parentAccountNo = transaction.parentAccountNo;
    const parentAccountName = transaction.parentAccountName;

    if (!parentAccountMap.has(parentAccountId)) {
      const openingBalance = parentAccountOpeningBalances.get(parentAccountId) || 0;



      parentAccountMap.set(parentAccountId, {
        parentAccountId: parentAccountId,
        parentAccountNo: parentAccountNo,
        parentAccountName: parentAccountName,
        isParentAccountGroup: true,
        transactionCount: 0,
        totalDebit: 0,
        totalCredit: 0,
        netBalance: 0,
        openingBalance: openingBalance,
        closingBalance: 0,
        transactions: []
      });
    }

    const parentAccountGroup = parentAccountMap.get(parentAccountId);
    parentAccountGroup.transactionCount++;

    const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
    const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

    parentAccountGroup.totalDebit = roundFinancial(parentAccountGroup.totalDebit + debitAmount);
    parentAccountGroup.totalCredit = roundFinancial(parentAccountGroup.totalCredit + creditAmount);
    parentAccountGroup.netBalance = roundFinancial(parentAccountGroup.netBalance + (debitAmount - creditAmount));

    parentAccountGroup.transactions.push({
      ...transaction,
      debitAmount: debitAmount,
      creditAmount: creditAmount
    });
  });

  const categorizedData = Array.from(parentAccountMap.values());

  categorizedData.sort((a, b) => (a.parentAccountNo || '').localeCompare(b.parentAccountNo || ''));


  categorizedData.forEach(accountGroup => {



    accountGroup.transactions.sort((a, b) => {
      const dateA = new Date(a.postingDate || a.documentDate || a.dueDate);
      const dateB = new Date(b.postingDate || b.documentDate || b.dueDate);
      return dateA - dateB;
    });


    let cumulativeBalance = roundFinancial(accountGroup.netBalance);
    console.log(`Starting Cumulative Balance from Net Balance: ${cumulativeBalance}`);


    accountGroup.transactions.forEach((transaction, index) => {
      const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
      const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);
      const netAmount = roundFinancial(debitAmount - creditAmount);

      const previousBalance = cumulativeBalance;


      cumulativeBalance = roundFinancial(cumulativeBalance + netAmount);


      transaction.cumulativeBalanceLC = cumulativeBalance;
      transaction.debitCreditLC = netAmount;
      transaction.amountType = debitAmount > creditAmount ? 'Debit' : 'Credit';


    });

    accountGroup.closingBalance = cumulativeBalance;

  });

  return categorizedData;
};

const getSalesEnquiryMonthlyReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;

      const data = await SalesEnquiry.getSalesEnquiryMonthlyReport(
        dataFilter,
        req,
      );

      res.status(200).json({
        status: "success",
        data: data.records,
        totalRecords: data.totalRecords,
      });
    });
  } catch (error) {
    console.error("getSalesEnquiryMonthlyReport Error:", error);
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};







// Enhanced Journal Entries Query with all required transaction types


// Enhanced Partner Categorization function
const categorizeByPartners = async (transactions, pool, fromDate) => {
  // Filter for Customer/Vendor accounts (Accounts Receivable/Payable)
  const customerVendorAccountsQuery = `
    SELECT id FROM chart_accounts 
    WHERE account_no LIKE '11%' OR account_no LIKE '12%' OR account_no LIKE '21%' OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%' OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%' OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%' OR account_name LIKE '%creditor%'
  `;

  const accountsResult = await pool.request().query(customerVendorAccountsQuery);
  const customerVendorAccountIds = accountsResult.recordset.map(row => row.id);

  console.log("Customer/Vendor Account IDs:", customerVendorAccountIds);

  // Group transactions by document to ensure we capture complete entries
  const transactionGroups = {};
  transactions.forEach(transaction => {
    const transactionKey = `${transaction.document_id}_${transaction.origin}`;
    if (!transactionGroups[transactionKey]) {
      transactionGroups[transactionKey] = [];
    }
    transactionGroups[transactionKey].push(transaction);
  });

  const partnerEntries = [];

  // Process each transaction group
  Object.values(transactionGroups).forEach(transactionGroup => {
    console.log(`Processing transaction group ${transactionGroup[0].document_id} with ${transactionGroup.length} entries`);

    // Find entries with Customer/Vendor accounts
    const customerVendorEntries = transactionGroup.filter(row =>
      row.partnerId !== null &&
      row.partnerId !== undefined &&
      customerVendorAccountIds.includes(row.accountId)
    );

    if (customerVendorEntries.length > 0) {
      // Use the first customer/vendor entry
      const customerEntry = customerVendorEntries[0];
      partnerEntries.push(customerEntry);
    } else {
      // Fallback: look for any entry with partner info
      const entriesWithPartner = transactionGroup.filter(row =>
        row.partnerId !== null && row.partnerId !== undefined
      );

      if (entriesWithPartner.length > 0) {
        // Prefer entries where accountNo looks like a partner code (starts with letter)
        const partnerCodeEntries = entriesWithPartner.filter(row =>
          row.accountNo && /^[A-Za-z]/.test(row.accountNo)
        );
        partnerEntries.push(partnerCodeEntries.length > 0 ? partnerCodeEntries[0] : entriesWithPartner[0]);
      }
    }
  });

  if (partnerEntries.length === 0) {
    return [];
  }

  // Get partner information
  const uniquePartnerIds = [...new Set(partnerEntries.map(row => row.partnerId).filter(id => id))];
  let transactionsWithPartnerInfo = [...partnerEntries];

  if (uniquePartnerIds.length > 0) {
    const partnerPlaceholders = uniquePartnerIds.map((_, index) => `@partnerId${index}`).join(', ');
    const partnersQuery = `
      SELECT 
        bp.id AS partner_id,
        bp.code AS partner_code,
        bp.name AS partner_name
      FROM businesspartners bp
      WHERE bp.id IN (${partnerPlaceholders})
    `;

    const partnerRequest = pool.request();
    uniquePartnerIds.forEach((partnerId, index) => {
      partnerRequest.input(`partnerId${index}`, sql.Int, partnerId);
    });

    const partnersResult = await partnerRequest.query(partnersQuery);
    const partnerMap = new Map();

    partnersResult.recordset.forEach(partner => {
      partnerMap.set(partner.partner_id, partner);
    });

    transactionsWithPartnerInfo = transactionsWithPartnerInfo.map(transaction => {
      const partnerInfo = partnerMap.get(transaction.partnerId);
      return {
        ...transaction,
        partnerCode: partnerInfo?.partner_code || null,
        partnerName: partnerInfo?.partner_name || transaction.partnerName || 'Unknown Partner'
      };
    });
  }

  const roundFinancial = (amount, decimals = 2) => {
    if (amount === null || amount === undefined) return 0;
    if (Math.abs(amount) < 0.000001) return 0;
    return Math.round(amount * Math.pow(10, decimals)) / Math.pow(10, decimals);
  };

  // Calculate opening balances for each partner
  const partnerOpeningBalances = new Map();

  if (uniquePartnerIds.length > 0) {
    const partnerPlaceholders = uniquePartnerIds.map((_, index) => `@partnerId${index}`).join(', ');

    const openingBalanceQuery = `
      WITH AllTransactions AS (
        ${getJournalEntriesQuery()}
        UNION ALL ${getContraEntriesQuery()}
      )
      SELECT 
        partnerId,
        SUM(debitAmount - creditAmount) AS openingBalance
      FROM AllTransactions
      WHERE partnerId IN (${partnerPlaceholders})
        AND accountId IN (${customerVendorAccountIds.join(',')})
        AND postingDate < @fromDate
      GROUP BY partnerId
    `;

    const openingBalanceRequest = pool.request().input("fromDate", sql.Date, fromDate);
    uniquePartnerIds.forEach((partnerId, index) => {
      openingBalanceRequest.input(`partnerId${index}`, sql.Int, partnerId);
    });

    const openingBalanceResult = await openingBalanceRequest.query(openingBalanceQuery);
    openingBalanceResult.recordset.forEach(row => {
      partnerOpeningBalances.set(row.partnerId, roundFinancial(row.openingBalance || 0));
    });
  }

  // Group transactions by partner
  const partnerMap = new Map();

  transactionsWithPartnerInfo.forEach(transaction => {
    const partnerId = transaction.partnerId;
    const partnerCode = transaction.partnerCode;
    const partnerName = transaction.partnerName;

    if (!partnerMap.has(partnerId)) {
      const openingBalance = partnerOpeningBalances.get(partnerId) || 0;

      partnerMap.set(partnerId, {
        partnerId: partnerId,
        partnerCode: partnerCode,
        partnerName: partnerName,
        isPartnerGroup: true,
        transactionCount: 0,
        totalDebit: 0,
        totalCredit: 0,
        netBalance: 0,
        openingBalance: openingBalance,
        closingBalance: 0,
        transactions: []
      });
    }

    const partnerGroup = partnerMap.get(partnerId);
    partnerGroup.transactionCount++;

    const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
    const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);

    partnerGroup.totalDebit = roundFinancial(partnerGroup.totalDebit + debitAmount);
    partnerGroup.totalCredit = roundFinancial(partnerGroup.totalCredit + creditAmount);
    partnerGroup.netBalance = roundFinancial(partnerGroup.netBalance + (debitAmount - creditAmount));

    // Prepare transaction for display
    const displayTransaction = {
      ...transaction,
      accountNo: transaction.partnerCode,
      accountName: transaction.partnerName,
      debitAmount: debitAmount,
      creditAmount: creditAmount,
      // Clean up for partner view
      offsetAccount: null,
      offsetAccountName: null
    };

    partnerGroup.transactions.push(displayTransaction);
  });

  // Convert to array and calculate cumulative balances
  const categorizedData = Array.from(partnerMap.values());

  // Sort by partner name
  categorizedData.sort((a, b) => (a.partnerName || '').localeCompare(b.partnerName || ''));

  // Calculate cumulative balances and closing balances
  categorizedData.forEach(partnerGroup => {
    // Calculate closing balance
    let partnerCumulativeBalance = roundFinancial(partnerGroup.openingBalance);

    partnerGroup.transactions.forEach(transaction => {
      const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
      const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);
      partnerCumulativeBalance = roundFinancial(partnerCumulativeBalance + debitAmount - creditAmount);
    });

    partnerGroup.closingBalance = roundFinancial(partnerCumulativeBalance);

    // Sort transactions by date
    partnerGroup.transactions.sort((a, b) => {
      const dateA = new Date(a.postingDate || a.documentDate || a.dueDate);
      const dateB = new Date(b.postingDate || b.documentDate || b.dueDate);
      return dateA - dateB;
    });

    // Calculate cumulative balance for each transaction
    let childCumulativeBalance = roundFinancial(partnerGroup.openingBalance);

    partnerGroup.transactions = partnerGroup.transactions.map(transaction => {
      const debitAmount = roundFinancial(parseFloat(transaction.debitAmount) || 0);
      const creditAmount = roundFinancial(parseFloat(transaction.creditAmount) || 0);
      const netAmount = roundFinancial(debitAmount - creditAmount);

      childCumulativeBalance = roundFinancial(childCumulativeBalance + netAmount);

      return {
        ...transaction,
        debitAmount: debitAmount,
        creditAmount: creditAmount,
        debitCreditLC: netAmount,
        amountType: debitAmount > 0 ? 'Debit' : 'Credit',
        cumulativeBalanceLC: childCumulativeBalance
      };
    });
  });

  return categorizedData;
};

const parseCommaSeparated = (values) => {
  // If values is null, undefined, or empty array, return null
  if (!values || values.length === 0) return null;
  if (Array.isArray(values)) {
    // Filter out null, undefined, empty strings
    const filtered = values.filter(v => v !== null && v !== undefined && v !== '');
    // If after filtering there are no values, return null
    if (filtered.length === 0) return null;
    return filtered.join(',');
  }
  // If it's a string, trim it
  if (typeof values === 'string') {
    const trimmed = values.trim();
    return trimmed === '' ? null : trimmed;
  }
  return null;
};
const correctSourceDocumentIds = async (transactions, pool) => {
  const opJournalIds = [...new Set(
    transactions
      .filter(t => t.VoucherType === 'Outgoing Payment' || t.origin === 'OP')
      .map(t => t.JournalEntryId || t.SourceDocumentId)
      .filter(Boolean)
  )];
  const ipJournalIds = [...new Set(
    transactions
      .filter(t => t.VoucherType === 'Incoming Payment' || t.origin === 'IP')
      .map(t => t.JournalEntryId || t.SourceDocumentId)
      .filter(Boolean)
  )];

  const opMap = new Map();
  const ipMap = new Map();

  if (opJournalIds.length > 0) {
    const req = pool.request();
    const placeholders = opJournalIds.map((id, i) => {
      req.input(`opJid${i}`, sql.Int, id);
      return `@opJid${i}`;
    }).join(', ');
    const res = await req.query(
      `SELECT id, transaction_no FROM outgoing_payments WHERE transaction_no IN (${placeholders})`
    );
    res.recordset.forEach(row => opMap.set(row.transaction_no, row.id));
  }

  if (ipJournalIds.length > 0) {
    const req = pool.request();
    const placeholders = ipJournalIds.map((id, i) => {
      req.input(`ipJid${i}`, sql.Int, id);
      return `@ipJid${i}`;
    }).join(', ');
    const res = await req.query(
      `SELECT id, transaction_no FROM incoming_payments WHERE transaction_no IN (${placeholders})`
    );
    res.recordset.forEach(row => ipMap.set(row.transaction_no, row.id));
  }

  return transactions.map(tx => {
    const journalId = tx.JournalEntryId || tx.SourceDocumentId;
    if ((tx.VoucherType === 'Outgoing Payment' || tx.origin === 'OP') && opMap.has(journalId)) {
      return { ...tx, SourceDocumentId: opMap.get(journalId) };
    }
    if ((tx.VoucherType === 'Incoming Payment' || tx.origin === 'IP') && ipMap.has(journalId)) {
      return { ...tx, SourceDocumentId: ipMap.get(journalId) };
    }
    return tx;
  });
};

const getGeneralLedgerReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const {
        selectedPartners = [],
        selectedAccounts = [],
        fromDate,
        toDate,
        dateType = 'Document Date',
        transaction_code = [],
        businessPartnerCode = '',
        businessPartnerName = '',
        accountCode = '',
        accountName = '',
        transactionCode = '',
        transactionName = '',
        voucherType = '',
        reconciliationStatus = 'All',
        selectionCriteria = ''
      } = req.body;

      const pool = await getConnection(req);

      // Prepare parameters for stored procedure
      const request = pool.request();

      // Date parameters
      request.input('FromDate', sql.Date, fromDate || null);
      request.input('ToDate', sql.Date, toDate || null);
      request.input('DateType', sql.VarChar(20), dateType || 'Document Date');

      // Business Partner filters
      request.input('BusinessPartnerCode', sql.VarChar(50), businessPartnerCode || null);
      request.input('BusinessPartnerName', sql.NVarChar(255), businessPartnerName || null);

      // Handle selected partners - convert array to comma-separated string
      const partnerIds = parseCommaSeparated(selectedPartners);
      request.input('SelectedPartners', sql.NVarChar(sql.MAX), partnerIds || null);

      // Account filters
      request.input('AccountCode', sql.VarChar(50), accountCode || null);
      request.input('AccountName', sql.NVarChar(255), accountName || null);

      // Handle selected accounts - convert array to comma-separated string
      const accountIds = parseCommaSeparated(selectedAccounts);
      request.input('SelectedAccounts', sql.NVarChar(sql.MAX), accountIds || null);

      // Transaction Code filters
      request.input('TransactionCode', sql.VarChar(50), transactionCode || null);
      request.input('TransactionName', sql.NVarChar(255), transactionName || null);

      // Handle transaction codes - convert array to comma-separated string
      const transactionCodes = parseCommaSeparated(transaction_code);
      request.input('TransactionCodes', sql.NVarChar(sql.MAX), transactionCodes || null);

      // Other filters
      request.input('VoucherType', sql.VarChar(50), voucherType || null);
      request.input('ReconciliationStatus', sql.VarChar(20), reconciliationStatus || 'All');
      request.input('SelectionCriteria', sql.VarChar(50), selectionCriteria || null);

      const isAccountMode = (accountIds && accountIds !== '') && !(partnerIds && partnerIds !== '');
      request.input('ViewMode', sql.VarChar(10), isAccountMode ? 'Account' : 'Partner');

      console.log('Executing General Ledger Report with parameters:', {
        fromDate,
        toDate,
        dateType,
        selectedPartners: partnerIds,
        selectedAccounts: accountIds,
        transactionCodes: transactionCodes
      });

      // Execute the stored procedure
      const result = await request.execute('sp_GetGeneralLedgerReport');

      // Get the transactions result
      const transactions = result.recordset;
      console.log("transactionsdocs", transactions);
      console.log("GL DEBUG ViewMode:", isAccountMode ? 'Account' : 'Partner');
      console.log("GL DEBUG columns:", transactions.length ? Object.keys(transactions[0]) : 'no rows');
      console.log("GL DEBUG first row:", transactions[0]);
      console.log("GL DEBUG opening total:", calculateTotalOpeningBalance(transactions));

      // 🔧 FIX: OP/IP rows come back with journal_entry.id in SourceDocumentId
      // instead of the actual outgoing_payments/incoming_payments id.
      // Remap it before it flows into processing.
      const correctedTransactions = await correctSourceDocumentIds(transactions, pool);

      // Process the results to match your existing format
      const processedResults = await processGeneralLedgerResults(correctedTransactions, pool, isAccountMode);

      // Group by partner (similar to your existing categorizeByPartners function)
      const categorizedResults = isAccountMode
        ? await categorizeByAccountFromProc(processedResults, pool)
        : await categorizeByPartnersFromProc(processedResults, pool);

      res.status(200).json({
        status: 'success',
        data: categorizedResults,
        categorizationType: isAccountMode ? 'accounts' : 'partners',
        totalRecords: transactions.length,
        summary: {
          openingBalance: calculateTotalOpeningBalance(transactions),
          totalDebit: calculateTotalDebit(transactions),
          totalCredit: calculateTotalCredit(transactions),
          closingBalance: calculateTotalClosingBalance(transactions)
        }
      });
    });
  } catch (error) {
    console.error("Error in getGeneralLedgerReport:", error);
    res.status(500).json({
      status: 'error',
      message: error.message,
      details: error.stack
    });
  }
};

const processGeneralLedgerResults = (transactions, pool, isAccountMode = false) => {
  // Group by whichever key this mode actually returns rows for.
  // Partner mode groups by PartnerId (unchanged). Account mode has no
  // PartnerId on its rows at all, so it must group by AccountId instead —
  // grouping by PartnerId here silently dropped every account-mode row.
  const groupMap = new Map();

  transactions.forEach(tx => {
    const key = isAccountMode ? tx.AccountId : tx.PartnerId;
    if (!key) return;

    if (!groupMap.has(key)) {
      groupMap.set(key, {
        partnerId: isAccountMode ? null : key,
        accountId: isAccountMode ? key : null,
        openingBalance: tx.OpeningBalance || 0,
        transactions: []
      });
    }

    groupMap.get(key).transactions.push(tx);
  });

  // Process each partner's transactions
  const processedResults = [];

  groupMap.forEach((partnerData, groupKey) => {
    // Sort transactions by date
    const sortedTxs = partnerData.transactions.sort((a, b) => {
      const dateA = new Date(a.DocumentDate || a.PostingDate);
      const dateB = new Date(b.DocumentDate || b.PostingDate);
      return dateA - dateB;
    });

    // Calculate running balance
    let runningBalance = partnerData.openingBalance;

    sortedTxs.forEach(tx => {
      const netAmount = (tx.DebitAmount || 0) - (tx.CreditAmount || 0);
      runningBalance += netAmount;

      processedResults.push({
        document_id: tx.SourceDocumentId,
        postingDate: tx.PostingDate,
        dueDate: tx.DueDate,
        documentDate: tx.DocumentDate,
        real_invoice_number: tx.ReferenceNumber,
        docNo: tx.VoucherNumber,
        series: tx.VoucherNumber,
        transNo: tx.VoucherNumber,
        remarks: tx.Narration,
        offsetAccount: tx.OffsetAccountCode || null,
        offsetAccountName: tx.OffsetAccountName || null,
        debitAmount: tx.DebitAmount || 0,
        creditAmount: tx.CreditAmount || 0,
        debitCreditLC: tx.DebitAmount - tx.CreditAmount,
        documentType: tx.VoucherType,
        partnerId: tx.PartnerId || null,
        partnerName: tx.PartnerName,
        accountId: tx.AccountId,
        accountCode: tx.AccountCode,
        accountName: tx.AccountName,
        origin: tx.TransactionCode,
        origin_document: tx.SourceDocumentId,
        origin_doc_no: tx.ReferenceNumber,
        origin_display_no: tx.DisplayDocNo || tx.ReferenceNumber,
        journalEntryId: tx.JournalEntryId,
        partnerCode: tx.PartnerCode,
        accountNo: tx.AccountCode,
        accountName: tx.AccountName,
        amountType: tx.DebitAmount > tx.CreditAmount ? 'Debit' : 'Credit',
        cumulativeBalanceLC: runningBalance,
        openingBalance: partnerData.openingBalance,
        sourceTable: tx.SourceTable
      });
    });
  });

  return processedResults;
};
const categorizeByPartnersFromProc = async (transactions, pool) => {
  if (!transactions || transactions.length === 0) {
    return [];
  }

  // Group by partner
  const partnerMap = new Map();

  transactions.forEach(transaction => {
    const partnerId = transaction.partnerId;

    if (!partnerId) return; // Skip transactions without partner

    if (!partnerMap.has(partnerId)) {
      partnerMap.set(partnerId, {
        partnerId: partnerId,
        partnerCode: transaction.partnerCode,
        partnerName: transaction.partnerName,
        isPartnerGroup: true,
        transactionCount: 0,
        totalDebit: 0,
        totalCredit: 0,
        netBalance: 0,
        openingBalance: transaction.openingBalance || 0,
        closingBalance: 0,
        transactions: []
      });
    }

    const partnerGroup = partnerMap.get(partnerId);
    partnerGroup.transactionCount++;
    partnerGroup.totalDebit += transaction.debitAmount || 0;
    partnerGroup.totalCredit += transaction.creditAmount || 0;
    partnerGroup.netBalance += (transaction.debitAmount || 0) - (transaction.creditAmount || 0);

    // Clean up transaction for display
    const displayTransaction = {
      ...transaction,
      accountNo: transaction.partnerCode,
      accountName: transaction.partnerName,
      offsetAccount: null,
      offsetAccountName: null
    };

    partnerGroup.transactions.push(displayTransaction);
  });

  // Convert to array and sort
  const categorizedData = Array.from(partnerMap.values());
  categorizedData.sort((a, b) => (a.partnerName || '').localeCompare(b.partnerName || ''));

  // Calculate closing balances - IMPORTANT: Use the cumulativeBalanceLC from processed results
  categorizedData.forEach(partnerGroup => {
    // Sort transactions by date
    partnerGroup.transactions.sort((a, b) => {
      const dateA = new Date(a.postingDate || a.documentDate || a.dueDate);
      const dateB = new Date(b.postingDate || b.documentDate || b.dueDate);
      return dateA - dateB;
    });

    // Use the opening balance and cumulative balance from the processed results
    // The cumulativeBalanceLC already includes the running balance
    partnerGroup.closingBalance = partnerGroup.transactions.length > 0
      ? partnerGroup.transactions[partnerGroup.transactions.length - 1].cumulativeBalanceLC
      : partnerGroup.openingBalance;
  });

  return categorizedData;
};

const categorizeByAccountFromProc = async (transactions, pool) => {
  if (!transactions || transactions.length === 0) {
    return [];
  }

  // One flat group per Account — no partner sub-splitting.
  const accountMap = new Map();

  transactions.forEach(transaction => {
    const accountId = transaction.accountId;
    if (!accountId) return;

    if (!accountMap.has(accountId)) {
      accountMap.set(accountId, {
        accountId: accountId,
        accountNo: transaction.accountNo,
        accountName: transaction.accountName,
        parentAccountId: accountId,
        parentAccountNo: transaction.accountNo,
        parentAccountName: transaction.accountName,
        isParentAccountGroup: true,
        isParentAccount: true,
        transactionCount: 0,
        totalDebit: 0,
        totalCredit: 0,
        netBalance: 0,
        openingBalance: transaction.openingBalance || 0,
        closingBalance: 0,
        transactions: []
      });
    }

    const accountGroup = accountMap.get(accountId);
    accountGroup.transactionCount++;
    accountGroup.totalDebit += transaction.debitAmount || 0;
    accountGroup.totalCredit += transaction.creditAmount || 0;
    accountGroup.netBalance += (transaction.debitAmount || 0) - (transaction.creditAmount || 0);

    accountGroup.transactions.push({ ...transaction });
  });

  const categorizedData = Array.from(accountMap.values());
  categorizedData.sort((a, b) => (a.accountNo || '').localeCompare(b.accountNo || ''));

  // One continuous chronological ledger per account, no per-partner reset.
  categorizedData.forEach(accountGroup => {
    accountGroup.transactions.sort((a, b) => {
      const dateA = new Date(a.postingDate || a.documentDate || a.dueDate);
      const dateB = new Date(b.postingDate || b.documentDate || b.dueDate);
      return dateA - dateB;
    });

    let cumulativeBalance = accountGroup.openingBalance || 0;
    accountGroup.transactions = accountGroup.transactions.map(transaction => {
      const debitAmount = parseFloat(transaction.debitAmount) || 0;
      const creditAmount = parseFloat(transaction.creditAmount) || 0;
      cumulativeBalance += (debitAmount - creditAmount);

      return {
        ...transaction,
        debitAmount,
        creditAmount,
        debitCreditLC: debitAmount - creditAmount,
        amountType: debitAmount > creditAmount ? 'Debit' : 'Credit',
        cumulativeBalanceLC: cumulativeBalance
      };
    });

    accountGroup.closingBalance = cumulativeBalance;
  });

  return categorizedData;
};

const calculateTotalOpeningBalance = (transactions) => {
  if (!transactions || transactions.length === 0) return 0;
  // Get unique partners and their opening balances
  const partnerBalances = new Map();
  transactions.forEach(tx => {
    if (tx.PartnerId && !partnerBalances.has(tx.PartnerId)) {
      partnerBalances.set(tx.PartnerId, tx.OpeningBalance || 0);
    }
  });
  return Array.from(partnerBalances.values()).reduce((sum, val) => sum + val, 0);
};

const calculateTotalDebit = (transactions) => {
  if (!transactions || transactions.length === 0) return 0;
  return transactions.reduce((sum, tx) => sum + (tx.DebitAmount || 0), 0);
};

const calculateTotalCredit = (transactions) => {
  if (!transactions || transactions.length === 0) return 0;
  return transactions.reduce((sum, tx) => sum + (tx.CreditAmount || 0), 0);
};

const calculateTotalClosingBalance = (transactions) => {
  if (!transactions || transactions.length === 0) return 0;
  // Get unique partners and their closing balances
  const partnerBalances = new Map();
  transactions.forEach(tx => {
    if (tx.PartnerId && !partnerBalances.has(tx.PartnerId)) {
      const lastTxForPartner = transactions
        .filter(t => t.PartnerId === tx.PartnerId)
        .sort((a, b) => {
          const dateA = new Date(a.DocumentDate || a.PostingDate);
          const dateB = new Date(b.DocumentDate || b.PostingDate);
          return dateB - dateA;
        })[0];
      partnerBalances.set(tx.PartnerId, lastTxForPartner?.RunningBalance || 0);
    }
  });
  return Array.from(partnerBalances.values()).reduce((sum, val) => sum + val, 0);
};

// =====================================================================
// Legacy Functions - Keep for backward compatibility
// =====================================================================

const getOriginCodes = (transaction_codes) => {
  console.log("Received transaction_codes:", transaction_codes);

  const codes = Array.isArray(transaction_codes) ? transaction_codes : [transaction_codes];

  const originMap = {
    'Sales Invoice': 'SI',
    'Sales Credit Memo': 'SCM',
    'Sales Delivery': 'SD',
    'Sales Advance Payment': 'SAP',
    'Sales Return Request': 'SRR',
    'Purchase Invoice': 'PI',
    'Purchase Credit Memo': 'PCM',
    'Purchase Receipt': 'PR',
    'Purchase Advance': 'PA',
    'Purchase Return': 'PRET',
    'Material Receipt': 'MR',
    'Material Issue': 'MI',
    'Material Transfer': 'MT',
    'Customer Receipt': 'CR',
    'Incoming Payments': 'IP',
    'Outgoing Payments': 'OP',
    'Job Costing': 'JC',
    'Journal Entry': 'JE',
    'Contra Entry': 'CE'
  };

  const originCodes = codes
    .map(code => originMap[code])
    .filter(code => code !== null && code !== undefined);

  console.log("Mapped origin codes:", originCodes);
  return originCodes;
};



// Helper function to get date field based on type
const getDateField = (dateType) => {
  switch (dateType) {
    case 'Due Date':
      return 'dueDate';
    case 'Document Date':
      return 'documentDate';
    case 'Posting Date':
    default:
      return 'postingDate';
  }
};




const getSalesInvoicesQuery = () => `
  SELECT 
    si.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(si.invoice_no AS NVARCHAR(50))  AS real_invoice_number,
    CAST(si.invoice_no AS NVARCHAR(50))  AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,  
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Sales Invoice' AS documentType,
    bp.name AS partnerName,
    si.customer_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM sales_invoice si
  INNER JOIN businesspartners bp 
    ON si.customer_id = bp.id
  INNER JOIN journal_entry je 
    ON si.journal_id = je.id 
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Sales Credit Memo query

const getSalesCreditMemosQuery = () => `
  SELECT 
    scm.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(scm.credit_no AS NVARCHAR(50))  AS real_invoice_number,
    CAST(scm.credit_no AS NVARCHAR(50))   AS docNo,
    je.journal_no AS series,
   
     je.journal_no  AS transNo,  
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Sales Credit Memo' AS documentType,
    bp.name AS partnerName,
    scm.customer_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM sales_creditmemo scm
  INNER JOIN businesspartners bp 
    ON scm.customer_id = bp.id
  INNER JOIN journal_entry je 
     ON scm.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;
// Sales Delivery query - CORRECTED
const getSalesDeliveriesQuery = () => `
  SELECT 
    sd.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(sd.delivery_no AS NVARCHAR(50)) AS real_invoice_number,
    CAST(sd.delivery_no AS NVARCHAR(50))  AS docNo,
    je.journal_no AS series,
     je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Sales Delivery' AS documentType,
    bp.name AS partnerName,
    sd.customer_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM sales_delivery sd
  INNER JOIN businesspartners bp 
    ON sd.customer_id = bp.id
  INNER JOIN journal_entry je 
    ON sd.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Sales Advance Payment query - CORRECTED
const getSalesAdvancePaymentsQuery = () => `
  SELECT 
    sap.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(sap.invoice_no AS NVARCHAR(50))  AS real_invoice_number,
    CAST(sap.invoice_no AS NVARCHAR(50))  AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Sales Advance Payment' AS documentType,
    bp.name AS partnerName,
    sap.customer_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM sales_adv_pay sap
  INNER JOIN businesspartners bp 
    ON sap.customer_id = bp.id
  INNER JOIN journal_entry je 
    ON sap.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Sales Return Request query - CORRECTED
const getSalesReturnRequestsQuery = () => `
  SELECT 
    srr.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(srr.return_no AS NVARCHAR(50)) AS real_invoice_number,
    CAST(srr.return_no AS NVARCHAR(50)) AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Sales Return Request' AS documentType,
    bp.name AS partnerName,
    srr.customer_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM sales_returnrequest srr
  INNER JOIN businesspartners bp 
    ON srr.customer_id = bp.id
  INNER JOIN journal_entry je 
    ON srr.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Purchase Invoice query - FIXED
const getPurchaseInvoicesQuery = () => `
  SELECT 
    pi.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(pi.invoice_no AS NVARCHAR(50))  AS real_invoice_number,
    CAST(pi.invoice_no AS NVARCHAR(50))  AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Purchase Invoice' AS documentType,
    bp.name AS partnerName,
    pi.vendor_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM purchase_invoice pi
  INNER JOIN businesspartners bp 
    ON pi.vendor_id = bp.id
  INNER JOIN journal_entry je 
    ON pi.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Purchase Credit Memo query - FIXED
const getPurchaseCreditMemosQuery = () => `
  SELECT 
    pcm.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(pcm.credit_no AS NVARCHAR(50))  AS real_invoice_number,
    CAST(pcm.credit_no AS NVARCHAR(50))   AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Purchase Credit Memo' AS documentType,
    bp.name AS partnerName,
    pcm.vendor_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM purchase_creditmemo pcm
  INNER JOIN businesspartners bp 
    ON pcm.vendor_id = bp.id
  INNER JOIN journal_entry je 
    ON pcm.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Purchase Receipt query
const getPurchaseReceiptsQuery = () => `
  SELECT 
    pr.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(pr.receipt_no AS NVARCHAR(50)) AS real_invoice_number,
    CAST(pr.receipt_no AS NVARCHAR(50)) AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Purchase Receipt' AS documentType,
    bp.name AS partnerName,
    pr.vendor_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM purchase_receipt pr
  INNER JOIN businesspartners bp 
    ON pr.vendor_id = bp.id
  INNER JOIN journal_entry je 
    ON pr.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Purchase Advance query - FIXED
const getPurchaseAdvancesQuery = () => `
  SELECT 
    pa.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
     CAST(pa.invoice_no AS NVARCHAR(50))   AS real_invoice_number,
     CAST(pa.invoice_no AS NVARCHAR(50))  AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Purchase Advance' AS documentType,
    bp.name AS partnerName,
    pa.vendor_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM purchase_advancepay pa
  INNER JOIN businesspartners bp 
    ON pa.vendor_id = bp.id
  INNER JOIN journal_entry je 
    ON pa.journal_id = je.id
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE pa.is_active = 1
`;

// Purchase Return query
const getPurchaseReturnsQuery = () => `
  SELECT 
    pret.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(pret.return_no AS NVARCHAR(50))  AS real_invoice_number,
    CAST(pret.return_no AS NVARCHAR(50))  AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,
    je.remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,         
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Purchase Return' AS documentType,
    bp.name AS partnerName,
    pret.vendor_id AS partnerId,
    jea.gl_account_id AS accountId,
    je.origin AS origin
  FROM purchase_return pret
  INNER JOIN businesspartners bp 
    ON pret.vendor_id = bp.id
  INNER JOIN journal_entry je 
    ON  pret.journal_id   =  je.id 
  LEFT JOIN journal_entry_accounting jea 
    ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc 
    ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;



const getIncomingPaymentsQuery = () => `
  SELECT 
    ip.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS real_invoice_number,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,  
    COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Incoming Payment' AS documentType,
    bp.name AS partnerName,
    ip.vendor_id AS partnerId,
    jea.gl_account_id AS accountId,
    'IP' AS origin
  FROM incoming_payments ip
  INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
  INNER JOIN journal_entry je ON ip.transaction_no = je.id
  INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

const getOutgoingPaymentsQuery = () => `
  SELECT 
    op.id AS document_id,
    je.posting_date AS postingDate,
    je.due_date AS dueDate,
    je.document_date AS documentDate,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS real_invoice_number,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS docNo,
    je.journal_no AS series,
    je.journal_no AS transNo,  
    COALESCE(je.remarks, op.journal_remarks, op.remarks) AS remarks,
    acc.account_no AS offsetAccount,
    acc.account_name AS offsetAccountName,
    jea.debit AS debitAmount,
    jea.credit AS creditAmount,   
    (jea.debit - jea.credit) AS debitCreditLC,
    'Outgoing Payment' AS documentType,
    bp.name AS partnerName,
    op.vendor_id AS partnerId,
    jea.gl_account_id AS accountId,
    'OP' AS origin
  FROM outgoing_payments op
  INNER JOIN businesspartners bp ON op.vendor_id = bp.id
  INNER JOIN journal_entry je ON op.transaction_no = je.id
  INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc ON jea.gl_account_id = acc.id
  WHERE 1 = 1
`;

// Journal Entry query 
// const getJournalEntriesQuery = () => `
//   SELECT 
//     je.id AS document_id,
//     je.posting_date as postingDate,
//     je.due_date as dueDate,
//     je.document_date as documentDate,
//     CAST(je.journal_no AS NVARCHAR(50)) as real_invoice_number,
//     CAST(je.journal_no AS NVARCHAR(50))  as docNo,
//     je.journal_no as series,
//     je.journal_no as transNo,
//     je.remarks,
//     acc.account_no as offsetAccount,
//     acc.account_name as offsetAccountName,
//     jea.debit as debitAmount,         
//     jea.credit as creditAmount,   
//     (jea.debit - jea.credit) as debitCreditLC,
//     'Journal Entry' as documentType,
//     NULL as partnerName,
//     NULL as partnerId,
//     jea.gl_account_id as accountId,
//     je.origin as origin
//   FROM journal_entry je
//   INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
//   LEFT JOIN chart_accounts acc ON jea.gl_account_id = acc.id
//   WHERE 1 = 1
// `;


const getJournalEntriesQuery = () => `
  SELECT 
    je.id AS document_id,
    je.posting_date as postingDate,
    je.due_date as dueDate,
    je.document_date as documentDate,
    CAST(je.journal_no AS NVARCHAR(50)) as real_invoice_number,
    CAST(je.journal_no AS NVARCHAR(50)) as docNo,
    je.journal_no as series,
    je.trans_no as transNo,
    je.remarks,
    acc.account_no as offsetAccount,
    acc.account_name as offsetAccountName,
    jea.debit as debitAmount,         
    jea.credit as creditAmount,   
    (jea.debit - jea.credit) as debitCreditLC,
   
    'Journal Entry' as documentType,

    CASE 
    
      WHEN je.origin = 'OP' AND jea.debit > 0 THEN 
        CASE 
          WHEN op.vendor_id IS NOT NULL THEN op.vendor_id
          ELSE NULL
        END
     
      WHEN je.origin = 'IP' AND jea.credit > 0 THEN 
        CASE 
          WHEN ip.vendor_id IS NOT NULL THEN ip.vendor_id
          ELSE NULL
        END
     
      WHEN je.origin IN ('SI', 'SCM', 'SD', 'SAP', 'SRR') AND jea.debit > 0 THEN 
        CASE 
          WHEN si.customer_id IS NOT NULL THEN si.customer_id
          WHEN scm.customer_id IS NOT NULL THEN scm.customer_id
          WHEN sd.customer_id IS NOT NULL THEN sd.customer_id
          WHEN sap.customer_id IS NOT NULL THEN sap.customer_id
          WHEN srr.customer_id IS NOT NULL THEN srr.customer_id
          ELSE NULL
        END
    
      WHEN je.origin IN ('PI', 'PCM', 'PR', 'PA', 'PRET') AND jea.credit > 0 THEN 
        CASE 
          WHEN pi.vendor_id IS NOT NULL THEN pi.vendor_id
          WHEN pcm.vendor_id IS NOT NULL THEN pcm.vendor_id
          WHEN pr.vendor_id IS NOT NULL THEN pr.vendor_id
          WHEN pa.vendor_id IS NOT NULL THEN pa.vendor_id
          WHEN pret.vendor_id IS NOT NULL THEN pret.vendor_id
          ELSE NULL
        END
      ELSE NULL
    END as partnerId,
    
    CASE 
      -- For outgoing payments, partner is on the debit entry (customer/vendor)
      WHEN je.origin = 'OP' AND jea.debit > 0 THEN bp_op.name
      -- For incoming payments, partner is on the credit entry (customer/vendor)  
      WHEN je.origin = 'IP' AND jea.credit > 0 THEN bp_ip.name
      -- For sales transactions, partner is on the debit entry (customer)
      WHEN je.origin IN ('SI', 'SCM', 'SD', 'SAP', 'SRR') AND jea.debit > 0 THEN 
        COALESCE(bp_si.name, bp_scm.name, bp_sd.name, bp_sap.name, bp_srr.name)
      -- For purchase transactions, partner is on the credit entry (vendor)
      WHEN je.origin IN ('PI', 'PCM', 'PR', 'PA', 'PRET') AND jea.credit > 0 THEN 
        COALESCE(bp_pi.name, bp_pcm.name, bp_pr.name, bp_pa.name, bp_pret.name)
      ELSE NULL
    END as partnerName,
    
    jea.gl_account_id as accountId,
    je.origin as origin,
    
  
    je.origin_no as origin_document,
    
  
    CASE 
      -- Sales documents
      WHEN je.origin = 'SI' THEN CAST(si.invoice_no AS NVARCHAR(50))
      WHEN je.origin = 'SCM' THEN CAST(scm.credit_no AS NVARCHAR(50))
      WHEN je.origin = 'SD' THEN CAST(sd.delivery_no AS NVARCHAR(50))
      WHEN je.origin = 'SAP' THEN CAST(sap.invoice_no AS NVARCHAR(50))
      WHEN je.origin = 'SRR' THEN CAST(srr.return_no AS NVARCHAR(50))
      -- Purchase documents
      WHEN je.origin = 'PI' THEN CAST(pi.invoice_no AS NVARCHAR(50))
      WHEN je.origin = 'PCM' THEN CAST(pcm.credit_no AS NVARCHAR(50))
      WHEN je.origin = 'PR' THEN CAST(pr.receipt_no AS NVARCHAR(50))
      WHEN je.origin = 'PA' THEN CAST(pa.invoice_no AS NVARCHAR(50))
      WHEN je.origin = 'PRET' THEN CAST(pret.return_no AS NVARCHAR(50))
      -- Payment documents
      WHEN je.origin = 'IP' THEN CAST(ip.incoming_no AS NVARCHAR(50))
      WHEN je.origin = 'OP' THEN CAST(op.outgoing_no AS NVARCHAR(50))
      -- Journal Entry and Contra Entry use their own numbers
      WHEN je.origin = 'JE' THEN CAST(je.journal_no AS NVARCHAR(50))
      ELSE NULL
    END as origin_doc_no
    
  FROM journal_entry je
  INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
  LEFT JOIN chart_accounts acc ON jea.gl_account_id = acc.id
  
 
  -- Sales documents
  LEFT JOIN sales_invoice si ON je.origin = 'SI' AND je.origin_no = si.id
  LEFT JOIN businesspartners bp_si ON si.customer_id = bp_si.id
  
  LEFT JOIN sales_creditmemo scm ON je.origin = 'SCM' AND je.origin_no = scm.id
  LEFT JOIN businesspartners bp_scm ON scm.customer_id = bp_scm.id
  
  LEFT JOIN sales_delivery sd ON je.origin = 'SD' AND je.origin_no = sd.id
  LEFT JOIN businesspartners bp_sd ON sd.customer_id = bp_sd.id
  
  LEFT JOIN sales_adv_pay sap ON je.origin = 'SAP' AND je.origin_no = sap.id
  LEFT JOIN businesspartners bp_sap ON sap.customer_id = bp_sap.id
  
  LEFT JOIN sales_returnrequest srr ON je.origin = 'SRR' AND je.origin_no = srr.id
  LEFT JOIN businesspartners bp_srr ON srr.customer_id = bp_srr.id
  
  -- Purchase documents
  LEFT JOIN purchase_invoice pi ON je.origin = 'PI' AND je.origin_no = pi.id
  LEFT JOIN businesspartners bp_pi ON pi.vendor_id = bp_pi.id
  
  LEFT JOIN purchase_creditmemo pcm ON je.origin = 'PCM' AND je.origin_no = pcm.id
  LEFT JOIN businesspartners bp_pcm ON pcm.vendor_id = bp_pcm.id
  
  LEFT JOIN purchase_receipt pr ON je.origin = 'PR' AND je.origin_no = pr.id
  LEFT JOIN businesspartners bp_pr ON pr.vendor_id = bp_pr.id
  
  LEFT JOIN purchase_advancepay pa ON je.origin = 'PA' AND je.origin_no = pa.id
  LEFT JOIN businesspartners bp_pa ON pa.vendor_id = bp_pa.id
  
  LEFT JOIN purchase_return pret ON je.origin = 'PRET' AND je.origin_no = pret.id
  LEFT JOIN businesspartners bp_pret ON pret.vendor_id = bp_pret.id
  
  -- Payment documents
  LEFT JOIN incoming_payments ip ON je.origin = 'IP' AND je.origin_no = ip.id
  LEFT JOIN businesspartners bp_ip ON ip.vendor_id = bp_ip.id
  
  LEFT JOIN outgoing_payments op ON je.origin = 'OP' AND je.origin_no = op.id
  LEFT JOIN businesspartners bp_op ON op.vendor_id = bp_op.id
  
  WHERE je.is_active = 1
`;

const getContraEntriesQuery = () => `
  SELECT 
    c.id AS document_id,
    c.posting_date as postingDate,
    c.due_date as dueDate,
    c.document_date as documentDate,
    CAST(c.contra_no AS NVARCHAR(50)) as real_invoice_number,
    CAST(c.remarks AS NVARCHAR(50)) as docNo,
    c.contra_no as series,
    c.contra_no as transNo,
    c.remarks,
    acc.account_no as offsetAccount,
    acc.account_name as offsetAccountName,
    ca.debit as debitAmount,         
    ca.credit as creditAmount,   
    (ca.debit - ca.credit) as debitCreditLC,
    'Contra Entry' as documentType,
    NULL as partnerName,
    NULL as partnerId,
    ca.gl_account_id as accountId,
    'CE' as origin,
    NULL as origin_document,  -- Contra entries don't have origin documents
    CAST(c.contra_no AS NVARCHAR(50)) as origin_doc_no  
  FROM contra c
  INNER JOIN contra_accounting ca ON c.id = ca.contra_id
  LEFT JOIN chart_accounts acc ON ca.gl_account_id = acc.id
  WHERE c.is_active = 1
`;

const getStockMovementReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const from_date = req.body.startDate;
      const to_date = req.body.endDate;
      // const status = req.body.status;
      const item_id = req.body.item_id;
      const warehouse_id = req.body.warehouse_id;

      const data = await Stocks.getStockMovementReport(from_date, to_date, warehouse_id, item_id, req);

      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// new stock movement report with eemployee branch wise filter 
const getStockMovementReports = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      try {
        const from_date = req.body.startDate;
        const to_date = req.body.endDate;
        const status = req.body.status;
        let warehouse_id = req.body.warehouse_id;

        const parseIds = (v) =>
          String(v || '')
            .split(',')
            .map(s => s.trim())
            .filter(s => s && !isNaN(parseInt(s, 10)));

        // Always look up the employee's assigned warehouses (e.g. "3,5")
        let assignedIds = [];
        if (req.user?.id) {
          try {
            const user = await User.getById(req.user.id, req);
            const empId = user?.emp_id;
            if (empId) {
              const employee = await Employee.getById(empId, req);
              assignedIds = parseIds(employee?.warehouse_id);
            }
          } catch (e) {
            assignedIds = [];
          }
        }

        // Restricted employee: requested warehouses must be inside their assigned ones
        if (assignedIds.length > 0) {
          const requested = (!warehouse_id || warehouse_id === 'All') ? [] : parseIds(warehouse_id);
          const permitted = requested.filter(id => assignedIds.includes(id));
          warehouse_id = (permitted.length > 0 ? permitted : assignedIds).join(',');
        }

        const employeeWarehouseId = assignedIds.length ? assignedIds.join(',') : null;

        const data = await Stocks.getStockMovementReports(from_date, to_date, warehouse_id, status, req, employeeWarehouseId);

        res.status(200).json({ status: 'success', data: data });
      } catch (err) {
        console.error('Stock movement report error:', err);
        res.status(500).json({ status: 'error', message: err.message });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesQuotationReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const {
        fromDate,
        toDate,
        companyId,
        salesEmployeeId,
        pageNumber = 1,
        pageSize = 50,
        search = "",
      } = req.body;

      const pool = await getConnection(req);

      const result = await pool
        .request()
        .input("fromDate", sql.Date, fromDate || null)
        .input("toDate", sql.Date, toDate || null)
        .input("companyId", sql.Int, companyId || null)
        .input("salesEmployeeId", sql.Int, salesEmployeeId || null)
        .input("pageNumber", sql.Int, pageNumber)
        .input("pageSize", sql.Int, pageSize)
        .input("search", sql.NVarChar(100), search || null)
        .execute("sp_GetSalesQuotationReport");

      res.status(200).json({
        status: "success",
        data: result.recordset || [],
        totalRecords: result.recordset?.length || 0,
      });
    });
  } catch (error) {
    console.error("Error in getSalesQuotationReport:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
};


const getStocksInOutReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const from_date = req.body.startDate;
      const to_date = req.body.endDate;
      const item_id = req.body.item_id;
      let warehouse_id = req.body.warehouse_id;
      const item_group_id = req.body.item_group_id;

      // Resolve employee's warehouse(s) if no explicit filter was sent
      let employeeWarehouseId = null;
      if ((!warehouse_id || warehouse_id === 'All') && req.user?.id) {
        try {
          const user = await User.getById(req.user.id, req);
          const empId = user?.emp_id;
          if (empId) {
            const employee = await Employee.getById(empId, req);
            // employee.warehouse_id may be a comma-separated string like "3,5"
            employeeWarehouseId = employee?.warehouse_id || null;
          }
        } catch (e) {
          employeeWarehouseId = null;
        }
      }

      const data = await Stocks.getStocksInOut(item_id, warehouse_id, item_group_id, from_date, to_date, req, employeeWarehouseId);

      res.status(200).json({
        status: 'success',
        data: data
      });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getStocksInOutBranchReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      try {
        const from_date = req.body.startDate;
        const to_date = req.body.endDate;
        const item_id = req.body.item_id;
        let warehouse_id = req.body.warehouse_id;
        const item_group_id = req.body.item_group_id;

        const parseIds = (v) =>
          String(v || '')
            .split(',')
            .map(s => s.trim())
            .filter(s => s && !isNaN(parseInt(s, 10)));

        // Always look up the employee's assigned warehouses (e.g. "3,5")
        let assignedIds = [];
        if (req.user?.id) {
          try {
            const user = await User.getById(req.user.id, req);
            const empId = user?.emp_id;
            if (empId) {
              const employee = await Employee.getById(empId, req);
              assignedIds = parseIds(employee?.warehouse_id);
            }
          } catch (e) {
            assignedIds = [];
          }
        }

        // Restricted employee: requested warehouses must be inside their assigned ones
        if (assignedIds.length > 0) {
          const requested = (!warehouse_id || warehouse_id === 'All') ? [] : parseIds(warehouse_id);
          const permitted = requested.filter(id => assignedIds.includes(id));
          warehouse_id = (permitted.length > 0 ? permitted : assignedIds).join(',');
        }

        const employeeWarehouseId = assignedIds.length ? assignedIds.join(',') : null;

        const data = await Stocks.getStocksInOutBranch(item_id, warehouse_id, item_group_id, from_date, to_date, req, employeeWarehouseId);

        res.status(200).json({
          status: 'success',
          data: data
        });
      } catch (err) {
        console.error('Stock in/out branch report error:', err);
        res.status(500).json({ status: 'error', message: err.message });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getEmployeeSalesReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const fromDate = req.body.fromDate;
      const toDate = req.body.toDate;
      const salesEmployeeId = req.body.sales_employee_id;
      const branchId = req.body.branch_id;

      const pool = await getConnection(req);

      // Build WHERE clause
      let whereClause = `
        WHERE si.invoice_date  >= @fromDate 
        AND si.invoice_date <= @toDate
        AND si.is_active = 1
        AND si.sales_emp_id IS NOT NULL
      `;

      if (salesEmployeeId && salesEmployeeId !== 'All') {
        whereClause += ` AND si.sales_emp_id = @salesEmployeeId`;
      }

      if (branchId && branchId !== 'All') {
        whereClause += ` AND si.branch_id = @branchId`;
      }

      const query = `
        SELECT 
          ROW_NUMBER() OVER (ORDER BY e.first_name, si.invoice_date) as s_no,
          si.id as invoice_id, si.customer_order_no as order_no,
          si.invoice_no,
          FORMAT(si.invoice_date, 'dd-MM-yyyy') as document_date,
          FORMAT(si.posting_date, 'dd-MM-yyyy') as posting_date,
          CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) as employee_name,
          ISNULL(bd.name, '') as branch_name,
          ISNULL(bd2.name, '') as branch_showroom_name,
          ISNULL(bp.name, '') as customer_name,
          ISNULL(CAST(si.gross_amount AS DECIMAL(18,2)), 0) as gross_amount,
          ISNULL(CAST(si.sub_total AS DECIMAL(18,2)), 0) as taxable_amount,
          ISNULL(CAST(si.tax AS DECIMAL(18,2)), 0) as tax_amount,
          ISNULL(CAST(si.discount AS DECIMAL(18,2)), 0) as discount,
          ISNULL(CAST(si.freight AS DECIMAL(18,2)), 0) as freight,
          ISNULL(CAST(si.special_discount AS DECIMAL(18,2)), 0) as special_discount,
          ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) as total_amount
        FROM sales_invoice si
        INNER JOIN employee e ON si.sales_emp_id = e.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN branch_details bd ON si.branch_id = bd.id
        LEFT JOIN branch_details bd2 ON si.branch_showroom_id = bd2.id
        ${whereClause}
        ORDER BY e.first_name, si.invoice_date
      `;

      const request = pool.request();
      request.input('fromDate', sql.Date, fromDate);
      request.input('toDate', sql.Date, toDate);

      if (salesEmployeeId && salesEmployeeId !== 'All') {
        request.input('salesEmployeeId', sql.Int, parseInt(salesEmployeeId));
      }

      if (branchId && branchId !== 'All') {
        request.input('branchId', sql.Int, parseInt(branchId));
      }

      const result = await request.query(query);

      // Calculate totals
      // const totals = result.recordset.reduce((acc, row) => ({
      //   totalTaxable: acc.totalTaxable + (parseFloat(row.taxable_amount) || 0),
      //   totalTax: acc.totalTax + (parseFloat(row.tax_amount) || 0),
      //   totalDiscount: acc.totalDiscount + (parseFloat(row.discount) || 0),
      //   totalFreight: acc.totalFreight + (parseFloat(row.freight) || 0),
      //   totalSpecialDiscount: acc.totalSpecialDiscount + (parseFloat(row.special_discount) || 0),
      //   totalAmount: acc.totalAmount + (parseFloat(row.total_amount) || 0)
      // }), { 
      //   totalTaxable: 0, 
      //   totalTax: 0,
      //   totalDiscount: 0,
      //   totalFreight: 0,
      //   totalSpecialDiscount: 0,
      //   totalAmount: 0 
      // });

      // // Add total row
      // const dataWithTotal = [...result.recordset];
      // if (dataWithTotal.length > 0) {
      //   dataWithTotal.push({
      //     s_no: 'TOTAL',
      //     invoice_id: '',
      //     invoice_no: '',
      //     employee_name: '',
      //     branch_name: '',
      //     branch_showroom_name: '',
      //     customer_name: '',
      //     taxable_amount: totals.totalTaxable,
      //     tax_amount: totals.totalTax,
      //     discount: totals.totalDiscount,
      //     freight: totals.totalFreight,
      //     special_discount: totals.totalSpecialDiscount,
      //     total_amount: totals.totalAmount
      //   });
      // }

      res.status(200).json({
        status: 'success',
        data: result.recordset
      });

    });
  } catch (error) {
    console.error('Error in getEmployeeSalesReport:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};


// const getSupplierMovingReport = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const supplierId = req.body.supplier_id;
//       const supplierName = req.body.supplier_name;
//       const itemId = req.body.item_id;
//       const itemNo = req.body.item_no;
//       const itemGroupId = req.body.item_group_id;   
// const brandId = req.body.brand_id;
//       const fromDate = req.body.fromDate;
//       const toDate = req.body.toDate;

//       const pool = await getConnection(req);

//       // Use dates from request if provided, otherwise use last 3 completed months
//       let startDate, endDate;
//       if (fromDate && toDate) {
//         startDate = new Date(fromDate);
//         endDate = new Date(toDate);
//       } else {
//         const currentDate = new Date();
//         const currentYear = currentDate.getFullYear();
//         const currentMonth = currentDate.getMonth();
//         startDate = new Date(currentYear, currentMonth - 3, 1);
//         endDate = new Date(currentYear, currentMonth, 0);
//       }

//       let whereClause = `WHERE i.is_active = 1 AND i.p_prefered_vendor_id IS NOT NULL`;

//       if (itemId && itemId !== '') {
//         whereClause += ` AND i.id = @itemId`;
//       }
//       if (itemNo && itemNo !== '') {
//         whereClause += ` AND i.item_no = @itemNo`;
//       }
//       if (supplierId && supplierId !== '') {
//         whereClause += ` AND i.p_prefered_vendor_id = @supplierId`;
//       }
//       if (supplierName && supplierName !== '' && !supplierId) {
//         whereClause += ` AND bp.name LIKE '%' + @supplierName + '%'`;
//       }
//       if (itemGroupId && itemGroupId !== '') {          
//   whereClause += ` AND i.item_group_id = @itemGroupId`;
// }
// if (brandId && brandId !== '') {                  
//   whereClause += ` AND i.manufacturer_id = @brandId`;
// }

//       const query = `
//         WITH
//         ItemsWithSupplier AS (
//           SELECT
//             i.id as item_id,
//             i.item_no,
//             i.name as item_name,
//             ISNULL(ig.name, 'All') as item_group_name,
//             ISNULL(mf.name, '') as brand_name,
//             i.p_prefered_vendor_id as supplier_id,
//             bp.name as supplier_name,
//             bp.code as supplier_code
//           FROM items i
//           LEFT JOIN businesspartners bp ON i.p_prefered_vendor_id = bp.id
//             AND bp.is_active = 1
//           LEFT JOIN item_groups ig ON i.item_group_id = ig.id
//             AND ig.is_active = 1
//           LEFT JOIN manufacturers mf ON i.manufacturer_id = mf.id
//             AND mf.is_active = 1
//           ${whereClause}
//         ),

//         StockOnHand AS (
//           SELECT
//             st.item_id,
//             SUM(ISNULL(st.in_qty, 0) - ISNULL(st.out_qty, 0)) as current_stock
//           FROM stocks st
//           GROUP BY st.item_id
//         ),

//  PurchaseSummary AS (
//   SELECT
//     iws.item_id,
//     ISNULL(SUM(ISNULL(poi.remaining_qty, 0)), 0) as ordered_qty
//   FROM ItemsWithSupplier iws
//   LEFT JOIN purchase_orders_items poi 
//     ON poi.item_id = iws.item_id
//     AND (poi.is_deleted = 0 OR poi.is_deleted IS NULL)
//   INNER JOIN purchase_orders po 
//     ON poi.order_id = po.id
//     AND po.vendor_id = iws.supplier_id
//     AND po.is_active = 1
//     AND po.status = 'Open'
//   GROUP BY iws.item_id
// ),
//         SalesSummary AS (
//           SELECT
//             iws.item_id,
//             ISNULL(SUM(ISNULL(soi.quantity, 0)), 0) as total_sales_qty,
//             ISNULL(SUM(ISNULL(soi.quantity, 0)) / 
//               CASE 
//                 WHEN DATEDIFF(MONTH, @startDate, @endDate) = 0 THEN 1
//                 ELSE DATEDIFF(MONTH, @startDate, @endDate) + 1
//               END, 0) as avg_monthly_moving
//           FROM ItemsWithSupplier iws
//           LEFT JOIN sales_orders_items soi 
//             ON soi.item_id = iws.item_id
//             AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
//           LEFT JOIN sales_orders so 
//             ON soi.order_id = so.id
//             AND so.is_active = 1
//             AND so.status <> 'Cancelled'
//             AND so.posting_date >= @startDate
//             AND so.posting_date <= @endDate
//           GROUP BY iws.item_id
//         ),
// CommittedSummary AS (
//   -- Excludes Cancelled (and Closed) — cancelled qty goes back to available
//   SELECT
//     iws.item_id,
//     ISNULL(SUM(ISNULL(soi.delivery_remaining_qty, 0)), 0) as committed_qty
//   FROM ItemsWithSupplier iws
//   LEFT JOIN sales_orders_items soi 
//     ON soi.item_id = iws.item_id
//     AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
//     AND soi.delivery_status = 1
//   INNER JOIN sales_orders so 
//     ON soi.order_id = so.id
//     AND so.is_active = 1
//     AND so.status NOT IN ('Closed', 'Cancelled')
//   GROUP BY iws.item_id
// ),
//       CombinedData AS (
//   SELECT
//     iws.item_id,
//     iws.item_no,
//     iws.item_name,
//     iws.item_group_name,
//     iws.brand_name,
//     iws.supplier_id,
//     iws.supplier_name,
//     iws.supplier_code,
//     ISNULL(soh.current_stock, 0) as instock,
//     ISNULL(cm.committed_qty, 0) as committed,
//     ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0) as avail_stock,
//     ISNULL(ps.ordered_qty, 0) as ordered,
//     (ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0)) + ISNULL(ps.ordered_qty, 0) as total_stock,
//     ISNULL(sa.avg_monthly_moving, 0) as avg_monthly_moving
//   FROM ItemsWithSupplier iws
//   LEFT JOIN StockOnHand soh ON iws.item_id = soh.item_id
//   LEFT JOIN PurchaseSummary ps ON iws.item_id = ps.item_id
//   LEFT JOIN SalesSummary sa ON iws.item_id = sa.item_id
//   LEFT JOIN CommittedSummary cm ON iws.item_id = cm.item_id

// )
//         SELECT
//           ROW_NUMBER() OVER (ORDER BY cd.supplier_name, cd.item_no) as s_no,
//           cd.supplier_name,
//           cd.item_no,
//           cd.item_name,
//           cd.item_group_name,
//           cd.brand_name,
//           ROUND(cd.instock, 3) as instock,
//           ROUND(cd.committed, 3) as committed,
//           ROUND(cd.avail_stock, 3) as avail_stock,
//           ROUND(cd.ordered, 3) as ordered,
//           ROUND(cd.total_stock, 3) as total_stock,
//           ROUND(cd.avg_monthly_moving, 3) as avg_monthly_moving
//         FROM CombinedData cd
//         ORDER BY cd.supplier_name, cd.item_no
//       `;

//       const request = pool.request();

//       request.input('startDate', sql.Date, startDate);
//       request.input('endDate', sql.Date, endDate);

//       if (supplierId && supplierId !== '') {
//         request.input('supplierId', sql.Int, parseInt(supplierId));
//       }
//       if (supplierName && supplierName !== '' && !supplierId) {
//         request.input('supplierName', sql.NVarChar, supplierName);
//       }
//       if (itemId && itemId !== '') {
//         request.input('itemId', sql.Int, parseInt(itemId));
//       }
//       if (itemNo && itemNo !== '') {
//         request.input('itemNo', sql.NVarChar, itemNo);
//       }
//       if (itemGroupId && itemGroupId !== '') {         
//   request.input('itemGroupId', sql.Int, parseInt(itemGroupId));
// }
// if (brandId && brandId !== '') {                 
//   request.input('brandId', sql.Int, parseInt(brandId));
// }

//       const result = await request.query(query);

//       res.status(200).json({
//         status: 'success',
//         data: result.recordset,
//         report_period: {
//           from_date: startDate,
//           to_date: endDate,
//           months: Math.max(1, Math.ceil((endDate - startDate) / (30 * 24 * 60 * 60 * 1000)))
//         }
//       });
//     });
//   } catch (error) {
//     console.error('Error in getSupplierMovingReport:', error);
//     res.status(500).json({
//       status: 'error',
//       message: error.message
//     });
//   }
// };

const getSupplierMovingReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const supplierId = req.body.supplier_id;
      const supplierName = req.body.supplier_name;
      const itemId = req.body.item_id;
      const itemNo = req.body.item_no;
      const itemGroupId = req.body.item_group_id;
      const brandId = req.body.brand_id;
      const fromDate = req.body.fromDate;
      const toDate = req.body.toDate;

      const pool = await getConnection(req);

      // Use dates from request if provided, otherwise default to current date / last 6 months
      let startDate, endDate;
      if (toDate) {
        endDate = new Date(toDate);
      } else {
        endDate = new Date();
      }

      if (fromDate) {
        startDate = new Date(fromDate);
      } else {
        const d = new Date(endDate);
        d.setMonth(d.getMonth() - 6);
        startDate = d;
      }

      let whereClause = `WHERE i.is_active = 1 AND i.p_prefered_vendor_id IS NOT NULL`;

      if (itemId && itemId !== '') {
        whereClause += ` AND i.id = @itemId`;
      }
      if (itemNo && itemNo !== '') {
        whereClause += ` AND i.item_no = @itemNo`;
      }
      if (supplierId && supplierId !== '') {
        whereClause += ` AND i.p_prefered_vendor_id = @supplierId`;
      }
      if (supplierName && supplierName !== '' && !supplierId) {
        whereClause += ` AND bp.name LIKE '%' + @supplierName + '%'`;
      }
      if (itemGroupId && itemGroupId !== '') {
        whereClause += ` AND i.item_group_id = @itemGroupId`;
      }
      if (brandId && brandId !== '') {
        whereClause += ` AND i.manufacturer_id = @brandId`;
      }

      const query = `
        WITH
        ItemsWithSupplier AS (
          SELECT
            i.id as item_id,
            i.item_no,
            i.msdc as model_no, 
            i.name as item_name,
            ISNULL(ig.name, 'All') as item_group_name,
            ISNULL(mf.name, '') as brand_name,
            i.p_prefered_vendor_id as supplier_id,
            bp.name as supplier_name,
            bp.code as supplier_code
          FROM items i
          LEFT JOIN businesspartners bp ON i.p_prefered_vendor_id = bp.id
            AND bp.is_active = 1
          LEFT JOIN item_groups ig ON i.item_group_id = ig.id
            AND ig.is_active = 1
          LEFT JOIN manufacturers mf ON i.manufacturer_id = mf.id
            AND mf.is_active = 1
          ${whereClause}
        ),

        StockOnHand AS (
          SELECT
            st.item_id,
            SUM(ISNULL(st.in_qty, 0) - ISNULL(st.out_qty, 0)) as current_stock
          FROM stocks st
          INNER JOIN ItemsWithSupplier iws ON st.item_id = iws.item_id
          GROUP BY st.item_id
        ),

         PurchaseSummary AS (
          SELECT
            iws.item_id,
            ISNULL(SUM(
              CASE
                WHEN ISNULL(poi.remaining_qty, 0) - adj.adj_sailing > 0
                THEN ISNULL(poi.remaining_qty, 0) - adj.adj_sailing
                ELSE 0
              END
            ), 0) as ordered_qty
          FROM ItemsWithSupplier iws
          LEFT JOIN purchase_orders_items poi
            ON poi.item_id = iws.item_id
            AND (poi.is_deleted = 0 OR poi.is_deleted IS NULL)
          INNER JOIN purchase_orders po
            ON poi.order_id = po.id
            AND po.is_active = 1
            AND po.status NOT IN ('Closed', 'Cancelled')
          OUTER APPLY (
            SELECT ISNULL(SUM(pri.quantity), 0) AS received_qty
            FROM purchase_receipt_items pri
            INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
            WHERE pri.base_type = 'Orders'
              AND pri.base_id = poi.order_id
              AND pri.base_line_id = poi.id
              AND ISNULL(pr.status, '') <> 'Cancelled'
              AND ISNULL(pr.is_active, 1) = 1
          ) rec
          CROSS APPLY (
            SELECT
              CASE WHEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) > 0 THEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) ELSE 0 END AS open_qty,
              ISNULL(poi.ready_stock, 0) AS raw_rs,
              ISNULL(poi.sailing_qty_1, CASE WHEN poi.sailing_qty_2 IS NULL THEN ISNULL(poi.sailing_qty, 0) ELSE 0 END) + ISNULL(poi.sailing_qty_2, 0) AS raw_sailing
          ) calc
          CROSS APPLY (
            SELECT CASE WHEN (calc.raw_rs + calc.raw_sailing) > calc.open_qty THEN (calc.raw_rs + calc.raw_sailing) - calc.open_qty ELSE 0 END AS excess
          ) ex
          CROSS APPLY (
            SELECT CASE WHEN ex.excess > calc.raw_rs THEN ex.excess - calc.raw_rs ELSE 0 END AS rem_excess
          ) rx
          CROSS APPLY (
            SELECT CASE WHEN calc.raw_sailing > rx.rem_excess THEN calc.raw_sailing - rx.rem_excess ELSE 0 END AS adj_sailing
          ) adj
          GROUP BY iws.item_id
        ),

                SailingSummary AS (
          SELECT
            iws.item_id,
            ISNULL(SUM(adj.adj_sailing), 0) as sailing_qty
          FROM ItemsWithSupplier iws
          LEFT JOIN purchase_orders_items poi
            ON poi.item_id = iws.item_id
            AND (poi.is_deleted = 0 OR poi.is_deleted IS NULL)
          INNER JOIN purchase_orders po
            ON poi.order_id = po.id
            AND po.is_active = 1
            AND po.status NOT IN ('Closed', 'Cancelled')
          OUTER APPLY (
            SELECT ISNULL(SUM(pri.quantity), 0) AS received_qty
            FROM purchase_receipt_items pri
            INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
            WHERE pri.base_type = 'Orders'
              AND pri.base_id = poi.order_id
              AND pri.base_line_id = poi.id
              AND ISNULL(pr.status, '') <> 'Cancelled'
              AND ISNULL(pr.is_active, 1) = 1
          ) rec
          CROSS APPLY (
            SELECT
              CASE WHEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) > 0 THEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) ELSE 0 END AS open_qty,
              ISNULL(poi.ready_stock, 0) AS raw_rs,
              ISNULL(poi.sailing_qty_1, CASE WHEN poi.sailing_qty_2 IS NULL THEN ISNULL(poi.sailing_qty, 0) ELSE 0 END) + ISNULL(poi.sailing_qty_2, 0) AS raw_sailing
          ) calc
          CROSS APPLY (
            SELECT CASE WHEN (calc.raw_rs + calc.raw_sailing) > calc.open_qty THEN (calc.raw_rs + calc.raw_sailing) - calc.open_qty ELSE 0 END AS excess
          ) ex
          CROSS APPLY (
            SELECT CASE WHEN ex.excess > calc.raw_rs THEN ex.excess - calc.raw_rs ELSE 0 END AS rem_excess
          ) rx
          CROSS APPLY (
            SELECT CASE WHEN calc.raw_sailing > rx.rem_excess THEN calc.raw_sailing - rx.rem_excess ELSE 0 END AS adj_sailing
          ) adj
          GROUP BY iws.item_id
        ),

        ReadyStockSummary AS (
          SELECT
            iws.item_id,
            ISNULL(SUM(adj.adj_rs), 0) as ready_stock
          FROM ItemsWithSupplier iws
          LEFT JOIN purchase_orders_items poi
            ON poi.item_id = iws.item_id
            AND (poi.is_deleted = 0 OR poi.is_deleted IS NULL)
          INNER JOIN purchase_orders po
            ON poi.order_id = po.id
            AND po.is_active = 1
            AND po.status NOT IN ('Closed', 'Cancelled')
          OUTER APPLY (
            SELECT ISNULL(SUM(pri.quantity), 0) AS received_qty
            FROM purchase_receipt_items pri
            INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
            WHERE pri.base_type = 'Orders'
              AND pri.base_id = poi.order_id
              AND pri.base_line_id = poi.id
              AND ISNULL(pr.status, '') <> 'Cancelled'
              AND ISNULL(pr.is_active, 1) = 1
          ) rec
          CROSS APPLY (
            SELECT
              CASE WHEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) > 0 THEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) ELSE 0 END AS open_qty,
              ISNULL(poi.ready_stock, 0) AS raw_rs,
              ISNULL(poi.sailing_qty_1, CASE WHEN poi.sailing_qty_2 IS NULL THEN ISNULL(poi.sailing_qty, 0) ELSE 0 END) + ISNULL(poi.sailing_qty_2, 0) AS raw_sailing
          ) calc
          CROSS APPLY (
            SELECT CASE WHEN (calc.raw_rs + calc.raw_sailing) > calc.open_qty THEN (calc.raw_rs + calc.raw_sailing) - calc.open_qty ELSE 0 END AS excess
          ) ex
          CROSS APPLY (
            SELECT CASE WHEN calc.raw_rs > ex.excess THEN calc.raw_rs - ex.excess ELSE 0 END AS adj_rs
          ) adj
          GROUP BY iws.item_id
        ),

        -- Last Months Moving: actual quantity DELIVERED to customers in the last 3 and 6 months
        DeliverySummary AS (
          SELECT
            iws.item_id,
            ISNULL(SUM(CASE 
              WHEN sd.posting_date >= DATEADD(month, -3, @endDate) AND sd.posting_date <= @endDate 
              THEN ISNULL(sdi.quantity, 0) 
              ELSE 0 
            END), 0) as last_3_months_moving,
            ISNULL(SUM(CASE 
              WHEN sd.posting_date >= DATEADD(month, -6, @endDate) AND sd.posting_date <= @endDate 
              THEN ISNULL(sdi.quantity, 0) 
              ELSE 0 
            END), 0) as last_6_months_moving
          FROM ItemsWithSupplier iws
          INNER JOIN sales_delivery_items sdi
            ON sdi.item_id = iws.item_id
            AND (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
          INNER JOIN sales_delivery sd
            ON sdi.delivery_id = sd.id
            AND sd.is_active = 1
            AND sd.status <> 'Cancelled'
            AND sd.posting_date >= DATEADD(month, -6, @endDate)
            AND sd.posting_date <= @endDate
          GROUP BY iws.item_id
        ),

        CommittedSummary AS (
          -- Excludes Cancelled (and Closed) — cancelled qty goes back to available
          SELECT
            iws.item_id,
            ISNULL(SUM(ISNULL(soi.delivery_remaining_qty, 0)), 0) as committed_qty
          FROM ItemsWithSupplier iws
          LEFT JOIN sales_orders_items soi
            ON soi.item_id = iws.item_id
            AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
            AND soi.delivery_status = 1
          INNER JOIN sales_orders so
            ON soi.order_id = so.id
            AND so.is_active = 1
            AND so.status NOT IN ('Closed', 'Cancelled')
          GROUP BY iws.item_id
        ),

        CombinedData AS (
          SELECT
            iws.item_id,
            iws.item_no,
            iws.model_no,
            iws.item_name,
            iws.item_group_name,
            iws.brand_name,
            iws.supplier_id,
            iws.supplier_name,
            iws.supplier_code,
            ISNULL(soh.current_stock, 0) as instock,
            ISNULL(cm.committed_qty, 0) as committed,
            ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0) as avail_stock,
            ISNULL(ps.ordered_qty, 0) as ordered,
            ISNULL(ss.sailing_qty, 0) as sailing_qty,
            (ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0)) + ISNULL(ps.ordered_qty, 0) + ISNULL(ss.sailing_qty, 0) as total_stock,
            ISNULL(ds.last_3_months_moving, 0) as last_3_months_moving,
            ISNULL(ds.last_6_months_moving, 0) as last_6_months_moving,
            ISNULL(ds.last_3_months_moving, 0) as last_months_moving,
            ISNULL(rs.ready_stock, 0) as ready_stock
          FROM ItemsWithSupplier iws
          LEFT JOIN StockOnHand soh ON iws.item_id = soh.item_id
          LEFT JOIN PurchaseSummary ps ON iws.item_id = ps.item_id
          LEFT JOIN SailingSummary ss ON iws.item_id = ss.item_id
          LEFT JOIN DeliverySummary ds ON iws.item_id = ds.item_id
          LEFT JOIN CommittedSummary cm ON iws.item_id = cm.item_id
          LEFT JOIN ReadyStockSummary rs ON iws.item_id = rs.item_id
        )
        SELECT
          ROW_NUMBER() OVER (ORDER BY cd.supplier_name, cd.item_no) as s_no,
          cd.supplier_name,
          cd.item_id,
          cd.model_no,
          cd.item_no,
          cd.item_name,
          cd.item_group_name,
          cd.brand_name,
          ROUND(cd.instock, 3) as instock,
          ROUND(cd.committed, 3) as committed,
          ROUND(cd.avail_stock, 3) as avail_stock,
          ROUND(cd.ordered, 3) as ordered,
          ROUND(cd.sailing_qty, 3) as sailing_qty,
          ROUND(cd.total_stock, 3) as total_stock,
          ROUND(cd.ready_stock, 3) as ready_stock,
          ROUND(cd.last_3_months_moving, 3) as last_3_months_moving,
          ROUND(cd.last_6_months_moving, 3) as last_6_months_moving,
          ROUND(cd.last_months_moving, 3) as last_months_moving
        FROM CombinedData cd
        ORDER BY cd.supplier_name, cd.item_no
      `;

      const request = pool.request();

      request.input('startDate', sql.Date, startDate);
      request.input('endDate', sql.Date, endDate);

      if (supplierId && supplierId !== '') {
        request.input('supplierId', sql.Int, parseInt(supplierId));
      }
      if (supplierName && supplierName !== '' && !supplierId) {
        request.input('supplierName', sql.NVarChar, supplierName);
      }
      if (itemId && itemId !== '') {
        request.input('itemId', sql.Int, parseInt(itemId));
      }
      if (itemNo && itemNo !== '') {
        request.input('itemNo', sql.NVarChar, itemNo);
      }
      if (itemGroupId && itemGroupId !== '') {
        request.input('itemGroupId', sql.Int, parseInt(itemGroupId));
      }
      if (brandId && brandId !== '') {
        request.input('brandId', sql.Int, parseInt(brandId));
      }

      const result = await request.query(query);

      res.status(200).json({
        status: 'success',
        data: result.recordset,
        report_period: {
          from_date: startDate,
          to_date: endDate,
          months: Math.max(1, Math.ceil((endDate - startDate) / (30 * 24 * 60 * 60 * 1000)))
        }
      });
    });
  } catch (error) {
    console.error('Error in getSupplierMovingReport:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

const getExecutivestockReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const supplierId = req.body.supplier_id;
      const supplierName = req.body.supplier_name;
      const itemId = req.body.item_id;
      const itemNo = req.body.item_no;
      const itemGroupId = req.body.item_group_id;
      const fromDate = req.body.fromDate;
      const toDate = req.body.toDate;
      const warehouseId = req.body.warehouse_id;
      const subGroup3Id = req.body.sub_group_3_id;
      const hasWarehouseFilter = warehouseId && warehouseId !== '' && warehouseId !== 'All';

      const pool = await getConnection(req);

      // Use dates from request if provided, otherwise use last 3 completed months
      let startDate, endDate;
      if (fromDate && toDate) {
        startDate = new Date(fromDate);
        endDate = new Date(toDate);
      } else {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();
        startDate = new Date(currentYear, currentMonth - 3, 1);
        endDate = new Date(currentYear, currentMonth, 0);
      }

      let whereClause = `WHERE i.is_active = 1`;

      if (itemId && itemId !== '') {
        whereClause += ` AND i.id = @itemId`;
      }
      if (itemNo && itemNo !== '') {
        whereClause += ` AND i.item_no = @itemNo`;
      }
      if (supplierId && supplierId !== '') {
        whereClause += ` AND i.p_prefered_vendor_id = @supplierId`;
      }
      if (supplierName && supplierName !== '' && !supplierId) {
        whereClause += ` AND bp.name LIKE '%' + @supplierName + '%'`;
      }

      if (itemGroupId && itemGroupId !== '') {
        whereClause += ` AND i.item_group_id = @itemGroupId`;
      }
      if (subGroup3Id && subGroup3Id !== '') {
        whereClause += ` AND i.sub_group_3_id = @subGroup3Id`;
      }

      const query = `
        WITH
        ItemsWithSupplier AS (
          SELECT
            i.id as item_id,
            i.item_no,
            i.name as item_name,
            ISNULL(ig.name, 'All') as item_group_name,
            ISNULL(sg3.name, '') as sub_group_3_name,
            ISNULL(mf.name, 'All') as brand_name,
            i.p_prefered_vendor_id as supplier_id,
            bp.name as supplier_name,
            bp.code as supplier_code
          FROM items i
          LEFT JOIN businesspartners bp ON i.p_prefered_vendor_id = bp.id
            AND bp.is_active = 1
          LEFT JOIN item_groups ig ON i.item_group_id = ig.id
            AND ig.is_active = 1
          LEFT JOIN manufacturers mf ON i.manufacturer_id = mf.id
            AND mf.is_active = 1
          LEFT JOIN sub_group_3 sg3 ON i.sub_group_3_id = sg3.id
          ${whereClause}
        ),

        StockOnHand AS (
          SELECT
            st.item_id,
            st.warehouse_id,
            SUM(ISNULL(st.in_qty, 0) - ISNULL(st.out_qty, 0)) as current_stock
          FROM stocks st
          ${hasWarehouseFilter ? 'WHERE st.warehouse_id = @warehouseId' : ''}
          GROUP BY st.item_id, st.warehouse_id
        ),

                PurchaseSummary AS (
          SELECT
            iws.item_id,
            ISNULL(SUM(poi.remaining_qty), 0) as ordered_qty
          FROM ItemsWithSupplier iws
          INNER JOIN purchase_orders_items poi 
            ON poi.item_id = iws.item_id
            AND poi.remaining_qty > 0
            AND poi.is_deleted = 0
            ${hasWarehouseFilter ? 'AND poi.warehouse_id = @warehouseId' : ''}
          INNER JOIN purchase_orders po 
            ON po.id = poi.order_id
            AND po.is_active = 1
            AND po.status NOT IN ('closed', 'cancelled')
          GROUP BY iws.item_id
        ),

        SalesSummary AS (
          SELECT
            iws.item_id,
            ISNULL(SUM(ISNULL(soi.quantity, 0)), 0) as total_sales_qty,
            ISNULL(SUM(ISNULL(soi.quantity, 0)) / 
              CASE 
                WHEN DATEDIFF(MONTH, @startDate, @endDate) = 0 THEN 1
                ELSE DATEDIFF(MONTH, @startDate, @endDate) + 1
              END, 0) as avg_monthly_moving
          FROM ItemsWithSupplier iws
          LEFT JOIN sales_orders_items soi 
            ON soi.item_id = iws.item_id
            AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
          LEFT JOIN sales_orders so 
            ON soi.order_id = so.id
            AND so.is_active = 1
            AND so.status <> 'Cancelled'
            AND so.posting_date >= @startDate
            AND so.posting_date <= @endDate
          GROUP BY iws.item_id
        ),

        CommittedSummary AS (
          SELECT
            iws.item_id,
            soi.warehouse_id,
            ISNULL(SUM(soi.remaining_qty), 0) as committed_qty
          FROM ItemsWithSupplier iws
          INNER JOIN sales_orders_items soi 
            ON soi.item_id = iws.item_id
            AND soi.remaining_qty > 0
            AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
            ${hasWarehouseFilter ? 'AND soi.warehouse_id = @warehouseId' : ''}
          INNER JOIN sales_orders so 
            ON so.id = soi.order_id
            AND so.is_active = 1
            AND so.status NOT IN ('closed', 'cancelled')
          GROUP BY iws.item_id, soi.warehouse_id
        ),

        SailingSummary AS (
          SELECT
            iws.item_id,
            poi.warehouse_id,
            ISNULL(SUM(adj.adj_sailing), 0) as sailing_qty
          FROM ItemsWithSupplier iws
          INNER JOIN purchase_orders_items poi
            ON poi.item_id = iws.item_id
            AND poi.is_deleted = 0
            ${hasWarehouseFilter ? 'AND poi.warehouse_id = @warehouseId' : ''}
          INNER JOIN purchase_orders po
            ON po.id = poi.order_id
            AND po.is_active = 1
            AND po.status NOT IN ('closed', 'cancelled')
          OUTER APPLY (
            SELECT ISNULL(SUM(pri.quantity), 0) AS received_qty
            FROM purchase_receipt_items pri
            INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
            WHERE pri.base_type = 'Orders'
              AND pri.base_id = poi.order_id
              AND pri.base_line_id = poi.id
              AND ISNULL(pr.status, '') <> 'Cancelled'
              AND ISNULL(pr.is_active, 1) = 1
          ) rec
          CROSS APPLY (
            SELECT
              CASE WHEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) > 0 THEN ISNULL(poi.quantity, 0) - ISNULL(rec.received_qty, 0) ELSE 0 END AS open_qty,
              ISNULL(poi.ready_stock, 0) AS raw_rs,
              ISNULL(poi.sailing_qty_1, CASE WHEN poi.sailing_qty_2 IS NULL THEN ISNULL(poi.sailing_qty, 0) ELSE 0 END) + ISNULL(poi.sailing_qty_2, 0) AS raw_sailing
          ) calc
          CROSS APPLY (
            SELECT CASE WHEN (calc.raw_rs + calc.raw_sailing) > calc.open_qty THEN (calc.raw_rs + calc.raw_sailing) - calc.open_qty ELSE 0 END AS excess
          ) ex
          CROSS APPLY (
            SELECT CASE WHEN ex.excess > calc.raw_rs THEN ex.excess - calc.raw_rs ELSE 0 END AS rem_excess
          ) rx
          CROSS APPLY (
            SELECT CASE WHEN calc.raw_sailing > rx.rem_excess THEN calc.raw_sailing - rx.rem_excess ELSE 0 END AS adj_sailing
          ) adj
          GROUP BY iws.item_id, poi.warehouse_id
        ),

        ItemWarehouses AS (
          SELECT item_id, warehouse_id FROM StockOnHand
          UNION
          SELECT item_id, warehouse_id FROM CommittedSummary
        ),
        CombinedData AS (
          SELECT
            iws.item_id,
            iws.item_no,
            iws.item_name,
            iws.item_group_name,
            iws.sub_group_3_name,
            iws.brand_name,
            iws.supplier_id,
            iws.supplier_name,
            iws.supplier_code,
            iw.warehouse_id,
            ISNULL(w.warehouse_name, '') as warehouse_name,
            ISNULL(soh.current_stock, 0) as instock,
            ISNULL(cm.committed_qty, 0) as committed,
            ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0) as avail_stock,
            ISNULL(ps.ordered_qty, 0) as ordered,
            (ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0)) + ISNULL(ps.ordered_qty, 0) as total_stock,
            ISNULL(sa.avg_monthly_moving, 0) as avg_monthly_moving,
            ISNULL(sl.sailing_qty, 0) as sailing_qty
          FROM ItemsWithSupplier iws
          INNER JOIN ItemWarehouses iw ON iws.item_id = iw.item_id
          LEFT JOIN warehouses w ON w.id = iw.warehouse_id
          LEFT JOIN StockOnHand soh ON iws.item_id = soh.item_id AND iw.warehouse_id = soh.warehouse_id
          LEFT JOIN PurchaseSummary ps ON iws.item_id = ps.item_id
          LEFT JOIN SalesSummary sa ON iws.item_id = sa.item_id
          LEFT JOIN CommittedSummary cm ON iws.item_id = cm.item_id AND iw.warehouse_id = cm.warehouse_id
          LEFT JOIN SailingSummary sl ON iws.item_id = sl.item_id AND iw.warehouse_id = sl.warehouse_id
        )

        SELECT
          ROW_NUMBER() OVER (ORDER BY cd.supplier_name, cd.item_no, cd.warehouse_name) as s_no,
          cd.supplier_name,
          cd.item_no,
          cd.item_name,
          cd.item_group_name,
          cd.sub_group_3_name,
          cd.brand_name,
          cd.warehouse_name,
          ROUND(cd.instock, 3) as instock,
          ROUND(cd.committed, 3) as committed,
          ROUND(cd.avail_stock, 3) as avail_stock,
          ROUND(cd.ordered, 3) as ordered,
          ROUND(cd.total_stock, 3) as total_stock,
          ROUND(cd.avg_monthly_moving, 3) as avg_monthly_moving,
          ROUND(cd.sailing_qty, 3) as sailing_qty
        FROM CombinedData cd
        WHERE (ISNULL(cd.instock, 0) <> 0 OR ISNULL(cd.committed, 0) <> 0)
        ORDER BY cd.supplier_name, cd.item_no, cd.warehouse_name
      `;

      const request = pool.request();

      request.input('startDate', sql.Date, startDate);
      request.input('endDate', sql.Date, endDate);

      if (supplierId && supplierId !== '') {
        request.input('supplierId', sql.Int, parseInt(supplierId));
      }
      if (supplierName && supplierName !== '' && !supplierId) {
        request.input('supplierName', sql.NVarChar, supplierName);
      }
      if (itemId && itemId !== '') {
        request.input('itemId', sql.Int, parseInt(itemId));
      }
      if (itemNo && itemNo !== '') {
        request.input('itemNo', sql.NVarChar, itemNo);
      }
      if (itemGroupId && itemGroupId !== '') {
        request.input('itemGroupId', sql.Int, parseInt(itemGroupId));
      }
      if (subGroup3Id && subGroup3Id !== '') {
        request.input('subGroup3Id', sql.Int, parseInt(subGroup3Id));
      }
      if (hasWarehouseFilter) {
        request.input('warehouseId', sql.Int, parseInt(warehouseId));
      }

      const result = await request.query(query);

      res.status(200).json({
        status: 'success',
        data: result.recordset,
        report_period: {
          from_date: startDate,
          to_date: endDate,
          months: Math.max(1, Math.ceil((endDate - startDate) / (30 * 24 * 60 * 60 * 1000)))
        }
      });
    });
  } catch (error) {
    console.error('Error in getSupplierMovingReport:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};


const getLowStockAlertReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const itemId = req.body.item_id;
      const itemNo = req.body.item_no;
      const warehouseId = req.body.warehouse_id;
      const hasWarehouseFilter = warehouseId && warehouseId !== '' && warehouseId !== 'All';

      const pool = await getConnection(req);

      let whereClause = `WHERE i.is_active = 1`;
      if (itemId && itemId !== '') {
        whereClause += ` AND i.id = @itemId`;
      }
      if (itemNo && itemNo !== '') {
        whereClause += ` AND i.item_no = @itemNo`;
      }

      const query = `
        WITH
        ItemsBase AS (
          SELECT
            i.id as item_id,
            i.item_no,
            i.msdc as supplier_model,
            i.name as item_name,
            ISNULL(ig.name, 'All') as item_group_name,
            ISNULL(mf.name, '') as brand_manufacturer,
            i.p_prefered_vendor_id as supplier_id,
            bp.name as preferred_vendor_name
          FROM items i
          LEFT JOIN businesspartners bp ON i.p_prefered_vendor_id = bp.id
            AND bp.is_active = 1
          LEFT JOIN item_groups ig ON i.item_group_id = ig.id
            AND ig.is_active = 1
          LEFT JOIN manufacturers mf ON i.manufacturer_id = mf.id
            AND mf.is_active = 1
          ${whereClause}
        ),

        StockOnHand AS (
          SELECT
            st.item_id,
            SUM(ISNULL(st.in_qty, 0) - ISNULL(st.out_qty, 0)) as current_stock
          FROM stocks st
          ${hasWarehouseFilter ? 'WHERE st.warehouse_id = @warehouseId' : ''}
          GROUP BY st.item_id
        ),

        CommittedSummary AS (
          SELECT
            ib.item_id,
            ISNULL(SUM(ISNULL(soi.delivery_remaining_qty, 0)), 0) as committed_qty
          FROM ItemsBase ib
          LEFT JOIN sales_orders_items soi
            ON soi.item_id = ib.item_id
            AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
            AND soi.delivery_status = 1
            ${hasWarehouseFilter ? 'AND soi.warehouse_id = @warehouseId' : ''}
          INNER JOIN sales_orders so
            ON soi.order_id = so.id
            AND so.is_active = 1
            AND so.status NOT IN ('Closed', 'Cancelled')
          GROUP BY ib.item_id
        ),

        CombinedData AS (
          SELECT
            ib.item_no,
            ib.item_group_name,
            ib.supplier_model,
            ib.brand_manufacturer,
            ib.preferred_vendor_name,
            ISNULL(soh.current_stock, 0) as instock,
            ISNULL(cm.committed_qty, 0) as committed,
            ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0) as avail_stock
          FROM ItemsBase ib
          LEFT JOIN StockOnHand soh ON ib.item_id = soh.item_id
          LEFT JOIN CommittedSummary cm ON ib.item_id = cm.item_id
        )

        SELECT
          ROW_NUMBER() OVER (ORDER BY cd.item_no) as s_no,
          cd.item_no,
          cd.item_group_name,
          cd.supplier_model,
          cd.brand_manufacturer,
          cd.preferred_vendor_name,
          ROUND(cd.instock, 3) as instock,
          ROUND(cd.committed, 3) as committed,
          ROUND(cd.avail_stock, 3) as avail_stock
        FROM CombinedData cd
        WHERE cd.avail_stock <= 5
        ORDER BY cd.item_no
      `;

      const request = pool.request();
      if (itemId && itemId !== '') {
        request.input('itemId', sql.Int, parseInt(itemId));
      }
      if (itemNo && itemNo !== '') {
        request.input('itemNo', sql.NVarChar, itemNo);
      }
      if (hasWarehouseFilter) {
        request.input('warehouseId', sql.Int, parseInt(warehouseId));
      }

      const result = await request.query(query);

      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getLowStockAlertReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSalesOrderQtyReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const itemId = req.body.item_id;
      const itemNo = req.body.item_no;
      const supplierId = req.body.supplier_id;
      const warehouseId = req.body.warehouse_id;
      const hasWarehouseFilter = warehouseId && warehouseId !== '' && warehouseId !== 'All';

      const pool = await getConnection(req);

      let whereClause = `WHERE i.is_active = 1`;
      if (itemId && itemId !== '') {
        whereClause += ` AND i.id = @itemId`;
      }
      if (itemNo && itemNo !== '') {
        whereClause += ` AND i.item_no = @itemNo`;
      }
      if (supplierId && supplierId !== '') {
        whereClause += ` AND i.p_prefered_vendor_id = @supplierId`;
      }

      const query = `
        WITH
        ItemsBase AS (
          SELECT
            i.id as item_id,
            i.item_no,
            i.msdc as supplier_model,
            i.name as item_name,
            i.p_prefered_vendor_id as supplier_id,
            bp.name as supplier_name
          FROM items i
          LEFT JOIN businesspartners bp ON i.p_prefered_vendor_id = bp.id
            AND bp.is_active = 1
          ${whereClause}
        ),

        StockByWarehouse AS (
          SELECT
            st.item_id,
            st.warehouse_id,
            w.warehouse_name as warehouse_name,
            SUM(ISNULL(st.in_qty, 0) - ISNULL(st.out_qty, 0)) as current_stock
          FROM stocks st
          INNER JOIN warehouses w ON st.warehouse_id = w.id
          ${hasWarehouseFilter ? 'WHERE st.warehouse_id = @warehouseId' : ''}
          GROUP BY st.item_id, st.warehouse_id, w.warehouse_name
        ),

        CommittedByWarehouse AS (
          SELECT
            soi.item_id,
            soi.warehouse_id,
            ISNULL(SUM(ISNULL(soi.delivery_remaining_qty, 0)), 0) as committed_qty
          FROM sales_orders_items soi
          INNER JOIN sales_orders so
            ON soi.order_id = so.id
            AND so.is_active = 1
            AND so.status NOT IN ('Closed', 'Cancelled')
            WHERE (soi.is_deleted = 0 OR soi.is_deleted IS NULL)
              AND soi.delivery_remaining_qty > 0
              ${hasWarehouseFilter ? 'AND soi.warehouse_id = @warehouseId' : ''}
          GROUP BY soi.item_id, soi.warehouse_id
        )

        SELECT
          ROW_NUMBER() OVER (ORDER BY ib.item_no, sw.warehouse_name) as s_no,
          ib.item_no,
          ib.supplier_model,
          ib.item_name,
          sw.warehouse_name,
          ib.supplier_name,
          ROUND(ISNULL(sw.current_stock, 0), 3) as instock,
          ROUND(ISNULL(cw.committed_qty, 0), 3) as committed,
          ROUND(ISNULL(sw.current_stock, 0) - ISNULL(cw.committed_qty, 0), 3) as bal
        FROM ItemsBase ib
        INNER JOIN StockByWarehouse sw ON ib.item_id = sw.item_id
        LEFT JOIN CommittedByWarehouse cw
          ON ib.item_id = cw.item_id AND sw.warehouse_id = cw.warehouse_id
        WHERE ISNULL(cw.committed_qty, 0) > 0
        ORDER BY ib.item_no, sw.warehouse_name
      `;

      const request = pool.request();
      if (itemId && itemId !== '') {
        request.input('itemId', sql.Int, parseInt(itemId));
      }
      if (itemNo && itemNo !== '') {
        request.input('itemNo', sql.NVarChar, itemNo);
      }
      if (supplierId && supplierId !== '') {
        request.input('supplierId', sql.Int, parseInt(supplierId));
      }
      if (hasWarehouseFilter) {
        request.input('warehouseId', sql.Int, parseInt(warehouseId));
      }

      const result = await request.query(query);

      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getSalesOrderQtyReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const getSupplierMovingReport = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const supplierId = req.body.supplier_id;
//       const supplierName = req.body.supplier_name;
//       const itemId = req.body.item_id;
//       const itemNo = req.body.item_no;

//       const pool = await getConnection(req);

//       const currentDate = new Date();
//       const currentYear = currentDate.getFullYear();
//       const currentMonth = currentDate.getMonth();
//       const threeMonthsAgo = new Date(currentYear, currentMonth - 3, 1);
//       const endDate = new Date(currentYear, currentMonth, 0);

//       let whereClause = `WHERE i.is_active = 1 AND i.p_prefered_vendor_id IS NOT NULL`;

//       if (itemId && itemId !== '') {
//         whereClause += ` AND i.id = @itemId`;
//       }
//       if (itemNo && itemNo !== '') {
//         whereClause += ` AND i.item_no = @itemNo`;
//       }
//       if (supplierId && supplierId !== '') {
//         whereClause += ` AND i.p_prefered_vendor_id = @supplierId`;
//       }
//       // Only use supplier_name filter if supplier_id is NOT provided
//       if (supplierName && supplierName !== '' && !supplierId) {
//         whereClause += ` AND bp.name LIKE '%' + @supplierName + '%'`;
//       }

//       const query = `
//         WITH
//         ItemsWithSupplier AS (
//           SELECT
//             i.id as item_id,
//             i.item_no,
//             i.name as item_name,
//             ISNULL(ig.name, 'All') as item_group_name,
//             ISNULL(mf.name, 'All') as brand_name,
//             i.p_prefered_vendor_id as supplier_id,
//             bp.name as supplier_name,
//             bp.code as supplier_code
//           FROM items i
//           LEFT JOIN businesspartners bp ON i.p_prefered_vendor_id = bp.id
//             AND bp.is_active = 1
//           LEFT JOIN item_groups ig ON i.item_group_id = ig.id
//             AND ig.is_active = 1
//           LEFT JOIN manufacturers mf ON i.manufacturer_id = mf.id
//             AND mf.is_active = 1
//           ${whereClause}
//         ),

//         StockOnHand AS (
//           SELECT
//             st.item_id,
//             SUM(ISNULL(st.in_qty, 0) - ISNULL(st.out_qty, 0)) as current_stock
//           FROM stocks st
//           GROUP BY st.item_id
//         ),

//         PurchaseSummary AS (
//           SELECT
//             iws.item_id,
//             ISNULL(SUM(ISNULL(poi.remaining_qty, 0)), 0) as ordered_qty
//           FROM ItemsWithSupplier iws
//           LEFT JOIN purchase_orders_items poi
//             ON poi.item_id = iws.item_id
//             AND poi.is_deleted = 0
//           LEFT JOIN purchase_orders po
//             ON poi.order_id = po.id
//             AND po.vendor_id = iws.supplier_id
//             AND po.is_active = 1
//             AND po.status = 'Open'
//           GROUP BY iws.item_id
//         ),

//         SalesSummary AS (
//           SELECT
//             iws.item_id,
//             ISNULL(SUM(ISNULL(soi.quantity, 0)), 0) as total_sales_qty,
//             ISNULL(SUM(ISNULL(soi.quantity, 0)) / 3.0, 0) as avg_monthly_moving
//           FROM ItemsWithSupplier iws
//           LEFT JOIN sales_orders_items soi
//             ON soi.item_id = iws.item_id
//             AND soi.is_deleted = 0
//           LEFT JOIN sales_orders so
//             ON soi.order_id = so.id
//             AND so.is_active = 1
//             AND so.status <> 'Cancelled'
//             AND so.posting_date >= @threeMonthsAgo
//             AND so.posting_date <= @endDate
//           GROUP BY iws.item_id
//         ),

//         CommittedSummary AS (
//           SELECT
//             iws.item_id,
//             ISNULL(SUM(ISNULL(soi.remaining_qty, 0)), 0) as committed_qty
//           FROM ItemsWithSupplier iws
//           LEFT JOIN sales_orders_items soi
//             ON soi.item_id = iws.item_id
//             AND soi.is_deleted = 0
//           LEFT JOIN sales_orders so
//             ON soi.order_id = so.id
//             AND so.is_active = 1
//             AND so.status = 'Open'
//           GROUP BY iws.item_id
//         ),

//         CombinedData AS (
//           SELECT
//             iws.item_id,
//             iws.item_no,
//             iws.item_name,
//             iws.item_group_name,
//             iws.brand_name,
//             iws.supplier_id,
//             iws.supplier_name,
//             iws.supplier_code,
//             ISNULL(soh.current_stock, 0) as instock,
//             ISNULL(cm.committed_qty, 0) as committed,
//             ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0) as avail_stock,
//             ISNULL(ps.ordered_qty, 0) as ordered,
//             (ISNULL(soh.current_stock, 0) - ISNULL(cm.committed_qty, 0)) + ISNULL(ps.ordered_qty, 0) as total_stock,
//             ISNULL(sa.avg_monthly_moving, 0) as avg_monthly_moving
//           FROM ItemsWithSupplier iws
//           LEFT JOIN StockOnHand soh ON iws.item_id = soh.item_id
//           LEFT JOIN PurchaseSummary ps ON iws.item_id = ps.item_id
//           LEFT JOIN SalesSummary sa ON iws.item_id = sa.item_id
//           LEFT JOIN CommittedSummary cm ON iws.item_id = cm.item_id
//         )

//         SELECT
//           ROW_NUMBER() OVER (ORDER BY cd.supplier_name, cd.item_no) as s_no,
//           cd.supplier_name,
//           cd.item_no,
//           cd.item_name,
//           cd.item_group_name,
//           cd.brand_name,
//           ROUND(cd.instock, 3) as instock,
//           ROUND(cd.committed, 3) as committed,
//           ROUND(cd.avail_stock, 3) as avail_stock,
//           ROUND(cd.ordered, 3) as ordered,
//           ROUND(cd.total_stock, 3) as total_stock,
//           ROUND(cd.avg_monthly_moving, 3) as avg_monthly_moving
//         FROM CombinedData cd
//         ORDER BY cd.supplier_name, cd.item_no
//       `;

//       const request = pool.request();

//       request.input('threeMonthsAgo', sql.Date, threeMonthsAgo);
//       request.input('endDate', sql.Date, endDate);

//       if (supplierId && supplierId !== '') {
//         request.input('supplierId', sql.Int, parseInt(supplierId));
//       }
//       if (supplierName && supplierName !== '' && !supplierId) {
//         request.input('supplierName', sql.NVarChar, supplierName);
//       }
//       if (itemId && itemId !== '') {
//         request.input('itemId', sql.Int, parseInt(itemId));
//       }
//       if (itemNo && itemNo !== '') {
//         request.input('itemNo', sql.NVarChar, itemNo);
//       }

//       console.log('Query parameters:', {
//         supplierId,
//         threeMonthsAgo,
//         endDate
//       });

//       const result = await request.query(query);

//       console.log('Result count:', result.recordset.length);

//       res.status(200).json({
//         status: 'success',
//         data: result.recordset,
//         report_period: {
//           from_date: threeMonthsAgo,
//           to_date: endDate,
//           months: 3
//         }
//       });
//     });
//   } catch (error) {
//     console.error('Error in getSupplierMovingReport:', error);
//     res.status(500).json({
//       status: 'error',
//       message: error.message
//     });
//   }
// };

const getClosedEnquiryCalls = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await SalesEnquiry.getClosedEnquiryCalls(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Incoming Payments Report
const getIncomingPaymentsReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const customer_id = req.body.customer_id;
      const branch_id = req.body.branch_id;
      const sales_emp_id = req.body.sales_emp_id;

      const pool = await getConnection(req);

      let whereClause = `
        WHERE CAST(ip.posting_date AS DATE) >= CAST(@startDate AS DATE)
        AND CAST(ip.posting_date AS DATE) <= CAST(@endDate AS DATE)
      `;

      if (customer_id) whereClause += ` AND ip.vendor_id = @customer_id`;
      if (branch_id) whereClause += ` AND ip.branch_showroom_id = @branch_id`;
      if (sales_emp_id) whereClause += ` AND ip.sales_emp_id = @sales_emp_id`;


      const query = `
          SELECT
          ip.id AS id,
          ROW_NUMBER() OVER (ORDER BY ip.posting_date, ip.id) AS sno,
          ip.document_date AS date,
          ord.order_no AS order_no,
           ip.incoming_no AS incoming_doc_no,
          CAST(ISNULL(ip.status, '') AS NVARCHAR(50)) AS status,
          CASE
            WHEN ip.bp_type = '3' THEN 'GL Account: ' + ISNULL(acc.account_nos, '')
            ELSE bp.code
          END AS customer_code,
          CASE
            WHEN ip.bp_type = '3' THEN 'Description: ' + ISNULL(acc.account_names, '')
            ELSE bp.name
          END AS customer_name,
          CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS sales_emp_name,
          bd.name AS branch_name,
          CASE WHEN ISNULL(ip.status, '') = 'Cancelled' THEN 0 ELSE ISNULL(pm.bank_transfer_total, 0) END AS bank,
          CASE WHEN ISNULL(ip.status, '') = 'Cancelled' THEN 0 ELSE ISNULL(pm.cash_total, 0) END AS cash
        FROM incoming_payments ip
        LEFT JOIN businesspartners bp ON ip.vendor_id = bp.id
        LEFT JOIN employee e ON ip.sales_emp_id = e.id
        LEFT JOIN branch_details bd ON ip.branch_showroom_id = bd.id
        LEFT JOIN payment_means pm
          ON pm.base_id = ip.id AND pm.base_type = 'incoming_payments'
        OUTER APPLY (
          SELECT STRING_AGG(si.customer_order_no, ', ') AS order_no
          FROM incoming_payments_items ipi
          INNER JOIN sales_invoice si ON ipi.invoice_id = si.id
          WHERE ipi.incoming_payment_id = ip.id
            AND ipi.document_type = 'SI'
            AND si.customer_order_no IS NOT NULL
        ) ord
        OUTER APPLY (
          SELECT
            STRING_AGG(ca.account_no, ', ') AS account_nos,
            STRING_AGG(ca.account_name, ', ') AS account_names
          FROM incoming_payments_items ipi2
          INNER JOIN chart_accounts ca ON ipi2.gl_account_id = ca.id
          WHERE ipi2.incoming_payment_id = ip.id
        ) acc
        ${whereClause}
        ORDER BY ip.posting_date, ip.id
      `;

      const request = pool.request();
      request.input('startDate', sql.Date, startDate);
      request.input('endDate', sql.Date, endDate);
      if (customer_id) request.input('customer_id', sql.Int, parseInt(customer_id));
      if (branch_id) request.input('branch_id', sql.Int, parseInt(branch_id));
      if (sales_emp_id) request.input('sales_emp_id', sql.Int, parseInt(sales_emp_id));

      const result = await request.query(query);

      res.status(200).json({
        status: 'success',
        data: { records: result.recordset }
      });
    });
  } catch (error) {
    console.error('Error in getIncomingPaymentsReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getExpenditure_branchwise = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;

      const data = await JournalEntry.getExpenditure_branchwise(dataFilter, req);

      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getExpenditure = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;

      const data = await JournalEntry.getExpenditure(dataFilter, req);

      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getExpenditureConsolidate = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JournalEntry.getExpenditureConsolidate(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getExpenditureConsolidateBranchwise = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JournalEntry.getExpenditureConsolidateBranchwise(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// Outgoing Payments Report
const getOutgoingPaymentsReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const startDate = req.body.startDate;
      const endDate = req.body.endDate;
      const vendor_id = req.body.vendor_id;
      const branch_id = req.body.branch_id;

      const pool = await getConnection(req);

      let whereClause = `
        WHERE CAST(op.posting_date AS DATE) >= CAST(@startDate AS DATE)
        AND CAST(op.posting_date AS DATE) <= CAST(@endDate AS DATE)
      `;

      if (vendor_id) whereClause += ` AND op.vendor_id = @vendor_id`;
      if (branch_id) {
        whereClause += ` AND EXISTS (
          SELECT 1 FROM outgoing_payments_items opi_f
          WHERE opi_f.outgoing_payment_id = op.id AND opi_f.branch_id = @branch_id
        )`;
      }

      // Order No: PI items -> purchase_invoice.po_no. NOTE po_no is int — confirm
      // whether it's the real PO number or an FK to purchase_orders.id before trusting this.
      // Branch: outgoing_payments.branch_id is never set by the Add Outgoing Payments form,
      // so branch comes from the item-level branch_id instead (comma-joined if items differ).
      const query = `
        SELECT
          op.id AS id,
          ROW_NUMBER() OVER (ORDER BY op.posting_date, op.id) AS sno,
          op.document_date AS date,
          ord.order_no AS order_no,
          op.outgoing_no AS outgoing_doc_no,
          CAST(ISNULL(op.status, '') AS NVARCHAR(50)) AS status,
          CASE
            WHEN op.bp_type = '3' THEN ISNULL(acc.account_nos, '')
            ELSE bp.code
          END AS vendor_code,
          CASE
            WHEN op.bp_type = '3' THEN ISNULL(acc.account_names, '')
            ELSE bp.name
          END AS vendor_name,
          br.branch_name AS branch_name,
          CASE WHEN ISNULL(op.status, '') = 'Cancelled' THEN 0 ELSE ISNULL(pm.bank_transfer_total, 0) END AS bank,
          CASE WHEN ISNULL(op.status, '') = 'Cancelled' THEN 0 ELSE ISNULL(pm.cash_total, 0) END AS cash
        FROM outgoing_payments op
        LEFT JOIN businesspartners bp ON op.vendor_id = bp.id
        LEFT JOIN payment_means pm
          ON pm.base_id = op.id AND pm.base_type = 'outgoing_payments'
        OUTER APPLY (
          SELECT STRING_AGG(CAST(pi.po_no AS NVARCHAR(50)), ', ') AS order_no
          FROM outgoing_payments_items opi
          INNER JOIN purchase_invoice pi ON opi.invoice_id = pi.id
          WHERE opi.outgoing_payment_id = op.id
            AND opi.document_type = 'PI'
            AND pi.po_no IS NOT NULL
        ) ord
        OUTER APPLY (
          SELECT
            STRING_AGG(ca.account_no, ', ') AS account_nos,
            STRING_AGG(ca.account_name, ', ') AS account_names
          FROM outgoing_payments_items opi2
          INNER JOIN chart_accounts ca ON opi2.gl_account_id = ca.id
          WHERE opi2.outgoing_payment_id = op.id
        ) acc
        OUTER APPLY (
          SELECT STRING_AGG(bd.name, ', ') AS branch_name
          FROM outgoing_payments_items opi3
          INNER JOIN branch_details bd ON opi3.branch_id = bd.id
          WHERE opi3.outgoing_payment_id = op.id
        ) br
        ${whereClause}
        ORDER BY op.posting_date, op.id
      `;

      const request = pool.request();
      request.input('startDate', sql.Date, startDate);
      request.input('endDate', sql.Date, endDate);
      if (vendor_id) request.input('vendor_id', sql.Int, parseInt(vendor_id));
      if (branch_id) request.input('branch_id', sql.Int, parseInt(branch_id));

      const result = await request.query(query);

      res.status(200).json({
        status: 'success',
        data: { records: result.recordset }
      });
    });
  } catch (error) {
    console.error('Error in getOutgoingPaymentsReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Purchase Report

const getPurchaseInvoiceReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseOrder.getPurchaseInvoiceReport(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getPurchaseInvoiceDetailedReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseOrder.getPurchaseInvoiceDetailedReport(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


//////source-wise///


const getShowroomSourceWiseCombined = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const {
        startDate,
        endDate,
        source,
        branch_id,
        company_id,
        executive_id,
        tele_caller_id,
        type_of_call
      } = req.body;

      const pool = await getConnection(req);

      // Base query for source wise data
      let sourceQuery = `
        WITH EnquiryData AS (
          SELECT 
            se.id,
            se.enquiry_date,
            se.source,
            s.source as source_name,
            se.type_of_call,
            se.tele_caller_status,
            se.executive_status,
            se.budget,
            se.value,
            se.branch_showroom_id,
            se.created_at,
            CASE 
              WHEN se.tele_caller_status = 'CLOSED/BOOKED' THEN 1 
              ELSE 0 
            END as is_booked,
            CASE 
              WHEN se.tele_caller_status = 'HOT' THEN 1 
              ELSE 0 
            END as is_hot,
            CASE 
              WHEN se.tele_caller_status = 'WARM' THEN 1 
              ELSE 0 
            END as is_warm,
            CASE 
              WHEN se.tele_caller_status = 'COLD' THEN 1 
              ELSE 0 
            END as is_cold,
            CASE 
              WHEN se.tele_caller_status = 'CANCELED' THEN 1 
              ELSE 0 
            END as is_cancel,
             CASE 
              WHEN se.tele_caller_status = 'ORDER LOST' THEN 1 
              ELSE 0 
            END as is_lost,
            CASE 
              WHEN EXISTS (
                SELECT 1 FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                INNER JOIN sales_orders SO ON SO.id = SOI.order_id AND SO.is_active = 1
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              ) THEN 1 
              ELSE 0 
            END as is_closed,
            CASE 
              WHEN se.forward = 'Yes' THEN 1 
              ELSE 0 
            END as is_forward,
            so_info.closed_value
          FROM sales_enquiry se
          LEFT JOIN source s ON se.source = s.source_code
          OUTER APPLY (
            SELECT ISNULL(SUM(COALESCE(SO.total, 0)), 0) AS closed_value
            FROM sales_orders SO
            WHERE SO.is_active = 1
              AND SO.id IN (
                SELECT SOI.order_id
                FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              )
          ) so_info
          WHERE se.is_active = 1
          AND (se.tele_caller_status IS NOT NULL OR se.executive_status = 'CLOSED/BOOKED')
            ${startDate ? 'AND CAST(se.enquiry_date AS DATE) >= CAST(@startDate AS DATE)' : ''}
            ${endDate ? 'AND CAST(se.enquiry_date AS DATE) <= CAST(@endDate AS DATE)' : ''}
            ${source ? 'AND se.source = @source' : ''}
            ${branch_id ? 'AND se.branch_showroom_id = @branch_id' : ''}
            ${company_id ? 'AND se.branch_id = @company_id' : ''}
            ${executive_id ? 'AND se.executive_id = @executive_id' : ''}
            ${tele_caller_id ? 'AND se.tele_caller_id = @tele_caller_id' : ''}
            ${type_of_call ? 'AND se.type_of_call = @type_of_call' : ''}
        )
        SELECT 
          COALESCE(source_name, source, 'Not Assigned') as source_name,
          COUNT(*) as total,
          SUM(is_booked) as booked,
          SUM(CASE WHEN is_booked = 1 THEN COALESCE(budget, value, 0) ELSE 0 END) as booked_value,
          SUM(is_closed) as closed,
          SUM(CASE WHEN is_closed = 1 THEN closed_value ELSE 0 END) as closed_value,
          SUM(is_hot) as hot,
          SUM(CASE WHEN is_hot = 1 THEN COALESCE(budget, value, 0) ELSE 0 END) as hot_value,
          SUM(is_warm) as warm,
          SUM(is_cold) as cold,
          SUM(is_cancel) as cancel,
          SUM(is_lost) as lost,
          SUM(is_forward) as forward_call
        FROM EnquiryData
        GROUP BY COALESCE(source_name, source, 'Not Assigned')
        ORDER BY total DESC
      `;

      // Branch wise query
      let branchQuery = `
        WITH EnquiryData AS (
          SELECT 
            se.id,
            se.enquiry_date,
            se.source,
            b.name as branch_name,
            se.tele_caller_status,
            se.executive_status,
            se.budget,
            se.value,
            CASE 
              WHEN se.tele_caller_status = 'CLOSED/BOOKED' THEN 1 
              ELSE 0 
            END as is_booked,
            CASE 
              WHEN se.tele_caller_status = 'HOT' THEN 1 
              ELSE 0 
            END as is_hot,
            CASE 
              WHEN se.tele_caller_status = 'WARM' THEN 1 
              ELSE 0 
            END as is_warm,
            CASE 
              WHEN se.tele_caller_status = 'CANCELED' THEN 1 
              ELSE 0 
            END as is_cancel,
            CASE 
              WHEN se.tele_caller_status = 'ORDER LOST' THEN 1 
              ELSE 0 
            END as is_lost,
            CASE 
              WHEN EXISTS (
                SELECT 1 FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                INNER JOIN sales_orders SO ON SO.id = SOI.order_id AND SO.is_active = 1
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              ) THEN 1 
              ELSE 0 
            END as is_closed,
            so_info.closed_value
          FROM sales_enquiry se
          LEFT JOIN branch_details b ON se.branch_showroom_id = b.id
          OUTER APPLY (
            SELECT ISNULL(SUM(COALESCE(SO.total, 0)), 0) AS closed_value
            FROM sales_orders SO
            WHERE SO.is_active = 1
              AND SO.id IN (
                SELECT SOI.order_id
                FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              )
          ) so_info
          WHERE se.is_active = 1
            AND (se.tele_caller_status IS NOT NULL OR se.executive_status = 'CLOSED/BOOKED')
            ${startDate ? 'AND CAST(se.enquiry_date AS DATE) >= CAST(@startDate AS DATE)' : ''}
            ${endDate ? 'AND CAST(se.enquiry_date AS DATE) <= CAST(@endDate AS DATE)' : ''}
            ${source ? 'AND se.source = @source' : ''}
            ${branch_id ? 'AND se.branch_showroom_id = @branch_id' : ''}
            ${company_id ? 'AND se.branch_id = @company_id' : ''}
             ${executive_id ? 'AND se.executive_id = @executive_id' : ''}
            ${tele_caller_id ? 'AND se.tele_caller_id = @tele_caller_id' : ''}
             ${type_of_call ? 'AND se.type_of_call = @type_of_call' : ''}
        )
        SELECT 
          COALESCE(branch_name, 'Not Forwarded') as branch_name,
          COUNT(*) as total,
          SUM(is_hot) as hot,
          SUM(is_warm) as warm,
          SUM(is_booked) as booked,
          SUM(CASE WHEN is_booked = 1 THEN COALESCE(budget, value, 0) ELSE 0 END) as booked_value,
          SUM(is_closed) as closed,
          SUM(CASE WHEN is_closed = 1 THEN closed_value ELSE 0 END) as closed_value,
          SUM(is_lost) as lost,
          SUM(CASE WHEN is_lost = 1 THEN COALESCE(budget, value, 0) ELSE 0 END) as lost_value,
          SUM(is_cancel) as cancel
        FROM EnquiryData
        GROUP BY COALESCE(branch_name, 'Not Forwarded')
        ORDER BY total DESC
      `;

      // Combined query (when branch is selected)
      let combinedQuery = `
        WITH EnquiryData AS (
          SELECT 
            se.id,
            se.enquiry_date,
            se.source,
            s.source as source_name,
            se.tele_caller_status,
            se.executive_status,
            se.budget,
            se.value,
            CASE 
              WHEN se.tele_caller_status = 'CLOSED/BOOKED' THEN 1 
              ELSE 0 
            END as is_booked,
            CASE 
              WHEN se.tele_caller_status = 'HOT' THEN 1 
              ELSE 0 
            END as is_hot,
            CASE 
              WHEN se.tele_caller_status = 'WARM' THEN 1 
              ELSE 0 
            END as is_warm,
            CASE 
              WHEN se.tele_caller_status = 'CANCELED' THEN 1 
              ELSE 0 
            END as is_cancel,
            CASE 
              WHEN se.tele_caller_status = 'ORDER LOST' THEN 1 
              ELSE 0 
            END as is_lost,
            CASE 
              WHEN EXISTS (
                SELECT 1 FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                INNER JOIN sales_orders SO ON SO.id = SOI.order_id AND SO.is_active = 1
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              ) THEN 1 
              ELSE 0 
            END as is_closed,
            CASE 
              WHEN se.executive_status IS NULL OR se.executive_status = '' THEN 1 
              ELSE 0 
            END as exe_response_not_received,
            so_info.closed_value
          FROM sales_enquiry se
          LEFT JOIN source s ON se.source = s.source_code
          OUTER APPLY (
            SELECT ISNULL(SUM(COALESCE(SO.total, 0)), 0) AS closed_value
            FROM sales_orders SO
            WHERE SO.is_active = 1
              AND SO.id IN (
                SELECT SOI.order_id
                FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              )
          ) so_info
          WHERE se.is_active = 1
            AND (se.tele_caller_status IS NOT NULL OR se.executive_status = 'CLOSED/BOOKED')
            ${startDate ? 'AND CAST(se.enquiry_date AS DATE) >= CAST(@startDate AS DATE)' : ''}
            ${endDate ? 'AND CAST(se.enquiry_date AS DATE) <= CAST(@endDate AS DATE)' : ''}
            ${source ? 'AND se.source = @source' : ''}
            ${branch_id ? 'AND se.branch_showroom_id = @branch_id' : ''}
            ${company_id ? 'AND se.branch_id = @company_id' : ''}
             ${executive_id ? 'AND se.executive_id = @executive_id' : ''}
            ${tele_caller_id ? 'AND se.tele_caller_id = @tele_caller_id' : ''}
             ${type_of_call ? 'AND se.type_of_call = @type_of_call' : ''}
        )
        SELECT 
          COALESCE(source_name, source, 'UNKNOWN') as source_name,
          COUNT(*) as grand_total,
          SUM(is_booked) as booked,
          SUM(CASE WHEN is_booked = 1 THEN COALESCE(budget, value, 0) ELSE 0 END) as booked_value,
          SUM(is_closed) as closed,
          SUM(CASE WHEN is_closed = 1 THEN closed_value ELSE 0 END) as closed_value,
          SUM(is_hot) as hot,
          SUM(is_warm) as warm,
          SUM(is_cancel) as canceled,
          SUM(is_lost) as order_lost,
          SUM(exe_response_not_received) as exe_response_not_received
        FROM EnquiryData
        GROUP BY COALESCE(source_name, source, 'UNKNOWN')
        ORDER BY grand_total DESC
      `;

      // Execute queries
      const request = pool.request();

      // Add parameters
      if (startDate) request.input('startDate', startDate);
      if (endDate) request.input('endDate', endDate);
      if (source) request.input('source', source);
      if (branch_id) request.input('branch_id', branch_id);
      if (company_id) request.input('company_id', company_id);
      if (executive_id) request.input('executive_id', executive_id);
      if (tele_caller_id) request.input('tele_caller_id', tele_caller_id);
      if (type_of_call) request.input('type_of_call', type_of_call);
      // Execute source query
      const sourceResult = await request.query(sourceQuery);
      const sourceWiseData = sourceResult.recordset;

      // Execute branch query
      const branchResult = await request.query(branchQuery);
      const branchWiseData = branchResult.recordset;

      // Execute combined query
      const combinedResult = await request.query(combinedQuery);
      const combinedData = combinedResult.recordset;

      // Branch and Source breakdown query (breakdown of each branch by source)
      let branchSourceQuery = `
        WITH EnquiryData AS (
          SELECT 
            se.id,
            se.enquiry_date,
            se.source,
            s.source as source_name,
            b.name as branch_name,
            se.tele_caller_status,
            se.executive_status,
            se.budget,
            se.value,
            CASE 
              WHEN se.tele_caller_status = 'CLOSED/BOOKED' THEN 1 
              ELSE 0 
            END as is_booked,
            CASE 
              WHEN se.tele_caller_status = 'HOT' THEN 1 
              ELSE 0 
            END as is_hot,
            CASE 
              WHEN se.tele_caller_status = 'WARM' THEN 1 
              ELSE 0 
            END as is_warm,
            CASE 
              WHEN se.tele_caller_status = 'CANCELED' THEN 1 
              ELSE 0 
            END as is_cancel,
            CASE 
              WHEN se.tele_caller_status = 'ORDER LOST' THEN 1 
              ELSE 0 
            END as is_lost,
            CASE 
              WHEN EXISTS (
                SELECT 1 FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                INNER JOIN sales_orders SO ON SO.id = SOI.order_id AND SO.is_active = 1
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              ) THEN 1 
              ELSE 0 
            END as is_closed,
            so_info.closed_value
          FROM sales_enquiry se
          LEFT JOIN branch_details b ON se.branch_showroom_id = b.id
          LEFT JOIN source s ON se.source = s.source_code
          OUTER APPLY (
            SELECT ISNULL(SUM(COALESCE(SO.total, 0)), 0) AS closed_value
            FROM sales_orders SO
            WHERE SO.is_active = 1
              AND SO.id IN (
                SELECT SOI.order_id
                FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
              )
          ) so_info
          WHERE se.is_active = 1
            AND (se.tele_caller_status IS NOT NULL OR se.executive_status = 'CLOSED/BOOKED')
            ${startDate ? 'AND CAST(se.enquiry_date AS DATE) >= CAST(@startDate AS DATE)' : ''}
            ${endDate ? 'AND CAST(se.enquiry_date AS DATE) <= CAST(@endDate AS DATE)' : ''}
            ${source ? 'AND se.source = @source' : ''}
            ${branch_id ? 'AND se.branch_showroom_id = @branch_id' : ''}
            ${company_id ? 'AND se.branch_id = @company_id' : ''}
             ${executive_id ? 'AND se.executive_id = @executive_id' : ''}
            ${tele_caller_id ? 'AND se.tele_caller_id = @tele_caller_id' : ''}
             ${type_of_call ? 'AND se.type_of_call = @type_of_call' : ''}
        )
        SELECT 
          COALESCE(branch_name, 'Not Forwarded') as branch_name,
          COALESCE(source_name, source, 'Not Assigned') as source_name,
          COUNT(*) as total,
          SUM(is_hot) as hot,
          SUM(is_warm) as warm,
          SUM(is_booked) as booked,
          SUM(CASE WHEN is_booked = 1 THEN COALESCE(budget, value, 0) ELSE 0 END) as booked_value,
          SUM(is_closed) as closed,
          SUM(CASE WHEN is_closed = 1 THEN closed_value ELSE 0 END) as closed_value,
          SUM(is_lost) as lost,
          SUM(CASE WHEN is_lost = 1 THEN COALESCE(budget, value, 0) ELSE 0 END) as lost_value,
          SUM(is_cancel) as cancel
        FROM EnquiryData
        GROUP BY COALESCE(branch_name, 'Not Forwarded'), COALESCE(source_name, source, 'Not Assigned')
        ORDER BY branch_name ASC, total DESC
      `;
      const branchSourceResult = await request.query(branchSourceQuery);
      const branchSourceWiseData = branchSourceResult.recordset;

      res.status(200).json({
        status: 'success',
        data: {
          source_wise: sourceWiseData,
          branch_wise: branchWiseData,
          combined_data: combinedData,
          branch_source_wise: branchSourceWiseData
        }
      });
    });
  } catch (error) {
    console.error('Error in getShowroomSourceWiseCombined:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

const getGrossProfitReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {

      const dataFilter = req.body;
      const data = await JournalEntry.getGrossProfitReport(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getEmployeeWiseConsolidateReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const fromDate = req.body.fromDate || req.body.startDate;
      const toDate = req.body.toDate || req.body.endDate;
      const salesEmployeeId = req.body.sales_employee_id || req.body.employee_id;
      const branchId = req.body.branch_id;

      const pool = await getConnection(req);

      const request = pool.request();
      request.input('fromDate', sql.Date, fromDate);
      request.input('toDate', sql.Date, toDate);

      let empFilterInv = '';
      let empFilterScm = '';
      if (salesEmployeeId && salesEmployeeId !== 'All') {
        request.input('salesEmployeeId', sql.Int, parseInt(salesEmployeeId));
        empFilterInv += ` AND si.sales_emp_id = @salesEmployeeId`;
        empFilterScm += ` AND scm.sales_emp_id = @salesEmployeeId`;
      }

      let branchFilterInv = '';
      let branchFilterScm = '';
      if (branchId && branchId !== 'All') {
        request.input('branchId', sql.Int, parseInt(branchId));
        branchFilterInv += ` AND (si.branch_id = @branchId OR si.branch_showroom_id = @branchId)`;
        branchFilterScm += ` AND (scm.branch_id = @branchId OR scm.branch_showroom_id = @branchId)`;
      }

      const query = `
        WITH InvSummary AS (
          SELECT 
            si.sales_emp_id,
            COALESCE(si.branch_showroom_id, si.branch_id) AS branch_id,
            SUM(ISNULL(CAST(si.gross_amount AS DECIMAL(18,2)), 0)) AS inv_gross_amount,
            SUM(ISNULL(CAST(si.special_discount AS DECIMAL(18,2)), 0)) AS inv_special_discount,
            SUM(ISNULL(CAST(si.freight AS DECIMAL(18,2)), 0)) AS inv_freight_amount,
            SUM(ISNULL(CAST(si.tax AS DECIMAL(18,2)), 0)) AS inv_tax_amount,
            SUM(ISNULL(CAST(si.total AS DECIMAL(18,2)), 0)) AS inv_total_amount
          FROM sales_invoice si
          WHERE si.invoice_date >= @fromDate 
            AND si.invoice_date <= @toDate
            AND ISNULL(si.is_active, 1) = 1
            AND ISNULL(si.status, '') <> 'Cancelled'
            AND si.sales_emp_id IS NOT NULL
            ${empFilterInv}
            ${branchFilterInv}
          GROUP BY si.sales_emp_id, COALESCE(si.branch_showroom_id, si.branch_id)
        ),
        CreditSummary AS (
          SELECT 
            scm.sales_emp_id,
            COALESCE(scm.branch_showroom_id, scm.branch_id) AS branch_id,
            SUM(ISNULL(CAST(scm.gross_amount AS DECIMAL(18,2)), 0)) AS credit_gross_amount,
            CAST(0.00 AS DECIMAL(18,2)) AS credit_special_discount,
            SUM(ISNULL(CAST(scm.freight AS DECIMAL(18,2)), 0)) AS credit_freight_amount,
            SUM(ISNULL(CAST(scm.tax AS DECIMAL(18,2)), 0)) AS credit_tax_amount,
            SUM(ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0)) AS credit_total_amount
          FROM sales_creditmemo scm
          WHERE scm.credit_date >= @fromDate 
            AND scm.credit_date <= @toDate
            AND ISNULL(scm.status, '') <> 'Cancelled'
            AND scm.sales_emp_id IS NOT NULL
            ${empFilterScm}
            ${branchFilterScm}
          GROUP BY scm.sales_emp_id, COALESCE(scm.branch_showroom_id, scm.branch_id)
        ),
        Combined AS (
          SELECT 
            sales_emp_id, 
            branch_id, 
            inv_gross_amount, 
            inv_special_discount,
            inv_freight_amount,
            inv_tax_amount, 
            inv_total_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_gross_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_special_discount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_freight_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_tax_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_total_amount 
          FROM InvSummary
          UNION ALL
          SELECT 
            sales_emp_id, 
            branch_id, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_gross_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_special_discount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_freight_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_tax_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_total_amount, 
            credit_gross_amount, 
            credit_special_discount,
            credit_freight_amount,
            credit_tax_amount, 
            credit_total_amount 
          FROM CreditSummary
        ),
        Aggregated AS (
          SELECT 
            c.sales_emp_id,
            c.branch_id,
            SUM(c.inv_gross_amount) AS inv_gross_amount,
            SUM(c.inv_special_discount) AS inv_special_discount,
            SUM(c.inv_freight_amount) AS inv_freight_amount,
            SUM(c.inv_tax_amount) AS inv_tax_amount,
            SUM(c.inv_total_amount) AS inv_total_amount,
            SUM(c.credit_gross_amount) AS credit_gross_amount,
            SUM(c.credit_special_discount) AS credit_special_discount,
            SUM(c.credit_freight_amount) AS credit_freight_amount,
            SUM(c.credit_tax_amount) AS credit_tax_amount,
            SUM(c.credit_total_amount) AS credit_total_amount
          FROM Combined c
          GROUP BY c.sales_emp_id, c.branch_id
        )
        SELECT 
          ROW_NUMBER() OVER (ORDER BY e.first_name, e.last_name, ISNULL(bd.name, '')) AS s_no,
          a.sales_emp_id,
          CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
          COALESCE(bd.name, bd_emp.name, '') AS branch_name,
          ISNULL(CAST(a.inv_gross_amount AS DECIMAL(18,2)), 0) AS inv_gross_amount,
          ISNULL(CAST(a.inv_special_discount AS DECIMAL(18,2)), 0) AS inv_special_discount,
          ISNULL(CAST(a.inv_freight_amount AS DECIMAL(18,2)), 0) AS inv_freight_amount,
          ISNULL(CAST(a.inv_tax_amount AS DECIMAL(18,2)), 0) AS inv_tax_amount,
          ISNULL(CAST(a.inv_total_amount AS DECIMAL(18,2)), 0) AS inv_total_amount,
          ISNULL(CAST(a.credit_gross_amount AS DECIMAL(18,2)), 0) AS credit_gross_amount,
          ISNULL(CAST(a.credit_special_discount AS DECIMAL(18,2)), 0) AS credit_special_discount,
          ISNULL(CAST(a.credit_freight_amount AS DECIMAL(18,2)), 0) AS credit_freight_amount,
          ISNULL(CAST(a.credit_tax_amount AS DECIMAL(18,2)), 0) AS credit_tax_amount,
          ISNULL(CAST(a.credit_total_amount AS DECIMAL(18,2)), 0) AS credit_total_amount,
          ISNULL(CAST((a.inv_total_amount - a.credit_total_amount) AS DECIMAL(18,2)), 0) AS net_sales
        FROM Aggregated a
        INNER JOIN employee e ON a.sales_emp_id = e.id
        LEFT JOIN branch_details bd ON a.branch_id = bd.id
        LEFT JOIN branch_details bd_emp ON e.branch_id = bd_emp.id
        ORDER BY e.first_name, e.last_name, ISNULL(bd.name, '');
      `;

      const result = await request.query(query);

      res.status(200).json({
        status: 'success',
        data: result.recordset
      });
    });
  } catch (error) {
    console.error('Error in getEmployeeWiseConsolidateReport:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

// const getEmployeeMonthlySalesReport = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const fromDate = req.body.fromDate || req.body.startDate;
//       const toDate = req.body.toDate || req.body.endDate;
//       const salesEmployeeId = req.body.sales_employee_id || req.body.employee_id;
//       const branchId = req.body.branch_id;

//       const pool = await getConnection(req);

//       const request = pool.request();
//       request.input('fromDate', sql.Date, fromDate);
//       request.input('toDate', sql.Date, toDate);

//       let empFilterInv = '';
//       let empFilterScm = '';
//       if (salesEmployeeId && salesEmployeeId !== 'All') {
//         request.input('salesEmployeeId', sql.Int, parseInt(salesEmployeeId));
//         empFilterInv += ` AND si.sales_emp_id = @salesEmployeeId`;
//         empFilterScm += ` AND scm.sales_emp_id = @salesEmployeeId`;
//       }

//       let branchFilterInv = '';
//       let branchFilterScm = '';
//       if (branchId && branchId !== 'All') {
//         request.input('branchId', sql.Int, parseInt(branchId));
//         branchFilterInv += ` AND (si.branch_id = @branchId OR si.branch_showroom_id = @branchId)`;
//         branchFilterScm += ` AND (scm.branch_id = @branchId OR scm.branch_showroom_id = @branchId)`;
//       }

//       const query = `
//         WITH MonthlyInv AS (
//           SELECT 
//             si.sales_emp_id,
//             COALESCE(si.branch_showroom_id, si.branch_id) AS branch_id,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 4 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS apr_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 5 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS may_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 6 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jun_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 7 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jul_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 8 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS aug_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 9 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS sep_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 10 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS oct_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 11 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS nov_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 12 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS dec_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 1 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jan_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 2 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS feb_inv,
//             SUM(CASE WHEN MONTH(si.invoice_date) = 3 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS mar_inv,
//             SUM(ISNULL(CAST(si.total AS DECIMAL(18,2)), 0)) AS total_inv
//           FROM sales_invoice si
//           WHERE si.invoice_date >= @fromDate 
//             AND si.invoice_date <= @toDate
//             AND ISNULL(si.is_active, 1) = 1
//             AND ISNULL(si.status, '') <> 'Cancelled'
//             AND si.sales_emp_id IS NOT NULL
//             ${empFilterInv}
//             ${branchFilterInv}
//           GROUP BY si.sales_emp_id, COALESCE(si.branch_showroom_id, si.branch_id)
//         ),
//         MonthlyCredit AS (
//           SELECT 
//             scm.sales_emp_id,
//             COALESCE(scm.branch_showroom_id, scm.branch_id) AS branch_id,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 4 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS apr_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 5 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS may_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 6 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jun_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 7 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jul_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 8 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS aug_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 9 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS sep_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 10 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS oct_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 11 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS nov_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 12 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS dec_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 1 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jan_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 2 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS feb_credit,
//             SUM(CASE WHEN MONTH(scm.credit_date) = 3 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS mar_credit,
//             SUM(ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0)) AS total_credit
//           FROM sales_creditmemo scm
//           WHERE scm.credit_date >= @fromDate 
//             AND scm.credit_date <= @toDate
//             AND ISNULL(scm.status, '') <> 'Cancelled'
//             AND scm.sales_emp_id IS NOT NULL
//             ${empFilterScm}
//             ${branchFilterScm}
//           GROUP BY scm.sales_emp_id, COALESCE(scm.branch_showroom_id, scm.branch_id)
//         ),
//         MonthlyCombined AS (
//           SELECT 
//             sales_emp_id, branch_id,
//             apr_inv AS apr_val, may_inv AS may_val, jun_inv AS jun_val, jul_inv AS jul_val,
//             aug_inv AS aug_val, sep_inv AS sep_val, oct_inv AS oct_val, nov_inv AS nov_val,
//             dec_inv AS dec_val, jan_inv AS jan_val, feb_inv AS feb_val, mar_inv AS mar_val,
//             total_inv AS total_val
//           FROM MonthlyInv
//           UNION ALL
//           SELECT 
//             sales_emp_id, branch_id,
//             -apr_credit AS apr_val, -may_credit AS may_val, -jun_credit AS jun_val, -jul_credit AS jul_val,
//             -aug_credit AS aug_val, -sep_credit AS sep_val, -oct_credit AS oct_val, -nov_credit AS nov_val,
//             -dec_credit AS dec_val, -jan_credit AS jan_val, -feb_credit AS feb_val, -mar_credit AS mar_val,
//             -total_credit AS total_val
//           FROM MonthlyCredit
//         ),
//         MonthlyAggregated AS (
//           SELECT 
//             mc.sales_emp_id,
//             mc.branch_id,
//             SUM(mc.apr_val) AS apr_sales,
//             SUM(mc.may_val) AS may_sales,
//             SUM(mc.jun_val) AS jun_sales,
//             SUM(mc.jul_val) AS jul_sales,
//             SUM(mc.aug_val) AS aug_sales,
//             SUM(mc.sep_val) AS sep_sales,
//             SUM(mc.oct_val) AS oct_sales,
//             SUM(mc.nov_val) AS nov_sales,
//             SUM(mc.dec_val) AS dec_sales,
//             SUM(mc.jan_val) AS jan_sales,
//             SUM(mc.feb_val) AS feb_sales,
//             SUM(mc.mar_val) AS mar_sales,
//             SUM(mc.total_val) AS total_sales
//           FROM MonthlyCombined mc
//           GROUP BY mc.sales_emp_id, mc.branch_id
//         )
//         SELECT 
//           ROW_NUMBER() OVER (ORDER BY e.first_name, e.last_name, ISNULL(bd.name, '')) AS s_no,
//           a.sales_emp_id,
//           CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
//           COALESCE(bd.name, bd_emp.name, '') AS branch_name,
//           ISNULL(CAST(a.apr_sales AS DECIMAL(18,2)), 0) AS apr_sales,
//           ISNULL(CAST(a.may_sales AS DECIMAL(18,2)), 0) AS may_sales,
//           ISNULL(CAST(a.jun_sales AS DECIMAL(18,2)), 0) AS jun_sales,
//           ISNULL(CAST(a.jul_sales AS DECIMAL(18,2)), 0) AS jul_sales,
//           ISNULL(CAST(a.aug_sales AS DECIMAL(18,2)), 0) AS aug_sales,
//           ISNULL(CAST(a.sep_sales AS DECIMAL(18,2)), 0) AS sep_sales,
//           ISNULL(CAST(a.oct_sales AS DECIMAL(18,2)), 0) AS oct_sales,
//           ISNULL(CAST(a.nov_sales AS DECIMAL(18,2)), 0) AS nov_sales,
//           ISNULL(CAST(a.dec_sales AS DECIMAL(18,2)), 0) AS dec_sales,
//           ISNULL(CAST(a.jan_sales AS DECIMAL(18,2)), 0) AS jan_sales,
//           ISNULL(CAST(a.feb_sales AS DECIMAL(18,2)), 0) AS feb_sales,
//           ISNULL(CAST(a.mar_sales AS DECIMAL(18,2)), 0) AS mar_sales,
//           ISNULL(CAST(a.total_sales AS DECIMAL(18,2)), 0) AS total_sales
//         FROM MonthlyAggregated a
//         INNER JOIN employee e ON a.sales_emp_id = e.id
//         LEFT JOIN branch_details bd ON a.branch_id = bd.id
//         LEFT JOIN branch_details bd_emp ON e.branch_id = bd_emp.id
//         ORDER BY e.first_name, e.last_name, ISNULL(bd.name, '');
//       `;

//       const result = await request.query(query);

//       res.status(200).json({
//         status: 'success',
//         data: result.recordset
//       });
//     });
//   } catch (error) {
//     console.error('Error in getEmployeeMonthlySalesReport:', error);
//     res.status(500).json({
//       status: 'error',
//       message: error.message
//     });
//   }
// };

const getEmployeeMonthlySalesReportData = async (req) => {
  try {

    const fromDate = req.body.fromDate || req.body.startDate;
    const toDate = req.body.toDate || req.body.endDate;
    const salesEmployeeId = req.body.sales_employee_id || req.body.employee_id;
    const branchId = req.body.branch_id;

    const pool = await getConnection(req);

    const request = pool.request();
    request.input('fromDate', sql.Date, fromDate);
    request.input('toDate', sql.Date, toDate);

    let empFilterInv = '';
    let empFilterScm = '';
    if (salesEmployeeId && salesEmployeeId !== 'All') {
      request.input('salesEmployeeId', sql.Int, parseInt(salesEmployeeId));
      empFilterInv += ` AND si.sales_emp_id = @salesEmployeeId`;
      empFilterScm += ` AND scm.sales_emp_id = @salesEmployeeId`;
    }

    let branchFilterInv = '';
    let branchFilterScm = '';
    if (branchId && branchId !== 'All') {
      request.input('branchId', sql.Int, parseInt(branchId));
      branchFilterInv += ` AND (si.branch_id = @branchId OR si.branch_showroom_id = @branchId)`;
      branchFilterScm += ` AND (scm.branch_id = @branchId OR scm.branch_showroom_id = @branchId)`;
    }

    const query = `
        WITH MonthlyInv AS (
          SELECT 
            si.sales_emp_id,
            COALESCE(si.branch_showroom_id, si.branch_id) AS branch_id,
            SUM(CASE WHEN MONTH(si.invoice_date) = 4 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS apr_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 5 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS may_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 6 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jun_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 7 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jul_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 8 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS aug_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 9 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS sep_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 10 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS oct_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 11 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS nov_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 12 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS dec_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 1 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jan_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 2 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS feb_inv,
            SUM(CASE WHEN MONTH(si.invoice_date) = 3 THEN ISNULL(CAST(si.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS mar_inv,
            SUM(ISNULL(CAST(si.total AS DECIMAL(18,2)), 0)) AS total_inv
          FROM sales_invoice si
          WHERE si.invoice_date >= @fromDate 
            AND si.invoice_date <= @toDate
            AND ISNULL(si.is_active, 1) = 1
            AND ISNULL(si.status, '') <> 'Cancelled'
            AND si.sales_emp_id IS NOT NULL
            ${empFilterInv}
            ${branchFilterInv}
          GROUP BY si.sales_emp_id, COALESCE(si.branch_showroom_id, si.branch_id)
        ),
        MonthlyCredit AS (
          SELECT 
            scm.sales_emp_id,
            COALESCE(scm.branch_showroom_id, scm.branch_id) AS branch_id,
            SUM(CASE WHEN MONTH(scm.credit_date) = 4 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS apr_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 5 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS may_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 6 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jun_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 7 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jul_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 8 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS aug_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 9 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS sep_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 10 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS oct_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 11 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS nov_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 12 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS dec_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 1 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS jan_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 2 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS feb_credit,
            SUM(CASE WHEN MONTH(scm.credit_date) = 3 THEN ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0) ELSE 0 END) AS mar_credit,
            SUM(ISNULL(CAST(scm.total AS DECIMAL(18,2)), 0)) AS total_credit
          FROM sales_creditmemo scm
          WHERE scm.credit_date >= @fromDate 
            AND scm.credit_date <= @toDate
            AND ISNULL(scm.status, '') <> 'Cancelled'
            AND scm.sales_emp_id IS NOT NULL
            ${empFilterScm}
            ${branchFilterScm}
          GROUP BY scm.sales_emp_id, COALESCE(scm.branch_showroom_id, scm.branch_id)
        ),
        MonthlyCombined AS (
          SELECT 
            sales_emp_id, branch_id,
            apr_inv AS apr_val, may_inv AS may_val, jun_inv AS jun_val, jul_inv AS jul_val,
            aug_inv AS aug_val, sep_inv AS sep_val, oct_inv AS oct_val, nov_inv AS nov_val,
            dec_inv AS dec_val, jan_inv AS jan_val, feb_inv AS feb_val, mar_inv AS mar_val,
            total_inv AS total_val
          FROM MonthlyInv
          UNION ALL
          SELECT 
            sales_emp_id, branch_id,
            -apr_credit AS apr_val, -may_credit AS may_val, -jun_credit AS jun_val, -jul_credit AS jul_val,
            -aug_credit AS aug_val, -sep_credit AS sep_val, -oct_credit AS oct_val, -nov_credit AS nov_val,
            -dec_credit AS dec_val, -jan_credit AS jan_val, -feb_credit AS feb_val, -mar_credit AS mar_val,
            -total_credit AS total_val
          FROM MonthlyCredit
        ),
        MonthlyAggregated AS (
          SELECT 
            mc.sales_emp_id,
            mc.branch_id,
            SUM(mc.apr_val) AS apr_sales,
            SUM(mc.may_val) AS may_sales,
            SUM(mc.jun_val) AS jun_sales,
            SUM(mc.jul_val) AS jul_sales,
            SUM(mc.aug_val) AS aug_sales,
            SUM(mc.sep_val) AS sep_sales,
            SUM(mc.oct_val) AS oct_sales,
            SUM(mc.nov_val) AS nov_sales,
            SUM(mc.dec_val) AS dec_sales,
            SUM(mc.jan_val) AS jan_sales,
            SUM(mc.feb_val) AS feb_sales,
            SUM(mc.mar_val) AS mar_sales,
            SUM(mc.total_val) AS total_sales
          FROM MonthlyCombined mc
          GROUP BY mc.sales_emp_id, mc.branch_id
        )
        SELECT 
          ROW_NUMBER() OVER (ORDER BY e.first_name, e.last_name, ISNULL(bd.name, '')) AS s_no,
          a.sales_emp_id,
          CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
          COALESCE(bd.name, bd_emp.name, '') AS branch_name,
          ISNULL(CAST(a.apr_sales AS DECIMAL(18,2)), 0) AS apr_sales,
          ISNULL(CAST(a.may_sales AS DECIMAL(18,2)), 0) AS may_sales,
          ISNULL(CAST(a.jun_sales AS DECIMAL(18,2)), 0) AS jun_sales,
          ISNULL(CAST(a.jul_sales AS DECIMAL(18,2)), 0) AS jul_sales,
          ISNULL(CAST(a.aug_sales AS DECIMAL(18,2)), 0) AS aug_sales,
          ISNULL(CAST(a.sep_sales AS DECIMAL(18,2)), 0) AS sep_sales,
          ISNULL(CAST(a.oct_sales AS DECIMAL(18,2)), 0) AS oct_sales,
          ISNULL(CAST(a.nov_sales AS DECIMAL(18,2)), 0) AS nov_sales,
          ISNULL(CAST(a.dec_sales AS DECIMAL(18,2)), 0) AS dec_sales,
          ISNULL(CAST(a.jan_sales AS DECIMAL(18,2)), 0) AS jan_sales,
          ISNULL(CAST(a.feb_sales AS DECIMAL(18,2)), 0) AS feb_sales,
          ISNULL(CAST(a.mar_sales AS DECIMAL(18,2)), 0) AS mar_sales,
          ISNULL(CAST(a.total_sales AS DECIMAL(18,2)), 0) AS total_sales
        FROM MonthlyAggregated a
        INNER JOIN employee e ON a.sales_emp_id = e.id
        LEFT JOIN branch_details bd ON a.branch_id = bd.id
        LEFT JOIN branch_details bd_emp ON e.branch_id = bd_emp.id
        ORDER BY e.first_name, e.last_name, ISNULL(bd.name, '');
      `;

    const result = await request.query(query);
    return result.recordset || [];
  } catch (error) {
    console.error('Error in getEmployeeMonthlySalesReportData:', error);
    throw error;
  }
};

const getEmployeeMonthlySalesReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = await getEmployeeMonthlySalesReportData(req);

      res.status(200).json({
        status: 'success',
        data
      });
    });
  } catch (error) {
    console.error('Error in getEmployeeMonthlySalesReport:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

const getPurchaseConsolidateReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const fromDate = req.body.fromDate || req.body.startDate;
      const toDate = req.body.toDate || req.body.endDate;
      const vendorId = req.body.vendor_id;
      const groupId = req.body.group_id;
      const branchId = req.body.branch_id;

      const pool = await getConnection(req);

      const request = pool.request();
      request.input('fromDate', sql.Date, fromDate);
      request.input('toDate', sql.Date, toDate);

      let vendorFilterInv = '';
      let vendorFilterCredit = '';
      if (vendorId && vendorId !== 'All') {
        request.input('vendorId', sql.Int, parseInt(vendorId));
        vendorFilterInv += ` AND pi.vendor_id = @vendorId`;
        vendorFilterCredit += ` AND pcm.vendor_id = @vendorId`;
      }

      let branchFilterInv = '';
      let branchFilterCredit = '';
      if (branchId && branchId !== 'All') {
        request.input('branchId', sql.Int, parseInt(branchId));
        branchFilterInv += ` AND pi.branch_id = @branchId`;
        branchFilterCredit += ` AND pcm.branch_id = @branchId`;
      }

      let groupFilter = '';
      if (groupId && groupId !== 'All') {
        request.input('groupId', sql.Int, parseInt(groupId));
        groupFilter += ` WHERE bp.group_id = @groupId`;
      }

      const query = `
        WITH InvSummary AS (
          SELECT 
            pi.vendor_id,
            MAX(c.code) AS currency_code,
            MAX(c.name) AS currency_name,
            MAX(CASE WHEN c.code = 'USD' OR pi.currency_id = 7 OR ISNULL(pi.exchange_rate, 1) > 1 THEN 1 ELSE 0 END) AS has_foreign_currency,
            AVG(CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END) AS exchange_rate,
            -- Document / Original Amounts
            SUM(ISNULL(CAST(COALESCE(NULLIF(pi.gross_amount, 0), pi.sub_total, 0) AS DECIMAL(18,2)), 0)) AS inv_gross_amount,
            SUM(ISNULL(CAST(pi.discount AS DECIMAL(18,2)), 0)) AS inv_special_discount,
            SUM(ISNULL(CAST(pi.freight AS DECIMAL(18,2)), 0)) AS inv_freight_amount,
            SUM(ISNULL(CAST(pi.tax AS DECIMAL(18,2)), 0)) AS inv_tax_amount,
            SUM(ISNULL(CAST(pi.total AS DECIMAL(18,2)), 0)) AS inv_total_amount,
            -- Converted INR Amounts
            SUM(ISNULL(CAST((COALESCE(NULLIF(pi.gross_amount, 0), pi.sub_total, 0) * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS inv_gross_amount_inr,
            SUM(ISNULL(CAST((pi.discount * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS inv_special_discount_inr,
            SUM(ISNULL(CAST((pi.freight * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS inv_freight_amount_inr,
            SUM(ISNULL(CAST((pi.tax * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS inv_tax_amount_inr,
            SUM(ISNULL(CAST((pi.total * CASE WHEN ISNULL(pi.exchange_rate, 0) > 0 THEN pi.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS inv_total_amount_inr
          FROM purchase_invoice pi
          LEFT JOIN currency c ON pi.currency_id = c.id
          WHERE pi.invoice_date >= @fromDate 
            AND pi.invoice_date <= @toDate
            AND ISNULL(pi.is_active, 1) = 1
            AND ISNULL(pi.status, '') <> 'Cancelled'
            AND pi.vendor_id IS NOT NULL
            ${vendorFilterInv}
            ${branchFilterInv}
          GROUP BY pi.vendor_id
        ),
        CreditSummary AS (
          SELECT 
            pcm.vendor_id,
            MAX(c.code) AS currency_code,
            MAX(c.name) AS currency_name,
            MAX(CASE WHEN c.code = 'USD' OR pcm.currency_id = 7 OR ISNULL(pcm.exchange_rate, 1) > 1 THEN 1 ELSE 0 END) AS has_foreign_currency,
            AVG(CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END) AS exchange_rate,
            -- Document / Original Amounts
            SUM(ISNULL(CAST(COALESCE(NULLIF(pcm.gross_amount, 0), pcm.sub_total, 0) AS DECIMAL(18,2)), 0)) AS credit_gross_amount,
            SUM(ISNULL(CAST(pcm.discount AS DECIMAL(18,2)), 0)) AS credit_special_discount,
            SUM(ISNULL(CAST(pcm.freight AS DECIMAL(18,2)), 0)) AS credit_freight_amount,
            SUM(ISNULL(CAST(pcm.tax AS DECIMAL(18,2)), 0)) AS credit_tax_amount,
            SUM(ISNULL(CAST(pcm.total AS DECIMAL(18,2)), 0)) AS credit_total_amount,
            -- Converted INR Amounts
            SUM(ISNULL(CAST((COALESCE(NULLIF(pcm.gross_amount, 0), pcm.sub_total, 0) * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS credit_gross_amount_inr,
            SUM(ISNULL(CAST((pcm.discount * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS credit_special_discount_inr,
            SUM(ISNULL(CAST((pcm.freight * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS credit_freight_amount_inr,
            SUM(ISNULL(CAST((pcm.tax * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS credit_tax_amount_inr,
            SUM(ISNULL(CAST((pcm.total * CASE WHEN ISNULL(pcm.exchange_rate, 0) > 0 THEN pcm.exchange_rate ELSE 1 END) AS DECIMAL(18,2)), 0)) AS credit_total_amount_inr
          FROM purchase_creditmemo pcm
          LEFT JOIN currency c ON pcm.currency_id = c.id
          WHERE pcm.credit_date >= @fromDate 
            AND pcm.credit_date <= @toDate
            AND ISNULL(pcm.is_active, 1) = 1
            AND ISNULL(pcm.status, '') <> 'Cancelled'
            AND pcm.vendor_id IS NOT NULL
            ${vendorFilterCredit}
            ${branchFilterCredit}
          GROUP BY pcm.vendor_id
        ),
        Combined AS (
          SELECT 
            vendor_id, 
            currency_code,
            currency_name,
            has_foreign_currency,
            exchange_rate,
            inv_gross_amount, 
            inv_special_discount,
            inv_freight_amount,
            inv_tax_amount, 
            inv_total_amount, 
            inv_gross_amount_inr, 
            inv_special_discount_inr,
            inv_freight_amount_inr,
            inv_tax_amount_inr, 
            inv_total_amount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_gross_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_special_discount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_freight_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_tax_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_total_amount,
            CAST(0.00 AS DECIMAL(18,2)) AS credit_gross_amount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_special_discount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_freight_amount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_tax_amount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS credit_total_amount_inr
          FROM InvSummary
          UNION ALL
          SELECT 
            vendor_id, 
            currency_code,
            currency_name,
            has_foreign_currency,
            exchange_rate,
            CAST(0.00 AS DECIMAL(18,2)) AS inv_gross_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_special_discount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_freight_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_tax_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_total_amount, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_gross_amount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_special_discount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_freight_amount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_tax_amount_inr, 
            CAST(0.00 AS DECIMAL(18,2)) AS inv_total_amount_inr, 
            credit_gross_amount, 
            credit_special_discount,
            credit_freight_amount,
            credit_tax_amount, 
            credit_total_amount,
            credit_gross_amount_inr, 
            credit_special_discount_inr,
            credit_freight_amount_inr, 
            credit_tax_amount_inr, 
            credit_total_amount_inr
          FROM CreditSummary
        ),
        Aggregated AS (
          SELECT 
            c.vendor_id,
            MAX(c.currency_code) AS currency_code,
            MAX(c.currency_name) AS currency_name,
            MAX(c.has_foreign_currency) AS is_foreign_currency,
            AVG(c.exchange_rate) AS exchange_rate,
            SUM(c.inv_gross_amount) AS inv_gross_amount,
            SUM(c.inv_special_discount) AS inv_special_discount,
            SUM(c.inv_freight_amount) AS inv_freight_amount,
            SUM(c.inv_tax_amount) AS inv_tax_amount,
            SUM(c.inv_total_amount) AS inv_total_amount,
            SUM(c.inv_gross_amount_inr) AS inv_gross_amount_inr,
            SUM(c.inv_special_discount_inr) AS inv_special_discount_inr,
            SUM(c.inv_freight_amount_inr) AS inv_freight_amount_inr,
            SUM(c.inv_tax_amount_inr) AS inv_tax_amount_inr,
            SUM(c.inv_total_amount_inr) AS inv_total_amount_inr,
            SUM(c.credit_gross_amount) AS credit_gross_amount,
            SUM(c.credit_special_discount) AS credit_special_discount,
            SUM(c.credit_freight_amount) AS credit_freight_amount,
            SUM(c.credit_tax_amount) AS credit_tax_amount,
            SUM(c.credit_total_amount) AS credit_total_amount,
            SUM(c.credit_gross_amount_inr) AS credit_gross_amount_inr,
            SUM(c.credit_special_discount_inr) AS credit_special_discount_inr,
            SUM(c.credit_freight_amount_inr) AS credit_freight_amount_inr,
            SUM(c.credit_tax_amount_inr) AS credit_tax_amount_inr,
            SUM(c.credit_total_amount_inr) AS credit_total_amount_inr
          FROM Combined c
          GROUP BY c.vendor_id
        )
        SELECT 
          ROW_NUMBER() OVER (ORDER BY bp.code, bp.name) AS s_no,
          a.vendor_id,
          ISNULL(bp.code, '') AS vendor_code,
          ISNULL(bp.name, '') AS vendor_name,
          LTRIM(RTRIM(CONCAT(ISNULL(bp.code, ''), CASE WHEN bp.code IS NOT NULL AND bp.name IS NOT NULL AND bp.code <> '' AND bp.name <> '' THEN ' - ' ELSE '' END, ISNULL(bp.name, '')))) AS vendor_code_name,
          ISNULL(bpg.group_name, '-') AS group_name,
          bp.group_id,
          ISNULL(a.currency_code, 'INR') AS currency_code,
          ISNULL(a.currency_name, 'INR') AS currency_name,
          CASE WHEN a.currency_code = 'USD' THEN '$' WHEN a.currency_code = 'EUR' THEN '€' ELSE '₹' END AS currency_symbol,
          ISNULL(a.is_foreign_currency, 0) AS is_foreign_currency,
          ISNULL(CAST(a.exchange_rate AS DECIMAL(18,4)), 1) AS exchange_rate,
          -- Document / Original Currency Amounts
          ISNULL(CAST(a.inv_gross_amount AS DECIMAL(18,2)), 0) AS inv_gross_amount,
          ISNULL(CAST(a.inv_special_discount AS DECIMAL(18,2)), 0) AS inv_special_discount,
          ISNULL(CAST(a.inv_special_discount AS DECIMAL(18,2)), 0) AS inv_discount,
          ISNULL(CAST(a.inv_freight_amount AS DECIMAL(18,2)), 0) AS inv_freight_amount,
          ISNULL(CAST(a.inv_tax_amount AS DECIMAL(18,2)), 0) AS inv_tax_amount,
          ISNULL(CAST(a.inv_total_amount AS DECIMAL(18,2)), 0) AS inv_total_amount,
          ISNULL(CAST(a.credit_gross_amount AS DECIMAL(18,2)), 0) AS credit_gross_amount,
          ISNULL(CAST(a.credit_special_discount AS DECIMAL(18,2)), 0) AS credit_special_discount,
          ISNULL(CAST(a.credit_special_discount AS DECIMAL(18,2)), 0) AS credit_discount,
          ISNULL(CAST(a.credit_freight_amount AS DECIMAL(18,2)), 0) AS credit_freight_amount,
          ISNULL(CAST(a.credit_tax_amount AS DECIMAL(18,2)), 0) AS credit_tax_amount,
          ISNULL(CAST(a.credit_total_amount AS DECIMAL(18,2)), 0) AS credit_total_amount,
          -- Converted INR Amounts
          ISNULL(CAST(a.inv_gross_amount_inr AS DECIMAL(18,2)), 0) AS inv_gross_amount_inr,
          ISNULL(CAST(a.inv_special_discount_inr AS DECIMAL(18,2)), 0) AS inv_special_discount_inr,
          ISNULL(CAST(a.inv_freight_amount_inr AS DECIMAL(18,2)), 0) AS inv_freight_amount_inr,
          ISNULL(CAST(a.inv_tax_amount_inr AS DECIMAL(18,2)), 0) AS inv_tax_amount_inr,
          ISNULL(CAST(a.inv_total_amount_inr AS DECIMAL(18,2)), 0) AS inv_total_amount_inr,
          ISNULL(CAST(a.credit_gross_amount_inr AS DECIMAL(18,2)), 0) AS credit_gross_amount_inr,
          ISNULL(CAST(a.credit_special_discount_inr AS DECIMAL(18,2)), 0) AS credit_special_discount_inr,
          ISNULL(CAST(a.credit_freight_amount_inr AS DECIMAL(18,2)), 0) AS credit_freight_amount_inr,
          ISNULL(CAST(a.credit_tax_amount_inr AS DECIMAL(18,2)), 0) AS credit_tax_amount_inr,
          ISNULL(CAST(a.credit_total_amount_inr AS DECIMAL(18,2)), 0) AS credit_total_amount_inr,
          -- Net Total: CALCULATED IN INR as requested!
          ISNULL(CAST((a.inv_total_amount_inr - a.credit_total_amount_inr) AS DECIMAL(18,2)), 0) AS net_total,
          ISNULL(CAST((a.inv_total_amount_inr - a.credit_total_amount_inr) AS DECIMAL(18,2)), 0) AS net_total_inr,
          ISNULL(CAST((a.inv_total_amount_inr - a.credit_total_amount_inr) AS DECIMAL(18,2)), 0) AS net_sales,
          ISNULL(CAST((a.inv_total_amount - a.credit_total_amount) AS DECIMAL(18,2)), 0) AS net_total_doc
        FROM Aggregated a
        INNER JOIN businesspartners bp ON a.vendor_id = bp.id
        LEFT JOIN bp_group bpg ON bp.group_id = bpg.id
        ${groupFilter}
        ORDER BY bp.code, bp.name;
      `;

      const result = await request.query(query);

      res.status(200).json({
        status: 'success',
        data: result.recordset
      });
    });
  } catch (error) {
    console.error('Error in getPurchaseConsolidateReport:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

// ===================== Service Module Reports =====================

const getServiceCallReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const {
        startDate, endDate, call_status, call_type, priority,
        customer_name, branch_location, assigned_engineer_name, contract_num
      } = req.body;

      let query = `
        SELECT
          id, service_call_num,
          FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
          customer_name, branch_location, call_type, priority, call_status,
          assigned_engineer_name, contract_num, invoice_no,
          FORMAT(invoice_date, 'yyyy-MM-dd') as invoice_date
        FROM service_call
        WHERE (is_deleted = 0 OR is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND service_call_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (call_status && call_status !== 'All') {
        query += ` AND call_status = @call_status`;
        request.input('call_status', sql.NVarChar, call_status);
      }
      if (call_type && call_type !== 'All') {
        query += ` AND call_type = @call_type`;
        request.input('call_type', sql.NVarChar, call_type);
      }
      if (priority && priority !== 'All') {
        query += ` AND priority = @priority`;
        request.input('priority', sql.NVarChar, priority);
      }
      if (customer_name) {
        query += ` AND customer_name LIKE @customer_name`;
        request.input('customer_name', sql.NVarChar, `%${customer_name}%`);
      }
      if (branch_location) {
        query += ` AND branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (assigned_engineer_name) {
        query += ` AND assigned_engineer_name LIKE @assigned_engineer_name`;
        request.input('assigned_engineer_name', sql.NVarChar, `%${assigned_engineer_name}%`);
      }
      if (contract_num) {
        query += ` AND contract_num = @contract_num`;
        request.input('contract_num', sql.NVarChar, contract_num);
      }

      query += ` ORDER BY service_call_date DESC, id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServiceCallReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceCallCSRDocumentReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, call_status, customer_id, branch_location, assigned_engineer_name } = req.body;

      let query = `
        SELECT
          sc.id, sc.service_call_num,
          FORMAT(sc.service_call_date, 'yyyy-MM-dd') as service_call_date,
          sc.customer_id, sc.customer_name, bp.code AS customer_code,
          sc.branch_location, sc.call_type, sc.priority, sc.call_status,
          sc.assigned_engineer_name, sc.contract_num,
          COUNT(d.id) AS total_visit_days,
          SUM(CASE WHEN d.actual_visit_date IS NOT NULL THEN 1 ELSE 0 END) AS completed_visit_days,
          FORMAT(MIN(d.planned_date), 'yyyy-MM-dd') AS first_planned_date,
          FORMAT(MAX(d.actual_visit_date), 'yyyy-MM-dd') AS last_actual_visit_date
        FROM service_call sc
        LEFT JOIN businesspartners bp ON bp.id = sc.customer_id
        LEFT JOIN service_call_csr_days d ON d.service_call_id = sc.id
        WHERE (sc.is_deleted = 0 OR sc.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND sc.service_call_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (call_status && call_status !== 'All') {
        query += ` AND sc.call_status = @call_status`;
        request.input('call_status', sql.NVarChar, call_status);
      }
      if (customer_id) {
        query += ` AND sc.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND sc.branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (assigned_engineer_name) {
        query += ` AND sc.assigned_engineer_name LIKE @assigned_engineer_name`;
        request.input('assigned_engineer_name', sql.NVarChar, `%${assigned_engineer_name}%`);
      }

      query += `
        GROUP BY sc.id, sc.service_call_num, sc.service_call_date, sc.customer_id, sc.customer_name,
          bp.code, sc.branch_location, sc.call_type, sc.priority, sc.call_status,
          sc.assigned_engineer_name, sc.contract_num
        ORDER BY sc.service_call_date DESC, sc.id DESC
      `;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServiceCallCSRDocumentReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceCallCSREngineerReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, call_status, customer_id, branch_location, engineer_id, visit_status } = req.body;

      // Visit status is derived, not stored: a day with an actual_visit_date
      // is Completed; one still due is Pending once its planned_date has
      // passed, otherwise it's Planned. Mirrors getServicePMSVisitReport.
      const visitStatusCase = `
          CASE
            WHEN d.actual_visit_date IS NOT NULL THEN 'Completed'
            WHEN d.planned_date IS NOT NULL AND d.planned_date < CAST(GETDATE() AS DATE) THEN 'Pending'
            WHEN d.planned_date IS NOT NULL THEN 'Planned'
            ELSE ''
          END`;

      let query = `
        SELECT
          sc.id, sc.service_call_num,
          FORMAT(sc.service_call_date, 'yyyy-MM-dd') as service_call_date,
          sc.customer_id, sc.customer_name, bp.code AS customer_code,
          sc.branch_location, sc.call_status,
          d.id AS csr_day_id,
          FORMAT(d.planned_date, 'yyyy-MM-dd') AS planned_date,
          FORMAT(d.actual_visit_date, 'yyyy-MM-dd') AS actual_visit_date,
          d.engineer_id, d.engineer_name,
          ${visitStatusCase} AS visit_status,
          d.remarks
        FROM service_call_csr_days d
        INNER JOIN service_call sc ON sc.id = d.service_call_id
        LEFT JOIN businesspartners bp ON bp.id = sc.customer_id
        WHERE (sc.is_deleted = 0 OR sc.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND d.planned_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (call_status && call_status !== 'All') {
        query += ` AND sc.call_status = @call_status`;
        request.input('call_status', sql.NVarChar, call_status);
      }
      if (customer_id) {
        query += ` AND sc.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND sc.branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (engineer_id) {
        query += ` AND d.engineer_id = @engineer_id`;
        request.input('engineer_id', sql.Int, engineer_id);
      }
      if (visit_status && visit_status !== 'All') {
        query += ` AND ${visitStatusCase} = @visit_status`;
        request.input('visit_status', sql.NVarChar, visit_status);
      }

      query += ` ORDER BY d.planned_date DESC, sc.id DESC, d.id ASC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServiceCallCSREngineerReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServicePMSReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, customer_name, branch_location } = req.body;

      let query = `
        SELECT
          sp.id, sp.pms_no, sp.customer_id, sp.customer_name, bp.code AS customer_code,
          FORMAT(sp.pms_date, 'yyyy-MM-dd') as pms_date,
          sp.branch_location,
          FORMAT(sp.start_date, 'yyyy-MM-dd') as start_date,
          FORMAT(sp.end_date, 'yyyy-MM-dd') as end_date,
          sp.status, sp.no_of_visits, sp.visits_allowed, sp.invoice_no,
          si.id AS invoice_id,
          FORMAT(sp.invoice_date, 'yyyy-MM-dd') as invoice_date,
          CASE
            WHEN sp.end_date IS NOT NULL
              AND sp.end_date <= DATEADD(DAY, 30, CAST(GETDATE() AS DATE))
              AND sp.status NOT IN ('Closed', 'Cancelled')
            THEN 1 ELSE 0
          END AS renewal_due
        FROM service_pms sp
        LEFT JOIN businesspartners bp ON bp.id = sp.customer_id
        OUTER APPLY (
            SELECT TOP 1 id
            FROM sales_invoice
            WHERE invoice_no = sp.invoice_no
        ) si
        WHERE 1 = 1
      `;

      if (startDate && endDate) {
        query += ` AND sp.pms_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND sp.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND sp.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      } else if (customer_name) {
        query += ` AND sp.customer_name LIKE @customer_name`;
        request.input('customer_name', sql.NVarChar, `%${customer_name}%`);
      }
      if (branch_location) {
        query += ` AND sp.branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }

      query += ` ORDER BY sp.pms_date DESC, sp.id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServicePMSReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServicePMSVisitReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location, engineer_id, visit_status } = req.body;

      // Visit status is derived, not stored: a visit with an actual_date is
      // Completed; one still due is Pending once its planned_date has passed,
      // otherwise it's Planned. Filtering re-applies the same CASE in the
      // WHERE clause since the derived value isn't a real column.
      const visitStatusCase = `
          CASE
            WHEN pvd.actual_date IS NOT NULL THEN 'Completed'
            WHEN pvd.planned_date IS NOT NULL AND pvd.planned_date < CAST(GETDATE() AS DATE) THEN 'Pending'
            WHEN pvd.planned_date IS NOT NULL THEN 'Planned'
            ELSE ''
          END`;

      let query = `
SELECT
    sp.id,
    sp.pms_no,
    FORMAT(sp.pms_date, 'yyyy-MM-dd') AS pms_date,
    sp.customer_id,
    sp.customer_name,
    bp.code AS customer_code,
    sp.branch_location,
    sp.status,
    FORMAT(sp.start_date, 'yyyy-MM-dd') AS start_date,
    FORMAT(sp.end_date, 'yyyy-MM-dd') AS end_date,
    sp.visits_allowed,
    pvd.id AS visit_id,
    FORMAT(pvd.planned_date, 'yyyy-MM-dd') AS planned_date,
    FORMAT(pvd.actual_date, 'yyyy-MM-dd') AS actual_date,
    pvd.engineer_name,
     CASE
            WHEN pvd.actual_date IS NOT NULL THEN 'Completed'
            WHEN pvd.planned_date IS NOT NULL AND pvd.planned_date < CAST(GETDATE() AS DATE) THEN 'Pending'
            WHEN pvd.planned_date IS NOT NULL THEN 'Planned'
            ELSE ''
          END AS visit_status,
    pvd.remarks
FROM pms_visit_details pvd
INNER JOIN service_pms sp     ON sp.id = pvd.pms_id
LEFT JOIN businesspartners bp ON bp.id = sp.customer_id
WHERE 1 = 1
      `;

      if (startDate && endDate) {
        query += ` AND pvd.planned_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND sp.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND sp.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND sp.branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (engineer_id) {
        query += ` AND pvd.engineer_id = @engineer_id`;
        request.input('engineer_id', sql.Int, engineer_id);
      }
      if (visit_status && visit_status !== 'All') {
        query += ` AND ${visitStatusCase} = @visit_status`;
        request.input('visit_status', sql.NVarChar, visit_status);
      }

      query += ` ORDER BY sp.pms_date DESC, sp.id DESC, pvd.id ASC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServicePMSVisitReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceAMCReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_name, branch_location } = req.body;

      let query = `
        SELECT
          sa.id, sa.amc_no, sa.customer_id, sa.customer_name, bp.code AS customer_code,
          FORMAT(sa.amc_date, 'yyyy-MM-dd') as amc_date,
          sa.branch_location,
          FORMAT(sa.start_date, 'yyyy-MM-dd') as start_date,
          FORMAT(sa.end_date, 'yyyy-MM-dd') as end_date,
          sa.status, sa.no_of_visits, sa.visits_allowed, sa.total_contract_amount,
          sa.invoice_no, FORMAT(sa.invoice_date, 'yyyy-MM-dd') as invoice_date,
          CASE
            WHEN sa.end_date IS NOT NULL
              AND sa.end_date <= DATEADD(DAY, 30, CAST(GETDATE() AS DATE))
              AND sa.status NOT IN ('Closed', 'Cancelled')
            THEN 1 ELSE 0
          END AS renewal_due
        FROM service_amc sa
        LEFT JOIN businesspartners bp ON bp.id = sa.customer_id
        WHERE 1 = 1
      `;

      if (startDate && endDate) {
        query += ` AND sa.amc_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND sa.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_name) {
        query += ` AND sa.customer_name LIKE @customer_name`;
        request.input('customer_name', sql.NVarChar, `%${customer_name}%`);
      }
      if (branch_location) {
        query += ` AND sa.branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }

      query += ` ORDER BY sa.amc_date DESC, sa.id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServiceAMCReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceAMCItemWiseReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location, item_no } = req.body;

      let query = `
        SELECT
          sa.id, sa.amc_no, FORMAT(sa.amc_date, 'yyyy-MM-dd') as amc_date,
          sa.customer_id, sa.customer_name, bp.code AS customer_code,
          sa.branch_location, sa.status,
          FORMAT(sa.start_date, 'yyyy-MM-dd') as start_date,
          FORMAT(sa.end_date, 'yyyy-MM-dd') as end_date,
          sai.item_id, sai.item_no, COALESCE(itm.name, sai.item_name) AS item_name,
          uom.name AS uom_name, sai.qty,
          FORMAT(sai.motor_warranty_period_start_date, 'yyyy-MM-dd') as motor_warranty_start_date,
          FORMAT(sai.motor_warranty_period_end_date, 'yyyy-MM-dd') as motor_warranty_end_date,
          FORMAT(sai.other_parts_warranty_period_start_date, 'yyyy-MM-dd') as other_parts_warranty_start_date,
          FORMAT(sai.other_parts_warranty_period_end_date, 'yyyy-MM-dd') as other_parts_warranty_end_date,
          sai.remarks
        FROM service_amc_items sai
        INNER JOIN service_amc sa ON sa.id = sai.amc_id
        LEFT JOIN businesspartners bp ON bp.id = sa.customer_id
        LEFT JOIN items itm ON itm.id = sai.item_id
        LEFT JOIN uom_groups uom ON uom.id = sai.uom
        WHERE (sai.is_deleted = 0 OR sai.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND sa.amc_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND sa.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND sa.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND sa.branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (item_no) {
        query += ` AND sai.item_no = @item_no`;
        request.input('item_no', sql.NVarChar, item_no);
      }

      query += ` ORDER BY sa.amc_date DESC, sa.id DESC, sai.id ASC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServiceAMCItemWiseReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceAMCInstallmentWiseReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, payment_status, customer_id, branch_location } = req.body;

      let query = `
        SELECT
          sa.id, sa.amc_no, FORMAT(sa.amc_date, 'yyyy-MM-dd') as amc_date,
          sa.customer_id, sa.customer_name, bp.code AS customer_code,
          sa.branch_location, sa.status AS amc_status,
          sa.no_of_installments, sa.total_contract_amount,
          ai.id AS installment_id, ai.s_no,
          FORMAT(ai.installment_date, 'yyyy-MM-dd') as installment_date,
          FORMAT(ai.payment_date, 'yyyy-MM-dd') as payment_date,
          ai.amount_to_be_paid, ai.amount_paid,
          (ISNULL(ai.amount_to_be_paid, 0) - ISNULL(ai.amount_paid, 0)) AS balance_amount,
          ai.payment_status, ai.incoming_payment_id, ip.incoming_no AS incoming_payment_no
        FROM service_amc_installments ai
        INNER JOIN service_amc sa ON sa.id = ai.amc_id
        LEFT JOIN businesspartners bp ON bp.id = sa.customer_id
        LEFT JOIN incoming_payments ip ON ip.id = ai.incoming_payment_id
        WHERE (ai.is_deleted = 0 OR ai.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND ai.installment_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (payment_status && payment_status !== 'All') {
        query += ` AND ai.payment_status = @payment_status`;
        request.input('payment_status', sql.NVarChar, payment_status);
      }
      if (customer_id) {
        query += ` AND sa.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND sa.branch_location LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }

      query += ` ORDER BY ai.installment_date DESC, sa.id DESC, ai.s_no ASC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServiceAMCInstallmentWiseReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getServiceInvoiceReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_name, branch_location } = req.body;

      let query = `
     SELECT
    si.id, si.service_invoice_no,
    FORMAT(si.invoice_date, 'yyyy-MM-dd') as invoice_date,
    FORMAT(si.due_date, 'yyyy-MM-dd') as due_date,
    si.customer_name,
    CASE 
        WHEN br.branch_name = 'EFS' THEN 'ENERGY FITNESS AND SPORTS'
        ELSE 'TRINETHRAN ENTERPRISES'
    END AS branch_location,
    si.status,
    si.amc_no, si.contract_id, si.contract_status, si.sales_invoice_no,
    si.amount, si.tax_amount, si.total
FROM service_invoice si
LEFT JOIN branch br ON br.id = si.branch_id
WHERE 1 = 1
      `;

      if (startDate && endDate) {
        query += ` AND si.invoice_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND si.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_name) {
        query += ` AND si.customer_name LIKE @customer_name`;
        request.input('customer_name', sql.NVarChar, `%${customer_name}%`);
      }
      if (branch_location) {
        query += ` AND br.branch_name LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }

      query += ` ORDER BY si.invoice_date DESC, si.id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getServiceInvoiceReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getInstallationRequestReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location } = req.body;

      let query = `
SELECT
    ir.id,
    ir.request_no,
    FORMAT(ir.request_date, 'yyyy-MM-dd') AS request_date,
    ir.customer_id,
    ir.customer_name,
    bp.code AS customer_code,
    CASE br.branch_name
        WHEN 'TE'  THEN 'TRINETHRAN ENTERPRISES'
        WHEN 'EFS' THEN 'ENERGY FITNESS AND SPORTS'
        ELSE br.branch_name
    END AS branch_location,
    ir.status,
    ir.priority,
    FORMAT(ir.required_installation_date, 'yyyy-MM-dd') AS required_installation_date,
    COALESCE(ir.sales_order_id, soi.order_id) AS sales_order_id,
    ir.sales_order_no,
    e.first_name AS sales_employee_name,
    ir.invoice_no,
    si.id AS invoice_id,
    eng.engineer_names AS service_engineer,
    tl.team_lead_names AS team_lead
FROM installation_request ir
LEFT JOIN branch br           ON br.id = ir.branch_id
LEFT JOIN businesspartners bp ON bp.id = ir.customer_id
OUTER APPLY (
    SELECT TOP 1 id, sales_emp_id
    FROM sales_invoice
    WHERE invoice_no = ir.invoice_no
) si
LEFT JOIN employee e ON e.id = si.sales_emp_id
OUTER APPLY (
    SELECT TOP 1 order_id
    FROM sales_invoice_items
    WHERE invoice_id = si.id AND order_id IS NOT NULL
) soi
LEFT JOIN (
    SELECT installation_request_id, STRING_AGG(emp_name, ', ') AS engineer_names
    FROM (
        SELECT DISTINCT installation_request_id, emp_name
        FROM installation_request_assigned_engineer
        WHERE (is_deleted = 0 OR is_deleted IS NULL) AND emp_name IS NOT NULL
    ) e2
    GROUP BY installation_request_id
) eng ON eng.installation_request_id = ir.id
LEFT JOIN (
    SELECT installation_request_id, STRING_AGG(team_lead, ', ') AS team_lead_names
    FROM (
        SELECT DISTINCT installation_request_id, team_lead
        FROM installation_request_assigned_engineer
        WHERE (is_deleted = 0 OR is_deleted IS NULL) AND team_lead IS NOT NULL
    ) t
    GROUP BY installation_request_id
) tl ON tl.installation_request_id = ir.id
WHERE (ir.is_deleted = 0 OR ir.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND ir.request_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND ir.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND ir.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND br.branch_name LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }

      query += ` ORDER BY ir.request_date DESC, ir.id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getInstallationRequestReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getInstallationRequestItemsReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location, item_no, sales_emp_id } = req.body;

      let query = `
SELECT
    ir.id,
    ir.request_no,
    FORMAT(ir.request_date, 'yyyy-MM-dd') AS request_date,
    ir.customer_id,
    ir.customer_name,
    bp.code AS customer_code,
    CASE br.branch_name
        WHEN 'TE'  THEN 'TRINETHRAN ENTERPRISES'
        WHEN 'EFS' THEN 'ENERGY FITNESS AND SPORTS'
        ELSE br.branch_name
    END AS branch_location,
    ir.status,
    ir.priority,
    ir.sales_employee_id,
    (select first_name from employee where id=ir.sales_employee_id) AS sales_employee_name,
    iri.item_id,
    iri.item_no,
    COALESCE(itm.name, iri.description) AS item_name,
    uom.name AS uom_name,
    iri.so_qty,
    iri.invoice_qty,
    (ISNULL(iri.so_qty, 0) - ISNULL(iri.invoice_qty, 0)) AS pending_qty,
    iri.motor_warranty,
    FORMAT(iri.motor_warranty_period_start_date, 'yyyy-MM-dd') AS motor_warranty_start_date,
    FORMAT(iri.motor_warranty_period_end_date, 'yyyy-MM-dd') AS motor_warranty_end_date,
    iri.other_parts_warranty,
    FORMAT(iri.other_parts_warranty_period_start_date, 'yyyy-MM-dd') AS other_parts_warranty_start_date,
    FORMAT(iri.other_parts_warranty_period_end_date, 'yyyy-MM-dd') AS other_parts_warranty_end_date,
    iri.remarks
FROM installation_request_items iri
INNER JOIN installation_request ir   ON ir.id = iri.install_req_id
LEFT JOIN branch br                  ON br.id = ir.branch_id
LEFT JOIN businesspartners bp        ON bp.id = ir.customer_id
LEFT JOIN items itm                  ON itm.id = iri.item_id
LEFT JOIN uom_groups uom             ON uom.id = iri.uom_code
WHERE (ir.is_deleted = 0 OR ir.is_deleted IS NULL)
  AND (iri.is_deleted = 0 OR iri.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND ir.request_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND ir.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND ir.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND br.branch_name LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (item_no) {
        query += ` AND iri.item_no = @item_no`;
        request.input('item_no', sql.NVarChar, item_no);
      }
      if (sales_emp_id) {
        query += ` AND ir.sales_employee_id = @sales_emp_id`;
        request.input('sales_emp_id', sql.Int, sales_emp_id);
      }

      query += ` ORDER BY ir.request_date DESC, ir.id DESC, iri.id ASC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getInstallationRequestItemsReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getInstallationCompletionItemsReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location, item_no, installation_request_num } = req.body;

      let query = `
SELECT
    ic.id,
    ic.completion_num,
    FORMAT(ic.completion_date, 'yyyy-MM-dd') AS completion_date,
    ic.customer_id,
    ic.customer_name,
    bp.code AS customer_code,
     CASE br.branch_name
        WHEN 'TE'  THEN 'TRINETHRAN ENTERPRISES'
        WHEN 'EFS' THEN 'ENERGY FITNESS AND SPORTS'
        ELSE br.branch_name
    END AS branch_location,
    ic.status,
    ic.installation_request_num,
    ir.id AS installation_request_id,
    eng.engineer_names AS engineer_name,
    tl.team_lead_names AS team_lead_name,
    FORMAT(ic.installation_start_date, 'yyyy-MM-dd') AS installation_start_date,
    FORMAT(ic.installation_end_date, 'yyyy-MM-dd') AS installation_end_date,
    ici.item_id,
    ici.item_no,
    COALESCE(itm.name, ici.description) AS item_name,
    uom.name AS uom_name,
    ici.so_qty,
    ici.invoice_qty,
    (ISNULL(ici.installed_qty, 0) - ISNULL(iss.open_issue_qty, 0)) AS installed_qty,
    ISNULL(iss.open_issue_qty, 0) AS pending_qty,
    iri.motor_warranty,
    FORMAT(iri.motor_warranty_period_start_date, 'yyyy-MM-dd') AS motor_warranty_start_date,
    FORMAT(iri.motor_warranty_period_end_date, 'yyyy-MM-dd') AS motor_warranty_end_date,
    iri.other_parts_warranty,
    FORMAT(iri.other_parts_warranty_period_start_date, 'yyyy-MM-dd') AS other_parts_warranty_start_date,
    FORMAT(iri.other_parts_warranty_period_end_date, 'yyyy-MM-dd') AS other_parts_warranty_end_date,
    ici.remarks
FROM installation_completion_items ici
INNER JOIN installation_completion ic        ON ic.id = ici.installation_completion_id
LEFT JOIN branch br                          ON br.id = ic.branch_id
LEFT JOIN businesspartners bp                ON bp.id = ic.customer_id
LEFT JOIN items itm                          ON itm.id = ici.item_id
LEFT JOIN uom_groups uom                     ON uom.id = ici.uom_code
LEFT JOIN installation_request_items iri     ON iri.id = ici.base_line_id
LEFT JOIN installation_request ir            ON ir.request_no = ic.installation_request_num
OUTER APPLY (
    SELECT SUM(ISNULL(pi.issue_qty, 0)) AS open_issue_qty
    FROM installation_completion_issue pi
    WHERE pi.completion_id = ic.id
      AND pi.item_id = ici.item_id
      AND pi.issue_status = 0
      AND (pi.is_deleted = 0 OR pi.is_deleted IS NULL)
) iss
LEFT JOIN (
    SELECT installation_completion_id, STRING_AGG(emp_name, ', ') AS engineer_names
    FROM (
        SELECT DISTINCT installation_completion_id, emp_name
        FROM installation_completion_assigned_engineer
        WHERE (is_deleted = 0 OR is_deleted IS NULL) AND emp_name IS NOT NULL
    ) e2
    GROUP BY installation_completion_id
) eng ON eng.installation_completion_id = ic.id
LEFT JOIN (
    SELECT installation_completion_id, STRING_AGG(team_lead, ', ') AS team_lead_names
    FROM (
        SELECT DISTINCT installation_completion_id, team_lead
        FROM installation_completion_assigned_engineer
        WHERE (is_deleted = 0 OR is_deleted IS NULL) AND team_lead IS NOT NULL
    ) t
    GROUP BY installation_completion_id
) tl ON tl.installation_completion_id = ic.id
WHERE (ic.is_deleted = 0 OR ic.is_deleted IS NULL)
  AND (ici.is_deleted = 0 OR ici.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND ic.completion_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND ic.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND ic.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND br.branch_name LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (item_no) {
        query += ` AND ici.item_no = @item_no`;
        request.input('item_no', sql.NVarChar, item_no);
      }
      if (installation_request_num) {
        query += ` AND ic.installation_request_num = @installation_request_num`;
        request.input('installation_request_num', sql.NVarChar, installation_request_num);
      }

      query += ` ORDER BY ic.completion_date DESC, ic.id DESC, ici.id ASC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getInstallationCompletionItemsReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getInstallationCompletionReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location, installation_request_num } = req.body;

      let query = `
        SELECT
          ic.id, ic.completion_num,
          FORMAT(ic.completion_date, 'yyyy-MM-dd') as completion_date,
          ic.customer_id,
          ic.customer_name,
          bp.code AS customer_code,
          CASE br.branch_name
            WHEN 'TE' THEN 'TRINETHRAN ENTERPRISES'
            WHEN 'EFS' THEN 'ENERGY FITNESS AND SPORTS'
            ELSE br.branch_name
          END AS branch_location,
          ic.status,
          ic.installation_request_num,
          ir.id AS installation_request_id,
          eng.engineer_names AS engineer_name,
          tl.team_lead_names AS team_lead_name,
          FORMAT(ic.installation_start_date, 'yyyy-MM-dd') as installation_start_date,
          FORMAT(ic.installation_end_date, 'yyyy-MM-dd') as installation_end_date
        FROM installation_completion ic
        LEFT JOIN branch br ON br.id = ic.branch_id
        LEFT JOIN businesspartners bp ON bp.id = ic.customer_id
        LEFT JOIN installation_request ir ON ir.request_no = ic.installation_request_num
        LEFT JOIN (
            SELECT installation_completion_id, STRING_AGG(emp_name, ', ') AS engineer_names
            FROM (
                SELECT DISTINCT installation_completion_id, emp_name
                FROM installation_completion_assigned_engineer
                WHERE (is_deleted = 0 OR is_deleted IS NULL) AND emp_name IS NOT NULL
            ) e2
            GROUP BY installation_completion_id
        ) eng ON eng.installation_completion_id = ic.id
        LEFT JOIN (
            SELECT installation_completion_id, STRING_AGG(team_lead, ', ') AS team_lead_names
            FROM (
                SELECT DISTINCT installation_completion_id, team_lead
                FROM installation_completion_assigned_engineer
                WHERE (is_deleted = 0 OR is_deleted IS NULL) AND team_lead IS NOT NULL
            ) t
            GROUP BY installation_completion_id
        ) tl ON tl.installation_completion_id = ic.id
        WHERE (ic.is_deleted = 0 OR ic.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND ic.completion_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND ic.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND ic.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND br.branch_name LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (installation_request_num) {
        query += ` AND ic.installation_request_num = @installation_request_num`;
        request.input('installation_request_num', sql.NVarChar, installation_request_num);
      }

      query += ` ORDER BY ic.completion_date DESC, ic.id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getInstallationCompletionReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSpareRequestReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, service_call_no } = req.body;

      let query = `
        SELECT
          id, spare_request_no,
          FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
          customer_name, branch_location, status,
          service_call_no, job_card_no, request_type, request_priority
        FROM spare_request
        WHERE (is_deleted = 0 OR is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND spare_request_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (service_call_no) {
        query += ` AND service_call_no = @service_call_no`;
        request.input('service_call_no', sql.NVarChar, service_call_no);
      }

      query += ` ORDER BY spare_request_date DESC, id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getSpareRequestReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSpareInvoiceDeliveryReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, delivery_status } = req.body;

      let query = `
        SELECT
          si.id, si.invoice_no,
          FORMAT(si.invoice_date, 'yyyy-MM-dd') as invoice_date,
          si.name as customer_name, br.branch_name as branch_location,
          si.status, si.total, si.service_call_no,
          sd.delivery_no,
          FORMAT(sd.delivery_date, 'yyyy-MM-dd') as delivery_date,
          sd.status as delivery_status
        FROM spare_invoice si
        LEFT JOIN branch br ON br.id = si.branch_id
        LEFT JOIN spare_delivery sd ON sd.id = si.spare_delivery_id
        WHERE 1 = 1
      `;

      if (startDate && endDate) {
        query += ` AND si.invoice_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND si.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND si.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (delivery_status && delivery_status !== 'All') {
        query += ` AND sd.status = @delivery_status`;
        request.input('delivery_status', sql.NVarChar, delivery_status);
      }

      query += ` ORDER BY si.invoice_date DESC, si.id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getSpareInvoiceDeliveryReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSpareInvoiceDocumentReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location } = req.body;

      let query = `
        SELECT
          si.id, si.invoice_no,
          FORMAT(si.invoice_date, 'yyyy-MM-dd') as invoice_date,
          FORMAT(si.due_date, 'yyyy-MM-dd') as due_date,
          si.customer_id, si.name AS customer_name, bp.code AS customer_code,
          br.branch_name AS branch_location, si.status, si.service_call_no,
          si.sub_total, si.discount, si.tax, si.round_off, si.total,
          si.paid_amount, si.balance_amount,
          (select first_name from employee where id = si.sales_emp_id) AS sales_employee_name,
          si.remarks
        FROM spare_invoice si
        LEFT JOIN branch br ON br.id = si.branch_id
        LEFT JOIN businesspartners bp ON bp.id = si.customer_id
        WHERE 1 = 1
      `;

      if (startDate && endDate) {
        query += ` AND si.invoice_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND si.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND si.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND br.branch_name LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }

      query += ` ORDER BY si.invoice_date DESC, si.id DESC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getSpareInvoiceDocumentReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getSpareInvoiceItemWiseReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const request = pool.request();

      const { startDate, endDate, status, customer_id, branch_location, item_no } = req.body;

      let query = `
        SELECT
          si.id, si.invoice_no, FORMAT(si.invoice_date, 'yyyy-MM-dd') as invoice_date,
          si.customer_id, si.name AS customer_name, bp.code AS customer_code,
          br.branch_name AS branch_location, si.status, si.service_call_no,
          sii.item_id, sii.item_no, COALESCE(itm.name, sii.item_name) AS item_name,
          uom.name AS uom_name, sii.quantity, sii.unit_price, sii.discount,
          sii.discount_amount, sii.tax_rate, sii.tax_amount, sii.total,
          CASE sii.warranty_type
            WHEN '1' THEN 'In Warranty'
            WHEN '2' THEN 'Out Warranty'
            ELSE ''
          END AS warranty_type,
          sii.remarks
        FROM spare_invoice_items sii
        INNER JOIN spare_invoice si ON si.id = sii.invoice_id
        LEFT JOIN branch br ON br.id = si.branch_id
        LEFT JOIN businesspartners bp ON bp.id = si.customer_id
        LEFT JOIN items itm ON itm.id = sii.item_id
        LEFT JOIN uom_groups uom ON uom.id = sii.uom_code
        WHERE (sii.is_deleted = 0 OR sii.is_deleted IS NULL)
      `;

      if (startDate && endDate) {
        query += ` AND si.invoice_date BETWEEN @startDate AND @endDate`;
        request.input('startDate', sql.Date, startDate);
        request.input('endDate', sql.Date, endDate);
      }
      if (status && status !== 'All') {
        query += ` AND si.status = @status`;
        request.input('status', sql.NVarChar, status);
      }
      if (customer_id) {
        query += ` AND si.customer_id = @customer_id`;
        request.input('customer_id', sql.Int, customer_id);
      }
      if (branch_location) {
        query += ` AND br.branch_name LIKE @branch_location`;
        request.input('branch_location', sql.NVarChar, `%${branch_location}%`);
      }
      if (item_no) {
        query += ` AND sii.item_no = @item_no`;
        request.input('item_no', sql.NVarChar, item_no);
      }

      query += ` ORDER BY si.invoice_date DESC, si.id DESC, sii.id ASC`;

      const result = await request.query(query);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    console.error('Error in getSpareInvoiceItemWiseReport:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getItemWiseSalesReportData = async (req) => {
  const fromDate = req.body.fromDate || req.body.startDate;
  const toDate = req.body.toDate || req.body.endDate;
  const itemId = req.body.item_id;
  const itemNo = req.body.item_no;
  const itemGroupId = req.body.item_group_id;

  return await Stocks.getItemWiseSalesReport(
    { fromDate, toDate, itemId, itemNo, itemGroupId },
    req
  );
};

const getItemWiseSalesReport = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = await getItemWiseSalesReportData(req);
      res.status(200).json({
        status: 'success',
        data
      });
    });
  } catch (error) {
    console.error('Error in getItemWiseSalesReport:', error);
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

module.exports = {
  getInvAuditReport,
  getPurhcaseOrderReport,
  getSalesOrderReport,
  getDropdownData,
  serialnoTranscationReport,
  batchnoTranscationReport,
  relationshipMapPurchase,
  relationshipMapSales,
  getBalanceSheet,
  getTrialBalance,
  getProfitLossStatement,
  getFleetHistoryReport,
  getVehicleEquipmentReport,
  getPurchaseInvoiceReport,
  getPurchaseInvoiceDetailedReport,
  getVehicleJobcardReport,
  getJobCostingReport,
  getBankTransferReport,
  getLPOYearlySummary,
  getLPOMonthlySummary,
  getLPODailySummary,
  getLPODetails,
  getFuelSummaryReports,
  getSparepartsUsage,
  getClosingStockReport,
  getStockLedgerReport,
  getMaterialPendingReport,
  getVehicleExpenseReports,
  getVehicleHistoryReport,
  getVehicleHistoryReportNew,
  getJobcardDetailsReport,
  getPOReturnReport,
  getdailywoItemReport,
  getwodaily,
  getmaterialconsolidated,
  getSaleEnquiryMonthlySummary,
  getSaleEnquiryMonthlyYearlySummary,
  jobworkconsumptionreport,
  jobworkoutstandingreport,
  getGeneralLedgerReport,
  getCustomerReceviableAging,
  getSupplierReceviableAging,
  getSupplierAging,
  getSalesRegisterReport,
  getPurchaseRegisterReport,
  getStockMovementReport,
  getSalesEnquiryMonthlyReport,
  getSalesQuotationReport,
  getStocksInOutReport,
  getEmployeeSalesReport,
  getSupplierMovingReport,
  getExecutivestockReport,
  getSalesOrderRegisterReport,
  getStockMovementReports,
  getClosedEnquiryCalls,
  getShowroomSourceWiseCombined,
  getCustomerAging,
  getIncomingPaymentsReport,
  getOutgoingPaymentsReport,
  getExpenditure,
  getExpenditure_branchwise,
  getLowStockAlertReport,
  getSalesOrderQtyReport,
  getGrossProfitReport,
  getEmployeeWiseConsolidateReport,
  getEmployeeMonthlySalesReport,
  getSalesEnquiryBranchReport,
  getSalesQuotationBranchReport,
  getSalesOrderBranchReport,
  getSalesOrderConsolidateReport,
  getSalesInvoiceBranchReport,
  getSalesCreditBranchReport,
  getPurchaseCreditReport,
  getPurchaseConsolidateReport,
  getExpenditureConsolidate,
  getExpenditureConsolidateBranchwise,
  getServiceCallReport,
  getServiceCallCSRDocumentReport,
  getServiceCallCSREngineerReport,
  getServicePMSReport,
  getServicePMSVisitReport,
  getServiceAMCReport,
  getServiceAMCItemWiseReport,
  getServiceAMCInstallmentWiseReport,
  getServiceInvoiceReport,
  getInstallationRequestReport,
  getInstallationRequestItemsReport,
  getInstallationCompletionReport,
  getInstallationCompletionItemsReport,
  getSpareRequestReport,
  getSpareInvoiceDeliveryReport,
  getSpareInvoiceDocumentReport,
  getSpareInvoiceItemWiseReport,
  getClosingStockBranchReport,
  getStocksInOutBranchReport,
  getEmployeeMonthlySalesReportData,
  getItemWiseSalesReport,
  getItemWiseSalesReportData,
};

