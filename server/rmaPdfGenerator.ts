/**
 * RMA PDF Generator
 * Generates downloadable RMA forms for customers to include with returns
 */

import PDFDocument from "pdfkit";
import { COMPANY_INFO } from "../shared/constants";

export interface RMAPdfData {
  rmaNumber: string;
  createdAt: Date;
  
  // Customer Contact
  email: string;
  phone: string;
  
  // Billing Address
  billingName: string;
  billingAddress1: string;
  billingAddress2?: string;
  billingCity: string;
  billingState: string;
  billingZip: string;
  billingCountry: string;
  
  // Shipping Address (return address)
  shippingName: string;
  shippingAddress1: string;
  shippingAddress2?: string;
  shippingCity: string;
  shippingState: string;
  shippingZip: string;
  shippingCountry: string;
  
  // Items
  items: Array<{
    modelNumber: string;
    serialNumber?: string;
    quantity: number;
    problemDescription: string;
    productName?: string;
  }>;
  
  // Admin fields (optional - filled in after evaluation)
  diagnosisNotes?: string;
  repairNotes?: string;
  isWarrantyCovered?: boolean;
  charges?: Array<{
    itemNumber: string;
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  totalCharges?: number;
}

/**
 * Generate an RMA form PDF
 * Returns a Buffer containing the PDF data
 */
export async function generateRMAPdf(data: RMAPdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    try {
      // Header - Company Info
      doc
        .fontSize(18)
        .font("Helvetica-Bold")
        .text(COMPANY_INFO.name, 50, 50);
      
      doc
        .fontSize(9)
        .font("Helvetica")
        .text(COMPANY_INFO.address.street, 50, 72)
        .text(`${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}`, 50, 84)
        .text(`Phone: ${COMPANY_INFO.phone}`, 50, 96)
        .text(`Email: ${COMPANY_INFO.email}`, 50, 108);

      // RMA Title
      doc
        .fontSize(22)
        .font("Helvetica-Bold")
        .text("RETURN MERCHANDISE", 350, 50, { align: "right" })
        .text("AUTHORIZATION (RMA)", 350, 75, { align: "right" });

      // RMA Number Box
      doc
        .rect(400, 105, 162, 35)
        .stroke();
      
      doc
        .fontSize(10)
        .font("Helvetica")
        .text("RMA Number:", 405, 112);
      
      doc
        .fontSize(14)
        .font("Helvetica-Bold")
        .text(data.rmaNumber, 405, 125);

      // Date
      doc
        .fontSize(9)
        .font("Helvetica")
        .text(`Date: ${new Date(data.createdAt).toLocaleDateString()}`, 50, 130);

      // Horizontal line
      doc
        .moveTo(50, 150)
        .lineTo(562, 150)
        .stroke();

      // Customer Information Section
      let y = 165;
      
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("CUSTOMER INFORMATION", 50, y);
      
      y += 20;
      
      // Two columns: Billing and Shipping
      doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("Billing Address:", 50, y)
        .text("Return Shipping Address:", 300, y);
      
      y += 15;
      
      doc
        .fontSize(9)
        .font("Helvetica")
        .text(data.billingName, 50, y)
        .text(data.shippingName, 300, y);
      
      y += 12;
      doc
        .text(data.billingAddress1, 50, y)
        .text(data.shippingAddress1, 300, y);
      
      if (data.billingAddress2 || data.shippingAddress2) {
        y += 12;
        if (data.billingAddress2) doc.text(data.billingAddress2, 50, y);
        if (data.shippingAddress2) doc.text(data.shippingAddress2, 300, y);
      }
      
      y += 12;
      doc
        .text(`${data.billingCity}, ${data.billingState} ${data.billingZip}`, 50, y)
        .text(`${data.shippingCity}, ${data.shippingState} ${data.shippingZip}`, 300, y);
      
      y += 12;
      doc
        .text(data.billingCountry, 50, y)
        .text(data.shippingCountry, 300, y);
      
      y += 20;
      doc
        .text(`Email: ${data.email}`, 50, y)
        .text(`Phone: ${data.phone}`, 300, y);

      // Horizontal line
      y += 25;
      doc
        .moveTo(50, y)
        .lineTo(562, y)
        .stroke();

      // Items Section
      y += 15;
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("ITEMS FOR RETURN/REPAIR", 50, y);
      
      y += 20;
      
      // Items table header
      doc
        .fontSize(9)
        .font("Helvetica-Bold")
        .text("Model #", 50, y)
        .text("Serial #", 130, y)
        .text("Qty", 210, y)
        .text("Problem Description", 240, y);
      
      y += 5;
      doc
        .moveTo(50, y + 10)
        .lineTo(562, y + 10)
        .stroke();
      
      y += 15;
      
      // Items
      doc.font("Helvetica").fontSize(8);
      for (const item of data.items) {
        const startY = y;
        
        doc.text(item.modelNumber, 50, y, { width: 75 });
        doc.text(item.serialNumber || 'N/A', 130, y, { width: 75 });
        doc.text(String(item.quantity), 210, y, { width: 25 });
        
        // Problem description may wrap
        const problemHeight = doc.heightOfString(item.problemDescription, { width: 310 });
        doc.text(item.problemDescription, 240, y, { width: 310 });
        
        y += Math.max(20, problemHeight + 5);
        
        // Add line between items
        if (y < 600) {
          doc
            .moveTo(50, y)
            .lineTo(562, y)
            .strokeColor('#cccccc')
            .stroke()
            .strokeColor('#000000');
          y += 5;
        }
      }

      // Instructions Section
      y += 20;
      if (y > 580) {
        doc.addPage();
        y = 50;
      }
      
      doc
        .moveTo(50, y)
        .lineTo(562, y)
        .stroke();
      
      y += 15;
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("RETURN INSTRUCTIONS", 50, y);
      
      y += 20;
      doc
        .fontSize(9)
        .font("Helvetica");
      
      const instructions = [
        `1. Write your RMA number (${data.rmaNumber}) clearly on the OUTSIDE of the shipping box.`,
        "2. Include a copy of this form inside the package with your items.",
        "3. Pack items securely to prevent damage during shipping.",
        "4. Ship the package to:",
        "",
        `   ${COMPANY_INFO.name}`,
        `   ATTN: RMA Department - ${data.rmaNumber}`,
        `   ${COMPANY_INFO.address.street}`,
        `   ${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}`,
        "",
        "5. We recommend using a trackable shipping method and keeping your tracking number.",
        "6. You will be notified via email once we receive and evaluate your items.",
        "",
        "IMPORTANT: Items sent without an RMA number may be refused or delayed.",
      ];
      
      for (const line of instructions) {
        doc.text(line, 50, y, { width: 500 });
        y += line === "" ? 8 : 14;
      }

      // Warranty Information
      y += 10;
      doc
        .fontSize(9)
        .font("Helvetica-Bold")
        .text("WARRANTY INFORMATION", 50, y);
      
      y += 15;
      doc
        .font("Helvetica")
        .text("• Products are covered by a 1-year limited warranty from the date of purchase.", 50, y);
      y += 12;
      doc.text("• Repairs performed by Sports Radar Ltd carry a 90-day warranty.", 50, y);
      y += 12;
      doc.text("• Damage caused by misuse, accidents, or unauthorized modifications is not covered.", 50, y);
      y += 12;
      doc.text("• If your repair is not covered under warranty, you will be contacted with a repair estimate.", 50, y);

      // Admin Section (if charges exist)
      if (data.charges && data.charges.length > 0) {
        y += 30;
        if (y > 600) {
          doc.addPage();
          y = 50;
        }
        
        doc
          .moveTo(50, y)
          .lineTo(562, y)
          .stroke();
        
        y += 15;
        doc
          .fontSize(11)
          .font("Helvetica-Bold")
          .text("REPAIR CHARGES (FOR OFFICE USE)", 50, y);
        
        y += 20;
        
        // Warranty status
        doc
          .fontSize(9)
          .font("Helvetica")
          .text(`Warranty Status: ${data.isWarrantyCovered ? 'COVERED UNDER WARRANTY' : 'NOT COVERED'}`, 50, y);
        
        if (data.diagnosisNotes) {
          y += 15;
          doc.text(`Diagnosis: ${data.diagnosisNotes}`, 50, y, { width: 500 });
        }
        
        if (data.repairNotes) {
          y += 15;
          doc.text(`Repair Notes: ${data.repairNotes}`, 50, y, { width: 500 });
        }
        
        // Charges table
        y += 20;
        doc
          .font("Helvetica-Bold")
          .text("Item #", 50, y)
          .text("Description", 120, y)
          .text("Qty", 380, y)
          .text("Unit Price", 420, y)
          .text("Total", 500, y);
        
        y += 5;
        doc
          .moveTo(50, y + 10)
          .lineTo(562, y + 10)
          .stroke();
        
        y += 15;
        doc.font("Helvetica");
        
        for (const charge of data.charges) {
          doc
            .text(charge.itemNumber, 50, y)
            .text(charge.description, 120, y, { width: 250 })
            .text(String(charge.quantity), 380, y)
            .text(`$${charge.unitPrice.toFixed(2)}`, 420, y)
            .text(`$${charge.totalPrice.toFixed(2)}`, 500, y);
          y += 15;
        }
        
        // Total
        y += 5;
        doc
          .moveTo(400, y)
          .lineTo(562, y)
          .stroke();
        
        y += 10;
        doc
          .font("Helvetica-Bold")
          .text("TOTAL:", 420, y)
          .text(`$${(data.totalCharges || 0).toFixed(2)}`, 500, y);
      }

      // Footer
      const footerY = 730;
      doc
        .fontSize(8)
        .font("Helvetica")
        .fillColor('#666666')
        .text(
          `RMA Form Generated: ${new Date().toLocaleString()} | ${COMPANY_INFO.name} | ${COMPANY_INFO.website}`,
          50,
          footerY,
          { align: "center", width: 512 }
        );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Generate a simplified RMA label for the box
 */
export async function generateRMALabel(data: { rmaNumber: string; customerName: string }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [288, 432], margin: 20 }); // 4x6 inch label
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    try {
      // Border
      doc.rect(10, 10, 268, 412).stroke();

      // RMA Label Header
      doc
        .fontSize(24)
        .font("Helvetica-Bold")
        .text("RMA RETURN", 20, 30, { align: "center", width: 248 });

      // Large RMA Number
      doc
        .fontSize(32)
        .text(data.rmaNumber, 20, 80, { align: "center", width: 248 });

      // Horizontal line
      doc
        .moveTo(30, 130)
        .lineTo(258, 130)
        .stroke();

      // Ship To
      doc
        .fontSize(12)
        .font("Helvetica")
        .text("SHIP TO:", 30, 150);

      doc
        .fontSize(14)
        .font("Helvetica-Bold")
        .text(COMPANY_INFO.name, 30, 175)
        .text(`ATTN: RMA - ${data.rmaNumber}`, 30, 195);

      doc
        .fontSize(12)
        .font("Helvetica")
        .text(COMPANY_INFO.address.street, 30, 220)
        .text(`${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}`, 30, 240);

      // Horizontal line
      doc
        .moveTo(30, 280)
        .lineTo(258, 280)
        .stroke();

      // From
      doc
        .fontSize(10)
        .text("FROM:", 30, 300);

      doc
        .fontSize(12)
        .text(data.customerName, 30, 320);

      // Instructions
      doc
        .fontSize(9)
        .fillColor('#666666')
        .text("Please write this RMA number on the outside of your shipping box.", 30, 370, { 
          align: "center", 
          width: 228 
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
