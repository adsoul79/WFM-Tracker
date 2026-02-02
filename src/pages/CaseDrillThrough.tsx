import { FileText, CheckCircle2, XCircle, Bookmark, Share2, ShieldAlert } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import liveData from '../data/live_qa_data.json';
import { useMemo } from 'react';

const CaseDrillThrough = () => {
    // Take a specific "Fail" case for demonstration purposes as it's more interesting for drill-through
    const caseData = useMemo(() => {
        const drillCase = liveData.find((c: any) => c['Status'] === 'Fail') || liveData[0];

        const checklist = [
            { label: 'Salesforce System Compliance', score: drillCase['Salesforce System Score'], met: (drillCase['Salesforce System Percentage'] || 0) > 0.8 },
            { label: 'Communication Protocol', score: drillCase['Communication Score'], met: (drillCase['Communication Percentage'] || 0) > 0.8 },
            { label: '3rd Party Integration', score: drillCase['3rd Party System Score'], met: (drillCase['3rd Party System Percentage'] || 0) > 0.8 },
            { label: 'Resolution Accuracy', score: drillCase['Resolution Score'], met: (drillCase['Resolution Percentage'] || 0) > 0.8 },
        ];

        return {
            id: drillCase['Request No.'],
            agent: drillCase['Employee Name'],
            date: new Date(drillCase['Date']).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
            status: drillCase['Status'],
            score: drillCase['Total Score'],
            notes: drillCase['Auditor Notes'] || 'No specific auditor notes provided for this evaluation.',
            auditor: drillCase['Auditor'] || 'System Verified',
            checklist
        };
    }, []);

    return (
        <DashboardLayout activePage="Case Drill-through">
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="card-premium p-6 flex flex-wrap items-center justify-between gap-4 border-l-4 border-blue-600 bg-blue-50/10">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                            <FileText className="w-6 h-6" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-xl font-bold text-slate-900">Case ID: {caseData.id}</h2>
                                <span className={`kpi-badge ${caseData.status === 'Pass' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                    {caseData.status}
                                </span>
                            </div>
                            <p className="text-sm text-slate-500 font-medium">Evaluation Date: {caseData.date} • Agent: {caseData.agent}</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button className="p-2.5 hover:bg-white rounded-lg border border-slate-200 text-slate-600 transition-all">
                            <Bookmark className="w-4 h-4" />
                        </button>
                        <button className="p-2.5 hover:bg-white rounded-lg border border-slate-200 text-slate-600 transition-all">
                            <Share2 className="w-4 h-4" />
                        </button>
                        <button className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold shadow-sm hover:shadow-md transition-all">
                            Export Evidence PDF
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 space-y-6">
                        <div className="card-premium p-8">
                            <h3 className="text-slate-900 font-bold mb-6 flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-blue-600" />
                                Component Breakdown
                            </h3>
                            <div className="space-y-4">
                                {caseData.checklist.map((item, i) => (
                                    <div key={i} className="flex flex-col p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <span className="text-sm font-semibold text-slate-800">{item.label}</span>
                                                <div className="text-xs text-slate-400 mt-0.5">Category Weight Contribution: {item.score}</div>
                                            </div>
                                            {item.met ? (
                                                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                            ) : (
                                                <XCircle className="w-5 h-5 text-rose-500" />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="card-premium p-8">
                            <h3 className="text-slate-900 font-bold mb-4">QA Auditor Feedback</h3>
                            <div className="p-5 bg-slate-50 rounded-xl border border-slate-200">
                                <p className="text-sm text-slate-700 leading-relaxed italic">
                                    "{caseData.notes}"
                                </p>
                                <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">Auditor: {caseData.auditor}</span>
                                    <span className="text-xs text-slate-400">Validated Analysis</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="card-premium p-6">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Case Scorecard</h4>
                            <div className="text-center py-6">
                                <div className="inline-flex flex-col items-center">
                                    <h2 className="text-5xl font-black text-slate-900">{caseData.score}</h2>
                                    <span className="text-sm font-bold text-slate-400">Score Out of 100</span>
                                </div>
                            </div>
                            <div className="space-y-4 mt-4">
                                <div className="flex justify-between text-sm py-2 border-b border-slate-50">
                                    <span className="text-slate-500">Risk Level</span>
                                    <span className={`font-bold ${caseData.score < 80 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                        {caseData.score < 80 ? 'Critical' : 'Managed'}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm py-2 border-b border-slate-50">
                                    <span className="text-slate-500">System Source</span>
                                    <span className="font-bold text-slate-900">Salesforce</span>
                                </div>
                            </div>
                        </div>

                        <div className="card-premium p-6 bg-slate-900 text-white relative overflow-hidden">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Enterprise Flag</h4>
                            <div className="space-y-4">
                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-rose-500/20 flex items-center justify-center text-rose-400 flex-shrink-0">
                                        <ShieldAlert className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h5 className="text-sm font-bold">Regulatory Compliance</h5>
                                        <p className="text-xs text-slate-400 mt-1">Status: {caseData.status} flag detected by {caseData.auditor}.</p>
                                    </div>
                                </div>
                            </div>
                            <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-rose-500/10 rounded-full blur-xl animate-pulse" />
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
};

export default CaseDrillThrough;
