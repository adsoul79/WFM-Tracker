import React, { useState } from 'react';
import { loadOpenCV } from '../utils/opencv-loader';
import { runAutoFix, type AutoFixResult, type AutoFixOptions } from '../services/autoFixEngine';
import { analyzeICAOCompliance } from '../services/icaoAnalysis';
import AutoFixResultView from './AutoFixResultView';
import OptionSelector from './OptionSelector';
import { Upload, AlertTriangle, Loader2, Sparkles, AlertCircle } from 'lucide-react';

interface AnalysisResult {
    score: number;
    detections: string[];
}

const PhotoValidator: React.FC = () => {
    const [image, setImage] = useState<string | null>(null);
    const [, setImageFile] = useState<File | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<AnalysisResult | null>(null);
    const [cvReady, setCvReady] = useState(false);

    // Step 03: Option Selection State
    const [showOptionSelector, setShowOptionSelector] = useState(false);

    // Auto-Fix State
    const [fixing, setFixing] = useState(false);
    const [fixResult, setFixResult] = useState<AutoFixResult | null>(null);
    const [fixError, setFixError] = useState<string | null>(null);

    React.useEffect(() => {
        loadOpenCV().then(() => setCvReady(true)).catch(console.error);
    }, []);

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const url = URL.createObjectURL(file);
            setImage(url);
            setImageFile(file);
            setResult(null);
            setFixResult(null);
            setFixError(null);
            setShowOptionSelector(false);
        }
    };

    const handleAnalyze = async () => {
        if (!image) return;

        setAnalyzing(true);
        setFixError(null);

        try {
            const img = new Image();
            img.src = image;
            await new Promise((resolve) => { img.onload = resolve });

            const analysisResult = await analyzeICAOCompliance(img);

            setResult({
                score: analysisResult.score,
                detections: analysisResult.detections,
            });
        } catch (err: any) {
            console.error('Analysis error:', err);
            setFixError(err.message || 'Failed to analyze photo.');
            setResult({
                score: 0,
                detections: ['Analysis failed - please try again'],
            });
        } finally {
            setAnalyzing(false);
        }
    };

    const handleShowOptions = () => {
        setShowOptionSelector(true);
    };

    const handleApplyFixes = async (options: AutoFixOptions) => {
        if (!image) return;
        setFixing(true);
        setFixError(null);

        try {
            const img = new Image();
            img.src = image;
            await new Promise((resolve) => { img.onload = resolve });

            const res = await runAutoFix(img, options);
            setFixResult(res);
            setShowOptionSelector(false);
        } catch (err: any) {
            console.error(err);
            setFixError(err.message || 'Failed to apply auto-fix.');
        } finally {
            setFixing(false);
        }
    };

    const handleCancelOptions = () => {
        setShowOptionSelector(false);
    };

    const handleReset = () => {
        setImage(null);
        setResult(null);
        setFixResult(null);
        setFixError(null);
        setShowOptionSelector(false);
    };

    return (
        <div className="max-w-4xl mx-auto p-6 space-y-8">
            <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold text-slate-800">ICAO Photo Validator</h1>
                <p className="text-slate-600">Upload your government ID photo for compliance check</p>
                {!cvReady && (
                    <div className="flex items-center justify-center gap-2 text-amber-600 text-sm">
                        <Loader2 className="animate-spin w-4 h-4" />
                        Loading OpenCV Engine...
                    </div>
                )}
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 border border-slate-100">
                {!image ? (
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center hover:bg-slate-50 transition-colors">
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            id="photo-upload"
                            onChange={handleUpload}
                        />
                        <label htmlFor="photo-upload" className="cursor-pointer space-y-4">
                            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                                <Upload size={32} />
                            </div>
                            <div>
                                <span className="text-blue-600 font-medium">Click to upload</span>
                                <span className="text-slate-500"> or drag and drop</span>
                            </div>
                            <p className="text-xs text-slate-400">JPG, PNG, WEBP, HEIC, BMP up to 5MB</p>
                        </label>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 gap-8">
                        {/* Left Column: Image Preview */}
                        <div className="space-y-4">
                            <h3 className="font-semibold text-slate-700">Original Photo</h3>
                            <div className="relative aspect-[3/4] bg-slate-100 rounded-lg overflow-hidden border border-slate-200">
                                <img src={image} alt="Uploaded" className="w-full h-full object-cover" />
                            </div>
                            {!fixResult && (
                                <button
                                    onClick={handleReset}
                                    className="text-sm text-red-600 hover:text-red-700 font-medium"
                                >
                                    Remove & Upload New
                                </button>
                            )}
                        </div>

                        {/* Right Column: Actions & Results */}
                        <div className="space-y-6">
                            {/* State 1: Ready to Analyze */}
                            {!result && !fixResult && !showOptionSelector && (
                                <div className="h-full flex flex-col justify-center items-center text-center space-y-4">
                                    <p className="text-slate-500">Photo loaded. Run analysis to check compliance.</p>
                                    <button
                                        onClick={handleAnalyze}
                                        disabled={analyzing || !cvReady}
                                        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium shadow-md transition-all active:scale-95"
                                    >
                                        {analyzing ? (
                                            <>
                                                <Loader2 className="animate-spin" /> Analyzing...
                                            </>
                                        ) : (
                                            'Run Compliance Check'
                                        )}
                                    </button>
                                </div>
                            )}

                            {/* State 2: Analysis Report (Pre-Options) */}
                            {result && !fixResult && !showOptionSelector && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-semibold text-slate-700">Analysis Report</h3>
                                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${result.score >= 90 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                                Score: {result.score}/100
                                            </span>
                                        </div>
                                        <div className="space-y-2">
                                            {result.detections.map((det, i) => (
                                                <div key={i} className="flex items-start gap-2 text-sm text-slate-600 bg-slate-50 p-3 rounded border border-slate-100">
                                                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                                                    {det}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t border-slate-100">
                                        <p className="text-sm text-slate-500 mb-4">Select specific optimizations to apply?</p>

                                        <button
                                            onClick={handleShowOptions}
                                            className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
                                        >
                                            <Sparkles size={18} /> Select Optimizations
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* State 3: Option Selection */}
                            {showOptionSelector && !fixResult && (
                                <OptionSelector
                                    onApply={handleApplyFixes}
                                    onCancel={handleCancelOptions}
                                    isProcessing={fixing}
                                />
                            )}

                            {/* Error Display */}
                            {fixError && !fixResult && (
                                <div className="p-3 bg-red-50 text-red-700 text-sm rounded flex items-start gap-2">
                                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                    {fixError}
                                </div>
                            )}

                            {/* State 4: Fix Results */}
                            {fixResult && (
                                <AutoFixResultView
                                    originalImage={image}
                                    result={fixResult}
                                    onReset={handleReset}
                                />
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PhotoValidator;
