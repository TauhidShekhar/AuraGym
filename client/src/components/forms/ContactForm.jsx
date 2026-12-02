import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, MessageSquare, Phone, Send, User } from 'lucide-react';
import { contactSchema, FORM_TYPE_OPTIONS } from '../../validations/contactSchema';
import { publicService } from '../../services/publicService';
import { useToast } from '../../context/ToastContext';
import FormField from './FormField';
import Input from './Input';
import Select from './Select';
import Textarea from './Textarea';
import Button from '../common/Button';
import Alert from '../common/Alert';

export default function ContactForm({
  defaultFormType = 'contact',
  defaultSubject = '',
  sourcePage = '',
  metadata = {},
  hideTypeSelector = false,
  onSubmitted = null,
}) {
  const [formNotice, setFormNotice] = useState(null);
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      formType: defaultFormType,
      subject: defaultSubject,
      message: '',
      website: '',
    },
  });

  const onSubmit = async (data) => {
    setFormNotice(null);
    if (data.website) {
      setFormNotice({
        variant: 'error',
        title: 'Submission Blocked',
        message: 'Anti-spam validation triggered. Please submit the form manually.',
      });
      return;
    }

    try {
      const payload = {
        ...data,
        sourcePage: sourcePage || (typeof window !== 'undefined' ? window.location.pathname : '/contact'),
        metadata: metadata && typeof metadata === 'object' ? metadata : {},
      };
      const res = await publicService.submitContact(payload);
      setFormNotice({
        variant: 'success',
        title: 'Inquiry Saved & Submitted',
        message: res.message || 'Thank you for contacting Aura Gym. Our team will get back to you shortly.',
      });
      showToast({
        title: 'Inquiry submitted',
        message: 'Your inquiry has been saved for our team.',
        variant: 'success',
      });
      reset({
        name: '',
        email: '',
        phone: '',
        formType: defaultFormType,
        subject: defaultSubject,
        message: '',
        website: '',
      });
      onSubmitted?.(res.data);
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        Object.entries(serverErrors).forEach(([field, msg]) => {
          if (typeof msg === 'string') {
            setError(field, { type: 'server', message: msg });
          }
        });
      }
      setFormNotice({
        variant: 'error',
        title: err.response?.status === 429 ? 'Too Many Requests' : 'Unable to Send Inquiry',
        message:
          err.response?.data?.message || 'We could not deliver your inquiry right now. Please try again shortly.',
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {formNotice && (
        <Alert
          variant={formNotice.variant}
          title={formNotice.title}
          message={formNotice.message}
          onDismiss={() => setFormNotice(null)}
        />
      )}

      {/* Hidden honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field blank</label>
        <input id="contact-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <FormField label="Full Name" htmlFor="contact-name" required error={errors.name?.message}>
          <Input
            id="contact-name"
            placeholder="Your full name"
            leftIcon={<User className="h-4 w-4" />}
            error={Boolean(errors.name)}
            {...register('name')}
          />
        </FormField>

        <FormField label="Email Address" htmlFor="contact-email" required error={errors.email?.message}>
          <Input
            id="contact-email"
            type="email"
            placeholder="you@example.com"
            leftIcon={<Mail className="h-4 w-4" />}
            error={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>
      </div>

      {!hideTypeSelector && (
        <FormField label="Inquiry Category" htmlFor="contact-type" error={errors.formType?.message}>
          <Select id="contact-type" options={FORM_TYPE_OPTIONS} {...register('formType')} />
        </FormField>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <FormField label="Phone Number" htmlFor="contact-phone" hint="Optional" error={errors.phone?.message}>
          <Input
            id="contact-phone"
            type="tel"
            placeholder="+91 98000 00000"
            leftIcon={<Phone className="h-4 w-4" />}
            error={Boolean(errors.phone)}
            {...register('phone')}
          />
        </FormField>

        <FormField label="Subject" htmlFor="contact-subject" required error={errors.subject?.message}>
          <Input
            id="contact-subject"
            placeholder="Membership, facilities, or general inquiry"
            leftIcon={<MessageSquare className="h-4 w-4" />}
            error={Boolean(errors.subject)}
            {...register('subject')}
          />
        </FormField>
      </div>

      <FormField label="Message" htmlFor="contact-message" required error={errors.message?.message}>
        <Textarea
          id="contact-message"
          rows={4}
          placeholder="How can the Aura Gym team help you?"
          error={Boolean(errors.message)}
          {...register('message')}
        />
      </FormField>

      <Button type="submit" variant="primary" size="lg" loading={isSubmitting} rightIcon={<Send className="h-4 w-4" />}>
        Send Inquiry
      </Button>
    </form>
  );
}
