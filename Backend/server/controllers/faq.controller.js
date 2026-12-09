const FaqMaster = require('../models/FaqMaster');
const UserMenuAccess = require('../models/UserMenuAccess');
const User = require('../models/User');
const { verifyToken } = require('../middleware/authJwt');

const ADMIN_EMAILS = ['bala@gmail.com', 'mani@gmail.com', 'superadmin@gmail.com'];

async function getRights(req) {
    const user = await User.getById(req.user.id, req);
    if (ADMIN_EMAILS.includes(user?.email)) {
        return { is_list: true, is_addnew: true, is_edit: true };
    }
    const a = await UserMenuAccess.getFaqAccess(req.user.id, req);
    return {
        is_list: !!(a?.is_list || a?.is_fullaccess),
        is_addnew: !!a?.is_addnew,
        is_edit: !!a?.is_edit
    };
}

class FaqController {
    static async getAll(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const rights = await getRights(req);
                if (!rights.is_list) {
                    return res.status(403).json({ status: 'error', message: 'No access to FAQ' });
                }
                const data = await FaqMaster.getAll(req);
                res.status(200).json({ status: 'success', data });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }

    static async save(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const rights = await getRights(req);
                const { id, category, question, answer } = req.body;
                if (!question || !answer) {
                    return res.status(400).json({ status: 'error', message: 'Question and answer are required' });
                }
                if (id) {
                    if (!rights.is_edit) {
                        return res.status(403).json({ status: 'error', message: 'No edit access to FAQ' });
                    }
                    await FaqMaster.update(id, { category, question, answer }, req.user.id, req);
                } else {
                    if (!rights.is_addnew) {
                        return res.status(403).json({ status: 'error', message: 'No add access to FAQ' });
                    }
                    await FaqMaster.create({ category, question, answer }, req.user.id, req);
                }
                res.status(200).json({ status: 'success', message: 'FAQ saved successfully' });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }

    static async remove(req, res) {
        try {
            await verifyToken(req, res, async () => {
                const rights = await getRights(req);
                if (!rights.is_edit) {
                    return res.status(403).json({ status: 'error', message: 'No edit access to FAQ' });
                }
                await FaqMaster.remove(req.params.id, req.user.id, req);
                res.status(200).json({ status: 'success', message: 'FAQ deleted successfully' });
            });
        } catch (error) {
            res.status(500).json({ status: 'error', message: error.message });
        }
    }
}

module.exports = FaqController;