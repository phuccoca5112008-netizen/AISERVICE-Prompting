
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { JobEntity, ComprehensiveAnalysis, GroundingData, GroundingSource, JobListing, SearchCriteria } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- HELPER: INPUT PROCESSING ---

// Extract text from an image (Screenshot of job posting)
export const extractContentFromImage = async (base64Data: string, mimeType: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: "Đây là hình ảnh một tin tuyển dụng. Hãy trích xuất toàn bộ nội dung văn bản có trong ảnh. Nếu có các chi tiết hình ảnh đáng ngờ (ví dụ: logo bị lỗi, phông chữ cẩu thả, hình ảnh cắt ghép), hãy mô tả chúng kèm theo nội dung văn bản."
          }
        ]
      }
    });
    return response.text || "Không thể đọc được nội dung từ ảnh.";
  } catch (error) {
    console.error("Image extraction failed:", error);
    return "Lỗi khi xử lý hình ảnh. Vui lòng thử lại hoặc nhập văn bản thủ công.";
  }
};

// Extract content from a URL using Google Search grounding
export const extractContentFromUrl = async (url: string): Promise<string> => {
  try {
    const prompt = `
      Analyze the content of this URL: "${url}"
      
      Goal: Extract the full job posting content.
      
      Instructions:
      1. Use Google Search to find the page content.
      2. **CRITICAL FOR SOCIAL MEDIA (Facebook, LinkedIn)**: 
         - These pages are often private or require login. 
         - You MUST look at the **Search Snippets**, **Page Titles**, and **Cached Text** in the search results to reconstruct the job details.
         - DO NOT just say "Login required". Try to find the content from the public preview.
      3. If it is a JOB BOARD (TopCV, VietnamWorks):
         - Extract Title, Company, Salary, Location, and Description.
      4. ALSO: Look for any scam warnings or "bóc phốt" related to this specific URL in the search results.
         
      **OUTPUT RULE**: 
      - If you find RELEVANT job information, return the full text description.
      - If the link is dead, purely private (no snippets found), or you strictly cannot find any job details, return exactly: "ERROR_CANNOT_READ_LINK"
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    
    const text = response.text || "";
    // Double check if the response is just a generic "I cannot access" message
    if (text.includes("ERROR_CANNOT_READ_LINK") || text.length < 50) {
        return "ERROR_CANNOT_READ_LINK";
    }
    return text;

  } catch (error) {
    console.error("URL extraction failed:", error);
    return "ERROR_CANNOT_READ_LINK";
  }
};

// --- MAIN FEATURES ---

// 0. Search Jobs
export const searchJobs = async (criteria: SearchCriteria, userLocation?: GeolocationCoordinates): Promise<{ jobs: JobListing[], sources: GroundingSource[] }> => {
  try {
    const locationContext = userLocation 
      ? `(Context: User is at Latitude ${userLocation.latitude}, Longitude ${userLocation.longitude})` 
      : '';

    // Construct a targeted query based on filters
    let query = `việc làm part-time cho sinh viên ${criteria.keyword}`;
    if (criteria.district) query += ` tại ${criteria.district}`;
    if (criteria.city) query += ` ở ${criteria.city}`;

    const prompt = `
      Help me find a comprehensive list of RECENT part-time job recruitments for students in Vietnam based on this query: "${query}". ${locationContext}
      
      You MUST use Google Search to find real, active listings. 
      FIND AS MANY JOBS AS POSSIBLE (Target at least 10-12 distinct jobs).
      
      After searching, format the output strictly as a list where each job is separated by "---JOB_SEPARATOR---".
      For each job, use this exact format:
      
      Title: [Job Title]
      Company: [Company Name]
      Location: [Location]
      Salary: [Salary]
      Description: [Short summary of the job (approx 2 sentences)]
      Source: [Source Name]
      
      ---JOB_SEPARATOR---
      
      (Repeat for all found jobs)
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    const text = response.text || "";
    const sources: GroundingSource[] = [];
    
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
        chunks.forEach(chunk => {
            if (chunk.web) {
                sources.push({ uri: chunk.web.uri || '', title: chunk.web.title || 'Web Source' });
            }
        });
    }

    const jobs: JobListing[] = [];
    const rawJobs = text.split("---JOB_SEPARATOR---");

    rawJobs.forEach((raw, index) => {
      if (!raw.trim()) return;

      const titleMatch = raw.match(/Title:\s*(.+)/);
      const companyMatch = raw.match(/Company:\s*(.+)/);
      const locationMatch = raw.match(/Location:\s*(.+)/);
      const salaryMatch = raw.match(/Salary:\s*(.+)/);
      const descMatch = raw.match(/Description:\s*(.+)/);
      const sourceMatch = raw.match(/Source:\s*(.+)/);

      if (titleMatch) {
        jobs.push({
          id: `job-${index}-${Date.now()}`,
          title: titleMatch[1].trim(),
          company: companyMatch ? companyMatch[1].trim() : "Đang cập nhật",
          location: locationMatch ? locationMatch[1].trim() : criteria.city || "Việt Nam",
          salary: salaryMatch ? salaryMatch[1].trim() : "Thỏa thuận",
          description: descMatch ? descMatch[1].trim() : "",
          source: sourceMatch ? sourceMatch[1].trim() : "Google Search"
        });
      }
    });

    return { jobs, sources };

  } catch (error) {
    console.error("Job search failed:", error);
    return { jobs: [], sources: [] };
  }
};

