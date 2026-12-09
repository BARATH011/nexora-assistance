const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { getCanonicalTenant } = require('../config/tenantConfig');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const UserMenuAccess = require('../models/UserMenuAccess');
const Settings = require('../models/Settings');
const Employee = require('../models/Employee');
const CompanyDetails = require('../models/CompanyDetails');
const Currency = require('../models/Currency');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);

require('dotenv').config();
exports.signup = async (req, res) => {
  try {
    const { email } = req.body;
    let { password } = req.body;
    let { name } = req.body;
    let { user_type } = req.body;
    let userId = ''; // ID must be provided by the DB(SQL Server) but for this example, I use an npm package

    if (!email || !password)
      throw new Error(`Username or Password not provided`);

    // Validate tenant selection during initial login
    const reqTenant = req.headers?.['x-database'] || req.body?.db_name || process.env.DB_NAME;
    const canonicalTenant = getCanonicalTenant(reqTenant);
    if (!canonicalTenant) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid or unauthorized database selection.'
      });
    }
    req.tenant = canonicalTenant;
    req.headers['x-database'] = canonicalTenant;

    const pool = await getConnection(req);

    // Hash the password before save it.
    password = await bcrypt.hash(password, HASH_SALT);

    //  Take care about the '' in username and password
    const result = await pool
      .request()
      .query(
        `INSERT INTO ${process.env.DB_USERNAME_TABLE
        }(name, email, password, user_type) VALUES ('${name}', '${email}', '${password}', '${user_type}')`
      );

    if (!result) throw new Error('Sig up error. Please try again.');

    createSendToken({ name, email }, res);
  } catch (err) {
    console.log(`⛔⛔⛔ SIGNUP: ${err.message}`);
    res.status(404).json({
      status: 'fail',
      message: err.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password)
      throw new Error(`Please provide email and password`);

    // Validate tenant selection during initial login
    const reqTenant = req.headers?.['x-database'] || req.body?.db_name || process.env.DB_NAME;
    const canonicalTenant = getCanonicalTenant(reqTenant);
    if (!canonicalTenant) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid or unauthorized database selection.'
      });
    }
    req.tenant = canonicalTenant;
    req.headers['x-database'] = canonicalTenant;

    const pool = await getConnection(req);

    //  Take care about the '' in username(VARCHAR)
    const result = await pool
      .request()
      .query(
        `SELECT * FROM ${process.env.DB_USERNAME_TABLE} WHERE (email = '${username}' or name  = '${username}' or code ='${username}');`
      );
    //console.log(`SELECT * FROM ${process.env.DB_USERNAME_TABLE} WHERE (email = '${username}' or name  = '${username}' or code ='${username}');`)
    const user = result.recordset[0];

    if (!user || !(await correctPassword(password, user.password)))
      throw new Error('Incorrect username or password');
    // 401: Error for user not found
    const user_id = user.id;

    // const userAccess = await UserMenuAccess.getMenuByUserId(user_id, 1, req);

    // const cleanMenuAccess = async (menuItems) => {
    //   const cleanedItems = [];

    //   for (const item of menuItems) {
    //     const submenu = await UserMenuAccess.getMenuByUserId(user_id, item.menu_id, req);
    //     //console.log("loginreq.url:", req.url)
    //     // Recursively clean the submenu
    //     const cleanedSubmenu = await cleanMenuAccess(submenu);

    //     // Attach cleaned submenu to the current item
    //     item.children = cleanedSubmenu;

    //     // Check conditions for pushing the item
    //     if (
    //       (cleanedSubmenu.length > 0 && item.menu_type === 'collapse') ||
    //       (item.menu_type === 'item' && cleanedSubmenu.length === 0)
    //     ) {
    //       cleanedItems.push(item);
    //     }
    //   }

    //   return cleanedItems;
    // };

    // // Start cleaning from the main menu
    // user.userAccess = await cleanMenuAccess(userAccess);

    const cleanMenuAccess = async (menuItems) => {
      return Promise.all(menuItems.map(async (item) => {
        const submenu = await UserMenuAccess.getMenuByUserId(user.id, item.menu_id, req);
        item.children = await cleanMenuAccess(submenu);

        return (item.children.length > 0 && item.menu_type === 'collapse') ||
          (item.menu_type === 'item' && item.children.length === 0)
          ? item : null;
      })).then(items => items.filter(Boolean));
    };

    user.userAccess = await cleanMenuAccess(await UserMenuAccess.getMenuByUserId(user.id, 1, req));

    // const userAccess = await UserMenuAccess.getMenuByUserId(user_id, 1);
    // const updatedAccess = []; // New array to store menus that have children

    // for (const element of userAccess) {
    //   const submenu = await UserMenuAccess.getMenuByUserId(user_id, element.menu_id);

    //   for (const subelement of submenu) {
    //     const subsubmenu = await UserMenuAccess.getMenuByUserId(user_id, subelement.menu_id);
    //     subelement.children = subsubmenu; // Attach children to submenu items
    //   }

    //   element.children = submenu; // Attach submenu to main menu

    //   // Only add the element to the updated array if it has children
    //   if (submenu.length > 0 && element.menu_type == 'collapse') {
    //     updatedAccess.push(element);
    //   }
    //   else if (element.menu_type == 'item') {
    //     updatedAccess.push(element);
    //   }
    // }

    // user.userAccess = updatedAccess; // Assign updated access to user

    //req.cookie('db_name',  db_name, { httpOnly: true, secure: true });
    // console.log("dbNameMiddel:",req.cookies.db_name)
    createSendToken(user, res, req);
  } catch (err) {
    console.log(`⛔⛔⛔ LOGIN: ${err.message}`);
    res.status(201).json({
      status: 'fail',
      message: err.message,
    });
  }
};




