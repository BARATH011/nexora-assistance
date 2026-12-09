
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const { verifyToken } = require('../middleware/authJwt');
const User = require('../models/User');
const SalesOrder = require('../models/SalesOrder');
const ApprovalStageSetup = require('../models/ApprovalStageSetup');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const SalesEnquiry = require('../models/SalesEnquiry');
const SalesQuotation = require('../models/SalesQuotation');
const SalesDelivery = require('../models/SalesDelivery');
const SalesReturnRequest = require('../models/SalesReturnRequest');
const SalesInvoice = require('../models/SalesInvoice');
const SalesCredit = require('../models/SalesCredit');
const PurchaseIndent = require('../models/PurchaseIndent');
const PurchaseEnquiry = require('../models/PurchaseEnquiry');
const PurchaseQuotation = require('../models/PurchaseQuotation');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const PurchaseCreditmemo = require('../models/PurchaseCreditmemo');
const PurchaseReturn = require('../models/PurchaseReturn');
const Message = require('../models/Message');



// Get all approval stages
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const messages = await Message.getAll(req);
            if (messages) {
                for (let index = 0; index < messages.length; index++) {
                    const element = messages[index];
                    const initiator = await User.getById(element.created_by, req);
                    element.initiator = initiator.name;
                }
            }
            res.status(200).json({ status: 'success', data: messages });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Get approval stage by ID
const openMessage = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const msgId = req.params.id;
            await Message.markAsRead(msgId, req)
            const message = await Message.getById(msgId, req);
            if (!message) {
                return res.status(404).json({ status: 'error', message: 'Message not found' });
            }
           const document_type = message.document_type
           let document_ids1 =  message.document_ids;
           console.log("document_ids1:",document_ids1)
           let  documents;
           if(document_ids1 != null)
           {
            const document_ids =  document_ids1.split(",");
             if (document_type == "Sales Enquiry") {
                    documents = await SalesEnquiry.getByMultipleIds(document_ids, req);
                
                }
                else if (document_type == "Sales Quotation") {
                    documents = await SalesQuotation.getByMultipleIds(document_ids, req);
                  
                }
                else if (document_type == "Sales Orders") {
                    documents = await SalesOrder.getByMultipleIds(document_ids, req);
                   
                }
                else if (document_type == "Sales Delivery") {
                    documents = await SalesDelivery.getByMultipleIds(document_ids, req);
                  
                }
                else if (document_type == "Return Request") {
                    documents = await SalesReturnRequest.getByMultipleIds(document_ids, req);
                    
                }
                else if (document_type == "Sales Invoice") {
                    documents = await SalesInvoice.getByMultipleIds(document_ids, req);
                    
                }
                else if (document_type == "Sales Credit Memo") {
                    documents = await SalesCredit.getByMultipleIds(document_ids, req);
                    
                }
                else if (document_type == "Purchase Indent") {
                    documents = await PurchaseIndent.getByMultipleIds(document_ids, req);
                   
                }
                else if (document_type == "Purchase Enquiry") {
                    documents = await PurchaseEnquiry.getByMultipleIds(document_ids, req);
                    
                }
                else if (document_type == "Purchase Quotation") {
                    documents = await PurchaseQuotation.getByMultipleIds(document_ids, req);
                  
                }
                else if (document_type == "Purchase Orders") {
                    documents = await PurchaseOrder.getByMultipleIds(document_ids, req);
                    
                }
                else if (document_type == "Purchase Receipt PO") {
                    documents = await PurchaseReceipt.getByMultipleIds(document_ids, req);
                   
                }
                else if (document_type == "Purchase Invoice") {
                    documents = await PurchaseInvoice.getByMultipleIds(document_ids, req);
                   
                }
                else if (document_type == "Purchase Credit Memo") {
                    documents = await PurchaseCreditmemo.getByMultipleIds(document_ids, req);
                    
                }
                else if (document_type == "Purchase Return") {
                    documents = await PurchaseReturn.getByMultipleIds(document_ids, req);
                    
                }
            }
            message.documents = documents;

            if(message.sender_type=="User")
            {
                const from = await User.getById(message.from_id, req);
                if (from) {
                    message.from_user_name = from.name;
                }
            }
            else 
            {
                message.from_user_name = "System";
            }

        
            res.status(200).json({ status: 'success', data: message });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const stageId = req.params.id;
            const stage = await Message.getById(stageId, req);
            if (!stage) {
                return res.status(404).json({ status: 'error', message: 'Message not found' });
            }

            // const authorizers = await ApprovalStageAuthorizer.getByStageId(stageId);
            // for (let index = 0; index < authorizers.length; index++) {
            //     const element = authorizers[index];
            //     element.authorizer = await User.getById(element.authorizer_id);
            // }
            // stage.items = authorizers;

            res.status(200).json({ status: 'success', data: stage });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Add new approval stage
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const id = await Message.insert(data, req);


            const stages = await Message.getAll(req);
            res.status(201).json({ status: 'success', message: 'Approval stage created successfully', data: stages });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Update approval stage
const updateStatus = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const inboxId = req.params.id;
            const data = req.body;
            const userId = req.user.id;
            // data.updated_by = userId;
            let doc_status = "";
            if (data.status == "Approved") {
                doc_status = "Open";
            }
            else {
                doc_status = data.status;
            }
            const result = await Message.updateStatus({ id: inboxId, ...data }, userId, req);
           // const messages = await Message.getById(inboxId);
            


            const messages = await Message.getAll(req);
            res.status(200).json({ status: 'success', message: 'Messages updated successfully', data: messages });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Delete approval stage
const deleteById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const stageId = req.params.id;
            const result = await Message.deleteById(stageId, req);
            res.status(200).json({ status: 'success', message: 'Approval stage deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Get approval stages for dropdowns
const getAllDropDown = async (req, res) => {
    try {
        const stages = await Message.getAllDropDown(req);
        res.status(200).json({ status: 'success', data: stages });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};


const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const userId = req.user.id;
            const messages = await Message.search(dataFilter, userId, req);

            const records = messages?.records || [];

             // Step 2: Collect unique from_id values
             const fromIds = [...new Set(records.map(record => record.from_id).filter(id => id !== null))];

             // Step 3: Fetch users in bulk
             let users = [];
             if (fromIds.length > 0) {
                 users = await User.getByIds(fromIds, req); // Assumes getByIds is implemented
             }
 
             // Step 4: Create a map of user data
             const userMap = new Map();
             users.forEach(user => {
                 userMap.set(user.id, user.name);
             });
 
             // Step 5: Assign user names to messages
             records.forEach(record => {
                 if (record.sender_type === "User") {
                     record.from_user_name = userMap.get(record.from_id) || "Unknown User";
                 } else {
                     record.from_user_name = "System";
                 }
             });

            // for (let index = 0; index < records.length; index++) {
            //     const element = records[index];
            //     let documents = {};
                
            //     if(element.sender_type=="User")
            //     {
            //         const from = await User.getById(element.from_id);
            //         if (from) {
            //             element.from_user_name = from.name;
            //         }
            //     }
            //     else 
            //     {
            //         element.from_user_name = "System";
            //     }


            // }
          //  console.log("Message:", messages)
            res.status(200).json({ status: 'success', data: messages });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}

function arrayToStringWithLineBreaks(arr) {
    if (!Array.isArray(arr)) {
        throw new TypeError('The input must be an array.');
    }
    return arr.join('<br>');
}

module.exports = {
    getAll,
    getById,
    addNew,
    updateStatus,
    deleteById,
    getAllDropDown,
    search,
    openMessage
};
