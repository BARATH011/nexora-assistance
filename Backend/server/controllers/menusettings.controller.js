const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const MenuSettings = require('../models/MenuSettings');

 
// Controller functions
const getAll = async (req, res) => {
    try {
        const menuSettings = await MenuSettings.getAll(req);
        
        res.status(200).json({ status: 'success',   data : menuSettings, });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getMenuSettings = async (req, res) => {
    try {
        const menuSettings = await MenuSettings.getMenuSettings(req);
        
        res.status(200).json({ status: 'success',   data : menuSettings, });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// const getByParentId = async (req, res) => {
//     const parentId = req.params.parentId;
//     try {
//         const menuSettings = await MenuSettings.getByParentId(parentId,req);
//         res.json(menuSettings);
//     } catch (error) {
//         res.status(500).json({ error: error.message });
//     }
// };

const getByParentId = async (req, res) => {
    const parentId = req.params.id;

    try {
        const menuSettings = await MenuSettings.getByParentId(parentId, req);

        res.status(200).json({
            status: 'success',
            data: menuSettings
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};

const getByLevelId = async (req, res) => {
    const level = req.params.id;
    try {
        let menuSettings;
        if(level != 0)
            {
                 menuSettings = await MenuSettings.getByLevelId(level,req);
            }   
            else{
                 menuSettings = [{id:0, name:'Without'}];
            }
       
        res.status(200).json({ status: 'success', data: menuSettings });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getById = async (req, res) => {
    const id = req.params.id;
    try {
        const chartAccount = await MenuSettings.getById(id,req);
        if (!chartAccount) {
            return res.status(404).json({ message: 'Menu Settings not found' });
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
            const userId = req.user.id; // Assuming you have authentication middleware
    
        const result = await MenuSettings.insert(chartAccountData, userId,req);
        let data = await getTreeData(req);
        res.status(201).json({ status: 'success', message: 'Menu Settings created successfully', id: result.insertId, data :data });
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
        const userId = req.user.id; // Assuming you have authentication middleware
   
        const result = await MenuSettings.update({ id, ...chartAccountData }, userId,req);
        let data = await MenuSettings.getMenuSettings(req);
        if (result.affectedRows === 0) {
            return res.status(404).json({status: 'error', message: 'Menu Settings not found' });
        }
        res.json({status: 'success', message: 'Menu Settings updated successfully', data:data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
    }

};

const getTreeData = async(req) => {
    let menuSettings = await MenuSettings.getByParentId(0,req);
        
            menuSettings = await Promise.all(menuSettings.map(async item => {
                await assignLevels(item, 1, req); // Start with level 1 for the root nodes
                return item;
            }));
         return  menuSettings;
}

const getAllTree = async (req, res) => {
    try {
        // let menuSettings = await MenuSettings.getByParentId(0);
        
        // menuSettings = await Promise.all(menuSettings.map(async item => {
        //     await assignLevels(item, 1); // Start with level 1 for the root nodes
        //     return item;
        //  }));
        
        const menuSettings = await getTreeData(req);
      
        res.status(200).json({ status: 'success', data: menuSettings });
    } catch (error) {
        res.status(500).json({ error: error.message+"-----" });
    }
};

// Recursively assign levels to chart accounts and their children
const assignLevels = async (node, level, req) => {
    node.level = level;
    const children = await MenuSettings.getByParentId(node.id,req);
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
        let menuSettings = await MenuSettings.getTreeById(chartAccountData,req);
        
        menuSettings = await Promise.all(menuSettings.map(async item => {
            await assignLevels(item, 1); // Start with level 1 for the root nodes
            return item;
         }));
         
         res.status(200).json({ status: 'success', data: menuSettings });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}


const getBySerialNo = async (req, res) => {
    const id = req.params.id;
    try {
        const menuData = await MenuSettings.getBySerialNo(req);
        if (!menuData) {
            return res.status(404).json({ message: 'Menu Settings not found' });
        }
        res.status(200).json({ status: 'success', data: menuData });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const updateSortOrder = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
        const id = req.params.id;
        const chartAccountData = req.body;
        const userId = req.user.id; // Assuming you have authentication middleware
   
        const result = await MenuSettings.updateSortOrder( chartAccountData, userId,req);
        let data = await MenuSettings.getMenuSettings(req);
        if (result.affectedRows === 0) {
            return res.status(404).json({status: 'error', message: 'Menu Settings not found' });
        }
        res.json({status: 'success', message: 'Menu Settings updated successfully', data:data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized" });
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
    getMenuSettings,
    getBySerialNo,
    updateSortOrder
};
