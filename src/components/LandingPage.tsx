import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, FileText, File, ArrowRight } from 'lucide-react';

const LandingPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
            {/* Header */}
            <header className="bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-slate-900">ComplianceUtilities</h1>
                    <nav className="flex gap-6">
                        <a href="#tools" className="text-slate-600 hover:text-slate-900 font-medium">Tools</a>
                        <a href="#about" className="text-slate-600 hover:text-slate-900 font-medium">About</a>
                    </nav>
                </div>
            </header>

            {/* Hero Section */}
            <section className="max-w-7xl mx-auto px-6 py-16 text-center">
                <h2 className="text-4xl font-bold text-slate-900 mb-4">
                    Internal Compliance &<br />Document Utilities
                </h2>
                <p className="text-lg text-slate-600 max-w-3xl mx-auto">
                    Secure, offline-capable tools designed to reduce rejections, errors, and rework.
                    All processing happens locally to remain audit-safe.
                </p>
            </section>

            {/* Tools Grid */}
            <section id="tools" className="max-w-7xl mx-auto px-6 py-12">
                <div className="grid md:grid-cols-3 gap-6">
                    {/* ICAO Photo Validator - Active */}
                    <button
                        onClick={() => navigate('/photo-validator')}
                        className="bg-white rounded-xl p-8 shadow-lg border border-slate-200 hover:shadow-xl hover:border-blue-300 transition-all text-left group"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="bg-blue-100 p-3 rounded-lg text-blue-600">
                                <Camera size={28} />
                            </div>
                            <span className="text-xs bg-blue-600 text-white px-3 py-1 rounded-full font-semibold">
                                Module 1
                            </span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">ICAO Photo Validator</h3>
                        <p className="text-sm text-slate-600 mb-4">
                            Validate personal photos against ICAO 9303 requirements to predict ICP rejection risks.
                        </p>
                        <div className="flex items-center text-blue-600 font-medium group-hover:gap-2 transition-all">
                            Launch Tool <ArrowRight size={18} className="ml-1" />
                        </div>
                    </button>

                    {/* PDF Splitter - Coming Soon */}
                    <div className="bg-white rounded-xl p-8 shadow-lg border border-slate-200 opacity-60 text-left relative">
                        <div className="flex items-start justify-between mb-4">
                            <div className="bg-slate-100 p-3 rounded-lg text-slate-400">
                                <FileText size={28} />
                            </div>
                            <span className="text-xs bg-slate-200 text-slate-600 px-3 py-1 rounded-full font-semibold">
                                Coming Soon
                            </span>
                        </div>
                        <span className="text-xs text-slate-500 font-semibold mb-2 block">PDF Tool</span>
                        <h3 className="text-xl font-bold text-slate-700 mb-2">PDF Splitter</h3>
                        <p className="text-sm text-slate-500 mb-4">
                            Split multi-page PDFs into compliant files for document submission systems.
                        </p>
                    </div>

                    {/* PDF Converter - Coming Soon */}
                    <div className="bg-white rounded-xl p-8 shadow-lg border border-slate-200 opacity-60 text-left relative">
                        <div className="flex items-start justify-between mb-4">
                            <div className="bg-slate-100 p-3 rounded-lg text-slate-400">
                                <File size={28} />
                            </div>
                            <span className="text-xs bg-slate-200 text-slate-600 px-3 py-1 rounded-full font-semibold">
                                Coming Soon
                            </span>
                        </div>
                        <span className="text-xs text-slate-500 font-semibold mb-2 block">PDF Tool</span>
                        <h3 className="text-xl font-bold text-slate-700 mb-2">PDF Converter</h3>
                        <p className="text-sm text-slate-500 mb-4">
                            Convert documents into officially accepted formats without quality loss.
                        </p>
                    </div>
                </div>
            </section>

            {/* Platform Vision */}
            <section id="about" className="max-w-7xl mx-auto px-6 py-16">
                <div className="bg-white rounded-2xl p-12 shadow-xl border border-slate-200">
                    <h3 className="text-2xl font-bold text-slate-900 mb-4">Platform Vision</h3>
                    <h4 className="text-lg font-semibold text-slate-700 mb-3">Designed for Governance</h4>
                    <blockquote className="text-slate-600 italic border-l-4 border-blue-500 pl-6 py-2 mb-6">
                        "This platform exists to reduce risk, not to bypass government systems.
                        Build it as a long-term internal product." – Zayed Al Jeaidi
                    </blockquote>
                    <p className="text-slate-600">
                        <strong className="text-slate-800">Compliance Utilities</strong><br />
                        Secure, offline-capable tools designed to reduce rejections, errors, and rework within internal workflows.
                    </p>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-900 text-slate-400 py-12 mt-16">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid md:grid-cols-3 gap-8 mb-8">
                        <div>
                            <h4 className="text-white font-semibold mb-2">Author</h4>
                            <p className="text-sm">Created by Zayed Al Jeaidi – 2026</p>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-2">Platform</h4>
                            <p className="text-sm">Internal QA & Compliance Platform v2.1</p>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-2">Legal</h4>
                            <div className="flex gap-4 text-sm">
                                <a href="#privacy" className="hover:text-white">Privacy Policy</a>
                                <a href="#terms" className="hover:text-white">Terms of Use</a>
                            </div>
                        </div>
                    </div>
                    <div className="border-t border-slate-800 pt-6 text-center text-sm">
                        © 2026 Internal Compliance Utilities. All rights reserved.
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
