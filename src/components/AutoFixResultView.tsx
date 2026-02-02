import React from 'react';
import { Check, Download, ArrowRight, RefreshCw } from 'lucide-react';
import type { AutoFixResult } from '../services/autoFixEngine';

interface AutoFixResultViewProps {
    originalImage: string;
    result: AutoFixResult;
    onReset: () => void;
}

const AutoFixResultView: React.FC<AutoFixResultViewProps> = ({ originalImage, result, onReset }) => {
    const [fixedImageUrl, setFixedImageUrl] = React.useState<string | null>(null);

    React.useEffect(() => {
        const url = URL.createObjectURL(result.fixedImageBlob);
        setFixedImageUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [result.fixedImageBlob]);

    const handleDownload = () => {
        if (!fixedImageUrl) return;
        const a = document.createElement('a');
        a.href = fixedImageUrl;
        a.download = 'icao-optimized-photo.jpg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    return (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                <div className="bg-green-100 p-2 rounded-full text-green-600 mt-1">
                    <Check size={20} />
                </div>
                <div>
                    <h3 className="font-semibold text-green-800">Optimization Complete</h3>
                    <p className="text-sm text-green-700">Your photo has been automatically fixed to meet ICAO standards.</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                        {result.fixesApplied.map((fix) => (
                            <span key={fix} className="text-xs bg-white/50 px-2 py-1 rounded border border-green-200 text-green-800 capitalize">
                                {fix.replace('_', ' ')}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500 uppercase text-center">Original</p>
                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 opacity-70">
                        <img src={originalImage} alt="Original" className="w-full h-full object-cover" />
                    </div>
                </div>
                <div className="space-y-2">
                    <p className="text-xs font-bold text-blue-600 uppercase text-center flex items-center justify-center gap-1">
                        Optimized <ArrowRight size={12} />
                    </p>
                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-slate-100 border-2 border-blue-500 shadow-md relative">
                        {fixedImageUrl ? (
                            <img src={fixedImageUrl} alt="Fixed" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">Loading...</div>
                        )}
                        <div className="absolute bottom-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded shadow">
                            Score: {result.finalScore}
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col gap-3 pt-4">
                <button
                    onClick={handleDownload}
                    className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                    <Download size={18} />
                    Download Optimized JPG
                </button>
                <button
                    onClick={onReset}
                    className="w-full py-3 bg-white text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 font-medium transition-all flex items-center justify-center gap-2"
                >
                    <RefreshCw size={16} />
                    Start Over
                </button>
            </div>
        </div>
    );
};

export default AutoFixResultView;
