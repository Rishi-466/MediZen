
import { SaleRecord } from '../types';

/**
 * MEDIZEN MAIL GATEWAY v2.2 - POWERED BY RESEND (CORS-READY)
 * API Key: re_LmDhZRpB_A2kmnxNLS2EQsocWpKeo21VB
 */

const RESEND_API_KEY = 're_LmDhZRpB_A2kmnxNLS2EQsocWpKeo21VB';
const OWNER_EMAIL = 'nanilucky1103@gmail.com';

/**
 * Resend strictly requires a verified domain to send from a custom email.
 * If you haven't verified 'gmail.com' in Resend (which isn't possible), 
 * you MUST use 'onboarding@resend.dev' as the sender for testing.
 */
const FROM_EMAIL = 'onboarding@resend.dev'; 

/**
 * Internal helper to dispatch emails via Resend API using a CORS proxy.
 */
const dispatchEmail = async (to: string, subject: string, html: string) => {
    try {
        const targetUrl = 'https://api.resend.com/emails';
        const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`;

        const response = await fetch(proxyUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${RESEND_API_KEY}`
            },
            body: JSON.stringify({
                from: FROM_EMAIL,
                to: [to],
                subject: subject,
                html: html
            })
        });

        const result = await response.json();
        if (!response.ok) {
            console.error('[Resend API Error]', result);
            return false;
        }
        console.log(`[Resend Success] Email dispatched to ${to}. ID: ${result.id}`);
        return true;
    } catch (error) {
        console.error('[Resend Network Error]:', error);
        return false;
    }
};

export const generateHtmlReceipt = (saleItems: SaleRecord[], totals: { amount: number, id: string }) => {
    const sale = saleItems[0]; 
    const itemsHtml = saleItems.map(item => `
        <tr style="border-bottom: 1px solid #edf2f7;">
            <td style="padding: 12px 0; font-size: 13px; color: #2d3748;">
                <strong style="color: #0f172a;">${item.medicine_name}</strong><br/>
                <span style="font-size: 10px; color: #718096; text-transform: uppercase;">Batch: ${item.batch_no}</span>
            </td>
            <td style="padding: 12px 0; font-size: 13px; color: #2d3748; text-align: center;">${item.quantity_sold}</td>
            <td style="padding: 12px 0; font-size: 13px; color: #2d3748; text-align: right; font-family: monospace;">
                ₹${item.final_price.toFixed(2)}
            </td>
        </tr>
    `).join('');

    return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: sans-serif; background-color: #f8fafc; padding: 40px 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; overflow: hidden; border: 1px solid #e2e8f0;">
            <div style="background: #0f172a; padding: 40px; text-align: center; color: white;">
                <h1 style="margin: 0;">MediZen</h1>
                <p style="margin: 5px 0 0; color: #2dd4bf; font-size: 12px; font-weight: bold;">Clinical Receipt</p>
            </div>
            <div style="padding: 40px;">
                <p><strong>Patient:</strong> ${sale.customer_name}</p>
                <p><strong>Bill ID:</strong> ${totals.id}</p>
                <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                    <tr style="border-bottom: 2px solid #f1f5f9;">
                        <th style="text-align: left;">Item</th>
                        <th style="text-align: center;">Qty</th>
                        <th style="text-align: right;">Total</th>
                    </tr>
                    ${itemsHtml}
                </table>
                <div style="margin-top: 30px; text-align: right; border-top: 2px solid #f1f5f9; padding-top: 20px;">
                    <p style="font-size: 24px; font-weight: bold;">Total: ₹${totals.amount.toFixed(2)}</p>
                </div>
            </div>
        </div>
    </body>
    </html>`;
};

/**
 * Sends a patient receipt mail
 */
export const sendMedicalEmail = async (saleItems: SaleRecord[], ownerToken: string): Promise<boolean> => {
    const sale = saleItems[0];
    if (!sale.customer_email) return false;
    const totalAmount = saleItems.reduce((acc, item) => acc + item.final_price, 0);
    const htmlContent = generateHtmlReceipt(saleItems, { amount: totalAmount, id: sale.sale_id });
    return await dispatchEmail(sale.customer_email, `Digital Receipt: ${sale.sale_id}`, htmlContent);
};

/**
 * Sends a notification to the owner whenever stock is reduced
 */
export const sendOwnerStockAlert = async (medicineName: string, currentStock: number, batchNo: string, reducedBy: number): Promise<boolean> => {
    const isCritical = currentStock <= 30;
    const htmlContent = `
    <div style="font-family: sans-serif; padding: 25px; border: 2px solid ${isCritical ? '#f43f5e' : '#2dd4bf'}; border-radius: 16px; background-color: #fafafa;">
        <h2 style="color: ${isCritical ? '#e11d48' : '#0f172a'}; margin-top: 0;">
            ${isCritical ? '🚨 CRITICAL STOCK ALERT' : '📦 INVENTORY REDUCTION LOG'}
        </h2>
        <p>A sale was just completed. Here is the stock status for your registry:</p>
        <div style="background: #ffffff; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0;">
            <p style="margin: 0 0 10px 0;"><strong>Medicine:</strong> ${medicineName}</p>
            <p style="margin: 0 0 10px 0;"><strong>Units Reduced:</strong> <span style="color: #64748b; font-weight: bold;">-${reducedBy}</span></p>
            <p style="margin: 0 0 10px 0;"><strong>Remaining Stock:</strong> <span style="${isCritical ? 'color: #e11d48;' : 'color: #14b8a6;'} font-weight: bold; font-size: 18px;">${currentStock} UNITS</span></p>
            <p style="margin: 0;"><strong>Batch Code:</strong> ${batchNo}</p>
        </div>
        ${isCritical ? '<p style="color: #e11d48; font-weight: bold; font-size: 12px;">ACTION REQUIRED: Item has reached hazard level.</p>' : ''}
        <p style="font-size: 11px; color: #94a3b8; margin-top: 20px;">Automated MediZen Ledger Notification • nanilucky1103@gmail.com</p>
    </div>`;
    
    return await dispatchEmail(OWNER_EMAIL, `${isCritical ? 'HAZARD' : 'LOG'}: Stock Reduced for ${medicineName}`, htmlContent);
};
