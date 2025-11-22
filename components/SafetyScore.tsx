
import React from 'react';
import { ComprehensiveAnalysis } from '../types';

interface SafetyScoreProps {
  analysis: ComprehensiveAnalysis;
}

const SafetyScore: React.FC<SafetyScoreProps> = ({ analysis }) => {
  
  const getRiskColor = (score: number) => {
    if (score >= 80) return 'text-green-800 bg-green-50 border-green-200'; // An Toàn
    if (score < 50) return 'text-red-800 bg-red-50 border-red-200'; // Nguy Hiểm
    return 'text-yellow-800 bg-yellow-50 border-yellow-200'; // Cảnh Báo
  };

  const getRiskLabel = (score: number) => {
    if (score >= 80) return 'An Toàn';
    if (score < 50) return 'Nguy Hiểm';
    return 'Cảnh Báo';
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 h-full flex flex-col">
      <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
        Đánh Giá An Toàn (Safety Guardian)
      </h3>
      
      <div className="mb-4 flex items-center gap-3">
         <div className="flex flex-col">
            <span className="text-3xl font-bold text-gray-800">{analysis.safety_score}<span className="text-lg text-gray-400 font-normal">/100</span></span>
         </div>
         <span className={`inline-block px-4 py-1.5 rounded-lg text-sm font-bold border ${getRiskColor(analysis.safety_score)}`}>
            {getRiskLabel(analysis.safety_score)}
         </span>
      </div>

      {/* Final Summary - The Verdict */}
      <div className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100 shadow-sm">
        <p className="text-sm text-blue-900 font-medium italic text-center leading-relaxed">
            "{analysis.final_summary}"
        </p>
      </div>

      <div className="space-y-4 flex-grow">
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <p className="text-xs text-gray-500 font-bold mb-2 uppercase tracking-wider flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Phân tích rủi ro
            </p>
            <p className="text-sm text-gray-700 leading-relaxed text-justify">
                {analysis.safety_analysis}
            </p>
        </div>

        {/* Verification Recommendations */}
        {analysis.verification_recommendation && (
          <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
             <p className="text-xs text-orange-800 font-bold mb-2 uppercase tracking-wider flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Khuyến nghị xác minh
            </p>
            <p className="text-sm text-orange-900 leading-relaxed">
                {analysis.verification_recommendation}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SafetyScore;
