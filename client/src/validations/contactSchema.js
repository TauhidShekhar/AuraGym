import { z } from 'zod';

export const FORM_TYPE_OPTIONS = [
  { value: 'contact', label: 'General Contact Inquiry' },
  { value: 'membership', label: 'Membership / Join Inquiry' },
  { value: 'trainer', label: 'Trainer Consultation' },
  { value: 'personal-training', label: 'Personal Training Inquiry' },
  { value: 'feedback', label: 'Member / Visitor Feedback' },
];

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80, 'Name is too long'),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^[+]?[\d\s()-]{8,16}$/.test(val), {
      message: 'Please enter a valid phone number',
    }),
  formType: z
    .enum(['contact', 'membership', 'trainer', 'personal-training', 'feedback'])
    .optional()
    .default('contact'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(140, 'Subject is too long'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000, 'Message is too long'),
  website: z.string().optional(), // Hidden honeypot anti-spam field
});
