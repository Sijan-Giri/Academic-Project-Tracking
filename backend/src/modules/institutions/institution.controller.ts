import PDFDocument from 'pdfkit';
import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../shared/types';
import {
  initiateKhaltiSchema,
  registerInstitutionSchema,
  subscribePlanSchema,
  updateBrandingSchema,
  verifyKhaltiSchema,
} from './institution.schema';
import { institutionService } from './institution.service';
import { getPlanById } from './plans.catalog';
import { sendSuccess } from '../../shared/utils';

export const institutionController = {
  getPlansHandler: async (_req: AuthRequest, res: Response) => {
    return sendSuccess(res, institutionService.getPlans());
  },

  getCurrentHandler: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const id = req.institution?.id;
      if (!id) {
        return sendSuccess(res, null);
      }
      const institution = await institutionService.getPublicById(id);
      return sendSuccess(res, institution);
    } catch (error) {
      next(error);
    }
  },

  registerHandler: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = registerInstitutionSchema.parse(req.body);
      const result = await institutionService.registerInstitution(data, req.ip, req.headers['user-agent']);

      res.cookie('access_token', result.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
      res.cookie('refresh_token', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });

      res.status(201).json({
        institution: result.institution,
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      });
    } catch (error) {
      next(error);
    }
  },

  getBillingHandler: async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = await institutionService.getBillingOverview();
      return sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  },

  updateBrandingHandler: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = updateBrandingSchema.parse(req.body);
      const updated = await institutionService.updateBranding(data, req.user?.userId);
      return sendSuccess(res, updated, 'Institution branding updated successfully');
    } catch (error) {
      next(error);
    }
  },

  subscribePlanHandler: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = subscribePlanSchema.parse(req.body);
      const result = await institutionService.subscribePlan(data, req.user?.userId);
      return sendSuccess(res, result, 'Subscription activated successfully');
    } catch (error) {
      next(error);
    }
  },

  initiateKhaltiHandler: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = initiateKhaltiSchema.parse(req.body);
      const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
      const result = await institutionService.initiateKhaltiSubscription(data, req.user!.userId, origin);
      return sendSuccess(res, result, 'Khalti payment initiated');
    } catch (error) {
      next(error);
    }
  },

  verifyKhaltiHandler: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = verifyKhaltiSchema.parse(req.body);
      const result = await institutionService.verifyKhaltiSubscription(data, req.user?.userId);
      return sendSuccess(
        res,
        result,
        result.verified ? 'Khalti payment verified and subscription activated' : `Payment status: ${result.status}`
      );
    } catch (error) {
      next(error);
    }
  },

  downloadInvoicePdfHandler: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { institution, payment } = await institutionService.getInvoiceForDownload(req.params.paymentId);
      const planDef = getPlanById(payment.plan);
      const invoiceNo = `INV-${payment.id.slice(0, 8).toUpperCase()}`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="APTS-${invoiceNo}.pdf"`);

      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      doc.pipe(res);

      doc.fillColor('#4f46e5').fontSize(22).font('Helvetica-Bold').text('APTS', 50, 50);
      doc.fillColor('#64748b').fontSize(10).font('Helvetica').text('Academic Project Tracking System — SaaS Billing Invoice', 50, 76);

      doc.fillColor('#0f172a').fontSize(16).font('Helvetica-Bold').text('INVOICE', 420, 50, { align: 'right' });
      doc.fontSize(10).font('Helvetica').fillColor('#475569')
        .text(`Invoice #: ${invoiceNo}`, 380, 72, { align: 'right' })
        .text(`Issued: ${new Date(payment.createdAt).toLocaleDateString()}`, 380, 86, { align: 'right' })
        .text(`Status: ${payment.status}`, 380, 100, { align: 'right' });

      doc.moveTo(50, 125).lineTo(545, 125).strokeColor('#e2e8f0').stroke();

      doc.fillColor('#0f172a').fontSize(11).font('Helvetica-Bold').text('Billed To:', 50, 145);
      doc.fontSize(10).font('Helvetica').fillColor('#334155')
        .text(institution.name, 50, 162)
        .text(`Workspace: ${institution.customDomain || `${institution.slug}.apts.app`}`, 50, 177)
        .text(`Email: ${institution.contactEmail || 'N/A'}`, 50, 192);

      doc.fillColor('#0f172a').fontSize(11).font('Helvetica-Bold').text('Payment Details:', 330, 145);
      doc.fontSize(10).font('Helvetica').fillColor('#334155')
        .text(`Gateway: ${String(payment.gateway).replace('_', ' ')}`, 330, 162)
        .text(`Reference: ${payment.referenceId || 'N/A'}`, 330, 177)
        .text(`Valid Until: ${new Date(payment.periodEnd).toLocaleDateString()}`, 330, 192);

      // Line-item table
      const tableTop = 240;
      doc.rect(50, tableTop, 495, 26).fill('#f1f5f9');
      doc.fillColor('#0f172a').fontSize(10).font('Helvetica-Bold')
        .text('Description', 62, tableTop + 8)
        .text('Billing Period', 280, tableTop + 8)
        .text('Amount (NPR)', 430, tableTop + 8, { width: 105, align: 'right' });

      const rowTop = tableTop + 38;
      doc.fillColor('#1e293b').fontSize(10).font('Helvetica-Bold')
        .text(`APTS ${planDef.name} Subscription`, 62, rowTop);
      doc.font('Helvetica').fillColor('#64748b').fontSize(9)
        .text(`Up to ${planDef.maxStudents.toLocaleString()} students & ${planDef.maxDepartments} departments`, 62, rowTop + 14);

      doc.fillColor('#334155').fontSize(10)
        .text(
          `${new Date(payment.periodStart).toLocaleDateString()} - ${new Date(payment.periodEnd).toLocaleDateString()}`,
          280,
          rowTop
        );
      doc.fillColor('#0f172a').font('Helvetica-Bold')
        .text(`Rs. ${Number(payment.amountNpr).toLocaleString()}`, 430, rowTop, { width: 105, align: 'right' });

      doc.moveTo(50, rowTop + 44).lineTo(545, rowTop + 44).strokeColor('#e2e8f0').stroke();

      doc.fillColor('#0f172a').fontSize(12).font('Helvetica-Bold')
        .text('Total Paid:', 330, rowTop + 60)
        .text(`Rs. ${Number(payment.amountNpr).toLocaleString()}`, 430, rowTop + 60, { width: 105, align: 'right' });

      if (payment.notes) {
        doc.fillColor('#64748b').fontSize(9).font('Helvetica')
          .text(`Notes: ${payment.notes}`, 50, rowTop + 100, { width: 495 });
      }

      doc.fillColor('#94a3b8').fontSize(8).font('Helvetica')
        .text('This is a computer-generated invoice from APTS — Academic Project Tracking System.', 50, 760, { align: 'center', width: 495 });

      doc.end();
    } catch (error) {
      next(error);
    }
  },
};
