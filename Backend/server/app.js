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
require("./routes/department.routes")(app);
require("./routes/upload.routes")(app);
require("./routes/warehouses.routes")(app);
require("./routes/bpproject.routes")(app);
require("./routes/company.routes")(app);
require("./routes/settings.routes")(app);
require("./routes/menusettings.routes")(app);
require("./routes/common.routes")(app);



require("./routes/reports.routes")(app);



require("./routes/notification.routes")(app);
require("./routes/messages.routes")(app);
require("./routes/usersmenuaccess.routes")(app);
require("./routes/faq.routes")(app);










require("./routes/dashboard.routes")(app)

require("./routes/uomconversion.routes")(app)
require("./routes/exchangerate.routes")(app)


//////JOB WORK 

//////JOB WORK Delivery

///Advance Payment

///parameters///

///control plan///

///Line Inspection///

///Line Inspection///

///Job Order///

///Job Order DC///

///Job Order Amendment///



///CRM ACTIVITY///

///DAILY PLAN///




///EMPLOYEE TYPE///

///CONTRA///
///INVENTORY-COUNTING///


/////////////////////////SERVICE MODULE//////////////////////////

///INSTALL REQ///

///INSTALL ASSIGN///


///PRE-INSTALL CHECK///


///INSTALL-completion CHECK///


///SERVICE-TYPE ///

///SERVICE-CONTRACT ///

///SERVICE-CONTRACT ///


///ENGINEER-ALLOCATION ///


///SERVICE-EXECUTION///
///SPARE-REQUEST///


///SERVICE-COMPLETION///

///SERVICE-FEEDBACK///
///CUSTOMER-COMPLAINT///

///CORRECTIVE-ACTION///





//////////BP-OPENING/////////

//////////SUB GROUP 1 & 2/////////


///////////SOURCE MASTER./////////////

///////////CITY MASTER./////////////

///////////ENQUIRY PRODUCT CODE MASTER./////////////


/////////////////INTERNAL RECONCILLATION/////////////////////////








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
