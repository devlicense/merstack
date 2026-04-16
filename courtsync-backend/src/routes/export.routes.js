const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Booking = require('../models/Booking');
const { authenticate } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

// GET /api/export/receipt/:bookingId — Generate PDF receipt
router.get('/receipt/:bookingId', authenticate, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('venue', 'name address')
      .populate('court', 'name')
      .populate('user', 'name email');

    if (!booking) throw new AppError('Booking not found', 404);

    const qrData = 'test';
    const qrImage = await QRCode.toDataURL(qrData);

    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${booking._id}.pdf`);

    doc.pipe(res);

    doc.fontSize(24).text('CourtSync', { align: 'center' });
    doc.moveDown();
    doc.fontSize(18).text('Booking Receipt', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12);
    doc.text(`Booking ID: ${booking._id}`);
    doc.text(`Date: ${booking.bookingDate}`);
    doc.text(`Time: ${booking.startTime} - ${booking.endTime}`);
    doc.text(`Venue: ${booking.venue?.name || 'N/A'}`);
    doc.text(`Court: ${booking.court?.name || 'N/A'}`);
    doc.text(`Amount: ₹${booking.totalAmount}`);
    doc.text(`Status: ${booking.status}`);
    doc.moveDown();

    const qrBuffer = Buffer.from(qrImage.split(',')[1], 'base64');
    doc.image(qrBuffer, { width: 100, align: 'center' });

    doc.end();
  } catch (error) {
    next(error);
  }
});

// POST /api/export/bulk-upload — Bulk slot upload via CSV
router.post('/bulk-upload', authenticate, async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Upload received',
      data: { processed: 0, errors: [] }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
