import React, { useState } from 'react';
import { Building2, X } from 'lucide-react';
import { Button } from '../common/Button';
import { orgAdminApi } from '../../services/orgAdminApi';
import {
  validateForm,
  validateRequired,
  validateName,
  validateEmail,
  validatePhone
} from '../../utils/formValidation';
import { FormField, FormErrorBanner, FieldErrorText } from '../common/FormError';

export interface AddCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCustomerAdded: () => void;
  tenantId: string;
}

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({
  isOpen,
  onClose,
  onCustomerAdded,
  tenantId
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [customerType, setCustomerType] = useState('Enterprise');

  if (!isOpen) return null;

  const validate = (): boolean => {
    const { isValid, errors } = validateForm(
      { companyName, contactPerson, email, phone },
      {
        companyName: [
          (val) => validateRequired(val, 'Company name'),
          (val) => validateName(val, 'Company name'),
        ],
        contactPerson: [
          (val) => validateRequired(val, 'Contact person'),
          (val) => validateName(val, 'Contact person'),
        ],
        email: [
          (val) => validateEmail(val, { required: true, fieldName: 'Email address' }),
        ],
        phone: [
          (val) => validatePhone(val, { required: false, fieldName: 'Phone number' }),
        ],
      }
    );

    setFieldErrors(errors as Record<string, string>);
    return isValid;
  };

  const handleFieldChange = (field: string, value: string, setter: (val: string) => void) => {
    setter(value);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await orgAdminApi.createCustomer(
        {
          companyName: companyName.trim(),
          contactPerson: contactPerson.trim(),
          email: email.trim(),
          phone: phone.trim(),
          customerType,
        },
        tenantId
      );

      onCustomerAdded();
      onClose();

      // Reset form
      setCompanyName('');
      setContactPerson('');
      setEmail('');
      setPhone('');
      setCustomerType('Enterprise');
      setFieldErrors({});
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to add customer account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-500" />
            Add New Customer Account
          </h2>
          <button
            onClick={() => !isSubmitting && onClose()}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 text-sm text-left">
          {submitError && (
            <FormErrorBanner
              title="Unable to create customer"
              message={submitError}
              onDismiss={() => setSubmitError(null)}
            />
          )}

          {Object.keys(fieldErrors).length > 0 && !submitError && (
            <FormErrorBanner
              title="Validation errors detected"
              message="Please correct the highlighted fields below."
              errors={fieldErrors}
            />
          )}

          <FormField
            label="Company Name"
            required
            error={fieldErrors.companyName}
            htmlFor="customer-company-name"
          >
            <input
              id="customer-company-name"
              type="text"
              disabled={isSubmitting}
              value={companyName}
              onChange={(e) => handleFieldChange('companyName', e.target.value, setCompanyName)}
              placeholder="e.g. Apex Innovations Ltd"
              className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                fieldErrors.companyName
                  ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                  : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
              }`}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Contact Person"
              required
              error={fieldErrors.contactPerson}
              htmlFor="customer-contact-person"
            >
              <input
                id="customer-contact-person"
                type="text"
                disabled={isSubmitting}
                value={contactPerson}
                onChange={(e) => handleFieldChange('contactPerson', e.target.value, setContactPerson)}
                placeholder="e.g. Sarah Jenkins"
                className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.contactPerson
                    ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                    : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
                }`}
              />
            </FormField>

            <FormField
              label="Segment / Tier"
              htmlFor="customer-segment"
            >
              <select
                id="customer-segment"
                disabled={isSubmitting}
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Mid-Market">Mid-Market</option>
                <option value="SMB">SMB</option>
                <option value="Strategic">Strategic</option>
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Email Address"
              required
              error={fieldErrors.email}
              htmlFor="customer-email"
            >
              <input
                id="customer-email"
                type="email"
                disabled={isSubmitting}
                value={email}
                onChange={(e) => handleFieldChange('email', e.target.value, setEmail)}
                placeholder="sarah@apex.com"
                className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.email
                    ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                    : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
                }`}
              />
            </FormField>

            <FormField
              label="Phone Number"
              error={fieldErrors.phone}
              htmlFor="customer-phone"
            >
              <input
                id="customer-phone"
                type="tel"
                disabled={isSubmitting}
                value={phone}
                onChange={(e) => handleFieldChange('phone', e.target.value, setPhone)}
                placeholder="+1 (555) 019-2834"
                className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.phone
                    ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                    : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
                }`}
              />
            </FormField>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 mt-2">
            <Button
              variant="ghost"
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={isSubmitting}
              className="bg-indigo-500 hover:bg-indigo-600 text-white min-w-[120px] justify-center shadow-lg hover:shadow-indigo-500/25"
            >
              {isSubmitting ? 'Saving...' : 'Add Customer'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
