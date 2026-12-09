const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const ChartAccount = require('../models/ChartAccount');
 
// Controller functions
const getAll = async (req, res) => {
    try {
        const chartAccounts = await ChartAccount.getAll(req);
        
        res.status(200).json({ status: 'success',   data : chartAccounts, });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getByParentId = async (req, res) => {
    const parentId = req.params.parentId;
    try {
        const chartAccounts = await ChartAccount.getByParentId(parentId, req);
        res.json(chartAccounts);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getByLevelId = async (req, res) => {
    const level = req.params.id;
    try {
        parentLevel = level - 1;
        let chartAccounts;
        if(level != 0)
            {
                 chartAccounts = await ChartAccount.getByLevelId(level, req);
            }   
            else{
                 chartAccounts = [{id:0, name:'Without'}];
            }
       
        res.status(200).json({ status: 'success', data: chartAccounts });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getById = async (req, res) => {
    const id = req.params.id;
    try {
        const chartAccount = await ChartAccount.getById(id, req);
        if (!chartAccount) {
            return res.status(404).json({ message: 'Chart account not found' });
        }
        res.status(200).json({ status: 'success', data: chartAccount });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getExpenseAcc = async (req, res) => {
    // const id = req.params.id;
    try {
        const chartAccount = await ChartAccount.getExpenseAcc(req);
        if (!chartAccount) {
            return res.status(404).json({ message: 'Chart account not found' });
        }
        res.status(200).json({ status: 'success', data: chartAccount });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
           
            const chartAccountData = req.body;
            const userId = req.user.id; 
    
        const result = await ChartAccount.insert(chartAccountData, userId, req);
        let data = await getTreeData(req);
        res.status(201).json({ status: 'success', message: 'Chart account created successfully', id: result.insertId, data :data });
        });
    } catch (error) {
        console.error(error);
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }
};

const update = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const id = req.params.id;
        const chartAccountData = req.body;
        const userId = req.user.id; 
   
        const result = await ChartAccount.update({ id, ...chartAccountData }, userId, req);
        let data = await getTreeData(req);
        if (result.affectedRows === 0) {
            return res.status(404).json({status: 'error', message: 'Chart account not found' });
        }
        res.json({status: 'success', message: 'Chart account updated successfully', data:data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }

};

const getTreeData = async(req) => {
    let chartAccounts = await ChartAccount.getByParentId(0, req);
        
        chartAccounts = await Promise.all(chartAccounts.map(async item => {
            await assignLevels(item, 1, req); // Start with level 1 for the root nodes
            return item;
         }));
         return  chartAccounts;
}

const getAllTree = async (req, res) => {
    try {
        // let chartAccounts = await ChartAccount.getByParentId(0);
        
        // chartAccounts = await Promise.all(chartAccounts.map(async item => {
        //     await assignLevels(item, 1); // Start with level 1 for the root nodes
        //     return item;
        //  }));
        const chartAccounts = await getTreeData(req);
      
        res.status(200).json({ status: 'success', data: chartAccounts });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Recursively assign levels to chart accounts and their children
const assignLevels = async (node, level , req) => {
    node.level = level;
    const children = await ChartAccount.getByParentId(node.id, req);
    if (children.length > 0) {
        await Promise.all(children.map(async child => {
            await assignLevels(child, level + 1, req); // Increment level for children
           
            return child;
        }));
        node.children = children;
    }
};

const getTreeById = async (req, res) => {
    try {
        const chartAccountData = req.body.parent_id;
        console.log("chartAccountData:",chartAccountData);
        let chartAccounts = await ChartAccount.getTreeById(chartAccountData, req);
        
        chartAccounts = await Promise.all(chartAccounts.map(async item => {
            await assignLevels(item, 1, req); // Start with level 1 for the root nodes
            return item;
         }));
         
         res.status(200).json({ status: 'success', data: chartAccounts });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

const getAllActive = async (req, res) => {
    try {
       
         const { account_type } = req.query; 
         console.log(" account_type",  account_type);
         
        const chartAccounts = await ChartAccount.getAllActive(req, account_type);
        
        res.status(200).json({ status: 'success',   data : chartAccounts, });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
// Export controller functions
module.exports = {
    getAll,
    getByParentId,
    getById,
    addNew,
    update,
    getAllTree,
    getByLevelId,
    getTreeById,
    getAllActive,
    getExpenseAcc
};
