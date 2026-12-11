const nodemailer = require('nodemailer');
require('dotenv').config(); 
console.log("process.env:",process.env.MAILTRAP_HOST);
// Configure the transporter
const transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_HOST,
    port: process.env.MAILTRAP_PORT,
    auth: {
      user: process.env.MAILTRAP_USER, // Mailtrap user
      pass: process.env.MAILTRAP_PASS  // Mailtrap password
    }
  });

// Function to send an email
const sendEmail = async ({ to, subject, text, html }) => {
  const mailOptions = {
    from: process.env.EMAIL_USER, // Sender address
    to,
    subject,
    text,
    html
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    return info;
  } catch (error) {
    throw new Error(`Error sending email: ${error.message}`);
  }
};

module.exports = { sendEmail };