exports.protect = async (req, res, next) => {
  let token;

  try {
    // 1) Getting token and check if it's there.
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1];
      console.log("token: ", req.headers.authorization)
    } else if (req.cookie.jwt) {
      token = req.cookie.jwt;
    }
    console.log("token: ", token)
    if (!token)
      res.status(401).json({
        status: 'fail',
        message: 'Token not valid. Please Log in again.',
      });

    // 2) Verification token
    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
    // DAILY LOGIN EXPIRY: Check if loginDate claim is present and matches today's IST date
    if (decoded && decoded.loginDate) {
      const { loginDate: todayIST } = getISTExpiryDetails();
      if (decoded.loginDate !== todayIST) {
        return res.status(401).json({
          status: 'fail',
          message: 'Session expired. Please login again.',
        });
      }
    }
    // Of course, possible errors must be caught and handled in the error functions handler.
    // This is only an example, so I'll not do it but of course, in a real application is a must.
    console.log("decoded : ", decoded);
    // TENANT ISOLATION: Validate and enforce cryptographic JWT-to-Tenant binding
    const tokenTenant = getCanonicalTenant(decoded.tenant || decoded.database);
    if (!tokenTenant) {
      return res.status(401).json({
        status: 'fail',
        message: 'Unauthorized: Token missing valid tenant binding.'
      });
    }

    const clientHeaderDb = req.headers['x-database'];
    if (clientHeaderDb) {
      const canonicalHeaderTenant = getCanonicalTenant(clientHeaderDb);
      if (!canonicalHeaderTenant || canonicalHeaderTenant !== tokenTenant) {
        return res.status(403).json({
          status: 'fail',
          message: 'Cross-tenant access forbidden. Token tenant does not match requested tenant.'
        });
      }
    }

    req.user = decoded;
    req.tenant = tokenTenant;
    req.headers['x-database'] = tokenTenant;

    // 3) Check if user still exists
    const result = await (await getConnection(req))
      .request()
      .query(
        `SELECT * FROM ${process.env.DB_USERNAME_TABLE} WHERE id = '${decoded.id}'`
      );
    const currentUser = result.recordset[0];
    console.log("currentUser : ", currentUser);
    if (!currentUser) throw new Error('User not found');

    // 4) Check if user changed password after the token was issued
    // -- TO-DO

    // To access current user information in each request and templates (res.locals)
    req.user = currentUser;
    res.locals.user = currentUser;
    res.status(200).json({
      status: 'success', data: {
        currentUser,
      },
    });
  } catch (err) {
    res.status(401).json({
      status: 'fail',
      message: err.message,
    });
  }
  next();
};

exports.updateToken = async (req, res) => {
  try {


    const { userId, token, db_name } = req.body;
    if (!token) {
      return res.status(400).json({ status: 'error', message: 'Token is required' });
    }

    const result = await (await getConnection(req))
      .request()
      .query(
        // `UPDATE ${process.env.DB_USERNAME_TABLE} SET fcm_token ='${token}' WHERE id = '${userId}'`
        `insert users_device_token (user_id, fcm_token) values ('${userId}', '${token}')`
      );
    //const currentUser = result.recordset[0];


    res.status(200).json({ status: 'success', message: 'Token updated successfully', });

  } catch (error) {
    console.error(error);
    res.status(500).json({ status: 'error', message: 'Failed to update token' });
  }
};

// exports.logout = (req, res) => {
//   // Destroy the session
//   //console.log("Database set in session:-------------", req?.session?.dbName);
//   if (req.session) {
//     req.session.destroy(err => {
//       if (err) {
//         console.error('Error destroying session:', err);
//         return res.status(500).json({ status: 'error', message: 'Failed to logout' });
//       }