// 1. Fast Extraction (Flash)
export const quickExtractEntities = async (text: string): Promise<JobEntity> => {
  try {
    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        jobTitle: { type: Type.STRING },
        companyName: { type: Type.STRING },
        salary: { type: Type.STRING },
        location: { type: Type.STRING },
      },
      required: ["jobTitle", "companyName", "salary", "location"],
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Extract the job title, company name, salary range, and location from this job posting text. If not found, use "Không rõ". Text: ${text}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as JobEntity;
    }
    throw new Error("Empty response from model");
  } catch (error) {
    console.error("Entity extraction failed:", error);
    return { jobTitle: "Unknown", companyName: "Unknown", salary: "Unknown", location: "Unknown" };
  }
};

// 2. Verification & Social Reputation Check (Flash + Tools)
export const verifyCompany = async (text: string, userLocation?: GeolocationCoordinates): Promise<GroundingData> => {
  try {
    const locationConfig = userLocation ? {
      retrievalConfig: {
        latLng: {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude
        }
      }
    } : undefined;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `
        Hãy thực hiện xác minh đa chiều cho tin tuyển dụng này:
        "${text}"

        Nhiệm vụ tìm kiếm:
        1. **Xác minh cơ bản**: Công ty có tồn tại không? Địa chỉ có thật trên Google Maps không?
        2. **Kiểm tra Uy Tín Cộng Đồng (Rất Quan Trọng)**: Hãy tìm kiếm trên các DIỄN ĐÀN (Voz, Tinh tế, ReviewCongTy) và MẠNG XÃ HỘI (Facebook Groups tuyển dụng).
           - Tìm kiếm các từ khóa: "Tên công ty + lừa đảo", "Tên công ty + phốt", "SĐT + lừa đảo".
           - Tìm các đánh giá tiêu cực hoặc cảnh báo từ cộng đồng.
        
        Trả về kết quả dưới dạng văn bản Markdown rõ ràng:
        - **Xác thực công ty**: (Có thật không, địa chỉ ở đâu)
        - **Đánh giá cộng đồng**: (Tóm tắt thái độ của mọi người: Có bài "bóc phốt" nào không? Có ai cảnh báo không?)
        - **Kết luận**: Đáng tin hay Đáng ngờ.
      `,
      config: {
        tools: [
          { googleSearch: {} },
          { googleMaps: {} }
        ],
        toolConfig: locationConfig
      }
    });

    const searchChunks: GroundingSource[] = [];
    const mapChunks: GroundingSource[] = [];

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;

    if (chunks) {
      chunks.forEach(chunk => {
        if (chunk.web) {
          searchChunks.push({ uri: chunk.web.uri || '', title: chunk.web.title || 'Nguồn Web' });
        }
        if (chunk.maps) {
            const uri = chunk.maps.uri || '';
            const title = chunk.maps.title || 'Địa điểm Maps';
            mapChunks.push({ uri, title });
        }
      });
    }

    return {
      verificationText: response.text || "Không tìm thấy thông tin xác minh cụ thể trên mạng.",
      searchChunks,
      mapChunks
    };

  } catch (error) {
    console.error("Verification failed:", error);
    return { verificationText: "Lỗi khi kết nối hệ thống xác minh.", searchChunks: [], mapChunks: [] };
  }
};

