import PDFDocument from "pdfkit";
import { COMPANY_INFO } from "../shared/constants";
import type { Order, OrderItem, Customer } from "../drizzle/schema";

interface PackingSlipData {
  order: Order;
  customer: Customer;
  items: Array<OrderItem & { productName: string }>;
}

/**
 * Generate a packing slip PDF for an order
 * Returns a Buffer containing the PDF data
 */
export async function generatePackingSlip(data: PackingSlipData): Promise<Buffer> {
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

      // Packing Slip Title
      doc
        .fontSize(24)
        .font("Helvetica-Bold")
        .text("PACKING SLIP", 400, 50, { align: "right" });

      // Order Details (Right side)
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Order #: ${data.order.orderNumber}`, 400, 85, { align: "right" })
        .text(`Order Date: ${new Date(data.order.createdAt).toLocaleDateString()}`, 400, 100, { align: "right" });

      // Customer Info Section
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("CUSTOMER:", 50, 170);

      let customerY = 190;
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(data.customer.name, 50, customerY);
      
      customerY += 15;
      
      if (data.customer.companyName) {
        doc.text(data.customer.companyName, 50, customerY);
        customerY += 15;
      }
      
      doc.text(data.customer.email, 50, customerY);
      customerY += 15;
      
      if (data.customer.phone) {
        doc.text(data.customer.phone, 50, customerY);
        customerY += 15;
      }

      // Ship To Section (Prominent)
      doc
        .fontSize(14)
        .font("Helvetica-Bold")
        .text("SHIP TO:", 50, customerY + 10);

      let shipToY = customerY + 35;
      doc
        .fontSize(12)
        .font("Helvetica")
        .text(data.order.shippingName, 50, shipToY);
      
      shipToY += 20;
      
      if (data.order.shippingCompanyName) {
        doc.text(data.order.shippingCompanyName, 50, shipToY);
        shipToY += 20;
      }
      
      doc.text(data.order.shippingAddress1, 50, shipToY);
      shipToY += 20;
      
      if (data.order.shippingAddress2) {
        doc.text(data.order.shippingAddress2, 50, shipToY);
        shipToY += 20;
      }
      
      doc.text(
        `${data.order.shippingCity}, ${data.order.shippingState} ${data.order.shippingZip}`,
        50,
        shipToY
      );
      shipToY += 20;
      
      doc.text(data.order.shippingCountry, 50, shipToY);
      shipToY += 20;

      // Payment Method & Shipping Method (Right side)
      let rightColY = 170;
      
      doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("PAYMENT METHOD:", 300, rightColY);
      
      doc
        .font("Helvetica")
        .text(
          data.order.paymentMethod || "Credit Card",
          300,
          rightColY + 15
        );
      
      rightColY += 45;
      
      if (data.order.shippingMethod || data.order.shippingService) {
        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .text("SHIPPING METHOD:", 300, rightColY);
        
        doc
          .font("Helvetica")
          .text(
            data.order.shippingService || data.order.shippingMethod || "Standard",
            300,
            rightColY + 15
          );
        
        rightColY += 45;
      }

      // Tracking Number (if available)
      if (data.order.trackingNumber) {
        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .text("TRACKING NUMBER:", 300, rightColY);
        
        doc
          .fontSize(11)
          .font("Helvetica")
          .text(data.order.trackingNumber, 300, rightColY + 15);
        
        let trackingY = rightColY + 30;
        
        if (data.order.trackingCarrier) {
          doc
            .fontSize(9)
            .text(`Carrier: ${data.order.trackingCarrier}`, 300, trackingY);
          trackingY += 15;
        }
        
        if (data.order.deliveryDate) {
          doc
            .fontSize(9)
            .text(`Delivered: ${new Date(data.order.deliveryDate).toLocaleDateString()}`, 300, trackingY);
        }
      }

      // Items Table
      const tableTop = Math.max(shipToY, rightColY) + 40;
      
      // Table Header
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("Item Description", 50, tableTop)
        .text("Quantity", 450, tableTop, { width: 100, align: "center" });

      // Draw line under header
      doc
        .strokeColor("#aaaaaa")
        .lineWidth(2)
        .moveTo(50, tableTop + 18)
        .lineTo(550, tableTop + 18)
        .stroke();

      // Table Items
      let yPosition = tableTop + 30;
      
      data.items.forEach((item, index) => {
        if (yPosition > 700) {
          doc.addPage();
          yPosition = 50;
        }

        // Alternate row background for readability
        if (index % 2 === 0) {
          doc
            .rect(50, yPosition - 5, 500, 30)
            .fillColor("#f5f5f5")
            .fill();
        }

        doc
          .fillColor("#000000")
          .fontSize(11)
          .font("Helvetica")
          .text(item.productName, 55, yPosition, { width: 380 })
          .fontSize(12)
          .font("Helvetica-Bold")
          .text(item.quantity.toString(), 450, yPosition, { width: 100, align: "center" });

        yPosition += 35;
      });

      // Draw line after items
      doc
        .strokeColor("#aaaaaa")
        .lineWidth(2)
        .moveTo(50, yPosition - 5)
        .lineTo(550, yPosition - 5)
        .stroke();

      yPosition += 20;

      // Total Items Count
      const totalItems = data.items.reduce((sum, item) => sum + item.quantity, 0);
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text(`Total Items: ${totalItems}`, 50, yPosition);

      // Special Instructions (if any)
      if (data.order.notes) {
        yPosition += 40;
        doc
          .fontSize(11)
          .font("Helvetica-Bold")
          .text("SPECIAL INSTRUCTIONS:", 50, yPosition);
        
        doc
          .fontSize(10)
          .font("Helvetica")
          .text(data.order.notes, 50, yPosition + 20, { width: 500 });
      }

      // Signature Section
      yPosition = 680;
      doc
        .fontSize(10)
        .font("Helvetica")
        .text("Received by:", 50, yPosition)
        .text("_________________________________", 150, yPosition)
        .text("Date:", 400, yPosition)
        .text("_______________", 440, yPosition);

      // Footer
      doc
        .fontSize(9)
        .font("Helvetica")
        .text(
          "Please inspect your order upon delivery. Contact us immediately if there are any issues.",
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
