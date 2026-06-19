/**
 * Rental Contract PDF Generator
 * Generates legally-binding rental contracts with electronic signatures
 * Self-contained - no external dependencies on hosting platform
 */

import PDFDocument from 'pdfkit';
import { Readable } from 'stream';
import { COMPANY_INFO } from '../shared/constants';

export interface ContractData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  companyName?: string;
  
  // Product details
  productName: string;
  productDescription?: string;
  
  // Rental terms
  startDate: Date;
  endDate: Date;
  rentalPeriodDays: number;
  dailyRate: number;
  weeklyRate?: number;
  deposit: number;
  totalAmount: number;
  
  // Shipping
  shippingAddress: {
    address1: string;
    address2?: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  
  // Equipment condition - Outbound
  hasPreExistingDamage?: boolean;
  outboundConditionNotes?: string;
  outboundConditionPhotos?: string[]; // URLs to photos
  
  // Equipment condition - Customer received
  customerReportedDamage?: boolean;
  customerConditionNotes?: string;
  customerConditionPhotos?: string[]; // URLs to photos
  customerConditionReportedAt?: Date; // When customer uploaded photos
  receivedWithDamageAutoFlagged?: boolean; // True if photos uploaded within 24hrs of delivery
  deliveredAt?: Date; // When equipment was delivered
  
  // Initials for key sections
  financialObligationsInitials?: string; // Typed initials for financial section
  damageInspectionInitials?: string; // Typed initials for damage inspection section
  
  // Signature
  signatureType: 'drawn' | 'typed';
  signatureData: string; // Base64 image or typed name
  signatureIpAddress: string;
  signatureUserAgent?: string;
  signedAt: Date;
  termsVersion: string;
}

