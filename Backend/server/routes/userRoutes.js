const express = require('express');
const authController = require('../controllers/authController');
const branchController = require('../controllers/branch.controller');
const router = express.Router();

router.use((request, response, next) => {
  console.log('middleware');
  response.header(
    "Access-Control-Allow-Headers",
    "Origin, Content-Type, Accept"
  );
  next();
});

// Handle GET request to /me
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
  });
});

router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/protect', authController.protect);
router.get('/logout', authController.logout);

router.get('/branch', branchController.getBranches); 
//router.get('/branch/:id', branchController.getBranch); 
//router.post('/addBranch', branchController.addBranch); 
 
 
router.get('/me', (req, res) => {
  res.status(200).json({
    status: 'success',
  });
});

module.exports = router;
