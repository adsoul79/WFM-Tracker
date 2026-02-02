import React, { useState } from 'react';
import { Check, Camera, Crop, Sparkles, Eraser } from 'lucide-react';
import type { AutoFixOptions } from '../services/autoFixEngine';

interface OptionSelectorProps {
    onApply: (options: AutoFixOptions) => void;
    onCancel: () => void;
    isProcessing: boolean;
}

const OptionSelector: React.FC<OptionSelectorProps> = ({ onApply, onCancel, isProcessing }) => {
    const [options, setOptions] = useState<AutoFixOptions>({
        removeBackground: false,
        resizeFace: false,
        enhanceQuality: false,
        cropReframe: false,
    });

    const toggleOption = (key: keyof AutoFixOptions) => {
        setOptions(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleApply = () => {
        const hasSelection = Object.values(options).some(v => v);
        if (!hasSelection) {
            alert('Please select at least one optimization option.');
            return;
        }
        onApply(options);
    };

    const optionCards = [
        {
            key: 'removeBackground' as keyof AutoFixOptions,
            icon: Eraser,
            title: 'Remove & Normalize Background',
            description: 'Replace background with ICAO-compliant white',
            badge: 'ICAO Safe',
        },
        {
            key: 'resizeFace' as keyof AutoFixOptions,
            icon: Camera,
            title: 'Resize Face (ICAO Geometry)',
            description: 'Adjust face size to 40-55% of image height',
            badge: 'ICAO Required',
        },
        {
            key: 'enhanceQuality' as keyof AutoFixOptions,
            icon: Sparkles,
            title: 'Enhance Image Quality',
            description: 'Improve sharpness, contrast & exposure',
            badge: 'Technical Only',
        },
        {
            key: 'cropReframe' as keyof AutoFixOptions,
            icon: Crop,
            title: 'Crop & Reframe Photo',
            description: 'Center head and maintain ICAO aspect ratio',
            badge: 'ICAO Safe',
        },
    ];

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="text-center space-y-2">
                <h3 className="text-lg font-semibold text-slate-800">Step 03 – Select Optimizations</h3>
                <p className="text-sm text-slate-600">Choose which corrections to apply (all options are OFF by default)</p>
            </div>

            <div className="grid grid-cols-1 gap-3">
                {optionCards.map((card) => {
                    const Icon = card.icon;
                    const isSelected = options[card.key];

                    return (
                        <button
                            key={card.key}
                            onClick={() => toggleOption(card.key)}
                            disabled={isProcessing}
                            className={`relative p-4 rounded-lg border-2 text-left transition-all ${isSelected
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                            <div className="flex items-start gap-3">
                                <div className={`p-2 rounded ${isSelected ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-600'}`}>
                                    <Icon size={20} />
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <h4 className="font-semibold text-slate-800 text-sm">{card.title}</h4>
                                        <span className={`text-xs px-2 py-0.5 rounded-full ${isSelected ? 'bg-blue-200 text-blue-800' : 'bg-slate-200 text-slate-700'
                                            }`}>
                                            {card.badge}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-600 mt-1">{card.description}</p>
                                </div>
                                <div className={`w-5 h-5 border-2 rounded flex items-center justify-center ${isSelected ? 'border-blue-500 bg-blue-500' : 'border-slate-300'
                                    }`}>
                                    {isSelected && <Check size={14} className="text-white" />}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="flex gap-3 pt-4">
                <button
                    onClick={handleApply}
                    disabled={isProcessing}
                    className="flex-1 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium shadow-lg shadow-indigo-200 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {isProcessing ? 'Processing...' : 'Apply Selected Optimizations'}
                </button>
                <button
                    onClick={onCancel}
                    disabled={isProcessing}
                    className="px-6 py-3 bg-white text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 font-medium transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
};

export default OptionSelector;
