
const { sendEmail } = require('../models/Email');

const sendEmailController = async (req, res) => {
  const { to, subject, text, html } = req.body;

  try {
    const result = await sendEmail({ to, subject, text, html });
    res.status(200).json({ status: 'success', message: 'Email sent successfully', result });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = { sendEmailController };