import { useState, useRef } from 'react';
import PropTypes from 'prop-types';
import Papa from 'papaparse';
import { Modal, Button, DataTable, Alert } from '../common';
import { useImportPreview, useImportCommit, useAccounts } from '../../hooks/useTransactions';

const STEPS = ['Upload', 'Map Columns', 'Preview', 'Complete'];

const REQUIRED_FIELDS = ['date', 'amount', 'merchant', 'category'];

export function ImportCSVModal({ isOpen, onClose }) {
  const [step, setStep] = useState(0);
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [csvRawContent, setCsvRawContent] = useState('');
  const [columnMapping, setColumnMapping] = useState({
    date: '',
    amount: '',
    merchant: '',
    category: '',
  });
  const [previewData, setPreviewData] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [error, setError] = useState('');
  const [commitResult, setCommitResult] = useState(null);
  const fileInputRef = useRef(null);

  const importPreview = useImportPreview();
  const importCommit = useImportCommit();
  const { data: accounts = [], isLoading: accountsLoading } = useAccounts();

  const resetState = () => {
    setStep(0);
    setCsvHeaders([]);
    setCsvRawContent('');
    setColumnMapping({ date: '', amount: '', merchant: '', category: '' });
    setPreviewData(null);
    setSelectedAccountId('');
    setError('');
    setCommitResult(null);
    importPreview.reset();
    importCommit.reset();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    Papa.parse(file, {
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          setError('CSV file is empty or could not be parsed.');
          return;
        }
        const headers = results.meta.fields || [];
        if (headers.length === 0) {
          setError('No column headers found. Ensure the CSV has a header row.');
          return;
        }
        setCsvHeaders(headers);
        setCsvRawContent(Papa.unparse(results.data, { header: true }));
        setStep(1);
      },
      error: (parseError) => {
        setError(`Failed to parse CSV: ${parseError.message}`);
      },
      header: true,
      skipEmptyLines: true,
    });
  };

  const handleMappingChange = (field, value) => {
    setColumnMapping((prev) => ({ ...prev, [field]: value }));
  };

  const isMappingValid = () => {
    return columnMapping.date && columnMapping.amount;
  };

  const handlePreview = async () => {
    if (!isMappingValid()) {
      setError('Date and Amount column mappings are required.');
      return;
    }

    setError('');
    const payload = {
      csv_data: csvRawContent,
      column_mapping: {
        date: columnMapping.date,
        amount: columnMapping.amount,
        merchant: columnMapping.merchant || undefined,
        note: undefined,
        category: columnMapping.category || undefined,
      },
    };

    try {
      const data = await importPreview.mutateAsync(payload);
      setPreviewData(data);
      setStep(2);
    } catch (err) {
      const detail = err?.response?.data?.detail || 'Failed to preview import';
      setError(detail);
    }
  };

  const handleCommit = async () => {
    if (!selectedAccountId) {
      setError('Please select an account for the imported transactions.');
      return;
    }

    if (!previewData?.rows || previewData.rows.length === 0) {
      setError('No rows to import.');
      return;
    }

    setError('');
    const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
    const currency = selectedAccount?.currency || 'USD';

    const transactions = previewData.rows.map((row) => ({
      account_id: selectedAccountId,
      date: row.date,
      amount_minor: row.amount_minor,
      currency,
      merchant: row.merchant || undefined,
      note: row.note || undefined,
      category_id: undefined,
    }));

    try {
      const result = await importCommit.mutateAsync({ transactions });
      setCommitResult(result);
      setStep(3);
    } catch (err) {
      const detail = err?.response?.data?.detail || 'Failed to commit import';
      setError(detail);
    }
  };

  const duplicateRowIndices = new Set(
    (previewData?.duplicates || []).map((d) => d.row_index)
  );

  const previewColumns = [
    { key: 'date', label: 'Date' },
    {
      key: 'amount_minor',
      label: 'Amount',
      render: (val) => {
        const dollars = (val / 100).toFixed(2);
        return val < 0 ? `-$${Math.abs(val / 100).toFixed(2)}` : `$${dollars}`;
      },
    },
    { key: 'merchant', label: 'Merchant', render: (val) => val || '—' },
    { key: 'category', label: 'Category', render: (val) => val || '—' },
    {
      key: '_duplicate',
      label: 'Status',
      render: (_, row, rowIndex) =>
        duplicateRowIndices.has(rowIndex) ? (
          <span className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800">
            Possible Duplicate
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
            New
          </span>
        ),
    },
  ];

  const previewRows = (previewData?.rows || []).map((row, idx) => ({
    ...row,
    id: `preview-${idx}`,
    _duplicate: duplicateRowIndices.has(idx),
  }));

  const headerOptions = csvHeaders.map((h) => ({ value: h, label: h }));

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Import CSV" size="lg">
      {/* Step indicator */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          {STEPS.map((label, idx) => (
            <div key={label} className="flex items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                  idx <= step
                    ? 'bg-primary-600 text-white'
                    : 'bg-neutral-200 text-neutral-500'
                }`}
              >
                {idx + 1}
              </div>
              <span
                className={`ml-2 text-sm font-medium ${
                  idx <= step ? 'text-neutral-900' : 'text-neutral-400'
                }`}
              >
                {label}
              </span>
              {idx < STEPS.length - 1 && (
                <div
                  className={`mx-3 h-0.5 w-8 sm:w-12 ${
                    idx < step ? 'bg-primary-600' : 'bg-neutral-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <Alert variant="error" title="Error" onDismiss={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Step 1: Upload */}
      {step === 0 && (
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            Upload a CSV file containing your transactions. The file must have a header row.
          </p>
          <div className="flex items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 p-8 transition-colors hover:border-primary-400">
            <div className="text-center">
              <svg
                className="mx-auto h-10 w-10 text-neutral-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
              <label
                htmlFor="csv-upload"
                className="mt-2 block cursor-pointer text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                Choose a CSV file
              </label>
              <input
                ref={fileInputRef}
                id="csv-upload"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="sr-only"
              />
              <p className="mt-1 text-xs text-neutral-500">CSV files only</p>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Map Columns */}
      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            Map your CSV columns to the required transaction fields.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {REQUIRED_FIELDS.map((field) => (
              <div key={field} className="space-y-1">
                <label
                  htmlFor={`map-${field}`}
                  className="block text-sm font-medium text-neutral-700"
                >
                  {field.charAt(0).toUpperCase() + field.slice(1)}
                  {(field === 'date' || field === 'amount') && (
                    <span className="ml-1 text-red-500" aria-hidden="true">*</span>
                  )}
                </label>
                <select
                  id={`map-${field}`}
                  value={columnMapping[field]}
                  onChange={(e) => handleMappingChange(field, e.target.value)}
                  className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  aria-required={field === 'date' || field === 'amount'}
                >
                  <option value="">— Select column —</option>
                  {headerOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setStep(0)}>
              Back
            </Button>
            <Button
              variant="primary"
              onClick={handlePreview}
              loading={importPreview.isPending}
              disabled={!isMappingValid() || importPreview.isPending}
            >
              Preview
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Preview */}
      {step === 2 && previewData && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-neutral-600">
              {previewRows.length} row{previewRows.length !== 1 ? 's' : ''} found
              {previewData.duplicates?.length > 0 && (
                <span className="ml-1 text-yellow-600">
                  ({previewData.duplicates.length} possible duplicate{previewData.duplicates.length !== 1 ? 's' : ''})
                </span>
              )}
            </p>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="import-account"
              className="block text-sm font-medium text-neutral-700"
            >
              Import to Account
              <span className="ml-1 text-red-500" aria-hidden="true">*</span>
            </label>
            <select
              id="import-account"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              aria-required="true"
            >
              <option value="">
                {accountsLoading ? 'Loading accounts...' : '— Select account —'}
              </option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.type})
                </option>
              ))}
            </select>
          </div>

          <DataTable
            columns={previewColumns}
            data={previewRows}
            loading={false}
            emptyMessage="No rows to preview"
            page={1}
            pageSize={previewRows.length}
            total={previewRows.length}
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              variant="primary"
              onClick={handleCommit}
              loading={importCommit.isPending}
              disabled={!selectedAccountId || importCommit.isPending}
            >
              Commit Import
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Complete */}
      {step === 3 && commitResult && (
        <div className="space-y-4 text-center py-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
            <svg
              className="h-6 w-6 text-green-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-neutral-900">Import Complete</h3>
          <p className="text-sm text-neutral-600">
            Successfully imported{' '}
            <span className="font-semibold text-primary-600">
              {commitResult.imported_count}
            </span>{' '}
            transaction{commitResult.imported_count !== 1 ? 's' : ''}.
            {commitResult.skipped_count > 0 && (
              <span className="ml-1">
                {commitResult.skipped_count} skipped.
              </span>
            )}
          </p>
          <div className="pt-2">
            <Button variant="primary" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

ImportCSVModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};
