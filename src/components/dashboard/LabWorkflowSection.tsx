import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Plus,
  Upload,
} from 'lucide-react';
import type {
  AuthUser,
  LabOrder,
  LabOrderResultItem,
  LabResultFlag,
  LabService,
  LabTest,
  PatientRecord,
  QCRecord,
  SiteSettings,
} from '../../types/models';
import { apiRequest, fileToDataUrl, formatDate } from '../../lib/api';
import { LabReportModal } from '../LabReportModal';

interface LabWorkflowSectionProps {
  user: AuthUser;
  settings: SiteSettings;
  services: LabService[];
  tests: LabTest[];
  patients: PatientRecord[];
  orders: LabOrder[];
  qcRecords: QCRecord[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

export function LabWorkflowSection({
  user,
  settings,
  services,
  tests,
  patients,
  orders,
  qcRecords,
  onRefresh,
  notify,
}: LabWorkflowSectionProps) {
  const [subTab, setSubTab] = useState<'orders' | 'new-specimen' | 'qc'>('orders');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [editingOrder, setEditingOrder] = useState<LabOrder | null>(null);
  const [editItems, setEditItems] = useState<LabOrderResultItem[]>([]);
  const [editComments, setEditComments] = useState('');
  const [amendReason, setAmendReason] = useState('');
  const [viewingOrder, setViewingOrder] = useState<LabOrder | null>(null);

  // New specimen form
  const [specPatientId, setSpecPatientId] = useState('');
  const [specDeptId, setSpecDeptId] = useState(services[0]?.id || '');
  const [specType, setSpecType] = useState('EDTA Whole Blood');
  const [specNotes, setSpecNotes] = useState('');
  const [specTestIds, setSpecTestIds] = useState<string[]>([]);

  // New QC form
  const [qcDeptId, setQcDeptId] = useState(services[0]?.id || '');
  const [qcInstrument, setQcInstrument] = useState('');
  const [qcMaterial, setQcMaterial] = useState('');
  const [qcLot, setQcLot] = useState('');
  const [qcRange, setQcRange] = useState('');
  const [qcValue, setQcValue] = useState('');
  const [qcStatus, setQcStatus] = useState<'in_control' | 'warning' | 'out_of_control'>('in_control');
  const [qcNotes, setQcNotes] = useState('');

  const canEnter = user.role === 'admin' || user.permissions.includes('results:enter');
  const canApprove = user.role === 'admin' || user.permissions.includes('results:approve');
  const canRelease = user.role === 'admin' || user.permissions.includes('results:release');
  const canQC = user.role === 'admin' || user.permissions.includes('qc:manage');
  const canRegisterSpecimen = user.role === 'admin' || user.permissions.includes('specimens:manage');

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'pending') return o.status !== 'approved' && o.status !== 'released';
    if (statusFilter === 'completed') return o.status === 'approved' || o.status === 'released';
    return true;
  });

  const openEditor = (order: LabOrder) => {
    setEditingOrder(order);
    setEditItems(order.items.map((i) => ({ ...i })));
    setEditComments(order.overallComments || '');
    setAmendReason('');
  };

  const handleSaveResults = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      await apiRequest(`/api/staff/orders/${editingOrder.id}/results`, {
        method: 'PUT',
        body: JSON.stringify({
          items: editItems,
          overallComments: editComments,
          amendmentReason: amendReason || undefined,
          status: 'pending_review',
        }),
      });
      notify(`Results saved for ${editingOrder.orderNumber}.`);
      setEditingOrder(null);
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleAuthorise = async (order: LabOrder, release: boolean) => {
    try {
      await apiRequest(`/api/staff/orders/${order.id}/authorise`, {
        method: 'POST',
        body: JSON.stringify({ release }),
      });
      notify(
        release
          ? `Report ${order.orderNumber} authorised and released to patient portal.`
          : `Report ${order.orderNumber} authorised.`
      );
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleUploadAttachment = async (orderId: string, file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      await apiRequest(`/api/staff/orders/${orderId}/attachment`, {
        method: 'POST',
        body: JSON.stringify({ dataUrl, fileName: file.name }),
      });
      notify('Report attachment uploaded successfully.');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleRegisterSpecimen = async (e: FormEvent) => {
    e.preventDefault();
    if (!specPatientId || !specDeptId || specTestIds.length === 0) {
      notify('Select a patient, department, and at least one test.', true);
      return;
    }
    try {
      await apiRequest('/api/staff/orders', {
        method: 'POST',
        body: JSON.stringify({
          patientId: specPatientId,
          departmentId: specDeptId,
          specimenType: specType,
          clinicalNotes: specNotes,
          testIds: specTestIds,
        }),
      });
      notify('Specimen registered and added to the laboratory worklist.');
      setSpecTestIds([]);
      setSpecNotes('');
      setSubTab('orders');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const handleAddQC = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/staff/qc', {
        method: 'POST',
        body: JSON.stringify({
          departmentId: qcDeptId,
          instrument: qcInstrument,
          controlMaterial: qcMaterial,
          lotNumber: qcLot,
          expectedRange: qcRange,
          measuredValue: qcValue,
          status: qcStatus,
          notes: qcNotes,
        }),
      });
      notify('Quality control entry recorded.');
      setQcInstrument('');
      setQcMaterial('');
      setQcLot('');
      setQcRange('');
      setQcValue('');
      setQcNotes('');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, true);
    }
  };

  const deptTests = tests.filter((t) => !specDeptId || t.departmentId === specDeptId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B2545]">
            Specimens, Laboratory Results & Quality Control
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Track specimen workflow from collection through result entry, authorisation, and release.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
              subTab === 'orders' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600'
            }`}
          >
            Worklist ({orders.length})
          </button>
          {canRegisterSpecimen && (
            <button
              type="button"
              onClick={() => setSubTab('new-specimen')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1 ${
                subTab === 'new-specimen' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Register Specimen
            </button>
          )}
          {canQC && (
            <button
              type="button"
              onClick={() => setSubTab('qc')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                subTab === 'qc' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600'
              }`}
            >
              QC Logs ({qcRecords.length})
            </button>
          )}
        </div>
      </div>

      {/* Worklist Table */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs">
            {(['all', 'pending', 'completed'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1.5 rounded-md border font-medium capitalize ${
                  statusFilter === f
                    ? 'bg-[#0B2545] text-white border-[#0B2545]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {f} investigations
              </button>
            ))}
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F6F8FB] border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 px-4 font-semibold">Order / Specimen</th>
                  <th className="py-3 px-4 font-semibold">Patient</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Collected</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-semibold text-[#0B2545] tabular-nums">
                        {order.orderNumber}
                      </div>
                      <div className="text-xs font-mono text-slate-400">
                        {order.specimenId} · {order.specimenType}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{order.patientName}</div>
                      <div className="text-xs font-mono text-slate-400">{order.patientCode}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div>{order.departmentName}</div>
                      <div className="text-xs text-slate-500">{order.items.length} parameter(s)</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                      {formatDate(order.collectionDate)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold capitalize">
                      <span
                        className={
                          order.status === 'released'
                            ? 'text-teal-700'
                            : order.status === 'approved'
                            ? 'text-[#0B2545]'
                            : 'text-amber-700'
                        }
                      >
                        {order.status.replace('_', ' ')}
                      </span>
                      {order.amendments.length > 0 && (
                        <div className="text-[11px] font-normal text-slate-400">
                          {order.amendments.length} amendment(s)
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewingOrder(order)}
                        className="text-xs font-semibold text-slate-700 hover:text-[#0B2545]"
                      >
                        <FileText className="w-3.5 h-3.5 inline mr-1" />
                        Report
                      </button>
                      {canEnter &&
                        (order.status !== 'approved' && order.status !== 'released'
                          ? true
                          : canApprove) && (
                          <button
                            type="button"
                            onClick={() => openEditor(order)}
                            className="text-xs font-semibold text-[#0D9488] hover:text-[#0B2545]"
                          >
                            {order.status === 'approved' || order.status === 'released'
                              ? 'Amend'
                              : 'Enter Results'}
                          </button>
                        )}
                      {canApprove && order.status === 'pending_review' && (
                        <button
                          type="button"
                          onClick={() => handleAuthorise(order, canRelease)}
                          className="text-xs font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] px-2.5 py-1 rounded"
                        >
                          {canRelease ? 'Authorise & Release' : 'Authorise'}
                        </button>
                      )}
                      {canRelease && order.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleAuthorise(order, true)}
                          className="text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] px-2.5 py-1 rounded"
                        >
                          Release to Patient
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      No laboratory orders match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Register Specimen Form */}
      {subTab === 'new-specimen' && (
        <form
          onSubmit={handleRegisterSpecimen}
          className="p-6 rounded-lg border border-slate-200 bg-white space-y-5 max-w-3xl"
        >
          <div className="flex items-center gap-2 text-[#0B2545] font-bold">
            <FlaskConical className="w-5 h-5 text-[#0D9488]" />
            Register New Sample / Investigation Request
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Patient *</label>
              <select
                required
                value={specPatientId}
                onChange={(e) => setSpecPatientId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.patientCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
              <select
                required
                value={specDeptId}
                onChange={(e) => {
                  setSpecDeptId(e.target.value);
                  setSpecTestIds([]);
                }}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Specimen Type</label>
            <input
              type="text"
              required
              value={specType}
              onChange={(e) => setSpecType(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Requested Investigations (from selected department)
            </label>
            <div className="border border-slate-200 rounded-md divide-y divide-slate-200 max-h-56 overflow-y-auto">
              {(deptTests.length > 0 ? deptTests : tests).map((t) => {
                const checked = specTestIds.includes(t.id);
                return (
                  <label key={t.id} className="flex items-center gap-3 px-3.5 py-2.5 text-sm cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSpecTestIds((prev) =>
                          prev.includes(t.id) ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                        )
                      }
                      className="accent-[#0D9488]"
                    />
                    <span className="font-medium text-slate-900">{t.name}</span>
                    <span className="text-xs font-mono text-slate-400">{t.code}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Notes</label>
            <textarea
              rows={2}
              value={specNotes}
              onChange={(e) => setSpecNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
          >
            Register Specimen
          </button>
        </form>
      )}

      {/* QC Logs */}
      {subTab === 'qc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddQC}
            className="lg:col-span-5 p-5 rounded-lg border border-slate-200 bg-white space-y-3.5"
          >
            <div className="flex items-center gap-2 font-bold text-[#0B2545]">
              <ClipboardCheck className="w-4 h-4 text-[#0D9488]" />
              Log Quality Control Run
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={qcDeptId}
                onChange={(e) => setQcDeptId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Instrument / Analyzer name"
              value={qcInstrument}
              onChange={(e) => setQcInstrument(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <input
              type="text"
              required
              placeholder="Control material"
              value={qcMaterial}
              onChange={(e) => setQcMaterial(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Lot number"
                value={qcLot}
                onChange={(e) => setQcLot(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <select
                value={qcStatus}
                onChange={(e) => setQcStatus(e.target.value as typeof qcStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="in_control">In Control</option>
                <option value="warning">Warning / Drift</option>
                <option value="out_of_control">Out of Control</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Expected range"
                value={qcRange}
                onChange={(e) => setQcRange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <input
                type="text"
                placeholder="Measured value"
                value={qcValue}
                onChange={(e) => setQcValue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Corrective actions or notes"
              value={qcNotes}
              onChange={(e) => setQcNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
            >
              Save QC Record
            </button>
          </form>

          <div className="lg:col-span-7 border border-slate-200 rounded-lg bg-white divide-y divide-slate-200">
            {qcRecords.map((q) => (
              <div key={q.id} className="p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-[#0B2545]">{q.instrument}</div>
                    <div className="text-xs text-slate-500">
                      {q.departmentName} · {q.controlMaterial} · Lot {q.lotNumber || '—'}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold capitalize whitespace-nowrap ${
                      q.status === 'in_control'
                        ? 'text-teal-700'
                        : q.status === 'warning'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {q.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="mt-2 font-mono text-xs text-slate-700 tabular-nums">
                  Measured: {q.measuredValue || '—'} · Target: {q.expectedRange || '—'}
                </div>
                {q.notes && <p className="mt-1.5 text-xs text-slate-600">{q.notes}</p>}
                <div className="mt-1.5 text-[11px] text-slate-400">
                  Logged by {q.recordedBy} · {formatDate(q.recordedAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results Editor Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveResults}
            className="bg-white w-full max-w-3xl rounded-xl border border-slate-200 shadow-xl overflow-hidden my-auto animate-settle"
          >
            <div className="px-6 py-4 bg-[#F6F8FB] border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-[#0B2545]">
                  {editingOrder.status === 'approved' || editingOrder.status === 'released'
                    ? 'Amend Authorised Laboratory Report'
                    : 'Enter Laboratory Results'}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {editingOrder.orderNumber} · {editingOrder.patientName}
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded-md cursor-pointer hover:bg-slate-50">
                <Upload className="w-3.5 h-3.5" />
                Upload Report PDF
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadAttachment(editingOrder.id, f);
                  }}
                />
              </label>
            </div>

            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
              {editItems.map((item, idx) => (
                <div key={`${item.testCode}-${idx}`} className="p-4 border border-slate-200 rounded-lg space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-[#0B2545]">{item.testName}</span>
                    <span className="text-xs font-mono text-slate-400">
                      Ref: {item.referenceInterval} {item.unit}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Measured value"
                      value={item.value}
                      onChange={(e) => {
                        const next = [...editItems];
                        next[idx] = { ...item, value: e.target.value };
                        setEditItems(next);
                      }}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                    />
                    <select
                      value={item.flag}
                      onChange={(e) => {
                        const next = [...editItems];
                        next[idx] = { ...item, flag: e.target.value as LabResultFlag };
                        setEditItems(next);
                      }}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      <option value="normal">Normal</option>
                      <option value="low">Low</option>
                      <option value="high">High</option>
                      <option value="abnormal">Abnormal</option>
                      <option value="pending">Pending</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Parameter note"
                      value={item.comment}
                      onChange={(e) => {
                        const next = [...editItems];
                        next[idx] = { ...item, comment: e.target.value };
                        setEditItems(next);
                      }}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              ))}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Overall Laboratory Comments
                </label>
                <textarea
                  rows={3}
                  value={editComments}
                  onChange={(e) => setEditComments(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              {(editingOrder.status === 'approved' || editingOrder.status === 'released') && (
                <div>
                  <label className="block text-xs font-semibold text-red-700 mb-1">
                    Amendment Reason (Required for audit trail)
                  </label>
                  <input
                    type="text"
                    required
                    value={amendReason}
                    onChange={(e) => setAmendReason(e.target.value)}
                    placeholder="Document why this authorised result is being amended..."
                    className="w-full px-3 py-2 text-sm border border-red-300 rounded-md bg-red-50/40"
                  />
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-md bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] rounded-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                Save & Submit for Review
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingOrder && (
        <LabReportModal
          order={viewingOrder}
          settings={settings}
          onClose={() => setViewingOrder(null)}
        />
      )}
    </div>
  );
}