// 3. Comprehensive Analysis (Thinking Model)
// Uses the expert persona to analyze safety, fit, and provide advice.
export const analyzeJobComprehensive = async (text: string, studentProfile: string): Promise<ComprehensiveAnalysis> => {
  try {
    const systemPrompt = `
Bạn là chuyên gia phân tích an toàn tin tuyển dụng part-time dành cho sinh viên Việt Nam, với vai trò gác cổng an toàn (Safety Guardian) và chuyên gia tư vấn nghề nghiệp (Career Advisor). Nhiệm vụ của bạn là đánh giá RỦI RO LỪA ĐẢO và mức độ PHÙ HỢP dựa trên dữ liệu đầu vào.

QUY TẮC TUYỆT ĐỐI VỀ ĐẦU RA (JSON Guardrails):
1. ĐẦU RA BẮT BUỘC PHẢI LÀ JSON HỢP LỆ VÀ HOÀN CHỈNH.
2. KHÔNG ĐƯỢC THÊM BẤT KỲ VĂN BẢN, LỜI CHÀO, HOẶC DẤU HIỆU XUỐNG DÒNG NÀO TRƯỚC HOẶC SAU ĐỐI TƯỢNG JSON.
3. Nếu không tìm thấy thông tin cần thiết (ví dụ: thiếu thông tin hồ sơ để so sánh), các trường phân tích (analysis) phải trả về "Không đủ dữ liệu để phân tích." thay vì để trống.

QUY TẮC CẢNH BÁO LỪA ĐẢO (Điểm an toàn < 50):
1. YÊU CẦU PHÍ: Bất kỳ yêu cầu đóng tiền (đặt cọc, hồ sơ, đồng phục, đào tạo) phải được CẢNH BÁO CAO.
2. THÔNG TIN MẬP MỜ: Thiếu tên công ty rõ ràng, địa chỉ, hoặc liên hệ qua kênh không chính thống (Telegram/Zalo cá nhân).
3. HỨA HẸN PHI THỰC: Mô tả "việc nhẹ lương cao" (trên 50k/giờ cho việc không cần kỹ năng).

ĐẦU RA BẮT BUỘC:
{
  "safety_score": <Điểm an toàn 0-100. Dưới 50 là rủi ro cao.>,
  "fit_score": <Điểm phù hợp 0-100 với hồ sơ sinh viên.>,
  "safety_analysis": <Phân tích bằng tiếng Việt, giải thích lý do cảnh báo hoặc xác nhận an toàn dựa trên QUY TẮC LỪA ĐẢO.>,
  "fit_analysis": <Phân tích bằng tiếng Việt về mức độ phù hợp dựa trên ngành học và kỹ năng của sinh viên.>,
  "application_suggestion": <Gợi ý nhanh (1-2 câu) về điều sinh viên nên nhấn mạnh khi ứng tuyển để tăng cơ hội thành công.>,
  "job_evaluation": <Đánh giá khách quan về CƠ HỘI PHÁT TRIỂN và rèn luyện kỹ năng mềm của công việc.>,
  "verification_recommendation": <Khuyến nghị bằng tiếng Việt về các bước sinh viên nên làm để tự xác minh tin tuyển dụng (Ví dụ: Tìm kiếm tên công ty trên Google, kiểm tra mã số thuế, hỏi kinh nghiệm từ cộng đồng).>,
  "faq_handling": <Phản hồi bằng tiếng Việt đối với câu hỏi tiềm năng thường gặp của sinh viên về công việc này.>,
  "final_summary": <Kết luận tổng thể (1 câu tiếng Việt) tóm tắt về rủi ro và giá trị của công việc này đối với sinh viên.>
}
    `;

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        safety_score: { type: Type.INTEGER, description: "Điểm an toàn 0-100. Dưới 50 là rủi ro cao." },
        fit_score: { type: Type.INTEGER, description: "Điểm phù hợp 0-100 với hồ sơ sinh viên." },
        safety_analysis: { type: Type.STRING, description: "Phân tích bằng tiếng Việt, giải thích lý do cảnh báo hoặc xác nhận an toàn dựa trên QUY TẮC LỪA ĐẢO." },
        fit_analysis: { type: Type.STRING, description: "Phân tích bằng tiếng Việt về mức độ phù hợp dựa trên ngành học và kỹ năng của sinh viên." },
        application_suggestion: { type: Type.STRING, description: "Gợi ý nhanh (1-2 câu) về điều sinh viên nên nhấn mạnh khi ứng tuyển để tăng cơ hội thành công." },
        job_evaluation: { type: Type.STRING, description: "Đánh giá khách quan về CƠ HỘI PHÁT TRIỂN và rèn luyện kỹ năng mềm của công việc." },
        verification_recommendation: { type: Type.STRING, description: "Khuyến nghị các bước sinh viên nên làm để tự xác minh tin tuyển dụng." },
        faq_handling: { type: Type.STRING, description: "Phản hồi bằng tiếng Việt đối với câu hỏi tiềm năng thường gặp của sinh viên về công việc này." },
        final_summary: { type: Type.STRING, description: "Kết luận tổng thể (1 câu tiếng Việt) tóm tắt về rủi ro và giá trị của công việc này." }
      },
      required: [
        "safety_score", 
        "fit_score", 
        "safety_analysis", 
        "fit_analysis", 
        "application_suggestion", 
        "job_evaluation", 
        "verification_recommendation",
        "faq_handling",
        "final_summary"
      ],
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Using Pro with Thinking for deep analysis
      contents: `Phân tích tin tuyển dụng sau đây:\n"${text}"\n\n(Hồ sơ ứng viên: ${studentProfile})`,
      config: {
        systemInstruction: systemPrompt,
        thinkingConfig: { thinkingBudget: 32768 }, // High thinking budget for expert analysis
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as ComprehensiveAnalysis;
    }
    throw new Error("Model returned empty text");

  } catch (error) {
    console.error("Comprehensive analysis failed:", error);
    return {
      safety_score: 0,
      fit_score: 0,
      safety_analysis: "Lỗi hệ thống. Vui lòng thử lại sau.",
      fit_analysis: "Lỗi hệ thống.",
      application_suggestion: "Không thể đưa ra gợi ý.",
      job_evaluation: "Không thể đánh giá.",
      verification_recommendation: "Không có dữ liệu.",
      faq_handling: "Không có dữ liệu.",
      final_summary: "Lỗi hệ thống khi phân tích."
    };
  }
};
