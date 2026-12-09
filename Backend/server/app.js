const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
var bodyParser = require('body-parser');
const { setupSchedules } = require('./controllers/schedule.controller');
const setDatabase = require('./middleware/setDatabase');
const app = express();
try {
  const compression = require('compression');
  app.use(compression());
} catch (e) {
  // compression optional
}
const baseApi = process.env.API_BASE || "/api";
const session = require('express-session');
const SalesEnquiryNotificationScheduler = require('./models/salesEnquiryNotifications');


app.use(session({
  secret: 'your_secret_key', // Change to a secure, random key
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to `true` if using HTTPS
}));


//const userRouter = require('./routes/userRoutes');
//console.log("express.json() : ", express.json())
// To parse auto. the data from the frontend
//app.use(express.json());
app.use(cors({
  origin: true, // or specify your Angular URL, e.g., "http://localhost:4200"
  exposedHeaders: ['x-database'], // Allow client to read this header
  allowedHeaders: ['x-database', 'x-chatbot-connection-id', 'Content-Type', 'Authorization'], // Allow this header in requests
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  preflightContinue: false,
  maxAge: 86400 // Cache preflight responses for 24 hours
}));

// Fast latency ping endpoint (served right after CORS, bypasses body-parser, console logging, and DB)
app.get(['/api/ping', '/ping', `${baseApi}/ping`], (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.status(204).end();
});
// app.use(express.json());
// app.use(bodyParser.json({ limit: '200mb' }));
// app.use(bodyParser.urlencoded({ extended: true }));
// app.use(bodyParser.json());
app.use(bodyParser.json({ limit: '200mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '200mb' }));
//app.use(cors());
//app.use('/api', userRouter);
//app.use(setDatabase); 


app.use((req, res, next) => {
  console.log('Received X-Database:', req.url); // Debugging
  next();
});


/********************* CORS */
//console.log(userRouter);



app.use('/files/uploads', express.static('uploads'));
//app.use('/files/uploads', express.static(path.join(__dirname, 'uploads')));



/********************* Handle Cookies */

app.use(cookieParser());

SalesEnquiryNotificationScheduler.start();


/********************* ROUTES */
// simple route
app.get("/", (req, res) => {
  console.log('------------------');
  res.json({ message: `Welcome to cprofit ${baseApi} application.` });
});

app.get(`${baseApi}`, (req, res) => {
  console.log('------------------');
  res.json({ message: `Welcome to cprofit ${baseApi} application.` });
});

// Initialize scheduled tasks
//setupSchedules();


const authRoutes = require("./routes/auth.routes")(app);
//app.use(`${baseApi}/`, authRoutes);
require("./routes/users.routes")(app);
require("./routes/branch.routes")(app);
require("./routes/incoterms.routes")(app);
require("./routes/purchasereason.routes")(app);
require("./routes/shippingtype.routes")(app);
require("./routes/itemgroup.routes")(app);
require("./routes/uomgroup.routes")(app);
require("./routes/department.routes")(app);
require("./routes/items.routes")(app);
require("./routes/businesspartner.routes")(app);
require("./routes/upload.routes")(app);
require("./routes/paymentterms.routes")(app);
require("./routes/warehouses.routes")(app);
require("./routes/country.routes")(app);
require("./routes/state.routes")(app);
require("./routes/location.routes")(app);
require("./routes/chartaccount.routes")(app);
require("./routes/employees.routes")(app);
require("./routes/positions.routes")(app);
require("./routes/empstatus.routes")(app);
require("./routes/terminationreasons.routes")(app);
require("./routes/costcenter.routes")(app);
require("./routes/costcenter_type.routes")(app);
require("./routes/salesemp.routes")(app);
require("./routes/target.routes")(app);
require("./routes/bpproject.routes")(app);
require("./routes/bpcontact.routes")(app);
require("./routes/taxgroups.routes")(app);
require("./routes/approvedvendor.routes")(app);
require("./routes/pricelist.routes")(app);
require("./routes/documentnumbering.routes")(app);
require("./routes/periodindicator.routes")(app);
require("./routes/freightsetup.routes")(app);
require("./routes/banks.routes")(app);
require("./routes/accounttype.routes")(app);
require("./routes/glaccountdetermination.routes")(app);
require("./routes/creditcard.routes")(app);
require("./routes/company.routes")(app);
require("./routes/settings.routes")(app);
require("./routes/menusettings.routes")(app);
require("./routes/common.routes")(app);

require("./routes/salesenquiry.routes")(app);
require("./routes/salesquotation.routes")(app);
require("./routes/salesorder.routes")(app);
require("./routes/salesdelivery.routes")(app);
require("./routes/salesinvoice.routes")(app);
require("./routes/salesreturnrequest.routes")(app);
require("./routes/salescredit.routes")(app);

require("./routes/purchaseindent.routes")(app);
require("./routes/purchaserequest.routes")(app);
require("./routes/purchaseenquiry.routes")(app);
require("./routes/purchasequotation.routes")(app);
require("./routes/purchasecomparequote.routes")(app);
require("./routes/purchaseorder.routes")(app);
require("./routes/purchasereceipt.routes")(app);
require("./routes/purchasereturn.routes")(app);
require("./routes/purchaseinvoice.routes")(app);
require("./routes/purchasecredit.routes")(app);
require("./routes/purchaseadvancepay.routes")(app);

require("./routes/reports.routes")(app);
require("./routes/journalentry.routes")(app);
require("./routes/materialreceipt.routes")(app);
require("./routes/materialissue.routes")(app);
require("./routes/materialtransferrequest.routes")(app);
require("./routes/materialtransfer.routes")(app);

require("./routes/incomingpayments.routes")(app);
require("./routes/outgoingpayments.routes")(app);

require("./routes/approvalstage.routes")(app);
require("./routes/approvaltemplate.routes")(app);
require("./routes/approvalinbox.routes")(app);

require("./routes/alertsetup.routes")(app);
require("./routes/querymanage.routes")(app);
require("./routes/notification.routes")(app);
require("./routes/messages.routes")(app);
require("./routes/email.routes")(app);
require("./routes/usersmenuaccess.routes")(app);
require("./routes/faq.routes")(app);

require("./routes/technicalspecification.routes")(app);
require("./routes/labourhour.routes")(app);
require("./routes/shift.routes")(app);
require("./routes/reason.routes")(app);
require("./routes/machinecategory.routes")(app);
require("./routes/machine.routes")(app);
require("./routes/operations.routes")(app);
require("./routes/billmaterials.routes")(app);
require("./routes/componentrouting.routes")(app);

require("./routes/wog.routes")(app);
require("./routes/workorder.routes")(app);
require("./routes/productionindent.routes")(app);
require("./routes/productionmaterialissue.routes")(app);
require("./routes/productionmrg.routes")(app);


require("./routes/currency.routes")(app);
require("./routes/manufacture.routes")(app);
require("./routes/paymentblock.routes")(app);
require("./routes/industry.routes")(app);

require("./routes/assetgroups.routes")(app);
require("./routes/assets.routes")(app);

require("./routes/payelements.routes")(app);
require("./routes/leaves.routes")(app);
require("./routes/payperiod.routes")(app);
require("./routes/payrollsetup.routes")(app);
require("./routes/payrollprocess.routes")(app);
require("./routes/holidays.routes")(app);

require("./routes/leaveapplications.routes")(app);
require("./routes/leaverejoin.routes")(app);
require("./routes/dailyattendance.routes")(app);
require("./routes/monthlyattendance.routes")(app);
require("./routes/finalsettlement.routes")(app);

require("./routes/workinprogress.routes")(app);

require("./routes/itemconversion.routes")(app);
require("./routes/rejectionentry.routes")(app)

require("./routes/vehiclecategory.routes")(app)
require("./routes/activity.routes")(app)
require("./routes/dashboard.routes")(app)
require("./routes/vehicles.routes")(app)
require("./routes/pmchecklist.routes")(app)
require("./routes/paymentcheck.routes")(app)
require("./routes/maintenanceplan.routes")(app)
require("./routes/maintenancecarriedout.routes")(app)
require("./routes/jobcard.routes")(app)
require("./routes/logsheet.routes")(app)
require("./routes/mobilization.routes")(app)
require("./routes/tankerfueltransfer.routes")(app)
require("./routes/fueldistribute.routes")(app)
require("./routes/divisions.routes")(app)
require("./routes/jobtransmittal.routes")(app)
require("./routes/jobcosting.routes")(app)
require("./routes/jobestimates.routes")(app)

require("./routes/uomconversion.routes")(app)
require("./routes/exchangerate.routes")(app)
require("./routes/productionrejectionentry.routes")(app)

require("./routes/jobworkmaterialreceipt.routes")(app);
require("./routes/jobworkmaterialreturn.routes")(app);

//////JOB WORK 
require("./routes/jobwork.route")(app);

//////JOB WORK Delivery
require("./routes/jobworkdelivery.route")(app);

///Advance Payment
require("./routes/advpayment.route")(app)

///parameters///
require("./routes/parameter.route")(app);

///control plan///
require("./routes/controlplan.routes")(app);

///Line Inspection///
require("./routes/inspection.route")(app);

///Line Inspection///
require("./routes/inwardinspection.route")(app);

///Job Order///
require("./routes/joborder.routes")(app);

///Job Order DC///
require("./routes/joborderdc.route")(app);

///Job Order Amendment///
require("./routes/joborderamendment.route")(app);

require("./routes/costcentercategory.routes")(app)

require("./routes/customerreceipt.routes")(app);
require("./routes/bankreconciliation.routes")(app);

///CRM ACTIVITY///
require("./routes/crmactivity.routes")(app);
require("./routes/monthlyplan.routes")(app);

///DAILY PLAN///
require("./routes/dailyplan.route")(app);

require("./routes/costheads.routes")(app);
require("./routes/costprofitcenter.routes")(app);
require("./routes/distributionrules.routes")(app);



///EMPLOYEE TYPE///
require("./routes/employee-type.route")(app);

///CONTRA///
require("./routes/contra.route")(app);
///INVENTORY-COUNTING///
require("./routes/inventory-counting.route")(app);


/////////////////////////SERVICE MODULE//////////////////////////

///INSTALL REQ///
require("./routes/installReq.routes")(app);

///INSTALL ASSIGN///
require("./routes/installAssign.routes")(app);


///PRE-INSTALL CHECK///
require("./routes/preInstallCheck.routes")(app);


///INSTALL-completion CHECK///
require("./routes/installationCompletion.routes")(app);


///SERVICE-TYPE ///
require("./routes/serviceType.routes")(app);

///SERVICE-CONTRACT ///
require("./routes/serviceContract.routes")(app);

///SERVICE-CONTRACT ///
require("./routes/serviceCall.routes")(app);


///ENGINEER-ALLOCATION ///
require("./routes/engineerAllocation.routes")(app);


///SERVICE-EXECUTION///
require("./routes/serviceExecution.routes")(app);
///SPARE-REQUEST///
require("./routes/spareRequest.routes")(app);


///SERVICE-COMPLETION///
require("./routes/serviceCompletion.routes")(app);

///SERVICE-FEEDBACK///
require("./routes/serviceFeedback.routes")(app);
///CUSTOMER-COMPLAINT///
require("./routes/customerComplaint.routes")(app);

///CORRECTIVE-ACTION///
require("./routes/correctiveAction.routes")(app);
require("./routes/gl-opening.route")(app);
require("./routes/stock-opening.route")(app);


require("./routes/landedcost.routes")(app);

require("./routes/bp-group.routes")(app);
require("./routes/customer-opening.route")(app);

require("./routes/hsn-code.route")(app);

//////////BP-OPENING/////////
require("./routes/bp-opening.route")(app);

//////////SUB GROUP 1 & 2/////////
require("./routes/subgroup1.routes")(app);
require("./routes/subgroup2.routes")(app);
require("./routes/subgroup3.routes")(app);

require("./routes/branch-details.routes")(app);

///////////SOURCE MASTER./////////////
require("./routes/source.routes")(app);

///////////CITY MASTER./////////////
require("./routes/city.routes")(app);

///////////ENQUIRY PRODUCT CODE MASTER./////////////
require("./routes/enquiryProductCode.routes")(app);


/////////////////INTERNAL RECONCILLATION/////////////////////////

require("./routes/internalreconciliation.routes")(app);

require("./routes/servicepms.routes")(app);

require("./routes/serviceamc.routes")(app);

require('./routes/spareinvoice.routes')(app);
require('./routes/sparedelivery.routes')(app);

require('./routes/serviceinvoice.routes')(app);


require('./routes/purchaseserviceinvoice.routes')(app);

// require("./routes/jobworkmaterialreceipt.routes")(app);
// require("./routes/jobworkmaterialreturn.routes")(app);
// const costCenterTypeRoutes = require('./routes/costcenter_type.routes');
// // API routes
// app.use('/api', costCenterTypeRoutes); // Register the routes under the /api path

// // Error handling middleware
// app.use((err, req, res, next) => {
//     console.error(err.stack);
//     res.status(500).send('Something broke!');
// });
module.exports = app;

// NexoraAI Chatbot & Enterprise Insights Routes
require('./routes/nexoraai.routes')(app);
require('./routes/chatbot.routes')(app);
require('./routes/nexoraInsights.routes')(app);
require('./routes/nexoraConnections.routes')(app);
