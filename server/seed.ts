import crypto from 'node:crypto';
import type { CreationSource, SopStatus } from './types.js';

export interface SampleSopSeed {
  title: string;
  description: string;
  category: string;
  estimated_minutes: number;
  status: SopStatus;
  creation_source: CreationSource;
  steps: { title: string; instructions: string }[];
}

export const SAMPLE_SOPS: SampleSopSeed[] = [
  {
    title: 'Employee Onboarding',
    description:
      'Standardized new-hire onboarding checklist covering document verification, IT provisioning, compliance training, and first-week team alignment.',
    category: 'HR',
    estimated_minutes: 45,
    status: 'published',
    creation_source: 'sample',
    steps: [
      {
        title: 'Verify identity and tax documents',
        instructions:
          'Collect signed offer letter, government-issued ID, PAN/tax forms, and bank details in the HRIS portal before Day 1.',
      },
      {
        title: 'Provision Google Workspace and Slack accounts',
        instructions:
          'Create corporate email, enforce 2FA, and add the new hire to #general, #announcements, and their department channel.',
      },
      {
        title: 'Assign laptop and security baseline',
        instructions:
          'Confirm full-disk encryption, password manager enrollment, and MDM policy compliance on the issued device.',
      },
      {
        title: 'Complete information security & expense policy briefing',
        instructions:
          'Walk through acceptable use, phishing reporting, and corporate expense reimbursement guidelines.',
      },
      {
        title: 'Schedule manager 1:1 and buddy introduction',
        instructions:
          'Book a 30-minute Day 1 welcome sync with the hiring manager and assign an onboarding buddy for the first two weeks.',
      },
      {
        title: 'Confirm first-week milestones',
        instructions:
          'Document 30/60/90-day objectives in the workspace tracker and share access to relevant project boards.',
      },
    ],
  },
  {
    title: 'Expense Reimbursement',
    description:
      'Step-by-step finance workflow for reviewing, approving, and settling employee out-of-pocket business expense claims.',
    category: 'Finance',
    estimated_minutes: 20,
    status: 'published',
    creation_source: 'sample',
    steps: [
      {
        title: 'Verify itemized GST/tax invoice attachment',
        instructions:
          'Confirm the submitted claim includes a legible vendor invoice showing date, vendor name, tax breakdown, and total amount.',
      },
      {
        title: 'Check category limits and policy compliance',
        instructions:
          'Validate travel, meal, or software spend against department monthly caps and pre-approval rules.',
      },
      {
        title: 'Confirm manager sign-off',
        instructions:
          'Ensure the claimant’s reporting manager has approved the cost center allocation in writing or in the expense queue.',
      },
      {
        title: 'Process payout in Friday batch',
        instructions:
          'Queue approved claims for ACH/NEFT settlement and record the payout reference ID.',
      },
    ],
  },
  {
    title: 'Customer Complaint Resolution',
    description:
      'Support escalation playbook for triaging, investigating, and resolving high-priority customer issues within SLA.',
    category: 'Customer Support',
    estimated_minutes: 30,
    status: 'draft',
    creation_source: 'sample',
    steps: [
      {
        title: 'Acknowledge receipt within 1 hour',
        instructions:
          'Send a personalized response confirming ticket ownership, summarizing the reported issue, and setting a follow-up window.',
      },
      {
        title: 'Reproduce issue and gather telemetry',
        instructions:
          'Check account logs, recent deployments, and billing events to isolate root cause without requesting redundant customer info.',
      },
      {
        title: 'Coordinate remediation or credit approval',
        instructions:
          'Escalate engineering bugs to on-call or obtain finance sign-off for service credits if SLA was breached.',
      },
      {
        title: 'Deliver resolution and confirm customer satisfaction',
        instructions:
          'Explain the fix clearly, verify the customer can complete their workflow, and log a post-mortem tag.',
      },
    ],
  },
  {
    title: 'IT Security Checklist',
    description:
      'Monthly operational security audit covering access reviews, dependency patching, backup verification, and secret rotation.',
    category: 'IT & Security',
    estimated_minutes: 35,
    status: 'draft',
    creation_source: 'sample',
    steps: [
      {
        title: 'Audit active SSO and admin permissions',
        instructions:
          'Review all workspace administrators, revoke stale contractor accounts, and confirm MFA enforcement across all users.',
      },
      {
        title: 'Review production dependency advisories',
        instructions:
          'Run security audit scans on core repositories and schedule critical CVE patches within 48 hours.',
      },
      {
        title: 'Test automated database backup restore',
        instructions:
          'Restore the latest snapshot into an isolated staging database and verify table row counts and integrity.',
      },
      {
        title: 'Verify API key and webhook secret rotation',
        instructions:
          'Confirm no long-lived credentials are stored in source control and rotate any keys older than 90 days.',
      },
    ],
  },
];

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function generateShareToken(): string {
  return crypto.randomBytes(18).toString('base64url');
}
