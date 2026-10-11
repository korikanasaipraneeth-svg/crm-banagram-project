import React, { useState } from 'react';
import { Target, X } from 'lucide-react';
import { Button } from '../common/Button';
import { orgAdminApi } from '../../services/orgAdminApi';
import {
  validateForm,
  validateRequired,
  validateName,
  validateLength,
  validateNumeric
} from '../../utils/formValidation';
import { FormField, FormErrorBanner } from '../common/FormError';

export interface CreateLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLeadCreated: () => void;
  tenantId: string;
}

export const CreateLeadModal: React.FC<CreateLeadModalProps> = ({
  isOpen,
  onClose,
  onLeadCreated,
  tenantId
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [source, setSource] = useState('Inbound Webform');
  const [contactName, setContactName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [requirement, setRequirement] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [score, setScore] = useState<number>(50);

  if (!isOpen) return null;

  const validate = (): boolean => {
    const { isValid, errors } = validateForm(
      { companyName, contactName, ownerId, requirement, score },
      {
        companyName: [
          (val) => validateRequired(val, 'Company name'),
          (val) => validateName(val, 'Company name'),
        ],
        contactName: [
          (val) => validateRequired(val, 'Contact name'),
          (val) => validateName(val, 'Contact name'),
        ],
        ownerId: [
          (val) => validateRequired(val, 'Owner representative'),
        ],
        requirement: [
          (val) => validateRequired(val, 'Context / Requirement'),
          (val) => validateLength(val, { min: 5, fieldName: 'Requirement description' }),
        ],
        score: [
          (val) => validateNumeric(val, { min: 0, max: 100, integerOnly: true, fieldName: 'Initial AI score' }),
        ],
      }
    );

    setFieldErrors(errors as Record<string, string>);
    return isValid;
  };

  const handleFieldChange = (field: string, value: any, setter: (val: any) => void) => {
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
      await orgAdminApi.createLead(
        {
          source,
          contactName: contactName.trim(),
          companyName: companyName.trim(),
          requirement: requirement.trim(),
          ownerId: ownerId.trim(),
          score: Number(score),
        },
        tenantId
      );

      onLeadCreated();
      onClose();

      // Reset form
      setSource('Inbound Webform');
      setContactName('');
      setCompanyName('');
      setRequirement('');
      setOwnerId('');
      setScore(50);
      setFieldErrors({});
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to create lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#0B1628] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-500" />
            New Sales Lead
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
              title="Unable to create lead"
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

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Company Name"
              required
              error={fieldErrors.companyName}
              htmlFor="lead-company-name"
            >
              <input
                id="lead-company-name"
                type="text"
                disabled={isSubmitting}
                value={companyName}
                onChange={(e) => handleFieldChange('companyName', e.target.value, setCompanyName)}
                placeholder="e.g. Acme Corp"
                className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.companyName
                    ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                    : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
                }`}
              />
            </FormField>

            <FormField
              label="Contact Name"
              required
              error={fieldErrors.contactName}
              htmlFor="lead-contact-name"
            >
              <input
                id="lead-contact-name"
                type="text"
                disabled={isSubmitting}
                value={contactName}
                onChange={(e) => handleFieldChange('contactName', e.target.value, setContactName)}
                placeholder="e.g. John Doe"
                className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.contactName
                    ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                    : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
                }`}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Lead Source"
              htmlFor="lead-source"
            >
              <select
                id="lead-source"
                disabled={isSubmitting}
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              >
                <option value="Inbound Webform">Inbound Webform</option>
                <option value="Cold Outreach">Cold Outreach</option>
                <option value="Referral">Referral</option>
                <option value="Event / Trade Show">Event / Trade Show</option>
              </select>
            </FormField>

            <FormField
              label="Owner Rep / Name"
              required
              error={fieldErrors.ownerId}
              htmlFor="lead-owner-id"
            >
              <input
                id="lead-owner-id"
                type="text"
                disabled={isSubmitting}
                value={ownerId}
                onChange={(e) => handleFieldChange('ownerId', e.target.value, setOwnerId)}
                placeholder="e.g. Alex Vance"
                className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                  fieldErrors.ownerId
                    ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                    : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
                }`}
              />
            </FormField>
          </div>

          <FormField
            label="Context / Requirement"
            required
            error={fieldErrors.requirement}
            htmlFor="lead-requirement"
          >
            <textarea
              id="lead-requirement"
              disabled={isSubmitting}
              value={requirement}
              onChange={(e) => handleFieldChange('requirement', e.target.value, setRequirement)}
              placeholder="e.g. Looking for Enterprise 250-seat license with advanced pipeline analytics."
              rows={3}
              className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors resize-none ${
                fieldErrors.requirement
                  ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                  : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
              }`}
            />
          </FormField>

          <FormField
            label="Initial AI Qualification Score (0-100)"
            error={fieldErrors.score}
            htmlFor="lead-score"
          >
            <input
              id="lead-score"
              type="number"
              min="0"
              max="100"
              disabled={isSubmitting}
              value={score}
              onChange={(e) => handleFieldChange('score', Number(e.target.value), setScore)}
              className={`w-full p-2.5 rounded-xl border bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 transition-colors ${
                fieldErrors.score
                  ? 'border-rose-500 focus:ring-rose-500/40 bg-rose-50/30'
                  : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/50'
              }`}
            />
          </FormField>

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
              {isSubmitting ? 'Saving...' : 'Create Lead'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