//       // Clear the cookie
//       res.clearCookie(COOKIE_JWT);
//       //console.log("Database set in session:---------", req?.session);
//       res.status(200).json({ status: 'success', message: 'Logged out successfully' });
//     });
//   } else {
//     res.status(200).json({ status: 'success', message: 'No active session found' });
//   }
// };

exports.logout = (req, res) => {
  res.cookie(COOKIE_JWT, 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000), // In 10sec
    httpOnly: true,
  });

  res.status(200).json({ status: 'success' });
};

/***************** AUTH CONTROLLER UTILITIES */
/******************************************* */
async function correctPassword(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
}

// DAILY LOGIN EXPIRY: Helper to calculate remaining seconds until next midnight in IST and today's IST date
function getISTExpiryDetails() {
  const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
  const now = new Date();
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);

  const year = istNow.getUTCFullYear();
  const month = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istNow.getUTCDate()).padStart(2, '0');
  const loginDate = `${year}-${month}-${day}`;

  const nextMidnightMs = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + 1, 0, 0, 0) - IST_OFFSET_MS;
  const secondsRemaining = Math.max(Math.floor((nextMidnightMs - now.getTime()) / 1000), 1);

  return { loginDate, secondsRemaining };
}

function signToken(id, tenant) {
  const { loginDate, secondsRemaining } = getISTExpiryDetails();

  const canonicalTenant = getCanonicalTenant(tenant) || process.env.DB_NAME || 'efs_live_db';
  return jwt.sign({ id, tenant: canonicalTenant, loginDate }, process.env.JWT_SECRET, {



    expiresIn: secondsRemaining,
  });
}

async function createSendToken(user, res, req) {
  const reqTenant = req?.tenant || req?.headers?.['x-database'] || req?.body?.db_name || process.env.DB_NAME || 'efs_live_db';
  const canonicalTenant = getCanonicalTenant(reqTenant) || process.env.DB_NAME || 'efs_live_db';
  const token = signToken(user.id, canonicalTenant);
  // Set cookie expiration and token expiration time
  console.log(process.env.JWT_EXPIRES_IN);
  console.log("process.env.JWT_COOKIE_EXPIRES_IN:", process.env.JWT_COOKIE_EXPIRES_IN)
  const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '2m';  // Example: 2 minutes
  const JWT_COOKIE_EXPIRES_IN = parseInt(process.env.JWT_COOKIE_EXPIRES_IN || '2', 10); // Example: 2 minutes
  // Cookie options
  const cookieOptions = {
    expires: new Date(Date.now() + JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000), // Convert minutes to milliseconds
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // Secure in production
  };
  console.log("cookieOptions:", cookieOptions)
  // Only will be send on an encrypted connection (https). In Production only we have encrypted connection
  //if (process.env.NODE_ENV === 'production') cookieOptions.secure = true;

  res.cookie(COOKIE_JWT, token, cookieOptions);

  // Remove the password from the output
  user.password = undefined;

  const user_emp_id = user.emp_id;

  const safeCall = (fn, fallback) => Promise.resolve().then(fn).catch(() => fallback);

  const [empDetails, user_view, tax_code, enable_branch, sales_tax_code, company_info, app_currency_id, enable_product_image] = await Promise.all([
    safeCall(() => Employee.getById(user_emp_id, req), null),
    safeCall(() => Settings.getValueByName('user_view', req), 'tabview'),
    safeCall(() => Settings.getValueByName('tax_code', req), '1'),
    safeCall(() => Settings.getValueByName('enable_branch', req), '1'),
    safeCall(() => Settings.getValueByName('sales_tax_code', req), '1'),
    safeCall(() => CompanyDetails.getById(user.default_company_id, req), null),
    safeCall(() => Settings.getValueByName('currency', req), 1),
    safeCall(() => Settings.getValueByName('enable_product_image', req), '0'),

  ]);
  const appCurrency = await safeCall(() => Currency.getById(app_currency_id, req), { id: 1, code: 'INR', symbol: '₹', name: 'Indian Rupee' });
  // const empDetails = await Employee.getById(user_emp_id, req);

  // const user_view = await Settings.getValueByName('user_view', req);

  // const tax_code = await Settings.getValueByName('tax_code', req);

  // const enable_branch = await Settings.getValueByName('enable_branch', req);

  // console.log("cookie db_name:", req.cookies.db_name)
  res.status(200).json({
    status: 'success',
    message: 'Login Successful.',
    token,
    empDetails,
    user_view,
    tax_code,
    sales_tax_code,
    enable_branch,
    enable_product_image,
    appCurrency,
    company_id: user.default_company_id,
    company_info: company_info,
    data: {
      user,

    },
  });
}

exports.getDatabase = (req, res) => {
  const db_arr = [
    { id: 'nexora_assistance_db', name: 'Nexora Assistance (Multi-DB)' }
  ];

  res.status(200).json({ status: 'success', data: db_arr });

};