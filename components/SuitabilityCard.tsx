import React from 'react';
import { ComprehensiveAnalysis } from '../types';

interface SuitabilityCardProps {
  analysis: ComprehensiveAnalysis;
}

const SuitabilityCard: React.FC<SuitabilityCardProps> = ({ analysis }) => {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 h-full flex flex-col">
      <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
        Tư Vấn Nghề Nghiệp
      </h3>

      <div className="flex items-end gap-2 mb-6">
        <span className="text-4xl font-bold text-gray-800">{analysis.fit_score}</span>
        <span className="text-gray-500 pb-1">/ 100 điểm phù hợp</span>
      </div>

      <div className="space-y-4 flex-grow">
        {/* Fit Analysis */}
        <div>
          <h4 className="text-sm font-bold text-purple-700 mb-2 flex items-center gap-1">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
             </svg>
             Đánh giá mức độ phù hợp
          </h4>
          <p className="text-sm text-gray-600 leading-relaxed bg-purple-50 p-3 rounded-lg border border-purple-100">
             {analysis.fit_analysis}
          </p>
        </div>

        {/* Job Evaluation */}
        <div>
          <h4 className="text-sm font-bold text-teal-700 mb-2 flex items-center gap-1">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
             </svg>
             Cơ hội phát triển
          </h4>
          <p className="text-sm text-gray-600 leading-relaxed bg-teal-50 p-3 rounded-lg border border-teal-100">
            {analysis.job_evaluation}
          </p>
        </div>

        {/* Application Tip */}
        <div>
           <h4 className="text-sm font-bold text-orange-600 mb-2 flex items-center gap-1">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
             </svg>
             Mẹo ứng tuyển
           </h4>
           <p className="text-sm text-gray-700 italic font-medium">
             "{analysis.application_suggestion}"
           </p>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="mt-6 pt-4 border-t border-gray-100">
         <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Câu hỏi thường gặp (FAQ)</h4>
         <p className="text-xs text-gray-500">{analysis.faq_handling}</p>
      </div>
    </div>
  );
};

export default SuitabilityCard;