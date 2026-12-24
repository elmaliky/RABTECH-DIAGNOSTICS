import { Download, Printer, X, FileText, ShieldCheck } from 'lucide-react';
import type { LabOrder, SiteSettings } from '../types/models';
import { BrandLogo } from './BrandLogo';
import { formatDate } from '../lib/api';
import { downloadLabReportPdf } from '../lib/reportPdf';

interface LabReportModalProps {
  order: LabOrder;
  settings: SiteSettings;
  onClose: () => void;
}

export function LabReportModal({ order, settings, onClose }: LabReportModalProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-start justify-center overflow-y-auto p-4 sm:p-8">
      <div className="bg-white w-full max-w-4xl rounded-xl border border-slate-200 shadow-xl overflow-hidden my-auto animate-settle">
        {/* Toolbar */}
        <div className="no-print flex items-center justify-between gap-4 px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700 min-w-0">
            <FileText className="w-4 h-4 text-[#0D9488] shrink-0" />
            <span className="truncate font-mono">{order.orderNumber}</span>
            <span className="text-slate-300">·</span>
            <span className="truncate text-slate-500">{order.patientName}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadLabReportPdf(order, settings)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div id="printable-lab-report" className="p-6 sm:p-10 bg-white text-slate-900">
          {/* Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b-2 border-[#0B2545]">
            <div className="flex items-center gap-3.5">
              <BrandLogo logoUrl={settings.logoUrl} size={46} />
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0B2545] tracking-tight">
                  {settings.businessName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{settings.tagline}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {settings.contact.email} · {settings.contact.phones[0] || ''}
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-xs font-semibold tracking-wider text-[#0D9488]">
                Official Laboratory Report
              </div>
              <div className="font-mono text-sm font-semibold text-slate-900 mt-1 tabular-nums">
                {order.orderNumber}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Status:{' '}
                <span className="font-semibold text-[#0F766E] capitalize">
                  {order.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {order.isDemoRecord && (
            <div className="mt-5 px-4 py-2.5 bg-teal-50 border border-teal-200 rounded-md text-xs text-teal-900">
              Demonstration Record — This sample laboratory report illustrates the verified report layout and does not represent an actual patient.
            </div>
          )}

          {/* Patient & Specimen Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-sm">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-500 mb-2">Patient Information</div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Full Name</span>
                <span className="font-semibold text-slate-900 text-right">{order.patientName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Patient ID</span>
                <span className="font-mono text-slate-900 tabular-nums">{order.patientCode}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Gender / Date of Birth</span>
                <span className="text-slate-900 text-right tabular-nums">
                  {order.patientGender || '—'} · {order.patientDob || '—'}
                </span>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-500 mb-2">Investigation & Specimen</div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Department</span>
                <span className="font-semibold text-slate-900 text-right">{order.departmentName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Specimen Type / ID</span>
                <span className="text-slate-900 text-right">
                  {order.specimenType} · <span className="font-mono">{order.specimenId}</span>
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Sample Collected / Reported</span>
                <span className="text-slate-900 text-right tabular-nums">
                  {formatDate(order.collectionDate)} · {formatDate(order.reportDate)}
                </span>
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Laboratory Investigation</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Result</th>
                  <th className="py-2.5 px-3 font-semibold">Unit</th>
                  <th className="py-2.5 px-3 font-semibold">Reference Interval</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Flag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {order.items.map((item, idx) => {
                  const flagClass =
                    item.flag === 'high' || item.flag === 'abnormal'
                      ? 'text-red-700 font-semibold'
                      : item.flag === 'low'
                      ? 'text-amber-700 font-semibold'
                      : item.flag === 'pending'
                      ? 'text-slate-500'
                      : 'text-teal-700 font-medium';
                  return (
                    <tr key={`${item.testCode}-${idx}`}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{item.testName}</div>
                        <div className="text-xs font-mono text-slate-400">{item.testCode}</div>
                        {item.comment && (
                          <div className="text-xs text-slate-500 mt-1 italic">{item.comment}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {item.value || 'Pending'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-mono text-xs">{item.unit || '—'}</td>
                      <td className="py-3 px-3 text-slate-600 font-mono text-xs tabular-nums">
                        {item.referenceInterval || '—'}
                      </td>
                      <td className={`py-3 pl-3 text-right text-xs capitalize ${flagClass}`}>
                        {item.flag}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Comments */}
          <div className="mt-8 pt-5 border-t border-slate-200">
            <div className="text-xs font-semibold text-[#0B2545] mb-1.5">Relevant Comments</div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {order.overallComments ||
                'Results should always be interpreted by a qualified physician alongside clinical history and physical examination.'}
            </p>
          </div>

          {order.attachmentUrl && (
            <div className="no-print mt-4 pt-4 border-t border-slate-200 flex items-center justify-between text-sm">
              <span className="text-slate-600">Attached document: {order.attachmentName || 'Report File'}</span>
              <a
                href={order.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0D9488] font-medium hover:underline"
              >
                Open Attachment
              </a>
            </div>
          )}

          {/* Authorisation Signature Block */}
          <div className="mt-8 pt-6 border-t border-slate-300 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1 text-sm">
              <div className="text-xs text-slate-500">Authorised Laboratory Professional</div>
              <div className="font-semibold text-slate-900">
                {order.authorisedBy || 'Pending Authorisation'}
              </div>
              <div className="text-xs text-slate-600">
                {order.authorisedDesignation || 'Awaiting supervisor verification'} ·{' '}
                <span className="tabular-nums">{formatDate(order.authorisedAt)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {order.status === 'released'
                  ? 'Verified, Approved & Released'
                  : order.status === 'approved'
                  ? 'Approved (Internal)'
                  : 'Preliminary — Not Released'}
              </span>
            </div>
          </div>

          {order.amendments.length > 0 && (
            <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-500">
              <div className="font-semibold text-slate-700 mb-1">Amendment History</div>
              {order.amendments.map((am) => (
                <div key={am.version} className="mt-1">
                  v{am.version} · {formatDate(am.editedAt)} by {am.editedBy} — {am.reason}
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 pt-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
            Confidential medical diagnostic report · {settings.businessName} · {settings.contact.address}
          </div>
        </div>
      </div>
    </div>
  );
}
