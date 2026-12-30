import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_CV_PATH,
  REPO_ROOT,
  SIGNATURE_PATH,
  getSmtpConfig,
  type SmtpConfig,
} from './config.js';
import { createSmtpTransporter } from './transporter.js';

export interface SendEmailInput {
  to: string;
  subject: string;
  body: string;
  from?: string;
  attach?: string[];
  html?: boolean;
}

export interface SendEmailResult {
  messageId: string;
  to: string;
  attachmentsCount: number;
  hasSignature: boolean;
  textBody: string;
  htmlBody: string;
}

function assertValidEmail(email: string): void {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`Invalid recipient email: ${email}`);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\r?\n/g, '<br />');
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(tr|p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function loadSignature(signaturePath: string = SIGNATURE_PATH): string {
  if (!fs.existsSync(signaturePath)) return '';
  return fs.readFileSync(signaturePath, 'utf8').trim();
}

export async function sendEmail(
  input: SendEmailInput,
  config: SmtpConfig = getSmtpConfig(),
): Promise<SendEmailResult> {
  assertValidEmail(input.to);

  if (config.blockedEmails.has(input.to.toLowerCase())) {
    throw new Error(`Blocked self-send to ${input.to}`);
  }

  const requestedAttachments =
    input.attach && input.attach.length > 0 ? input.attach : [DEFAULT_CV_PATH];

  const attachments = requestedAttachments.map((filePath) => {
    const resolved = path.resolve(REPO_ROOT, filePath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Attachment not found: ${resolved}`);
    }
    return {
      filename: path.basename(resolved),
      path: resolved,
    };
  });

  const signatureHtml = loadSignature();
  const baseHtml = input.html
    ? input.body
    : `<div style="font-family: Arial, sans-serif; font-size: 14px; color: #222; line-height: 1.5;">${escapeHtml(input.body)}</div>`;

  const html = signatureHtml
    ? `${baseHtml}\n<br /><br />\n${signatureHtml}`
    : baseHtml;

  const text = signatureHtml
    ? `${input.body}\n\n--\n${stripHtmlToText(signatureHtml)}`
    : input.body;

  const transporter = createSmtpTransporter(config);
  const info = await transporter.sendMail({
    from: input.from || config.user,
    to: input.to,
    subject: input.subject,
    text,
    html,
    attachments,
  });

  return {
    messageId: info.messageId,
    to: input.to,
    attachmentsCount: attachments.length,
    hasSignature: Boolean(signatureHtml),
    textBody: text,
    htmlBody: html,
  };
}