// Rental terms and conditions text - function to allow dynamic jurisdiction
function getRentalTerms(): string {
  return `
EQUIPMENT RENTAL AGREEMENT

This Equipment Rental Agreement ("Agreement") is entered into between ${COMPANY_INFO.name} ("Lessor") and the Customer identified below ("Lessee").

1. EQUIPMENT RENTAL
Lessor agrees to rent to Lessee the equipment described in this contract for the rental period specified. The equipment remains the property of Lessor at all times.

2. EQUIPMENT CONDITION DISCLAIMER
Rental equipment may exhibit minor cosmetic wear consistent with normal use, including but not limited to:
- Light surface scratches or scuff marks
- Minor paint chips or finish wear
- Small dents that do not affect functionality
- Normal wear on buttons, switches, or controls
- Fading or discoloration from normal use

Such cosmetic imperfections do not constitute damage and do not affect the equipment's performance or functionality. Equipment is thoroughly tested and certified to be in full working condition before each rental. Any significant pre-existing damage will be documented with photographs by Lessor and noted in this contract prior to shipment.

═══════════════════════════════════════════════════════════════════════════════
                    SECTION REQUIRING INITIALS - DAMAGE INSPECTION
═══════════════════════════════════════════════════════════════════════════════

3. MANDATORY SAME-DAY DAMAGE INSPECTION AND REPORTING

*** LESSEE MUST INITIAL THIS SECTION ***

Upon receiving the rental equipment, Lessee MUST inspect the equipment ON THE SAME DAY OF DELIVERY. If Lessee discovers any damage not already documented by Lessor in this contract, Lessee is REQUIRED to:

(a) Upload photographs of ALL damage through the rental portal WITHIN 12 HOURS of delivery
(b) Provide a written description of each damage item observed
(c) Complete this process THE SAME DAY the equipment is received

The system will automatically record the date and timestamp of all uploaded photographs.

AUTO-VERIFICATION: If photographs are uploaded within 12 hours of the confirmed delivery timestamp, the equipment will be automatically marked as "Received with Pre-Existing Damage" and Lessee will NOT be held responsible for those specific documented damages.

*** CRITICAL WARNING ***
FAILURE TO REPORT: If Lessee fails to inspect, photograph, and report any damage within 12 HOURS of delivery, Lessee ACCEPTS the equipment in its current condition and will be held FULLY RESPONSIBLE for ALL damage found upon return, regardless of when such damage may have actually occurred.

RETURN INSPECTION: Upon return, Lessor will inspect the equipment and compare its condition against:
(a) Lessor's pre-shipment photographs and documentation
(b) Lessee's photographs uploaded upon receipt (if any)

Lessee remains responsible for any NEW damage discovered upon return that differs from or exceeds the damage documented in either party's photographs.

Initials: _______ (By initialing, I acknowledge I have read and understand the 12-hour damage reporting requirement)

═══════════════════════════════════════════════════════════════════════════════

4. RENTAL PERIOD
The rental period begins on the Start Date and ends on the End Date specified in this contract. Equipment must be returned by the end of the rental period.

5. CARE AND USE OF EQUIPMENT
- Lessee shall use the equipment only for its intended purpose
- Lessee shall not modify, alter, or tamper with the equipment
- Lessee shall keep the equipment in a safe and secure location
- Lessee is responsible for any damage, loss, or theft of the equipment during the rental period

6. RETURN OF EQUIPMENT
- Equipment must be returned in the same condition as received, normal wear excepted
- Lessee is responsible for shipping costs to return the equipment
- A prepaid return shipping label will be provided
- Equipment must be properly packaged for safe transport

═══════════════════════════════════════════════════════════════════════════════
                    SECTION REQUIRING INITIALS - FINANCIAL OBLIGATIONS
═══════════════════════════════════════════════════════════════════════════════

7. FINANCIAL OBLIGATIONS AND CHARGES

*** LESSEE MUST INITIAL THIS SECTION ***

By initialing below, Lessee acknowledges and agrees to the following financial terms:

A. RENTAL FEES AND DEPOSIT
   - Lessee agrees to pay the rental fees as specified in this contract
   - A security deposit is required and will be held until equipment is returned in acceptable condition
   - Deposit will be refunded within 5 business days after equipment passes return inspection

B. LATE RETURN CHARGES
   - Equipment returned after the End Date will incur late fees at the DAILY RATE for each day overdue
   - After 3 days overdue, Lessor may charge the card on file for accumulated late fees without further notice
   - Extended late returns (beyond 7 days) may incur additional administrative fees

C. DAMAGE CHARGES
   - Lessee is liable for any damage to the equipment beyond normal wear
   - Damage charges will be assessed based on repair or replacement costs
   - Damage charges will be deducted from the security deposit
   - If damage exceeds the deposit amount, Lessee agrees to pay the additional costs immediately
   - Maximum liability is limited to the full replacement value of the equipment

D. NON-RETURN / FAILURE TO RETURN EQUIPMENT
   - If equipment is not returned within 14 days after the End Date, it will be considered NON-RETURNED
   - Non-returned equipment will result in:
     * Forfeiture of the ENTIRE security deposit
     * Charge to the card on file for the FULL REPLACEMENT VALUE of the equipment
     * Potential collection action and/or criminal theft charges
     * Reporting to credit bureaus if amounts remain unpaid

E. CREDIT CARD AUTHORIZATION
   By signing this agreement, Lessee authorizes Lessor to charge the credit card on file for:
   - Initial rental fees and security deposit
   - Late return fees (daily rate per day overdue)
   - Damage repair or replacement charges
   - Full equipment replacement value if not returned
   - Any other charges incurred under this agreement

Initials: _______ (By initialing, I acknowledge I have read and agree to ALL financial obligations listed above)

═══════════════════════════════════════════════════════════════════════════════

8. LIMITATION OF LIABILITY
Lessor shall not be liable for any indirect, incidental, special, or consequential damages arising from the use of the equipment, including but not limited to loss of profits, business interruption, or loss of data. Lessor's total liability under this Agreement shall not exceed the rental fees actually paid by Lessee. Lessee acknowledges that the equipment is provided "as-is" for the rental period and Lessor makes no warranties, express or implied, regarding the equipment's fitness for any particular purpose beyond its standard intended use.

9. INDEMNIFICATION
Lessee agrees to indemnify, defend, and hold harmless Lessor, its officers, directors, employees, agents, and affiliates from and against any and all claims, damages, losses, costs, and expenses (including reasonable attorneys' fees) arising out of or related to: (a) Lessee's use of the equipment; (b) any breach of this Agreement by Lessee; (c) any injury to persons or damage to property caused by the equipment while in Lessee's possession; or (d) any violation of applicable laws by Lessee in connection with the equipment.

10. INSURANCE
Lessee acknowledges that the equipment is not covered by Lessor's insurance while in Lessee's possession. Lessee is solely responsible for obtaining adequate insurance coverage for the equipment against loss, theft, damage, and liability during the rental period. Upon request, Lessee shall provide proof of such insurance to Lessor. Failure to maintain adequate insurance does not relieve Lessee of liability for loss or damage to the equipment.

11. PROHIBITED USES
Lessee shall NOT use the equipment for any of the following purposes:
- Any illegal activity or in violation of any federal, state, or local laws
- Unauthorized speed enforcement or traffic monitoring without proper legal authority
- Any use that could result in harm to persons or property
- Commercial subletting or re-rental to third parties
- Any use outside the United States without prior written consent from Lessor
- Tampering with, reverse engineering, or attempting to modify the equipment's software or hardware
- Any use in hazardous environments not specified in the equipment's operating manual
Violation of these prohibited uses shall constitute a material breach of this Agreement and may result in immediate termination, forfeiture of deposit, and additional legal action.

12. COMPLIANCE WITH LAWS
Lessee shall comply with all applicable federal, state, and local laws, regulations, and ordinances in connection with the use of the equipment. Lessee is solely responsible for obtaining any permits, licenses, or authorizations required for the intended use of the equipment. Lessor makes no representations regarding the legality of any particular use of the equipment in Lessee's jurisdiction.

13. INSPECTION RIGHTS
Lessor reserves the right to inspect the equipment at any reasonable time during the rental period upon reasonable notice to Lessee. Lessee shall make the equipment available for inspection upon request. If inspection reveals misuse, damage, or violation of this Agreement, Lessor may immediately terminate this Agreement and recover the equipment.

14. SHIPPING DISCLAIMER
Lessor is not responsible for delays caused by shipping carriers, weather conditions, natural disasters, or other circumstances beyond Lessor's control. Estimated delivery dates are not guaranteed. Lessee should plan accordingly and allow buffer time for shipping. Risk of loss transfers to Lessee upon delivery to the carrier for shipment to Lessee, and transfers back to Lessor upon delivery to the carrier for return shipment.

15. FORCE MAJEURE
Neither party shall be liable for any failure or delay in performing their obligations under this Agreement due to circumstances beyond their reasonable control, including but not limited to acts of God, natural disasters, war, terrorism, riots, embargoes, acts of civil or military authorities, fire, floods, accidents, strikes, or shortages of transportation, facilities, fuel, energy, labor, or materials.

16. ASSIGNMENT
Lessee may not assign, transfer, or sublease this Agreement or the equipment, in whole or in part, without the prior written consent of Lessor. Any attempted assignment without such consent shall be void and constitute a material breach of this Agreement.

17. SEVERABILITY
If any provision of this Agreement is held to be invalid, illegal, or unenforceable by a court of competent jurisdiction, such provision shall be modified to the minimum extent necessary to make it valid and enforceable, or if modification is not possible, shall be severed from this Agreement. The remaining provisions shall continue in full force and effect.

18. WAIVER
The failure of either party to enforce any provision of this Agreement shall not constitute a waiver of that party's right to enforce that provision or any other provision in the future. Any waiver must be in writing and signed by the waiving party to be effective.

19. NOTICES
All notices required or permitted under this Agreement shall be in writing and shall be deemed delivered when: (a) delivered personally; (b) sent by confirmed email; (c) sent by certified or registered mail, return receipt requested; or (d) sent by overnight courier with tracking confirmation. Notices shall be sent to the addresses specified in this contract or to such other address as either party may designate in writing.

20. GOVERNING LAW AND JURISDICTION
This Agreement shall be governed by and construed in accordance with the laws of the State of ${COMPANY_INFO.jurisdiction.state}, United States of America, without regard to its conflict of laws principles. Any disputes arising under or in connection with this Agreement shall be subject to the exclusive jurisdiction of the state and federal courts located in ${COMPANY_INFO.jurisdiction.county} County, ${COMPANY_INFO.jurisdiction.state}. The parties hereby consent to the personal jurisdiction of such courts and waive any objection to venue therein.

21. ENTIRE AGREEMENT
This Agreement constitutes the entire agreement between the parties with respect to the subject matter hereof and supersedes all prior and contemporaneous agreements, representations, and understandings, whether written or oral. This Agreement may not be modified or amended except by a written instrument signed by both parties.

22. ELECTRONIC SIGNATURE
The parties agree that this Agreement may be executed electronically and that electronic signatures shall have the same legal effect as original signatures. Lessee acknowledges that by providing an electronic signature below, Lessee is entering into a legally binding agreement.

By signing below, Lessee acknowledges having read, understood, and agreed to all terms and conditions of this Equipment Rental Agreement. Lessee confirms that they have the legal authority to enter into this Agreement and to bind any organization on whose behalf they are signing.
`;
}

