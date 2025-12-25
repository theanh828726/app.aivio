
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { task, payload } = req.body || {};
    if (!task) return res.status(400).json({ error: 'Missing task' });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'OPENAI_API_KEY is not set on server' });

    const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
    const { instructions, input } = buildPrompt(task, payload || {});

    const r = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        instructions,
        input
      })
    });

    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({ error: data?.error?.message || 'OpenAI error' });
    }

    // Responses API returns a convenience field output_text for plain text.
    return res.status(200).json({ text: data.output_text || '' });
  } catch (e) {
    return res.status(500).json({ error: 'Server error', detail: String(e?.message || e) });
  }
}

function buildPrompt(task, p) {
  const common = {
    instructions: 'Bạn là một công cụ tiện ích AI cho ứng dụng web. Trả lời đúng nhiệm vụ, ngắn gọn, không lan man. Không nhắc lại hướng dẫn.',
    input: JSON.stringify({ task, payload: p }, null, 2)
  };

  switch (task) {
    case 'translate':
      return {
        instructions: 'Bạn là công cụ dịch thuật. Trả về BẢN DỊCH thuần (không giải thích, không thêm tiêu đề). Giữ nguyên định dạng nếu có.',
        input: `Ngôn ngữ nguồn: ${p.sourceLang || 'auto'}
Ngôn ngữ đích: ${p.targetLang || 'vi'}
Kiểu: ${p.mode || 'standard'}

Văn bản:
${p.text || ''}`
      };

    case 'summarize':
      return {
        instructions: 'Bạn là công cụ tóm tắt. Chỉ trả về phần tóm tắt. Nếu style=bullet thì dùng gạch đầu dòng. Nếu style=paragraph thì 1 đoạn.',
        input: `Style: ${p.style || 'bullet'}
Số ý tối đa: ${p.maxPoints || 7}

Nội dung:
${p.text || ''}`
      };

    case 'serp':
      return {
        instructions: 'Bạn là công cụ SERP Snapshot (mô phỏng). Tạo 5–8 kết quả tìm kiếm GIẢ LẬP nhưng hợp lý cho từ khóa, dạng danh sách: (Tiêu đề) – (URL giả) – (mô tả 1 câu). Không nói là “giả lập”.',
        input: `Từ khóa: ${p.keyword || ''}
Quốc gia: ${p.country || 'VN'}
Ngôn ngữ: ${p.lang || 'vi'}`
      };

    case 'chart':
      return {
        instructions: 'Bạn là công cụ tạo biểu đồ từ CSV. Đọc CSV và trả về: (1) phát hiện cột label và value, (2) 3–6 insight ngắn gọn. Không cần vẽ hình.',
        input: `CSV:
${p.csv || ''}`
      };

    case 'mindmap':
      return {
        instructions: 'Tạo mindmap dưới dạng Markdown với cấp bậc bullet. Tối đa 4 cấp. Ngắn gọn, rõ ý.',
        input: p.text || ''
      };

    case 'flowchart':
      return {
        instructions: 'Tạo sơ đồ luồng bằng Mermaid flowchart (code block mermaid). Logic rõ ràng, tối đa ~12 node.',
        input: p.text || ''
      };

    case 'persona':
      return {
        instructions: 'Tạo persona khách hàng mục tiêu. Trả về theo mục: Tên persona, Mô tả, Mục tiêu, Nỗi đau, Thói quen, Kênh tiếp cận, Thông điệp gợi ý.',
        input: `Sản phẩm/dịch vụ: ${p.product || ''}
Khách hàng: ${p.audience || ''}
Bối cảnh/Ngành: ${p.context || ''}`
      };

    case 'qr':
      return {
        instructions: 'Tạo một URL ảnh QR (PNG) sử dụng dịch vụ api.qrserver.com với dữ liệu được URL-encode. Chỉ trả về URL.',
        input: `Data: ${p.data || ''}
Size: ${p.size || '220x220'}`
      };

    case 'sentiment':
      return {
        instructions: 'Phân tích cảm xúc & tone. Trả về JSON đúng định dạng: {"sentiment":"positive|neutral|negative","tone":["..."],"confidence":0-1,"notes":"..."}. Không thêm text ngoài JSON.',
        input: p.text || ''
      };

    case 'json_format':
      return {
        instructions: 'Định dạng JSON: nếu input là JSON hợp lệ thì pretty-print 2 spaces. Nếu lỗi, trả về thông báo lỗi ngắn gọn.',
        input: p.text || ''
      };

    case 'slides':
      return {
        instructions: 'Tạo dàn ý slide. Trả về danh sách 6–12 slide: Slide # – Tiêu đề – 3 bullet chính.',
        input: `Chủ đề: ${p.topic || ''}
Đối tượng: ${p.audience || ''}
Số slide: ${p.slides || ''}`
      };

    case 'contract_risk':
      return {
        instructions: 'Phân tích rủi ro hợp đồng. Trả về: (1) Tóm tắt, (2) Danh sách rủi ro (mức: thấp/vừa/cao), (3) Gợi ý chỉnh sửa.',
        input: p.text || ''
      };

    case 'invoice':
      return {
        instructions: 'Tạo invoice dạng JSON hợp lệ theo schema: {"seller":{...},"buyer":{...},"invoice":{...},"items":[...],"totals":{...}}. Không thêm chữ ngoài JSON.',
        input: JSON.stringify(p, null, 2)
      };

    case 'email':
      return {
        instructions: 'Viết email theo yêu cầu. Trả về gồm: Subject: ...

Body: ... (đoạn văn rõ ràng).',
        input: `Loại email: ${p.type || ''}
Tone: ${p.tone || ''}
Ngôn ngữ: ${p.lang || 'vi'}
Mục tiêu: ${p.goal || ''}
Thông tin chính: ${p.points || ''}`
      };

    case 'product_desc':
      return {
        instructions: 'Viết mô tả sản phẩm e-commerce. Trả về: Tiêu đề, 1 đoạn mô tả, 5 bullet lợi ích, 1 CTA ngắn.',
        input: JSON.stringify(p, null, 2)
      };

    case 'social_caption':
      return {
        instructions: 'Tạo 5 caption ngắn theo nền tảng (FB/IG/LinkedIn). Kèm hashtag phù hợp. Không quá dài.',
        input: JSON.stringify(p, null, 2)
      };

    case 'ad_copy':
      return {
        instructions: 'Tạo quảng cáo chuyển đổi cao. Trả về 5 tiêu đề + 5 mô tả (Google/FB). Ngắn gọn, không vi phạm chính sách.',
        input: JSON.stringify(p, null, 2)
      };

    case 'landing_copy':
      return {
        instructions: 'Viết landing page copy. Trả về cấu trúc: Hero headline, subheadline, 3 lợi ích, social proof gợi ý, 1 đoạn FAQ (3 câu), CTA.',
        input: JSON.stringify(p, null, 2)
      };

    case 'cta':
      return {
        instructions: 'Tạo 15 CTA ngắn, đa dạng phong cách (khẩn trương, nhẹ nhàng, premium, miễn phí...). Chỉ liệt kê CTA.',
        input: JSON.stringify(p, null, 2)
      };

    case 'meta_seo':
      return {
        instructions: 'Tạo SEO title + meta description. Trả về 3 phương án. Title <= 60 ký tự, description <= 155 ký tự.',
        input: JSON.stringify(p, null, 2)
      };

    case 'keyword':
      return {
        instructions: 'Gợi ý bộ từ khóa SEO. Trả về nhóm: Primary, Secondary, Long-tail, Questions. Tổng ~20–40 từ khóa.',
        input: JSON.stringify(p, null, 2)
      };

    case 'paraphrase':
      return {
        instructions: 'Paraphrase nội dung. Trả về 3 phiên bản: (1) Tự nhiên, (2) Trang trọng, (3) Ngắn gọn. Không thêm giải thích.',
        input: p.text || ''
      };

    case 'blog_outline':
      return {
        instructions: 'Tạo outline bài blog chi tiết. Trả về: Title, Meta description, dàn ý H2/H3, và kết luận + CTA.',
        input: JSON.stringify(p, null, 2)
      };

    case 'youtube_script':
      return {
        instructions: 'Viết kịch bản YouTube. Trả về: Hook (0:00-0:15), Intro, Các đoạn chính theo timestamp, Outro + CTA subscribe.',
        input: JSON.stringify(p, null, 2)
      };

    case 'resume':
      return {
        instructions: 'Tạo CV/Resume tối ưu ATS. Trả về dạng Markdown: Summary, Skills, Experience (bullet), Education, Projects.',
        input: JSON.stringify(p, null, 2)
      };

    case 'press_release':
      return {
        instructions: 'Viết thông cáo báo chí. Trả về: Tiêu đề, ngày/địa điểm, đoạn mở đầu, nội dung, trích dẫn, about, thông tin liên hệ.',
        input: JSON.stringify(p, null, 2)
      };

    case 'email_subject':
      return {
        instructions: 'Tạo 20 subject line email đa dạng. Không quá 60 ký tự. Chỉ liệt kê.',
        input: JSON.stringify(p, null, 2)
      };

    case 'value_prop':
      return {
        instructions: 'Tạo Value Proposition. Trả về: One-liner, 3 điểm khác biệt, lợi ích chính, đối tượng phù hợp, thông điệp quảng cáo ngắn.',
        input: JSON.stringify(p, null, 2)
      };

    default:
      return common;
  }
}
