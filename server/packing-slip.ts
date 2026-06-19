import { jsPDF } from "jspdf";
import { COMPANY_INFO } from "../shared/companyInfo";
import fs from "fs";
import path from "path";

interface PackingSlipItem {
  productName: string;
  quantity: number;
  price: number;
}

interface PackingSlipData {
  orderNumber: string;
  orderDate: Date;
  customerName: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  items: PackingSlipItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
}

export function generatePackingSlipPDF(data: PackingSlipData): Buffer {
  const doc = new jsPDF();
  
  // Add company logo
  const logoPath = path.join(process.cwd(), "client/public/logo.jpg");
  if (fs.existsSync(logoPath)) {
    const logoData = fs.readFileSync(logoPath, { encoding: "base64" });
    doc.addImage(`data:image/jpeg;base64,${logoData}`, "JPEG", 15, 10, 30, 15);
  }

  // Company information (top right)
  doc.setFontSize(10);
  doc.text(COMPANY_INFO.name, 200, 15, { align: "right" });
  doc.text(COMPANY_INFO.address.street, 200, 20, { align: "right" });
  doc.text(`${COMPANY_INFO.address.city}, ${COMPANY_INFO.address.state} ${COMPANY_INFO.address.zip}`, 200, 25, { align: "right" });
  doc.text(`Phone: ${COMPANY_INFO.phone}`, 200, 30, { align: "right" });
  doc.text(`Email: ${COMPANY_INFO.email}`, 200, 35, { align: "right" });

  // Packing Slip title
  doc.setFontSize(20);
  doc.setFont(undefined, "bold");
  doc.text("PACKING SLIP", 105, 50, { align: "center" });

  // Order information
  doc.setFontSize(10);
  doc.setFont(undefined, "normal");
  doc.text(`Order Number: ${data.orderNumber}`, 15, 65);
  doc.text(`Order Date: ${data.orderDate.toLocaleDateString()}`, 15, 70);

  // Shipping address
  doc.setFont(undefined, "bold");
  doc.text("Ship To:", 15, 85);
  doc.setFont(undefined, "normal");
  doc.text(data.customerName, 15, 90);
  doc.text(data.shippingAddress.line1, 15, 95);
  if (data.shippingAddress.line2) {
    doc.text(data.shippingAddress.line2, 15, 100);
  }
  doc.text(
    `${data.shippingAddress.city}, ${data.shippingAddress.state} ${data.shippingAddress.zip}`,
    15,
    data.shippingAddress.line2 ? 105 : 100
  );
  doc.text(data.shippingAddress.country, 15, data.shippingAddress.line2 ? 110 : 105);

  // Items table header
  const tableStartY = data.shippingAddress.line2 ? 125 : 120;
  doc.setFont(undefined, "bold");
  doc.text("Item Description", 15, tableStartY);
  doc.text("Qty", 130, tableStartY, { align: "center" });
  doc.text("Price", 160, tableStartY, { align: "right" });
  doc.text("Total", 195, tableStartY, { align: "right" });

  // Draw line under header
  doc.line(15, tableStartY + 2, 195, tableStartY + 2);

  // Items
  doc.setFont(undefined, "normal");
  let yPos = tableStartY + 10;
  
  data.items.forEach((item) => {
    const itemTotal = item.quantity * item.price;
    
    doc.text(item.productName, 15, yPos);
    doc.text(item.quantity.toString(), 130, yPos, { align: "center" });
    doc.text(`$${item.price.toFixed(2)}`, 160, yPos, { align: "right" });
    doc.text(`$${itemTotal.toFixed(2)}`, 195, yPos, { align: "right" });
    
    yPos += 8;
  });

  // Draw line before totals
  yPos += 5;
  doc.line(130, yPos, 195, yPos);

  // Totals
  yPos += 8;
  doc.text("Subtotal:", 130, yPos);
  doc.text(`$${data.subtotal.toFixed(2)}`, 195, yPos, { align: "right" });

  yPos += 6;
  doc.text("Sales Tax:", 130, yPos);
  doc.text(`$${data.tax.toFixed(2)}`, 195, yPos, { align: "right" });

  yPos += 6;
  doc.text("Shipping:", 130, yPos);
  doc.text(`$${data.shipping.toFixed(2)}`, 195, yPos, { align: "right" });

  // Draw line before grand total
  yPos += 2;
  doc.line(130, yPos, 195, yPos);

  // Grand total
  yPos += 8;
  doc.setFont(undefined, "bold");
  doc.setFontSize(12);
  doc.text("TOTAL:", 130, yPos);
  doc.text(`$${data.total.toFixed(2)}`, 195, yPos, { align: "right" });

  // Footer message
  doc.setFontSize(10);
  doc.setFont(undefined, "italic");
  doc.text("Thank you for your business!", 105, 280, { align: "center" });

  // Return PDF as buffer
  return Buffer.from(doc.output("arraybuffer"));
}
