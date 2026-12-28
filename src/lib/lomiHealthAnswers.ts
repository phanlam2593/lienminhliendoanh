// Mỗi câu hỏi chỉ nhận câu đáp ở lượt kế tiếp. Không dò lại nội dung
// tư vấn vì ví dụ và cảnh báo trong đó không phải lời người bệnh.
export type HealthQuestion = "stool" | "hydration" | "urineOutput" | "nasalSide" | "facePressure"
  | "urinaryWarning" | "thirstOrPain" | "foam" | "whichWarning" | "whichUrinary" | "headPeak" | "headFeatures" | "handFeatures" | "gumTrigger";

export function pendingQuestion(answer: {content: string; healthQuestion?: HealthQuestion}) {
  return answer.healthQuestion;
}

export function asking<T>(answer: T, healthQuestion: HealthQuestion | undefined) {
  return { ...answer, healthQuestion };
}

// Chỉ chuẩn hóa khi toàn bộ câu là lời sửa bên, giữ nguyên các câu
// có vị trí mới, tín hiệu nguy hiểm hoặc "phải làm sao".
export function correctedSide(input: string) {
  const match = input.toLowerCase().normalize("NFC").trim().match(/^(?:(?:à|ý là|ý mình là|mình|em|anh|tôi|nói|ghi|gõ|nhầm|lộn|xin lỗi|sửa lại|đúng ra|là)[, ]+)+(?:ở )?(?:bên|phía) (trái|phải)(?: cơ| mới đúng| nhé| ạ| nha)?[.!]*$/);
  return match ? "bên " + match[1] : input;
}