export async function generateRentalContractPdf(data: ContractData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'LETTER',
        margins: { top: 50, bottom: 50, left: 50, right: 50 },
        info: {
          Title: `Rental Contract - ${data.orderNumber}`,
          Author: 'Sports Radar Ltd',
          Subject: 'Equipment Rental Agreement',
          Creator: 'Sports Radar Ltd Rental System',
        },
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('SPORTS RADAR LTD', { align: 'center' });
      doc.fontSize(14).font('Helvetica').text('Equipment Rental Contract', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).text(`Contract #: ${data.orderNumber}`, { align: 'center' });
      doc.text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      
      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown();

      // Customer Information Section
      doc.fontSize(12).font('Helvetica-Bold').text('CUSTOMER INFORMATION');
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${data.customerName}`);
      doc.text(`Email: ${data.customerEmail}`);
      if (data.customerPhone) doc.text(`Phone: ${data.customerPhone}`);
      if (data.companyName) doc.text(`Company: ${data.companyName}`);
      
      doc.moveDown();
      doc.text('Shipping Address:');
      doc.text(`  ${data.shippingAddress.address1}`);
      if (data.shippingAddress.address2) doc.text(`  ${data.shippingAddress.address2}`);
      doc.text(`  ${data.shippingAddress.city}, ${data.shippingAddress.state} ${data.shippingAddress.zip}`);
      doc.text(`  ${data.shippingAddress.country}`);

      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown();

      // Equipment Details Section
      doc.fontSize(12).font('Helvetica-Bold').text('EQUIPMENT DETAILS');
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Product: ${data.productName}`);
      if (data.productDescription) {
        doc.text(`Description: ${data.productDescription}`);
      }

      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown();

      // Rental Period Section
      doc.fontSize(12).font('Helvetica-Bold').text('RENTAL PERIOD');
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Start Date: ${data.startDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
      doc.text(`End Date: ${data.endDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
      doc.text(`Duration: ${data.rentalPeriodDays} days`);

      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown();

      // Pricing Section
      doc.fontSize(12).font('Helvetica-Bold').text('PRICING');
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica');
      
      const col1 = 50;
      const col2 = 400;
      
      doc.text('Daily Rate:', col1);
      doc.text(`$${data.dailyRate.toFixed(2)}`, col2, doc.y - 12);
      
      if (data.weeklyRate) {
        doc.text('Weekly Rate:', col1);
        doc.text(`$${data.weeklyRate.toFixed(2)}`, col2, doc.y - 12);
      }
      
      doc.text('Security Deposit:', col1);
      doc.text(`$${data.deposit.toFixed(2)}`, col2, doc.y - 12);
      
      doc.moveDown(0.5);
      doc.font('Helvetica-Bold');
      doc.text('Total Amount Due:', col1);
      doc.text(`$${data.totalAmount.toFixed(2)}`, col2, doc.y - 12);
      doc.font('Helvetica');

      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown();

      // Equipment Condition Section (if any pre-existing damage noted)
      if (data.hasPreExistingDamage || data.customerReportedDamage) {
        doc.fontSize(12).font('Helvetica-Bold').text('EQUIPMENT CONDITION DOCUMENTATION');
        doc.moveDown(0.5);
        doc.fontSize(10).font('Helvetica');
        
        // Outbound condition (admin documented)
        if (data.hasPreExistingDamage) {
          doc.font('Helvetica-Bold').text('Pre-Existing Condition (Documented Before Shipping):');
          doc.font('Helvetica');
          doc.text(data.outboundConditionNotes || 'Minor cosmetic wear noted - see photos below.');
          
          // Add outbound photos as small thumbnails
          if (data.outboundConditionPhotos && data.outboundConditionPhotos.length > 0) {
            doc.moveDown(0.5);
            doc.text('Outbound Condition Photos:', { underline: true });
            doc.moveDown(0.3);
            
            let photoX = 50;
            const photoY = doc.y;
            const photoSize = 80; // Small thumbnail size
            const photoSpacing = 10;
            
            for (let i = 0; i < Math.min(data.outboundConditionPhotos.length, 5); i++) {
              try {
                // Note: In production, you'd fetch the image from URL
                // For now, we'll add a placeholder box with URL reference
                doc.rect(photoX, photoY, photoSize, photoSize).stroke();
                doc.fontSize(6).text(`Photo ${i + 1}`, photoX + 25, photoY + 35);
                photoX += photoSize + photoSpacing;
              } catch (e) {
                // Skip if image fails to load
              }
            }
            doc.y = photoY + photoSize + 10;
          }
          doc.moveDown();
        }
        
        // Customer reported condition
        if (data.customerReportedDamage) {
          doc.font('Helvetica-Bold').text('Customer Reported Condition (Upon Receipt):');
          doc.font('Helvetica');
          
          // Show auto-flag status prominently
          if (data.receivedWithDamageAutoFlagged) {
            doc.moveDown(0.3);
            doc.fillColor('#155724').font('Helvetica-Bold');
            doc.text('[VERIFIED] Photos uploaded within 24 hours of delivery - Customer NOT liable for documented damage');
            doc.fillColor('#000000').font('Helvetica');
            doc.moveDown(0.3);
          } else {
            doc.moveDown(0.3);
            doc.fillColor('#856404').font('Helvetica-Bold');
            doc.text('[LATE REPORT] Photos uploaded more than 24 hours after delivery - Subject to review');
            doc.fillColor('#000000').font('Helvetica');
            doc.moveDown(0.3);
          }
          
          // Show timestamps
          if (data.deliveredAt) {
            doc.text(`Equipment Delivered: ${data.deliveredAt.toLocaleString()}`);
          }
          if (data.customerConditionReportedAt) {
            doc.text(`Damage Reported: ${data.customerConditionReportedAt.toLocaleString()}`);
          }
          doc.moveDown(0.3);
          
          doc.text('Customer Notes:');
          doc.text(data.customerConditionNotes || 'Customer reported damage upon receipt - see photos below.');
          
          // Add customer photos as small thumbnails
          if (data.customerConditionPhotos && data.customerConditionPhotos.length > 0) {
            doc.moveDown(0.5);
            doc.text('Customer Submitted Photos:', { underline: true });
            doc.moveDown(0.3);
            
            let photoX = 50;
            const photoY = doc.y;
            const photoSize = 80;
            const photoSpacing = 10;
            
            for (let i = 0; i < Math.min(data.customerConditionPhotos.length, 5); i++) {
              try {
                doc.rect(photoX, photoY, photoSize, photoSize).stroke();
                doc.fontSize(6).text(`Photo ${i + 1}`, photoX + 25, photoY + 35);
                photoX += photoSize + photoSpacing;
              } catch (e) {
                // Skip if image fails to load
              }
            }
            doc.y = photoY + photoSize + 10;
          }
        }
        
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
        doc.moveDown();
      }

      // Terms and Conditions
      doc.fontSize(12).font('Helvetica-Bold').text('TERMS AND CONDITIONS');
      doc.moveDown(0.5);
      doc.fontSize(8).font('Helvetica');
      doc.text(getRentalTerms().trim(), {
        align: 'justify',
        lineGap: 2,
      });

      // New page for signature
      doc.addPage();

      // Initials Section
      if (data.damageInspectionInitials || data.financialObligationsInitials) {
        doc.fontSize(12).font('Helvetica-Bold').text('INITIALED SECTIONS');
        doc.moveDown();
        doc.fontSize(10).font('Helvetica');
        
        if (data.damageInspectionInitials) {
          doc.text('12-Hour Damage Inspection Requirement:');
          doc.moveDown(0.3);
          doc.rect(50, doc.y, 60, 25).stroke();
          doc.fontSize(14).font('Helvetica-Bold');
          doc.text(data.damageInspectionInitials, 55, doc.y + 5);
          doc.y += 30;
          doc.fontSize(8).font('Helvetica');
          doc.text('(Customer acknowledges the mandatory 12-hour damage reporting window upon receipt of equipment)');
          doc.moveDown();
        }
        
        if (data.financialObligationsInitials) {
          doc.fontSize(10).font('Helvetica');
          doc.text('Financial Obligations (Late Fees, Damage Charges, Non-Return):');
          doc.moveDown(0.3);
          doc.rect(50, doc.y, 60, 25).stroke();
          doc.fontSize(14).font('Helvetica-Bold');
          doc.text(data.financialObligationsInitials, 55, doc.y + 5);
          doc.y += 30;
          doc.fontSize(8).font('Helvetica');
          doc.text('(Customer acknowledges and agrees to all financial obligations including late fees, damage charges, and non-return penalties)');
          doc.moveDown();
        }
        
        doc.moveDown();
        doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
        doc.moveDown();
      }

      // Signature Section
      doc.fontSize(12).font('Helvetica-Bold').text('ELECTRONIC SIGNATURE');
      doc.moveDown();
      
      doc.fontSize(10).font('Helvetica');
      doc.text(`Terms Version: ${data.termsVersion}`);
      doc.text(`Signed Date: ${data.signedAt.toLocaleString()}`);
      doc.text(`IP Address: ${data.signatureIpAddress}`);
      if (data.signatureUserAgent) {
        doc.text(`Browser: ${data.signatureUserAgent.substring(0, 100)}...`);
      }
      
      doc.moveDown();
      doc.text('Customer Signature:');
      doc.moveDown(0.5);

      // Draw signature box
      const sigBoxY = doc.y;
      doc.rect(50, sigBoxY, 300, 100).stroke();

      if (data.signatureType === 'drawn') {
        // Embed the drawn signature image
        try {
          const base64Data = data.signatureData.replace(/^data:image\/\w+;base64,/, '');
          const signatureBuffer = Buffer.from(base64Data, 'base64');
          doc.image(signatureBuffer, 55, sigBoxY + 5, { width: 290, height: 90, fit: [290, 90] });
        } catch (e) {
          doc.fontSize(10).text('[Signature Image]', 100, sigBoxY + 40);
        }
      } else {
        // Display typed signature in cursive-like font
        doc.fontSize(24).font('Helvetica-Oblique');
        doc.text(data.signatureData, 60, sigBoxY + 35);
        doc.font('Helvetica');
      }

      doc.moveDown(8);
      doc.fontSize(10);
      doc.text(`Signed by: ${data.customerName}`);
      doc.text(`Signature Type: ${data.signatureType === 'drawn' ? 'Hand-drawn Electronic Signature' : 'Typed Electronic Signature'}`);

      doc.moveDown(2);
      doc.moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown();

      // Legal Notice
      doc.fontSize(8).font('Helvetica');
      doc.text(
        'This document constitutes a legally binding agreement. The electronic signature above has the same legal effect as a handwritten signature under the Electronic Signatures in Global and National Commerce Act (E-SIGN Act) and the Uniform Electronic Transactions Act (UETA).',
        { align: 'justify' }
      );

      doc.moveDown();
      doc.text(
        `Document ID: ${data.orderNumber}-${Date.now()}`,
        { align: 'center' }
      );

      // Footer
      const footerY = doc.page.height - 50;
      doc.fontSize(8).text(
        `${COMPANY_INFO.name} | ${COMPANY_INFO.website} | ${COMPANY_INFO.emails.support}`,
        50,
        footerY,
        { align: 'center', width: 512 }
      );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}
