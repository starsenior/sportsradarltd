/**
 * Server Error Notifications
 * Sends email notifications to admin when critical errors occur
 */

import { sendEmail } from './smtp-email';
import { COMPANY_INFO } from '../shared/constants';

export interface ServerError {
  type: 'database' | 'payment' | 'shipping' | 'email' | 'general';
  message: string;
  stack?: string;
  context?: Record<string, any>;
}

/**
 * Send email notification for server errors
 */
export async function notifyServerError(error: ServerError): Promise<boolean> {
  const typeEmojis: Record<ServerError['type'], string> = {
    database: '🗄️',
    payment: '💳',
    shipping: '📦',
    email: '📧',
    general: '⚠️',
  };

  const emoji = typeEmojis[error.type] || '⚠️';
  const timestamp = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });

  const contextHTML = error.context 
    ? `
      <h3>Context:</h3>
      <pre style="background: #f3f4f6; padding: 10px; border-radius: 5px; overflow-x: auto;">${JSON.stringify(error.context, null, 2)}</pre>
    `
    : '';

  const stackHTML = error.stack
    ? `
      <h3>Stack Trace:</h3>
      <pre style="background: #f3f4f6; padding: 10px; border-radius: 5px; overflow-x: auto; font-size: 12px;">${error.stack}</pre>
    `
    : '';

  try {
    return await sendEmail({
      to: COMPANY_INFO.emails.admin,
      subject: `${emoji} Server Error: ${error.type.toUpperCase()}`,
      html: `
        <h2 style="color: #dc2626;">${emoji} Server Error Detected</h2>
        <p><strong>Type:</strong> ${error.type.toUpperCase()}</p>
        <p><strong>Time:</strong> ${timestamp} EST</p>
        <p><strong>Message:</strong></p>
        <div style="background: #fee2e2; border-left: 4px solid #dc2626; padding: 15px; margin: 15px 0;">
          ${error.message}
        </div>
        ${contextHTML}
        ${stackHTML}
        <p style="margin-top: 20px; padding: 15px; background: #fef3c7; border-left: 4px solid #f59e0b;">
          <strong>⚠️ Action Required:</strong> Please investigate this error immediately to prevent service disruption.
        </p>
      `,
    });
  } catch (emailError: any) {
    console.error('Failed to send server error notification email:', emailError.message);
    return false;
  }
}

/**
 * Wrap async functions with error notification
 */
export function withErrorNotification<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  errorType: ServerError['type'],
  context?: Record<string, any>
): T {
  return (async (...args: any[]) => {
    try {
      return await fn(...args);
    } catch (error: any) {
      // Send error notification
      await notifyServerError({
        type: errorType,
        message: error.message || 'Unknown error',
        stack: error.stack,
        context: {
          ...context,
          arguments: args,
        },
      });
      
      // Re-throw the error
      throw error;
    }
  }) as T;
}

/**
 * Log and notify critical errors
 */
export async function logCriticalError(
  type: ServerError['type'],
  message: string,
  error?: Error,
  context?: Record<string, any>
): Promise<void> {
  console.error(`[CRITICAL ERROR] ${type.toUpperCase()}: ${message}`, error);
  
  await notifyServerError({
    type,
    message,
    stack: error?.stack,
    context,
  });
}