export function healthAnswer(raw: string, question: HealthQuestion, sx: string[] = []) {
  const t = raw.normalize("NFC").toLowerCase().trim().replace(/[.!…]+$/, "").replace(/\s+/g," ")
    .replace(/^(?:dạ |vâng |mình |em |tôi |anh |giờ |thì )+/, "").replace(/(?: ạ| nha| nhé| thôi| rồi| đâu)+$/, "");
  const both = /^(?:có |bị )?cả (?:hai|2)(?: luôn)?$/.test(t);
  const yes = /^(?:có|có đó|có luôn|đúng|đúng vậy)$/.test(t);
  const no = /^(?:không|ko|không có|không bị|chưa|chưa có|không có gì cả|không cả hai)$/.test(t);
  const answer = (content: string, label: string, ids = sx, next?: HealthQuestion) => ({
    content, health: { label }, sx: ids, healthQuestion: next, urinary: label === "đường tiểu",
  });
  switch (question) {
    case "headPeak":
      if (yes || /^(?:đau |nặng |dữ dội )?ngay (?:từ đầu|lập tức)$/.test(t))
        return answer("🚨 Cơn đau đầu đạt mức nặng nhất ngay khi khởi phát cần **gọi 115 hoặc đến khoa cấp cứu ngay**. Đừng tự lái xe.", "đau đầu");
      if (no) return answer("Dù cơn đau chưa đạt đỉnh ngay từ đầu, nếu đau mới xuất hiện đột ngột hoặc rất nặng, bạn vẫn cần được đánh giá ngay. Gọi 115 nếu có yếu tay chân, nói khó hoặc mất thị lực.", "đau đầu");
      break;
    case "headFeatures":
      if (yes || no || both) return answer(no
        ? "Chưa có các dấu hiệu vừa hỏi thì vẫn chưa đủ để xác định nguyên nhân đau đầu. Hãy ghi lại thời điểm và thời gian đau. Đi khám nếu cơn đau khác thường, tái diễn hay tăng dần."
        : "Đau đầu theo nhịp mạch hoặc kèm buồn nôn có thể gặp trong migraine. Bạn có thể nghỉ ở nơi yên tĩnh, ít ánh sáng. Nếu đau đột ngột dữ dội, yếu một bên hoặc nói khó, gọi 115 ngay.", "đau đầu");
      break;
    case "handFeatures":
      if (yes || no) return answer(no
        ? "Nếu da tay chỉ bong tróc, thử thoa kem dưỡng không hương liệu sau khi rửa tay, tránh chất tẩy. Nên khám da liễu nếu kéo dài hoặc tái phát."
        : "Bạn thấy ngứa, nứt rát hay có mụn nước? Đừng gãi hoặc chọc vỡ mụn nước. Nếu đỏ lan, đau tăng hoặc có mủ, hãy đi khám trong ngày.", "bong da tay");
      break;
    case "gumTrigger":
      if (yes || no) return answer("Máu xuất hiện khi chải răng hay tự chảy cả lúc nghỉ? Nếu chảy nhiều, không cầm được hoặc thấy choáng, hãy đi cấp cứu ngay.", "chảy máu chân răng");
      if (both || /^(?:cả |ngay )?(?:lúc|khi) nghỉ$/.test(t))
        return answer("Nướu chảy máu cả lúc nghỉ cần được khám sớm. Nếu máu chảy nhiều, không cầm được hoặc thấy choáng, hãy đi cấp cứu ngay.", "chảy máu chân răng");
      break;
    case "stool":
      if (/^(?:phân |vẫn |còn |bình thường |vẫn còn )*(?:thành khuôn|có khuôn|bình thường|không lỏng)$/.test(t))
        return answer("Phân vẫn thành khuôn thì đi nhiều lần chưa đủ để kết luận tiêu chảy. Hãy theo dõi xem số lần đi có tăng so với thường ngày không. Nếu thay đổi kéo dài, đau bụng hoặc có máu, nên đi khám.", "đại tiện");
      if (/^(?:phân |đi |toàn |ra |rất |hơi |lỏng |như )*(?:lỏng|nước|loãng|lỏng như nước)$/.test(t))
        return answer("Đi ngoài nhiều lần với **phân lỏng hoặc toàn nước** dễ gây mất nước. Nhấp từng ngụm oresol pha đúng hướng dẫn trên gói. Khám gấp nếu có máu, tiểu ít hoặc nôn không giữ được nước. Bạn còn uống được nước và đi tiểu bình thường không?", "tiêu chảy", ["diarrhea"], "hydration");
      if (yes || no) return answer("Bạn mô tả giúp mình phân thành khuôn, lỏng hay toàn nước nhé.", "đại tiện", [], "stool");
      break;
    case "hydration":
      if (no || /^(?:không|chưa) uống được(?: nước)?$/.test(t))
        return answer("⚠️ Nếu không uống được nước hoặc đi tiểu ít hơn bình thường khi tiêu chảy, hãy **đi khám gấp** vì có nguy cơ mất nước. Nếu lơ mơ, khó đánh thức hoặc thở nhanh, gọi 115 ngay.", "tiêu chảy");
      if (/^(?:vẫn |còn )?uống được(?: nước)?$/.test(t))
        return answer("Bạn vẫn uống được, hãy tiếp tục bù nước từng ngụm nhỏ. Bạn có đi tiểu ít hơn bình thường không?", "tiêu chảy", sx, "urineOutput");
      if (yes || both || /^(?:vẫn |cả hai )?bình thường$/.test(t))
        return answer("Nếu vẫn uống và đi tiểu bình thường, hãy tiếp tục bù nước và theo dõi. Khám gấp nếu tiểu ít, phân có máu hoặc nôn không giữ được nước.", "tiêu chảy");
      break;
    case "urineOutput":
      if (yes || no) return answer(yes
        ? "⚠️ Tiểu ít sau tiêu chảy có thể do mất nước. **Đi khám gấp** và tiếp tục nhấp từng ngụm oresol nếu còn uống được."
        : "Bạn chưa thấy lượng nước tiểu giảm. Tiếp tục bù nước và đi khám nếu tình trạng nặng thêm, phân có máu hoặc không giữ được nước.", "tiêu chảy");
      break;
    case "nasalSide":
      if (/^(?:cứ |bị |nghẹt |hai bên )*(?:luân phiên|đổi bên|lúc trái lúc phải|lúc bên trái lúc bên phải)(?: hai bên| liên tục)?$/.test(t))
        return answer("Nghẹt luân phiên hai bên có thể liên quan đến chu kỳ co và nở tự nhiên của niêm mạc mũi. Nếu nghẹt kéo dài, ảnh hưởng giấc ngủ hoặc đau mặt, nên khám tai mũi họng.", "nghẹt mũi");
      if (/^(?:nghẹt |chỉ |vẫn )*(?:cố định|liên tục|một bên|bên đó|bên này)(?: một bên| bên đó| bên này)?$/.test(t))
        return answer("Nếu nghẹt cố định một bên kéo dài hoặc tái diễn, hãy khám tai mũi họng để kiểm tra nguyên nhân, nhất là khi có dịch hôi hoặc lẫn máu.", "nghẹt mũi");
      break;
    case "facePressure":
      if (both || yes || no) return answer(!no
        ? "Dịch mũi kèm đau vùng má hoặc trán có thể gặp khi viêm xoang. Hãy khám sớm nếu đau tăng hoặc sốt cao. Nếu mắt sưng hoặc nhìn mờ, đi cấp cứu."
        : "Bạn chưa thấy đau vùng má hoặc trán. Có thể dùng nước muối sinh lý dạng xịt và tránh khói thuốc. Nếu kéo dài hoặc nặng hơn, nên đi khám.", "dịch mũi");
      break;
    case "whichWarning":
    case "urinaryWarning":
      if (both) return answer("⚠️ Triệu chứng đường tiểu kèm cả sốt và đau hông lưng cần **đi khám ngay trong ngày**. Nếu lơ mơ hoặc khó đánh thức, gọi 115 ngay.", "đường tiểu", [...new Set([...sx, "fever", "backpain"])]);
      if (question === "whichWarning") break;
      if (yes || no) return answer(yes
        ? "⚠️ Nếu có sốt hoặc đau hông lưng kèm khó chịu khi tiểu, hãy **đi khám ngay trong ngày**. Bạn bị sốt, đau hông lưng hay cả hai?"
        : "Bạn chưa ghi nhận sốt hay đau hông lưng. Nếu tiểu vẫn khó chịu, nên đi khám. Nếu xuất hiện máu trong nước tiểu hoặc sốt, cần khám gấp trong ngày.", "đường tiểu", sx, yes ? "whichWarning" : undefined);
      break;
    case "whichUrinary":
    case "thirstOrPain":
      if (both) return answer("Bạn vừa khát nhiều vừa tiểu buốt. Nên khám trong ngày để đánh giá đường tiểu và kiểm tra đường huyết. Đừng tự dùng kháng sinh.", "đường tiểu", [...new Set([...sx, "thirst", "painpee"])]);
      if (question === "whichUrinary") break;
      if (yes || no) return answer(yes
        ? "Bạn thấy khát nhiều, buốt khi tiểu hay cả hai? Nếu tiểu nhiều kèm khát liên tục, nên khám sớm để kiểm tra đường huyết."
        : "Hãy ghi lại số lần đi tiểu và lượng nước uống. Nếu tiểu nhiều kéo dài hoặc ảnh hưởng giấc ngủ, nên đi khám.", "đường tiểu", sx, yes ? "whichUrinary" : undefined);
      break;
    case "foam":
      if (/^(?:chỉ |lâu lâu |có |bị )*(?:thỉnh thoảng|đôi khi|lâu lâu|thi thoảng|vài lần)(?: mới có)?$/.test(t))
        return answer("Nếu bọt chỉ xuất hiện thỉnh thoảng, hãy theo dõi thêm. Nếu bọt xuất hiện thường xuyên hoặc kèm phù, nên đi khám và xét nghiệm nước tiểu.", "đường tiểu");
      if (/^(?:gần như |hầu như |có |bị )*(?:thường xuyên|liên tục|nhiều lần|lần nào cũng có|lần nào cũng bị|mỗi lần đi tiểu|ngày nào cũng có)$/.test(t))
        return answer("Nước tiểu có bọt thường xuyên nên được kiểm tra. Bạn nên đi khám để bác sĩ cân nhắc xét nghiệm protein trong nước tiểu. Chỉ nhìn bọt chưa thể kết luận bệnh thận.", "đường tiểu");
  }
}
