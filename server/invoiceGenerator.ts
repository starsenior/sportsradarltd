import PDFDocument from "pdfkit";
import { COMPANY_INFO } from "../shared/constants";
import type { Order, OrderItem, Customer } from "../drizzle/schema";

interface InvoiceData {
  order: Order;
  customer: Customer;
  items: Array<OrderItem & { productName: string }>;
}

/**
 * Generate an invoice PDF for an order
 * Returns a Buffer containing the PDF data
 */
export async function generateInvoice(data: InvoiceData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    try {
      // Header - Company Info
      doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .text(COMPANY_INFO.name, 50, 50);
      
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(COMPANY_INFO.tagline, 50, 75);

      doc
        .fontSize(9)
        .text(COMPANY_INFO.address.street, 50, 95)
        .text(`${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}`, 50, 107)
        .text(COMPANY_INFO.phone, 50, 119)
        .text(COMPANY_INFO.email, 50, 131);

      // Invoice Title
      doc
        .fontSize(24)
        .font("Helvetica-Bold")
        .text("INVOICE", 400, 50, { align: "right" });

      // Invoice Details (Right side)
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Invoice #: ${data.order.orderNumber}`, 400, 85, { align: "right" })
        .text(`Order #: ${data.order.orderNumber}`, 400, 100, { align: "right" })
        .text(`Order Date: ${new Date(data.order.createdAt).toLocaleDateString()}`, 400, 115, { align: "right" })
        .text(`Status: ${data.order.status.toUpperCase()}`, 400, 130, { align: "right" });

      // Bill To Section
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("BILL TO:", 50, 170);

      let billToY = 190;
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(data.customer.name, 50, billToY);
      
      billToY += 15;
      
      // Company name if exists
      if (data.customer.companyName) {
        doc.text(data.customer.companyName, 50, billToY);
        billToY += 15;
      }
      
      // Billing address
      if (data.order.billingAddress1) {
        doc.text(data.order.billingAddress1, 50, billToY);
        billToY += 15;
        
        if (data.order.billingAddress2) {
          doc.text(data.order.billingAddress2, 50, billToY);
          billToY += 15;
        }
        
        doc.text(
          `${data.order.billingCity}, ${data.order.billingState} ${data.order.billingZip}`,
          50,
          billToY
        );
        billToY += 15;
      }
      
      // Contact info
      doc.text(data.customer.email, 50, billToY);
      billToY += 15;
      
      if (data.customer.phone) {
        doc.text(data.customer.phone, 50, billToY);
        billToY += 15;
      }

      // Ship To Section
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("SHIP TO:", 300, 170);

      let shipToY = 190;
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(data.order.shippingName, 300, shipToY);
      
      shipToY += 15;
      
      // Company name if different from billing
      if (data.order.shippingCompanyName) {
        doc.text(data.order.shippingCompanyName, 300, shipToY);
        shipToY += 15;
      }
      
      doc.text(data.order.shippingAddress1, 300, shipToY);
      shipToY += 15;
      
      if (data.order.shippingAddress2) {
        doc.text(data.order.shippingAddress2, 300, shipToY);
        shipToY += 15;
      }
      
      doc.text(
        `${data.order.shippingCity}, ${data.order.shippingState} ${data.order.shippingZip}`,
        300,
        shipToY
      );
      shipToY += 15;
      
      doc.text(data.order.shippingCountry, 300, shipToY);
      shipToY += 15;

      // Payment Method
      const paymentMethodY = Math.max(billToY, shipToY) + 10;
      doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("PAYMENT METHOD:", 50, paymentMethodY);
      
      doc
        .font("Helvetica")
        .text(
          data.order.paymentMethod || "Credit Card",
          50,
          paymentMethodY + 15
        );

      // Tracking Number (if available)
      if (data.order.trackingNumber) {
        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .text("TRACKING:", 300, paymentMethodY);
        
        doc
          .font("Helvetica")
          .text(
            `${data.order.trackingCarrier || ""} ${data.order.trackingNumber}`,
            300,
            paymentMethodY + 15
          );
        
        if (data.order.deliveryDate) {
          doc
            .fontSize(9)
            .text(
              `Delivered: ${new Date(data.order.deliveryDate).toLocaleDateString()}`,
              300,
              paymentMethodY + 30
            );
        }
      }

      // Items Table
      const tableTop = 360;
      
      // Table Header
      doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("Item", 50, tableTop)
        .text("Qty", 320, tableTop, { width: 50, align: "center" })
        .text("Price", 380, tableTop, { width: 80, align: "right" })
        .text("Total", 470, tableTop, { width: 80, align: "right" });

      // Draw line under header
      doc
        .strokeColor("#aaaaaa")
        .lineWidth(1)
        .moveTo(50, tableTop + 15)
        .lineTo(550, tableTop + 15)
        .stroke();

      // Table Items
      let yPosition = tableTop + 25;
      
      data.items.forEach((item) => {
        if (yPosition > 700) {
          doc.addPage();
          yPosition = 50;
        }

        doc
          .fontSize(10)
          .font("Helvetica")
          .text(item.productName, 50, yPosition, { width: 250 })
          .text(item.quantity.toString(), 320, yPosition, { width: 50, align: "center" })
          .text(`$${Number(item.productPrice).toFixed(2)}`, 380, yPosition, { width: 80, align: "right" })
          .text(`$${Number(item.subtotal).toFixed(2)}`, 470, yPosition, { width: 80, align: "right" });

        yPosition += 25;
      });

      // Draw line before totals
      doc
        .strokeColor("#aaaaaa")
        .lineWidth(1)
        .moveTo(50, yPosition)
        .lineTo(550, yPosition)
        .stroke();

      yPosition += 15;

      // Totals Section
      doc
        .fontSize(10)
        .font("Helvetica")
        .text("Subtotal:", 380, yPosition, { width: 90, align: "right" })
        .text(`$${Number(data.order.subtotal).toFixed(2)}`, 470, yPosition, { width: 80, align: "right" });

      yPosition += 20;

      doc
        .text("Shipping:", 380, yPosition, { width: 90, align: "right" })
        .text(`$${Number(data.order.shippingCost).toFixed(2)}`, 470, yPosition, { width: 80, align: "right" });

      yPosition += 20;

      doc
        .text("Tax:", 380, yPosition, { width: 90, align: "right" })
        .text(`$${Number(data.order.tax).toFixed(2)}`, 470, yPosition, { width: 80, align: "right" });

      yPosition += 25;

      // Total
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("TOTAL:", 380, yPosition, { width: 90, align: "right" })
        .text(`$${Number(data.order.total).toFixed(2)}`, 470, yPosition, { width: 80, align: "right" });

      // Payment Status
      yPosition += 30;
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(
          `Payment Status: ${data.order.paymentStatus || "Paid"}`,
          380,
          yPosition,
          { width: 170, align: "right" }
        );

      // Footer
      doc
        .fontSize(9)
        .font("Helvetica")
        .text(
          "Thank you for your business!",
          50,
          750,
          { align: "center", width: 500 }
        );

      doc
        .fontSize(8)
        .text(
          `${COMPANY_INFO.name} | ${COMPANY_INFO.phone} | ${COMPANY_INFO.email}`,
          50,
          765,
          { align: "center", width: 500 }
        );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
